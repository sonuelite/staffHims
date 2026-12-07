import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {ClipboardList, FileSignature} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import {getDischargeSummaryAiContext, getDischargeSummaryAiDraft, saveDischargeSummary} from '../../../../network/api';
import type {SaveDischargeSummaryPayload} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
  isActive: boolean;
};

type DischargeMedication = {
  id: number;
  genericName: string;
  brandName: string;
  dosage: string;
  route: string;
  frequency: string;
  duration: string;
};

const DischargeSummaryTab = ({patient, isActive}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [admissionSource, setAdmissionSource] = useState('');
  const [admissionReason, setAdmissionReason] = useState('');
  const [admissionCondition, setAdmissionCondition] = useState('');
  const [dischargeCondition, setDischargeCondition] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [comorbidities, setComorbidities] = useState('');
  const [surgicalDetails, setSurgicalDetails] = useState('');
  const [treatment, setTreatment] = useState('');
  const [directives, setDirectives] = useState('');
  const [woundCare, setWoundCare] = useState('');
  const [signingRemarks, setSigningRemarks] = useState('');
  const [medications, setMedications] = useState<DischargeMedication[]>([]);
  const nextMedicationId = useRef(0);
  const editedFields = useRef(new Set<string>());
  const requestRef = useRef<AbortController | null>(null);
  const autoLoadStarted = useRef(false);
  const savingRef = useRef(false);
  const dischargeId = useRef<number | null>(null);
  const followUpDate = useRef<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftError, setDraftError] = useState('');

  useEffect(() => () => {
    requestRef.current?.abort();
    requestRef.current = null;
    autoLoadStarted.current = false;
  }, []);

  const syncAiDraft = useCallback(async () => {
    if (requestRef.current || savingRef.current) return;
    if (!accessToken || !entityId || !patient.patient_id || !patient.ipd_admission_id) {
      setDraftError('A valid session and patient admission are required.');
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    setLoadingDraft(true);
    setDraftError('');
    let requestStage = 'patient context';
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    try {
      const context = await getDischargeSummaryAiContext(accessToken, entityId, patient.ipd_admission_id, date, controller.signal);
      if (context.data.admission.ipd_admission_id !== patient.ipd_admission_id || context.data.admission.patient_id !== patient.patient_id) {
        throw new Error('Context does not match selected patient');
      }
      console.log('Discharge summary AI context:', context);
      requestStage = 'AI draft';
      const draft = await getDischargeSummaryAiDraft(accessToken, context, controller.signal);
      if (controller.signal.aborted) return;
      if (draft.ipd_admission_id !== patient.ipd_admission_id || draft.patient_id !== patient.patient_id) {
        throw new Error('Draft does not match selected patient');
      }
      console.log('Discharge summary AI draft:', draft);
      if (!editedFields.current.has('woundCare')) followUpDate.current = draft.followUpDate || null;
      if (!editedFields.current.has('admissionSource')) setAdmissionSource(draft.admission_source || '');
      if (!editedFields.current.has('admissionReason')) setAdmissionReason(draft.reason_for_admission || '');
      if (!editedFields.current.has('admissionCondition')) setAdmissionCondition(draft.condition_on_admission || '');
      if (!editedFields.current.has('dischargeCondition')) setDischargeCondition(draft.condition_on_discharge || '');
      if (!editedFields.current.has('diagnosis')) setDiagnosis(draft.diagnosis || '');
      if (!editedFields.current.has('comorbidities')) setComorbidities(draft.comorbidities || '');
      if (!editedFields.current.has('surgicalDetails')) setSurgicalDetails(draft.procedures || '');
      if (!editedFields.current.has('treatment')) setTreatment(draft.course || '');
      if (!editedFields.current.has('directives')) setDirectives(draft.advice || '');
      if (!editedFields.current.has('woundCare')) setWoundCare(draft.followUp || '');
      if (!editedFields.current.has('medications') && Array.isArray(draft.medications)) {
        setMedications(draft.medications.map(item => ({
          id: nextMedicationId.current++, genericName: item.generic || '', brandName: item.brand || '',
          dosage: item.dosage || '', route: item.route || '', frequency: item.frequency || '', duration: item.duration || '',
        })));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        const message = `Unable to load ${requestStage}${status ? ` (HTTP ${status})` : ''}. Please try again.`;
        console.warn('Discharge summary:', message);
        setDraftError(message);
      }
    } finally {
      if (!controller.signal.aborted) setLoadingDraft(false);
      if (requestRef.current === controller) requestRef.current = null;
    }
  }, [accessToken, entityId, patient.ipd_admission_id, patient.patient_id]);

  useEffect(() => {
    if (isActive && accessToken && entityId && !autoLoadStarted.current) {
      autoLoadStarted.current = true;
      syncAiDraft();
    }
  }, [accessToken, entityId, isActive, syncAiDraft]);

  const handleAddMedication = () => {
    editedFields.current.add('medications');
    const medication: DischargeMedication = {
      id: nextMedicationId.current++,
      genericName: '',
      brandName: '',
      dosage: '',
      route: '',
      frequency: '',
      duration: '',
    };
    setMedications(current => [...current, medication]);
  };

  const handleChangeMedication = (id: number, field: Exclude<keyof DischargeMedication, 'id'>, value: string) => {
    editedFields.current.add('medications');
    setMedications(current => current.map(item => item.id === id ? {...item, [field]: value} : item));
  };

  const handleRemoveMedication = (id: number) => {
    editedFields.current.add('medications');
    setMedications(current => current.filter(item => item.id !== id));
  };

  const handleSaveDraft = async () => {
    if (savingRef.current || requestRef.current) return;
    if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
      Alert.alert('Missing information', 'A valid session and patient admission are required.');
      return;
    }
    const payload: SaveDischargeSummaryPayload = {
      entity_id: entityId,
      discharge_id: dischargeId.current,
      ipd_admission_id: patient.ipd_admission_id,
      patient_id: patient.patient_id,
      diagnosis,
      course: treatment,
      procedures: surgicalDetails,
      advice: directives,
      followUp: woundCare,
      followUpDate: followUpDate.current,
      admission_source: admissionSource,
      reason_for_admission: admissionReason,
      condition_on_admission: admissionCondition,
      condition_on_discharge: dischargeCondition,
      comorbidities: comorbidities || null,
      medications: medications.map(item => ({
        generic: item.genericName,
        brand: item.brandName,
        dosage: item.dosage,
        route: item.route,
        frequency: item.frequency,
        duration: item.duration,
      })),
    };
    savingRef.current = true;
    setSaving(true);
    try {
      const response = await saveDischargeSummary(accessToken, payload);
      if (response.data?.patient_id !== patient.patient_id || response.data?.ipd_admission_id !== patient.ipd_admission_id || !response.data.discharge_id) {
        throw new Error('Saved summary does not match the selected admission');
      }
      dischargeId.current = response.data.discharge_id;
      Alert.alert('Discharge summary', 'Draft saved successfully.');
    } catch {
      Alert.alert('Unable to confirm save', 'Check the discharge summary before trying again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* Summary heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><ClipboardList size={20} color="#087F8C" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Discharge Summary</Text>
          <Text style={styles.muted}>Responsible: Doctor / Records</Text>
        </View>
      </View>
      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Discharge summary</Text>
        <Text style={styles.muted}>Review the AI draft before saving.</Text>
        {!!draftError && <Text style={styles.errorText}>{draftError}</Text>}
        <TouchableOpacity onPress={syncAiDraft} disabled={loadingDraft || saving} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: loadingDraft || saving}}>
          {loadingDraft ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Refresh AI Draft</Text>}
        </TouchableOpacity>
      </View>

      {/* Clinical summary */}
      <Text style={styles.label}>1. Admission Source</Text>
      <TextInput value={admissionSource} onChangeText={value => { editedFields.current.add('admissionSource'); setAdmissionSource(value); }} placeholder="Enter admission source" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>2. Reason for Admission / Chief Complaints</Text>
      <TextInput value={admissionReason} onChangeText={value => { editedFields.current.add('admissionReason'); setAdmissionReason(value); }} placeholder="Enter reason for admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>3. Condition of Patient on Admission</Text>
      <TextInput value={admissionCondition} onChangeText={value => { editedFields.current.add('admissionCondition'); setAdmissionCondition(value); }} placeholder="Enter condition on admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>4. Condition of Patient on Discharge</Text>
      <TextInput value={dischargeCondition} onChangeText={value => { editedFields.current.add('dischargeCondition'); setDischargeCondition(value); }} placeholder="Enter condition on discharge" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>5. Final Primary Medical Diagnosis</Text>
      <TextInput value={diagnosis} onChangeText={value => { editedFields.current.add('diagnosis'); setDiagnosis(value); }} placeholder="Enter primary diagnosis" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>6. Associated Comorbidities</Text>
      <TextInput value={comorbidities} onChangeText={value => { editedFields.current.add('comorbidities'); setComorbidities(value); }} placeholder="Enter associated comorbidities" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>7. Surgical / Interventional Details (If Applicable)</Text>
      <TextInput value={surgicalDetails} onChangeText={value => { editedFields.current.add('surgicalDetails'); setSurgicalDetails(value); }} multiline placeholder="Enter procedure, date, clinicians and relevant details" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>8. Course in Hospital / Treatment Given</Text>
      <TextInput value={treatment} onChangeText={value => { editedFields.current.add('treatment'); setTreatment(value); }} multiline placeholder="Enter hospital course and treatment" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />

      {/* Discharge medications */}
      <Text style={styles.label}>Discharge Medications</Text>
      <View style={styles.medicationHeader}><Text style={styles.medicationHeaderText}>Medications</Text></View>
      {medications.length === 0 && <Text style={styles.empty}>No medications added yet.</Text>}
      {medications.map((medication, index) => (
        <View key={medication.id} style={styles.medicationCard}>
          <View style={styles.medicationTitleRow}>
            <Text style={styles.title}>Medication {index + 1}</Text>
            <TouchableOpacity onPress={() => handleRemoveMedication(medication.id)} accessibilityRole="button" accessibilityLabel={`Remove medication ${index + 1}`}>
              <Text style={styles.removeText}>Remove</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>Generic name</Text>
          <TextInput value={medication.genericName} onChangeText={value => handleChangeMedication(medication.id, 'genericName', value)} placeholder="Enter generic name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Brand name</Text>
          <TextInput value={medication.brandName} onChangeText={value => handleChangeMedication(medication.id, 'brandName', value)} placeholder="Enter brand name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Dosage</Text>
          <TextInput value={medication.dosage} onChangeText={value => handleChangeMedication(medication.id, 'dosage', value)} placeholder="Enter dosage" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Route</Text>
          <TextInput value={medication.route} onChangeText={value => handleChangeMedication(medication.id, 'route', value)} placeholder="Enter route" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Frequency</Text>
          <TextInput value={medication.frequency} onChangeText={value => handleChangeMedication(medication.id, 'frequency', value)} placeholder="Enter frequency" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Duration</Text>
          <TextInput value={medication.duration} onChangeText={value => handleChangeMedication(medication.id, 'duration', value)} placeholder="Enter duration" placeholderTextColor="#94A3B8" style={styles.input} />
        </View>
      ))}
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleAddMedication} style={styles.outlineButton} accessibilityRole="button"><Text style={styles.addText}>+ Add Medication</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Import from CPOE Prescriptions</Text></TouchableOpacity>
      </View>

      <Text style={styles.label}>Dietary &amp; Activity Directives</Text>
      <TextInput value={directives} onChangeText={value => { editedFields.current.add('directives'); setDirectives(value); }} multiline placeholder="Enter dietary and activity directives" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>Wound / Catheter Care</Text>
      <TextInput value={woundCare} onChangeText={value => { editedFields.current.add('woundCare'); setWoundCare(value); }} multiline placeholder="Enter wound or catheter care instructions" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />

      {/* Signature */}
      <View style={styles.signatureCard}>
        <View style={styles.heading}>
          <FileSignature size={20} color="#946200" />
          <View style={styles.headingText}>
            <Text style={styles.title}>Assigned Doctor / Consultant Signature</Text>
            <Text style={styles.muted}>Signing is not connected yet.</Text>
          </View>
        </View>
        <Text style={styles.label}>Assigned Doctor / Consultant</Text>
        <View style={styles.readOnly}><Text style={styles.body}>{patient.doctor_name || 'Not available'}</Text></View>
        <Text style={styles.label}>Signing Remarks</Text>
        <TextInput value={signingRemarks} onChangeText={setSigningRemarks} placeholder="Enter signing remarks" placeholderTextColor="#94A3B8" style={styles.input} />
      </View>

      {/* Summary actions */}
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleSaveDraft} disabled={saving || loadingDraft} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: saving || loadingDraft}}>{saving ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Save Draft</Text>}</TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Sign &amp; File Summary</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Print</Text></TouchableOpacity>
      </View>
    </View>
  );
};

export default DischargeSummaryTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 10},
  headingText: {flex: 1},
  icon: {backgroundColor: '#E5F3F4', borderRadius: 6, padding: 9},
  title: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  body: {fontSize: 13, color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  notice: {backgroundColor: '#F1F2FF', borderWidth: 1, borderColor: '#D8DEFF', borderRadius: 6, padding: 12, marginTop: 16},
  noticeTitle: {fontSize: 13, fontWeight: '700', color: '#514FB1'},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  input: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, color: '#173B63', fontSize: 13},
  textarea: {minHeight: 90, textAlignVertical: 'top'},
  medicationHeader: {backgroundColor: '#126797', borderTopLeftRadius: 6, borderTopRightRadius: 6, padding: 12},
  medicationHeaderText: {color: '#FFFFFF', fontSize: 13, fontWeight: '700'},
  empty: {borderWidth: 1, borderColor: '#DBE5EF', padding: 16, textAlign: 'center', color: '#71849A', fontSize: 12},
  medicationCard: {borderWidth: 1, borderColor: '#DBE5EF', padding: 12},
  medicationTitleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  removeText: {fontSize: 13, color: '#C53B3B'},
  errorText: {fontSize: 12, color: '#C53B3B', marginTop: 8},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  outlineButton: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 10},
  disabledText: {fontSize: 12, fontWeight: '600', color: '#94A3B8'},
  addText: {fontSize: 12, fontWeight: '600', color: '#126797'},
  signatureCard: {backgroundColor: '#FFF8DF', borderWidth: 1, borderColor: '#FFE3A1', borderRadius: 6, padding: 12, marginTop: 18},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
});
