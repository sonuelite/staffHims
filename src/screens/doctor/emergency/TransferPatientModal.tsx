import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {ArrowLeftRight, BedDouble, BriefcaseMedical, HeartPulse, X} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';
import CpoeDropdown from '../../../components/cpoeDropdown/CpoeDropdown';
import {getAdmissionBeds, getAdmissionBedTypes, getAdmissionWards, transferEmergencyReferral} from '../../../network/api';
import type {AdmissionBed, AdmissionBedType, AdmissionWard, EmergencyReferral, EmergencyTransferPayload} from '../../../network/api';
import type {RootState} from '../../../store/store';

type TransferDestination = 'IPD' | 'ICU' | 'OT';

interface Props {
  referral: EmergencyReferral;
  onClose: () => void;
  onTransferred: () => void;
}

const TransferPatientModal = ({referral, onClose, onTransferred}: Props) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = user?.primary_entity_id;
  const [destination, setDestination] = useState<TransferDestination>('IPD');
  const [staffName, setStaffName] = useState([user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(' '));
  const [staffId, setStaffId] = useState('');
  const [medicalReason, setMedicalReason] = useState('');
  const [wards, setWards] = useState<AdmissionWard[]>([]);
  const [selectedWard, setSelectedWard] = useState('');
  const [wardDropdownOpen, setWardDropdownOpen] = useState(false);
  const [wardsLoading, setWardsLoading] = useState(false);
  const [wardsError, setWardsError] = useState('');
  const [wardsRefreshCount, setWardsRefreshCount] = useState(0);
  const [bedTypes, setBedTypes] = useState<AdmissionBedType[]>([]);
  const [selectedBedType, setSelectedBedType] = useState('');
  const [bedTypeDropdownOpen, setBedTypeDropdownOpen] = useState(false);
  const [bedTypesLoading, setBedTypesLoading] = useState(false);
  const [bedTypesError, setBedTypesError] = useState('');
  const [bedTypesRefreshCount, setBedTypesRefreshCount] = useState(0);
  const [beds, setBeds] = useState<AdmissionBed[]>([]);
  const [selectedBed, setSelectedBed] = useState('');
  const [bedDropdownOpen, setBedDropdownOpen] = useState(false);
  const [bedsLoading, setBedsLoading] = useState(false);
  const [bedsError, setBedsError] = useState('');
  const [bedsRefreshCount, setBedsRefreshCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const filteredWards = useMemo(() => {
    if (destination === 'OT') return [];
    const matches = wards.filter(ward => {
      const name = ward.ward_name || ward.name || '';
      const isIcu = name.toUpperCase().includes('ICU') || (ward.ward_code || '').toUpperCase().includes('ICU');
      return destination === 'ICU' ? isIcu : !isIcu;
    });
    return matches.length > 0 ? matches : wards;
  }, [wards, destination]);

  useEffect(() => {
    console.log('Filtered wards:', filteredWards);
  }, [filteredWards]);

  useEffect(() => {
    const controller = new AbortController();
    setBeds([]);
    setSelectedBed('');
    setBedDropdownOpen(false);
    setBedsError('');
    if (destination === 'OT' || !selectedWard || !selectedBedType) {
      setBedsLoading(false);
      return () => controller.abort();
    }
    const fetchBeds = async () => {
      if (!accessToken || !entityId) {
        setBedsError('Unable to load beds. Please check your session.');
        setBedsLoading(false);
        return;
      }
      setBedsLoading(true);
      try {
        const wardId = Number(selectedWard);
        const bedTypeId = Number(selectedBedType);
        const result = await getAdmissionBeds(accessToken, entityId, wardId, bedTypeId, controller.signal);
        if (!controller.signal.aborted) {
          setBeds(result.filter(bed => bed.entity_id === entityId && bed.ward_id === wardId && bed.bed_type_id === bedTypeId && bed.status === 'Active' && bed.is_deleated === 'No'));
        }
      } catch {
        if (!controller.signal.aborted) setBedsError('Unable to load beds. Please try again.');
      } finally {
        if (!controller.signal.aborted) setBedsLoading(false);
      }
    };
    fetchBeds();
    return () => controller.abort();
  }, [accessToken, entityId, destination, selectedWard, selectedBedType, bedsRefreshCount]);

  useEffect(() => {
    const controller = new AbortController();
    setBedTypes([]);
    setSelectedBedType('');
    setBedTypeDropdownOpen(false);
    if (destination === 'OT') {
      setBedTypesLoading(false);
      setBedTypesError('');
      return () => controller.abort();
    }
    const fetchBedTypes = async () => {
      if (!accessToken || !entityId) {
        setBedTypesError('Unable to load bed types. Please check your session.');
        setBedTypesLoading(false);
        return;
      }
      setBedTypesLoading(true);
      setBedTypesError('');
      try {
        const result = await getAdmissionBedTypes(accessToken, entityId, controller.signal);
        if (!controller.signal.aborted) {
          setBedTypes(result);
        }
      } catch {
        if (!controller.signal.aborted) setBedTypesError('Unable to load bed types. Please try again.');
      } finally {
        if (!controller.signal.aborted) setBedTypesLoading(false);
      }
    };
    fetchBedTypes();
    return () => controller.abort();
  }, [accessToken, entityId, destination, bedTypesRefreshCount]);

  useEffect(() => {
    const controller = new AbortController();
    setWards([]);
    setSelectedWard('');
    setWardDropdownOpen(false);
    if (destination === 'OT') {
      setWardsLoading(false);
      setWardsError('');
      return () => controller.abort();
    }
    const fetchWards = async () => {
      if (!accessToken || !entityId) {
        setWardsError('Unable to load wards. Please check your session.');
        setWardsLoading(false);
        return;
      }
      setWardsLoading(true);
      setWardsError('');
      try {
        const result = await getAdmissionWards(accessToken, entityId, controller.signal);
        if (!controller.signal.aborted) {
          setWards(result);
        }
      } catch {
        if (!controller.signal.aborted) setWardsError('Unable to load wards. Please try again.');
      } finally {
        if (!controller.signal.aborted) setWardsLoading(false);
      }
    };
    fetchWards();
    return () => controller.abort();
  }, [accessToken, entityId, destination, wardsRefreshCount]);

  const handleSelectDestination = (nextDestination: TransferDestination) => {
    if (nextDestination === destination) return;
    setSelectedWard('');
    setSelectedBedType('');
    setSelectedBed('');
    setBeds([]);
    setWardDropdownOpen(false);
    setBedTypeDropdownOpen(false);
    setBedDropdownOpen(false);
    setDestination(nextDestination);
  };

  const handleTransferPatient = async () => {
    if (submittingRef.current) return;
    if (!accessToken || !entityId || !referral.id) {
      Alert.alert('Unable to transfer', 'Referral details or your session are unavailable.');
      return;
    }
    if (!staffName.trim() || !medicalReason.trim()) {
      Alert.alert('Required fields', 'Enter the staff name and medical reason.');
      return;
    }
    const ward = filteredWards.find(item => String(item.ward_id) === selectedWard);
    const bedType = bedTypes.find(item => String(item.bed_type_id) === selectedBedType);
    const bed = beds.find(item => String(item.bed_id) === selectedBed && item.bed_status === 'AVAILABLE' && String(item.ward_id) === selectedWard && String(item.bed_type_id) === selectedBedType);
    if (destination !== 'OT' && (!ward || !bedType || !bed)) {
      Alert.alert('Required fields', 'Select a ward, bed type and available bed.');
      return;
    }
    const payload: EmergencyTransferPayload = {
      destination,
      transfer_to: destination,
      destination_ward_id: destination === 'OT' ? null : ward!.ward_id,
      destination_ward_name: destination === 'OT' ? null : (ward!.ward_name || ward!.name || ''),
      bed_type_id: destination === 'OT' ? null : bedType!.bed_type_id,
      bed_id: destination === 'OT' ? null : bed!.bed_id,
      bed_number: destination === 'OT' ? null : bed!.bed_number,
      ipd_admission_id: null,
      transferred_by_name: staffName.trim(),
      medical_reason: medicalReason.trim(),
      remarks: staffId.trim() ? `Staff ID: ${staffId.trim()}` : '',
    };
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await transferEmergencyReferral(accessToken, entityId, referral.id, payload);
      onTransferred();
      Alert.alert('Transfer successful', result?.message || 'Patient transferred successfully.');
    } catch (requestError) {
      const message = axios.isAxiosError<{message?: string}>(requestError)
        ? requestError.response?.data?.message
        : requestError instanceof Error ? requestError.message : undefined;
      Alert.alert('Unable to transfer', message || 'Please check the patient status before trying again.');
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
              <View style={styles.headerIcon}><ArrowLeftRight size={20} color="#fff" /></View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Transfer Patient</Text>
                <Text style={styles.subtitle}>{referral.patient_name || 'Patient name unavailable'} · {referral.uhid || 'UHID unavailable'}</Text>
              </View>
              <TouchableOpacity onPress={onClose} disabled={submitting} accessibilityRole="button" accessibilityLabel="Close transfer patient modal"><X size={22} color="#fff" /></TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              <View style={styles.patientNotice}><Text style={styles.patientNoticeText}>UHID: {referral.uhid || 'Not available'}</Text></View>
              {/* Transfer destination */}
              <View style={styles.destinations}>
                {([
                  {id: 'IPD' as const, label: 'Ward admission', icon: BedDouble},
                  {id: 'ICU' as const, label: 'Intensive care', icon: HeartPulse},
                  {id: 'OT' as const, label: 'Operation theatre', icon: BriefcaseMedical},
                ]).map(option => {
                  const selected = destination === option.id;
                  const Icon = option.icon;
                  return <TouchableOpacity key={option.id} style={[styles.destination, selected && styles.destinationSelected]} onPress={() => handleSelectDestination(option.id)} accessibilityRole="radio" accessibilityState={{selected}}>
                    <Icon size={21} color={selected ? '#fff' : '#31516D'} />
                    <Text style={[styles.destinationTitle, selected && styles.selectedText]}>{option.id}</Text>
                    <Text style={[styles.destinationDescription, selected && styles.selectedDescription]}>{option.label}</Text>
                  </TouchableOpacity>;
                })}
              </View>
              {destination !== 'OT' && <>
                <CpoeDropdown label="WARD" placeholder={wardsLoading ? 'Loading wards...' : 'Select ward'} options={filteredWards.map(ward => ({id: String(ward.ward_id), label: ward.ward_name || ward.name || 'Ward name unavailable'}))} value={selectedWard} onSelect={id => {if (id !== selectedWard) {setSelectedWard(id); setSelectedBed(''); setBeds([]);} setWardDropdownOpen(false);}} open={wardDropdownOpen} onToggle={() => setWardDropdownOpen(open => !open)} disabled={wardsLoading || !!wardsError} emptyText="No wards available." />
                {!!wardsError && <View><Text style={styles.notice}>{wardsError}</Text><TouchableOpacity onPress={() => setWardsRefreshCount(count => count + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
              </>}
              {destination !== 'OT' && <>
                <CpoeDropdown label="BED TYPE" placeholder={bedTypesLoading ? 'Loading bed types...' : 'Select bed type'} options={bedTypes.map(type => ({id: String(type.bed_type_id), label: type.bed_type_name}))} value={selectedBedType} onSelect={id => {if (id !== selectedBedType) {setSelectedBedType(id); setSelectedBed(''); setBeds([]);} setBedTypeDropdownOpen(false);}} open={bedTypeDropdownOpen} onToggle={() => setBedTypeDropdownOpen(open => !open)} disabled={bedTypesLoading || !!bedTypesError} emptyText="No bed types available." />
                {!!bedTypesError && <View><Text style={styles.notice}>{bedTypesError}</Text><TouchableOpacity onPress={() => setBedTypesRefreshCount(count => count + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
              </>}
              {destination !== 'OT' && <>
                <CpoeDropdown label="BED" placeholder={bedsLoading ? 'Loading beds...' : 'Select bed'} options={beds.map(bed => ({id: String(bed.bed_id), label: `${bed.room_code ? `${bed.room_code} - ` : ''}${bed.bed_number}${bed.daily_rate != null ? ` (₹${bed.daily_rate}/day)` : ''} · ${bed.bed_status.replace(/_/g, ' ')}`, disabled: bed.bed_status !== 'AVAILABLE'}))} value={selectedBed} onSelect={id => {setSelectedBed(id); setBedDropdownOpen(false);}} open={bedDropdownOpen} onToggle={() => setBedDropdownOpen(open => !open)} disabled={!selectedWard || !selectedBedType || bedsLoading || !!bedsError} emptyText="No beds found." />
                {!!bedsError && <View><Text style={styles.notice}>{bedsError}</Text><TouchableOpacity onPress={() => setBedsRefreshCount(count => count + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
              </>}
              {destination === 'ICU' && <Text style={styles.info}>Transfer type: Intensive Care Unit (ICU)</Text>}
              {destination === 'OT' && <Text style={styles.info}>A bed is not selected for transfer to the operation theatre.</Text>}
              {/* Transfer details */}
              <View style={styles.fields}>
                <View style={styles.field}><Text style={styles.label}>STAFF NAME</Text><TextInput style={styles.input} value={staffName} onChangeText={setStaffName} placeholder="Staff name" placeholderTextColor="#94A3B8" /></View>
                <View style={styles.field}><Text style={styles.label}>STAFF ID</Text><TextInput style={styles.input} value={staffId} onChangeText={setStaffId} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
              </View>
              <Text style={styles.label}>MEDICAL REASON</Text>
              <TextInput style={[styles.input, styles.reason]} value={medicalReason} onChangeText={setMedicalReason} multiline textAlignVertical="top" placeholder="Enter the medical reason for transfer" placeholderTextColor="#94A3B8" />
            </ScrollView>
            <View style={styles.footer}>
              <TouchableOpacity style={styles.cancel} onPress={onClose} disabled={submitting} accessibilityRole="button"><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.submit, submitting && styles.submitDisabled]} onPress={handleTransferPatient} disabled={submitting} accessibilityRole="button" accessibilityState={{disabled: submitting}}><Text style={styles.submitText}>{submitting ? 'Transferring...' : `Transfer to ${destination}`}</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default TransferPatientModal;

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: 12},
  keyboard: {maxHeight: '100%'},
  modal: {backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', maxHeight: '100%'},
  header: {backgroundColor: '#0754C7', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16},
  headerIcon: {backgroundColor: '#1B70DB', borderRadius: 9, padding: 9},
  headerText: {flex: 1},
  title: {color: '#fff', fontSize: 18, fontWeight: '700'},
  subtitle: {color: '#DBEAFE', fontSize: 12, marginTop: 4},
  body: {padding: 16},
  patientNotice: {backgroundColor: '#ECFDF3', borderLeftWidth: 3, borderLeftColor: '#22A45D', borderRadius: 6, padding: 12},
  patientNoticeText: {color: '#286846', fontSize: 12, fontWeight: '600'},
  destinations: {flexDirection: 'row', gap: 8, marginTop: 16},
  destination: {flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, paddingVertical: 14, paddingHorizontal: 3},
  destinationSelected: {backgroundColor: '#1769AA', borderColor: '#1769AA'},
  destinationTitle: {color: '#173B63', fontWeight: '700', fontSize: 13, marginTop: 6},
  destinationDescription: {color: '#71849A', fontSize: 10, marginTop: 4, textAlign: 'center'},
  selectedText: {color: '#fff'},
  selectedDescription: {color: '#D9E8F5'},
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16},
  field: {flexGrow: 1, flexBasis: '30%'},
  label: {color: '#526D85', fontSize: 11, fontWeight: '700', marginTop: 14, marginBottom: 7},
  input: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 7, color: '#173B63', paddingHorizontal: 10, paddingVertical: 9, fontSize: 13},
  info: {backgroundColor: '#EAF3FC', color: '#315A87', fontSize: 12, lineHeight: 18, padding: 12, borderLeftWidth: 3, borderLeftColor: '#3478EA', borderRadius: 6, marginTop: 16},
  notice: {color: '#71849A', fontSize: 12, lineHeight: 18, marginTop: 14},
  retry: {color: '#1769AA', fontSize: 12, fontWeight: '700', marginTop: 8},
  reason: {minHeight: 84},
  footer: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: '#DFE8F1'},
  cancel: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 11},
  cancelText: {color: '#31516D', fontWeight: '700', fontSize: 12},
  submit: {backgroundColor: '#1769AA', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 11},
  submitDisabled: {opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 12},
});
