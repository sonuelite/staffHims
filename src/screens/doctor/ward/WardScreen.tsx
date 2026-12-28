import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ListRenderItem,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import {
  BedDouble,
  FileText,
  ChevronRight,
  TriangleAlert,
} from 'lucide-react-native';
import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigator/StackNavigator';
import {useSelector} from 'react-redux';
import {
  useNavigation,
  useFocusEffect,
} from '@react-navigation/native';

import type {RootState} from '../../../store/store';
import {getAdmittedPatientList, getOtCaseList} from '../../../network/api';
import type {OtCase} from '../../../network/api';
// const WARDS = ['All Wards', 'Surgical 2', 'Med ICU-A', 'General 3'];
const WARDS = ['All Wards', 'ICU', 'OT'];

export type Patient = {
  ipd_admission_id: number;
  ipd_no: string;
  patient_id: number;
  uid: string; // Add this
  uhid: string;
  patient_name: string;
  age: string;
  gender: string;
  admission_date_time: string;
  department_id: number;
  department_name: string;
  current_doctor_id: number;
  doctor_name: string;
  ward_id: number;
  ward_name: string;
  bed_id: number;
  bed_number: string;
  bed_type_name: string;
  physician_assessment_id: number | null;
  physician_final: boolean;
  nursing_final: boolean;
  cpoe_enabled: boolean;
  admission_status: string;
};


// const STATUS_COLORS: Record<string, { background: string; text: string }> = {
//   'Discharge Ready': {
//     background: '#CCFBF1',
//     text: '#065F46',
//   },
//   Critical: {
//     background: '#FFE4E6',
//     text: '#BE123C',
//   },
//   Stable: {
//     background: '#E0F2FE',
//     text: '#075985',
//   },
// };

const STATUS_COLORS: Record<
  string,
  {background: string; text: string}
> = {
  ADMITTED: {
    background: '#CCFBF1',
    text: '#065F46',
  },
  DISCHARGED: {
    background: '#E0F2FE',
    text: '#075985',
  },
  DEFAULT: {
    background: '#F1F5F9',
    text: '#475569',
  },
};


const getAdmissionDay = (admissionDate: string) => {
  const admitted = new Date(admissionDate);

  if (Number.isNaN(admitted.getTime())) {
    return '—';
  }

  const today = new Date();

  const difference = today.getTime() - admitted.getTime();

  return Math.max(
    1,
    Math.floor(difference / (1000 * 60 * 60 * 24)) + 1,
  );
};

const WardsScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const accessToken = useSelector(
    (state: RootState) => state.auth.accessToken,
  );

  const [selectedWard, setSelectedWard] = useState('All Wards');
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [otCases, setOtCases] = useState<OtCase[]>([]);
  const [otLoading, setOtLoading] = useState(false);
  const [otRefreshing, setOtRefreshing] = useState(false);
  const [otError, setOtError] = useState('');

  const [admittedPatients, setAdmittedPatients] = useState<Patient[]>([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  // const filteredPatients = PATIENTS.filter(
  //   patient => selectedWard === 'All Wards' || patient.ward === selectedWard,
  // );

//   const filteredPatients = admittedPatients.filter(
//   patient =>
//     selectedWard === 'All Wards' ||
//     patient.ward === selectedWard,
// );

const filteredPatients = admittedPatients.filter(patient => {
  if (selectedWard === 'All Wards') {
    return true;
  }

  const wardName = patient.ward_name?.toUpperCase() || '';

  if (selectedWard === 'ICU') {
    return wardName.includes('ICU');
  }

  return false;
});

const fetchAdmittedPatients = useCallback(
  async (isRefresh = false) => {
    if (!accessToken) {
      setError('Access token is unavailable.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setError('');

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getAdmittedPatientList(accessToken);

      if (response?.success && Array.isArray(response.data)) {
        setAdmittedPatients(response.data);
      } else {
        setAdmittedPatients([]);

        setError(
          response?.message ||
            'Unable to fetch admitted patients.',
        );
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Failed to fetch admitted patients.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  },
  [accessToken],
);

useFocusEffect(
  useCallback(() => {
    fetchAdmittedPatients();
  }, [fetchAdmittedPatients]),
);

const fetchOtCases = useCallback(async (signal?: AbortSignal, isRefresh = false) => {
  if (!accessToken || !entityId) {
    setOtCases([]);
    setOtError('Authentication or hospital information is unavailable.');
    setOtLoading(false);
    setOtRefreshing(false);
    return;
  }
  try {
    setOtError('');
    if (isRefresh) {
      setOtRefreshing(true);
    } else {
      setOtLoading(true);
    }
    const response = await getOtCaseList(accessToken, entityId, signal);
    if (!signal?.aborted) {
      if (response.success && Array.isArray(response.data)) {
        setOtCases(response.data.filter(item => item.entity_id === entityId));
      } else {
        setOtCases([]);
        setOtError(response.message || 'Unable to fetch OT cases.');
      }
    }
  } catch {
    if (!signal?.aborted) {
      setOtCases([]);
      setOtError('Failed to fetch OT cases.');
    }
  } finally {
    if (!signal?.aborted) {
      setOtLoading(false);
      setOtRefreshing(false);
    }
  }
}, [accessToken, entityId]);

useFocusEffect(
  useCallback(() => {
    if (selectedWard !== 'OT') {
      return;
    }
    const controller = new AbortController();
    fetchOtCases(controller.signal);
    return () => controller.abort();
  }, [fetchOtCases, selectedWard]),
);

const renderOtCase: ListRenderItem<OtCase> = ({item}) => (
  <TouchableOpacity style={styles.patientCard} onPress={() => navigation.navigate('SignInOt', {otCase: item})} accessibilityRole="button" accessibilityLabel={`Open OT case for ${item.patient_name}`}>
    <View style={styles.patientHeader}>
      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>{item.patient_name}</Text>
        <Text style={styles.patientDetails}>{item.admission_type}</Text>
      </View>
      <View style={[styles.statusBadge, {backgroundColor: STATUS_COLORS.DEFAULT.background}]}>
        <Text style={[styles.statusText, {color: STATUS_COLORS.DEFAULT.text}]}>{item.status}</Text>
      </View>
    </View>
    <View style={styles.patientBody}>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>UHID: </Text>{item.uhid}</Text>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>Admission: </Text>{item.ipd_no || item.icu_no || '—'}</Text>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>Surgery: </Text>{item.surgery_name || '—'}</Text>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>Doctor: </Text>{item.doctor_name || '—'}</Text>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>Nurse: </Text>{item.nurse_name || '—'}</Text>
      <Text style={styles.diagnosis}><Text style={styles.diagnosisLabel}>Nurse attestation: </Text>{item.nurse_attested ? 'Completed' : 'Pending'}</Text>
    </View>
  </TouchableOpacity>
);

const renderPatient: ListRenderItem<Patient> = ({item}) => {
  const statusColor =
    STATUS_COLORS[item.admission_status] ||
    STATUS_COLORS.DEFAULT;

  return (
    <View style={styles.patientCard}>
      {/* Patient Header */}
      <View style={styles.patientHeader}>
        <View style={styles.bedBadge}>
          <Text style={styles.bedNumber}>
            Bed {item.bed_number || '—'}
          </Text>
        </View>

        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>
            {item.patient_name}
          </Text>

          <Text style={styles.patientDetails}>
            {item.ward_name} · Day{' '}
            {getAdmissionDay(item.admission_date_time)}
          </Text>

          <Text style={styles.patientDetails}>
            {item.gender} · {item.age}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {backgroundColor: statusColor.background},
          ]}>
          <Text
            style={[
              styles.statusText,
              {color: statusColor.text},
            ]}>
            {item.admission_status}
          </Text>
        </View>
      </View>

      {/* Patient Details */}
      <View style={styles.patientBody}>
        <View style={styles.infoRow}>
          <Text style={styles.diagnosis}>
            <Text style={styles.diagnosisLabel}>UHID: </Text>
            {item.uhid}
          </Text>

          <Text style={styles.diagnosis}>
            <Text style={styles.diagnosisLabel}>IPD: </Text>
            {item.ipd_no}
          </Text>
        </View>

        <Text style={styles.diagnosis}>
          <Text style={styles.diagnosisLabel}>
            Department:{' '}
          </Text>
          {item.department_name}
        </Text>

        <Text style={styles.diagnosis}>
          <Text style={styles.diagnosisLabel}>
            Doctor:{' '}
          </Text>
          {item.doctor_name}
        </Text>

        {/* Physician Assessment Status */}
        <View style={styles.assessmentRow}>
          <Text style={styles.diagnosisLabel}>
            Physician Assessment
          </Text>

          <View
            style={[
              styles.assessmentBadge,
              {
                backgroundColor: item.physician_final
                  ? '#DCFCE7'
                  : '#FEF3C7',
              },
            ]}>
            <Text
              style={[
                styles.assessmentText,
                {
                  color: item.physician_final
                    ? '#15803D'
                    : '#B45309',
                },
              ]}>
              {item.physician_final
                ? 'Completed'
                : 'Pending'}
            </Text>
          </View>
        </View>
      </View>

      {/* Patient Actions */}
      <View style={styles.patientFooter}>
        <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('Cpoe', {patient: item})}>
          <FileText size={14} color="#0D477B" />
          <Text style={styles.roundsText}>CPOE</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Discharge', {patient: item})}>
          <FileText size={14} color="#059669" />

          <Text style={styles.dischargeText}>
            Discharge Prep
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('PhysicianAssessment', {
              patient: item,
            })
          }
          >
          <BedDouble size={15} color="#0D477B" />

          <Text style={styles.roundsText}>
            Open Rounds
          </Text>

          <ChevronRight size={13} color="#0D477B" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

  return (
    <View style={styles.container}>
      <DoctorHeader />

      <View style={styles.content}>
        {/* Occupancy Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>IPD Ward</Text>
        </View>

        {/* Ward Filters */}
        <View style={styles.filterRow}>
          {WARDS.map(ward => {
            const isSelected = selectedWard === ward;

            return (
              <TouchableOpacity
                key={ward}
                activeOpacity={0.8}
                onPress={() => setSelectedWard(ward)}
                style={[
                  styles.filterButton,
                  isSelected && styles.activeFilterButton,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected && styles.activeFilterText,
                  ]}
                >
                  {ward}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Section Header */}
<View style={styles.sectionHeader}>
  <Text style={styles.sectionTitle}>
    {selectedWard === 'OT' ? `OT Cases (${otCases.length})` : `Active Inpatients (${filteredPatients.length})`}
  </Text>
</View>

{/* Patient List */}
{selectedWard === 'OT' ? (
  otLoading ? (
    <View style={styles.emptyContainer}>
      <ActivityIndicator size="large" color="#104A7D" />
      <Text style={styles.emptyText}>Loading OT cases...</Text>
    </View>
  ) : otError ? (
    <View style={styles.emptyContainer}>
      <TriangleAlert size={35} color="#DC2626" />
      <Text style={styles.emptyText}>{otError}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => fetchOtCases()}>
        <Text style={styles.retryText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <FlatList
      data={otCases}
      keyExtractor={item => item.preop_id.toString()}
      renderItem={renderOtCase}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.patientList}
      refreshControl={<RefreshControl refreshing={otRefreshing} onRefresh={() => fetchOtCases(undefined, true)} colors={['#104A7D']} tintColor="#104A7D" />}
      ListEmptyComponent={<View style={styles.emptyContainer}><BedDouble size={40} color="#94A3B8" /><Text style={styles.emptyText}>No OT cases</Text></View>}
    />
  )
) : loading ? (
  <View style={styles.emptyContainer}>
    <ActivityIndicator size="large" color="#104A7D" />

    <Text style={styles.emptyText}>
      Loading admitted patients...
    </Text>
  </View>
) : error ? (
  <View style={styles.emptyContainer}>
    <TriangleAlert size={35} color="#DC2626" />

    <Text style={styles.emptyText}>{error}</Text>

    <TouchableOpacity
      style={styles.retryButton}
      onPress={() => fetchAdmittedPatients()}>
      <Text style={styles.retryText}>Try Again</Text>
    </TouchableOpacity>
  </View>
) : (
  <FlatList
    data={filteredPatients}
    // keyExtractor={item => item.id.toString()}
    keyExtractor={item => item.ipd_admission_id.toString()}
    renderItem={renderPatient}
    showsVerticalScrollIndicator={false}
    contentContainerStyle={styles.patientList}
    refreshControl={
      <RefreshControl
        refreshing={refreshing}
        onRefresh={() => fetchAdmittedPatients(true)}
        colors={['#104A7D']}
        tintColor="#104A7D"
      />
    }
    ListEmptyComponent={
      <View style={styles.emptyContainer}>
        <BedDouble size={40} color="#94A3B8" />

        <Text style={styles.emptyText}>
          No active inpatients
        </Text>
      </View>
    }
  />
)}
      </View>
    </View>
  );
};

export default WardsScreen;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },

  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },

  // Occupancy Banner

  banner: {
    backgroundColor: '#104A7D',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    elevation: 2,
  },

  bannerLeft: {
    flex: 1,
    paddingRight: 8,
  },

  bannerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },

  bannerSubtitle: {
    fontSize: 12,
    color: '#D6ECFF',
    lineHeight: 19,
  },

  bannerRight: {
    alignItems: 'flex-end',
  },

  occupancyValue: {
    fontSize: 21,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  occupancyLabel: {
    fontSize: 11,
    color: '#BAE6FD',
    marginTop: 4,
  },

  // Statistics

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  statText: {
    fontSize: 12,
    color: '#475569',
  },

  occupiedValue: {
    color: '#0D477B',
    fontWeight: '600',
  },

  availableValue: {
    color: '#059669',
    fontWeight: '600',
  },

  turnoverValue: {
    color: '#EA580C',
    fontWeight: '600',
  },

  separator: {
    color: '#CBD5E1',
    fontSize: 16,
  },

  // Ward Filters

  filterContainer: {
    marginVertical: 14,
  },

  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 14,
  },

  filterButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DCE4EE',
  },

  activeFilterButton: {
    backgroundColor: '#0B3B68',
    borderColor: '#0B3B68',
  },

  filterText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },

  activeFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Section Header

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },

  // Patient List

  patientList: {
    paddingBottom: 16,
  },

  patientCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCE4EE',
    overflow: 'hidden',
    elevation: 1,
  },

  patientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#104D82',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 9,
  },

  bedBadge: {
    backgroundColor: '#08345C',
    paddingHorizontal: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },

  bedNumber: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  patientInfo: {
    flex: 1,
  },

  patientName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  patientDetails: {
    color: '#D5E8FA',
    fontSize: 10,
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 9,
    fontWeight: '600',
  },

  // Diagnosis and Vitals

  patientBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  diagnosis: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 17,
  },

diagnosisLabel: {
  fontSize: 11,
  color: '#0F172A',
  fontWeight: '600',
},

  vitalsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    gap: 5,
  },

  vitalsText: {
    fontSize: 10,
    color: '#475569',
    letterSpacing: 0.2,
  },

  allergyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  allergyText: {
    fontSize: 10,
    color: '#E11D48',
    fontWeight: '500',
  },

  // Patient Actions

  patientFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  dischargeText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '500',
  },

  roundsText: {
    color: '#0D477B',
    fontSize: 11,
    fontWeight: '600',
  },

  // Empty State

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },

  emptyText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },

  retryButton: {
  backgroundColor: '#104A7D',
  paddingHorizontal: 20,
  paddingVertical: 10,
  borderRadius: 8,
},

retryText: {
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: '600',
},
infoRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 4,
  marginBottom: 5,
},

assessmentRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginTop: 10,
  paddingTop: 8,
  borderTopWidth: 1,
  borderTopColor: '#E2E8F0',
},

assessmentBadge: {
  paddingHorizontal: 9,
  paddingVertical: 4,
  borderRadius: 6,
},

assessmentText: {
  fontSize: 10,
  fontWeight: '600',
},
});

