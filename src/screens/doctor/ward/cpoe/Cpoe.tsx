import React, { useCallback, useEffect, useState } from 'react';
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
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import DiagnosticsTab from './DiagnosticsTab';
import type { RootStackParamList } from '../../../../navigator/StackNavigator';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store/store';
import {
  createCpoeMedicationOrder,
  getCpoeMedicationMasters,
} from '../../../../network/api';
import type { CpoeMedicationMasters } from '../../../../network/api';

const tabs = [
  'Doctor',
  'Nursing',
  'Diagnostics',
  'Lab Requisition',
  'Diet & Nutrition',
  'In-House Transfer',
  'Discharge',
  'OT',
];
const PRIORITIES = [
  { value: 'ROUTINE', label: 'Routine' },
  { value: 'URGENT', label: 'Urgent' },
  { value: 'STAT', label: 'STAT' },
] as const;
const FOOD_RELATIONS = [
  { value: 'ANY_TIME', label: 'Any Time' },
  { value: 'BEFORE_FOOD', label: 'Before Food' },
  { value: 'AFTER_FOOD', label: 'After Food' },
  { value: 'WITH_FOOD', label: 'With Food' },
  { value: 'EMPTY_STOMACH', label: 'Empty Stomach' },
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
const pad = (n: number) => String(n).padStart(2, '0');
// Display format: "dd-mm-yyyy hh:mm"
const formatDisplayDateTime = (d: Date) =>
  `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
// API format: "YYYY-MM-DDTHH:mm:00" (local time)
const toApiDateTime = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:00`;

const Cpoe = () => {
  const navigation = useNavigation();
  const { patient } = useRoute<RouteProp<RootStackParamList, 'Cpoe'>>().params;
  const insets = useSafeAreaInsets();
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const user = useSelector((state: RootState) => state.auth.user);
  const [submitting, setSubmitting] = useState(false);
  const [masters, setMasters] = useState<CpoeMedicationMasters | null>(null);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [mastersError, setMastersError] = useState('');
  const [picker, setPicker] = useState<'drug' | 'route' | 'frequency' | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('Doctor');
  const [diagnosticsVisited, setDiagnosticsVisited] = useState(false);
  useEffect(() => {
    if (tab === 'Diagnostics') setDiagnosticsVisited(true);
  }, [tab]);
  const [dictation, setDictation] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [orders, setOrders] = useState<Draft[]>([]);
  const [verbal, setVerbal] = useState(false);
  const [highAlert, setHighAlert] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [iosPickerDate, setIosPickerDate] = useState<Date | null>(null);
  // Android: date dialog, then time dialog. iOS: inline datetime spinner with a Done button.
  const openStartPicker = () => {
    const initial = startDate ?? new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initial,
        mode: 'date',
        // onValueChange fires only when the user confirms; cancelling calls onDismiss (no-op here).
        onValueChange: (_, pickedDate) => {
          DateTimePickerAndroid.open({
            value: pickedDate,
            mode: 'time',
            is24Hour: true,
            onValueChange: (__, pickedTime) => {
              const combined = new Date(pickedDate);
              combined.setHours(
                pickedTime.getHours(),
                pickedTime.getMinutes(),
                0,
                0,
              );
              setStartDate(combined);
            },
          });
        },
      });
    } else {
      setIosPickerDate(iosPickerDate ? null : initial);
    }
  };
  const loadMasters = useCallback(async () => {
    if (!accessToken) {
      setMastersError('Please sign in again to load medication options.');
      return;
    }
    setLoadingMasters(true);
    setMastersError('');
    try {
      setMasters(await getCpoeMedicationMasters(accessToken));
    } catch {
      setMastersError('Unable to load medication options. Please try again.');
    } finally {
      setLoadingMasters(false);
    }
  }, [accessToken]);
  useEffect(() => {
    loadMasters();
  }, [loadMasters]);
  const update = (key: keyof Draft, value: string) =>
    setDraft(current => ({ ...current, [key]: value }));
  const field = (
    label: string,
    key: Exclude<keyof Draft, 'drugId' | 'routeId' | 'frequencyId'>,
    placeholder: string,
    required = false,
    multiline = false,
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>
      <TextInput
        value={draft[key]}
        onChangeText={value => update(key, value)}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        multiline={multiline}
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
  );
  const dropdown = (
    label: string,
    type: 'drug' | 'route' | 'frequency',
    placeholder: string,
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        <Text style={styles.required}> *</Text>
      </Text>
      <TouchableOpacity
        style={styles.select}
        onPress={() => {
          setSearch('');
          setPicker(picker === type ? null : type);
        }}
        disabled={!masters}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: picker === type, disabled: !masters }}
      >
        <Text style={[styles.selectText, !draft[type] && styles.placeholder]}>
          {draft[type] || placeholder}
        </Text>
        <ChevronDown size={18} color="#71849A" />
      </TouchableOpacity>
      {picker === type && (
        <View style={styles.dropdownList}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search options"
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
          <ScrollView
            style={styles.optionsList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {options
              .filter(option =>
                option.label
                  .toLowerCase()
                  .includes(search.toLowerCase().trim()),
              )
              .map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.option}
                  onPress={() => selectOption(option.id, option.label)}
                >
                  <Text style={styles.body}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            {options.filter(option =>
              option.label.toLowerCase().includes(search.toLowerCase().trim()),
            ).length === 0 && (
              <Text style={styles.empty}>No options found.</Text>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
  const options =
    !masters || !picker
      ? []
      : picker === 'drug'
      ? masters.medicines.map(item => ({
          id: item.id,
          label: [item.generic_name, item.brand_name, item.strength]
            .filter(Boolean)
            .join(' · '),
        }))
      : picker === 'route'
      ? masters.routes.map(item => ({
          id: item.route_id,
          label: item.route_name,
        }))
      : masters.frequencies.map(item => ({
          id: item.frequency_id,
          label: item.frequency_name + ' [' + item.frequency_code + ']',
        }));
  const selectOption = (id: number, label: string) => {
    if (!picker) return;
    if (picker === 'drug') {
      const medicine = masters?.medicines.find(item => item.id === id);
      setDraft(current => ({ ...current, drugId: id, drug: label }));
      if (medicine?.lasa_warning || medicine?.lasa_confused_with) {
        Alert.alert(
          'Medication safety information',
          [
            medicine.lasa_warning,
            medicine.lasa_confused_with
              ? 'May be confused with: ' + medicine.lasa_confused_with
              : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        );
      }
    } else if (picker === 'route')
      setDraft(current => ({ ...current, routeId: id, route: label }));
    else
      setDraft(current => ({ ...current, frequencyId: id, frequency: label }));
    setPicker(null);
  };
  const submitOrder = async () => {
    if (submitting) return;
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
    const quantityText = draft.quantity.trim();
    const quantity = quantityText ? Number(quantityText) : null;
    if (quantity !== null && (!Number.isInteger(quantity) || quantity <= 0)) {
      Alert.alert(
        'Invalid quantity',
        'Quantity must be a whole number greater than 0.',
      );
      return;
    }
    const startDateTime = toApiDateTime(startDate ?? new Date());
    if (!accessToken || !user || !user.primary_entity_id || !user.employee_id) {
      Alert.alert('Session expired', 'Please sign in again to place orders.');
      return;
    }
    const medicine = masters?.medicines.find(item => item.id === draft.drugId);
    const route = masters?.routes.find(item => item.route_id === draft.routeId);
    const frequency = masters?.frequencies.find(
      item => item.frequency_id === draft.frequencyId,
    );
    setSubmitting(true);
    try {
      await createCpoeMedicationOrder(accessToken, {
        ipd_admission_id: patient.ipd_admission_id,
        patient_id: patient.patient_id,
        entity_id: user.primary_entity_id,
        medicine_id: draft.drugId,
        medicine_name: medicine?.generic_name || draft.drug,
        dose: draft.dose.trim(),
        strength: medicine?.strength ?? null,
        dosage_form_id: medicine?.dosage_form_id ?? null,
        frequency_id: draft.frequencyId,
        route_id: draft.routeId,
        frequency: frequency?.frequency_name || draft.frequency,
        route: route?.route_name || draft.route,
        duration: draft.duration.trim(),
        quantity,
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
      });
      setOrders(current => [
        ...current,
        {
          ...draft,
          notes: [
            draft.notes.trim(),
            draft.priority !== 'ROUTINE' ? draft.priority : '',
            verbal ? 'Verbal order' : '',
            highAlert ? 'High-alert medication' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        },
      ]);
      setDraft(emptyDraft);
      setVerbal(false);
      setHighAlert(false);
      setPicker(null);
      setStartDate(null);
      setIosPickerDate(null);
      Alert.alert('Order placed', 'Medication order has been created.');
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
  const chips = (
    label: string,
    items: readonly { value: string; label: string }[],
    selected: string,
    onSelect: (value: string) => void,
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipRow}>
        {items.map(item => (
          <TouchableOpacity
            key={item.value}
            onPress={() => onSelect(item.value)}
            style={[styles.chip, selected === item.value && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === item.value }}
          >
            <Text
              style={[
                styles.chipText,
                selected === item.value && styles.chipTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
  const date = patient.admission_date_time
    ? new Date(patient.admission_date_time)
    : null;
  const admission =
    date && !Number.isNaN(date.getTime())
      ? date.toLocaleString()
      : patient.admission_date_time || 'Not available';
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.back}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color="#173B63" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Physician's Order Sheet</Text>
          <Text style={styles.subtitle}>Daily CPOE & Medication Sheet</Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.patientTop}>
            <View style={styles.avatar}>
              <UserRound size={22} color="#1D5D83" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.patientName}>
                {patient.patient_name || 'Patient'}
              </Text>
              <Text style={styles.body}>
                {patient.uhid || 'UHID unavailable'} ·{' '}
                {patient.ipd_no || 'IPD unavailable'}
              </Text>
              <Text style={styles.muted}>
                {[patient.age, patient.gender].filter(Boolean).join('  ·  ')}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <Text style={styles.body}>
            {patient.ward_name || 'Ward unavailable'}{' '}
            {patient.bed_number ? ` / Bed ${patient.bed_number}` : ''}
          </Text>
          <Text style={styles.muted}>Admitted {admission}</Text>
          <Text style={styles.muted}>
            {patient.doctor_name || 'Doctor unavailable'}
            {patient.department_name ? `  ·  ${patient.department_name}` : ''}
          </Text>
        </View>
        <View style={styles.stats}>
          {[
            ['ACTIVE ORDERS', '—'],
            ['AWAITING NURSE VERIFICATION', '—'],
            ['STAT ORDERS', '—'],
            ['VERBAL ORDERS TO COUNTERSIGN', '—'],
          ].map(([label, value]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text style={styles.statValue}>{value}</Text>
            </View>
          ))}
        </View>
        <View style={styles.card}>
          <Text style={styles.muted}>Ordering physician</Text>
          <Text style={styles.sectionTitle}>
            {patient.doctor_name || 'Not available'}
          </Text>
          <Text style={[styles.muted, styles.topGap]}>Assigned nurse</Text>
          <Text style={styles.body}>Not available</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabBar}
          contentContainerStyle={styles.tabContent}
        >
          {tabs.map(item => (
            <TouchableOpacity
              key={item}
              onPress={() => setTab(item)}
              style={[styles.tab, tab === item && styles.activeTab]}
            >
              <Text
                style={[styles.tabText, tab === item && styles.activeTabText]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        {tab === 'Doctor' ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Dictate medicines</Text>
              <Text style={styles.helper}>
                Type or paste the round conversation here.
              </Text>
              <TextInput
                value={dictation}
                onChangeText={setDictation}
                multiline
                placeholder="Enter round notes..."
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.textarea, styles.topGap]}
              />
              <View style={styles.row}>
                <Text style={styles.helper}>
                  Text processing is not available yet.
                </Text>
                <TouchableOpacity onPress={() => setDictation('')}>
                  <Text style={styles.link}>Clear</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.card}>
              <View style={styles.headingRow}>
                <Pill size={19} color="#126797" />
                <Text style={styles.sectionTitle}>New medication order</Text>
              </View>
              {loadingMasters && (
                <View style={styles.loadRow}>
                  <ActivityIndicator size="small" color="#126797" />
                  <Text style={styles.helper}>
                    {' '}
                    Loading medication options...
                  </Text>
                </View>
              )}
              {!!mastersError && (
                <View>
                  <Text style={styles.error}>{mastersError}</Text>
                  <TouchableOpacity onPress={loadMasters}>
                    <Text style={styles.link}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}
              {dropdown('Drug (generic name)', 'drug', 'Select medicine')}
              {field('Dose & strength', 'dose', 'e.g. 500 mg / 1 tablet', true)}
              {dropdown('Route', 'route', 'Select route')}
              {dropdown('Frequency', 'frequency', 'Select frequency')}
              {field('Duration', 'duration', 'e.g. 5 days', true)}
              {field('Quantity', 'quantity', 'e.g. 10')}
              {chips('Priority', PRIORITIES, draft.priority, value =>
                setDraft(current => ({
                  ...current,
                  priority: value as Draft['priority'],
                })),
              )}
              {chips('Food relation', FOOD_RELATIONS, draft.food, value =>
                update('food', value),
              )}
              <View style={styles.field}>
                <Text style={styles.label}>Start date & time</Text>
                <TouchableOpacity
                  style={styles.select}
                  onPress={openStartPicker}
                  accessibilityRole="button"
                  accessibilityLabel="Start date and time"
                  accessibilityHint="Opens the date and time picker"
                >
                  <Text
                    style={[
                      styles.selectText,
                      !startDate && styles.placeholder,
                    ]}
                  >
                    {startDate
                      ? formatDisplayDateTime(startDate)
                      : 'dd-mm-yyyy hh:mm (defaults to now)'}
                  </Text>
                  <CalendarClock size={18} color="#71849A" />
                </TouchableOpacity>
                {!!startDate && (
                  <TouchableOpacity
                    onPress={() => setStartDate(null)}
                    style={styles.alignStart}
                  >
                    <Text style={styles.link}>Clear</Text>
                  </TouchableOpacity>
                )}
                {Platform.OS === 'ios' && iosPickerDate && (
                  <View style={styles.dropdownList}>
                    <DateTimePicker
                      value={iosPickerDate}
                      mode="datetime"
                      display="spinner"
                      onValueChange={(_, value) => setIosPickerDate(value)}
                    />
                    <TouchableOpacity
                      style={styles.doneButton}
                      onPress={() => {
                        setStartDate(iosPickerDate);
                        setIosPickerDate(null);
                      }}
                    >
                      <Text style={styles.primaryText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setVerbal(!verbal)}
              >
                <View style={[styles.checkbox, verbal && styles.checked]}>
                  {verbal && <Text style={styles.checkMark}>✓</Text>}
                </View>
                <Text style={styles.body}>Verbal / telephonic order</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setHighAlert(!highAlert)}
              >
                <View style={[styles.checkbox, highAlert && styles.checked]}>
                  {highAlert && <Text style={styles.checkMark}>✓</Text>}
                </View>
                <Text style={styles.body}>High-alert / LASA medication</Text>
              </TouchableOpacity>
              {['Diagnostics', 'Lab Requisition', 'Diet & Nutrition'].map(
                item => (
                  <TouchableOpacity
                    key={item}
                    style={styles.shortcut}
                    onPress={() => setTab(item)}
                  >
                    <Text style={styles.shortcutText}>Open {item}</Text>
                    <ChevronDown size={16} color="#126797" />
                  </TouchableOpacity>
                ),
              )}
              {field(
                'Administration notes',
                'notes',
                'Diluent, infusion rate, monitoring, hold parameters...',
                false,
                true,
              )}
              <TouchableOpacity
                style={[styles.primaryButton, submitting && styles.disabled]}
                onPress={submitOrder}
                disabled={submitting}
                accessibilityState={{ disabled: submitting, busy: submitting }}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.primaryText}>Add medication order</Text>
                )}
              </TouchableOpacity>
            </View>
            <View style={styles.card}>
              <View style={styles.headingRow}>
                <ClipboardList size={19} color="#126797" />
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
                  <View key={`${index}-${order.drug}`} style={styles.order}>
                    <View style={styles.flex}>
                      <Text style={styles.sectionTitle}>{order.drug}</Text>
                      <Text style={styles.body}>
                        {order.dose} · {order.route} · {order.frequency}
                      </Text>
                      <Text style={styles.muted}>
                        {order.duration}
                        {order.notes ? `  ·  ${order.notes}` : ''}
                      </Text>
                      <Text style={styles.draftBadge}>ORDERED</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        ) : tab !== 'Diagnostics' ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{tab}</Text>
            <Text style={styles.empty}>This section is not available yet.</Text>
          </View>
        ) : null}
        {diagnosticsVisited && (
          <View
            style={
              tab === 'Diagnostics'
                ? styles.diagnosticsVisible
                : styles.diagnosticsHidden
            }
          >
            <DiagnosticsTab
              patient={patient}
              prescriberName={
                user
                  ? [user.title, user.first_name, user.last_name]
                      .filter(Boolean)
                      .join(' ')
                  : undefined
              }
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};
export default Cpoe;

const styles = StyleSheet.create({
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
  selectText: { fontSize: 13, color: '#173B63', flex: 1 },
  placeholder: { color: '#94A3B8' },
  loadRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  error: { color: '#C53232', fontSize: 12, marginTop: 8 },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    marginTop: 4,
    padding: 8,
    backgroundColor: '#fff',
  },
  optionsList: { maxHeight: 200 },
  option: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDF3',
  },
  diagnosticsVisible: { gap: 12 },
  diagnosticsHidden: { display: 'none' },
  screen: { flex: 1, backgroundColor: '#F2F6FA' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
  },
  back: { marginRight: 12, padding: 4 },
  title: { fontSize: 21, fontWeight: '700', color: '#173B63' },
  subtitle: { fontSize: 12, color: '#71849A', marginTop: 2 },
  content: { padding: 16, paddingBottom: 36, gap: 12 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 10,
    padding: 16,
  },
  patientTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EAF3F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  patientName: { fontSize: 19, fontWeight: '700', color: '#173B63' },
  body: { fontSize: 13, color: '#334E68', lineHeight: 20 },
  muted: { fontSize: 12, color: '#71849A', lineHeight: 20 },
  divider: { height: 1, backgroundColor: '#E7EEF4', marginVertical: 12 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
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
  statLabel: { fontSize: 10, color: '#71849A', fontWeight: '600' },
  statValue: {
    fontSize: 20,
    color: '#174E78',
    fontWeight: '700',
    marginTop: 8,
  },
  topGap: { marginTop: 10 },
  tabBar: { backgroundColor: '#DDEEEF', borderRadius: 10, flexGrow: 0 },
  tabContent: { padding: 8, gap: 4 },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  activeTab: { backgroundColor: '#126797' },
  tabText: { fontSize: 13, color: '#31516D' },
  activeTabText: { color: '#fff', fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#173B63' },
  helper: { fontSize: 12, color: '#71849A', lineHeight: 18, marginTop: 6 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  link: { color: '#126797', fontSize: 13, padding: 8 },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  field: { marginTop: 14 },
  label: { fontSize: 13, fontWeight: '700', color: '#173B63', marginBottom: 6 },
  required: { color: '#DE3030' },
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
  textarea: { minHeight: 80, textAlignVertical: 'top' },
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
  checked: { backgroundColor: '#126797', borderColor: '#126797' },
  checkMark: { color: '#fff', fontWeight: '700', fontSize: 12 },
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
  shortcutText: { color: '#126797', fontWeight: '700', fontSize: 13 },
  primaryButton: {
    backgroundColor: '#E52C2C',
    borderRadius: 6,
    padding: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { color: '#71849A', fontSize: 13, marginTop: 14 },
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
  remove: { color: '#C53232', fontSize: 12 },
  disabled: { opacity: 0.6 },
  alignStart: { alignSelf: 'flex-start' },
  doneButton: {
    backgroundColor: '#126797',
    borderRadius: 6,
    padding: 11,
    alignItems: 'center',
    marginTop: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: '#C8DEED',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#126797', borderColor: '#126797' },
  chipText: { fontSize: 13, color: '#31516D' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
});
