import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Stethoscope} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';
import {getCpoeDischarge, initiateCpoeDischarge} from '../../../../network/api';
import type {CpoeInitiatedDischarge} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

const DischargeTab = ({patient}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [dischargeType, setDischargeType] = useState('Planned');
  const [dischargeTypeOpen, setDischargeTypeOpen] = useState(false);
  const [discharge, setDischarge] = useState<CpoeInitiatedDischarge | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const savingRef = useRef(false);
  const admissionValue = discharge?.admitted_on || patient.admission_date_time;
  const admissionDate = admissionValue
    ? new Date(admissionValue)
    : null;
  const admittedOn = admissionDate && !Number.isNaN(admissionDate.getTime())
    ? admissionDate.toLocaleString()
    : admissionValue || 'Not available';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    if (!accessToken || !entityId || !patient.uid || !patient.patient_id || !patient.ipd_admission_id) {
      setLoading(false);
      setLoadError('Unable to check discharge status. Check the session and patient admission.');
      return () => controller.abort();
    }
    const fetchDischargeDetails = async () => {
      try {
        const result = await getCpoeDischarge(accessToken, entityId, patient.uid, controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        if (result && (result.patient_id !== patient.patient_id || result.ipd_admission_id !== patient.ipd_admission_id)) {
          throw new Error('Discharge does not match the selected admission');
        }
        setDischarge(result);
        if (result) {
          setDischargeType(result.discharge_type);
          setDischargeTypeOpen(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError('Unable to check discharge status. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    fetchDischargeDetails();
    return () => controller.abort();
  }, [accessToken, entityId, patient.uid, patient.patient_id, patient.ipd_admission_id, retryCount]);

  const handleInitiateDischarge = async () => {
    if (savingRef.current || discharge || loading || loadError) {
      return;
    }
    if (!accessToken || !entityId || !patient.uid || !patient.patient_id || !patient.ipd_admission_id) {
      Alert.alert('Missing information', 'A valid session and patient admission are required to initiate discharge.');
      return;
    }
    if (!dischargeType) {
      Alert.alert('Required field', 'Select a discharge type.');
      return;
    }
    const payload = {discharge_type: dischargeType};
    savingRef.current = true;
    setSaving(true);
    try {
      const response = await initiateCpoeDischarge(accessToken, entityId, patient.uid, payload);
      if (response.data.patient_id !== patient.patient_id || response.data.ipd_admission_id !== patient.ipd_admission_id) {
        throw new Error('Discharge does not match the selected admission');
      }
      setDischarge(response.data);
      setDischargeType(response.data.discharge_type);
      setDischargeTypeOpen(false);
      Alert.alert('Discharge', response.message || 'Discharge initiated successfully.');
    } catch {
      Alert.alert('Unable to confirm discharge', 'Check the patient’s discharge status before trying again.');
      setLoadError('Unable to confirm discharge. Reload the discharge status before trying again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const initiatedDate = discharge?.initiated_at ? new Date(discharge.initiated_at) : null;
  const initiatedAt = initiatedDate && !Number.isNaN(initiatedDate.getTime())
    ? initiatedDate.toLocaleString()
    : discharge?.initiated_at || 'Not available';

  return (
    <View style={styles.card}>
      {/* Discharge details */}
      <View style={styles.headingRow}>
        <View style={styles.icon}><Stethoscope size={20} color="#087F8C" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Discharge Initiated</Text>
          <Text style={styles.muted}>Responsible physician: {patient.doctor_name || 'Not available'}</Text>
        </View>
      </View>

      <View style={styles.divider} />
      {loading && <ActivityIndicator color="#126797" />}
      {!!loadError && <View>
        <Text style={styles.muted}>{loadError}</Text>
        <TouchableOpacity onPress={() => setRetryCount(current => current + 1)} accessibilityRole="button"><Text style={styles.link}>Retry</Text></TouchableOpacity>
      </View>}
      <Text style={styles.label}>ADMITTED ON</Text>
      <Text style={styles.value}>{admittedOn}</Text>
      <Text style={styles.label}>INITIATED BY</Text>
      <Text style={styles.value}>{discharge?.initiated_by_name || 'Not available'}</Text>
      <Text style={styles.label}>INITIATED AT</Text>
      <Text style={styles.value}>{initiatedAt}</Text>
      {discharge && <><Text style={styles.label}>STATUS</Text><Text style={styles.value}>{discharge.status}</Text></>}

      <CpoeDropdown
        label="Discharge type"
        placeholder="Select discharge type"
        options={(discharge ? [discharge.discharge_type] : ['Planned', 'Emergency', 'LAMA', 'Transfer', 'Expired (death)']).map(item => ({id: item, label: item}))}
        value={dischargeType}
        open={dischargeTypeOpen}
        onToggle={() => setDischargeTypeOpen(!dischargeTypeOpen)}
        onSelect={value => {setDischargeType(value); setDischargeTypeOpen(false);}}
        searchable={false}
        disabled={saving || loading || !!loadError || !!discharge}
      />
      <Text style={styles.label}>HOLD REASON</Text>
      <Text style={styles.value}>{discharge?.clinical_remarks || 'Not available'}</Text>
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleInitiateDischarge} disabled={saving || loading || !!loadError || !!discharge} style={[styles.button, (saving || loading || !!loadError || !!discharge) && styles.buttonDisabled]} accessibilityRole="button" accessibilityState={{disabled: saving || loading || !!loadError || !!discharge, busy: saving || loading}}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Initiate discharge</Text>}
        </TouchableOpacity>
        <TouchableOpacity disabled style={styles.disabledOutlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}>
          <Text style={styles.disabledText}>Put on hold</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default DischargeTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  headingRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  icon: {backgroundColor: '#E5F3F4', borderRadius: 6, padding: 9},
  headingText: {flex: 1},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  link: {fontSize: 13, color: '#126797', textDecorationLine: 'underline', marginTop: 4},
  divider: {height: 1, backgroundColor: '#DBE5EF', marginVertical: 16},
  label: {fontSize: 12, fontWeight: '700', color: '#71849A', marginTop: 10},
  value: {fontSize: 13, color: '#173B63', marginTop: 4},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16},
  button: {backgroundColor: '#087F8C', borderRadius: 6, padding: 12},
  buttonDisabled: {opacity: 0.6},
  disabledOutlineButton: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12},
  buttonText: {fontSize: 13, fontWeight: '700', color: '#FFFFFF'},
  disabledText: {fontSize: 13, color: '#94A3B8'},
});
