import React from 'react';
import {ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ArrowLeft, CheckCircle2, ClipboardCheck, TriangleAlert, UserRound} from 'lucide-react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import DoctorHeader from '../../../../components/doctorHeader/DoctorHeader';
import type {RootStackParamList} from '../../../../navigator/StackNavigator';
import {getOtSignIn, getOtWorkflowStatus, getPatientAllergies} from '../../../../network/api';
import type {OtSignIn, OtWorkflowStatus, PatientAllergy} from '../../../../network/api';
import type {RootState} from '../../../../store/store';

const SAFETY_CHECKS = [
  {key: 'patientIdentity', label: 'Identity, Procedure & Consent Confirmed'},
  {key: 'siteMarking', label: 'Surgical Site Marking Inspected in OT'},
  {key: 'pulseOximeter', label: 'Pulse Oximeter Placed & Functioning'},
  {key: 'anesthesiaMachine', label: 'Anesthesia Machine & Medication Check Complete'},
];

type Props = NativeStackScreenProps<RootStackParamList, 'SignInOt'>;

const SignInOt = ({navigation, route}: Props) => {
  const {otCase} = route.params;
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [signIn, setSignIn] = React.useState<OtSignIn | null>(null);
  const [signInLoading, setSignInLoading] = React.useState(true);
  const [signInError, setSignInError] = React.useState('');
  const [signInRetryCount, setSignInRetryCount] = React.useState(0);
  const [workflow, setWorkflow] = React.useState<OtWorkflowStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [retryCount, setRetryCount] = React.useState(0);
  const [allergies, setAllergies] = React.useState<PatientAllergy[]>([]);
  const [allergiesLoading, setAllergiesLoading] = React.useState(true);
  const [allergiesError, setAllergiesError] = React.useState('');
  const [allergyRetryCount, setAllergyRetryCount] = React.useState(0);

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchWorkflowStatus = async () => {
      setWorkflow(null);
      setError('');
      if (!accessToken || !entityId || !otCase.uid || otCase.entity_id !== entityId) {
        setError('Valid session and OT case information are required.');
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await getOtWorkflowStatus(accessToken, entityId, otCase.uid, controller.signal);
        if (!response.success || !Array.isArray(response.data?.stages)) {
          throw new Error('Invalid workflow status');
        }
        if (!controller.signal.aborted) setWorkflow(response.data);
      } catch {
        if (!controller.signal.aborted) setError('Unable to load workflow stages.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchWorkflowStatus();
    return () => controller.abort();
  // Changing retryCount restarts the request after an error.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, retryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchPatientAllergies = async () => {
      setAllergies([]);
      setAllergiesError('');
      if (!accessToken || !entityId || otCase.entity_id !== entityId || !otCase.patient_id || !otCase.ipd_admission_id || otCase.admission_type !== 'IPD') {
        setAllergiesError('Allergy records are unavailable for this admission. Verify the clinical record.');
        setAllergiesLoading(false);
        return;
      }
      setAllergiesLoading(true);
      try {
        const response = await getPatientAllergies(accessToken, entityId, otCase.patient_id, otCase.ipd_admission_id, controller.signal);
        if (!response.success || !Array.isArray(response.data) || response.data.some(item => item.entity_id !== entityId || item.patient_id !== otCase.patient_id || item.ipd_admission_id !== otCase.ipd_admission_id)) {
          throw new Error('Invalid allergy records');
        }
        if (!controller.signal.aborted) setAllergies(response.data.filter(item => !item.is_deleted));
      } catch {
        if (!controller.signal.aborted) setAllergiesError('Unable to load allergy records. Verify the clinical record.');
      } finally {
        if (!controller.signal.aborted) setAllergiesLoading(false);
      }
    };
    fetchPatientAllergies();
    return () => controller.abort();
  // Changing allergyRetryCount retries the allergy request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.patient_id, otCase.ipd_admission_id, otCase.admission_type, allergyRetryCount]));

  useFocusEffect(React.useCallback(() => {
    const controller = new AbortController();
    const fetchSignIn = async () => {
      setSignIn(null);
      setSignInError('');
      if (!accessToken || !entityId || !otCase.uid || otCase.entity_id !== entityId) {
        setSignInError('Valid session and OT case information are required.');
        setSignInLoading(false);
        return;
      }
      setSignInLoading(true);
      try {
        const response = await getOtSignIn(accessToken, entityId, otCase.uid, controller.signal);
        const data = response.data;
        if (!response.success || (data && (data.entity_id !== entityId || data.uid !== otCase.uid || data.preop_id !== otCase.preop_id || data.patient_id !== otCase.patient_id || data.ipd_admission_id !== otCase.ipd_admission_id || !Array.isArray(data.responses) || data.responses.some(item => item.entity_id !== entityId || item.sign_in_id !== data.sign_in_id)))) {
          throw new Error('Invalid sign-in details');
        }
        if (!controller.signal.aborted) setSignIn(data);
      } catch {
        if (!controller.signal.aborted) setSignInError('Unable to load sign-in details.');
      } finally {
        if (!controller.signal.aborted) setSignInLoading(false);
      }
    };
    fetchSignIn();
    return () => controller.abort();
  // Changing signInRetryCount retries the sign-in request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, entityId, otCase.entity_id, otCase.uid, otCase.preop_id, otCase.patient_id, otCase.ipd_admission_id, signInRetryCount]));

  const getResponseValue = (key: string) => signIn?.responses.find(item => item.field_key === key)?.field_value;
  const getCheckStatus = (key: string) => {
    const value = getResponseValue(key);
    return value === 'true' ? 'Checked' : value === 'false' ? 'Not checked' : 'Unavailable';
  };
  return (
    <View style={styles.container}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back to ward">
          <ArrowLeft size={18} color="#104A7D" />
          <Text style={styles.backText}>Back to Ward</Text>
        </TouchableOpacity>

        {/* Workflow heading and stages */}
        <View style={styles.headingCard}>
          <Text style={styles.eyebrow}>OPERATION THEATRE</Text>
          <Text style={styles.heading}>Perioperative Workflow</Text>
          <Text style={styles.helper}>{loading ? 'Loading workflow status...' : workflow ? `Current stage: ${workflow.current_stage} of ${workflow.stages.length}` : 'Workflow status unavailable'}</Text>
        </View>
        {loading ? <ActivityIndicator style={styles.workflowStatus} color="#104A7D" /> : error ? (
          <View style={styles.workflowStatus}>
            <Text style={styles.body}>{error}</Text>
            <TouchableOpacity onPress={() => setRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.backText}>Try Again</Text></TouchableOpacity>
          </View>
        ) : workflow && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stages}>
          {workflow.stages.map(stage => (
            <View key={stage.id} style={[styles.stage, stage.id === workflow.current_stage && styles.activeStage]} accessibilityLabel={`${stage.title}, ${stage.done ? 'completed' : stage.saved ? 'saved, incomplete' : 'not saved'}${stage.id === workflow.current_stage ? ', current stage' : ''}`}>
              <Text style={[styles.stageNumber, stage.id === workflow.current_stage && styles.activeStageText]}>{stage.done ? '✓' : stage.id}</Text>
              <View>
                <Text style={[styles.stageName, stage.id === workflow.current_stage && styles.activeStageText]}>{stage.title}</Text>
                <Text style={[styles.stageSubtext, stage.id === workflow.current_stage && styles.activeStageText]}>{stage.done ? 'Completed' : stage.saved ? 'Saved · Incomplete' : 'Not saved'}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
        )}

        {/* Selected case information */}
        <View style={styles.card}>
          <View style={styles.patientHeading}>
            <View style={styles.avatar}><UserRound size={20} color="#087FBB" /></View>
            <View style={styles.patientInfo}>
              <Text style={styles.patientName}>{otCase.patient_name}</Text>
              <Text style={styles.helper}>UHID: {otCase.uhid || 'Not available'}</Text>
              <Text style={styles.helper}>{otCase.admission_type}: {otCase.ipd_no || otCase.icu_no || 'Not available'}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <Text style={styles.label}>Doctor</Text>
          <Text style={styles.value}>{otCase.doctor_name || 'Not available'}</Text>
          <Text style={styles.label}>Surgery Name (Pre-Op)</Text>
          <Text style={styles.value}>{otCase.surgery_name || 'Not available'}</Text>
          <Text style={styles.label}>Pre-op Nurse</Text>
          <Text style={styles.value}>{otCase.nurse_name || 'Not available'}</Text>
        </View>

        {/* Patient allergy information */}
        <View style={styles.alertCard}>
          <View style={styles.sectionHeading}><TriangleAlert size={19} color="#DC3545" /><Text style={styles.alertTitle}>Patient Allergy Information</Text></View>
          {allergiesLoading ? <ActivityIndicator color="#DC3545" /> : allergiesError ? (
            <View>
              <Text style={styles.body}>{allergiesError}</Text>
              <TouchableOpacity onPress={() => setAllergyRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.allergyRetry}>Try Again</Text></TouchableOpacity>
            </View>
          ) : allergies.length === 0 ? (
            <Text style={styles.body}>No allergy records returned. Verify allergy status in the clinical record.</Text>
          ) : allergies.map(allergy => (
            <View key={allergy.allergy_id} style={styles.allergyRow}>
              <Text style={styles.allergyType}>{allergy.allergy_type || 'Unknown'}</Text>
              <View style={styles.allergyDetails}>
                <Text style={styles.allergyName}>{allergy.allergy_name || 'Name unavailable'}</Text>
                <Text style={styles.helper}>Reaction: {allergy.reaction || 'Not recorded'}</Text>
                {allergy.severity ? <Text style={styles.helper}>Severity: {allergy.severity}</Text> : null}
                <Text style={styles.helper}>{allergy.verified ? 'Verified' : 'Not verified'}</Text>
              </View>
            </View>
          ))}
        </View>
        {signInLoading ? <ActivityIndicator style={styles.workflowStatus} color="#104A7D" /> : signInError ? (
          <View style={styles.notice}><Text style={styles.noticeText}>{signInError}</Text><TouchableOpacity onPress={() => setSignInRetryCount(count => count + 1)} accessibilityRole="button"><Text style={styles.backText}>Try Again</Text></TouchableOpacity></View>
        ) : !signIn ? <View style={styles.notice}><Text style={styles.noticeText}>No sign-in details returned for this case.</Text></View> : null}

        <View style={styles.intro}>
          <Text style={styles.introBadge}>STAGE 1 OF 8  ·  OT RECEIVING & INDUCTION BAY</Text>
          <Text style={styles.introTitle}>Operating Theatre Sign-In</Text>
          <Text style={styles.introSubtitle}>Pre-Induction · WHO Checklist Phase 1</Text>
          <Text style={styles.introSubtitle}>Verification before administering anesthesia.</Text>
        </View>

        {/* Checklist and clinical risks */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}><ClipboardCheck size={19} color="#087FBB" /><Text style={styles.sectionTitle}>Patient Confirmation & Safety Equipment</Text></View>
          {SAFETY_CHECKS.map(check => (
            <View key={check.key} style={styles.checkRow}>
              <View style={[styles.checkbox, getResponseValue(check.key) === 'true' && styles.checkedBox]}>{getResponseValue(check.key) === 'true' ? <Text style={styles.checkMark}>✓</Text> : null}</View>
              <Text style={styles.checkText}>{check.label}</Text>
              <Text style={styles.unavailable}>{getCheckStatus(check.key)}</Text>
            </View>
          ))}
        </View>
        <View style={styles.card}>
          <View style={styles.sectionHeading}><TriangleAlert size={19} color="#DC3545" /><Text style={styles.alertTitle}>Critical Clinical Risk Evaluations</Text></View>
          <View style={styles.checkRow}>
            <View style={[styles.checkbox, getResponseValue('allergiesVerified') === 'true' && styles.checkedBox]}>{getResponseValue('allergiesVerified') === 'true' ? <Text style={styles.checkMark}>✓</Text> : null}</View>
            <Text style={styles.checkText}>Patient Known Allergies Re-Verified</Text>
            <Text style={styles.unavailable}>{getCheckStatus('allergiesVerified')}</Text>
          </View>
          {[
            {key: 'airwayRisk', label: 'Difficult Airway / Aspiration Risk?'},
            {key: 'bloodLossRisk', label: 'Risk of > 500 mL Blood Loss?'},
          ].map(risk => (
            <View key={risk.key} style={styles.riskRow} accessibilityLabel={`${risk.label} ${getResponseValue(risk.key) === 'yes' ? 'Yes' : getResponseValue(risk.key) === 'no' ? 'No' : 'Unavailable'}`}>
              <Text style={styles.riskText}>{risk.label}</Text>
              {['yes', 'no'].map(option => (
                <View key={option} style={styles.radioOption}>
                  <View style={[styles.radio, getResponseValue(risk.key) === option && styles.radioSelected]}>
                    {getResponseValue(risk.key) === option ? <View style={styles.radioDot} /> : null}
                  </View>
                  <Text style={styles.radioLabel}>{option === 'yes' ? 'Yes' : 'No'}</Text>
                </View>
              ))}
              {getResponseValue(risk.key) !== 'yes' && getResponseValue(risk.key) !== 'no' ? <Text style={styles.unavailable}>Unavailable</Text> : null}
            </View>
          ))}
        </View>

        {/* Assignment and signatures */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}><UserRound size={19} color="#087FBB" /><Text style={styles.sectionTitle}>OT Nurse Assignment</Text></View>
          <Text style={styles.label}>Current Shift OT Nurse</Text>
          <Text style={styles.value}>{signIn?.attending_staff || 'Assignment unavailable'}</Text>
          {signIn?.nurse_id != null ? <Text style={styles.helper}>Nurse ID: {signIn.nurse_id}</Text> : null}
        </View>
        <View style={styles.card}>
          <View style={styles.sectionHeading}><CheckCircle2 size={19} color="#087FBB" /><Text style={styles.sectionTitle}>Sign-In Signatures</Text></View>
          <View style={styles.signatureBox}><Text style={styles.value}>Doctor E-Signature</Text>{signIn?.doctor_signature_data ? <Image source={{uri: signIn.doctor_signature_data}} style={styles.signatureImage} resizeMode="contain" accessibilityLabel="Doctor saved signature" /> : <Text style={styles.helper}>Signature unavailable</Text>}</View>
          <View style={styles.signatureBox}><Text style={styles.value}>Nurse E-Signature</Text>{signIn?.nurse_signature_data ? <Image source={{uri: signIn.nurse_signature_data}} style={styles.signatureImage} resizeMode="contain" accessibilityLabel="Nurse saved signature" /> : <Text style={styles.helper}>Signature unavailable</Text>}</View>
          <View style={styles.disabledButton}><Text style={styles.disabledButtonText}>Save Sign-In</Text></View>
        </View>
        <Text style={styles.footer}>Stage 1 / 8</Text>
      </ScrollView>
    </View>
  );
};

export default SignInOt;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F1F5F9'},
  content: {padding: 16, paddingBottom: 32},
  backButton: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14},
  backText: {color: '#104A7D', fontSize: 13, fontWeight: '600'},
  headingCard: {backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderLeftWidth: 4, borderLeftColor: '#078BCB'},
  eyebrow: {color: '#078BCB', fontSize: 10, fontWeight: '700', letterSpacing: 0.5},
  heading: {color: '#153B60', fontSize: 21, fontWeight: '700', marginTop: 6},
  helper: {fontSize: 11, color: '#71849A', marginTop: 5},
  stages: {gap: 8, paddingVertical: 14},
  workflowStatus: {paddingVertical: 14, gap: 8},
  stage: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#E7EDF4', borderRadius: 10},
  activeStage: {backgroundColor: '#104A7D'},
  stageNumber: {color: '#7F91A3', fontSize: 13, fontWeight: '700'},
  stageName: {color: '#7F91A3', fontSize: 12, fontWeight: '700'},
  stageSubtext: {color: '#94A3B8', fontSize: 10, marginTop: 2},
  activeStageText: {color: '#FFFFFF'},
  card: {backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DEE8F2', borderRadius: 12, padding: 14, marginBottom: 12},
  patientHeading: {flexDirection: 'row', alignItems: 'center', gap: 12},
  patientInfo: {flex: 1},
  avatar: {height: 42, width: 42, borderRadius: 21, backgroundColor: '#E4F3FC', alignItems: 'center', justifyContent: 'center'},
  patientName: {fontSize: 16, fontWeight: '700', color: '#153B60'},
  divider: {height: 1, backgroundColor: '#E5EDF4', marginVertical: 12},
  label: {fontSize: 11, color: '#71849A', marginTop: 8},
  value: {fontSize: 13, color: '#173B60', fontWeight: '600', marginTop: 4},
  alertCard: {backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F6CBCD', borderLeftWidth: 4, borderLeftColor: '#EF4444', borderRadius: 10, padding: 14, marginBottom: 12},
  allergyRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderColor: '#F6CBCD', borderRadius: 8, padding: 10, marginTop: 8},
  allergyType: {backgroundColor: '#FEE2E2', color: '#DC3545', fontSize: 10, fontWeight: '700', padding: 7, borderRadius: 5, overflow: 'hidden'},
  allergyDetails: {flex: 1},
  allergyName: {color: '#173B60', fontSize: 13, fontWeight: '700'},
  allergyRetry: {color: '#B42332', fontSize: 12, fontWeight: '700', marginTop: 8},
  sectionHeading: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8},
  sectionTitle: {flex: 1, color: '#087F9E', fontSize: 14, fontWeight: '700'},
  alertTitle: {flex: 1, color: '#D63242', fontSize: 14, fontWeight: '700'},
  body: {color: '#64748B', fontSize: 12, lineHeight: 18},
  notice: {backgroundColor: '#FFF7E9', borderWidth: 1, borderColor: '#FFE3B8', borderRadius: 10, padding: 12, marginBottom: 12},
  noticeText: {color: '#925A1E', fontSize: 12, lineHeight: 18},
  intro: {backgroundColor: '#104A7D', borderRadius: 12, padding: 16, marginBottom: 12},
  introBadge: {color: '#B7E8FF', fontSize: 9, fontWeight: '700'},
  introTitle: {color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginTop: 9},
  introSubtitle: {color: '#D7EAF6', fontSize: 11, lineHeight: 17, marginTop: 5},
  checkRow: {flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#F6F9FC', borderRadius: 7, padding: 11, marginTop: 8},
  checkbox: {width: 17, height: 17, borderWidth: 1, borderColor: '#A7B6C5', borderRadius: 3},
  checkedBox: {backgroundColor: '#078BCB', borderColor: '#078BCB', alignItems: 'center', justifyContent: 'center'},
  checkMark: {color: '#FFFFFF', fontSize: 12, fontWeight: '700'},
  checkText: {flex: 1, color: '#405B75', fontSize: 12, fontWeight: '600'},
  unavailable: {color: '#8495A5', fontSize: 10},
  riskRow: {flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF8F8', borderRadius: 7, padding: 11, marginTop: 8},
  riskText: {flex: 1, color: '#405B75', fontSize: 12, fontWeight: '600'},
  radioOption: {flexDirection: 'row', alignItems: 'center', gap: 4},
  radio: {width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#A7B6C5', alignItems: 'center', justifyContent: 'center'},
  radioSelected: {borderColor: '#078BCB'},
  radioDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#078BCB'},
  radioLabel: {color: '#405B75', fontSize: 12},
  signatureBox: {borderWidth: 1, borderColor: '#DEE8F2', borderRadius: 8, padding: 12, marginTop: 8},
  signatureImage: {width: '100%', height: 100, marginTop: 8, backgroundColor: '#FFFFFF'},
  disabledButton: {backgroundColor: '#B9C8D4', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 14},
  disabledButtonText: {color: '#FFFFFF', fontWeight: '700', fontSize: 12},
  footer: {textAlign: 'center', color: '#71849A', fontWeight: '600', fontSize: 12, marginTop: 4},
});
