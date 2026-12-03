import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  Modal,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  UserRound,
  Mic,
  Clock3,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
  FileText,
  Upload,
  RefreshCw,
  Trash2,
  LockKeyhole,
  Search,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../../../navigator/StackNavigator';
// import {
//   savePhysicianAssessment,
//   signPhysicianAssessment,
//   type SavePhysicianAssessmentPayload,
//   type SignPhysicianAssessmentPayload,
//   type HomeMedication,
// } from '../../../../network/api';
import {
  savePhysicianAssessment,
  signPhysicianAssessment,
  getPhysicianAssessmentByAdmission,
  getPhysicianDiagnostics,
  uploadPhysicianDiagnostic,
  getICD10List,
  type SavePhysicianAssessmentPayload,
  type SignPhysicianAssessmentPayload,
  type HomeMedication,
} from '../../../../network/api';
import { useSelector } from 'react-redux';
import SignatureModal from '../../../../components/signatureModal/SignatureModal';
import {
  pick,
  types,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';

// const PATIENT = {
//   name: 'Mr Ram Kumar',
//   uhid: 'UHID-2026-00041',
//   ipd: 'IPD-2026-000022',
//   age: '18 Years',
//   gender: 'Male',
//   department: 'Cardiology',
//   consultant: 'Dr Suchi Bhatnagar',
//   diagnosis: 'Cardiac angioplasty',
//   admission: '26-11-2026 14:42',
//   ward: 'IPD General Ward A',
// };

const SECTIONS = [
  'History of Present Illness & Comorbidities',
  'Socio-Personal & Medication History',
  'Physical Examination',
  'Review of Prior Diagnostics',
  'Final Diagnosis',
  'Initial Care Plan & CPOE',
];

const GENERAL_EXAMINATION = [
  'Pallor',
  'Icterus',
  'Clubbing',
  'Cyanosis',
  'Edema',
  'Lymphadenopathy',
];

const SYSTEMIC_EXAMINATION = [
  {
    title: 'Cardiovascular (CVS)',
    options: ['Normal S1 S2', 'Murmurs', 'Gallop'],
  },
  {
    title: 'Respiratory System (RS)',
    options: ['Vesicular Breath Sounds', 'Crepitations', 'Rhonchi'],
  },
  {
    title: 'Central Nervous System (CNS)',
    options: ['Conscious', 'Oriented', 'GCS Score', 'Pupil Reflexes'],
  },
  {
    title: 'Gastrointestinal (GI)',
    options: ['Soft', 'Non-tender', 'Palpable Mass', 'Guarding', 'Distension'],
  },
];

// const DIAGNOSTICS = [
//   {
//     id: 1,
//     name: 'Laboratory Test (ID: 14)',
//     type: 'Laboratory',
//     date: '24 Nov 2026',
//     status: 'COMPLETED',
//   },
//   {
//     id: 2,
//     name: 'Laboratory Test (ID: 13)',
//     type: 'Laboratory',
//     date: '24 Nov 2026',
//     status: 'PENDING',
//   },
//   {
//     id: 3,
//     name: 'Radiology Test (ID: 11)',
//     type: 'Radiology',
//     date: '23 Nov 2026',
//     status: 'COMPLETED',
//   },
// ];

type AssessmentTab =
  | 'Assessment'
  | 'Vitals'
  | 'Clinical Notes'
  | 'Prescription'
  | 'Orders';

const TABS: AssessmentTab[] = [
  'Assessment',
  'Vitals',
  // 'Clinical Notes',
  // 'Prescription',
  // 'Orders',
];

const PhysicianAssessmentScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route =
    useRoute<RouteProp<RootStackParamList, 'PhysicianAssessment'>>();

  const { patient } = route.params;
  const { user: doctor, accessToken } = useSelector((state: any) => state.auth);

  const [savingAssessment, setSavingAssessment] = useState(false);
  const [showSignatureModal, setShowSignatureModal] =
  useState(false);

  const [signingAssessment, setSigningAssessment] = useState(false);

const [documentLocked, setDocumentLocked] = useState(
  !!patient.physician_final,
);

const [loadingAssessment, setLoadingAssessment] = useState(true);
const [assessmentError, setAssessmentError] = useState('');
const [reloadKey, setReloadKey] = useState(0);
const [hasExistingDrugOrders, setHasExistingDrugOrders] =
  useState(false);
    const [uploadingPDF, setUploadingPDF] = useState(false);
const uploadingPDFRef = useRef(false);

const isBusy =
  savingAssessment ||
  signingAssessment ||
  loadingAssessment ||
  uploadingPDF ||
  !!assessmentError ||
  hasExistingDrugOrders;
const isReadOnly = documentLocked || !!patient.physician_final;

const doctorName = [
  doctor?.title,
  doctor?.first_name,
  doctor?.last_name,
]
  .filter(Boolean)
  .join(' ');

  const [assessmentId, setAssessmentId] = useState<number | null>(
    patient.physician_assessment_id ?? null,
  );

  const savingRef = useRef(false);
  const refreshRequired = useRef(false);

  const [expandedSections, setExpandedSections] = useState<number[]>([0]);

  const [fields, setFields] = useState<Record<string, string>>({});

  const [checkboxes, setCheckboxes] = useState<Record<string, boolean>>({});

  const [medications, setMedications] = useState<HomeMedication[]>([]);
  const [medicineName, setMedicineName] = useState('');
  const [medicineModal, setMedicineModal] = useState(false);
  const [medicineDose, setMedicineDose] = useState('');
  const [medicineFrequency, setMedicineFrequency] = useState('');
  const [medicineRoute, setMedicineRoute] = useState('');

  const [diagnostics, setDiagnostics] = useState<any[]>([]);
  const [loadingDiagnostics, setLoadingDiagnostics] = useState(false);
  const [diagnosticsError, setDiagnosticsError] = useState('');
  const [diagnosticsFetched, setDiagnosticsFetched] = useState(false);

const [diagnosisSearch, setDiagnosisSearch] = useState('');
const [diagnosisList, setDiagnosisList] = useState<any[]>([]);
const [loadingDiagnosis, setLoadingDiagnosis] = useState(false);
const [diagnosisError, setDiagnosisError] = useState('');
const [showDiagnosisList, setShowDiagnosisList] = useState(false);

const [selectedICD10, setSelectedICD10] = useState<{
  code: string;
  name: string;
} | null>(null);

  const savedFormRef = useRef<string | null>(null);

const getFormSnapshot = () =>
  JSON.stringify({fields, checkboxes, medications});

  const [showFrequency, setShowFrequency] = useState(false);
  const [activeTab, setActiveTab] = useState<AssessmentTab>('Assessment');

  useEffect(() => {
  const controller = new AbortController();

  const fetchPhysicianAssessment = async () => {
    setLoadingAssessment(true);
    setAssessmentError('');

    try {
      if (!accessToken || !patient.ipd_admission_id || !patient.uid) {
        throw new Error('Required patient details are missing.');
      }

      const response = await getPhysicianAssessmentByAdmission(
        accessToken,
        patient.ipd_admission_id,
        patient.uid,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      if (!response?.success) {
        throw new Error(
          response?.message || 'Unable to fetch assessment.',
        );
      }

      const data = response.data;
      const assessment = data?.assessment;

      if (!assessment) {
        throw new Error('No existing assessment found.');
      }

      if (
        Number(assessment.ipd_admission_id) !==
          Number(patient.ipd_admission_id) ||
        Number(assessment.patient_id) !== Number(patient.patient_id)
      ) {
        throw new Error('Assessment does not match selected patient.');
      }

      setAssessmentId(assessment.physician_assessment_id);

      const frequencyMap: Record<string, string> = {
        HOURLY: 'Hourly',
        '2_HOURLY': 'Every 2 Hours',
        '4_HOURLY': 'Every 4 Hours',
        '6_HOURLY': 'Every 6 Hours',
        AS_DIRECTED: 'As Directed',
      };

      const yesNo = (value: unknown) =>
        value === true ? 'Yes' : value === false ? 'No' : '';

      // Populate text inputs and radio buttons
      const updatedFields: Record<string, string> = {
        // History
        chiefComplaint: assessment.chief_complaints ?? '',
        hpi: assessment.history_present_illness ?? '',
        pastMedicalHistory: assessment.past_medical_history ?? '',
        pastSurgicalHistory: assessment.past_surgical_history ?? '',
        previousHospitalizations:
          assessment.previous_surgeries_hospitalizations ?? '',
        familyHistory: assessment.family_history ?? '',

        // Personal History
        habitDetails: assessment.personal_habits_details ?? '',
        lmp: assessment.lmp?.split('T')[0] ?? '',

        // Allergies
        allergies:
          assessment.has_allergy === true
            ? 'Yes, Allergic to'
            : assessment.has_allergy === false
            ? 'No Known Allergies'
            : '',

        allergyDetails: assessment.allergy_details ?? '',

        // General Physical Examination
        Pallor: yesNo(assessment.pallor),
        Icterus: yesNo(assessment.icterus),
        Clubbing: yesNo(assessment.clubbing),
        Cyanosis: yesNo(assessment.cyanosis),
        Edema: yesNo(assessment.edema),
        Lymphadenopathy: yesNo(assessment.lymphadenopathy),

        gcsScore:
          assessment.gcs_score != null
            ? String(assessment.gcs_score)
            : '',

        // Final Diagnosis
        finalDiagnosis: assessment.final_diagnosis ?? '',

        // Initial Care Plan
        diet: assessment.dietary_directive ?? '',

        frequency:
          frequencyMap[assessment.vitals_frequency] ?? '',

        oxygenFlowRate: assessment.oxygen_flow_rate ?? '',
        oxygenDevice: assessment.oxygen_device ?? '',

        nursingInstructions:
          assessment.nursing_care_instructions ?? '',
      };

      // Populate checkboxes
      const updatedCheckboxes: Record<string, boolean> = {
        'habits:Smoking': assessment.smoking === true,
        'habits:Alcohol': assessment.alcohol === true,
        'habits:Substance Abuse':
          assessment.substance_abuse === true,

        'oxygen:Oxygen Required':
          assessment.oxygen_required === true,

        'Central Nervous System (CNS):GCS Score':
          assessment.gcs_score != null,
      };

      // Systemic Examination
      const findings = [
        data.cvsFindings ?? [],
        data.rsFindings ?? [],
        data.cnsFindings ?? [],
        data.giFindings ?? [],
      ];

      SYSTEMIC_EXAMINATION.forEach((section, index) => {
        section.options.forEach(option => {
          if (option === 'GCS Score') return;

          const code =
            option === 'Murmurs'
              ? 'MURMUR'
              : option.toUpperCase().replace(/[\s-]+/g, '_');

          updatedCheckboxes[`${section.title}:${option}`] =
            findings[index].some(
              (item: {
                finding_code: string;
                is_deleted?: boolean;
              }) =>
                !item.is_deleted &&
                item.finding_code === code,
            );
        });
      });

      // Nursing Positions
      ['Supine', 'Prone', 'Sitting', 'Semi-Fowler'].forEach(
        position => {
          const code = position
            .toUpperCase()
            .replace(/[\s-]+/g, '_');

          updatedCheckboxes[`position:${position}`] = (
            data.nursingPositions ?? []
          ).some(
            (item: {
              position_code: string;
              is_deleted?: boolean;
            }) =>
              !item.is_deleted &&
              item.position_code === code,
          );
        },
      );

      // Home Medications
      const updatedMedications: HomeMedication[] = (
        data.homeMedications ?? []
      )
        .filter((item: any) => !item.is_deleted)
        .map((item: any) => ({
          drugName: item.drug_name ?? '',
          dose: String(item.dose ?? ''),
          frequency: String(item.frequency ?? ''),
          route: item.route ?? '',
        }));

      // Set all form values
      setFields(updatedFields);
      setCheckboxes(updatedCheckboxes);
      setMedications(updatedMedications);

      // Prevent overwriting existing drug orders
      setHasExistingDrugOrders(
        (data.drugOrders ?? []).length > 0,
      );

      // Check whether assessment is signed and locked
      const locked =
        assessment.status === 'SIGNED' ||
        data.is_signed === true ||
        data.is_read_only === true ||
        data.signature?.document_locked === true ||
        data.signature?.signature_status === 'SIGNED';

      setDocumentLocked(locked);

      // Store existing saved form
      savedFormRef.current = JSON.stringify({
        fields: updatedFields,
        checkboxes: updatedCheckboxes,
        medications: updatedMedications,
      });

      refreshRequired.current = false;

      if (__DEV__) {
        console.log('Physician Assessment fetched:', {
          success: response.success,
          status: assessment.status,
          documentLocked: locked,
        });
      }
    } catch (error: any) {
      if (controller.signal.aborted) return;

      setAssessmentError(
        error?.response?.data?.message ||
          error?.message ||
          'Unable to fetch physician assessment.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadingAssessment(false);
      }
    }
  };

  fetchPhysicianAssessment();

  return () => controller.abort();
}, [
  accessToken,
  patient.ipd_admission_id,
  patient.patient_id,
  patient.uid,
  reloadKey,
]);

const updateField = (key: string, value: string) => {
  if (isReadOnly || isBusy || savingRef.current) return;

  setFields(prev => ({
    ...prev,
    [key]: value,
  }));
};

useEffect(() => {
  const search =
    diagnosisSearch.trim() ||
    fields.finalDiagnosis?.trim() ||
    '';

  if (
    !accessToken ||
    !patient.uid ||
    search.length < 2 ||
    !showDiagnosisList ||
    isReadOnly
  ) {
    setDiagnosisList([]);
    setLoadingDiagnosis(false);
    setDiagnosisError('');
    return;
  }

  const controller = new AbortController();

  setLoadingDiagnosis(true);
  setDiagnosisError('');
  setDiagnosisList([]);

  const timer = setTimeout(async () => {
    try {
      const response = await getICD10List(
        accessToken,
        search,
        patient.uid,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      if (!response?.success) {
        throw new Error(
          response?.message || 'Unable to fetch diagnoses.',
        );
      }

      if (!Array.isArray(response.data)) {
        throw new Error('Unexpected diagnosis response format.');
      }

      setDiagnosisList(response.data);
    } catch (error: any) {
      if (controller.signal.aborted) return;

      setDiagnosisList([]);
      setDiagnosisError(
        error?.response?.data?.message ||
          error?.message ||
          'Unable to fetch diagnoses.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadingDiagnosis(false);
      }
    }
  }, 500);

  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [
  diagnosisSearch,
  fields.finalDiagnosis,
  accessToken,
  patient.uid,
  showDiagnosisList,
  isReadOnly,
]);

  const toggleSection = (index: number) => {
    setExpandedSections(prev =>
      prev.includes(index)
        ? prev.filter(item => item !== index)
        : [...prev, index],
    );
  };

const toggleCheckbox = (key: string) => {
  if (isReadOnly || isBusy || savingRef.current) return;

  setCheckboxes(prev => ({
    ...prev,
    [key]: !prev[key],
  }));
};

  const handleAddMedication = () => {
    if (isReadOnly || isBusy || savingRef.current) return;
    if (!medicineName.trim()) {
      Alert.alert('Required', 'Please enter medicine name.');
      return;
    }

    setMedications(prev => [
      ...prev,
      {
        drugName: medicineName.trim(),
        dose: medicineDose.trim(),
        frequency: medicineFrequency.trim(),
        route: medicineRoute.trim(),
      },
    ]);

    setMedicineName('');
    setMedicineDose('');
    setMedicineFrequency('');
    setMedicineRoute('');
    setMedicineModal(false);
  };

  const handleRemoveMedication = (index: number) => {
    if (isReadOnly || isBusy || savingRef.current) return;
    setMedications(prev => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const getSelectedOptions = (key: string, options: string[]) => {
    return options
      .filter(option => checkboxes[`${key}:${option}`])
      .map(option =>
        option === 'Murmurs'
          ? 'MURMUR'
          : option.toUpperCase().replace(/[\s-]+/g, '_'),
      );
  };

  const getVitalsFrequency = () => {
    const frequencyMap: Record<string, string> = {
      Hourly: 'HOURLY',
      'Every 2 Hours': '2_HOURLY',
      'Every 4 Hours': '4_HOURLY',
      'Every 6 Hours': '6_HOURLY',
      'As Directed': 'AS_DIRECTED',
    };

    return frequencyMap[fields.frequency] || '';
  };

  const handleSaveProgress = async () => {
    if (savingRef.current) return;

    if (refreshRequired.current) {
      Alert.alert(
        'Refresh Required',
        'Reload the saved assessment before saving again.',
      );
      return;
    }

    if (!patient || !doctor || !accessToken) {
      Alert.alert('Error', 'Patient or doctor session is unavailable.');
      return;
    }

    if (!patient.uid) {
      Alert.alert('Error', 'Patient UID is unavailable.');
      return;
    }

    if (isReadOnly) {
      Alert.alert('Error', 'This assessment is already finalized.');
      return;
    }

    const gcsSelected = !!checkboxes['Central Nervous System (CNS):GCS Score'];

    const gcsValue = fields.gcsScore?.trim() ? Number(fields.gcsScore) : null;

    if (
      gcsSelected &&
      (gcsValue === null ||
        !Number.isInteger(gcsValue) ||
        gcsValue < 3 ||
        gcsValue > 15)
    ) {
      Alert.alert('Invalid GCS', 'Enter a valid GCS score from 3 to 15.');
      return;
    }

    // Do not silently record unanswered examination fields as No.
    if (GENERAL_EXAMINATION.some(item => !fields[item]) || !fields.allergies) {
      Alert.alert(
        'Required',
        'Please complete the general examination and allergy status.',
      );
      return;
    }

    const oxygenRequired = !!checkboxes['oxygen:Oxygen Required'];

    const payload: SavePhysicianAssessmentPayload = {
      physician_assessment_id: assessmentId,
      ipd_admission_id: patient.ipd_admission_id,
      patient_id: patient.patient_id,
      entity_id: 1,
      doctor_id: doctor.employee_id,

      // History
      chief_complaints: fields.chiefComplaint || '',
      history_present_illness: fields.hpi || '',
      past_medical_history: fields.pastMedicalHistory || '',
      past_surgical_history: fields.pastSurgicalHistory || '',
      previous_surgeries_hospitalizations:
        fields.previousHospitalizations || '',
      family_history: fields.familyHistory || '',

      // Personal History
      smoking: !!checkboxes['habits:Smoking'],
      alcohol: !!checkboxes['habits:Alcohol'],
      substance_abuse: !!checkboxes['habits:Substance Abuse'],
      personal_habits_details: fields.habitDetails || '',

      lmp:
        patient.gender?.toLowerCase() === 'female' ? fields.lmp || null : null,

      // Allergies
      has_allergy: fields.allergies === 'Yes, Allergic to',

      allergy_details:
        fields.allergies === 'Yes, Allergic to'
          ? fields.allergyDetails || ''
          : '',

      // General Physical Examination
      pallor: fields.Pallor === 'Yes',
      icterus: fields.Icterus === 'Yes',
      clubbing: fields.Clubbing === 'Yes',
      cyanosis: fields.Cyanosis === 'Yes',
      edema: fields.Edema === 'Yes',
      lymphadenopathy: fields.Lymphadenopathy === 'Yes',

      gcs_score: gcsSelected ? gcsValue : null,

      // Systemic Examination
      cvsFindings: getSelectedOptions(
        'Cardiovascular (CVS)',
        SYSTEMIC_EXAMINATION[0].options,
      ),

      rsFindings: getSelectedOptions(
        'Respiratory System (RS)',
        SYSTEMIC_EXAMINATION[1].options,
      ),

      cnsFindings: getSelectedOptions(
        'Central Nervous System (CNS)',
        SYSTEMIC_EXAMINATION[2].options.filter(item => item !== 'GCS Score'),
      ),

      giFindings: getSelectedOptions(
        'Gastrointestinal (GI)',
        SYSTEMIC_EXAMINATION[3].options,
      ),

      // Home Medications
      homeMedications: medications,

      // Final Diagnosis
      final_diagnosis: fields.finalDiagnosis || '',

      // Initial Care Plan
      dietary_directive: fields.diet || '',
      vitals_frequency: getVitalsFrequency(),

      nursingPositions: getSelectedOptions('position', [
        'Supine',
        'Prone',
        'Sitting',
        'Semi-Fowler',
      ]),

      oxygen_required: oxygenRequired,

      oxygen_flow_rate: oxygenRequired ? fields.oxygenFlowRate || '' : '',

      oxygen_device: oxygenRequired ? fields.oxygenDevice || '' : '',

      nursing_care_instructions: fields.nursingInstructions || '',

      drugOrders: [],
    };
    const formSnapshot = getFormSnapshot();

   try {
  savingRef.current = true;
  setSavingAssessment(true);

  const response = await savePhysicianAssessment(
    accessToken,
    patient.uid,
    payload,
  );

  if (response?.success) {
    savedFormRef.current = formSnapshot;
    // Console API success response (test patients only)
    if (__DEV__) {
      console.log(
        'Save Physician Assessment API Response:',
        JSON.stringify(response, null, 2),
      );
    }

    const savedId =
      response?.data?.physician_assessment_id ??
      response?.physician_assessment_id;

    if (savedId) {
      setAssessmentId(savedId);
    } else if (assessmentId === null) {
      refreshRequired.current = true;
    }

    Alert.alert(
      'Success',
      refreshRequired.current
        ? 'Assessment saved. Reload before saving again.'
        : response.message ||
          'Physician assessment saved successfully.',
    );
  } else {
    Alert.alert(
      'Error',
      response?.message || 'Unable to save assessment.',
    );
  }
} catch (error: any) {
  console.log(
    'Save Physician Assessment API Error:',
    error?.response?.status,
  );

  Alert.alert(
    'Error',
    error?.response?.data?.message ||
      'Something went wrong while saving assessment.',
  );
} finally {
  savingRef.current = false;
  setSavingAssessment(false);
}
  };

  const renderTabs = () => (
    <View style={styles.tabsContainer}>
      {TABS.map(tab => {
        const isActive = activeTab === tab;

        return (
          <TouchableOpacity
            key={tab}
            activeOpacity={0.8}
            style={[styles.tabButton, isActive && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, isActive && styles.activeTabText]}>
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

const handleSubmit = () => {
if (savingRef.current || isReadOnly) {
  return;
}

  if (
    !fields.chiefComplaint?.trim() ||
    !fields.hpi?.trim() ||
    !fields.finalDiagnosis?.trim() ||
    !fields.diet
  ) {
    Alert.alert(
      'Required Fields',
      'Please complete all required assessment fields.',
    );
    return;
  }

  if (
    !assessmentId ||
    refreshRequired.current ||
    savedFormRef.current !== getFormSnapshot()
  ) {
    Alert.alert(
      'Save Required',
      'Please save the assessment before signing.',
    );
    return;
  }

  setShowSignatureModal(true);
};

const handleSaveSignature = async (signatureData: string) => {
  if (savingRef.current || isReadOnly) return;

  if (!doctor || !accessToken || !patient.uid || !assessmentId) {
    Alert.alert('Error', 'Required assessment details are missing.');
    return;
  }

  if (!signatureData?.startsWith('data:image/png;base64,')) {
    Alert.alert('Error', 'Invalid signature format.');
    return;
  }

  if (
    refreshRequired.current ||
    savedFormRef.current !== getFormSnapshot()
  ) {
    Alert.alert(
      'Save Required',
      'Please save your latest assessment changes before signing.',
    );
    return;
  }

  const payload: SignPhysicianAssessmentPayload = {
    physician_assessment_id: assessmentId,
    signed_by: doctor.employee_id,
    auth_method: 'E_SIGNATURE',
    signature_data: signatureData,
    remarks: 'Physician Assessment electronically signed.',
  };

  try {
    savingRef.current = true;
    setSigningAssessment(true);
    setShowSignatureModal(false);

    const response = await signPhysicianAssessment(
      accessToken,
      patient.uid,
      payload,
    );

    if (__DEV__) {
      console.log('Sign Physician Assessment API Response:', {
        success: response?.success,
        message: response?.message,
        status: response?.data?.status,
        is_signed: response?.data?.is_signed,
        document_locked: response?.data?.document_locked,
      });
    }

if (response?.success) {
  const signData = response?.data ?? response;

  if (
    signData?.is_signed === true &&
    signData?.document_locked === true
  ) {
    setDocumentLocked(true);

    Alert.alert(
      'Success',
      response.message ||
        'Assessment signed and locked successfully.',
    );
  } else {
    refreshRequired.current = true;

    setReloadKey(prev => prev + 1);

    Alert.alert(
      'Verification Required',
      'Reloading assessment to verify signing status.',
    );
  }
} else {
  Alert.alert(
    'Error',
    response?.message || 'Unable to sign assessment.',
  );
}
  } catch (error: any) {
    refreshRequired.current = true;

    console.log(
      'Sign Physician Assessment API Error:',
      error?.response?.status,
    );

    Alert.alert(
      'Signing Status Unconfirmed',
      'Please reload the assessment before attempting to sign again.',
    );
  } finally {
    savingRef.current = false;
    setSigningAssessment(false);
  }
};

  // Reusable text input
  const renderInput = (
    key: string,
    label: string,
    required = false,
    multiline = true,
    placeholder?: string,
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>

<TextInput
  style={[styles.input, multiline && styles.multiline]}
  placeholder={placeholder || `Enter ${label.toLowerCase()}...`}
  placeholderTextColor="#94A3B8"
  multiline={multiline}
  textAlignVertical={multiline ? 'top' : 'center'}
  value={fields[key] || ''}
  editable={!isReadOnly && !isBusy}
  onChangeText={value => updateField(key, value)}
/>
    </View>
  );

  // Reusable checkbox and radio button
  const renderOptions = (key: string, options: string[], multiple = false) => (
    <View style={styles.options}>
      {options.map(option => {
        const checkboxKey = `${key}:${option}`;

        const selected = multiple
          ? !!checkboxes[checkboxKey]
          : fields[key] === option;

        return (
<TouchableOpacity
  key={option}
  style={styles.option}
  activeOpacity={0.7}
  disabled={isReadOnly || isBusy}
  accessibilityRole={multiple ? 'checkbox' : 'radio'}
  accessibilityState={{
    checked: selected,
    disabled: isReadOnly || isBusy,
  }}
  onPress={() =>
    multiple
      ? toggleCheckbox(checkboxKey)
      : updateField(key, option)
  }>
            <View
              style={[
                styles.mark,
                !multiple && styles.radio,
                selected && styles.selected,
              ]}
            >
              {selected &&
                (multiple ? (
                  <Check size={12} color="#FFFFFF" />
                ) : (
                  <View style={styles.dot} />
                ))}
            </View>

            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  // Reusable expandable section
  const renderSection = (index: number, children: React.ReactNode) => {
    const isExpanded = expandedSections.includes(index);

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.sectionHeader}
          activeOpacity={0.8}
          onPress={() => toggleSection(index)}
        >
          <View style={styles.number}>
            <Text style={styles.numberText}>{index + 1}</Text>
          </View>

          <Text style={styles.sectionTitle}>{SECTIONS[index]}</Text>

          {isExpanded ? (
            <ChevronUp size={19} color="#2563EB" />
          ) : (
            <ChevronDown size={19} color="#2563EB" />
          )}
        </TouchableOpacity>

        {isExpanded && <View style={styles.body}>{children}</View>}
      </View>
    );
  };

  const renderVitals = () => (
    <View style={styles.card}>
      <Text style={styles.subheading}>Patient Vitals</Text>
      <Text style={styles.empty}>Vitals integration pending.</Text>
    </View>
  );

  const renderClinicalNotes = () => (
    <View style={styles.card}>
      <Text style={styles.subheading}>Clinical Notes</Text>
      <Text style={styles.empty}>Clinical notes integration pending.</Text>
    </View>
  );

  const renderPrescription = () => (
    <View style={styles.card}>
      <Text style={styles.subheading}>Prescription</Text>
      <Text style={styles.empty}>Prescription integration pending.</Text>
    </View>
  );

  const renderOrders = () => (
    <View style={styles.card}>
      <Text style={styles.subheading}>Orders</Text>
      <Text style={styles.empty}>Orders integration pending.</Text>
    </View>
  );

  const renderAssessment = () => (
    <>
      {/* Assessment SLA */}
      <View style={styles.sla}>
        <View style={styles.clockIcon}>
          <Clock3 size={21} color="#DC2626" />
        </View>

        <View style={styles.flex}>
          <Text style={styles.slaTitle}>Assessment SLA · 24 Hours</Text>

          <Text style={styles.muted}>
            Complete within 24 hours of admission
          </Text>
        </View>
      </View>

      {/* Voice Assessment */}
      <TouchableOpacity
        style={styles.voiceButton}
        activeOpacity={0.8}
        onPress={() =>
          Alert.alert('Voice Assessment', 'Speech-to-text integration pending.')
        }
      >
        <View style={styles.micIcon}>
          <Mic size={20} color="#2563EB" />
        </View>

        <View style={styles.flex}>
          <Text style={styles.voiceTitle}>Click mic & speak</Text>

          <Text style={styles.muted}>AI will fill the assessment</Text>
        </View>
      </TouchableOpacity>

      {renderSection(0, renderHistory())}

      {renderSection(1, renderPersonalHistory())}

      {renderSection(2, renderPhysicalExamination())}

      {renderSection(3, renderDiagnostics())}

      {renderSection(4, renderFinalDiagnosis())}

      {renderSection(5, renderCarePlan())}

      <Text style={styles.editableText}>
  {isReadOnly
    ? 'Assessment is signed and locked. Editing is not allowed.'
    : 'Assessment is currently editable.'}
</Text>
    </>
  );

  // Patient information card
  // const renderPatientDetails = () => {
  //   const details = [
  //     {
  //       label: 'Age / Gender',
  //       value: `${PATIENT.age} / ${PATIENT.gender}`,
  //     },
  //     {
  //       label: 'Department',
  //       value: PATIENT.department,
  //     },
  //     {
  //       label: 'Consultant',
  //       value: PATIENT.consultant,
  //     },
  //     {
  //       label: 'Diagnosis',
  //       value: PATIENT.diagnosis,
  //     },
  //     {
  //       label: 'Admission Date & Time',
  //       value: PATIENT.admission,
  //     },
  //     {
  //       label: 'Ward / Bed',
  //       value: PATIENT.ward,
  //     },
  //   ];

  //   return (
  //     <View style={styles.card}>
  //       <View style={styles.patientTop}>
  //         <View style={styles.avatar}>
  //           <UserRound size={23} color="#2563EB" />
  //         </View>

  //         <View style={styles.flex}>
  //           <Text style={styles.name}>{PATIENT.name}</Text>

  //           <Text style={styles.muted}>{PATIENT.uhid}</Text>

  //           <Text style={styles.muted}>{PATIENT.ipd}</Text>
  //         </View>

  //         <Text style={styles.admitted}>ADMITTED</Text>
  //       </View>

  //       <View style={styles.details}>
  //         {details.map(item => (
  //           <View key={item.label} style={styles.detail}>
  //             <Text style={styles.muted}>{item.label}</Text>

  //             <Text style={styles.detailValue}>{item.value}</Text>
  //           </View>
  //         ))}
  //       </View>
  //     </View>
  //   );
  // };

  const renderPatientDetails = () => {
    const admissionDate = new Date(patient.admission_date_time);

    const details = [
      {
        label: 'Age / Gender',
        value: `${patient.age || '—'} / ${patient.gender || '—'}`,
      },
      {
        label: 'Department',
        value: patient.department_name || '—',
      },
      {
        label: 'Consultant',
        value: patient.doctor_name || '—',
      },
{
  label: 'Physician Assessment',
  value: isReadOnly ? 'Completed' : 'Pending',
},
      {
        label: 'Admission Date & Time',
        value: Number.isNaN(admissionDate.getTime())
          ? '—'
          : admissionDate.toLocaleString('en-IN', {
              timeZone: 'Asia/Kolkata',
            }),
      },
      {
        label: 'Ward / Bed',
        value: `${patient.ward_name || '—'} / Bed ${patient.bed_number || '—'}`,
      },
    ];

    return (
      <View style={styles.card}>
        <View style={styles.patientTop}>
          <View style={styles.avatar}>
            <UserRound size={23} color="#2563EB" />
          </View>

          <View style={styles.flex}>
            <Text style={styles.name}>{patient.patient_name}</Text>

            <Text style={styles.muted}>{patient.uhid}</Text>

            <Text style={styles.muted}>{patient.ipd_no}</Text>
          </View>

          <Text style={styles.admitted}>{patient.admission_status}</Text>
        </View>

        <View style={styles.details}>
          {details.map(item => (
            <View key={item.label} style={styles.detail}>
              <Text style={styles.muted}>{item.label}</Text>

              <Text style={styles.detailValue}>{item.value}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  // Section 1: History of Present Illness
  const renderHistory = () => (
    <>
      {renderInput(
        'chiefComplaint',
        'Reason for Admission / Chief Complaints',
        true,
      )}

      {renderInput('hpi', 'History of Present Illness (HPI)', true)}

      {renderInput('pastMedicalHistory', 'Past Medical History')}

      {renderInput('pastSurgicalHistory', 'Past Surgical History')}

      {renderInput(
        'previousHospitalizations',
        'Previous Surgeries / Hospitalizations',
      )}

      {renderInput('familyHistory', 'Family History')}

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.subheading}>Current Home Medications</Text>

          <Text style={styles.muted}>
            Medicines patient is currently taking
          </Text>
        </View>

{!isReadOnly && (
  <TouchableOpacity
    style={styles.outline}
    disabled={isBusy}
    onPress={() => setMedicineModal(true)}>
    <Plus size={15} color="#2563EB" />

    <Text style={styles.blueText}>Add Medication</Text>
  </TouchableOpacity>
)}
      </View>

      {medications.length === 0 ? (
        <Text style={styles.empty}>No home medications added.</Text>
      ) : (
        medications.map((medicine, index) => (
          <View key={index} style={styles.record}>
            <View style={styles.flex}>
              <Text style={styles.label}>{medicine.drugName}</Text>

              <Text style={styles.muted}>Dose: {medicine.dose || '—'}</Text>

              <Text style={styles.muted}>
                Frequency: {medicine.frequency || '—'}
              </Text>

              <Text style={styles.muted}>Route: {medicine.route || '—'}</Text>
            </View>

{!isReadOnly && (
  <TouchableOpacity
    disabled={isBusy}
    onPress={() => handleRemoveMedication(index)}>
    <Trash2 size={18} color="#DC2626" />
  </TouchableOpacity>
)}
          </View>
        ))
      )}
    </>
  );

  // Section 2: Socio-Personal & Medication History
  const renderPersonalHistory = () => (
    <>
      <Text style={styles.subheading}>Personal Habits</Text>

      {renderOptions('habits', ['Smoking', 'Alcohol', 'Substance Abuse'], true)}

      {renderInput('habitDetails', 'Details, if any')}

      {patient.gender?.toLowerCase() === 'female' && (
        <>
          <View style={styles.divider} />

          <Text style={styles.subheading}>Women's Health</Text>

          <Text style={styles.muted}>Applicable for female patients</Text>

          {renderInput(
            'lmp',
            'LMP (Last Menstrual Period)',
            false,
            false,
            'YYYY-MM-DD',
          )}
        </>
      )}

      <View style={styles.divider} />

      <Text style={styles.subheading}>Any Allergies</Text>

      {renderOptions('allergies', ['No Known Allergies', 'Yes, Allergic to'])}

      {fields.allergies === 'Yes, Allergic to' &&
        renderInput('allergyDetails', 'Allergy Details')}
    </>
  );

  // Section 3: Physical Examination
  const renderPhysicalExamination = () => (
    <>
      <Text style={styles.subheading}>General Physical Examination</Text>

      <View style={styles.examinationGrid}>
        {GENERAL_EXAMINATION.map(item => (
          <View key={item} style={styles.exam}>
            <Text style={styles.label}>{item}</Text>

            {renderOptions(item, ['Yes', 'No'])}
          </View>
        ))}
      </View>

      <Text style={styles.subheading}>Systemic Examination</Text>

      {SYSTEMIC_EXAMINATION.map(item => (
        <View key={item.title} style={styles.system}>
          <Text style={styles.systemTitle}>{item.title}</Text>

          {renderOptions(item.title, item.options, true)}

          {item.title === 'Central Nervous System (CNS)' &&
            checkboxes[`${item.title}:GCS Score`] &&
            renderInput('gcsScore', 'GCS Score', false, false)}
        </View>
      ))}
    </>
  );

  const handleFetchDiagnostics = async () => {
  if (loadingDiagnostics) return;

  if (!accessToken || !patient.ipd_admission_id || !patient.uid) {
    Alert.alert('Error', 'Required patient details are missing.');
    return;
  }

  try {
    setLoadingDiagnostics(true);
    setDiagnosticsError('');

    const response = await getPhysicianDiagnostics(
      accessToken,
      patient.ipd_admission_id,
      patient.uid,
    );

    // Log response structure without exposing patient records
    console.log('Physician Diagnostics API Response:', {
      success: response?.success,
      dataKeys: Object.keys(response?.data ?? {}),
      isArray: Array.isArray(response?.data),
    });

    if (!response?.success) {
      throw new Error(
        response?.message || 'Unable to fetch diagnostics.',
      );
    }

    const records = Array.isArray(response.data)
      ? response.data
      : response.data?.diagnostics;

    if (!Array.isArray(records)) {
      throw new Error('Unexpected diagnostics response format.');
    }

    setDiagnostics(records);
    setDiagnosticsFetched(true);
  } catch (error: any) {
    setDiagnosticsError(
      error?.response?.data?.message ||
        error?.message ||
        'Unable to fetch diagnostics.',
    );
  } finally {
    setLoadingDiagnostics(false);
  }
};

useEffect(() => {
  if (
    accessToken &&
    patient.ipd_admission_id &&
    patient.uid
  ) {
    handleFetchDiagnostics();
  }
}, [
  accessToken,
  patient.ipd_admission_id,
  patient.uid,
]);

const handleUploadPDF = async () => {
  if (isReadOnly || isBusy || uploadingPDFRef.current) {
    return;
  }

  if (
    !accessToken ||
    !patient.ipd_admission_id ||
    !patient.patient_id || // Newly added
    !patient.uid
  ) {
    Alert.alert('Error', 'Required patient details are missing.');
    return;
  }

  try {
    uploadingPDFRef.current = true;
    setUploadingPDF(true);

    // Open PDF document picker
    const [file] = await pick({
      type: [types.pdf],
      allowMultiSelection: false,
    });

    if (!file?.uri) {
      return;
    }

    if (file.error) {
      throw new Error('Unable to access the selected PDF.');
    }

    // Upload selected PDF
const response = await uploadPhysicianDiagnostic(
  accessToken,
  patient.ipd_admission_id,
  patient.patient_id, // Newly added
  patient.uid,
  {
    uri: file.uri,
    name: file.name || 'diagnostic-report.pdf',
    type: 'application/pdf',
  },
);

    if (__DEV__) {
      console.log('Upload Diagnostic API Response:', {
        success: response?.success,
        message: response?.message,
      });
    }

    if (!response?.success) {
      throw new Error(
        response?.message || 'Unable to upload PDF.',
      );
    }

    Alert.alert(
      'Success',
      response.message || 'PDF uploaded successfully.',
    );

    // Require assessment reload/save verification before signing
    refreshRequired.current = true;

    // Refresh diagnostic records
    await handleFetchDiagnostics();

} catch (error: any) {
  if (
    isErrorWithCode(error) &&
    error.code === errorCodes.OPERATION_CANCELED
  ) {
    return;
  }

  if (__DEV__) {
    console.log('Upload PDF Error:', {
      status: error?.response?.status,
      message: error?.response?.data?.message,
      error: error?.message,
      code: error?.code,
    });
  }

  Alert.alert(
    'Upload Failed',
    error?.response?.data?.message ||
      error?.message ||
      'Unable to upload PDF.',
  );
} finally {
  uploadingPDFRef.current = false;
  setUploadingPDF(false);
}
};

  // Section 4: Review of Prior Diagnostics
// Section 4: Review of Prior Diagnostics
const renderDiagnostics = () => (
  <>
    <Text style={styles.muted}>
      Review available laboratory and radiology records
    </Text>

    <View style={styles.row}>
      {/* Fetch Diagnostics */}
      <TouchableOpacity
        style={[
          styles.outline,
          styles.flex,
          loadingDiagnostics && {opacity: 0.6},
        ]}
        disabled={loadingDiagnostics}
        onPress={handleFetchDiagnostics}>

        {loadingDiagnostics ? (
          <ActivityIndicator size="small" color="#2563EB" />
        ) : (
          <RefreshCw size={15} color="#2563EB" />
        )}

        <Text style={styles.blueText}>
          {loadingDiagnostics
            ? 'Fetching...'
            : 'Fetch Diagnostics'}
        </Text>
      </TouchableOpacity>

      {/* Upload PDF */}
      {!isReadOnly && (
<TouchableOpacity
  style={[
    styles.outline,
    styles.flex,
    (isReadOnly || isBusy) && {opacity: 0.5},
  ]}
  disabled={isReadOnly || isBusy}
  onPress={handleUploadPDF}>

  {uploadingPDF ? (
    <ActivityIndicator
      size="small"
      color="#2563EB"
    />
  ) : (
    <Upload size={15} color="#2563EB" />
  )}

  <Text style={styles.blueText}>
    {uploadingPDF ? 'Uploading...' : 'Upload PDF'}
  </Text>
</TouchableOpacity>
      )}
    </View>

    {/* Loading */}
    {loadingDiagnostics ? (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#2563EB" />

        <Text style={styles.muted}>
          Fetching diagnostic records...
        </Text>
      </View>
    ) : diagnosticsError ? (
      <Text style={styles.diagnosticsError}>
        {diagnosticsError}
      </Text>
    ) : diagnostics.length === 0 ? (
      <Text style={styles.empty}>
        {diagnosticsFetched
          ? 'No diagnostic records found.'
          : 'Click Fetch Diagnostics to view patient records.'}
      </Text>
    ) : (
      diagnostics.map((item, index) => {
        const status = item.status || 'UNKNOWN';

        return (
          <View
            key={`${item.id ?? 'diagnostic'}-${index}`}
            style={styles.diagnosticCard}>

            <View style={styles.diagnosticIcon}>
              <FileText size={20} color="#2563EB" />
            </View>

            <View style={styles.flex}>
              <Text style={styles.label}>
                {item.test_name ||
                  item.name ||
                  'Diagnostic Record'}
              </Text>

              <Text style={styles.muted}>
                {item.type || item.test_type || '—'}
              </Text>

              <Text style={styles.muted}>
                {item.date || item.created_at || '—'}
              </Text>
            </View>

            <Text
              style={
                status === 'COMPLETED'
                  ? styles.admitted
                  : styles.pending
              }>
              {status}
            </Text>
          </View>
        );
      })
    )}
  </>
);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'Assessment':
        return renderAssessment();

      case 'Vitals':
        return renderVitals();

      case 'Clinical Notes':
        return renderClinicalNotes();

      case 'Prescription':
        return renderPrescription();

      case 'Orders':
        return renderOrders();

      default:
        return null;
    }
  };

  const handleSelectICD10 = (item: any) => {
  if (isReadOnly || isBusy) return;

  const code =
    item.icd10_code ||
    item.icd_code ||
    item.code ||
    '';

  const name =
    item.description ||
    item.diagnosis_name ||
    item.name ||
    '';

  if (!code || !name) return;

  setSelectedICD10({
    code,
    name,
  });

  setDiagnosisSearch('');
  setDiagnosisList([]);
  setShowDiagnosisList(false);
};

const handleRemoveICD10 = () => {
  if (isReadOnly || isBusy) return;

  setSelectedICD10(null);
  setDiagnosisSearch('');
  setDiagnosisList([]);
  setShowDiagnosisList(false);
};

  // Section 5: Final Diagnosis
const renderFinalDiagnosis = () => (
  <>
    <Text style={styles.muted}>
      Physician's final clinical diagnosis
    </Text>

    {/* Final Diagnosis */}
    <View style={styles.field}>
      <Text style={styles.label}>
        Final Diagnosis
        <Text style={styles.required}> *</Text>
      </Text>

      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Enter final diagnosis..."
        placeholderTextColor="#94A3B8"
        multiline
        textAlignVertical="top"
        value={fields.finalDiagnosis || ''}
        editable={!isReadOnly && !isBusy}
        onChangeText={value => {
          updateField('finalDiagnosis', value);
          setDiagnosisSearch('');
          setDiagnosisList([]);
          setShowDiagnosisList(true);
        }}
      />
    </View>

    {/* ICD-10 Code */}
    <Text style={styles.label}>ICD-10 Code</Text>

    {/* Selected ICD-10 Code */}
    {selectedICD10 && (
      <View style={styles.selectedICDCard}>
        <View style={styles.flex}>
          <View style={styles.icdCodeRow}>
            <View style={styles.icdCodeBadge}>
              <Text style={styles.icdCodeBadgeText}>
                {selectedICD10.code}
              </Text>
            </View>
          </View>

          <Text style={styles.selectedICDName}>
            {selectedICD10.name}
          </Text>
        </View>

        {!isReadOnly && (
          <TouchableOpacity
            style={styles.removeICDButton}
            disabled={isBusy}
            onPress={handleRemoveICD10}>
            <Text style={styles.removeICDText}>
              Remove
            </Text>
          </TouchableOpacity>
        )}
      </View>
    )}

    {/* ICD-10 Search Input */}
    {!isReadOnly && (
      <View style={styles.diagnosisSearchContainer}>
        <Search size={18} color="#64748B" />

        <TextInput
          style={styles.diagnosisSearchInput}
          placeholder="Search ICD-10 by code or name"
          placeholderTextColor="#94A3B8"
          value={diagnosisSearch}
          editable={!isBusy}
          onChangeText={value => {
            setDiagnosisSearch(value);
            setDiagnosisList([]);
            setShowDiagnosisList(true);
          }}
        />

        {loadingDiagnosis && (
          <ActivityIndicator
            size="small"
            color="#2563EB"
          />
        )}
      </View>
    )}

    {/* Search Suggestions */}
    {showDiagnosisList && !isReadOnly && (
      <View style={styles.diagnosisList}>
        {loadingDiagnosis ? (
          <Text style={styles.empty}>
            Searching diagnoses...
          </Text>
        ) : diagnosisError ? (
          <Text style={styles.diagnosticsError}>
            {diagnosisError}
          </Text>
        ) : (
          diagnosisSearch.trim() ||
          fields.finalDiagnosis?.trim() ||
          ''
        ).length < 2 ? (
          <Text style={styles.empty}>
            Enter at least 2 characters.
          </Text>
        ) : diagnosisList.length === 0 ? (
          <Text style={styles.empty}>
            No diagnosis found.
          </Text>
        ) : (
          diagnosisList.map((item, index) => {
            const code =
              item.icd10_code ||
              item.icd_code ||
              item.code ||
              '';

            const name =
              item.description ||
              item.diagnosis_name ||
              item.name ||
              '';

            return (
              <TouchableOpacity
                key={`${code}-${index}`}
                style={styles.diagnosisItem}
                activeOpacity={0.7}
                disabled={isBusy || !code || !name}
                onPress={() => handleSelectICD10(item)}>

                <View style={styles.flex}>
                  <Text style={styles.diagnosisCode}>
                    {code}
                  </Text>

                  <Text style={styles.diagnosisName}>
                    {name}
                  </Text>

                  {!!item.category && (
                    <Text style={styles.muted}>
                      {item.category}
                    </Text>
                  )}
                </View>

                {selectedICD10?.code === code ? (
                  <Check size={18} color="#15803D" />
                ) : (
                  <Plus size={18} color="#2563EB" />
                )}
              </TouchableOpacity>
            );
          })
        )}
      </View>
    )}
  </>
);

  // Section 6: Initial Care Plan & CPOE
  const renderCarePlan = () => (
    <>
      <Text style={styles.subheading}>
        Dietary Directives
        <Text style={styles.required}> *</Text>
      </Text>

      {renderOptions('diet', [
        'Regular',
        'Liquid',
        'Diabetic',
        'NBM (Nil By Mouth)',
      ])}

      <View style={styles.divider} />

      <Text style={styles.subheading}>Nursing Care Instructions</Text>

      <Text style={styles.label}>Vitals Tracking Frequency</Text>

<TouchableOpacity
  style={styles.dropdown}
  disabled={isReadOnly || isBusy}
  onPress={() => setShowFrequency(prev => !prev)}>
        <Text
          style={[
            styles.dropdownText,
            !fields.frequency && { color: '#94A3B8' },
          ]}
        >
          {fields.frequency || 'Select Frequency'}
        </Text>

        {showFrequency ? (
          <ChevronUp size={18} color="#64748B" />
        ) : (
          <ChevronDown size={18} color="#64748B" />
        )}
      </TouchableOpacity>

      {showFrequency && !isReadOnly && !isBusy && (
        <View style={styles.dropdownList}>
          {[
            'Hourly',
            'Every 2 Hours',
            'Every 4 Hours',
            'Every 6 Hours',
            'As Directed',
          ].map(item => (
            <TouchableOpacity
              key={item}
              style={styles.dropdownItem}
              onPress={() => {
                updateField('frequency', item);
                setShowFrequency(false);
              }}
            >
              <Text style={styles.optionText}>{item}</Text>

              {fields.frequency === item && <Check size={16} color="#2563EB" />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.label}>Position</Text>

      {renderOptions(
        'position',
        ['Supine', 'Prone', 'Sitting', 'Semi-Fowler'],
        true,
      )}

      <Text style={styles.label}>Oxygen Requirements</Text>

      {renderOptions('oxygen', ['Oxygen Required'], true)}

      {checkboxes['oxygen:Oxygen Required'] && (
        <>
          {renderInput(
            'oxygenFlowRate',
            'Oxygen Flow Rate',
            false,
            false,
            'Enter flow rate',
          )}

          {renderInput(
            'oxygenDevice',
            'Oxygen Device',
            false,
            false,
            'Enter oxygen device',
          )}
        </>
      )}

      {renderInput(
        'nursingInstructions',
        'Additional Nursing Care Instructions',
      )}
    </>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={23} color="#172B4D" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Physician's Initial Assessment</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* Patient Information */}
        {renderPatientDetails()}

        {/* Tab Buttons */}
        {renderTabs()}

{/* Selected Tab Content */}
{activeTab === 'Assessment' && loadingAssessment ? (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#2563EB" />

    <Text style={styles.loadingText}>
      Loading physician assessment...
    </Text>
  </View>
) : activeTab === 'Assessment' && assessmentError ? (
  <View style={styles.loadingContainer}>
    <Text style={styles.loadingText}>
      {assessmentError}
    </Text>

    <TouchableOpacity
      style={styles.outline}
      onPress={() => setReloadKey(prev => prev + 1)}>
      <RefreshCw size={16} color="#2563EB" />

      <Text style={styles.blueText}>Retry</Text>
    </TouchableOpacity>
  </View>
) : (
  <>
    {activeTab === 'Assessment' &&
      hasExistingDrugOrders &&
      !isReadOnly && (
        <Text style={styles.loadingText}>
          Editing unavailable until existing drug orders are integrated.
        </Text>
      )}

    {renderTabContent()}
  </>
)}
      </ScrollView>

      {/* Fixed Bottom Buttons */}
{activeTab === 'Assessment' &&
  !loadingAssessment &&
  !assessmentError && (
  <View
    style={[
      styles.footer,
      {
        paddingBottom: Math.max(insets.bottom, 12),
      },
    ]}>
    {isReadOnly ? (
      <View style={styles.lockedContainer}>
        <LockKeyhole size={18} color="#15803D" />

        <Text style={styles.lockedText}>
          Assessment Signed & Locked
        </Text>
      </View>
    ) : (
      <>
        <TouchableOpacity
          style={[
            styles.save,
            isBusy && {opacity: 0.6},
          ]}
          activeOpacity={0.8}
          disabled={isBusy}
          onPress={handleSaveProgress}>
          {savingAssessment ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : (
            <Text style={styles.blueText}>Save Progress</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.submit,
            isBusy && {opacity: 0.6},
          ]}
          activeOpacity={0.8}
          disabled={isBusy}
          onPress={handleSubmit}>
          {signingAssessment ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Check size={17} color="#FFFFFF" />
              <Text style={styles.white}>E-Sign & Submit</Text>
            </>
          )}
        </TouchableOpacity>
      </>
    )}
  </View>
)}

            {/* Doctor Signature Modal */}
<SignatureModal
  visible={showSignatureModal}
  doctorName={doctorName}
  onClose={() => {
    if (!savingRef.current) {
      setShowSignatureModal(false);
    }
  }}
  onSave={handleSaveSignature}
/>

      {/* Add Medication Modal */}
      <Modal
        visible={medicineModal}
        transparent
        animationType="fade"
        onRequestClose={() => setMedicineModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.modalTitle}>Add Home Medication</Text>

            <Text style={styles.label}>Medicine Name</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter medicine name"
              placeholderTextColor="#94A3B8"
              value={medicineName}
              onChangeText={setMedicineName}
            />
            <Text style={styles.label}>Dose</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter dose"
              placeholderTextColor="#94A3B8"
              value={medicineDose}
              onChangeText={setMedicineDose}
            />

            <Text style={styles.label}>Frequency</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter frequency"
              placeholderTextColor="#94A3B8"
              value={medicineFrequency}
              onChangeText={setMedicineFrequency}
            />

            <Text style={styles.label}>Route</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter route"
              placeholderTextColor="#94A3B8"
              value={medicineRoute}
              onChangeText={setMedicineRoute}
            />
            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.save, styles.flex]}
                onPress={() => {
                  setMedicineModal(false);
                  setMedicineName('');
                  setMedicineDose('');
                  setMedicineFrequency('');
                  setMedicineRoute('');
                }}
              >
                <Text style={styles.blueText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAddMedication}
              >
                <Text style={styles.white}>Add Medication</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default PhysicianAssessmentScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },

  back: {
    padding: 6,
  },

  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#172B4D',
    marginLeft: 8,
  },

  content: {
    padding: 12,
    gap: 12,
    paddingBottom: 24,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
  },

  patientTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  flex: {
    flex: 1,
  },

  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#172B4D',
    marginBottom: 3,
  },

  muted: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 17,
  },

  admitted: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    overflow: 'hidden',
  },

  pending: {
    fontSize: 10,
    fontWeight: '600',
    color: '#B45309',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    overflow: 'hidden',
  },

  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  detail: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    padding: 9,
    borderRadius: 6,
  },

  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#172B4D',
    marginTop: 3,
  },

  sla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },

  clockIcon: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  slaTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 2,
  },

  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 12,
  },

  micIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  voiceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#EAF2FF',
    padding: 11,
    borderRadius: 8,
    minHeight: 48,
  },

  number: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  numberText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  sectionTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
    lineHeight: 19,
  },

  body: {
    paddingTop: 14,
    gap: 12,
  },

  field: {
    gap: 5,
  },

  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    lineHeight: 18,
  },

  required: {
    color: '#DC2626',
    fontWeight: '600',
  },

  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 10,
    fontSize: 13,
    color: '#172B4D',
    backgroundColor: '#FFFFFF',
    minHeight: 44,
  },

  multiline: {
    minHeight: 85,
  },

  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 3,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  outline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 9,
    borderRadius: 7,
    minHeight: 40,
  },

  blueText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },

  empty: {
    padding: 18,
    textAlign: 'center',
    color: '#64748B',
    fontSize: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
  },

  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
  },

  optionText: {
    fontSize: 12,
    color: '#334155',
  },

  mark: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radio: {
    borderRadius: 10,
  },

  selected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },

  subheading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172B4D',
  },

  examinationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  exam: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    gap: 3,
  },

  system: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    gap: 8,
  },

  systemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    paddingBottom: 8,
  },

  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  diagnosticCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
  },

  diagnosticIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    backgroundColor: '#FFFFFF',
  },

  dropdownText: {
    fontSize: 13,
    color: '#334155',
  },

  dropdownList: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },

  editableText: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginVertical: 4,
  },

  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 5,
  },

  save: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    backgroundColor: '#FFFFFF',
  },

  submit: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#15803D',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },

  white: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },

  dialog: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    gap: 14,
  },

  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#172B4D',
  },

  addButton: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 4,
    gap: 4,
  },

  tabButton: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 7,
    paddingHorizontal: 2,
    paddingVertical: 8,
  },

  activeTab: {
    backgroundColor: '#2563EB',
  },

  tabText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },

  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  lockedContainer: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  backgroundColor: '#DCFCE7',
  borderWidth: 1,
  borderColor: '#BBF7D0',
  borderRadius: 8,
  minHeight: 46,
},

lockedText: {
  fontSize: 13,
  fontWeight: '700',
  color: '#15803D',
},

loadingContainer: {
  paddingVertical: 40,
  paddingHorizontal: 16,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
},

loadingText: {
  fontSize: 14,
  color: '#64748B',
  textAlign: 'center',
},

diagnosticsError: {
  fontSize: 12,
  color: '#DC2626',
  textAlign: 'center',
  paddingVertical: 12,
},

diagnosisSearchContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#CBD5E1',
  borderRadius: 8,
  paddingHorizontal: 12,
  backgroundColor: '#FFFFFF',
  minHeight: 46,
  gap: 8,
},

diagnosisSearchInput: {
  flex: 1,
  fontSize: 13,
  color: '#172B4D',
  paddingVertical: 10,
},

diagnosisList: {
  borderWidth: 1,
  borderColor: '#E2E8F0',
  borderRadius: 8,
  backgroundColor: '#FFFFFF',
  overflow: 'hidden',
},

diagnosisItem: {
  flexDirection: 'row',
  alignItems: 'center',
  padding: 12,
  borderBottomWidth: 1,
  borderBottomColor: '#E2E8F0',
  gap: 10,
},

diagnosisCode: {
  fontSize: 13,
  fontWeight: '700',
  color: '#2563EB',
},

diagnosisName: {
  fontSize: 13,
  color: '#334155',
  marginTop: 4,
},

selectedICDCard: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#F0FDF4',
  borderWidth: 1,
  borderColor: '#BBF7D0',
  borderRadius: 8,
  padding: 12,
  gap: 10,
},

icdCodeRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: 6,
},

icdCodeBadge: {
  backgroundColor: '#166534',
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 4,
},

icdCodeBadgeText: {
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: '700',
},

selectedICDName: {
  fontSize: 13,
  fontWeight: '500',
  color: '#166534',
  lineHeight: 19,
},

removeICDButton: {
  backgroundColor: '#FEE2E2',
  paddingHorizontal: 10,
  paddingVertical: 7,
  borderRadius: 5,
},

removeICDText: {
  fontSize: 12,
  fontWeight: '600',
  color: '#DC2626',
},
});
