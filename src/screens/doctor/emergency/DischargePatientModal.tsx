import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {ClipboardCheck, LogOut, X} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';
import CpoeDropdown from '../../../components/cpoeDropdown/CpoeDropdown';
import {dischargeEmergencyReferral, getEmergencyReferralById} from '../../../network/api';
import type {EmergencyReferral, EmergencyReferralDetailsResponse} from '../../../network/api';
import type {RootState} from '../../../store/store';

interface Props {
  referral: EmergencyReferral;
  onClose: () => void;
  onDischarged: () => void;
}

const DischargePatientModal = ({referral, onClose, onDischarged}: Props) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [referralDetails, setReferralDetails] = useState<EmergencyReferralDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [dischargeType, setDischargeType] = useState('home');
  const [dischargeTypeOpen, setDischargeTypeOpen] = useState(false);
  const [dischargeNote, setDischargeNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const fetchReferralDetails = async () => {
      setReferralDetails(null);
      setLoading(true);
      setError('');
      try {
        if (!accessToken || !entityId) throw new Error('Session unavailable');
        const result = await getEmergencyReferralById(accessToken, entityId, referral.id, controller.signal);
        if (!controller.signal.aborted) setReferralDetails(result);
      } catch {
        if (!controller.signal.aborted) setError('Unable to load referral details. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchReferralDetails();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, refreshCount]);

  const details = referralDetails?.data.id === referral.id && referralDetails.data.entity_id === entityId ? referralDetails : null;
  const formatDate = (value: string | null | undefined, includeTime = false) => {
    if (!value) return 'Not available';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not available';
    return includeTime ? date.toLocaleString() : date.toLocaleDateString();
  };

  const handleInitiateDischarge = async () => {
    if (submittingRef.current) return;
    const staffName = [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(' ').trim();
    if (!accessToken || !entityId || !referral.id || !details || !staffName) {
      Alert.alert('Unable to discharge', 'Referral details or your session are unavailable.');
      return;
    }
    if (!dischargeType || !dischargeNote.trim()) {
      Alert.alert('Required fields', 'Select a discharge type and enter a discharge note.');
      return;
    }
    const payload = {discharge_type: dischargeType.toUpperCase(), discharge_note: dischargeNote.trim(), discharged_by_name: staffName};
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await dischargeEmergencyReferral(accessToken, entityId, referral.id, payload);
      onDischarged();
      Alert.alert('Discharge successful', result.message || 'Patient discharged successfully.');
    } catch (requestError) {
      const message = axios.isAxiosError<{message?: string}>(requestError)
        ? requestError.response?.data?.message
        : requestError instanceof Error ? requestError.message : undefined;
      Alert.alert('Unable to discharge', message || 'Please check the patient status before trying again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => {if (!submitting) onClose();}}>
      <SafeAreaView style={styles.overlay}>
        <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modal}>
            <View style={styles.header}>
              <View style={styles.headerIcon}><LogOut size={20} color="#fff" /></View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Discharge Patient</Text>
                <Text style={styles.subtitle}>{referral.patient_name || 'Patient name unavailable'} · {referral.uhid || 'UHID unavailable'}</Text>
              </View>
              <TouchableOpacity onPress={onClose} disabled={submitting} accessibilityRole="button" accessibilityLabel="Close discharge patient modal"><X size={22} color="#276749" /></TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              {/* Patient identification */}
              <View style={styles.patientNotice}><Text style={styles.patientNoticeText}>UHID: {referral.uhid || 'Not available'}</Text></View>
              {loading && <ActivityIndicator color="#059669" style={styles.loading} />}
              {!!error && <View><Text style={styles.notice}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(count => count + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
              {/* Discharge details */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIcon}><ClipboardCheck size={20} color="#1769AA" /></View>
                  <View style={styles.headerText}>
                    <Text style={styles.cardTitle}>Discharge Initiated</Text>
                    <Text style={styles.cardSubtitle}>Responsible: Treating Doctor</Text>
                  </View>
                  <Text style={styles.status}>Not available</Text>
                </View>
                <View style={styles.details}>
                  <View style={styles.detail}><Text style={styles.label}>ADMITTED ON</Text><Text style={styles.value}>{formatDate(details?.data.createdAt)}</Text><Text style={styles.source}>Referral creation date</Text></View>
                  <View style={styles.detail}><Text style={styles.label}>INITIATED BY</Text><Text style={styles.value}>{details?.data.admitting_consultant_name || 'Not available'}</Text><Text style={styles.source}>Admitting consultant</Text></View>
                  <View style={styles.detail}><Text style={styles.label}>INITIATED AT</Text><Text style={styles.value}>{formatDate(details?.server_time, true)}</Text><Text style={styles.source}>Server time when loaded</Text></View>
                  <View style={styles.detail}>
                    <CpoeDropdown label="DISCHARGE TYPE" placeholder="Select discharge type" options={[{id: 'home', label: 'Home'}, {id: 'lama', label: 'LAMA (Left Against Medical Advice)'}, {id: 'referred_outside', label: 'Referred Outside'}, {id: 'expired', label: 'Expired'}]} value={dischargeType} onSelect={id => {setDischargeType(id); setDischargeTypeOpen(false);}} open={dischargeTypeOpen} onToggle={() => setDischargeTypeOpen(open => !open)} searchable={false} />
                  </View>
                </View>
                <Text style={styles.noteLabel}>ER Discharge Note <Text style={styles.required}>*</Text></Text>
                <TextInput style={styles.note} value={dischargeNote} onChangeText={setDischargeNote} multiline textAlignVertical="top" placeholder="e.g. Patient stable, vitals within normal limits. Advised follow-up in 3 days." placeholderTextColor="#94A3B8" />
              </View>
            </ScrollView>
            <View style={styles.footer}>
              <TouchableOpacity style={styles.holdButton} disabled accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.holdText}>Put on Hold</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.submitButton, (submitting || !details) && styles.disabledButton]} onPress={handleInitiateDischarge} disabled={submitting || !details} accessibilityRole="button" accessibilityState={{disabled: submitting || !details}}><Text style={styles.submitText}>{submitting ? 'Discharging...' : 'Initiate Discharge'}</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default DischargePatientModal;

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: 12},
  keyboard: {maxHeight: '100%'},
  modal: {backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', maxHeight: '100%'},
  header: {backgroundColor: '#E7F8EF', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16},
  headerIcon: {backgroundColor: '#059669', borderRadius: 9, padding: 9},
  headerText: {flex: 1},
  title: {color: '#173B32', fontSize: 18, fontWeight: '700'},
  subtitle: {color: '#526D62', fontSize: 12, marginTop: 4},
  body: {padding: 16},
  patientNotice: {backgroundColor: '#ECFDF3', borderLeftWidth: 3, borderLeftColor: '#22A45D', borderRadius: 6, padding: 12},
  patientNoticeText: {color: '#286846', fontSize: 12, fontWeight: '600'},
  loading: {marginTop: 12},
  retry: {color: '#1769AA', fontSize: 12, fontWeight: '700', marginTop: 8},
  card: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, padding: 14, marginTop: 16},
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  cardIcon: {backgroundColor: '#EAF3FC', borderRadius: 9, padding: 9},
  cardTitle: {color: '#173B63', fontSize: 15, fontWeight: '700'},
  cardSubtitle: {color: '#71849A', fontSize: 12, marginTop: 4},
  status: {color: '#71849A', fontSize: 11},
  details: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, marginTop: 8},
  detail: {width: '48%', flexGrow: 1},
  label: {color: '#526D85', fontSize: 11, fontWeight: '700', marginTop: 14},
  value: {color: '#173B63', fontSize: 13, marginTop: 8},
  source: {color: '#71849A', fontSize: 11, marginTop: 4},
  noteLabel: {color: '#173B63', fontSize: 13, fontWeight: '700', marginTop: 18, marginBottom: 7},
  required: {color: '#DE3030'},
  note: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 7, color: '#173B63', paddingHorizontal: 10, paddingVertical: 9, fontSize: 13, minHeight: 100},
  notice: {color: '#71849A', fontSize: 12, lineHeight: 18, marginTop: 14},
  footer: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: '#DFE8F1'},
  holdButton: {backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 11, opacity: 0.6},
  holdText: {color: '#92400E', fontWeight: '700', fontSize: 12},
  submitButton: {backgroundColor: '#059669', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 11},
  disabledButton: {opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 12},
});
