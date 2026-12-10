
import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  useNavigation,
  useRoute,
  RouteProp,
} from '@react-navigation/native';

import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {
  ArrowLeft,
  UserRound,
  Pill,
  ClipboardList,
  ChevronDown,
  CalendarClock,
} from 'lucide-react-native';

import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';

import {useSelector} from 'react-redux';

import type {RootStackParamList} from '../../../../navigator/StackNavigator';
import type {RootState} from '../../../../store/store';

import {
  createCpoeMedicationOrder,
  getCpoeMedicationMasters,
} from '../../../../network/api';

import type {CpoeMedicationMasters} from '../../../../network/api';

import DiagnosticsTab from './DiagnosticsTab';
import LabRequisitionTab from './LabRequisitionTab';
import DietNutritionTab from './DietNutritionTab';
import DocHandoverTab from './DocHandoverTab';
import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';

const tabs = [
  'Doctor',
  // 'Nursing',
  'Diagnostics',
  'Lab Requisition',
  'Diet & Nutrition',
  'Doc Handover',
  // 'In-House Transfer',
  // 'OT',
];

const PRIORITIES = [
  {value: 'ROUTINE', label: 'Routine'},
  {value: 'URGENT', label: 'Urgent'},
  {value: 'STAT', label: 'STAT'},
] as const;

const FOOD_RELATIONS = [
  {value: 'ANY_TIME', label: 'Any Time'},
  {value: 'BEFORE_FOOD', label: 'Before Food'},
  {value: 'AFTER_FOOD', label: 'After Food'},
  {value: 'WITH_FOOD', label: 'With Food'},
  {value: 'EMPTY_STOMACH', label: 'Empty Stomach'},
];

type Draft = {
  drugId: number | null;
  routeId: number | null;
  frequencyId: number | null;
  drug: string;
  dose: string;
  route: string;
  frequency: string;
  duration: string;
  quantity: string;
  priority: 'ROUTINE' | 'URGENT' | 'STAT';
  food: string;
  notes: string;
};

const emptyDraft: Draft = {
  drugId: null,
  routeId: null,
  frequencyId: null,
  drug: '',
  dose: '',
  route: '',
  frequency: '',
  duration: '',
  quantity: '',
  priority: 'ROUTINE',
  food: 'ANY_TIME',
  notes: '',
};

// Date formatting functions
const pad = (value: number) => {
  return String(value).padStart(2, '0');
};

const formatDisplayDateTime = (date: Date) => {
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

const toApiDateTime = (date: Date) => {
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}:00`;
};

const Cpoe = () => {
  const navigation = useNavigation();

  const route =
    useRoute<RouteProp<RootStackParamList, 'Cpoe'>>();

  const {patient} = route.params;

  const insets = useSafeAreaInsets();

  // Redux authentication
  const accessToken = useSelector(
    (state: RootState) => state.auth.accessToken,
  );

  const user = useSelector(
    (state: RootState) => state.auth.user,
  );

  // Tab states
  const [tab, setTab] = useState('Doctor');

  const [diagnosticsVisited, setDiagnosticsVisited] =
    useState(false);
  const [labRequisitionVisited, setLabRequisitionVisited] =
    useState(false);
  const [dietNutritionVisited, setDietNutritionVisited] = useState(false);
  const [docHandoverVisited, setDocHandoverVisited] = useState(false);

  // Medication master states
  const [masters, setMasters] =
    useState<CpoeMedicationMasters | null>(null);

  const [loadingMasters, setLoadingMasters] =
    useState(false);

  const [mastersError, setMastersError] = useState('');

  // Medication form states
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const [orders, setOrders] = useState<Draft[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const [dictation, setDictation] = useState('');

  const [verbal, setVerbal] = useState(false);

  const [highAlert, setHighAlert] = useState(false);

  // Dropdown state
  const [picker, setPicker] = useState<
    'drug' | 'route' | 'frequency' | null
  >(null);

  // Date and time states
  const [startDate, setStartDate] =
    useState<Date | null>(null);

  const [iosPickerDate, setIosPickerDate] =
    useState<Date | null>(null);

  // Keep DiagnosticsTab mounted after first opening
  useEffect(() => {
    if (tab === 'Lab Requisition') {
      setLabRequisitionVisited(true);
    }
    if (tab === 'Diet & Nutrition') {
      setDietNutritionVisited(true);
    }
  }, [tab]);

  useEffect(() => {
    if (tab === 'Diagnostics') {
      setDiagnosticsVisited(true);
    }
  }, [tab]);

  // Fetch medication masters API
  const fetchMedicationMasters = useCallback(async () => {
    if (!accessToken) {
      setMastersError(
        'Please sign in again to load medication options.',
      );
      return;
    }

    setLoadingMasters(true);
    setMastersError('');

    try {
      const response =
        await getCpoeMedicationMasters(accessToken);

      setMasters(response);
    } catch (error) {
      setMastersError(
        'Unable to load medication options. Please try again.',
      );
    } finally {
      setLoadingMasters(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchMedicationMasters();
  }, [fetchMedicationMasters]);

  // Medicine dropdown options
  const medicineOptions = (masters?.medicines || []).map(
    item => ({
      id: String(item.id),
      label: [
        item.generic_name,
        item.brand_name,
        item.strength,
      ]
        .filter(Boolean)
        .join(' · '),
    }),
  );

  // Route dropdown options
  const routeOptions = (masters?.routes || []).map(
    item => ({
      id: String(item.route_id),
      label: item.route_name,
    }),
  );

  // Frequency dropdown options
  const frequencyOptions = (
    masters?.frequencies || []
  ).map(item => ({
    id: String(item.frequency_id),
    label: `${item.frequency_name} [${item.frequency_code}]`,
  }));

  // Handle medicine, route and frequency selection
  const handleSelectMedicationOption = (
    id: number,
    label: string,
  ) => {
    if (!picker) {
      return;
    }

    if (picker === 'drug') {
      const medicine = masters?.medicines.find(
        item => item.id === id,
      );

      setDraft(current => ({
        ...current,
        drugId: id,
        drug: label,
      }));

      // LASA medication warning
      if (
        medicine?.lasa_warning ||
        medicine?.lasa_confused_with
      ) {
        const warning = [
          medicine.lasa_warning,
          medicine.lasa_confused_with
            ? 'May be confused with: ' +
              medicine.lasa_confused_with
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        Alert.alert(
          'Medication safety information',
          warning,
        );
      }
    } else if (picker === 'route') {
      setDraft(current => ({
        ...current,
        routeId: id,
        route: label,
      }));
    } else if (picker === 'frequency') {
      setDraft(current => ({
        ...current,
        frequencyId: id,
        frequency: label,
      }));
    }

    setPicker(null);
  };

  // Open date and time picker
  const handleOpenStartPicker = () => {
    const initialDate = startDate ?? new Date();

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode: 'date',

        onValueChange: (_, pickedDate) => {
          DateTimePickerAndroid.open({
            value: pickedDate,
            mode: 'time',
            is24Hour: true,

            onValueChange: (__, pickedTime) => {
              const selectedDate = new Date(pickedDate);

              selectedDate.setHours(
                pickedTime.getHours(),
                pickedTime.getMinutes(),
                0,
                0,
              );

              setStartDate(selectedDate);
            },
          });
        },
      });
    } else {
      setIosPickerDate(
        iosPickerDate ? null : initialDate,
      );
    }
  };

  // Create medication order API
  const handleSaveMedicationOrder = async () => {
    if (submitting) {
      return;
    }

    // Required field validation
    if (
      !draft.drugId ||
      !draft.routeId ||
      !draft.frequencyId ||
      !draft.dose.trim() ||
      !draft.duration.trim()
    ) {
      Alert.alert(
        'Required fields',
        'Enter the medicine, dose, route, frequency and duration.',
      );

      return;
    }

    // Quantity validation
    const quantityText = draft.quantity.trim();

    const quantity = quantityText
      ? Number(quantityText)
      : null;

    if (
      quantity !== null &&
      (!Number.isInteger(quantity) || quantity <= 0)
    ) {
      Alert.alert(
        'Invalid quantity',
        'Quantity must be a whole number greater than 0.',
      );

      return;
    }

    // Authentication validation
    if (
      !accessToken ||
      !user ||
      !user.primary_entity_id ||
      !user.employee_id
    ) {
      Alert.alert(
        'Session expired',
        'Please sign in again to place orders.',
      );

      return;
    }

    // Patient validation
    if (
      !patient.patient_id ||
      !patient.ipd_admission_id
    ) {
      Alert.alert(
        'Missing patient information',
        'A valid patient and IPD admission are required.',
      );

      return;
    }

    const medicine = masters?.medicines.find(
      item => item.id === draft.drugId,
    );

    const selectedRoute = masters?.routes.find(
      item => item.route_id === draft.routeId,
    );

    const frequency = masters?.frequencies.find(
      item => item.frequency_id === draft.frequencyId,
    );

    if (!medicine || !selectedRoute || !frequency) {
      Alert.alert(
        'Invalid medication details',
        'Please select a valid medicine, route and frequency.',
      );

      return;
    }

    const startDateTime = toApiDateTime(
      startDate ?? new Date(),
    );

    const payload = {
      ipd_admission_id: patient.ipd_admission_id,
      patient_id: patient.patient_id,
      entity_id: user.primary_entity_id,

      medicine_id: draft.drugId,
      medicine_name: medicine.generic_name || draft.drug,

      dose: draft.dose.trim(),
      strength: medicine.strength ?? null,
      dosage_form_id: medicine.dosage_form_id ?? null,

      frequency_id: draft.frequencyId,
      route_id: draft.routeId,

      frequency:
        frequency.frequency_name || draft.frequency,

      route:
        selectedRoute.route_name || draft.route,

      duration: draft.duration.trim(),
      quantity: quantity,

      priority: draft.priority,
      is_stat: draft.priority === 'STAT',
      is_verbal: verbal,

      food_relation: draft.food,
      start_date_time: startDateTime,

      administration_notes: draft.notes.trim() || null,

      diagnostic_test: null,
      dietary_note: null,

      is_high_alert: highAlert,
      instructions: '',

      created_by: user.employee_id,
    };

    setSubmitting(true);

    try {
      await createCpoeMedicationOrder(
        accessToken,
        payload,
      );

      // Add successfully submitted order to session list
      setOrders(current => [
        ...current,
        {
          ...draft,
          notes: [
            draft.notes.trim(),
            draft.priority !== 'ROUTINE'
              ? draft.priority
              : '',
            verbal ? 'Verbal order' : '',
            highAlert ? 'High-alert medication' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        },
      ]);

      // Reset medication form
      setDraft(emptyDraft);
      setVerbal(false);
      setHighAlert(false);
      setPicker(null);
      setStartDate(null);
      setIosPickerDate(null);

      Alert.alert(
        'Order placed',
        'Medication order has been created.',
      );
    } catch (error: any) {
      const message = error?.response?.data?.message;

      Alert.alert(
        'Unable to place order',
        typeof message === 'string' && message
          ? message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Patient admission date
  const admissionDate = patient.admission_date_time
    ? new Date(patient.admission_date_time)
    : null;

  const admission =
    admissionDate &&
    !Number.isNaN(admissionDate.getTime())
      ? admissionDate.toLocaleString()
      : patient.admission_date_time || 'Not available';

  const prescriberName = user
    ? [user.title, user.first_name, user.last_name]
        .filter(Boolean)
        .join(' ')
    : undefined;

  return (
    <View
      style={[
        styles.screen,
        {paddingTop: insets.top},
      ]}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.back}
          accessibilityLabel="Go back">

          <ArrowLeft size={22} color="#173B63" />
        </TouchableOpacity>

        <View style={styles.flex}>
          <Text style={styles.title}>
            Physician's Order Sheet
          </Text>

          <Text style={styles.subtitle}>
            Daily CPOE & Medication Sheet
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {paddingBottom: Math.max(insets.bottom + 16, 36)},
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* Patient Information */}
        <View style={styles.card}>
          <View style={styles.patientTop}>
            <View style={styles.avatar}>
              <UserRound
                size={22}
                color="#1D5D83"
              />
            </View>

            <View style={styles.flex}>
              <Text style={styles.patientName}>
                {patient.patient_name || 'Patient'}
              </Text>

              <Text style={styles.body}>
                {patient.uhid || 'UHID unavailable'}
                {' · '}
                {patient.ipd_no || 'IPD unavailable'}
              </Text>

              <Text style={styles.muted}>
                {[patient.age, patient.gender]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.body}>
            {patient.ward_name || 'Ward unavailable'}

            {patient.bed_number
              ? ` / Bed ${patient.bed_number}`
              : ''}
          </Text>

          <Text style={styles.muted}>
            Admitted {admission}
          </Text>

          <Text style={styles.muted}>
            {patient.doctor_name || 'Doctor unavailable'}

            {patient.department_name
              ? ` · ${patient.department_name}`
              : ''}
          </Text>
        </View>

        {/* Order Summary */}
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>
              ACTIVE ORDERS
            </Text>

            <Text style={styles.statValue}>—</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statLabel}>
              AWAITING NURSE VERIFICATION
            </Text>

            <Text style={styles.statValue}>—</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statLabel}>
              STAT ORDERS
            </Text>

            <Text
              style={[
                styles.statValue,
                {color: '#DE3030'},
              ]}>
              —
            </Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statLabel}>
              VERBAL ORDERS TO COUNTERSIGN
            </Text>

            <Text
              style={[
                styles.statValue,
                {color: '#7649B8'},
              ]}>
              —
            </Text>
          </View>
        </View>

        {/* Ordering Physician and Assigned Nurse */}
        <View style={styles.card}>
          <Text style={styles.muted}>
            Ordering physician
          </Text>

          <Text style={styles.sectionTitle}>
            {patient.doctor_name || 'Not available'}
          </Text>

          <Text
            style={[
              styles.muted,
              styles.topGap,
            ]}>
            Assigned nurse
          </Text>

          <Text style={styles.body}>
            Not available
          </Text>
        </View>

        {/* CPOE Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabBar}
          contentContainerStyle={styles.tabContent}>

          {tabs.map(item => (
            <TouchableOpacity
              key={item}
              onPress={() => {
                if (item === 'Doc Handover') {
                  setDocHandoverVisited(true);
                }
                setTab(item);
              }}
              style={[
                styles.tab,
                tab === item && styles.activeTab,
              ]}>

              <Text
                style={[
                  styles.tabText,
                  tab === item &&
                    styles.activeTabText,
                ]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Doctor Tab */}
        {tab === 'Doctor' && (
          <>
            {/* Dictate Medicines */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Dictate medicines
              </Text>

              <Text style={styles.helper}>
                Type or paste the round conversation here.
              </Text>

              <TextInput
                value={dictation}
                onChangeText={setDictation}
                multiline
                placeholder="Enter round notes..."
                placeholderTextColor="#94A3B8"
                style={[
                  styles.input,
                  styles.textarea,
                  styles.topGap,
                ]}
              />

              <View style={styles.row}>
                <Text
                  style={[
                    styles.helper,
                    styles.flex,
                  ]}>
                  Text processing is not available yet.
                </Text>

                <TouchableOpacity
                  onPress={() => setDictation('')}>

                  <Text style={styles.link}>
                    Clear
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* New Medication Order */}
            <View style={styles.card}>
              <View style={styles.headingRow}>
                <Pill size={19} color="#126797" />

                <Text style={styles.sectionTitle}>
                  New medication order
                </Text>
              </View>

              {/* Loading Medication Masters */}
              {loadingMasters && (
                <View style={styles.loadRow}>
                  <ActivityIndicator
                    size="small"
                    color="#126797"
                  />

                  <Text style={styles.helper}>
                    {' '}Loading medication options...
                  </Text>
                </View>
              )}

              {/* Medication Masters Error */}
              {!!mastersError && (
                <View>
                  <Text style={styles.error}>
                    {mastersError}
                  </Text>

                  <TouchableOpacity
                    onPress={fetchMedicationMasters}>

                    <Text style={styles.link}>
                      Retry
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Medicine Dropdown */}
              <CpoeDropdown
                label="Drug (generic name)"
                placeholder="Select medicine"
                options={medicineOptions}
                value={String(draft.drugId ?? '')}
                required={true}
                searchable={true}
                disabled={!masters}
                open={picker === 'drug'}
                onToggle={() =>
                  setPicker(
                    picker === 'drug'
                      ? null
                      : 'drug',
                  )
                }
                onSelect={id => {
                  const option = medicineOptions.find(
                    item => item.id === id,
                  );

                  if (option) {
                    handleSelectMedicationOption(
                      Number(id),
                      option.label,
                    );
                  }
                }}
              />

              {/* Dose and Strength */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Dose & strength
                  <Text style={styles.required}>
                    {' *'}
                  </Text>
                </Text>

                <TextInput
                  value={draft.dose}
                  onChangeText={value =>
                    setDraft(current => ({
                      ...current,
                      dose: value,
                    }))
                  }
                  placeholder="e.g. 500 mg / 1 tablet"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              {/* Route Dropdown */}
              <CpoeDropdown
                label="Route"
                placeholder="Select route"
                options={routeOptions}
                value={String(draft.routeId ?? '')}
                required={true}
                searchable={true}
                disabled={!masters}
                open={picker === 'route'}
                onToggle={() =>
                  setPicker(
                    picker === 'route'
                      ? null
                      : 'route',
                  )
                }
                onSelect={id => {
                  const option = routeOptions.find(
                    item => item.id === id,
                  );

                  if (option) {
                    handleSelectMedicationOption(
                      Number(id),
                      option.label,
                    );
                  }
                }}
              />

              {/* Frequency Dropdown */}
              <CpoeDropdown
                label="Frequency"
                placeholder="Select frequency"
                options={frequencyOptions}
                value={String(draft.frequencyId ?? '')}
                required={true}
                searchable={true}
                disabled={!masters}
                open={picker === 'frequency'}
                onToggle={() =>
                  setPicker(
                    picker === 'frequency'
                      ? null
                      : 'frequency',
                  )
                }
                onSelect={id => {
                  const option = frequencyOptions.find(
                    item => item.id === id,
                  );

                  if (option) {
                    handleSelectMedicationOption(
                      Number(id),
                      option.label,
                    );
                  }
                }}
              />

              {/* Duration */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Duration
                  <Text style={styles.required}>
                    {' *'}
                  </Text>
                </Text>

                <TextInput
                  value={draft.duration}
                  onChangeText={value =>
                    setDraft(current => ({
                      ...current,
                      duration: value,
                    }))
                  }
                  placeholder="e.g. 5 days"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              {/* Quantity */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Quantity
                </Text>

                <TextInput
                  value={draft.quantity}
                  onChangeText={value =>
                    setDraft(current => ({
                      ...current,
                      quantity: value,
                    }))
                  }
                  placeholder="e.g. 10"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>

              {/* Priority */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Priority
                </Text>

                <View style={styles.chipRow}>
                  {PRIORITIES.map(item => (
                    <TouchableOpacity
                      key={item.value}
                      onPress={() =>
                        setDraft(current => ({
                          ...current,
                          priority: item.value,
                        }))
                      }
                      accessibilityRole="button"
                      accessibilityState={{
                        selected:
                          draft.priority === item.value,
                      }}
                      style={[
                        styles.chip,
                        draft.priority === item.value &&
                          styles.chipActive,
                      ]}>

                      <Text
                        style={[
                          styles.chipText,
                          draft.priority === item.value &&
                            styles.chipTextActive,
                        ]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Food Relation */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Food relation
                </Text>

                <View style={styles.chipRow}>
                  {FOOD_RELATIONS.map(item => (
                    <TouchableOpacity
                      key={item.value}
                      onPress={() =>
                        setDraft(current => ({
                          ...current,
                          food: item.value,
                        }))
                      }
                      accessibilityRole="button"
                      accessibilityState={{
                        selected:
                          draft.food === item.value,
                      }}
                      style={[
                        styles.chip,
                        draft.food === item.value &&
                          styles.chipActive,
                      ]}>

                      <Text
                        style={[
                          styles.chipText,
                          draft.food === item.value &&
                            styles.chipTextActive,
                        ]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Start Date and Time */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Start date & time
                </Text>

                <TouchableOpacity
                  style={styles.select}
                  onPress={handleOpenStartPicker}
                  accessibilityRole="button"
                  accessibilityLabel="Start date and time"
                  accessibilityHint="Opens the date and time picker">

                  <Text
                    style={[
                      styles.selectText,
                      !startDate && styles.placeholder,
                    ]}>
                    {startDate
                      ? formatDisplayDateTime(startDate)
                      : 'dd-mm-yyyy hh:mm (defaults to now)'}
                  </Text>

                  <CalendarClock
                    size={18}
                    color="#71849A"
                  />
                </TouchableOpacity>

                {!!startDate && (
                  <TouchableOpacity
                    onPress={() => setStartDate(null)}
                    style={styles.alignStart}>

                    <Text style={styles.link}>
                      Clear
                    </Text>
                  </TouchableOpacity>
                )}

                {/* iOS Date and Time Picker */}
                {Platform.OS === 'ios' &&
                  iosPickerDate && (
                    <View style={styles.dropdownList}>
                      <DateTimePicker
                        value={iosPickerDate}
                        mode="datetime"
                        display="spinner"
                        onValueChange={(_, value) => {
                          setIosPickerDate(value);
                        }}
                      />

                      <TouchableOpacity
                        style={styles.doneButton}
                        onPress={() => {
                          setStartDate(iosPickerDate);
                          setIosPickerDate(null);
                        }}>

                        <Text style={styles.primaryText}>
                          Done
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
              </View>

              {/* Verbal Order Checkbox */}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setVerbal(!verbal)}
                accessibilityRole="checkbox"
                accessibilityState={{checked: verbal}}>

                <View
                  style={[
                    styles.checkbox,
                    verbal && styles.checked,
                  ]}>
                  {verbal && (
                    <Text style={styles.checkMark}>
                      ✓
                    </Text>
                  )}
                </View>

                <Text style={styles.body}>
                  Verbal / telephonic order
                </Text>
              </TouchableOpacity>

              {/* High Alert Medication Checkbox */}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setHighAlert(!highAlert)}
                accessibilityRole="checkbox"
                accessibilityState={{checked: highAlert}}>

                <View
                  style={[
                    styles.checkbox,
                    highAlert && styles.checked,
                  ]}>
                  {highAlert && (
                    <Text style={styles.checkMark}>
                      ✓
                    </Text>
                  )}
                </View>

                <Text style={styles.body}>
                  High-alert / LASA medication
                </Text>
              </TouchableOpacity>

              {/* Diagnostics Button */}
              <TouchableOpacity
                style={styles.shortcut}
                onPress={() => setTab('Diagnostics')}>

                <Text style={styles.shortcutText}>
                  Open Diagnostics
                </Text>

                <ChevronDown
                  size={16}
                  color="#126797"
                />
              </TouchableOpacity>

              {/* Lab Requisition Button */}
              <TouchableOpacity
                style={styles.shortcut}
                onPress={() => setTab('Lab Requisition')}>

                <Text style={styles.shortcutText}>
                  Open Lab Requisition
                </Text>

                <ChevronDown
                  size={16}
                  color="#126797"
                />
              </TouchableOpacity>

              {/* Diet and Nutrition Button */}
              <TouchableOpacity
                style={styles.shortcut}
                onPress={() => setTab('Diet & Nutrition')}>

                <Text style={styles.shortcutText}>
                  Open Diet & Nutrition
                </Text>

                <ChevronDown
                  size={16}
                  color="#126797"
                />
              </TouchableOpacity>

              {/* Administration Notes */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Administration notes
                </Text>

                <TextInput
                  value={draft.notes}
                  onChangeText={value =>
                    setDraft(current => ({
                      ...current,
                      notes: value,
                    }))
                  }
                  placeholder="Diluent, infusion rate, monitoring, hold parameters..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  style={[
                    styles.input,
                    styles.textarea,
                  ]}
                />
              </View>

              {/* Add Medication Order Button */}
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  submitting && styles.disabled,
                ]}
                onPress={handleSaveMedicationOrder}
                disabled={submitting}
                accessibilityState={{
                  disabled: submitting,
                  busy: submitting,
                }}>

                {submitting ? (
                  <ActivityIndicator
                    size="small"
                    color="#fff"
                  />
                ) : (
                  <Text style={styles.primaryText}>
                    Add medication order
                  </Text>
                )}
              </TouchableOpacity>

              {/* Document Actions */}
              <View style={styles.documentActions}>
                <TouchableOpacity
                  style={[styles.documentButton, styles.disabled]}
                  disabled
                  accessibilityRole="button"
                  accessibilityState={{disabled: true}}>
                  <Text style={styles.primaryText}>E-Sign</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={() => {
                    setDocHandoverVisited(true);
                    setTab('Doc Handover');
                  }}
                  accessibilityRole="button"
                  >
                  <Text style={styles.primaryText}>Doc Handover</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Medication Orders List */}
            <View style={styles.card}>
              <View style={styles.headingRow}>
                <ClipboardList
                  size={19}
                  color="#126797"
                />

                <Text style={styles.sectionTitle}>
                  Orders placed this session ({orders.length})
                </Text>
              </View>

              {orders.length === 0 ? (
                <Text style={styles.empty}>
                  No medication orders placed yet.
                </Text>
              ) : (
                orders.map((order, index) => (
                  <View
                    key={`${index}-${order.drug}`}
                    style={styles.order}>

                    <View style={styles.flex}>
                      <Text style={styles.sectionTitle}>
                        {order.drug}
                      </Text>

                      <Text style={styles.body}>
                        {order.dose}
                        {' · '}
                        {order.route}
                        {' · '}
                        {order.frequency}
                      </Text>

                      <Text style={styles.muted}>
                        {order.duration}

                        {order.notes
                          ? ` · ${order.notes}`
                          : ''}
                      </Text>

                      <Text style={styles.draftBadge}>
                        ORDERED
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}

        {/* Diagnostics Tab */}
        {diagnosticsVisited && (
          <View
            style={
              tab === 'Diagnostics'
                ? styles.diagnosticsVisible
                : styles.diagnosticsHidden
            }>

            <DiagnosticsTab
              patient={patient}
              prescriberName={prescriberName}
            />
          </View>
        )}

        {/* Other CPOE Tabs */}
        {labRequisitionVisited && (
          <View
            style={
              tab === 'Lab Requisition'
                ? styles.diagnosticsVisible
                : styles.diagnosticsHidden
            }>
            <LabRequisitionTab patient={patient} />
          </View>
        )}

        {dietNutritionVisited && (
          <View style={tab === 'Diet & Nutrition' ? styles.diagnosticsVisible : styles.diagnosticsHidden}>
            <DietNutritionTab patient={patient} />
          </View>
        )}

        {docHandoverVisited && (
          <View style={tab === 'Doc Handover' ? styles.diagnosticsVisible : styles.diagnosticsHidden}>
            <DocHandoverTab patient={patient} />
          </View>
        )}

        {tab !== 'Doctor' &&
          tab !== 'Diagnostics' &&
          tab !== 'Lab Requisition' &&
          tab !== 'Doc Handover' &&
          tab !== 'Diet & Nutrition' && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {tab}
              </Text>

              <Text style={styles.empty}>
                This section is not available yet.
              </Text>
            </View>
          )}
      </ScrollView>
    </View>
  );
};

export default Cpoe;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F2F6FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
  },
  back: {
    marginRight: 12,
    padding: 4,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    color: '#173B63',
  },
  subtitle: {
    fontSize: 12,
    color: '#71849A',
    marginTop: 2,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 10,
    padding: 16,
  },
  patientTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EAF3F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  patientName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#173B63',
  },
  body: {
    fontSize: 13,
    color: '#334E68',
    lineHeight: 20,
  },
  muted: {
    fontSize: 12,
    color: '#71849A',
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#E7EEF4',
    marginVertical: 12,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  stat: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#fff',
    borderColor: '#DCE6EF',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    minHeight: 80,
  },
  statLabel: {
    fontSize: 10,
    color: '#71849A',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 20,
    color: '#174E78',
    fontWeight: '700',
    marginTop: 8,
  },
  topGap: {
    marginTop: 10,
  },
  tabBar: {
    backgroundColor: '#DDEEEF',
    borderRadius: 10,
    flexGrow: 0,
  },
  tabContent: {
    padding: 8,
    gap: 4,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: '#126797',
  },
  tabText: {
    fontSize: 13,
    color: '#31516D',
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#173B63',
  },
  helper: {
    fontSize: 12,
    color: '#71849A',
    lineHeight: 18,
    marginTop: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  link: {
    color: '#126797',
    fontSize: 13,
    padding: 8,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  field: {
    marginTop: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173B63',
    marginBottom: 6,
  },
  required: {
    color: '#DE3030',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#173B63',
    fontSize: 13,
    backgroundColor: '#fff',
  },
  textarea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  select: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectText: {
    fontSize: 13,
    color: '#173B63',
    flex: 1,
  },
  placeholder: {
    color: '#94A3B8',
  },
  loadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  error: {
    color: '#C53232',
    fontSize: 12,
    marginTop: 8,
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    marginTop: 4,
    padding: 8,
    backgroundColor: '#fff',
  },
  optionsList: {
    maxHeight: 200,
  },
  option: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDF3',
  },
  diagnosticsVisible: {
    gap: 12,
  },
  diagnosticsHidden: {
    display: 'none',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 14,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderWidth: 1,
    borderColor: '#9AAFC0',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: {
    backgroundColor: '#126797',
    borderColor: '#126797',
  },
  checkMark: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  shortcut: {
    marginTop: 12,
    backgroundColor: '#F1F7FB',
    borderWidth: 1,
    borderColor: '#C8DEED',
    borderRadius: 6,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  shortcutText: {
    color: '#126797',
    fontWeight: '700',
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: '#E52C2C',
    borderRadius: 6,
    padding: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  documentActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  documentButton: {
    flex: 1,
    backgroundColor: '#126797',
    borderRadius: 6,
    padding: 13,
    alignItems: 'center',
  },
  empty: {
    color: '#71849A',
    fontSize: 13,
    marginTop: 14,
  },
  order: {
    borderTopWidth: 1,
    borderTopColor: '#E5EDF3',
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 10,
  },
  draftBadge: {
    color: '#1E7B4F',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5,
  },
  remove: {
    color: '#C53232',
    fontSize: 12,
  },
  disabled: {
    opacity: 0.6,
  },
  alignStart: {
    alignSelf: 'flex-start',
  },
  doneButton: {
    backgroundColor: '#126797',
    borderRadius: 6,
    padding: 11,
    alignItems: 'center',
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#C8DEED',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  chipActive: {
    backgroundColor: '#126797',
    borderColor: '#126797',
  },
  chipText: {
    fontSize: 13,
    color: '#31516D',
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
});


