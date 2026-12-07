import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {ClipboardList, FileSignature} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import {getDischargeSummaryAiContext, getDischargeSummaryAiDraft, getDischargeSummarySignature, getSavedDischargeSummary, saveDischargeSummary, signDischargeSummary, unsignDischargeSummary} from '../../../../network/api';
import SignatureModal from '../../../../components/signatureModal/SignatureModal';
import type {DischargeSummarySignature, SaveDischargeSummaryPayload} from '../../../../network/api';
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
  const doctor = useSelector((state: RootState) => state.auth.user);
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
  const signatureVerified = useRef(false);
  const dischargeId = useRef<number | null>(null);
  const savedSnapshot = useRef('');
  const followUpDate = useRef<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftError, setDraftError] = useState('');
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [signing, setSigning] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [signingUnconfirmed, setSigningUnconfirmed] = useState(false);
  const [signed, setSigned] = useState(false);
  const [signatureDetails, setSignatureDetails] = useState<DischargeSummarySignature | null>(null);
  const [checkingSignature, setCheckingSignature] = useState(true);
  const [signatureError, setSignatureError] = useState('');
  const [signatureRetry, setSignatureRetry] = useState(0);
  const [existingSigned, setExistingSigned] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    const controller = new AbortController();
    signatureVerified.current = false;
    setCheckingSignature(true);
    setSignatureError('');
    const fetchSignature = async () => {
      if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
        setSignatureError('A valid session and patient admission are required.');
        setCheckingSignature(false);
        return;
      }
      try {
        const response = await getDischargeSummarySignature(accessToken, entityId, patient.ipd_admission_id, controller.signal);
        if (controller.signal.aborted) return;
        if (response.success !== true || !response.data || typeof response.data.is_signed !== 'boolean') {
          throw new Error('Invalid signature status');
        }
        if (response.data.is_signed && !response.data.discharge_id) {
          throw new Error('Missing discharge ID');
        }
        if (dischargeId.current && response.data.discharge_id !== dischargeId.current) {
          throw new Error('Signature does not match the saved summary');
        }
        dischargeId.current = response.data.discharge_id || null;
        setSignatureDetails(response.data.is_signed ? response.data : null);
        setSigned(response.data.is_signed);
        setExistingSigned(response.data.is_signed);
        setSigningUnconfirmed(false);
        if (response.data.is_signed) {
          requestRef.current?.abort();
          requestRef.current = null;
          setLoadingDraft(false);
          const summary = await getSavedDischargeSummary(accessToken, entityId, patient.ipd_admission_id, controller.signal);
          if (controller.signal.aborted) return;
          const data = summary.data;
          if (summary.success !== true || !data || data.discharge_id !== response.data.discharge_id || data.entity_id !== entityId || data.patient_id !== patient.patient_id || data.ipd_admission_id !== patient.ipd_admission_id || !Array.isArray(data.medications)) {
            throw new Error('Saved summary does not match the selected admission');
          }
          setAdmissionSource(data.admission_source || '');
          setAdmissionReason(data.reason_for_admission || '');
          setAdmissionCondition(data.condition_on_admission || '');
          setDischargeCondition(data.condition_on_discharge || '');
          setDiagnosis(data.final_diagnosis || '');
          setComorbidities(data.comorbidities || '');
          setSurgicalDetails(data.procedures || '');
          setTreatment(data.treatment_course || '');
          setDirectives(data.advice || '');
          setWoundCare(data.follow_up || '');
          followUpDate.current = data.follow_up_date;
          setMedications(data.medications.map(item => ({
            id: nextMedicationId.current++, genericName: item.generic || '', brandName: item.brand || '',
            dosage: item.dosage || '', route: item.route || '', frequency: item.frequency || '', duration: item.duration || '',
          })));
          setExistingSigned(false);
        }
        signatureVerified.current = true;
      } catch {
        if (!controller.signal.aborted) setSignatureError('Unable to load the signing status or saved summary. Please try again.');
      } finally {
        if (!controller.signal.aborted) setCheckingSignature(false);
      }
    };
    fetchSignature();
    return () => { signatureVerified.current = false; controller.abort(); };
  }, [accessToken, entityId, isActive, patient.ipd_admission_id, patient.patient_id, signatureRetry]);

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
      requestStage = 'AI draft';
      const draft = await getDischargeSummaryAiDraft(accessToken, context, controller.signal);
      if (controller.signal.aborted) return;
      if (draft.ipd_admission_id !== patient.ipd_admission_id || draft.patient_id !== patient.patient_id) {
        throw new Error('Draft does not match selected patient');
      }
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
    if (isActive && accessToken && entityId && signatureVerified.current && !checkingSignature && !signatureError && !signed && !autoLoadStarted.current) {
      autoLoadStarted.current = true;
      syncAiDraft();
    }
  }, [accessToken, entityId, isActive, syncAiDraft, checkingSignature, signatureError, signed]);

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

  const getSummaryPayload = (): SaveDischargeSummaryPayload => ({
      entity_id: entityId!,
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
    });

  const saveCurrentSummary = async (payload: SaveDischargeSummaryPayload) => {
    const response = await saveDischargeSummary(accessToken!, payload);
    if (response.data?.patient_id !== patient.patient_id || response.data?.ipd_admission_id !== patient.ipd_admission_id || !response.data.discharge_id) {
      throw new Error('Saved summary does not match the selected admission');
    }
    dischargeId.current = response.data.discharge_id;
    savedSnapshot.current = JSON.stringify({...payload, discharge_id: response.data.discharge_id});
  };

  const handleSaveDraft = async () => {
    if (savingRef.current || requestRef.current || signed || signingUnconfirmed) return;
    if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
      Alert.alert('Missing information', 'A valid session and patient admission are required.');
      return;
    }
    const payload = getSummaryPayload();
    savingRef.current = true;
    setSaving(true);
    try {
      await saveCurrentSummary(payload);
      Alert.alert('Discharge summary', 'Draft saved successfully.');
    } catch {
      Alert.alert('Unable to confirm save', 'Check the discharge summary before trying again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleSignSummary = () => {
    if (savingRef.current || requestRef.current || signed || signingUnconfirmed) return;
    if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
      Alert.alert('Missing information', 'A valid session and patient admission are required.');
      return;
    }
    setShowSignatureModal(true);
  };

  const handleReopenSummary = async () => {
    if (savingRef.current || checkingSignature || signatureError || existingSigned || !signed || !signatureVerified.current || !accessToken || !entityId || !dischargeId.current) return;
    const expectedDischargeId = dischargeId.current;
    savingRef.current = true;
    setReopening(true);
    // Keep the saved values if the document becomes editable again.
    autoLoadStarted.current = true;
    editedFields.current = new Set(['admissionSource', 'admissionReason', 'admissionCondition', 'dischargeCondition', 'diagnosis', 'comorbidities', 'surgicalDetails', 'treatment', 'directives', 'woundCare', 'medications']);
    try {
      const response = await unsignDischargeSummary(accessToken, entityId, patient.ipd_admission_id);
      if (response.success !== true) throw new Error('Reopening was not confirmed');
      const status = await getDischargeSummarySignature(accessToken, entityId, patient.ipd_admission_id);
      if (status.success !== true || status.data?.is_signed !== false || status.data.discharge_id !== expectedDischargeId) {
        throw new Error('Reopening status could not be verified');
      }
      setSigned(false);
      setSignatureDetails(null);
      setSigningUnconfirmed(false);
      savedSnapshot.current = '';
      Alert.alert('Discharge summary', 'The summary has been reopened for editing and signing.');
    } catch {
      setSigningUnconfirmed(true);
      Alert.alert('Reopening status unconfirmed', 'Check the signing status before making further changes.');
    } finally {
      savingRef.current = false;
      setReopening(false);
    }
  };

  const handleSaveSignature = async (signatureData: string) => {
    if (savingRef.current || requestRef.current || signed || signingUnconfirmed || !accessToken || !entityId) return;
    if (!signatureData.startsWith('data:image/png;base64,')) {
      Alert.alert('Invalid signature', 'Please draw your signature again.');
      return;
    }
    const payload = getSummaryPayload();
    savingRef.current = true;
    setSigning(true);
    setShowSignatureModal(false);
    let signStarted = false;
    try {
      if (!dischargeId.current || savedSnapshot.current !== JSON.stringify(payload)) {
        await saveCurrentSummary(payload);
      }
      signStarted = true;
      const response = await signDischargeSummary(accessToken, entityId, {
        ipd_admission_id: patient.ipd_admission_id,
        signature_data: signatureData,
        sign_remarks: signingRemarks,
      });
      if (response.success && response.data?.is_signed === true && response.data.discharge_id === dischargeId.current) {
        setSignatureDetails(response.data);
        setSigned(true);
        Alert.alert('Discharge summary', response.message || 'Summary signed successfully.');
      } else {
        setSigningUnconfirmed(true);
        Alert.alert('Signing status unconfirmed', 'Verify the summary signing status before making further changes.');
      }
    } catch {
      if (signStarted) {
        setSigningUnconfirmed(true);
        Alert.alert('Signing status unconfirmed', 'Verify the summary signing status before making further changes.');
      } else {
        Alert.alert('Unable to confirm save', 'Check the discharge summary before trying again.');
      }
    } finally {
      savingRef.current = false;
      setSigning(false);
    }
  };

  return (
    <>
    <View style={styles.card}>
      {(signed || signingUnconfirmed) && <Text style={styles.noticeTitle}>{signed ? 'Summary signed' : 'Signing status unconfirmed'}</Text>}
      {checkingSignature && <ActivityIndicator color="#126797" />}
      {!!signatureError && <View><Text style={styles.errorText}>{signatureError}</Text><TouchableOpacity onPress={() => setSignatureRetry(current => current + 1)} accessibilityRole="button"><Text style={styles.addText}>Retry</Text></TouchableOpacity></View>}
      {signingUnconfirmed && !checkingSignature && <TouchableOpacity onPress={() => setSignatureRetry(current => current + 1)} accessibilityRole="button"><Text style={styles.addText}>Check signing status</Text></TouchableOpacity>}
      <View pointerEvents={signed || signingUnconfirmed || saving || signing || reopening || checkingSignature || !!signatureError ? 'none' : 'auto'}>
      {/* Summary heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><ClipboardList size={20} color="#087F8C" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Discharge Summary</Text>
          <Text style={styles.muted}>Responsible: Doctor / Records</Text>
        </View>
      </View>
      {existingSigned ? <Text style={styles.muted}>Signed summary details are not available in this view.</Text> : <>
      {!signed && <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Discharge summary</Text>
        <Text style={styles.muted}>Review the AI draft before saving.</Text>
        {!!draftError && <Text style={styles.errorText}>{draftError}</Text>}
        <TouchableOpacity onPress={syncAiDraft} disabled={loadingDraft || saving} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: loadingDraft || saving}}>
          {loadingDraft ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Refresh AI Draft</Text>}
        </TouchableOpacity>
      </View>}

      {/* Clinical summary */}
      <Text style={styles.label}>1. Admission Source</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={admissionSource} onChangeText={value => { editedFields.current.add('admissionSource'); setAdmissionSource(value); }} placeholder="Enter admission source" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>2. Reason for Admission / Chief Complaints</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={admissionReason} onChangeText={value => { editedFields.current.add('admissionReason'); setAdmissionReason(value); }} placeholder="Enter reason for admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>3. Condition of Patient on Admission</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={admissionCondition} onChangeText={value => { editedFields.current.add('admissionCondition'); setAdmissionCondition(value); }} placeholder="Enter condition on admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>4. Condition of Patient on Discharge</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={dischargeCondition} onChangeText={value => { editedFields.current.add('dischargeCondition'); setDischargeCondition(value); }} placeholder="Enter condition on discharge" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>5. Final Primary Medical Diagnosis</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={diagnosis} onChangeText={value => { editedFields.current.add('diagnosis'); setDiagnosis(value); }} placeholder="Enter primary diagnosis" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>6. Associated Comorbidities</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={comorbidities} onChangeText={value => { editedFields.current.add('comorbidities'); setComorbidities(value); }} placeholder="Enter associated comorbidities" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>7. Surgical / Interventional Details (If Applicable)</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={surgicalDetails} onChangeText={value => { editedFields.current.add('surgicalDetails'); setSurgicalDetails(value); }} multiline placeholder="Enter procedure, date, clinicians and relevant details" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>8. Course in Hospital / Treatment Given</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={treatment} onChangeText={value => { editedFields.current.add('treatment'); setTreatment(value); }} multiline placeholder="Enter hospital course and treatment" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />

      {/* Discharge medications */}
      <Text style={styles.label}>Discharge Medications</Text>
      <View style={styles.medicationHeader}><Text style={styles.medicationHeaderText}>Medications</Text></View>
      {medications.length === 0 && <Text style={styles.empty}>No medications added yet.</Text>}
      {medications.map((medication, index) => (
        <View key={medication.id} style={styles.medicationCard}>
          <View style={styles.medicationTitleRow}>
            <Text style={styles.title}>Medication {index + 1}</Text>
            {!signed && <TouchableOpacity onPress={() => handleRemoveMedication(medication.id)} accessibilityRole="button" accessibilityLabel={`Remove medication ${index + 1}`}>
              <Text style={styles.removeText}>Remove</Text>
            </TouchableOpacity>}
          </View>
          <Text style={styles.label}>Generic name</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.genericName} onChangeText={value => handleChangeMedication(medication.id, 'genericName', value)} placeholder="Enter generic name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Brand name</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.brandName} onChangeText={value => handleChangeMedication(medication.id, 'brandName', value)} placeholder="Enter brand name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Dosage</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.dosage} onChangeText={value => handleChangeMedication(medication.id, 'dosage', value)} placeholder="Enter dosage" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Route</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.route} onChangeText={value => handleChangeMedication(medication.id, 'route', value)} placeholder="Enter route" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Frequency</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.frequency} onChangeText={value => handleChangeMedication(medication.id, 'frequency', value)} placeholder="Enter frequency" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Duration</Text>
          <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={medication.duration} onChangeText={value => handleChangeMedication(medication.id, 'duration', value)} placeholder="Enter duration" placeholderTextColor="#94A3B8" style={styles.input} />
        </View>
      ))}
      {!signed && <View style={styles.actions}>
        <TouchableOpacity onPress={handleAddMedication} style={styles.outlineButton} accessibilityRole="button"><Text style={styles.addText}>+ Add Medication</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Import from CPOE Prescriptions</Text></TouchableOpacity>
      </View>}

      <Text style={styles.label}>Dietary &amp; Activity Directives</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={directives} onChangeText={value => { editedFields.current.add('directives'); setDirectives(value); }} multiline placeholder="Enter dietary and activity directives" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>Wound / Catheter Care</Text>
      <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={woundCare} onChangeText={value => { editedFields.current.add('woundCare'); setWoundCare(value); }} multiline placeholder="Enter wound or catheter care instructions" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      </>}

      {/* Signature */}
      <View style={[styles.signatureCard, signed && styles.signedCard]}>
        <View style={styles.heading}>
          <FileSignature size={20} color="#946200" />
          <View style={styles.headingText}>
            <Text style={styles.title}>Assigned Doctor / Consultant Signature</Text>
            <Text style={styles.muted}>{signed ? 'Summary signed' : 'Save and sign the reviewed summary.'}</Text>
          </View>
        </View>
        {signed && signatureDetails ? <>
          {signatureDetails.signature_data ? <Image source={{uri: signatureDetails.signature_data}} style={styles.signatureImage} resizeMode="contain" /> : null}
          <Text style={styles.label}>Signed by</Text>
          <Text style={styles.body}>{signatureDetails.signed_by_name || 'Not available'}</Text>
          <Text style={styles.label}>Signed on</Text>
          <Text style={styles.body}>{signatureDetails.signed_at && !Number.isNaN(new Date(signatureDetails.signed_at).getTime()) ? new Date(signatureDetails.signed_at).toLocaleString() : 'Not available'}</Text>
          {!!signatureDetails.sign_remarks && <><Text style={styles.label}>Signing Remarks</Text><Text style={styles.body}>{signatureDetails.sign_remarks}</Text></>}
        </> : <>
        <Text style={styles.label}>Assigned Doctor / Consultant</Text>
        <View style={styles.readOnly}><Text style={styles.body}>{patient.doctor_name || 'Not available'}</Text></View>
        <Text style={styles.label}>Signing Remarks</Text>
        <TextInput editable={!signed && !signingUnconfirmed && !checkingSignature && !signatureError && !saving && !signing} value={signingRemarks} onChangeText={setSigningRemarks} placeholder="Enter signing remarks" placeholderTextColor="#94A3B8" style={styles.input} />
        </>}
      </View>

      {/* Summary actions */}
      <View style={styles.actions}>
        {!signed && <TouchableOpacity onPress={handleSaveDraft} disabled={saving || loadingDraft} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: saving || loadingDraft}}>{saving ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Save Draft</Text>}</TouchableOpacity>}
        {!signed && <TouchableOpacity onPress={handleSignSummary} disabled={saving || loadingDraft || signing || signed || signingUnconfirmed} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: saving || loadingDraft || signing || signed || signingUnconfirmed}}>{signing ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Sign &amp; File Summary</Text>}</TouchableOpacity>}
      </View>
      </View>
      {signed && <View style={styles.actions}>
        <TouchableOpacity onPress={handleReopenSummary} disabled={reopening || signingUnconfirmed || checkingSignature || !!signatureError || existingSigned} style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: reopening || signingUnconfirmed || checkingSignature || !!signatureError || existingSigned, busy: reopening}}>
          {reopening ? <ActivityIndicator color="#126797" /> : <Text style={styles.addText}>Re-open for Signature</Text>}
        </TouchableOpacity>
      </View>}
    </View>
    <SignatureModal visible={showSignatureModal} doctorName={[doctor?.title, doctor?.first_name, doctor?.middle_name, doctor?.last_name].filter(Boolean).join(' ')} onClose={() => setShowSignatureModal(false)} onSave={handleSaveSignature} />
    </>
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
  signedCard: {backgroundColor: '#E6F7E9', borderColor: '#B9E5C1'},
  signatureImage: {width: 180, height: 90, backgroundColor: '#FFFFFF', marginTop: 12},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
});
