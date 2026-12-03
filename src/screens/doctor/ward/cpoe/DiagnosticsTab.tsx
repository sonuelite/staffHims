import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronDown, Mic, RefreshCw, ScanLine } from 'lucide-react-native';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store/store';
import {
  createCpoeInvestigationOrder,
  getCpoePorters,
  getCpoeRadiologyTestList,
} from '../../../../network/api';
import type { CpoePorter, RadiologyTest } from '../../../../network/api';
import type { Patient } from '../WardScreen';

// Static options until order-type master data is available.
const ORDER_TYPES = ['Laboratory', 'Radiology / Diagnostic'];
const PRIORITIES = ['Routine', 'Urgent', 'STAT'];

type PickerKey = 'orderType' | 'priority' | 'investigation' | 'porter';
type Option = { id: string; label: string };
type DiagnosticOrder = {
  orderType: string;
  priority: string;
  test: RadiologyTest;
  order: string;
  verbal: boolean;
  indication: string;
  porter: string;
  porterId: number | null;
  createdAt: Date;
};
const toOptions = (items: string[]): Option[] =>
  items.map(item => ({ id: item, label: item }));

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const formatDate = (d: Date) =>
  `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const formatDateTime = (d: Date) =>
  `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;

type Props = { patient: Patient; prescriberName?: string };

const DiagnosticsTab = ({ patient, prescriberName }: Props) => {
  const [dictation, setDictation] = useState('');
  const [orderType, setOrderType] = useState(ORDER_TYPES[0]);
  const [priority, setPriority] = useState('Routine');
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector(
    (state: RootState) => state.auth.user?.primary_entity_id,
  );
  const [porters, setPorters] = useState<CpoePorter[]>([]);
  const [loadingPorters, setLoadingPorters] = useState(false);
  const [portersError, setPortersError] = useState('');
  const [tests, setTests] = useState<RadiologyTest[]>([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [testsError, setTestsError] = useState('');
  const [selectedTest, setSelectedTest] = useState<RadiologyTest | null>(null);
  const [orderText, setOrderText] = useState('');
  const [verbal, setVerbal] = useState(false);
  const [indication, setIndication] = useState('');
  const [porter, setPorter] = useState('');
  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<DiagnosticOrder[]>([]);
  const [saving, setSaving] = useState(false);

  const loadPorters = useCallback(
    async (signal?: AbortSignal) => {
      if (!accessToken || !entityId || !patient.uid) {
        setPortersError(
          'Unable to load porters. Check your session and patient details.',
        );
        return;
      }
      setLoadingPorters(true);
      setPortersError('');
      try {
        const list = await getCpoePorters(
          accessToken,
          entityId,
          patient.uid,
          signal,
        );
        if (signal?.aborted) return;
        setPorters(list);
        setPorter(current =>
          list.some(item => String(item.employee_id) === current)
            ? current
            : '',
        );
      } catch (error: any) {
        if (signal?.aborted || error?.name === 'CanceledError') return;
        setPortersError('Unable to load porters. Please try again.');
      } finally {
        if (!signal?.aborted) setLoadingPorters(false);
      }
    },
    [accessToken, entityId, patient.uid],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadPorters(controller.signal);
    return () => controller.abort();
  }, [loadPorters]);

  const loadTests = useCallback(
    async (signal?: AbortSignal) => {
      if (!accessToken || !patient.uid) {
        setTestsError('Unable to load investigations. Please sign in again.');
        return;
      }
      setLoadingTests(true);
      setTestsError('');
      try {
        const list = await getCpoeRadiologyTestList(
          accessToken,
          patient.uid,
          signal,
        );
        setTests(list);
        // Drop a selection that is no longer in the refreshed list.
        setSelectedTest(current =>
          current ? list.find(test => test.id === current.id) ?? null : null,
        );
      } catch (error: any) {
        if (signal?.aborted || error?.name === 'CanceledError') return;
        setTestsError('Unable to load investigations. Please try again.');
      } finally {
        if (!signal?.aborted) setLoadingTests(false);
      }
    },
    [accessToken, patient.uid],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadTests(controller.signal);
    return () => controller.abort();
  }, [loadTests]);

  const selectTest = (test: RadiologyTest) => {
    setSelectedTest(test);
    if (!orderText.trim()) setOrderText(test.test_name);
  };

  const pickerConfig: Record<
    PickerKey,
    {
      options: Option[];
      value: string;
      onSelect: (id: string) => void;
      searchable: boolean;
      emptyText: string;
    }
  > = {
    orderType: {
      options: toOptions(ORDER_TYPES),
      value: orderType,
      onSelect: setOrderType,
      searchable: false,
      emptyText: 'No order types available.',
    },
    priority: {
      options: toOptions(PRIORITIES),
      value: priority,
      onSelect: setPriority,
      searchable: false,
      emptyText: 'No priorities available.',
    },
    investigation: {
      options: tests.map(test => ({
        id: String(test.id),
        label: [test.test_name, test.body_part].filter(Boolean).join(' · '),
      })),
      value: selectedTest ? String(selectedTest.id) : '',
      onSelect: id => {
        const test = tests.find(item => String(item.id) === id);
        if (test) selectTest(test);
      },
      searchable: true,
      emptyText: loadingTests
        ? 'Loading investigations...'
        : 'No investigations found.',
    },
    porter: {
      options: porters.map(item => ({
        id: String(item.employee_id),
        label: [
          item.title,
          item.full_name ||
            [item.first_name, item.middle_name, item.last_name]
              .filter(Boolean)
              .join(' '),
          item.employee_code ? '(' + item.employee_code + ')' : '',
        ]
          .filter(Boolean)
          .join(' '),
      })),
      value: porter,
      onSelect: setPorter,
      searchable: true,
      emptyText: loadingPorters
        ? 'Loading porters...'
        : portersError || 'No porters found.',
    },
  };

  const dropdown = (
    key: PickerKey,
    label: string,
    placeholder: string,
    required = false,
  ) => {
    const config = pickerConfig[key];
    const open = picker === key;
    const filtered = config.options.filter(option =>
      option.label.toLowerCase().includes(search.toLowerCase().trim()),
    );
    const selectedLabel = config.options.find(
      option => option.id === config.value,
    )?.label;
    return (
      <View style={styles.field}>
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
        <TouchableOpacity
          style={styles.select}
          onPress={() => {
            setSearch('');
            setPicker(open ? null : key);
          }}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ expanded: open }}
        >
          <Text
            style={[styles.selectText, !selectedLabel && styles.placeholder]}
          >
            {selectedLabel || placeholder}
          </Text>
          <ChevronDown size={18} color="#71849A" />
        </TouchableOpacity>
        {open && (
          <View style={styles.dropdownList}>
            {config.searchable && (
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search options"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />
            )}
            <ScrollView
              style={styles.optionsList}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {filtered.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.option}
                  onPress={() => {
                    config.onSelect(option.id);
                    setPicker(null);
                  }}
                >
                  <Text
                    style={[
                      styles.body,
                      option.id === config.value && styles.optionSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
              {filtered.length === 0 && (
                <Text style={styles.empty}>{config.emptyText}</Text>
              )}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  const resetForm = () => {
    setPriority('Routine');
    setSelectedTest(null);
    setOrderText('');
    setVerbal(false);
    setIndication('');
    setPorter('');
    setPicker(null);
  };

  const save = async () => {
    if (saving) return;
    if (orderType !== 'Radiology / Diagnostic') {
      Alert.alert(
        'Laboratory orders unavailable',
        'Laboratory investigation selection and submission are not yet integrated.',
      );
      return;
    }
    if (
      !accessToken ||
      !entityId ||
      !patient.uid ||
      !patient.patient_id ||
      !patient.ipd_admission_id ||
      !patient.current_doctor_id
    ) {
      Alert.alert(
        'Missing information',
        'A valid session, patient admission and assigned doctor are required to place an order.',
      );
      return;
    }
    if (!selectedTest || !orderText.trim() || !indication.trim()) {
      Alert.alert(
        'Required fields',
        'Select an investigation and enter the order and clinical indication.',
      );
      return;
    }
    const selectedPorter = porters.find(
      item => String(item.employee_id) === porter,
    );
    if (porter && !selectedPorter) {
      Alert.alert('Invalid porter', 'Please select a porter from the list.');
      return;
    }
    const porterName = selectedPorter
      ? [
          selectedPorter.full_name ||
            [
              selectedPorter.first_name,
              selectedPorter.middle_name,
              selectedPorter.last_name,
            ]
              .filter(Boolean)
              .join(' '),
          selectedPorter.employee_code,
        ]
          .filter(Boolean)
          .join(' - ')
      : null;
    setSaving(true);
    try {
      await createCpoeInvestigationOrder(accessToken, entityId, patient.uid, {
        patient_id: patient.patient_id,
        ipd_admission_id: patient.ipd_admission_id,
        dr_id: patient.current_doctor_id,
        priority,
        order: orderText.trim(),
        order_details: orderText.trim(),
        clinical_notes: indication.trim(),
        clinical_indication: indication.trim(),
        porter_employee_id: selectedPorter?.employee_id ?? null,
        porter_name: porterName,
        verbal_order: verbal,
        order_type: 'RADIOLOGY',
        radiology_id: selectedTest.id,
      });
      setOrders(current => [
        {
          orderType,
          priority,
          test: selectedTest,
          order: orderText.trim(),
          verbal,
          indication: indication.trim(),
          porter:
            pickerConfig.porter.options.find(item => item.id === porter)
              ?.label || '',
          porterId: porter ? Number(porter) : null,
          createdAt: new Date(),
        },
        ...current,
      ]);
      resetForm();
      Alert.alert('Order placed', 'Investigation order created successfully.');
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message;
      Alert.alert(
        'Unable to place order',
        typeof message === 'string' && message ? message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <View style={styles.card}>
        <View style={styles.headingRow}>
          <Mic size={18} color="#126797" />
          <Text style={[styles.body, styles.flex]}>
            Dictate imaging — e.g. "Urgent X-Ray Chest PA, clinical notes:
            fever, rule out pneumonia"
          </Text>
        </View>
        <TextInput
          value={dictation}
          onChangeText={setDictation}
          multiline
          placeholder="Type or paste the round conversation here..."
          placeholderTextColor="#94A3B8"
          style={[styles.input, styles.textarea]}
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
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text style={styles.title}>Diagnostic / Imaging</Text>
            <Text style={styles.muted}>
              Investigation Order & Diagnostic Monitoring
            </Text>
          </View>
          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => loadTests()}
            disabled={loadingTests}
            accessibilityLabel="Refresh investigation list"
          >
            <RefreshCw size={14} color="#126797" />
            <Text style={styles.outlineText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.patientStrip}>
          <View style={styles.patientTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(patient.patient_name || 'P').trim().charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>
                {patient.patient_name || 'Patient'}
              </Text>
              <Text style={styles.muted}>
                IPD No: <Text style={styles.ipd}>{patient.ipd_no || '—'}</Text>
              </Text>
            </View>
          </View>
          <View style={styles.metaGrid}>
            {[
              ['DEPARTMENT', patient.department_name],
              ['WARD', patient.ward_name],
              ['BED', patient.bed_number],
              ['DATE', formatDate(new Date())],
            ].map(([label, value]) => (
              <View key={label} style={styles.metaItem}>
                <Text style={styles.metaLabel}>{label}</Text>
                <Text style={styles.metaValue}>{value || '—'}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.headingRow, styles.topGap]}>
          <ScanLine size={18} color="#126797" />
          <Text style={styles.sectionTitle}>Diagnostic / Imaging Order</Text>
        </View>
        <Text style={styles.muted}>
          Raise investigation orders for the admitted patient.
        </Text>
        {loadingTests && (
          <View style={styles.loadRow}>
            <ActivityIndicator size="small" color="#126797" />
            <Text style={styles.muted}> Loading investigations...</Text>
          </View>
        )}
        {!!testsError && (
          <View style={styles.row}>
            <Text style={[styles.error, styles.flex]}>{testsError}</Text>
            <TouchableOpacity onPress={() => loadTests()}>
              <Text style={styles.link}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
        {!loadingTests && !testsError && tests.length === 0 && (
          <Text style={styles.empty}>No investigations available.</Text>
        )}
        <View style={styles.chipRow}>
          {tests.map(test => {
            const active = selectedTest?.id === test.id;
            return (
              <TouchableOpacity
                key={test.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => selectTest(test)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {test.test_name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {dropdown('orderType', 'Order Type', 'Select order type')}
        {dropdown('priority', 'Priority', 'Select priority')}
        {dropdown(
          'investigation',
          'Select Investigation',
          'Select Diagnostic / Imaging Test',
          true,
        )}
        {selectedTest && (
          <View style={styles.testInfo}>
            <Text style={styles.muted}>
              {[
                selectedTest.test_code,
                selectedTest.body_part,
                selectedTest.modality,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {selectedTest.contrast_required === 'YES' && (
              <Text style={styles.contrast}>
                Contrast required — check renal function and allergy history.
              </Text>
            )}
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>
            Order<Text style={styles.required}> *</Text>
          </Text>
          <TextInput
            value={orderText}
            onChangeText={setOrderText}
            placeholder="Enter order / investigation details..."
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
        </View>

        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => setVerbal(!verbal)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: verbal }}
        >
          <View style={[styles.checkbox, verbal && styles.checked]}>
            {verbal && <Text style={styles.checkMark}>✓</Text>}
          </View>
          <Text style={[styles.body, styles.flex]}>
            Verbal / telephonic order{' '}
            <Text style={styles.muted}>
              (read back & countersign within 24 h)
            </Text>
          </Text>
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>
            Clinical indication & special instructions
            <Text style={styles.required}> *</Text>
          </Text>
          <TextInput
            value={indication}
            onChangeText={setIndication}
            multiline
            placeholder="Enter clinical indication & special instructions..."
            placeholderTextColor="#94A3B8"
            style={[styles.input, styles.textarea]}
          />
        </View>

        {dropdown(
          'porter',
          "Porter's name carrying patient",
          'Select Employee',
        )}
        {loadingPorters && (
          <View style={styles.loadRow}>
            <ActivityIndicator size="small" color="#126797" />
            <Text style={styles.muted}> Loading porters...</Text>
          </View>
        )}
        {!!portersError && (
          <View style={styles.row}>
            <Text style={[styles.error, styles.flex]}>{portersError}</Text>
            <TouchableOpacity onPress={() => loadPorters()}>
              <Text style={styles.link}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={styles.saveButton}
          onPress={save}
          disabled={saving}
          accessibilityRole="button"
          accessibilityState={{ disabled: saving, busy: saving }}
        >
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            {['ORDER', 'PRESCRIBER & TIME', 'STATUS', 'PORTER'].map(h => (
              <Text key={h} style={styles.tableHeadText}>
                {h}
              </Text>
            ))}
          </View>
          {orders.length === 0 ? (
            <Text style={styles.tableEmpty}>
              No investigation orders placed in this session.
            </Text>
          ) : (
            orders.map((item, index) => (
              <View
                key={`${index}-${item.createdAt.getTime()}`}
                style={styles.tableRow}
              >
                <View style={styles.tableCell}>
                  <Text style={styles.cellTitle}>{item.test.test_name}</Text>
                  <Text style={styles.muted}>{item.order}</Text>
                  <Text style={styles.muted}>
                    {[
                      item.orderType,
                      item.priority,
                      item.verbal ? 'Verbal' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <View style={styles.tableCell}>
                  <Text style={styles.body}>
                    {prescriberName || patient.doctor_name || '—'}
                  </Text>
                  <Text style={styles.muted}>
                    {formatDateTime(item.createdAt)}
                  </Text>
                </View>
                <View style={styles.tableCell}>
                  <Text style={styles.draftBadge}>PLACED</Text>
                </View>
                <View style={styles.tableCell}>
                  <Text style={styles.body}>{item.porter || '—'}</Text>
                </View>
              </View>
            ))
          )}
        </View>
        <Text style={styles.helper}>
          Only orders placed during this session are shown here.
        </Text>
      </View>
    </>
  );
};

export default DiagnosticsTab;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 10,
    padding: 16,
  },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#173B63' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#173B63' },
  body: { fontSize: 13, color: '#334E68', lineHeight: 20 },
  muted: { fontSize: 12, color: '#71849A', lineHeight: 18 },
  helper: { fontSize: 12, color: '#71849A', lineHeight: 18, marginTop: 8 },
  link: { color: '#126797', fontSize: 13, padding: 8 },
  topGap: { marginTop: 18 },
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
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  outlineText: { color: '#126797', fontSize: 12, fontWeight: '600' },
  patientStrip: {
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 8,
    padding: 12,
    marginTop: 14,
  },
  patientTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3F2F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#126797', fontWeight: '700', fontSize: 15 },
  ipd: { color: '#126797', fontWeight: '700' },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    rowGap: 10,
  },
  metaItem: { width: '50%' },
  metaLabel: { fontSize: 10, color: '#71849A', fontWeight: '700' },
  metaValue: { fontSize: 12, color: '#173B63', marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    borderWidth: 1,
    borderColor: '#C8E2E4',
    backgroundColor: '#EEF7F8',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: '#126797', borderColor: '#126797' },
  chipText: { fontSize: 12, color: '#31516D' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  field: { marginTop: 14 },
  label: { fontSize: 13, fontWeight: '700', color: '#173B63', marginBottom: 6 },
  required: { color: '#DE3030' },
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
  optionSelected: { color: '#126797', fontWeight: '700' },
  empty: { color: '#71849A', fontSize: 13, paddingVertical: 12 },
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
  saveButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#1D6FE0',
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 18,
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  table: {
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 6,
    marginTop: 18,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#E3F2F4',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tableHeadText: { flex: 1, fontSize: 10, fontWeight: '700', color: '#31516D' },
  tableEmpty: {
    textAlign: 'center',
    color: '#71849A',
    fontSize: 13,
    paddingVertical: 24,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5EDF3',
  },
  tableCell: { flex: 1, paddingRight: 6 },
  cellTitle: { fontSize: 12, fontWeight: '700', color: '#173B63' },
  draftBadge: { color: '#A66500', fontSize: 10, fontWeight: '700' },
  loadRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  error: { color: '#C53232', fontSize: 12 },
  testInfo: { marginTop: 6 },
  contrast: { color: '#A66500', fontSize: 12, fontWeight: '600', marginTop: 4 },
});
