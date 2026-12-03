
import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  Mic,
  RefreshCw,
  ScanLine,
} from 'lucide-react-native';

import {useSelector} from 'react-redux';

import type {RootState} from '../../../../store/store';

import {
  createCpoeInvestigationOrder,
  getCpoePorters,
  getCpoeRadiologyTestList,
} from '../../../../network/api';

import type {
  CpoePorter,
  RadiologyTest,
} from '../../../../network/api';

import type {Patient} from '../WardScreen';

import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';

const ORDER_TYPES = [
  'Laboratory',
  'Radiology / Diagnostic',
];

const PRIORITIES = [
  'Routine',
  'Urgent',
  'STAT',
];

type PickerKey =
  | 'orderType'
  | 'priority'
  | 'investigation'
  | 'porter';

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

type Props = {
  patient: Patient;
  prescriberName?: string;
};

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

// Format date
const formatDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
};

// Format date and time
const formatDateTime = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0');

  const year = date.getFullYear();

  const hours = String(
    date.getHours(),
  ).padStart(2, '0');

  const minutes = String(
    date.getMinutes(),
  ).padStart(2, '0');

  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

const DiagnosticsTab = ({
  patient,
  prescriberName,
}: Props) => {
  // Redux authentication
  const accessToken = useSelector(
    (state: RootState) => state.auth.accessToken,
  );

  const entityId = useSelector(
    (state: RootState) =>
      state.auth.user?.primary_entity_id,
  );

  // Investigation states
  const [tests, setTests] = useState<RadiologyTest[]>([]);

  const [selectedTest, setSelectedTest] =
    useState<RadiologyTest | null>(null);

  const [loadingTests, setLoadingTests] =
    useState(false);

  const [testsError, setTestsError] = useState('');

  // Porter states
  const [porters, setPorters] =
    useState<CpoePorter[]>([]);

  const [loadingPorters, setLoadingPorters] =
    useState(false);

  const [portersError, setPortersError] =
    useState('');

  const [porter, setPorter] = useState('');

  // Investigation form states
  const [dictation, setDictation] = useState('');

  const [orderType, setOrderType] =
    useState(ORDER_TYPES[0]);

  const [priority, setPriority] =
    useState('Routine');

  const [orderText, setOrderText] =
    useState('');

  const [verbal, setVerbal] =
    useState(false);

  const [indication, setIndication] =
    useState('');

  // Dropdown state
  const [picker, setPicker] =
    useState<PickerKey | null>(null);

  // Investigation order states
  const [orders, setOrders] =
    useState<DiagnosticOrder[]>([]);

  const [saving, setSaving] = useState(false);

  // Fetch Porter List API
  const fetchPorterList = useCallback(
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
        const response = await getCpoePorters(
          accessToken,
          entityId,
          patient.uid,
          signal,
        );

        if (signal?.aborted) {
          return;
        }

        setPorters(response);

        // Remove selected porter if no longer available
        setPorter(current => {
          const availablePorter = response.some(
            item =>
              String(item.employee_id) === current,
          );

          return availablePorter ? current : '';
        });
      } catch (error: any) {
        if (
          signal?.aborted ||
          error?.name === 'CanceledError'
        ) {
          return;
        }

        setPortersError(
          'Unable to load porters. Please try again.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoadingPorters(false);
        }
      }
    },
    [accessToken, entityId, patient.uid],
  );

  // Fetch porter list when screen opens
  useEffect(() => {
    const controller = new AbortController();

    fetchPorterList(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchPorterList]);

  // Fetch Radiology Test List API
  const fetchRadiologyTestList = useCallback(
    async (signal?: AbortSignal) => {
      if (!accessToken || !patient.uid) {
        setTestsError(
          'Unable to load investigations. Please sign in again.',
        );

        return;
      }

      setLoadingTests(true);
      setTestsError('');

      try {
        const response =
          await getCpoeRadiologyTestList(
            accessToken,
            patient.uid,
            signal,
          );

        if (signal?.aborted) {
          return;
        }

        setTests(response);

        // Remove selected investigation if unavailable
        setSelectedTest(current => {
          if (!current) {
            return null;
          }

          const availableTest = response.find(
            test => test.id === current.id,
          );

          return availableTest ?? null;
        });
      } catch (error: any) {
        if (
          signal?.aborted ||
          error?.name === 'CanceledError'
        ) {
          return;
        }

        setTestsError(
          'Unable to load investigations. Please try again.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoadingTests(false);
        }
      }
    },
    [accessToken, patient.uid],
  );

  // Fetch investigation list when screen opens
  useEffect(() => {
    const controller = new AbortController();

    fetchRadiologyTestList(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchRadiologyTestList]);

  // Handle selected investigation
  const handleSelectInvestigation = (
    test: RadiologyTest,
  ) => {
    setSelectedTest(test);

    if (!orderText.trim()) {
      setOrderText(test.test_name);
    }
  };

  // Order type dropdown options
  const orderTypeOptions = ORDER_TYPES.map(item => ({
    id: item,
    label: item,
  }));

  // Priority dropdown options
  const priorityOptions = PRIORITIES.map(item => ({
    id: item,
    label: item,
  }));

  // Investigation dropdown options
  const investigationOptions = tests.map(test => ({
    id: String(test.id),

    label: [
      test.test_name,
      test.body_part,
    ]
      .filter(Boolean)
      .join(' · '),
  }));

  // Porter dropdown options
  const porterOptions = porters.map(item => {
    const fullName =
      item.full_name ||
      [
        item.first_name,
        item.middle_name,
        item.last_name,
      ]
        .filter(Boolean)
        .join(' ');

    const employeeCode = item.employee_code
      ? `(${item.employee_code})`
      : '';

    return {
      id: String(item.employee_id),

      label: [
        item.title,
        fullName,
        employeeCode,
      ]
        .filter(Boolean)
        .join(' '),
    };
  });

  // Reset investigation form
  const resetForm = () => {
    setPriority('Routine');
    setSelectedTest(null);
    setOrderText('');
    setVerbal(false);
    setIndication('');
    setPorter('');
    setPicker(null);
  };

  // Create Investigation Order API
  const handleSaveInvestigationOrder = async () => {
    if (saving) {
      return;
    }

    // Validate order type
    if (orderType !== 'Radiology / Diagnostic') {
      Alert.alert(
        'Laboratory orders unavailable',
        'Laboratory investigation selection and submission are not yet integrated.',
      );

      return;
    }

    // Validate patient and doctor information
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

    // Required field validation
    if (
      !selectedTest ||
      !orderText.trim() ||
      !indication.trim()
    ) {
      Alert.alert(
        'Required fields',
        'Select an investigation and enter the order and clinical indication.',
      );

      return;
    }

    // Get selected porter details
    const selectedPorter = porters.find(
      item =>
        String(item.employee_id) === porter,
    );

    // Validate selected porter
    if (porter && !selectedPorter) {
      Alert.alert(
        'Invalid porter',
        'Please select a porter from the list.',
      );

      return;
    }

    let porterName: string | null = null;

    if (selectedPorter) {
      const fullName =
        selectedPorter.full_name ||
        [
          selectedPorter.first_name,
          selectedPorter.middle_name,
          selectedPorter.last_name,
        ]
          .filter(Boolean)
          .join(' ');

      porterName = [
        fullName,
        selectedPorter.employee_code,
      ]
        .filter(Boolean)
        .join(' - ');
    }

    // Investigation order payload
    const payload = {
      patient_id: patient.patient_id,

      ipd_admission_id:
        patient.ipd_admission_id,

      dr_id: patient.current_doctor_id,

      priority: priority,

      order: orderText.trim(),

      order_details: orderText.trim(),

      clinical_notes: indication.trim(),

      clinical_indication: indication.trim(),

      porter_employee_id:
        selectedPorter?.employee_id ?? null,

      porter_name: porterName,

      verbal_order: verbal,

      order_type: 'RADIOLOGY' as const,

      radiology_id: selectedTest.id,
    };

    setSaving(true);

    try {
      await createCpoeInvestigationOrder(
        accessToken,
        entityId,
        patient.uid,
        payload,
      );

      // Get selected porter label
      const selectedPorterLabel =
        porterOptions.find(
          item => item.id === porter,
        )?.label || '';

      // Add successfully created investigation
      // to the current session list
      const newOrder: DiagnosticOrder = {
        orderType: orderType,
        priority: priority,
        test: selectedTest,
        order: orderText.trim(),
        verbal: verbal,
        indication: indication.trim(),
        porter: selectedPorterLabel,
        porterId: porter ? Number(porter) : null,
        createdAt: new Date(),
      };

      setOrders(current => [
        newOrder,
        ...current,
      ]);

      resetForm();

      Alert.alert(
        'Order placed',
        'Investigation order created successfully.',
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message;

      Alert.alert(
        'Unable to place order',
        typeof message === 'string' && message
          ? message
          : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Dictate Imaging Section */}
      <View style={styles.card}>
        <View style={styles.headingRow}>
          <Mic size={18} color="#126797" />

          <Text
            style={[
              styles.body,
              styles.flex,
            ]}>
            Dictate imaging — e.g. "Urgent X-Ray Chest PA,
            clinical notes: fever, rule out pneumonia"
          </Text>
        </View>

        <TextInput
          value={dictation}
          onChangeText={setDictation}
          multiline
          placeholder="Type or paste the round conversation here..."
          placeholderTextColor="#94A3B8"
          style={[
            styles.input,
            styles.textarea,
          ]}
        />

        <View style={styles.row}>
          <Text style={styles.helper}>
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

      {/* Diagnostic / Imaging Section */}
      <View style={styles.card}>

        {/* Section Header */}
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text style={styles.title}>
              Diagnostic / Imaging
            </Text>

            <Text style={styles.muted}>
              Investigation Order & Diagnostic Monitoring
            </Text>
          </View>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => fetchRadiologyTestList()}
            disabled={loadingTests}
            accessibilityLabel="Refresh investigation list">

            <RefreshCw
              size={14}
              color="#126797"
            />

            <Text style={styles.outlineText}>
              Refresh
            </Text>
          </TouchableOpacity>
        </View>

        {/* Patient Information */}
        <View style={styles.patientStrip}>
          <View style={styles.patientTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(patient.patient_name || 'P')
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </Text>
            </View>

            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>
                {patient.patient_name || 'Patient'}
              </Text>

              <Text style={styles.muted}>
                IPD No:{' '}

                <Text style={styles.ipd}>
                  {patient.ipd_no || '—'}
                </Text>
              </Text>
            </View>
          </View>

          {/* Department, Ward, Bed and Date */}
          <View style={styles.metaGrid}>

            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                DEPARTMENT
              </Text>

              <Text style={styles.metaValue}>
                {patient.department_name || '—'}
              </Text>
            </View>

            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                WARD
              </Text>

              <Text style={styles.metaValue}>
                {patient.ward_name || '—'}
              </Text>
            </View>

            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                BED
              </Text>

              <Text style={styles.metaValue}>
                {patient.bed_number || '—'}
              </Text>
            </View>

            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                DATE
              </Text>

              <Text style={styles.metaValue}>
                {formatDate(new Date())}
              </Text>
            </View>

          </View>
        </View>

        {/* Investigation Order Heading */}
        <View
          style={[
            styles.headingRow,
            styles.topGap,
          ]}>

          <ScanLine
            size={18}
            color="#126797"
          />

          <Text style={styles.sectionTitle}>
            Diagnostic / Imaging Order
          </Text>
        </View>

        <Text style={styles.muted}>
          Raise investigation orders for the admitted patient.
        </Text>

        {/* Investigation Loading */}
        {loadingTests && (
          <View style={styles.loadRow}>
            <ActivityIndicator
              size="small"
              color="#126797"
            />

            <Text style={styles.muted}>
              {' '}Loading investigations...
            </Text>
          </View>
        )}

        {/* Investigation API Error */}
        {!!testsError && (
          <View style={styles.row}>
            <Text
              style={[
                styles.error,
                styles.flex,
              ]}>
              {testsError}
            </Text>

            <TouchableOpacity
              onPress={() => fetchRadiologyTestList()}>

              <Text style={styles.link}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Empty Investigation List */}
        {!loadingTests &&
          !testsError &&
          tests.length === 0 && (
            <Text style={styles.empty}>
              No investigations available.
            </Text>
          )}

        {/* Investigation Selection Chips */}
        <View style={styles.chipRow}>
          {tests.map(test => {
            const active =
              selectedTest?.id === test.id;

            return (
              <TouchableOpacity
                key={test.id}
                style={[
                  styles.chip,
                  active && styles.chipActive,
                ]}
                onPress={() =>
                  handleSelectInvestigation(test)
                }
                accessibilityRole="button"
                accessibilityState={{
                  selected: active,
                }}>

                <Text
                  style={[
                    styles.chipText,
                    active && styles.chipTextActive,
                  ]}>
                  {test.test_name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Order Type Dropdown */}
        <CpoeDropdown
          label="Order Type"
          placeholder="Select order type"
          options={orderTypeOptions}
          value={orderType}
          searchable={false}
          required={false}
          open={picker === 'orderType'}
          onToggle={() =>
            setPicker(
              picker === 'orderType'
                ? null
                : 'orderType',
            )
          }
          onSelect={id => {
            setOrderType(id);
            setPicker(null);
          }}
        />

        {/* Priority Dropdown */}
        <CpoeDropdown
          label="Priority"
          placeholder="Select priority"
          options={priorityOptions}
          value={priority}
          searchable={false}
          required={false}
          open={picker === 'priority'}
          onToggle={() =>
            setPicker(
              picker === 'priority'
                ? null
                : 'priority',
            )
          }
          onSelect={id => {
            setPriority(id);
            setPicker(null);
          }}
        />

        {/* Investigation Dropdown */}
        <CpoeDropdown
          label="Select Investigation"
          placeholder="Select Diagnostic / Imaging Test"
          options={investigationOptions}
          value={String(selectedTest?.id ?? '')}
          searchable={true}
          required={true}
          open={picker === 'investigation'}
          onToggle={() =>
            setPicker(
              picker === 'investigation'
                ? null
                : 'investigation',
            )
          }
          onSelect={id => {
            const test = tests.find(
              item => String(item.id) === id,
            );

            if (test) {
              handleSelectInvestigation(test);
            }

            setPicker(null);
          }}
        />

        {/* Selected Investigation Information */}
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

            {/* Contrast Required Warning */}
            {selectedTest.contrast_required === 'YES' && (
              <Text style={styles.contrast}>
                Contrast required — check renal function
                and allergy history.
              </Text>
            )}
          </View>
        )}

        {/* Order Input */}
        <View style={styles.field}>
          <Text style={styles.label}>
            Order

            <Text style={styles.required}>
              {' *'}
            </Text>
          </Text>

          <TextInput
            value={orderText}
            onChangeText={setOrderText}
            placeholder="Enter order / investigation details..."
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
        </View>

        {/* Verbal / Telephonic Order */}
        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => setVerbal(!verbal)}
          accessibilityRole="checkbox"
          accessibilityState={{
            checked: verbal,
          }}>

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

          <Text
            style={[
              styles.body,
              styles.flex,
            ]}>
            Verbal / telephonic order{' '}

            <Text style={styles.muted}>
              (read back & countersign within 24 h)
            </Text>
          </Text>
        </TouchableOpacity>

        {/* Clinical Indication */}
        <View style={styles.field}>
          <Text style={styles.label}>
            Clinical indication & special instructions

            <Text style={styles.required}>
              {' *'}
            </Text>
          </Text>

          <TextInput
            value={indication}
            onChangeText={setIndication}
            multiline
            placeholder="Enter clinical indication & special instructions..."
            placeholderTextColor="#94A3B8"
            style={[
              styles.input,
              styles.textarea,
            ]}
          />
        </View>

        {/* Porter Dropdown */}
        <CpoeDropdown
          label="Porter's name carrying patient"
          placeholder="Select Employee"
          options={porterOptions}
          value={porter}
          searchable={true}
          required={false}
          open={picker === 'porter'}
          onToggle={() =>
            setPicker(
              picker === 'porter'
                ? null
                : 'porter',
            )
          }
          onSelect={id => {
            setPorter(id);
            setPicker(null);
          }}
        />

        {/* Porter Loading */}
        {loadingPorters && (
          <View style={styles.loadRow}>
            <ActivityIndicator
              size="small"
              color="#126797"
            />

            <Text style={styles.muted}>
              {' '}Loading porters...
            </Text>
          </View>
        )}

        {/* Porter API Error */}
        {!!portersError && (
          <View style={styles.row}>
            <Text
              style={[
                styles.error,
                styles.flex,
              ]}>
              {portersError}
            </Text>

            <TouchableOpacity
              onPress={() => fetchPorterList()}>

              <Text style={styles.link}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Save Investigation Order Button */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && {opacity: 0.6},
          ]}
          onPress={handleSaveInvestigationOrder}
          disabled={saving}
          accessibilityRole="button"
          accessibilityState={{
            disabled: saving,
            busy: saving,
          }}>

          {saving ? (
            <ActivityIndicator
              size="small"
              color="#fff"
            />
          ) : (
            <Text style={styles.saveText}>
              Save
            </Text>
          )}
        </TouchableOpacity>

        {/* Investigation Orders Table */}
        <View style={styles.table}>

          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={styles.tableHeadText}>
              ORDER
            </Text>

            <Text style={styles.tableHeadText}>
              PRESCRIBER & TIME
            </Text>

            <Text style={styles.tableHeadText}>
              STATUS
            </Text>

            <Text style={styles.tableHeadText}>
              PORTER
            </Text>
          </View>

          {/* Investigation Orders List */}
          {orders.length === 0 ? (
            <Text style={styles.tableEmpty}>
              No investigation orders placed in this session.
            </Text>
          ) : (
            orders.map((item, index) => (
              <View
                key={`${index}-${item.createdAt.getTime()}`}
                style={styles.tableRow}>

                {/* Investigation Details */}
                <View style={styles.tableCell}>
                  <Text style={styles.cellTitle}>
                    {item.test.test_name}
                  </Text>

                  <Text style={styles.muted}>
                    {item.order}
                  </Text>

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

                {/* Prescriber and Time */}
                <View style={styles.tableCell}>
                  <Text style={styles.body}>
                    {prescriberName ||
                      patient.doctor_name ||
                      '—'}
                  </Text>

                  <Text style={styles.muted}>
                    {formatDateTime(item.createdAt)}
                  </Text>
                </View>

                {/* Order Status */}
                <View style={styles.tableCell}>
                  <Text style={styles.draftBadge}>
                    PLACED
                  </Text>
                </View>

                {/* Porter Name */}
                <View style={styles.tableCell}>
                  <Text style={styles.body}>
                    {item.porter || '—'}
                  </Text>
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
  flex: {
    flex: 1,
  },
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
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#173B63',
  },
  sectionTitle: {
    fontSize: 15,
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
    lineHeight: 18,
  },
  helper: {
    fontSize: 12,
    color: '#71849A',
    lineHeight: 18,
    marginTop: 8,
  },
  link: {
    color: '#126797',
    fontSize: 13,
    padding: 8,
  },
  topGap: {
    marginTop: 18,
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
  outlineText: {
    color: '#126797',
    fontSize: 12,
    fontWeight: '600',
  },
  patientStrip: {
    borderWidth: 1,
    borderColor: '#DCE6EF',
    borderRadius: 8,
    padding: 12,
    marginTop: 14,
  },
  patientTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3F2F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#126797',
    fontWeight: '700',
    fontSize: 15,
  },
  ipd: {
    color: '#126797',
    fontWeight: '700',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    rowGap: 10,
  },
  metaItem: {
    width: '50%',
  },
  metaLabel: {
    fontSize: 10,
    color: '#71849A',
    fontWeight: '700',
  },
  metaValue: {
    fontSize: 12,
    color: '#173B63',
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#C8E2E4',
    backgroundColor: '#EEF7F8',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: '#126797',
    borderColor: '#126797',
  },
  chipText: {
    fontSize: 12,
    color: '#31516D',
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: '700',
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
  optionSelected: {
    color: '#126797',
    fontWeight: '700',
  },
  empty: {
    color: '#71849A',
    fontSize: 13,
    paddingVertical: 12,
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
  saveButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#1D6FE0',
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 18,
  },
  saveText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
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
  tableHeadText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
    color: '#31516D',
  },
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
  tableCell: {
    flex: 1,
    paddingRight: 6,
  },
  cellTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173B63',
  },
  draftBadge: {
    color: '#A66500',
    fontSize: 10,
    fontWeight: '700',
  },
  loadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  error: {
    color: '#C53232',
    fontSize: 12,
  },
  testInfo: {
    marginTop: 6,
  },
  contrast: {
    color: '#A66500',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});

