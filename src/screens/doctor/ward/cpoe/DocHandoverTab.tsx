import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {ArrowDown, ChevronDown, ChevronUp, ClipboardList, RefreshCw} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';
import SignatureModal from '../../../../components/signatureModal/SignatureModal';
import {createCpoeDoctorHandover, getCpoeDoctorHandoverHistory, getCpoeHandoverDoctors} from '../../../../network/api';
import type {CpoeDoctorHandoverHistory, CpoeHandoverDoctor, CreateCpoeDoctorHandoverPayload} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

const fields = [
  {key: 'summary', label: '1. Clinical Summary', placeholder: 'Brief clinical summary, diagnosis, current condition, relevant history...'},
  {key: 'stability', label: '2. Clinical Stability / Early Warning Scores', placeholder: 'Clinical stability, vitals, NEWS/EWS score, deterioration concerns...'},
  {key: 'interventions', label: '3. Key Interventions Completed Today', placeholder: 'Procedures, treatments, investigations, interventions completed today...'},
  {key: 'diagnostics', label: '4. Outstanding / Pending Diagnostic Loops', placeholder: 'Pending lab reports, imaging, cultures, consultations, diagnostic follow-up...'},
  {key: 'medications', label: '5. Medication Changes / Stop Order', placeholder: 'New medications, stopped medications, dose changes, special medication instructions...'},
  {key: 'escalation', label: '6. Specific Escalation Triggers', placeholder: 'Specific conditions that require escalation, urgent review, ICU call, consultant call...'},
  {key: 'discharge', label: '7. Discharge / Disposition Plan', placeholder: 'Expected discharge plan, transfer, follow-up, pending discharge requirements...'},
  {key: 'remarks', label: 'Remarks', placeholder: 'Additional remarks...'},
] as const;

type FieldKey = typeof fields[number]['key'];
type HandoverFields = Record<FieldKey, string>;

const emptyFields: HandoverFields = {
  summary: '', stability: '', interventions: '', diagnostics: '',
  medications: '', escalation: '', discharge: '', remarks: '',
};

const DocHandoverTab = ({patient}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const employeeId = useSelector((state: RootState) => state.auth.user?.employee_id);
  const [form, setForm] = useState<HandoverFields>(emptyFields);
  const [doctors, setDoctors] = useState<CpoeHandoverDoctor[]>([]);
  const [receivingDoctor, setReceivingDoctor] = useState('');
  const [doctorDropdownOpen, setDoctorDropdownOpen] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorsError, setDoctorsError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [signature, setSignature] = useState('');
  const [signedAt, setSignedAt] = useState('');
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionUnconfirmed, setSubmissionUnconfirmed] = useState(false);
  const [history, setHistory] = useState<CpoeDoctorHandoverHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const submittingRef = useRef(false);
  const date = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  const formatHandoverDate = (value: string | null) => {
    if (!value) {
      return 'Not available';
    }
    const parsedDate = new Date(value);
    return Number.isNaN(parsedDate.getTime())
      ? value
      : parsedDate.toLocaleString('en-GB', {day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'});
  };

  useEffect(() => {
    const controller = new AbortController();
    setDoctors([]);
    setReceivingDoctor('');
    setSignature('');
    setSignedAt('');
    setDoctorDropdownOpen(false);

    const fetchHandoverDoctors = async () => {
      if (!accessToken || !entityId || !patient.uid) {
        setDoctorsError('Unable to load doctors. Check your session and patient details.');
        setLoadingDoctors(false);
        return;
      }

      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const response = await getCpoeHandoverDoctors(accessToken, entityId, patient.uid, controller.signal);
        if (!controller.signal.aborted) {
          setDoctors(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setDoctorsError('Unable to load doctors. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDoctors(false);
        }
      }
    };

    fetchHandoverDoctors();
    return () => controller.abort();
  }, [accessToken, entityId, patient.uid, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    setHistory([]);
    setExpandedHistoryId(null);
    const fetchHandoverHistory = async () => {
      if (!accessToken || !entityId || !patient.uid || !patient.ipd_admission_id) {
        setHistoryError('Unable to load history. Check your session and patient admission.');
        setLoadingHistory(false);
        return;
      }
      setLoadingHistory(true);
      setHistoryError('');
      try {
        const records = await getCpoeDoctorHandoverHistory(accessToken, entityId, patient.uid, patient.ipd_admission_id, controller.signal);
        if (!controller.signal.aborted) {
          setHistory(records);
        }
      } catch {
        if (!controller.signal.aborted) {
          setHistoryError('Unable to load handover history. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingHistory(false);
        }
      }
    };
    fetchHandoverHistory();
    return () => controller.abort();
  }, [accessToken, entityId, patient.uid, patient.ipd_admission_id, historyRefresh]);

  useEffect(() => {
    setForm(emptyFields);
    setSignature('');
    setSignedAt('');
    setSubmissionUnconfirmed(false);
    setShowSignatureModal(false);
  }, [patient.uid, patient.ipd_admission_id]);

  const handleSignHandover = () => {
    if (!employeeId || !patient.current_doctor_id || employeeId !== patient.current_doctor_id) {
      Alert.alert('Unable to sign', 'Only the current doctor can sign this handover.');
      return;
    }
    if (!receivingDoctor) {
      Alert.alert('Required field', 'Select a receiving doctor before signing.');
      return;
    }
    setShowSignatureModal(true);
  };

  const handleSaveSignature = (signatureData: string) => {
    if (!signatureData.startsWith('data:image/png;base64,')) {
      Alert.alert('Invalid signature', 'Please draw your signature again.');
      return;
    }
    setSignature(signatureData);
    setSignedAt(new Date().toISOString());
  };

  const handleCreateHandover = async () => {
    if (submittingRef.current || submissionUnconfirmed) {
      return;
    }
    if (!accessToken || !entityId || !employeeId || !patient.uid || !patient.patient_id || !patient.ipd_admission_id || !patient.current_doctor_id) {
      Alert.alert('Missing information', 'A valid session, patient, admission and current doctor are required.');
      return;
    }
    if (employeeId !== patient.current_doctor_id) {
      Alert.alert('Unable to create handover', 'Only the current doctor can create this handover.');
      return;
    }
    const selectedDoctor = doctors.find(doctor => String(doctor.employee_id) === receivingDoctor);
    if (!selectedDoctor || selectedDoctor.employee_id === employeeId || selectedDoctor.employee_id === patient.current_doctor_id) {
      Alert.alert('Required field', 'Select a valid receiving doctor.');
      return;
    }
    if (!signature || !signedAt) {
      Alert.alert('Signature required', 'Sign the handover before creating it.');
      return;
    }

    const now = new Date();
    const handoverDate = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    const payload: CreateCpoeDoctorHandoverPayload = {
      ipd_admission_id: patient.ipd_admission_id,
      patient_id: patient.patient_id,
      entity_id: entityId,
      from_doctor_id: patient.current_doctor_id,
      to_doctor_id: selectedDoctor.employee_id,
      handover_date: handoverDate,
      clinical_summary: form.summary.trim() || null,
      clinical_stability: form.stability.trim() || null,
      key_interventions: form.interventions.trim() || null,
      pending_diagnostic_loops: form.diagnostics.trim() || null,
      medication_changes: form.medications.trim() || null,
      escalation_triggers: form.escalation.trim() || null,
      discharge_disposition_plan: form.discharge.trim() || null,
      from_doctor_signature: signature,
      from_doctor_signed_at: signedAt,
      from_doctor_signature_remarks: null,
      remarks: form.remarks.trim() || null,
      created_by: employeeId,
    };

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await createCpoeDoctorHandover(accessToken, patient.uid, payload);
      setForm(emptyFields);
      setReceivingDoctor('');
      setDoctorDropdownOpen(false);
      setSignature('');
      setSignedAt('');
      setHistoryRefresh(current => current + 1);
      Alert.alert('Handover created', 'The handover has been created and is awaiting acceptance.');
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && !error.response) {
        setSubmissionUnconfirmed(true);
        Alert.alert('Submission unconfirmed', 'The server response was not received. Check the handover status before attempting another submission.');
      } else {
        const message = axios.isAxiosError(error) ? error.response?.data?.message : error instanceof Error ? error.message : undefined;
        Alert.alert('Unable to create handover', typeof message === 'string' ? message : 'Please try again.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Patient and handover details */}
      <View style={styles.card}>
        <View style={styles.detailsRow}>
          <View style={styles.detail}><Text style={styles.muted}>Patient</Text><Text style={styles.value}>{patient.patient_name || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>IPD No.</Text><Text style={styles.value}>{patient.ipd_no || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>Current Doctor</Text><Text style={styles.value}>{patient.doctor_name || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>Handover Date</Text><Text style={styles.value}>{date}</Text></View>
        </View>
      </View>

      {/* Doctor handover form */}
      <View style={styles.card} pointerEvents={submitting || submissionUnconfirmed ? 'none' : 'auto'}>
        <View style={styles.heading}><ClipboardList size={19} color="#126797" /><Text style={styles.title}>Create Doctor Handover</Text></View>
        <Text style={styles.notice}>Current doctor will change only after acceptance</Text>
        <Text style={styles.label}>Current Doctor <Text style={styles.required}>*</Text></Text>
        <View style={styles.readOnly}><Text style={styles.value}>{patient.doctor_name || 'Not available'}</Text></View>
        <Text style={styles.helper}>Current doctor remains unchanged until handover is accepted.</Text>
        <CpoeDropdown
          label="Handover To Doctor"
          placeholder={loadingDoctors ? 'Loading doctors...' : 'Select Receiving Doctor'}
          options={doctors.filter(doctor =>
            doctor.employee_id !== employeeId && doctor.employee_id !== patient.current_doctor_id,
          ).map(doctor => ({
            id: String(doctor.employee_id),
            label: [doctor.title, doctor.first_name, doctor.middle_name, doctor.last_name].filter(Boolean).join(' '),
          }))}
          value={receivingDoctor}
          onSelect={id => {
            if (id !== receivingDoctor) {
              setSignature('');
            }
            setReceivingDoctor(id);
            setDoctorDropdownOpen(false);
          }}
          open={doctorDropdownOpen}
          onToggle={() => setDoctorDropdownOpen(current => !current)}
          disabled={loadingDoctors || !!doctorsError}
          emptyText="No other doctors found."
          required
        />
        {!!doctorsError && (
          <View>
            <Text style={styles.required}>{doctorsError}</Text>
            <TouchableOpacity onPress={() => setRetryCount(current => current + 1)} accessibilityRole="button">
              <Text style={styles.outlineText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {fields.map(field => (
          <View key={field.key}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              value={form[field.key]}
              onChangeText={value => {
                setSignature('');
                setForm(current => ({...current, [field.key]: value}));
              }}
              placeholder={field.placeholder}
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={styles.textarea}
            />
          </View>
        ))}

        <Text style={styles.label}>Current Doctor E-Signature <Text style={styles.required}>*</Text></Text>
        <View style={styles.signatureRow}>
          <Text style={signature ? styles.signatureCaptured : styles.required}>{signature ? 'Signature captured' : 'Signature required'}</Text>
          <TouchableOpacity style={styles.outlineButton} onPress={handleSignHandover} accessibilityRole="button"><Text style={styles.outlineText}>{signature ? 'Sign Again' : 'Sign Handover'}</Text></TouchableOpacity>
        </View>
        {!!signature && <Image source={{uri: signature}} style={styles.signaturePreview} resizeMode="contain" accessibilityLabel="Captured signature" />}
        {!!signature && <Text style={styles.helper}>Signature captured for this draft; it has not been submitted.</Text>}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.clearButton} onPress={() => {setForm(emptyFields); setReceivingDoctor(''); setDoctorDropdownOpen(false); setSignature('');}} accessibilityRole="button"><Text style={styles.clearText}>Clear</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.submitButton, (submitting || submissionUnconfirmed) && styles.disabled]} onPress={handleCreateHandover} disabled={submitting || submissionUnconfirmed} accessibilityRole="button" accessibilityState={{disabled: submitting || submissionUnconfirmed, busy: submitting}}>{submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.submitText}>Create Handover</Text>}</TouchableOpacity>
        </View>
      </View>
      {submissionUnconfirmed && <Text style={styles.required}>Submission unconfirmed. Check the handover status before creating another handover.</Text>}

      {/* Handover history */}
      <View style={styles.card}>
        <View style={styles.historyHeading}>
          <View style={styles.historyTitleContainer}>
            <Text style={styles.title}>Doctor Handover History</Text>
            {!loadingHistory && !historyError && <Text style={styles.historyCount}>{history.length} {history.length === 1 ? 'record' : 'records'}</Text>}
          </View>
          <TouchableOpacity style={styles.refreshButton} disabled={loadingHistory} onPress={() => setHistoryRefresh(current => current + 1)} accessibilityRole="button" accessibilityLabel="Refresh handover history" accessibilityState={{disabled: loadingHistory}}><RefreshCw size={17} color="#126797" /></TouchableOpacity>
        </View>
        {loadingHistory && <ActivityIndicator color="#126797" style={styles.historyContainer} />}
        {!!historyError && (
          <View style={styles.historyContainer}>
            <Text style={styles.required}>{historyError}</Text>
            <TouchableOpacity onPress={() => setHistoryRefresh(current => current + 1)} accessibilityRole="button"><Text style={styles.outlineText}>Retry</Text></TouchableOpacity>
          </View>
        )}
        {!loadingHistory && !historyError && history.length === 0 && <Text style={styles.history}>No doctor handover history found for {patient.ipd_no || 'this admission'}.</Text>}
        {!loadingHistory && !historyError && history.map(record => (
          <View key={record.handover_id} style={styles.historyRecord}>
            <View style={styles.historyHeading}>
              <Text style={styles.historyDate}>{formatHandoverDate(record.handover_at || record.handover_date)}</Text>
              <View style={styles.statusBadge}><Text style={styles.status}>{record.status}</Text></View>
            </View>
            <View style={styles.doctorSection}>
              <Text style={styles.doctorLabel}>FROM DOCTOR</Text>
              <Text style={styles.doctorName}>{record.from_doctor_name || 'Not available'}</Text>
              <ArrowDown size={16} color="#7193AC" style={styles.doctorArrow} />
              <Text style={styles.doctorLabel}>TO DOCTOR</Text>
              <Text style={styles.doctorName}>{record.to_doctor_name || 'Not available'}</Text>
            </View>
            <View style={styles.signatureStatuses}>
              <View style={styles.signatureStatus}><Text style={styles.signatureLabel}>From signature</Text><Text style={record.from_doctor_signed_at ? styles.signatureCaptured : styles.required}>{record.from_doctor_signed_at ? 'Signed' : 'Pending'}</Text></View>
              <View style={styles.signatureStatus}><Text style={styles.signatureLabel}>To signature</Text><Text style={record.to_doctor_signed_at ? styles.signatureCaptured : styles.required}>{record.to_doctor_signed_at ? 'Signed' : 'Pending'}</Text></View>
            </View>
            <TouchableOpacity style={styles.historyViewButton} onPress={() => setExpandedHistoryId(current => current === record.handover_id ? null : record.handover_id)} accessibilityRole="button" accessibilityState={{expanded: expandedHistoryId === record.handover_id}}>
              <Text style={styles.outlineText}>{expandedHistoryId === record.handover_id ? 'Hide details' : 'View details'}</Text>
              {expandedHistoryId === record.handover_id ? <ChevronUp size={17} color="#126797" /> : <ChevronDown size={17} color="#126797" />}
            </TouchableOpacity>
            {expandedHistoryId === record.handover_id && <View style={styles.historyDetails}>{([
              ['Clinical Summary', record.clinical_summary],
              ['Clinical Stability / Early Warning Scores', record.clinical_stability],
              ['Key Interventions Completed Today', record.key_interventions],
              ['Outstanding / Pending Diagnostic Loops', record.pending_diagnostic_loops],
              ['Medication Changes / Stop Order', record.medication_changes],
              ['Specific Escalation Triggers', record.escalation_triggers],
              ['Discharge / Disposition Plan', record.discharge_disposition_plan],
              ['Remarks', record.remarks],
              ['Rejection Reason', record.rejected_reason],
            ] as const).map(([label, value]) => value ? (
              <View key={label}><Text style={styles.historyLabel}>{label}</Text><Text style={styles.historyValue}>{value}</Text></View>
            ) : null)}
              {![record.clinical_summary, record.clinical_stability, record.key_interventions, record.pending_diagnostic_loops, record.medication_changes, record.escalation_triggers, record.discharge_disposition_plan, record.remarks, record.rejected_reason].some(Boolean) && <Text style={styles.helper}>No additional details provided.</Text>}
            </View>}
          </View>
        ))}
      </View>
      <SignatureModal
        visible={showSignatureModal}
        doctorName={patient.doctor_name || 'Current doctor'}
        title="Sign Handover"
        onClose={() => setShowSignatureModal(false)}
        onSave={handleSaveSignature}
      />
    </>
  );
};

export default DocHandoverTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 16, marginBottom: 12},
  detailsRow: {flexDirection: 'row', flexWrap: 'wrap'},
  detail: {width: '50%', marginBottom: 12},
  muted: {fontSize: 12, color: '#71849A'},
  value: {fontSize: 13, fontWeight: '600', color: '#233C57', marginTop: 4},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: '#E5EDF3', paddingBottom: 12},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  notice: {color: '#B85D00', backgroundColor: '#FFF7ED', padding: 10, marginTop: 12, fontSize: 12},
  label: {fontSize: 13, fontWeight: '700', color: '#233C57', marginTop: 16, marginBottom: 7},
  required: {color: '#D42E38', fontSize: 12, fontWeight: '700'},
  readOnly: {borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  helper: {fontSize: 11, color: '#71849A', marginTop: 6},
  textarea: {borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6, padding: 12, minHeight: 90, color: '#233C57', fontSize: 13},
  signatureRow: {flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'},
  signatureCaptured: {color: '#1E7B4F', fontSize: 12, fontWeight: '700'},
  signaturePreview: {width: 200, height: 80, marginTop: 10, borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6},
  outlineButton: {borderWidth: 1, borderColor: '#BFD1E2', borderRadius: 6, padding: 10},
  outlineText: {color: '#126797', fontWeight: '700', fontSize: 13},
  disabled: {opacity: 0.5},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22},
  clearButton: {backgroundColor: '#E2E8F0', borderRadius: 6, padding: 12},
  clearText: {color: '#233C57', fontWeight: '700', fontSize: 13},
  submitButton: {backgroundColor: '#126797', borderRadius: 6, padding: 12},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 13},
  history: {textAlign: 'center', color: '#71849A', fontSize: 13, paddingVertical: 30},
  historyContainer: {paddingVertical: 30},
  historyHeading: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8},
  historyTitleContainer: {flex: 1, minWidth: 0},
  historyCount: {fontSize: 12, color: '#71849A', marginTop: 4},
  refreshButton: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 8},
  historyRecord: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, marginTop: 14, padding: 14, backgroundColor: '#F8FAFC'},
  historyDate: {fontSize: 12, color: '#60778D', flexShrink: 1},
  statusBadge: {backgroundColor: '#E7F3FA', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5},
  doctorSection: {marginTop: 14},
  doctorLabel: {fontSize: 10, fontWeight: '700', color: '#71849A', letterSpacing: 0.4},
  doctorName: {fontSize: 14, fontWeight: '700', color: '#173B63', marginTop: 4},
  doctorArrow: {marginVertical: 7},
  historyLabel: {fontSize: 12, fontWeight: '700', color: '#233C57', marginTop: 10},
  historyValue: {fontSize: 13, color: '#233C57', marginTop: 3},
  status: {color: '#126797', fontSize: 12, fontWeight: '700'},
  signatureStatuses: {flexDirection: 'row', gap: 8, marginTop: 16},
  signatureStatus: {flex: 1, backgroundColor: '#fff', borderRadius: 6, padding: 10},
  signatureLabel: {fontSize: 11, color: '#71849A', marginBottom: 5},
  historyViewButton: {borderTopWidth: 1, borderColor: '#DFE8F1', paddingTop: 12, marginTop: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, minHeight: 44},
  historyDetails: {borderTopWidth: 1, borderColor: '#DFE8F1', marginTop: 8, paddingTop: 4},
});
