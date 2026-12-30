import axios from 'axios';
import ReactNativeBlobUtil from 'react-native-blob-util';
const BASE_URL = 'https://hims-api.zynotechnologies.com';

export interface OtCase {
  preop_id: number;
  uid: string;
  entity_id: number;
  patient_id: number;
  ipd_admission_id: number | null;
  ipd_no: string | null;
  icu_no: string | null;
  admission_type: string;
  surgery_name: string | null;
  patient_name: string;
  uhid: string;
  doctor_name: string | null;
  nurse_name: string | null;
  nurse_attested: number;
  status: string;
}

export interface PatientAllergy {
  allergy_id: number;
  entity_id: number;
  patient_id: number;
  ipd_admission_id: number;
  allergy_type: string | null;
  allergy_name: string | null;
  reaction: string | null;
  severity: string | null;
  verified: boolean;
  is_deleted: boolean;
}

export const getPatientAllergies = async (
  accessToken: string, entityId: number, patientId: number, admissionId: number, signal?: AbortSignal,
) => {
  const response = await axios.get<{success: boolean; message: string; data: PatientAllergy[]}>(
    `${BASE_URL}/api/v1/ipd-cpoe/nurse/allergies/${patientId}/${admissionId}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface OtSignIn {
  sign_in_id: number;
  entity_id: number;
  preop_id: number;
  patient_id: number;
  ipd_admission_id: number | null;
  icu_admission_id: number | null;
  uid: string;
  doctor_id: number | null;
  nurse_id: number | null;
  attending_staff: string | null;
  status: string;
  is_deleted: boolean;
  doctor_signature_data: string | null;
  nurse_signature_data: string | null;
  doctor_signed_at: string | null;
  nurse_signed_at: string | null;
  responses: {entity_id: number; sign_in_id: number; field_key: string; field_value: string | null}[];
}

export interface OtTimeOut {
  timeout_id: number;
  entity_id: number;
  uid: string;
  preop_id: number;
  patient_id: number;
  ipd_admission_id: number | null;
  icu_admission_id: number | null;
  nurse_id: number | null;
  anesthesiologist_name: string | null;
  anesthesia_technique: string | null;
  surgery_type_id: number | null;
  anesthesia_technique_id: number | null;
  anesthesiologist_id: number | null;
  status: string;
  is_deleted: boolean;
  surgeon_signature: string | null;
  surgeon_signed_at: string | null;
  anesthetist_signature: string | null;
  anesthetist_signed_at: string | null;
  nurse_signature: string | null;
  nurse_signed_at: string | null;
  responses: {timeout_id: number; entity_id: number; field_key: string; field_value: string | null}[];
}

export const getOtTimeOut = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtTimeOut | null}>(
    `${BASE_URL}/api/v1/ot/time-out/${encodeURIComponent(uid)}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface OtAnesthesiologist {
  employee_id: number;
  primary_entity_id: number;
  anesthesiologist_name: string;
}

export const getOtAnesthesiologists = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtAnesthesiologist[]}>(
    `${BASE_URL}/api/v1/ot/anesthesiologists`,
    {params: {page_url: `/master/operation-theatre/ot-case-details/${uid}`, page_name: uid}, headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface OtAnesthesiaTechnique {
  id: number;
  anaesthetist_type_name: string;
  status: number;
  entity_id: number;
}

export const getOtAnesthesiaTechniques = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtAnesthesiaTechnique[]}>(
    `${BASE_URL}/api/v1/ot/anesthesia-techniques`,
    {params: {page_url: `/master/operation-theatre/ot-case-details/${uid}`, page_name: uid}, headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface OtSurgeryType {
  id: number;
  surgery_code: string;
  surgery_name: string;
  price: number;
}

export const getOtSurgeryTypes = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtSurgeryType[]}>(
    `${BASE_URL}/api/v1/ot/surgery-types`,
    {params: {page_url: `/master/operation-theatre/ot-case-details/${uid}`, page_name: uid}, headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export const getOtSignIn = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtSignIn | null}>(
    `${BASE_URL}/api/v1/ipd/ot/sign-in/${encodeURIComponent(uid)}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface SaveOtSignInPayload {
  uid: string;
  entity_id: number;
  preop_id: number;
  ipd_admission_id: number | null;
  icu_admission_id: number | null;
  patient_id: number;
  doctor_id: number;
  nurse_id: number;
  attending_staff: string;
  status: string;
  responses: {field_key: string; field_label: string; section_name: string; field_type: 'checkbox' | 'radio'; field_value: boolean | 'yes' | 'no'}[];
}

export const saveOtSignIn = async (accessToken: string, entityId: number, payload: SaveOtSignInPayload) => {
  const response = await axios.post<{success: boolean; message?: string; data: OtSignIn}>(
    `${BASE_URL}/api/v1/ipd/ot/sign-in/save`, payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}},
  );
  return response.data;
};

export interface SignOtSignInPayload {
  entity_id: number;
  signer_type: 'DOCTOR';
  signature_data: string;
  preop_id: number;
  ipd_admission_id: number | null;
  icu_admission_id: number | null;
  patient_id: number;
  doctor_id: number;
  nurse_id: number;
  attending_staff: string;
}

export const signOtSignIn = async (accessToken: string, uid: string, payload: SignOtSignInPayload) => {
  const response = await axios.post<{success: boolean; message?: string; data: {uid: string; sign_in_id: number; signer_type: string; signed_at: string}}>(
    `${BASE_URL}/api/v1/ipd/ot/sign-in/${encodeURIComponent(uid)}/signature`, payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(payload.entity_id), Accept: 'application/json'}},
  );
  return response.data;
};

export interface OtPreOpAssessment {
  preop_id: number;
  entity_id: number;
  patient_id: number;
  ipd_admission_id: number | null;
  uid: string;
  nurse_id: number | null;
  nurse_name: string | null;
  nurse_employee_code: string | null;
  is_deleted: boolean;
}

export const getOtPreOpAssessment = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtPreOpAssessment | null}>(
    `${BASE_URL}/api/v1/ipd/ot/pre-op/assessment/${encodeURIComponent(uid)}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  return response.data;
};

export interface OtWorkflowStage {
  id: number;
  title: string;
  saved: boolean;
  done: boolean;
  missing_signatures: string[];
  message: string | null;
}

export interface OtWorkflowStatus {
  stages: OtWorkflowStage[];
  current_stage: number;
}

export const getOtWorkflowStatus = async (accessToken: string, entityId: number, uid: string, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; data: OtWorkflowStatus}>(
    `${BASE_URL}/api/v1/ot/workflow-status/${encodeURIComponent(uid)}`,
    {
      params: {page_url: `/master/operation-theatre/ot-case-details/${uid}`},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  return response.data;
};

export const getOtCaseList = async (accessToken: string, entityId: number, signal?: AbortSignal) => {
  const response = await axios.get<{success: boolean; message: string; data: OtCase[]}>(
    `${BASE_URL}/api/v1/ot/preop-assessment-list`,
    {
      params: {page_url: '/master/operation-theatre/ot-case-list', page_name: 'ot-case-list'},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  return response.data;
};

let authenticatedRequestSource = axios.CancelToken.source();
let currentAccessToken: string | null = null;

export const startAuthenticatedSession = (accessToken: string) => {
  authenticatedRequestSource.cancel('Session changed');
  authenticatedRequestSource = axios.CancelToken.source();
  currentAccessToken = accessToken;
};

export const cancelAuthenticatedRequests = () => {
  currentAccessToken = null;
  authenticatedRequestSource.cancel('Session ended');
};

axios.interceptors.request.use(config => {
  const authorization = config.headers.get('Authorization');
  if (authorization) {
    if (currentAccessToken && authorization === `Bearer ${currentAccessToken}`) {
      config.cancelToken = authenticatedRequestSource.token;
    } else {
      const cancelledRequest = axios.CancelToken.source();
      cancelledRequest.cancel('Session ended');
      config.cancelToken = cancelledRequest.token;
    }
  }
  return config;
}, undefined, {synchronous: true});

export interface DischargeSummaryAiContext {
  success: boolean;
  data: {
    admission: {ipd_admission_id: number; patient_id: number};
    [key: string]: unknown;
  };
}

export interface DischargeSummaryAiDraft {
  ipd_admission_id: number;
  patient_id: number;
  diagnosis: string | null;
  course: string | null;
  procedures: string | null;
  advice: string | null;
  followUp: string | null;
  followUpDate: string | null;
  admission_source: string | null;
  reason_for_admission: string | null;
  condition_on_admission: string | null;
  condition_on_discharge: string | null;
  comorbidities: string | null;
  medications: {generic: string | null; brand: string | null; dosage: string | null; route: string | null; frequency: string | null; duration: string | null}[] | null;
}

export interface SaveDischargeSummaryPayload {
  entity_id: number;
  discharge_id: number | null;
  ipd_admission_id: number;
  patient_id: number;
  diagnosis: string;
  course: string;
  procedures: string;
  advice: string;
  followUp: string;
  followUpDate: string | null;
  admission_source: string;
  reason_for_admission: string;
  condition_on_admission: string;
  condition_on_discharge: string;
  comorbidities: string | null;
  medications: {generic: string; brand: string; dosage: string; route: string; frequency: string; duration: string}[];
}

export const saveDischargeSummary = async (
  accessToken: string,
  payload: SaveDischargeSummaryPayload,
) => {
  const response = await axios.post<{
    success: boolean;
    message?: string;
    data?: {discharge_id: number; ipd_admission_id: number; patient_id: number};
  }>(
    `${BASE_URL}/api/ipd/discharge-summary`,
    payload,
    {
      params: {page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(payload.entity_id),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );
  if (response.data?.success !== true || !response.data.data) {
    throw new Error('Unable to save discharge summary');
  }
  return response.data;
};

export interface DischargeSummarySignature {
  discharge_id: number;
  is_signed: boolean;
  signed_by_name: string | null;
  signed_at: string | null;
  sign_remarks: string | null;
  signature_data: string | null;
}

export interface SavedDischargeSummary {
  discharge_id: number;
  entity_id: number;
  ipd_admission_id: number;
  patient_id: number;
  final_diagnosis: string | null;
  treatment_course: string | null;
  procedures: string | null;
  advice: string | null;
  follow_up: string | null;
  follow_up_date: string | null;
  admission_source: string | null;
  reason_for_admission: string | null;
  condition_on_admission: string | null;
  condition_on_discharge: string | null;
  comorbidities: string | null;
  medications: {generic: string | null; brand: string | null; dosage: string | null; route: string | null; frequency: string | null; duration: string | null}[] | null;
}

export const getSavedDischargeSummary = async (
  accessToken: string,
  entityId: number,
  admissionId: number,
  signal?: AbortSignal,
) => {
  const response = await axios.get<{success: boolean; data: SavedDischargeSummary}>(
    `${BASE_URL}/api/ipd/discharge-summary/${admissionId}`,
    {
      params: {page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  return response.data;
};

export const getDischargeSummarySignature = async (
  accessToken: string,
  entityId: number,
  id: number,
  signal?: AbortSignal,
) => {
  const response = await axios.get<{success: boolean; data: DischargeSummarySignature}>(
    `${BASE_URL}/api/ipd/discharge-summary/${id}/signature`,
    {
      params: {page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  return response.data;
};

export const signDischargeSummary = async (
  accessToken: string,
  entityId: number,
  payload: {ipd_admission_id: number; signature_data: string; sign_remarks: string},
) => {
  const response = await axios.post<{
    success: boolean;
    message?: string;
    data?: DischargeSummarySignature;
  }>(`${BASE_URL}/api/ipd/discharge-summary/sign`, payload, {
    params: {page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'x-entity-id': String(entityId),
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });
  return response.data;
};

export const unsignDischargeSummary = async (
  accessToken: string,
  entityId: number,
  admissionId: number,
) => {
  const response = await axios.post<{success: boolean; message?: string}>(
    `${BASE_URL}/api/ipd/discharge-summary/unsign`,
    {ipd_admission_id: admissionId},
    {
      params: {page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );
  return response.data;
};

export const getDischargeSummaryAiContext = async (
  accessToken: string, entityId: number, admissionId: number, date: string, signal?: AbortSignal,
): Promise<DischargeSummaryAiContext> => {
  const response = await axios.get<DischargeSummaryAiContext>(
    `${BASE_URL}/api/v1/ipd/discharge-summary/ai-context/${admissionId}`,
    {
      params: {date, page_url: '/master/ipd-management/discharge', page_name: 'discharge'},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  if (response.data?.success !== true || !response.data.data?.admission) {
    throw new Error('Invalid discharge summary context response');
  }
  return response.data;
};

export const getDischargeSummaryAiDraft = async (
  accessToken: string, context: DischargeSummaryAiContext, signal?: AbortSignal,
): Promise<DischargeSummaryAiDraft> => {
  const response = await axios.post<DischargeSummaryAiDraft>(
    'https://aihims.zynotechnologies.com/ipd/discharge-per-day', context,
    {headers: {Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json'}, signal},
  );
  return response.data;
};
// const BASE_URL = 'http://192.168.1.79:3000';

export const staffLogin = async (
  encryptedEmail: string,
  encryptedPassword: string,
) => {
  const response = await axios.post(
    // 'https://hims-api.zynotechnologies.com/api/auth/signin',
    `${BASE_URL}/api/auth/signin`,
    {
      encryptedEmail,
      encryptedPassword,
    },
    {
      headers: {
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};

// Doctor OPD Dashboard API
export const getDoctorOpdDashboard = async (
  accessToken: string,
  status: string = 'all',
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/doctor/opd-dashboard`,
    {
      params: {
        status,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};


 // Get Single Patient Vitals API
export const getSingleVitals = async (
  accessToken: string,
  patientId: number,
  visitId: number,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/getsinglevitals`,
    {
      params: {
        patient_id: patientId,
        visit_id: visitId,
        page_url:
          '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// export interface SaveClinicalNotesPayload {
//   created_by: number;
//   doctor_id: number;
//   dept_id: number;
//   department_id: number;
//   patient_id: number;
//   visit_id: number;

//   chief_complaint: string;
//   history_of_present_illness: string;
//   past_medical_surgical_history: string;
//   medication_history: string;
//   allergies: string;
//   personal_family_history: string;

//   pe_general_appearance: string;
//   pe_cardiovascular: string;
//   pe_respiratory: string;
//   pe_gastrointestinal: string;
//   pe_central_nervous: string;
//   pe_musculoskeletal_skin: string;

//   primary_diagnosis: string;
//   icd10_code: string;
//   secondary_differential_diagnoses: string;

//   management_goals: string;
//   dietary_lifestyle_advice: string;
//   follow_up_schedule: string;
//   specialty_referral: string;
// }

// Save Patient Clinical Notes API
// export const saveClinicalNotes = async (
//   accessToken: string,
//   payload: SaveClinicalNotesPayload,
// ) => {
//   const response = await axios.post(
//     `${BASE_URL}/api/v1/saveClinicalNotes`,
//     payload,
//     {
//       params: {
//         page_url:
//           '/master/opd-management/patients/consultation',
//         page_name: 'consultation',
//       },
//       headers: {
//         Authorization: `Bearer ${accessToken}`,
//         'x-entity-id': '1',
//         Accept: 'application/json',
//         'Content-Type': 'application/json',
//       },
//     },
//   );

//   return response.data;
// };

// Get Patient Clinical Notes API
export const getPatientClinicalNotes = async (
  accessToken: string,
  patientId: number,
  visitId: number,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/clinic-notes/patient/${patientId}`,
    {
      params: {
        visit_id: visitId,
        page_url:
          '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Medicine List API
export const getMedicineList = async (accessToken: string, entityId = 1) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/medicine-list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Dosage List API
export const getDosageList = async (accessToken: string) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/dosage-list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Medicine Frequency List API
export const getMedicineFrequencyList = async (
  accessToken: string,
  entityId = 1,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/medicine-frequency-list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Medicine Duration List API
export const getMedicineDurationList = async (
  accessToken: string,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/medicine-duration-list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Medicine Route List API
export const getMedicineRouteList = async (
  accessToken: string,
  entityId = 1,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/medicine-route-list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Save Prescription API

export interface PrescriptionMedicinePayload {
  id: number;
  name: string;
  dosage: number;
  frequency: string;
  duration: string;
  route: number;
  instructions: string;
  is_lasa: boolean;
  is_high_alert: boolean;
  tall_man_name: string;
  lasa_confused_with: string;
  lasa_warning: string;
  total: number;
}

export interface SavePrescriptionPayload {
  patient_id: number;
  doctor_id: number;
  department_id: number;
  visit_id: number;
  created_by: number;
  medicines: PrescriptionMedicinePayload[];
  additional_notes: string;
}

export const savePrescription = async (
  accessToken: string,
  payload: SavePrescriptionPayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/savePrescription`,
    payload,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};

// Get Laboratory Test List API
export const getLaboratoryTestList = async (
  accessToken: string,
  entityId = 1,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/laboratory_test_list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Get Radiology Test List API
export const getRadiologyTestList = async (
  accessToken: string,
  entityId = 1,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/radiology_test_list`,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

export interface ConsultationOrderTest {
  test_id: number;
  priority: string;
}

export interface CreateConsultationOrderPayload {
  patient_id: number;
  doctor_id: number;
  department_id: number;
  visit_id: number;
  created_by: number;
  total_amount: number;
  discount_percent: number;
  paid_amount: number;
  laboratory_tests: ConsultationOrderTest[];
  radiology_tests: ConsultationOrderTest[];
}

export const createConsultationOrder = async (
  accessToken: string,
  payload: CreateConsultationOrderPayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/createConsultationOrder`,
    payload,
    {
      params: {
        page_url:
          '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};


export interface MarkConsultationCompletePayload {
  patient_id: number;
  doctor_id: number;
  department_id: number;
  visit_id: number;
  status: 'Completed';
  updated_by: number;
}

export const markConsultationComplete = async (
  accessToken: string,
  payload: MarkConsultationCompletePayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/mark-consultation-complete`,
    payload,
    {
      params: {
        page_url: '/master/opd-management/patients/consultation',
        page_name: 'consultation',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};

// Get IPD Admitted Patient List API
export const getAdmittedPatientList = async (
  accessToken: string,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/ipd-admission/admitted-list`,
    {
      params: {
        entity_id: 1,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

export interface HomeMedication {
  drugName: string;
  dose: string;
  frequency: string;
  route: string;
}

export interface SavePhysicianAssessmentPayload {
  physician_assessment_id: number | null;
  ipd_admission_id: number;
  patient_id: number;
  entity_id: number;
  doctor_id: number;

  chief_complaints: string;
  history_present_illness: string;
  past_medical_history: string;
  past_surgical_history: string;
  previous_surgeries_hospitalizations: string;
  family_history: string;

  smoking: boolean;
  alcohol: boolean;
  substance_abuse: boolean;
  personal_habits_details: string;
  lmp: string | null;

  has_allergy: boolean;
  allergy_details: string;

  pallor: boolean;
  icterus: boolean;
  clubbing: boolean;
  cyanosis: boolean;
  edema: boolean;
  lymphadenopathy: boolean;
  gcs_score: number | null;

  cvsFindings: string[];
  rsFindings: string[];
  cnsFindings: string[];
  giFindings: string[];
  nursingPositions: string[];

  homeMedications: HomeMedication[];

  final_diagnosis: string;
  dietary_directive: string;
  vitals_frequency: string;

  oxygen_required: boolean;
  oxygen_flow_rate: string;
  oxygen_device: string;
  nursing_care_instructions: string;

  drugOrders: unknown[];
}

// Save Physician Assessment API
export const savePhysicianAssessment = async (
  accessToken: string,
  patientUid: string,
  payload: SavePhysicianAssessmentPayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/ipd/physician-assessment/save`,
    payload,
    {
      params: {
        page_url:
          `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(payload.entity_id),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};

export interface SignPhysicianAssessmentPayload {
  physician_assessment_id: number;
  signed_by: number;
  auth_method: string;
  signature_data: string;
  remarks: string;
}

export const signPhysicianAssessment = async (
  accessToken: string,
  patientUid: string,
  payload: SignPhysicianAssessmentPayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/ipd/physician-assessment/sign`,
    payload,
    {
      params: {
        page_url: `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  return response.data;
};

// Get Physician Assessment By Admission API
export const getPhysicianAssessmentByAdmission = async (
  accessToken: string,
  admissionId: number,
  patientUid: string,
  signal?: AbortSignal,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/ipd/physician-assessment/by-admission/${admissionId}`,
    {
      params: {
        page_url: `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
      signal,
    },
  );

  return response.data;
};

// Fetch Prior Diagnostics API
export const getPhysicianDiagnostics = async (
  accessToken: string,
  admissionId: number,
  patientUid: string,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/ipd/physician-assessment/diagnostics`,
    {
      params: {
        ipd_admission_id: admissionId,
        page_url: `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
    },
  );

  return response.data;
};

// Upload Physician Diagnostic PDF
// Upload Physician Diagnostic PDF
export const uploadPhysicianDiagnostic = async (
  accessToken: string,
  admissionId: number,
  patientId: number,
  patientUid: string,
  file: {
    uri: string;
    name: string;
    type: string;
  },
) => {
  const formData = new FormData();

  formData.append('ipd_admission_id', String(admissionId));
  formData.append('patient_id', String(patientId));
  formData.append('diagnostic_type', 'EXTERNAL_REPORT');

  formData.append('file', {
    uri: file.uri,
    name: file.name,
    type: 'application/pdf',
  } as any);

  const response = await axios.post(
    `${BASE_URL}/api/v1/ipd/physician-assessment/diagnostics/upload`,
    formData,
    {
      params: {
        page_url: `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  return response.data;
};

// ICD-10 Diagnosis Search API
export const getICD10List = async (
  accessToken: string,
  search: string,
  patientUid: string,
  signal?: AbortSignal,
) => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/icd10-list`,
    {
      params: {
        search,
        page_url: `/master/ipd-management/physician-assessment/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
      signal,
    },
  );

  return response.data;
};
// ==================== CPOE APIs ====================

// CPOE Medication Masters Interface
export interface CpoeMedicationMasters {
  medicines: {
    id: number;
    generic_name: string;
    brand_name: string | null;
    strength: string | null;
    dosage_form_id?: number | null;
    route: number | null;
    lasa_confused_with: string | null;
    lasa_warning: string | null;
  }[];

  routes: {
    route_id: number;
    route_name: string;
    route_code: string;
  }[];

  frequencies: {
    frequency_id: number;
    frequency_code: string;
    frequency_name: string;
  }[];
}

// Get CPOE Medication Masters API
export const getCpoeMedicationMasters = async (
  accessToken: string,
): Promise<CpoeMedicationMasters> => {
  const response = await axios.get(
    `${BASE_URL}/api/v1/ipd-cpoe/medication/masters`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    },
  );

  const data = response.data.data;

  if (
    !response.data.success ||
    !data ||
    !Array.isArray(data.medicines) ||
    !Array.isArray(data.routes) ||
    !Array.isArray(data.frequencies)
  ) {
    throw new Error('Invalid medication masters response');
  }

  return data;
};

// CPOE Medication Order Payload Interface
export interface CpoeMedicationOrderPayload {
  ipd_admission_id: number;
  patient_id: number;
  entity_id: number;

  medicine_id: number;
  medicine_name: string;
  dose: string;
  strength: string | null;
  dosage_form_id: number | null;

  frequency_id: number;
  route_id: number;
  frequency: string;
  route: string;

  duration: string;
  quantity: number | null;

  priority: 'ROUTINE' | 'URGENT' | 'STAT';
  is_stat: boolean;
  is_verbal: boolean;

  food_relation: string;
  start_date_time: string;
  administration_notes: string | null;

  diagnostic_test: string | null;
  dietary_note: string | null;

  is_high_alert: boolean;
  instructions: string;
  created_by: number;
}

// Create CPOE Medication Order API
export const createCpoeMedicationOrder = async (
  accessToken: string,
  payload: CpoeMedicationOrderPayload,
) => {
  const response = await axios.post(
    `${BASE_URL}/api/v1/ipd-cpoe/medication`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(payload.entity_id),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  if (response.data?.success === false) {
    throw new Error(
      response.data.message ||
        'Unable to create medication order',
    );
  }

  return response.data;
};

// Radiology Test Interface
export interface RadiologyTest {
  id: number;
  test_code: string;
  test_name: string;
  test_category: number;
  body_part: string | null;
  hsn_code: number | null;
  modality: string | null;
  contrast_required: 'YES' | 'NO' | string;
  price: string;
  status: string;
}

// Get CPOE Radiology Test List API
export const getCpoeRadiologyTestList = async (
  accessToken: string,
  patientUid: string,
  signal?: AbortSignal,
): Promise<RadiologyTest[]> => {
  const response = await axios.get<{
    success: boolean;
    data: RadiologyTest[];
  }>(
    `${BASE_URL}/api/v1/radiology_test_list`,
    {
      params: {
        page_url:
          `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': '1',
        Accept: 'application/json',
      },
      signal,
    },
  );

  if (
    !response.data.success ||
    !Array.isArray(response.data.data)
  ) {
    throw new Error(
      'Invalid radiology test list response',
    );
  }

  const tests = response.data.data;

  // Filter active radiology tests
  const activeTests = tests.filter(
    test => !test.status || test.status === 'ACTIVE',
  );

  // Remove extra spaces from test names
  const radiologyTests = activeTests.map(test => ({
    ...test,
    test_name: test.test_name.trim(),
  }));

  return radiologyTests;
};

// Get CPOE Laboratory Test List API
export interface CpoeLaboratoryTest {
  id: number;
  test_name: string;
  status: string;
}

export const getCpoeLaboratoryTestList = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  signal?: AbortSignal,
): Promise<CpoeLaboratoryTest[]> => {
  const response = await axios.get<{success: boolean; data: CpoeLaboratoryTest[]}>(
    `${BASE_URL}/api/v1/getLaboratoryTestListbyParameters`,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
      signal,
    },
  );

  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error('Invalid laboratory test list response');
  }

  return response.data.data.filter(test => test.status === 'ACTIVE');
};

export interface EmergencyReferral {
  id: number;
  referral_no: string;
  uhid: string | null;
  uhid_type: string | null;
  patient_name: string | null;
  age: string | null;
  gender: string | null;
  triage_level: string | null;
  triage_level_desc: string | null;
  brought_by_name: string | null;
  brought_by_relationship: string | null;
  brought_by_contact: string | null;
  admitting_consultant_name: string | null;
  consultant_digital_sign: string | null;
  is_mlc: boolean;
  mlc_causes: string[] | null;
  status: string | null;
  arrival_mode: string | null;
  is_revisit: boolean;
  createdAt: string;
}

export interface EmergencyReferralResponse {
  success: boolean;
  data: EmergencyReferral[];
  stats: {total: number; red: number; orange: number; yellow: number; mlc: number};
  page: number;
  totalPages: number;
  totalCount: number;
}

export interface EmergencyBundle {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  display_order: number;
  is_active: boolean;
  is_deleted: boolean;
  items: {id: number; item_type: string; item_name: string | null; item_code: string | null; laboratory_id?: number | null; radiology_id?: number | null; medicine_id?: number | null; default_quantity: number | null; unit: string | null; route: string | null; is_stat: boolean; instructions: string | null; sequence: number; is_active: boolean; is_deleted: boolean; medicine: {selling_price: string | null} | null}[];
}

export interface CreateEmergencyBundlePayload {
  name: string;
  description: string;
  color: string;
  items: {item_type: string; item_name: string; item_code?: string; laboratory_id?: number; radiology_id?: number; medicine_id?: number; default_quantity: number; unit?: string; route?: string; is_stat: boolean; instructions?: string; sequence: number}[];
  targets: {milestone_name: string; target_minutes: number; sequence: number; linked_item_indexes: number[]}[];
}

export const createEmergencyBundle = async (accessToken: string, entityId: number, payload: CreateEmergencyBundlePayload) => {
  const response = await axios.post<{success: boolean; message: string}>(
    `${BASE_URL}/api/v1/cpoe/bundles`, payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json', 'Content-Type': 'application/json'}},
  );
  if (!response.data.success) throw new Error(response.data.message || 'Unable to create bundle.');
  return response.data;
};

export interface SubmitEmergencyCpoeOrderPayload {
  emergency_referral_id: number | string;
  bundle_id: number;
  clinical_notes: string;
  ordered_by_id: number;
  ordered_by_name: string;
  esign: {
    signature_data: string;
    signed_by: number;
    signed_by_name: string;
    signed_at: string;
    order_type: 'CPOE_ORDER';
  };
  digital_sign: 'E_SIGN_VERIFIED';
  items: {
    item_type: string;
    item_name: string;
    item_code?: string | null;
    laboratory_id?: number | null;
    radiology_id?: number | null;
    medicine_id?: number | null;
    quantity: number;
    unit?: string | null;
    unit_price?: number;
    route?: string | null;
    is_stat: boolean;
    instructions: string;
  }[];
}

export const submitEmergencyCpoeOrder = async (
  accessToken: string,
  entityId: number,
  payload: SubmitEmergencyCpoeOrderPayload,
) => {
  const response = await axios.post<{success: boolean; message: string}>(
    `${BASE_URL}/api/v1/cpoe/orders/custom`,
    payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json', 'Content-Type': 'application/json'}},
  );
  if (!response.data.success) throw new Error(response.data.message || 'Unable to submit orders');
  return response.data;
};

export const getEmergencyBundles = async (
  accessToken: string,
  entityId: number,
  signal?: AbortSignal,
): Promise<EmergencyBundle[]> => {
  const response = await axios.get<{success: boolean; data: EmergencyBundle[]}>(
    `${BASE_URL}/api/v1/cpoe/bundles`,
    {
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid emergency bundles response');
  }
  return response.data.data;
};

export interface ActiveAmbulanceMission {
  id: number;
  name: string | null;
  age: number | null;
  gender: string | null;
  triage: string | null;
  nature: string | null;
  location: string | null;
  complaint: string | null;
  paramedic: string | null;
  eta_remaining_minutes: number | null;
  procedures_count: number | null;
  unit: {name: string | null; type: string | null} | null;
  bay: {name: string | null} | null;
  latest_vitals: {hr: number | null; sbp: number | null; dbp: number | null; spo2: number | null; rr: number | null; pain: number | null; gcs: number | null; rhythm: string | null} | null;
}

export const getActiveAmbulanceMissions = async (
  accessToken: string, entityId: number, signal?: AbortSignal,
): Promise<ActiveAmbulanceMission[]> => {
  const response = await axios.get<{success: boolean; data: ActiveAmbulanceMission[]}>(
    `${BASE_URL}/api/v1/ambulance/missions`,
    {params: {status: 'active', page: 1, limit: 100}, headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid active ambulance missions response');
  }
  return response.data.data;
};

export interface AmbulanceMission {
  referral_id: number;
  triage: string | null;
  nature: string | null;
  location: string | null;
  age: number | null;
  gender: string | null;
  allergies: string | null;
  history: string | null;
  paramedic: string | null;
  mechanism: string | null;
  injury: string | null;
  recommendation: string | null;
  special_precautions: string | null;
  patient_valuables: string | null;
  dispatched_at: string | null;
  arrived_at: string | null;
  unit: {name: string | null; type: string | null; registration: string | null} | null;
  bay: {name: string | null} | null;
  vitals: {id: number; phase: string | null; hr: number | null; sbp: number | null; dbp: number | null; spo2: number | null; rr: number | null; etco2: number | null; gcs: number | null; pain: number | null; rhythm: string | null; notes: string | null; recorded_at: string | null}[] | null;
  procedures: {id: number; name: string | null; dose: string | null; by: string | null; outcome: string | null; notes: string | null; recorded_at: string | null}[] | null;
  handover: {signed_by: string | null; designation: string | null; remarks: string | null; signed_at: string | null; signature: string | null} | null;
}

export const getAmbulanceMissionByReferral = async (
  accessToken: string, entityId: number, referralId: number, signal?: AbortSignal,
): Promise<AmbulanceMission | null> => {
  const response = await axios.get<{success: boolean; data: AmbulanceMission | null}>(
    `${BASE_URL}/api/v1/ambulance/missions/by-referral/${referralId}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || (response.data.data && response.data.data.referral_id !== referralId)) {
    throw new Error('Invalid ambulance mission response');
  }
  return response.data.data ?? null;
};

export interface EmergencyMedicationOrder {
  id: number;
  item_name: string | null;
  quantity: number | null;
  unit: string | null;
  route: string | null;
  priority: string | null;
  instructions: string | null;
  status: string | null;
}

export interface EmergencyOrderItem extends EmergencyMedicationOrder {
  reference_id: number | null;
  entity_id: number;
  item_type: string;
  is_stat: boolean;
  is_active: boolean;
  is_deleted: boolean;
  order: {emergency_referral_id: number | null} | null;
  radiology: {test_name: string | null; body_part: string | null} | null;
  laboratory: {test_name: string | null; sample_type: string | null} | null;
}

export const downloadEmergencyLabReport = (accessToken: string, entityId: number, referenceId: number, path: string) =>
  ReactNativeBlobUtil.config({path}).fetch(
    'GET',
    `${BASE_URL}/api/v1/emergency/lab-report/${referenceId}`,
    {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/pdf'},
  );

export const downloadEmergencyRadiologyReport = (accessToken: string, entityId: number, referenceId: number, path: string) =>
  ReactNativeBlobUtil.config({path}).fetch(
    'GET',
    `${BASE_URL}/api/v1/emergency/radiology-report/${referenceId}`,
    {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/pdf'},
  );

export const getEmergencyOrderItems = async (
  accessToken: string,
  entityId: number,
  referralId: number,
  itemType: 'MEDICATION' | 'RADIOLOGY' | 'DIAGNOSTIC',
  signal?: AbortSignal,
): Promise<EmergencyOrderItem[]> => {
  const orders: EmergencyOrderItem[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await axios.get<{success: boolean; page: number; totalPages: number; data: EmergencyOrderItem[]}>(
      `${BASE_URL}/api/v1/cpoe/order-items`,
      {
        params: {item_type: itemType, emergency_referral_id: referralId, page},
        headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
        signal,
      },
    );
    const result = response.data;
    if (!result.success || !Array.isArray(result.data) || result.page !== page || !Number.isInteger(result.totalPages) || result.totalPages < 0) {
      throw new Error('Invalid order items response');
    }
    orders.push(...result.data.filter(item => item.entity_id === entityId && item.order?.emergency_referral_id === referralId && item.item_type === itemType && item.is_active && !item.is_deleted));
    totalPages = result.totalPages;
    page += 1;
  } while (page <= totalPages);
  return orders;
};

export interface EmergencyPharmacyItem {
  request_id: number;
  medicine_name: string | null;
  brand_name: string | null;
  generic_name: string | null;
  order_no: string | null;
  ordered_qty: number | null;
  issued_qty: string | null;
  returned_qty: string | null;
  status: string | null;
  requested_at: string | null;
  issued_at: string | null;
  dispensed_by: string | null;
  batches: {batch_no: string | null; qty: string | null}[];
}

export interface EmergencyPharmacyStatus {
  order_days: number;
  items: EmergencyPharmacyItem[];
}

export const getEmergencyPharmacyStatus = async (
  accessToken: string,
  entityId: number,
  referralId: number,
  signal?: AbortSignal,
): Promise<EmergencyPharmacyStatus> => {
  const response = await axios.get<{code: number; data: EmergencyPharmacyStatus}>(
    `${BASE_URL}/api/v1/hospitalPurchase/pharmacy/er/${referralId}`,
    {
      params: {entity_id: entityId},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  if (response.data.code !== 200 || !response.data.data || !Array.isArray(response.data.data.items)) {
    throw new Error('Invalid pharmacy status response');
  }
  return response.data.data;
};

export interface EmergencyCpoeOrder {
  id: number;
  order_no: string | null;
  status: string | null;
  ordered_by_name: string | null;
  ordered_at: string | null;
  items: {id: number}[];
}

export const getEmergencyCpoeOrders = async (
  accessToken: string,
  entityId: number,
  referralId: number,
  signal?: AbortSignal,
): Promise<EmergencyCpoeOrder[]> => {
  const response = await axios.get<{success: boolean; data: EmergencyCpoeOrder[]}>(
    `${BASE_URL}/api/v1/emergency-referrals/${referralId}/cpoe-orders`,
    {
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid emergency order history response');
  }
  return response.data.data;
};

export interface AdmissionBed {
  bed_id: number;
  bed_number: string;
  room_code: string | null;
  daily_rate: string | number | null;
  bed_status: string;
  status: string;
  is_deleated: string;
  entity_id: number;
  ward_id: number;
  bed_type_id: number;
}

export const getAdmissionBeds = async (
  accessToken: string, entityId: number, wardId: number, bedTypeId: number, signal?: AbortSignal,
): Promise<AdmissionBed[]> => {
  const response = await axios.get<{success: boolean; data: AdmissionBed[]}>(
    `${BASE_URL}/api/v1/ipd-admission/beds`,
    {params: {ward_id: wardId, bed_type_id: bedTypeId}, headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid beds response');
  }
  return response.data.data;
};

export interface AdmissionBedType {
  bed_type_id: number;
  bed_type_name: string;
  entity_id: number;
  status: string;
  is_deleated: string;
}

export const getAdmissionBedTypes = async (
  accessToken: string, entityId: number, signal?: AbortSignal,
): Promise<AdmissionBedType[]> => {
  const response = await axios.get<{success: boolean; data: AdmissionBedType[]}>(
    `${BASE_URL}/api/v1/ipd-admission/bed-types`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid bed types response');
  }
  return response.data.data;
};

export interface AdmissionWard {
  ward_id: number;
  ward_name: string | null;
  name?: string | null;
  ward_code: string | null;
  entity_id: number;
  status: string;
  is_deleated: string;
}

export const getAdmissionWards = async (
  accessToken: string, entityId: number, signal?: AbortSignal,
): Promise<AdmissionWard[]> => {
  const response = await axios.get<{success: boolean; data: AdmissionWard[]}>(
    `${BASE_URL}/api/v1/ipd-admission/wards`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  console.log('Wards API response:', response.data);
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid wards response');
  }
  return response.data.data;
};

export interface EmergencyReferralVital {
  id: number;
  entity_id: number;
  emergency_referral_id: number;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  heart_rate: number | null;
  respiratory_rate: number | null;
  temperature: string | number | null;
  spo2: number | null;
  spo2_on: string | null;
  recorded_at: string | null;
  is_active: boolean;
  is_deleted: boolean;
}

export const getEmergencyReferralVitals = async (
  accessToken: string, entityId: number, referralId: number, signal?: AbortSignal,
): Promise<EmergencyReferralVital[]> => {
  const response = await axios.get<{success: boolean; data: EmergencyReferralVital[]}>(
    `${BASE_URL}/api/v1/emergency-referrals/${referralId}/vitals`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || !Array.isArray(response.data.data) || response.data.data.some(vital => vital.emergency_referral_id !== referralId || vital.entity_id !== entityId)) {
    throw new Error('Invalid emergency referral vitals response');
  }
  return response.data.data;
};

export interface EmergencyReferralDetailsResponse {
  success: boolean;
  data: EmergencyReferral & {entity_id: number};
  server_time: string | null;
}

export interface EmergencyTransferPayload {
  destination: 'IPD' | 'ICU' | 'OT';
  transfer_to: 'IPD' | 'ICU' | 'OT';
  destination_ward_id: number | null;
  destination_ward_name: string | null;
  bed_type_id: number | null;
  bed_id: number | null;
  bed_number: string | null;
  ipd_admission_id: number | null;
  transferred_by_name: string;
  medical_reason: string;
  remarks: string;
}

export const transferEmergencyReferral = async (
  accessToken: string, entityId: number, referralId: number, payload: EmergencyTransferPayload,
): Promise<{success?: boolean; message?: string}> => {
  const response = await axios.post<{success?: boolean; message?: string}>(
    `${BASE_URL}/api/v1/emergency-referrals/${referralId}/transfer`,
    payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}},
  );
  if (response.data?.success === false) throw new Error(response.data.message || 'Unable to transfer patient');
  return response.data;
};

export interface EmergencyDischargePayload {
  discharge_type: string;
  discharge_note: string;
  discharged_by_name: string;
}

export const dischargeEmergencyReferral = async (
  accessToken: string, entityId: number, referralId: number, payload: EmergencyDischargePayload,
): Promise<{success: boolean; message: string}> => {
  const response = await axios.post<{success: boolean; message: string}>(
    `${BASE_URL}/api/v1/emergency-referrals/${referralId}/discharge`,
    payload,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}},
  );
  if (!response.data.success) throw new Error(response.data.message || 'Unable to discharge patient');
  return response.data;
};

export const getEmergencyReferralById = async (
  accessToken: string, entityId: number, referralId: number, signal?: AbortSignal,
): Promise<EmergencyReferralDetailsResponse> => {
  const response = await axios.get<EmergencyReferralDetailsResponse>(
    `${BASE_URL}/api/v1/emergency-referrals/${referralId}`,
    {headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'}, signal},
  );
  if (!response.data.success || !response.data.data || response.data.data.id !== referralId || response.data.data.entity_id !== entityId) {
    throw new Error('Invalid emergency referral response');
  }
  return response.data;
};

export const getEmergencyReferrals = async (
  accessToken: string,
  entityId: number,
  page: number,
  signal?: AbortSignal,
): Promise<EmergencyReferralResponse> => {
  const response = await axios.get<EmergencyReferralResponse>(
    `${BASE_URL}/api/v1/emergency-referrals`,
    {
      params: {page, limit: 10, page_url: '/master/emergency-management/referral-list', page_name: 'referral-list'},
      headers: {Authorization: `Bearer ${accessToken}`, 'x-entity-id': String(entityId), Accept: 'application/json'},
      signal,
    },
  );
  if (!response.data.success || !Array.isArray(response.data.data) || !response.data.stats) {
    throw new Error('Invalid emergency referrals response');
  }
  return response.data;
};

export interface CpoeDoctorHandoverHistory {
  handover_id: number;
  handover_date: string;
  handover_at: string | null;
  status: string;
  from_doctor_signed_at: string | null;
  to_doctor_signed_at: string | null;
  from_doctor_name: string | null;
  to_doctor_name: string | null;
  clinical_summary: string | null;
  clinical_stability: string | null;
  key_interventions: string | null;
  pending_diagnostic_loops: string | null;
  medication_changes: string | null;
  escalation_triggers: string | null;
  discharge_disposition_plan: string | null;
  remarks: string | null;
  rejected_reason: string | null;
}

export const getCpoeDoctorHandoverHistory = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  admissionId: number,
  signal?: AbortSignal,
): Promise<CpoeDoctorHandoverHistory[]> => {
  const response = await axios.get<{success: boolean; data: CpoeDoctorHandoverHistory[]}>(
    `${BASE_URL}/api/v1/ipd-cpoe/doctor-handover/history/${admissionId}`,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}/doctor-handover`,
        page_name: 'doctor-handover',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
      signal,
    },
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid handover history response');
  }
  return response.data.data;
};

export interface CreateCpoeDoctorHandoverPayload {
  ipd_admission_id: number;
  patient_id: number;
  entity_id: number;
  from_doctor_id: number;
  to_doctor_id: number;
  handover_date: string;
  clinical_summary: string | null;
  clinical_stability: string | null;
  key_interventions: string | null;
  pending_diagnostic_loops: string | null;
  medication_changes: string | null;
  escalation_triggers: string | null;
  discharge_disposition_plan: string | null;
  from_doctor_signature: string;
  from_doctor_signed_at: string;
  from_doctor_signature_remarks: string | null;
  remarks: string | null;
  created_by: number;
}

export const createCpoeDoctorHandover = async (
  accessToken: string,
  patientUid: string,
  payload: CreateCpoeDoctorHandoverPayload,
) => {
  const response = await axios.post<{success: boolean; message?: string}>(
    `${BASE_URL}/api/v1/ipd-cpoe/doctor-handover`,
    payload,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}/doctor-handover`,
        page_name: 'doctor-handover',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(payload.entity_id),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  if (response.data?.success === false) {
    throw new Error(response.data.message || 'Unable to create handover.');
  }
  return response.data;
};

// Doctor handover receiving doctors
export interface CpoeHandoverDoctor {
  employee_id: number;
  title: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string | null;
}

export const getCpoeHandoverDoctors = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  signal?: AbortSignal,
): Promise<CpoeHandoverDoctor[]> => {
  const response = await axios.get<{success: boolean; data: CpoeHandoverDoctor[]}>(
    `${BASE_URL}/api/v1/ipd-cpoe/doctor-handover/doctors`,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}/doctor-handover`,
        page_name: 'doctor-handover',
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
      signal,
    },
  );

  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error('Invalid handover doctor list response');
  }
  return response.data.data;
};

// CPOE Porter Interface
export interface CpoePorter {
  employee_id: number;
  employee_code: string;
  title: string | null;
  full_name: string;
  first_name: string;
  middle_name: string | null;
  last_name: string | null;
  status: string;
}

// Get CPOE Porter List API
export const getCpoePorters = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  signal?: AbortSignal,
): Promise<CpoePorter[]> => {
  const response = await axios.get<{
    code: number;
    data: CpoePorter[];
  }>(
    `${BASE_URL}/api/auth/registrationall`,
    {
      params: {
        entity_id: entityId,
        role_master_name: 71,
        page_url:
          `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
      signal,
    },
  );

  if (
    response.data.code !== 200 ||
    !Array.isArray(response.data.data)
  ) {
    throw new Error('Invalid porter list response');
  }

  return response.data.data;
};

// Create CPOE Investigation Payload Interface
export interface CreateCpoeInvestigationPayload {
  patient_id: number;
  ipd_admission_id: number;
  dr_id: number;

  priority: string;
  order: string;
  order_details: string;

  clinical_notes: string;
  clinical_indication: string;

  porter_employee_id: number | null;
  porter_name: string | null;

  verbal_order: boolean;
}

export interface CreateCpoeLaboratoryOrderPayload extends CreateCpoeInvestigationPayload {
  order_type: 'LAB';
  laboratory_id: number;
  laboratory_ids: number[];
  radiology_id: null;
  specimen: string;
  collection_time: string;
  fasting_required: boolean;
}

export interface CreateCpoeRadiologyOrderPayload extends CreateCpoeInvestigationPayload {
  order_type: 'RADIOLOGY';
  radiology_id: number;
}

// Create CPOE Investigation Order API
export const createCpoeInvestigationOrder = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  payload: CreateCpoeRadiologyOrderPayload | CreateCpoeLaboratoryOrderPayload,
) => {
  const response = await axios.post<{
    success: boolean;
    message?: string;
  }>(
    `${BASE_URL}/api/v1/create_ipd_investigation_order`,
    payload,
    {
      params: {
        page_url:
          `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  if (response.data?.success !== true) {
    throw new Error(
      response.data?.message ||
        'Unable to create investigation order.',
    );
  }

  return response.data;
};

export interface CreateCpoeDietOrderPayload {
  patient_id: number;
  ipd_admission_id: number;
  dr_id: number;
  diet_type: string;
  energy_kcal: number | null;
  protein_g: number | null;
  fluid_allowance: string | null;
  consistency_texture: string | null;
  priority: string;
  verbal_order: boolean;
  refer_dietitian: boolean;
  restrictions_instructions: string | null;
}

// Create CPOE Diet and Nutrition Order API
export const createCpoeDietOrder = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  payload: CreateCpoeDietOrderPayload,
) => {
  const response = await axios.post<{success: boolean; message?: string}>(
    `${BASE_URL}/api/v1/ipd/diet-nutrition`,
    payload,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  if (response.data?.success !== true) {
    throw new Error(response.data?.message || 'Unable to create diet order.');
  }
  return response.data;
};

export interface CpoeInitiatedDischarge {
  patient_id: number;
  ipd_admission_id: number;
  discharge_type: string;
  status: string;
  initiated_by_name: string | null;
  initiated_at: string | null;
  admitted_on?: string | null;
  clinical_remarks?: string | null;
}

// Get CPOE discharge details
export const getCpoeDischarge = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  signal?: AbortSignal,
): Promise<CpoeInitiatedDischarge | null> => {
  const response = await axios.get<{success: boolean; data: CpoeInitiatedDischarge | null}>(
    `${BASE_URL}/api/v1/ipd-cpoe/ipd/discharge/${encodeURIComponent(patientUid)}`,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
      },
      signal,
    },
  );
  if (response.data?.success !== true || response.data.data === undefined) {
    throw new Error('Invalid discharge response');
  }
  return response.data.data;
};

// Initiate CPOE discharge
export const initiateCpoeDischarge = async (
  accessToken: string,
  entityId: number,
  patientUid: string,
  payload: {discharge_type: string},
) => {
  const response = await axios.post<{
    success: boolean;
    message?: string;
    data: CpoeInitiatedDischarge;
  }>(
    `${BASE_URL}/api/v1/ipd-cpoe/ipd/discharge/${encodeURIComponent(patientUid)}/initiate`,
    payload,
    {
      params: {
        page_url: `/master/ipd-management/ipd-cpoe/${patientUid}`,
        page_name: patientUid,
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': String(entityId),
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );
  if (response.data?.success !== true || !response.data.data) {
    throw new Error(response.data?.message || 'Unable to initiate discharge.');
  }
  return response.data;
};

