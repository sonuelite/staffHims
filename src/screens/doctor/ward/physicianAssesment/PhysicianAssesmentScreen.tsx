import React, { useState } from 'react';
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
} from 'lucide-react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import type {RouteProp} from '@react-navigation/native';
import { RootStackParamList } from '../../../../navigator/StackNavigator';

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

const DIAGNOSTICS = [
  {
    id: 1,
    name: 'Laboratory Test (ID: 14)',
    type: 'Laboratory',
    date: '24 Nov 2026',
    status: 'COMPLETED',
  },
  {
    id: 2,
    name: 'Laboratory Test (ID: 13)',
    type: 'Laboratory',
    date: '24 Nov 2026',
    status: 'PENDING',
  },
  {
    id: 3,
    name: 'Radiology Test (ID: 11)',
    type: 'Radiology',
    date: '23 Nov 2026',
    status: 'COMPLETED',
  },
];

type AssessmentTab =
  | 'Assessment'
  | 'Vitals'
  | 'Clinical Notes'
  | 'Prescription'
  | 'Orders';

const TABS: AssessmentTab[] = [
  'Assessment',
  'Vitals',
  'Clinical Notes',
  'Prescription',
  'Orders',
];

const PhysicianAssessmentScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route =
  useRoute<RouteProp<RootStackParamList, 'PhysicianAssessment'>>();

const {patient} = route.params;

  const [expandedSections, setExpandedSections] = useState<number[]>([0]);

  const [fields, setFields] = useState<Record<string, string>>({});

  const [checkboxes, setCheckboxes] = useState<Record<string, boolean>>({});

  const [medications, setMedications] = useState<string[]>([]);
  const [medicineName, setMedicineName] = useState('');
  const [medicineModal, setMedicineModal] = useState(false);

  const [showFrequency, setShowFrequency] = useState(false);
  const [activeTab, setActiveTab] = useState<AssessmentTab>('Assessment');


  const updateField = (key: string, value: string) => {
    setFields(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggleSection = (index: number) => {
    setExpandedSections(prev =>
      prev.includes(index)
        ? prev.filter(item => item !== index)
        : [...prev, index],
    );
  };

  const toggleCheckbox = (key: string) => {
    setCheckboxes(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddMedication = () => {
    if (!medicineName.trim()) {
      Alert.alert('Required', 'Please enter medicine name.');
      return;
    }

    setMedications(prev => [...prev, medicineName.trim()]);
    setMedicineName('');
    setMedicineModal(false);
  };

  const handleRemoveMedication = (index: number) => {
    setMedications(prev => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSaveProgress = () => {
    const payload = {
      ...fields,
      examination: checkboxes,
      medications,
    };

    console.log('Assessment Payload:', JSON.stringify(payload, null, 2));

    Alert.alert(
      'Save Progress',
      'Assessment data is ready. Save API integration is pending.',
    );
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

    Alert.alert(
      'E-Sign & Submit',
      'Are you sure you want to submit this assessment?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Submit',
          onPress: () => {
            const payload = {
              ...fields,
              examination: checkboxes,
              medications,
            };

            console.log('Submit Assessment:', JSON.stringify(payload, null, 2));

            Alert.alert(
              'Assessment',
              'E-Sign and submission API integration is pending.',
            );
          },
        },
      ],
    );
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
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: selected }}
            onPress={() =>
              multiple ? toggleCheckbox(checkboxKey) : updateField(key, option)
            }
          >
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

      <Text style={styles.editableText}>Assessment is currently editable.</Text>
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
      value: patient.physician_final ? 'Completed' : 'Pending',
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
      value: `${patient.ward_name || '—'} / Bed ${
        patient.bed_number || '—'
      }`,
    },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.patientTop}>
        <View style={styles.avatar}>
          <UserRound size={23} color="#2563EB" />
        </View>

        <View style={styles.flex}>
          <Text style={styles.name}>
            {patient.patient_name}
          </Text>

          <Text style={styles.muted}>
            {patient.uhid}
          </Text>

          <Text style={styles.muted}>
            {patient.ipd_no}
          </Text>
        </View>

        <Text style={styles.admitted}>
          {patient.admission_status}
        </Text>
      </View>

      <View style={styles.details}>
        {details.map(item => (
          <View key={item.label} style={styles.detail}>
            <Text style={styles.muted}>
              {item.label}
            </Text>

            <Text style={styles.detailValue}>
              {item.value}
            </Text>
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

        <TouchableOpacity
          style={styles.outline}
          onPress={() => setMedicineModal(true)}
        >
          <Plus size={15} color="#2563EB" />

          <Text style={styles.blueText}>Add Medication</Text>
        </TouchableOpacity>
      </View>

      {medications.length === 0 ? (
        <Text style={styles.empty}>No home medications added.</Text>
      ) : (
        medications.map((medicine, index) => (
          <View key={index} style={styles.record}>
            <Text style={[styles.label, styles.flex]}>{medicine}</Text>

            <TouchableOpacity onPress={() => handleRemoveMedication(index)}>
              <Trash2 size={18} color="#DC2626" />
            </TouchableOpacity>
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
            'DD-MM-YYYY',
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

  // Section 4: Review of Prior Diagnostics
  const renderDiagnostics = () => (
    <>
      <Text style={styles.muted}>
        Review available laboratory and radiology records
      </Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.outline, styles.flex]}
          onPress={() =>
            Alert.alert('Fetch Diagnostics', 'API integration pending.')
          }
        >
          <RefreshCw size={15} color="#2563EB" />

          <Text style={styles.blueText}>Fetch Diagnostics</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.outline, styles.flex]}
          onPress={() =>
            Alert.alert('Upload PDF', 'PDF picker integration pending.')
          }
        >
          <Upload size={15} color="#2563EB" />

          <Text style={styles.blueText}>Upload PDF</Text>
        </TouchableOpacity>
      </View>

      {DIAGNOSTICS.map(item => (
        <View key={item.id} style={styles.diagnosticCard}>
          <View style={styles.diagnosticIcon}>
            <FileText size={20} color="#2563EB" />
          </View>

          <View style={styles.flex}>
            <Text style={styles.label}>{item.name}</Text>

            <Text style={styles.muted}>{item.type}</Text>

            <Text style={styles.muted}>{item.date}</Text>
          </View>

          <Text
            style={
              item.status === 'COMPLETED' ? styles.admitted : styles.pending
            }
          >
            {item.status}
          </Text>
        </View>
      ))}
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

  // Section 5: Final Diagnosis
  const renderFinalDiagnosis = () => (
    <>
      <Text style={styles.muted}>Physician's final clinical diagnosis</Text>

      {renderInput('finalDiagnosis', 'Final Diagnosis', true)}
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
        onPress={() => setShowFrequency(prev => !prev)}
      >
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

      {showFrequency && (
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
        {renderTabContent()}
      </ScrollView>

      {/* Fixed Bottom Buttons */}
      {activeTab === 'Assessment' && (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <TouchableOpacity
            style={styles.save}
            activeOpacity={0.8}
            onPress={handleSaveProgress}
          >
            <Text style={styles.blueText}>Save Progress</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.submit}
            activeOpacity={0.8}
            onPress={handleSubmit}
          >
            <Check size={17} color="#FFFFFF" />

            <Text style={styles.white}>E-Sign & Submit</Text>
          </TouchableOpacity>
        </View>
      )}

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

            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.save, styles.flex]}
                onPress={() => {
                  setMedicineModal(false);
                  setMedicineName('');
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
});
