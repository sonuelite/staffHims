import React from 'react';
import {ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import DoctorHeader from '../../../../components/doctorHeader/DoctorHeader';
import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';
import type {RootStackParamList} from '../../../../navigator/StackNavigator';
import {getOtAnesthesiaTechniques, getOtAnesthesiologists, getOtPreOpAssessment, getOtSurgeryTypes, getOtTimeOut, getOtWorkflowStatus, getPatientAllergies} from '../../../../network/api';
import type {OtAnesthesiaTechnique, OtAnesthesiologist, OtPreOpAssessment, OtSurgeryType, OtTimeOut, OtWorkflowStatus, PatientAllergy} from '../../../../network/api';
import type {RootState} from '../../../../store/store';

type Props = NativeStackScreenProps<RootStackParamList, 'TimeOutOt'>;

const TimeOutOt = ({navigation, route}: Props) => {
  const {otCase} = route.params;
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [workflow, setWorkflow] = React.useState<OtWorkflowStatus | null>(null);
  const [allergies, setAllergies] = React.useState<PatientAllergy[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [allergyError, setAllergyError] = React.useState('');
  const [timeOut, setTimeOut] = React.useState<OtTimeOut | null>(null);
  const [timeOutLoading, setTimeOutLoading] = React.useState(true);
  const [timeOutError, setTimeOutError] = React.useState('');
  const [retryCount, setRetryCount] = React.useState(0);
  const [anesthesiologists, setAnesthesiologists] = React.useState<OtAnesthesiologist[]>([]);
  const [anesthesiologistsLoading, setAnesthesiologistsLoading] = React.useState(true);
  const [anesthesiologistsError, setAnesthesiologistsError] = React.useState('');
  const [anesthesiologistRetryCount, setAnesthesiologistRetryCount] = React.useState(0);
  const [selectedAnesthesiologistId, setSelectedAnesthesiologistId] = React.useState<string | null>(null);
  const [anesthesiologistOpen, setAnesthesiologistOpen] = React.useState(false);
  const [anesthesiaTechniques, setAnesthesiaTechniques] = React.useState<OtAnesthesiaTechnique[]>([]);
  const [techniquesLoading, setTechniquesLoading] = React.useState(true);
  const [techniquesError, setTechniquesError] = React.useState('');
  const [techniquesRetryCount, setTechniquesRetryCount] = React.useState(0);
  const [selectedTechniqueId, setSelectedTechniqueId] = React.useState<string | null>(null);
  const [techniqueOpen, setTechniqueOpen] = React.useState(false);
  const [surgeryTypes, setSurgeryTypes] = React.useState<OtSurgeryType[]>([]);
  const [surgeryTypesLoading, setSurgeryTypesLoading] = React.useState(true);
  const [surgeryTypesError, setSurgeryTypesError] = React.useState('');
  const [surgeryTypesRetryCount, setSurgeryTypesRetryCount] = React.useState(0);
  const [selectedSurgeryTypeId, setSelectedSurgeryTypeId] = React.useState<string | null>(null);
  const [surgeryTypeOpen, setSurgeryTypeOpen] = React.useState(false);
  const [preOpAssessment, setPreOpAssessment] = React.useState<OtPreOpAssessment | null>(null);
  const [preOpLoading, setPreOpLoading] = React.useState(true);
  const [preOpError, setPreOpError] = React.useState('');
  const [preOpRetryCount, setPreOpRetryCount] = React.useState(0);

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchPreOpAssessment = async () => {
      setPreOpAssessment(null);
      setPreOpError('');
      if (!accessToken || !entityId || !otCase.uid || otCase.entity_id !== entityId || !otCase.patient_id || !otCase.preop_id || !otCase.ipd_admission_id || otCase.admission_type !== 'IPD') {
        setPreOpError('Pre-op assessment is unavailable for this admission.');
        setPreOpLoading(false);
        return;
      }
      setPreOpLoading(true);
      try {
        const response = await getOtPreOpAssessment(accessToken, entityId, otCase.uid, controller.signal);
        const data = response.data;
        if (!response.success || !data || data.is_deleted || data.entity_id !== entityId || data.uid !== otCase.uid || data.preop_id !== otCase.preop_id || data.patient_id !== otCase.patient_id || data.ipd_admission_id !== otCase.ipd_admission_id) throw new Error('Invalid pre-op assessment');
        if (!controller.signal.aborted) setPreOpAssessment(data);
      } catch {
        if (!controller.signal.aborted) setPreOpError('Unable to load the pre-op nurse.');
      } finally {
        if (!controller.signal.aborted) setPreOpLoading(false);
      }
    };
    fetchPreOpAssessment();
    return () => controller.abort();
  // Changing preOpRetryCount retries the request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, otCase.preop_id, otCase.patient_id, otCase.ipd_admission_id, otCase.admission_type, preOpRetryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchSurgeryTypes = async () => {
      setSurgeryTypes([]);
      setSurgeryTypesError('');
      setSelectedSurgeryTypeId(null);
      setSurgeryTypeOpen(false);
      if (!accessToken || !entityId || entityId !== otCase.entity_id || !otCase.uid) {
        setSurgeryTypesError('Valid session and OT case information are required.');
        setSurgeryTypesLoading(false);
        return;
      }
      setSurgeryTypesLoading(true);
      try {
        const result = await getOtSurgeryTypes(accessToken, entityId, otCase.uid, controller.signal);
        if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid surgery types');
        if (!controller.signal.aborted) setSurgeryTypes(result.data);
      } catch {
        if (!controller.signal.aborted) setSurgeryTypesError('Unable to load surgery types.');
      } finally {
        if (!controller.signal.aborted) setSurgeryTypesLoading(false);
      }
    };
    fetchSurgeryTypes();
    return () => controller.abort();
  // Changing surgeryTypesRetryCount retries the request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, surgeryTypesRetryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchAnesthesiaTechniques = async () => {
      setAnesthesiaTechniques([]);
      setTechniquesError('');
      setSelectedTechniqueId(null);
      setTechniqueOpen(false);
      if (!accessToken || !entityId || entityId !== otCase.entity_id || !otCase.uid) {
        setTechniquesError('Valid session and OT case information are required.');
        setTechniquesLoading(false);
        return;
      }
      setTechniquesLoading(true);
      try {
        const result = await getOtAnesthesiaTechniques(accessToken, entityId, otCase.uid, controller.signal);
        if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid anesthesia techniques');
        if (!controller.signal.aborted) setAnesthesiaTechniques(result.data.filter(item => item.entity_id === entityId));
      } catch {
        if (!controller.signal.aborted) setTechniquesError('Unable to load anesthesia techniques.');
      } finally {
        if (!controller.signal.aborted) setTechniquesLoading(false);
      }
    };
    fetchAnesthesiaTechniques();
    return () => controller.abort();
  // Changing techniquesRetryCount retries the request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, techniquesRetryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchAnesthesiologists = async () => {
      setAnesthesiologists([]);
      setAnesthesiologistsError('');
      setSelectedAnesthesiologistId(null);
      setAnesthesiologistOpen(false);
      if (!accessToken || !entityId || entityId !== otCase.entity_id || !otCase.uid) {
        setAnesthesiologistsError('Valid session and OT case information are required.');
        setAnesthesiologistsLoading(false);
        return;
      }
      setAnesthesiologistsLoading(true);
      try {
        const result = await getOtAnesthesiologists(accessToken, entityId, otCase.uid, controller.signal);
        if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid anesthesiologist list');
        if (!controller.signal.aborted) setAnesthesiologists(result.data.filter(item => item.primary_entity_id === entityId));
      } catch {
        if (!controller.signal.aborted) setAnesthesiologistsError('Unable to load anesthesiologists.');
      } finally {
        if (!controller.signal.aborted) setAnesthesiologistsLoading(false);
      }
    };
    fetchAnesthesiologists();
    return () => controller.abort();
  // Changing anesthesiologistRetryCount retries the request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, anesthesiologistRetryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchTimeOut = async () => {
      setTimeOut(null);
      setSelectedAnesthesiologistId(null);
      setAnesthesiologistOpen(false);
      setSelectedTechniqueId(null);
      setTechniqueOpen(false);
      setSelectedSurgeryTypeId(null);
      setSurgeryTypeOpen(false);
      setTimeOutError('');
      if (!accessToken || !entityId || entityId !== otCase.entity_id || !otCase.uid) {
        setTimeOutError('Valid session and OT case information are required.');
        setTimeOutLoading(false);
        return;
      }
      setTimeOutLoading(true);
      try {
        const result = await getOtTimeOut(accessToken, entityId, otCase.uid, controller.signal);
        const data = result.data;
        if (!result.success || (data && (data.is_deleted || data.entity_id !== entityId || data.uid !== otCase.uid || data.preop_id !== otCase.preop_id || data.patient_id !== otCase.patient_id || data.ipd_admission_id !== otCase.ipd_admission_id || !Array.isArray(data.responses) || data.responses.some(item => item.entity_id !== entityId || item.timeout_id !== data.timeout_id)))) throw new Error('Invalid time-out details');
        if (!controller.signal.aborted) setTimeOut(data);
      } catch {
        if (!controller.signal.aborted) setTimeOutError('Unable to load Time-Out details.');
      } finally {
        if (!controller.signal.aborted) setTimeOutLoading(false);
      }
    };
    fetchTimeOut();
    return () => controller.abort();
  // Changing retryCount retries the request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, otCase.preop_id, otCase.patient_id, otCase.ipd_admission_id, retryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchCaseDetails = async () => {
      setWorkflow(null);
      setAllergies([]);
      setAllergyError('');
      if (!accessToken || !entityId || entityId !== otCase.entity_id || !otCase.uid || !otCase.patient_id || !otCase.ipd_admission_id || otCase.admission_type !== 'IPD') {
        setAllergyError('Allergy records are unavailable for this admission. Verify the clinical record.');
        setLoading(false);
        return;
      }
      setLoading(true);
      const [workflowResult, allergyResult] = await Promise.allSettled([
        getOtWorkflowStatus(accessToken, entityId, otCase.uid, controller.signal),
        getPatientAllergies(accessToken, entityId, otCase.patient_id, otCase.ipd_admission_id, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      if (workflowResult.status === 'fulfilled' && workflowResult.value.success && Array.isArray(workflowResult.value.data?.stages)) setWorkflow(workflowResult.value.data);
      if (allergyResult.status === 'fulfilled' && allergyResult.value.success && Array.isArray(allergyResult.value.data) && allergyResult.value.data.every(item => item.entity_id === entityId && item.patient_id === otCase.patient_id && item.ipd_admission_id === otCase.ipd_admission_id)) {
        setAllergies(allergyResult.value.data.filter(item => !item.is_deleted));
      } else {
        setAllergyError('Unable to load allergy records. Verify the clinical record.');
      }
      setLoading(false);
    };
    fetchCaseDetails();
    return () => controller.abort();
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, otCase.patient_id, otCase.ipd_admission_id, otCase.admission_type]));

  const getResponse = (key: string) => timeOut?.responses.find(item => item.field_key === key)?.field_value;
  const getCheck = (key: string) => {
    const value = getResponse(key);
    return value === 'true' ? '☑' : value === 'false' ? '☐' : 'Unavailable ·';
  };
  const getSignatureStatus = (signature: string | null | undefined, signedAt: string | null | undefined) => signedAt ? 'Signed' : signature ? 'Signature present; signed time unavailable' : 'Not signed';
  const savedAnesthesiologistId = timeOut?.anesthesiologist_id != null ? String(timeOut.anesthesiologist_id) : '';
  const canEditTimeOut = !!timeOut && timeOut.status === 'PENDING' && !timeOut.surgeon_signature && !timeOut.surgeon_signed_at && !timeOut.anesthetist_signature && !timeOut.anesthetist_signed_at && !timeOut.nurse_signature && !timeOut.nurse_signed_at && !timeOutLoading && !timeOutError;
  const anesthesiologistOptions = anesthesiologists.map(item => ({id: String(item.employee_id), label: item.anesthesiologist_name}));
  const savedAnesthesiologistName = timeOut?.anesthesiologist_name || getResponse('anesthesiologistName');
  if (savedAnesthesiologistId && savedAnesthesiologistName && !anesthesiologistOptions.some(item => item.id === savedAnesthesiologistId)) {
    anesthesiologistOptions.push({id: savedAnesthesiologistId, label: savedAnesthesiologistName});
  }
  const savedTechniqueId = timeOut?.anesthesia_technique_id != null ? String(timeOut.anesthesia_technique_id) : '';
  const savedSurgeryTypeId = timeOut?.surgery_type_id != null ? String(timeOut.surgery_type_id) : '';
  const savedTechniqueName = timeOut?.anesthesia_technique || getResponse('anesthesiaTechnique');
  const techniqueOptions = anesthesiaTechniques.map(item => ({id: String(item.id), label: item.anaesthetist_type_name.trim(), disabled: item.status !== 1}));
  if (savedTechniqueId && savedTechniqueName && !techniqueOptions.some(item => item.id === savedTechniqueId)) {
    techniqueOptions.push({id: savedTechniqueId, label: savedTechniqueName, disabled: true});
  }

  return (
    <View style={styles.container}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button"><Text style={styles.back}>← Back to Sign-In</Text></TouchableOpacity>
        <View style={styles.headingCard}>
          <Text style={styles.eyebrow}>OPERATION THEATRE</Text>
          <Text style={styles.heading}>Perioperative Workflow</Text>
          <Text style={styles.helper}>Stage 2 of 8</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stages}>
          {workflow ? workflow.stages.map(stage => (
            <View key={stage.id} style={[styles.stage, stage.id === 2 && styles.activeStage]}>
              <Text style={[styles.stageText, stage.id === 2 && styles.activeText]}>{stage.done ? '✓' : stage.id}  {stage.title}</Text>
              <Text style={[styles.helper, stage.id === 2 && styles.activeText]}>{stage.done ? 'Completed' : stage.saved ? 'Saved · Incomplete' : 'Not saved'}</Text>
            </View>
          )) : <Text style={styles.helper}>{loading ? 'Loading workflow status...' : 'Workflow status unavailable'}</Text>}
        </ScrollView>

        {/* Patient and allergy information */}
        <View style={styles.card}>
          <Text style={styles.patientName}>{otCase.patient_name}</Text>
          <Text style={styles.helper}>UHID: {otCase.uhid || 'Not available'}  ·  {otCase.admission_type}: {otCase.ipd_no || otCase.icu_no || 'Not available'}</Text>
          <Text style={styles.label}>Doctor</Text><Text style={styles.value}>{otCase.doctor_name || 'Not available'}</Text>
          <Text style={styles.label}>Surgery Name (Pre-Op)</Text><Text style={styles.value}>{otCase.surgery_name || 'Not available'}</Text>
          <Text style={styles.label}>Pre-op Nurse</Text><Text style={styles.value}>{otCase.nurse_name || 'Not available'}</Text>
        </View>
        <View style={[styles.card, styles.allergyCard]}>
          <Text style={styles.allergyTitle}>⚠  Patient Allergy Information</Text>
          {loading ? <ActivityIndicator color="#DC3545" /> : allergyError ? <Text style={styles.helper}>{allergyError}</Text> : allergies.length === 0 ? <Text style={styles.helper}>No allergy records returned. Verify allergy status in the clinical record.</Text> : allergies.map(allergy => (
            <View key={allergy.allergy_id} style={styles.allergyRow}>
              <Text style={styles.allergyTitle}>{allergy.allergy_type || 'Unknown'}  ·  {allergy.allergy_name || 'Name unavailable'}</Text>
              <Text style={styles.helper}>Reaction: {allergy.reaction || 'Not recorded'}</Text>
              <Text style={styles.helper}>Severity: {allergy.severity || 'Not recorded'}  ·  {allergy.verified ? 'Verified' : 'Not verified'}</Text>
            </View>
          ))}
        </View>

        <View style={styles.intro}>
          <Text style={styles.eyebrow}>STAGE 2 OF 8  ·  OPERATING THEATRE</Text>
          <Text style={styles.heading}>Operating Theatre Time-Out</Text>
          <Text style={styles.helper}>Final team confirmation immediately before incision. Confirm patient identity, procedure, site, equipment and clinical readiness.</Text>
          {timeOutLoading ? <ActivityIndicator color="#104A7D" /> : timeOutError ? <View><Text style={styles.notice}>{timeOutError}</Text><TouchableOpacity onPress={() => setRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.back}>Try Again</Text></TouchableOpacity></View> : !timeOut ? <Text style={styles.notice}>No Time-Out details returned for this case.</Text> : <Text style={styles.notice}>Status: {timeOut.status}</Text>}
          <Text style={styles.helper}>Time-Out details are read-only. Dropdown selections are temporary and cannot be saved yet.</Text>
        </View>
        {/* Time-Out checklist */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Multidisciplinary Confirmation Triad</Text>
          <Text style={styles.check}>{getCheck('teamIntroductions')}  1. Team Introductions *</Text><Text style={styles.description}>All team members introduced by name and clinical role.</Text>
          <Text style={styles.check}>{getCheck('identityProcedure')}  2. Identity & Procedure *</Text><Text style={styles.description}>Confirm patient identity and exact planned procedure.</Text>
          <Text style={styles.check}>{getCheck('correctSiteSide')}  3. Correct Site & Side *</Text><Text style={styles.description}>Incision landmark and correct side verbally confirmed.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Surgeon Briefing</Text>
          <Text style={styles.check}>{getCheck('surgeonBriefing')}  Critical or non-routine steps reviewed</Text>
          <Text style={styles.label}>Procedure</Text><TextInput style={styles.input} value={getResponse('procedureName') || ''} editable={false} placeholder="Not available" />
          <CpoeDropdown
            label="Surgery Type"
            placeholder={surgeryTypesLoading ? 'Loading surgery types...' : savedSurgeryTypeId ? 'Saved surgery type unavailable' : 'Select Surgery Type'}
            options={surgeryTypes.map(item => ({id: String(item.id), label: item.surgery_name.trim()}))}
            value={selectedSurgeryTypeId ?? savedSurgeryTypeId}
            onSelect={id => { setSelectedSurgeryTypeId(id); setSurgeryTypeOpen(false); }}
            open={surgeryTypeOpen}
            onToggle={() => setSurgeryTypeOpen(open => !open)}
            disabled={!canEditTimeOut || surgeryTypesLoading || !!surgeryTypesError}
            emptyText="No surgery types available."
          />
          {surgeryTypesError ? <View><Text style={styles.notice}>{surgeryTypesError}</Text><TouchableOpacity onPress={() => setSurgeryTypesRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.back}>Try Again</Text></TouchableOpacity></View> : null}
          {selectedSurgeryTypeId !== null && selectedSurgeryTypeId !== savedSurgeryTypeId ? <Text style={styles.notice}>Selection is not saved and will be lost when leaving this screen.</Text> : null}
          <Text style={styles.label}>Expected Duration (min)</Text><TextInput style={styles.input} value={getResponse('expectedDuration') || ''} editable={false} placeholder="Not recorded" />
          <Text style={styles.label}>Anticipated Blood Loss (mL)</Text><TextInput style={styles.input} value={getResponse('anticipatedBloodLoss') || ''} editable={false} placeholder="Not recorded" />
        </View>
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, styles.orange]}>Anesthesia Team Briefing</Text>
          <Text style={styles.check}>{getCheck('anesthesiaBriefing')}  Airway and hemodynamic stability reviewed</Text>
          <CpoeDropdown
            label="Anesthesiologist"
            placeholder={anesthesiologistsLoading ? 'Loading anesthesiologists...' : savedAnesthesiologistId ? 'Saved anesthesiologist unavailable' : savedAnesthesiologistName || 'Select Anesthesiologist'}
            options={anesthesiologistOptions}
            value={selectedAnesthesiologistId ?? savedAnesthesiologistId}
            onSelect={id => { setSelectedAnesthesiologistId(id); setAnesthesiologistOpen(false); }}
            open={anesthesiologistOpen}
            onToggle={() => setAnesthesiologistOpen(open => !open)}
            disabled={!canEditTimeOut || anesthesiologistsLoading || !!anesthesiologistsError}
            emptyText="No anesthesiologists available."
          />
          {anesthesiologistsError ? <View><Text style={styles.notice}>{anesthesiologistsError}</Text><TouchableOpacity onPress={() => setAnesthesiologistRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.back}>Try Again</Text></TouchableOpacity></View> : null}
          {selectedAnesthesiologistId !== null && selectedAnesthesiologistId !== savedAnesthesiologistId ? <Text style={styles.notice}>Selection is not saved and will be lost when leaving this screen.</Text> : null}
          <CpoeDropdown
            label="Anesthesia Technique"
            placeholder={techniquesLoading ? 'Loading anesthesia techniques...' : savedTechniqueId ? 'Saved technique unavailable' : savedTechniqueName || 'Select Anesthesia Technique'}
            options={techniqueOptions}
            value={selectedTechniqueId ?? savedTechniqueId}
            onSelect={id => { setSelectedTechniqueId(id); setTechniqueOpen(false); }}
            open={techniqueOpen}
            onToggle={() => setTechniqueOpen(open => !open)}
            disabled={!canEditTimeOut || techniquesLoading || !!techniquesError}
            emptyText="No anesthesia techniques available."
          />
          {techniquesError ? <View><Text style={styles.notice}>{techniquesError}</Text><TouchableOpacity onPress={() => setTechniquesRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.back}>Try Again</Text></TouchableOpacity></View> : null}
          {selectedTechniqueId !== null && selectedTechniqueId !== savedTechniqueId ? <Text style={styles.notice}>Selection is not saved and will be lost when leaving this screen.</Text> : null}
          <Text style={styles.label}>Vascular Access</Text><TextInput style={styles.input} value={getResponse('vascularAccess') || ''} editable={false} placeholder="Not recorded" />
        </View>
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, styles.green]}>Nursing Team Sterility Check</Text>
          <Text style={styles.check}>{getCheck('nursingSterility')}  Autoclave sterility indicators confirmed</Text>
          <Text style={styles.check}>{getCheck('implantsVerified')}  Implants, sutures and specialized trays verified</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.value}>{getCheck('antibioticProphylaxis')}  Antibiotic Prophylaxis Administered within 60 min?</Text>
          <Text style={styles.helper}>Verify prescribed antibiotic, administration time and clinical record.</Text>
          <Text style={styles.label}>Antibiotic Details</Text><TextInput style={styles.input} value={getResponse('antibioticDetails') || ''} editable={false} placeholder="Not recorded" />
        </View>
        <View style={styles.card}>
          <Text style={styles.value}>{getCheck('diagnosticImaging')}  Essential Diagnostic Imaging Displayed?</Text>
          <Text style={styles.helper}>Verify required imaging is available and displayed for the procedure.</Text>
          <Text style={styles.label}>Imaging Details</Text><TextInput style={styles.input} value={getResponse('imagingDetails') || ''} editable={false} placeholder="Not recorded" />
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>OT Nurse Assignment</Text>
          <Text style={styles.label}>Pre-op Assessment Nurse</Text>
          {preOpLoading ? <ActivityIndicator color="#104A7D" /> : preOpError ? (
            <View><Text style={styles.helper}>{preOpError}</Text><TouchableOpacity onPress={() => setPreOpRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.back}>Try Again</Text></TouchableOpacity></View>
          ) : (
            <View><Text style={styles.value}>{preOpAssessment?.nurse_name || 'Nurse unavailable'}</Text>{preOpAssessment?.nurse_id != null ? <Text style={styles.helper}>Nurse ID: {preOpAssessment.nurse_id}</Text> : null}</View>
          )}
          {timeOut && (getResponse('circulatingNurse') || timeOut.nurse_id != null) ? <View><Text style={styles.label}>Time-Out Nurse</Text><Text style={styles.value}>{getResponse('circulatingNurse') || `ID: ${timeOut.nurse_id}`}</Text></View> : null}
        </View>
        <View style={styles.card}><Text style={styles.sectionTitle}>Final Time-Out Confirmation</Text><Text style={styles.check}>{getCheck('timeoutConfirmed')}  Responsible clinical team confirms all Time-Out checks. *</Text></View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Clinical Team E-Signatures</Text>
          <View style={styles.signatureBox}>
            <Text style={styles.value}>Anesthetist</Text>
            <Text style={styles.helper}>{timeOut ? getSignatureStatus(timeOut.anesthetist_signature, timeOut.anesthetist_signed_at) : 'Unavailable'}</Text>
            {timeOut?.anesthetist_signature?.startsWith('data:image/') ? <Image source={{uri: timeOut.anesthetist_signature}} style={styles.signatureImage} resizeMode="contain" accessibilityLabel="Anesthetist saved signature" /> : timeOut?.anesthetist_signed_at ? <Text style={styles.helper}>Signature image unavailable.</Text> : null}
          </View>
          <View style={styles.signatureBox}>
            <Text style={styles.value}>Surgeon</Text>
            <Text style={styles.helper}>{timeOut ? getSignatureStatus(timeOut.surgeon_signature, timeOut.surgeon_signed_at) : 'Unavailable'}</Text>
            {timeOut?.surgeon_signature?.startsWith('data:image/') ? <Image source={{uri: timeOut.surgeon_signature}} style={styles.signatureImage} resizeMode="contain" accessibilityLabel="Surgeon saved signature" /> : timeOut?.surgeon_signed_at ? <Text style={styles.helper}>Signature image unavailable.</Text> : null}
          </View>
          <View style={styles.signatureBox}>
            <Text style={styles.value}>Nurse</Text>
            <Text style={styles.helper}>{timeOut ? getSignatureStatus(timeOut.nurse_signature, timeOut.nurse_signed_at) : 'Unavailable'}</Text>
            {timeOut?.nurse_signature?.startsWith('data:image/') ? <Image source={{uri: timeOut.nurse_signature}} style={styles.signatureImage} resizeMode="contain" accessibilityLabel="Nurse saved signature" /> : timeOut?.nurse_signed_at ? <Text style={styles.helper}>Signature image unavailable.</Text> : null}
          </View>
        </View>
        <View style={styles.disabledButton}><Text style={styles.buttonText}>Save Time-Out</Text></View>
        <View style={styles.footer}><TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button"><Text style={styles.back}>← Previous</Text></TouchableOpacity><Text style={styles.helper}>Stage 2 / 8</Text></View>
      </ScrollView>
    </View>
  );
};

export default TimeOutOt;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F1F5F9'}, content: {padding: 16, paddingBottom: 32},
  back: {color: '#104A7D', fontSize: 13, fontWeight: '600', marginBottom: 14},
  headingCard: {backgroundColor: '#FFF', borderRadius: 14, padding: 16, borderLeftWidth: 4, borderLeftColor: '#078BCB'},
  eyebrow: {color: '#078BCB', fontSize: 10, fontWeight: '700'}, heading: {color: '#153B60', fontSize: 21, fontWeight: '700', marginTop: 6},
  helper: {fontSize: 11, color: '#71849A', marginTop: 5}, stages: {gap: 8, paddingVertical: 14},
  stage: {padding: 12, backgroundColor: '#E7EDF4', borderRadius: 10}, activeStage: {backgroundColor: '#104A7D'}, stageText: {color: '#71849A', fontSize: 12, fontWeight: '700'}, activeText: {color: '#FFF'},
  card: {backgroundColor: '#FFF', borderWidth: 1, borderColor: '#DEE8F2', borderRadius: 12, padding: 14, marginBottom: 12},
  patientName: {color: '#153B60', fontSize: 16, fontWeight: '700'}, label: {fontSize: 12, color: '#173B60', fontWeight: '600', marginTop: 12}, value: {fontSize: 13, color: '#173B60', fontWeight: '600', marginTop: 4},
  allergyCard: {borderColor: '#F6CBCD', backgroundColor: '#FFFAFA'}, allergyTitle: {color: '#C53030', fontSize: 13, fontWeight: '700'}, allergyRow: {borderWidth: 1, borderColor: '#F6CBCD', borderRadius: 8, padding: 10, marginTop: 10},
  intro: {paddingVertical: 16}, notice: {color: '#8A5A00', fontSize: 12, marginTop: 12}, sectionTitle: {color: '#0785AF', fontSize: 13, fontWeight: '700', marginBottom: 6}, orange: {color: '#D97706'}, green: {color: '#059669'},
  check: {color: '#173B60', fontSize: 13, marginTop: 12}, description: {color: '#71849A', fontSize: 11, marginTop: 3, marginLeft: 20}, input: {borderWidth: 1, borderColor: '#D5E1ED', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginTop: 6, color: '#173B60', fontSize: 13},
  signatureBox: {borderWidth: 1, borderColor: '#DEE8F2', borderRadius: 8, padding: 12, marginTop: 8}, signatureImage: {width: '100%', height: 100, marginTop: 8, backgroundColor: '#FFFFFF'},
  disabledButton: {alignSelf: 'flex-end', backgroundColor: '#B7C8D4', borderRadius: 7, padding: 12}, buttonText: {color: '#FFF', fontWeight: '700'}, footer: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 20},
});
