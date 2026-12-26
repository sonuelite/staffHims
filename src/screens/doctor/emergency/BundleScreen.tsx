import React from 'react';
import {ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
// import {Ambulance, ArrowLeft, ClipboardList} from 'lucide-react-native';
import {
  Ambulance,
  ArrowLeft,
  ClipboardList,
  HeartPulse,
  Activity,
  Droplets,
  Wind,
  Brain,
  Clock,
  Syringe,
  UserRound,
} from 'lucide-react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import axios from 'axios';

import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';
import DiagnosticTab from './DiagnosticTab';
import LabRequisitionTab from './LabRequisitionTab';
import TransferPatientModal from './TransferPatientModal';
import DischargePatientModal from './DischargePatientModal';
import EmergencyBundleModal from '../../../components/EmergencyBundleModal';
import CreateBundleModal from '../../../components/CreateBundleModal';
import type {EmergencyStackParamList} from '../../../navigator/DoctorTabNavigator';
import {getAmbulanceMissionByReferral, getEmergencyBundles, getEmergencyCpoeOrders, getEmergencyOrderItems, getEmergencyPharmacyStatus, getEmergencyReferralVitals} from '../../../network/api';
import type {AmbulanceMission, EmergencyBundle, EmergencyCpoeOrder, EmergencyMedicationOrder, EmergencyPharmacyStatus, EmergencyReferralVital} from '../../../network/api';
import type {RootState} from '../../../store/store';

const BundleScreen = ({navigation, route}: NativeStackScreenProps<EmergencyStackParamList, 'Bundle'>) => {
  const {referral} = route.params;
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [selectedTab, setSelectedTab] = React.useState<'medication' | 'diagnostics' | 'lab'>('medication');
  const [bundles, setBundles] = React.useState<EmergencyBundle[]>([]);
  const [selectedBundle, setSelectedBundle] = React.useState<EmergencyBundle | null>(null);
  const [showCreateBundle, setShowCreateBundle] = React.useState(false);
  const [showTransferPatient, setShowTransferPatient] = React.useState(false);
  const [transferred, setTransferred] = React.useState(false);
  const [showDischargePatient, setShowDischargePatient] = React.useState(false);
  const [discharged, setDischarged] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [refreshCount, setRefreshCount] = React.useState(0);
  const [medicationOrders, setMedicationOrders] = React.useState<EmergencyMedicationOrder[]>([]);
  const [medicationsLoading, setMedicationsLoading] = React.useState(true);
  const [medicationsError, setMedicationsError] = React.useState('');
  const [medicationsRefreshCount, setMedicationsRefreshCount] = React.useState(0);
  const [pharmacyStatus, setPharmacyStatus] = React.useState<EmergencyPharmacyStatus | null>(null);
  const [pharmacyLoading, setPharmacyLoading] = React.useState(true);
  const [pharmacyError, setPharmacyError] = React.useState('');
  const [pharmacyRefreshCount, setPharmacyRefreshCount] = React.useState(0);
  const [orderHistory, setOrderHistory] = React.useState<EmergencyCpoeOrder[]>([]);
  const [historyLoading, setHistoryLoading] = React.useState(true);
  const [historyError, setHistoryError] = React.useState('');
  const [historyRefreshCount, setHistoryRefreshCount] = React.useState(0);
  const [latestVital, setLatestVital] = React.useState<EmergencyReferralVital | null>(null);
  const [vitalsLoading, setVitalsLoading] = React.useState(true);
  const [vitalsError, setVitalsError] = React.useState('');
  const [vitalsRefreshCount, setVitalsRefreshCount] = React.useState(0);

  const [mission, setMission] = React.useState<AmbulanceMission | null>(null);
  const [ambulanceLoading, setAmbulanceLoading] = React.useState(true);
  const [ambulanceError, setAmbulanceError] = React.useState('');
  const [ambulanceRefreshCount, setAmbulanceRefreshCount] = React.useState(0);


  React.useEffect(() => {
    const controller = new AbortController();
    const fetchReferralVitals = async () => {
      setLatestVital(null);
      if (!accessToken || !entityId || !referral.id) {
        setVitalsError('Unable to load vitals. Please check the referral and your session.');
        setVitalsLoading(false);
        return;
      }
      setVitalsLoading(true);
      setVitalsError('');
      try {
        const records = await getEmergencyReferralVitals(accessToken, entityId, referral.id, controller.signal);
        const activeRecords = records.filter(record => record.is_active && !record.is_deleted && record.recorded_at && !Number.isNaN(Date.parse(record.recorded_at)));
        activeRecords.sort((a, b) => Date.parse(b.recorded_at!) - Date.parse(a.recorded_at!));
        if (!controller.signal.aborted) setLatestVital(activeRecords[0] ?? null);
      } catch {
        if (!controller.signal.aborted) setVitalsError('Unable to load vitals. Please try again.');
      } finally {
        if (!controller.signal.aborted) setVitalsLoading(false);
      }
    };
    fetchReferralVitals();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, vitalsRefreshCount]);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchAmbulanceRecord = async () => {
      setMission(null);
      if (!accessToken || !entityId || !referral.id) {
        setAmbulanceError('Unable to load the ambulance record. Please check the referral and your session.');
        setAmbulanceLoading(false);
        return;
      }
      setAmbulanceLoading(true);
      setAmbulanceError('');
      try {
        const record = await getAmbulanceMissionByReferral(accessToken, entityId, referral.id, controller.signal);
        if (!controller.signal.aborted) setMission(record);
      } catch (requestError) {
        if (!controller.signal.aborted && !(axios.isAxiosError(requestError) && requestError.response?.status === 404)) {
          setAmbulanceError('Unable to load the ambulance record. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) setAmbulanceLoading(false);
      }
    };
    fetchAmbulanceRecord();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, ambulanceRefreshCount]);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchBundles = async () => {
      if (!accessToken || !entityId) {
        setBundles([]);
        setError('Unable to load bundles. Please check your session.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      setBundles([]);
      try {
        const response = await getEmergencyBundles(accessToken, entityId, controller.signal);
        if (!controller.signal.aborted) {
          setBundles(response.filter(bundle => bundle.is_active && !bundle.is_deleted).sort((a, b) => a.display_order - b.display_order));
        }
      } catch {
        if (!controller.signal.aborted) setError('Unable to load bundles. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchBundles();
    return () => controller.abort();
  }, [accessToken, entityId, refreshCount]);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchMedicationOrders = async () => {
      setMedicationOrders([]);
      if (!accessToken || !entityId || !referral.id) {
        setMedicationsError('Unable to load medication orders. Please check the referral and your session.');
        setMedicationsLoading(false);
        return;
      }
      setMedicationsLoading(true);
      setMedicationsError('');
      try {
        const orders = await getEmergencyOrderItems(accessToken, entityId, referral.id, 'MEDICATION', controller.signal);
        if (!controller.signal.aborted) setMedicationOrders(orders);
      } catch {
        if (!controller.signal.aborted) setMedicationsError('Unable to load medication orders. Please try again.');
      } finally {
        if (!controller.signal.aborted) setMedicationsLoading(false);
      }
    };
    fetchMedicationOrders();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, medicationsRefreshCount]);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchPharmacyStatus = async () => {
      setPharmacyStatus(null);
      if (!accessToken || !entityId || !referral.id) {
        setPharmacyError('Unable to load pharmacy status. Please check the referral and your session.');
        setPharmacyLoading(false);
        return;
      }
      setPharmacyLoading(true);
      setPharmacyError('');
      try {
        const response = await getEmergencyPharmacyStatus(accessToken, entityId, referral.id, controller.signal);
        if (!controller.signal.aborted) setPharmacyStatus(response);
      } catch {
        if (!controller.signal.aborted) setPharmacyError('Unable to load pharmacy status. Please try again.');
      } finally {
        if (!controller.signal.aborted) setPharmacyLoading(false);
      }
    };
    fetchPharmacyStatus();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, pharmacyRefreshCount]);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchOrderHistory = async () => {
      setOrderHistory([]);
      if (!accessToken || !entityId || !referral.id) {
        setHistoryError('Unable to load order history. Please check the referral and your session.');
        setHistoryLoading(false);
        return;
      }
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const orders = await getEmergencyCpoeOrders(accessToken, entityId, referral.id, controller.signal);
        if (!controller.signal.aborted) setOrderHistory(orders);
      } catch {
        if (!controller.signal.aborted) setHistoryError('Unable to load order history. Please try again.');
      } finally {
        if (!controller.signal.aborted) setHistoryLoading(false);
      }
    };
    fetchOrderHistory();
    return () => controller.abort();
  }, [accessToken, entityId, referral.id, historyRefreshCount]);

  const formatOrderDate = (value: string | null) => {
    if (!value) return 'Not available';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-GB');
  };

  return (
    <View style={styles.screen}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to emergency referrals">
          <ArrowLeft size={18} color="#21476B" />
          <Text style={styles.backText}>Back to referrals</Text>
        </TouchableOpacity>

        <View style={styles.patientActions}>
          <TouchableOpacity style={styles.transferButton} onPress={() => setShowTransferPatient(true)} disabled={transferred} accessibilityRole="button" accessibilityState={{disabled: transferred}}>
            <Text style={styles.transferButtonText}>Transfer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dischargeButton} onPress={() => setShowDischargePatient(true)} disabled={discharged} accessibilityRole="button" accessibilityState={{disabled: discharged}}>
            <Text style={styles.transferButtonText}>Discharge</Text>
          </TouchableOpacity>
        </View>

        {/* Selected referral details */}
        <View style={styles.patientCard}>
          <Text style={styles.patientName}>{referral.patient_name || 'Patient name unavailable'}</Text>
          <View style={styles.patientDetails}>
            <Text style={styles.detailBadge}>{referral.gender || 'Gender unavailable'}{referral.age ? ` · ${referral.age}` : ''}</Text>
            <Text style={styles.detailBadge}>{referral.uhid || 'UHID unavailable'}</Text>
            {!!referral.triage_level && <Text style={styles.triageBadge}>{referral.triage_level}</Text>}
          </View>
          <Text style={styles.referralText}>Referral: {referral.referral_no}</Text>
          <Text style={styles.referralText}>Status: {referral.status || 'Not available'}</Text>
        </View>

        {/* Emergency referral vitals */}
        <View style={styles.section}>
          <View style={styles.vitalsSummaryHeader}>
            <HeartPulse size={19} color="#3478EA" />
            <Text style={styles.vitalsSummaryTitle}>Vitals</Text>
            <TouchableOpacity onPress={() => setVitalsRefreshCount(count => count + 1)} disabled={vitalsLoading} accessibilityRole="button" accessibilityLabel="Refresh vitals" accessibilityState={{disabled: vitalsLoading}}>
              <Text style={styles.vitalsRefresh}>Refresh</Text>
            </TouchableOpacity>
          </View>
          {vitalsLoading && <ActivityIndicator color="#145C98" style={styles.notice} />}
          {!!vitalsError && <Text style={styles.vitalsSummaryNotice}>{vitalsError}</Text>}
          {!vitalsLoading && !vitalsError && !latestVital && <Text style={styles.vitalsSummaryNotice}>No vitals recorded for this referral.</Text>}
          {!vitalsLoading && !vitalsError && latestVital && latestVital.emergency_referral_id === referral.id && latestVital.entity_id === entityId && <>
          <Text style={styles.vitalsSummaryNotice}>Last recorded {formatOrderDate(latestVital.recorded_at)}</Text>
          <View style={styles.vitalsSummaryGrid}>
            {[
              {label: 'BP', value: latestVital.bp_systolic != null && latestVital.bp_diastolic != null ? `${latestVital.bp_systolic}/${latestVital.bp_diastolic}` : '—', unit: 'mmHg', color: '#F87171'},
              {label: 'HR', value: latestVital.heart_rate ?? '—', unit: 'bpm', color: '#EC4899'},
              {label: 'RR', value: latestVital.respiratory_rate ?? '—', unit: '/min', color: '#38BDF8'},
              {label: 'TEMP', value: latestVital.temperature ?? '—', unit: '°C', color: '#F59E0B'},
              {label: 'SPO2', value: latestVital.spo2 ?? '—', unit: '%', color: '#10B981'},
            ].map(vital => (
              <View key={vital.label} style={[styles.vitalsSummaryItem, {borderBottomColor: vital.color}]}>
                <Text style={styles.vitalsSummaryLabel}>{vital.label}</Text>
                <Text style={styles.vitalsSummaryValue}>{vital.value} <Text style={styles.vitalsSummaryUnit}>{vital.unit}</Text></Text>
              </View>
            ))}
          </View>
          {!!latestVital.spo2_on && <Text style={styles.vitalsSummaryNotice}>SpO₂ on: {latestVital.spo2_on}</Text>}
          </>}
        </View>

        {/* Order tabs */}
        <View style={styles.section}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBar}>
            <TouchableOpacity style={[styles.tab, selectedTab === 'medication' && styles.selectedTab]} onPress={() => setSelectedTab('medication')} accessibilityRole="tab" accessibilityState={{selected: selectedTab === 'medication'}}>
              <Text style={[styles.tabText, selectedTab === 'medication' && styles.selectedTabText]}>Medication</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, selectedTab === 'diagnostics' && styles.selectedTab]} onPress={() => setSelectedTab('diagnostics')} accessibilityRole="tab" accessibilityState={{selected: selectedTab === 'diagnostics'}}>
              <Text style={[styles.tabText, selectedTab === 'diagnostics' && styles.selectedTabText]}>Diagnostics</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, selectedTab === 'lab' && styles.selectedTab]} onPress={() => setSelectedTab('lab')} accessibilityRole="tab" accessibilityState={{selected: selectedTab === 'lab'}}>
              <Text style={[styles.tabText, selectedTab === 'lab' && styles.selectedTabText]}>Lab requisition</Text>
            </TouchableOpacity>
          </ScrollView>
          {selectedTab === 'diagnostics' && <DiagnosticTab referralId={referral.id} />}
          {selectedTab === 'lab' && <LabRequisitionTab referralId={referral.id} />}
          {selectedTab === 'medication' && <>
          {/* Emergency bundle selection */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}><ClipboardList size={20} color="#1769AA" /></View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.sectionTitle}>Emergency Bundles</Text>
              <Text style={styles.sectionSubtitle}>Medication</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.createBundleButton} onPress={() => setShowCreateBundle(true)} accessibilityRole="button"><Text style={styles.createBundleText}>+ Create Bundle</Text></TouchableOpacity>
          {loading && <ActivityIndicator color="#145C98" style={styles.notice} />}
          {!!error && <View><Text style={styles.notice}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(current => current + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
          {!loading && !error && bundles.length === 0 && <Text style={styles.notice}>No emergency bundles found.</Text>}
          {!loading && !error && bundles.map(bundle => (
            <TouchableOpacity key={bundle.id} style={[styles.bundleCard, {backgroundColor: bundle.color || '#3478EA'}]} onPress={() => setSelectedBundle(bundle)} accessibilityRole="button" accessibilityLabel={`Open ${bundle.name}`}>
              <Text style={styles.bundleName}>{bundle.name}</Text>
              {!!bundle.description && <Text style={styles.bundleDescription}>{bundle.description}</Text>}
              <Text style={styles.bundleDescription}>{Array.isArray(bundle.items) ? `${bundle.items.filter(item => item.is_active && !item.is_deleted).length} pre-filled orders` : 'Order count unavailable'}</Text>
              <Text style={styles.bundleDescription}>Apply Bundle</Text>
            </TouchableOpacity>
          ))}
          {/* Medication orders for the selected referral */}
          <Text style={styles.ordersTitle}>Medication Orders{!medicationsLoading && !medicationsError ? ` (${medicationOrders.length})` : ''}</Text>
          {medicationsLoading && <ActivityIndicator color="#145C98" style={styles.notice} />}
          {!!medicationsError && <View><Text style={styles.notice}>{medicationsError}</Text><TouchableOpacity onPress={() => setMedicationsRefreshCount(current => current + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
          {!medicationsLoading && !medicationsError && medicationOrders.length === 0 && <Text style={styles.notice}>No medication orders found.</Text>}
          {!medicationsLoading && !medicationsError && medicationOrders.map(order => (
            <View key={order.id} style={styles.orderCard}>
              <Text style={styles.orderName}>{order.item_name || 'Medication name unavailable'}</Text>
              <Text style={styles.orderDetail}>Quantity: {order.quantity ?? 'Not available'}{order.unit ? ` ${order.unit}` : ''}{order.route ? ` · Route: ${order.route}` : ''}{order.priority ? ` · ${order.priority}` : ''}</Text>
              {!!order.instructions && <Text style={styles.orderInstructions}>{order.instructions}</Text>}
              <Text style={styles.orderStatus}>Status: {order.status || 'Not available'}</Text>
            </View>
          ))}
          <View style={styles.pharmacyCard}>
            <View style={styles.pharmacyHeader}>
              <Text style={styles.pharmacyTitle}>Pharmacy Status</Text>
              <TouchableOpacity onPress={() => setPharmacyRefreshCount(current => current + 1)} disabled={pharmacyLoading} accessibilityRole="button" accessibilityLabel="Refresh pharmacy status" accessibilityState={{disabled: pharmacyLoading}}><Text style={styles.retry}>Refresh</Text></TouchableOpacity>
            </View>
            {pharmacyLoading && <ActivityIndicator color="#087C78" style={styles.notice} />}
            {!!pharmacyError && <Text style={styles.pharmacyText}>{pharmacyError}</Text>}
            {!pharmacyLoading && !pharmacyError && !!pharmacyStatus && <>
              <Text style={styles.pharmacyText}>Orders from the last {pharmacyStatus.order_days} days.</Text>
              {pharmacyStatus.items.length === 0 && <Text style={styles.pharmacyText}>No pharmacy requests found.</Text>}
              {pharmacyStatus.items.map(item => (
                <View key={item.request_id} style={styles.pharmacyItem}>
                  <Text style={styles.orderName}>{item.medicine_name || 'Medicine unavailable'}</Text>
                  {!!item.brand_name && <Text style={styles.pharmacyText}>{item.brand_name}{item.generic_name ? ` · ${item.generic_name}` : ''}</Text>}
                  <Text style={styles.pharmacyText}>Order: {item.order_no || 'Not available'} · {formatOrderDate(item.requested_at)}</Text>
                  <Text style={styles.pharmacyText}>Status: {item.status || 'Not available'}</Text>
                  <Text style={styles.pharmacyText}>Ordered: {item.ordered_qty ?? 'Not available'} · Issued: {item.issued_qty ?? 'Not available'} · Returned: {item.returned_qty ?? 'Not available'}</Text>
                  {item.batches?.map((batch, index) => <Text key={`${batch.batch_no}-${index}`} style={styles.pharmacyText}>Batch: {batch.batch_no || 'Not available'} · Quantity: {batch.qty ?? 'Not available'}</Text>)}
                  {!!item.issued_at && <Text style={styles.pharmacyText}>Issued by: {item.dispensed_by || 'Not available'} · {formatOrderDate(item.issued_at)}</Text>}
                </View>
              ))}
            </>}
          </View>
          </>}
        </View>
        {selectedTab === 'medication' && <>
        {/* Transmitted orders for the selected referral */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}><ClipboardList size={20} color="#1769AA" /></View>
            <Text style={[styles.sectionTitle, styles.sectionTitleContainer]}>Transmitted Order History</Text>
            {!historyLoading && !historyError && <Text style={styles.historyCount}>{orderHistory.length}</Text>}
          </View>
          {historyLoading && <ActivityIndicator color="#145C98" style={styles.notice} />}
          {!!historyError && <View><Text style={styles.notice}>{historyError}</Text><TouchableOpacity onPress={() => setHistoryRefreshCount(current => current + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
          {!historyLoading && !historyError && orderHistory.length === 0 && <Text style={styles.notice}>No transmitted orders found.</Text>}
          {!historyLoading && !historyError && orderHistory.map(order => (
            <View key={order.id} style={styles.orderCard}>
              <Text style={styles.orderName}>{order.order_no || 'Order number unavailable'}</Text>
              <Text style={styles.orderDetail}>{formatOrderDate(order.ordered_at)} · {order.ordered_by_name || 'Doctor unavailable'} · {Array.isArray(order.items) ? `${order.items.length} items` : 'Item count unavailable'}</Text>
              <Text style={styles.orderStatus}>Status: {order.status || 'Not available'}</Text>
            </View>
          ))}
        </View>
        {/* Pre-hospital ambulance record for the selected referral */}
    <View style={styles.ambulanceSection}>
      <View style={styles.ambulanceHeader}>
        <View style={styles.ambulanceIcon}><Ambulance size={20} color="#1769AA" /></View>
        <Text style={styles.ambulanceTitle}>Pre-Hospital Ambulance Record</Text>
        {!!mission?.triage && <Text style={styles.ambulanceTriage}>{mission.triage}</Text>}
      </View>
      {ambulanceLoading && <ActivityIndicator color="#145C98" style={styles.ambulanceNotice} />}
      {!!ambulanceError && <View><Text style={styles.ambulanceNotice}>{ambulanceError}</Text><TouchableOpacity onPress={() => setAmbulanceRefreshCount(count => count + 1)} accessibilityRole="button"><Text style={styles.ambulanceRetry}>Retry</Text></TouchableOpacity></View>}
      {!ambulanceLoading && !ambulanceError && !mission && <Text style={styles.ambulanceNotice}>No ambulance record found for this referral.</Text>}
      {!ambulanceLoading && !ambulanceError && mission && <>
        {/* Mission details */}
        <View style={styles.ambulanceGrid}>
          {[
            ['Ambulance', [mission.unit?.name, mission.unit?.type, mission.unit?.registration].filter(Boolean).join(' · ')],
            ['Paramedic', mission.paramedic], ['Incident', mission.location], ['Call nature', mission.nature],
            ['Dispatched', formatOrderDate(mission.dispatched_at)], ['Arrived', formatOrderDate(mission.arrived_at)], ['Bay', mission.bay?.name],
          ].map(([label, value]) => <View key={label} style={styles.ambulanceDetail}><Text style={styles.ambulanceLabel}>{label}</Text><Text style={styles.ambulanceValue}>{value || 'Not available'}</Text></View>)}
        </View>
        {/* MIST and SBAR handover information */}
        <View style={styles.ambulancePanel}><Text style={styles.ambulancePanelTitle}>MIST</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Mechanism: </Text>{mission.mechanism || 'Not available'}</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Injuries: </Text>{mission.injury || 'Not available'}</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Signs: </Text>See vitals in transit below.</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Treatment: </Text>See treatments below.</Text>
        </View>
        <View style={styles.ambulancePanel}><Text style={styles.ambulancePanelTitle}>SBAR</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Situation: </Text>{[mission.age != null ? `${mission.age} years` : null, mission.gender, mission.triage, mission.nature].filter(Boolean).join(' · ') || 'Not available'}</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Background: </Text>History: {mission.history || 'Not available'}. Allergies: {mission.allergies || 'Not available'}.</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Assessment: </Text>See vitals in transit below.</Text>
          <Text style={styles.ambulanceLine}><Text style={styles.ambulanceBold}>Recommendation: </Text>{mission.recommendation || 'Not available'}</Text>
        </View>
        {/* Transit observations and treatments */}
{/* Vitals in Transit */}
<View style={styles.transitSectionHeader}>
  <View style={styles.transitSectionIcon}>
    <HeartPulse size={20} color="#1769AA" />
  </View>

  <Text style={styles.transitSectionTitle}>
    Vitals in Transit
  </Text>

  <Text style={styles.transitCount}>
    {mission.vitals?.length ?? 0}
  </Text>
</View>

{!mission.vitals?.length && (
  <View style={styles.transitEmptyCard}>
    <HeartPulse size={30} color="#94A3B8" />
    <Text style={styles.transitEmptyText}>
      No vitals recorded.
    </Text>
  </View>
)}

{mission.vitals?.map(vital => (
  <View key={vital.id} style={styles.transitCard}>
    <View style={styles.transitDateRow}>
      <Clock size={14} color="#526D85" />

      <Text style={styles.transitDate}>
        {formatOrderDate(vital.recorded_at)}
      </Text>
    </View>

    <Text style={styles.transitPhase}>
      {vital.phase || 'Phase unavailable'}
    </Text>

    <View style={styles.vitalsGrid}>
      {[
        {
          label: 'Heart Rate',
          value: vital.hr ?? '—',
          icon: HeartPulse,
        },
        {
          label: 'Blood Pressure',
          value: `${vital.sbp ?? '—'}/${vital.dbp ?? '—'}`,
          icon: Activity,
        },
        {
          label: 'SpO₂',
          value:
            vital.spo2 != null ? `${vital.spo2}%` : '—',
          icon: Droplets,
        },
        {
          label: 'Respiratory Rate',
          value: vital.rr ?? '—',
          icon: Wind,
        },
        {
          label: 'EtCO₂',
          value: vital.etco2 ?? '—',
          icon: Wind,
        },
        {
          label: 'GCS',
          value: vital.gcs ?? '—',
          icon: Brain,
        },
        {
          label: 'Pain Score',
          value: vital.pain ?? '—',
          icon: Activity,
        },
        {
          label: 'Rhythm',
          value: vital.rhythm || 'Not available',
          icon: HeartPulse,
        },
      ].map(item => {
        const Icon = item.icon;

        return (
          <View key={item.label} style={styles.vitalItem}>
            <View style={styles.vitalLabelRow}>
              <Icon size={15} color="#1769AA" />

              <Text style={styles.vitalLabel}>
                {item.label}
              </Text>
            </View>

            <Text style={styles.vitalValue}>
              {item.value}
            </Text>
          </View>
        );
      })}
    </View>

    {!!vital.notes && (
      <View style={styles.transitNotesCard}>
        <Text style={styles.transitNotesLabel}>
          Notes
        </Text>

        <Text style={styles.transitNotesText}>
          {vital.notes}
        </Text>
      </View>
    )}
  </View>
))}

{/* Treatment Given */}
<View style={styles.transitSectionHeader}>
  <View style={styles.transitSectionIcon}>
    <Syringe size={20} color="#1769AA" />
  </View>

  <Text style={styles.transitSectionTitle}>
    Treatment Given
  </Text>

  <Text style={styles.transitCount}>
    {mission.procedures?.length ?? 0}
  </Text>
</View>

{!mission.procedures?.length && (
  <View style={styles.transitEmptyCard}>
    <Syringe size={30} color="#94A3B8" />

    <Text style={styles.transitEmptyText}>
      No treatments recorded.
    </Text>
  </View>
)}

{mission.procedures?.map(procedure => (
  <View key={procedure.id} style={styles.treatmentCard}>
    <View style={styles.treatmentHeader}>
      <View style={styles.treatmentIcon}>
        <Syringe size={21} color="#1769AA" />
      </View>

      <View style={styles.treatmentInfo}>
        <Text style={styles.treatmentName}>
          {procedure.name || 'Treatment unavailable'}
        </Text>

        <Text style={styles.treatmentDose}>
          Dose: {procedure.dose || 'Not available'}
        </Text>
      </View>
    </View>

    <View style={styles.transitDateRow}>
      <Clock size={14} color="#526D85" />

      <Text style={styles.transitDate}>
        {formatOrderDate(procedure.recorded_at)}
      </Text>
    </View>

    <View style={styles.treatmentDivider} />

    <View style={styles.treatmentDetails}>
      <View style={styles.treatmentDetailItem}>
        <View style={styles.vitalLabelRow}>
          <UserRound size={14} color="#1769AA" />

          <Text style={styles.treatmentLabel}>
            Performed by
          </Text>
        </View>

        <Text style={styles.treatmentValue}>
          {procedure.by || 'Not available'}
        </Text>
      </View>

      <View style={styles.treatmentDetailItem}>
        <View style={styles.vitalLabelRow}>
          <Activity size={14} color="#1769AA" />

          <Text style={styles.treatmentLabel}>
            Outcome
          </Text>
        </View>

        <Text style={styles.treatmentValue}>
          {procedure.outcome || 'Not available'}
        </Text>
      </View>
    </View>

    {!!procedure.notes && (
      <View style={styles.transitNotesCard}>
        <Text style={styles.transitNotesLabel}>
          Notes
        </Text>

        <Text style={styles.transitNotesText}>
          {procedure.notes}
        </Text>
      </View>
    )}
  </View>
))}
        <Text style={styles.ambulanceHeading}>SPECIAL PRECAUTIONS</Text><Text style={styles.ambulanceLine}>{mission.special_precautions || 'None recorded.'}</Text>
        <Text style={styles.ambulanceHeading}>PATIENT VALUABLES & BELONGINGS</Text><Text style={styles.ambulanceLine}>{mission.patient_valuables || 'None recorded.'}</Text>
        {!!mission.handover && <View style={styles.ambulanceHandover}><Text style={styles.ambulanceHandoverTitle}>HANDOVER</Text>
          <Text style={styles.ambulanceLine}>Signed by {mission.handover.signed_by || 'Not available'}{mission.handover.designation ? `, ${mission.handover.designation}` : ''} · {formatOrderDate(mission.handover.signed_at)}</Text>
          {!!mission.handover.remarks && <Text style={styles.ambulanceLine}>{mission.handover.remarks}</Text>}
          {!!mission.handover.signature && <Image source={{uri: mission.handover.signature}} style={styles.ambulanceSignature} resizeMode="contain" accessibilityLabel="Handover signature" />}
        </View>}
      </>}
    </View>
        </>}
      </ScrollView>
      <EmergencyBundleModal bundle={selectedBundle} referralId={referral.id} onClose={() => setSelectedBundle(null)} onSubmitted={() => {setSelectedBundle(null); setMedicationsRefreshCount(value => value + 1); setPharmacyRefreshCount(value => value + 1); setHistoryRefreshCount(value => value + 1);}} />
      {showTransferPatient && <TransferPatientModal referral={referral} onClose={() => setShowTransferPatient(false)} onTransferred={() => {setTransferred(true); setShowTransferPatient(false);}} />}
      {showDischargePatient && <DischargePatientModal referral={referral} onClose={() => setShowDischargePatient(false)} onDischarged={() => {setDischarged(true); setShowDischargePatient(false);}} />}
      {showCreateBundle && <CreateBundleModal visible onClose={() => setShowCreateBundle(false)} onCreated={() => {setShowCreateBundle(false); setRefreshCount(value => value + 1);}} />}
    </View>
  );
};

export default BundleScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  content: {padding: 16, paddingBottom: 28},
  backButton: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, paddingHorizontal: 14, paddingVertical: 11},
  backText: {color: '#21476B', fontWeight: '700', fontSize: 13},
  patientActions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 10},
  transferButton: {backgroundColor: '#2563EB', borderRadius: 9, paddingHorizontal: 16, paddingVertical: 11},
  dischargeButton: {backgroundColor: '#059669', borderRadius: 9, paddingHorizontal: 16, paddingVertical: 11},
  transferButtonText: {color: '#fff', fontWeight: '700', fontSize: 13},
  patientCard: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#F05A45', padding: 16, marginTop: 14},
  patientName: {fontSize: 20, fontWeight: '700', color: '#173B63'},
  patientDetails: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  detailBadge: {backgroundColor: '#EEF4FA', color: '#31516D', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '600'},
  triageBadge: {backgroundColor: '#FEE7E7', color: '#C93535', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '700'},
  referralText: {fontSize: 12, color: '#526D85', marginTop: 10},
  section: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', marginTop: 16, padding: 16},
  vitalsSummaryHeader: {flexDirection: 'row', alignItems: 'center', gap: 8},
  vitalsSummaryTitle: {flex: 1, fontSize: 16, fontWeight: '700', color: '#173B63'},
  vitalsRefresh: {fontSize: 12, fontWeight: '700', color: '#1769AA'},
  vitalsSummaryNotice: {fontSize: 12, color: '#71849A', marginTop: 6},
  vitalsSummaryGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  vitalsSummaryItem: {flexGrow: 1, flexBasis: '30%', alignItems: 'center', borderWidth: 1, borderColor: '#DFE8F1', borderBottomWidth: 3, borderRadius: 8, padding: 10},
  vitalsSummaryLabel: {fontSize: 10, fontWeight: '700', color: '#71849A'},
  vitalsSummaryValue: {fontSize: 15, fontWeight: '700', color: '#173B63', marginTop: 5},
  vitalsSummaryUnit: {fontSize: 10, fontWeight: '400', color: '#71849A'},
  tabBar: {flexDirection: 'row', gap: 8, marginBottom: 16},
  tab: {paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F2F6FA'},
  selectedTab: {backgroundColor: '#1769AA'},
  tabText: {fontSize: 12, fontWeight: '700', color: '#526D85'},
  selectedTabText: {color: '#fff'},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  sectionIcon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  sectionTitleContainer: {flex: 1},
  sectionTitle: {fontSize: 17, fontWeight: '700', color: '#173B63'},
  createBundleButton: {alignSelf: 'flex-end', backgroundColor: '#10B981', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, marginTop: 12},
  createBundleText: {color: '#fff', fontWeight: '700', fontSize: 12},
  sectionSubtitle: {fontSize: 12, color: '#71849A', marginTop: 2},
  notice: {fontSize: 12, color: '#71849A', marginTop: 14, marginBottom: 2},
  retry: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 8},
  bundleCard: {borderRadius: 12, padding: 18, marginTop: 12, minHeight: 92, justifyContent: 'center'},
  bundleName: {fontSize: 16, fontWeight: '700', color: '#fff'},
  bundleDescription: {fontSize: 12, color: '#fff', marginTop: 8},
  ordersTitle: {fontSize: 16, fontWeight: '700', color: '#173B63', marginTop: 24, marginBottom: 2},
  orderCard: {borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#3478EA', borderRadius: 8, padding: 14, marginTop: 10, backgroundColor: '#FAFCFE'},
  orderName: {fontSize: 14, fontWeight: '700', color: '#173B63'},
  orderDetail: {fontSize: 12, color: '#526D85', marginTop: 6},
  orderInstructions: {fontSize: 12, color: '#31516D', marginTop: 8},
  orderStatus: {fontSize: 12, fontWeight: '700', color: '#31516D', marginTop: 8},
  pharmacyCard: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, padding: 16, marginTop: 16},
  pharmacyHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  pharmacyItem: {borderTopWidth: 1, borderTopColor: '#DFE8F1', marginTop: 12, paddingTop: 12},
  historyCount: {backgroundColor: '#EAF3FC', color: '#1769AA', fontSize: 12, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12},
  pharmacyTitle: {fontSize: 15, fontWeight: '700', color: '#087C78'},
  pharmacyText: {fontSize: 12, color: '#71849A', marginTop: 8},

  ambulanceSection: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', marginTop: 16, padding: 16},
  ambulanceHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  ambulanceIcon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  ambulanceTitle: {flex: 1, fontSize: 17, fontWeight: '700', color: '#173B63'},
  ambulanceTriage: {color: '#C93535', backgroundColor: '#FEE7E7', overflow: 'hidden', padding: 6, borderRadius: 8, fontSize: 12, fontWeight: '700'},
  ambulanceNotice: {fontSize: 12, color: '#71849A', marginTop: 14},
  ambulanceRetry: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 8},
  ambulanceGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  ambulanceDetail: {minWidth: '46%', flexGrow: 1, flexBasis: '46%', backgroundColor: '#F5F8FB', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 10},
  ambulanceLabel: {fontSize: 11, color: '#71849A', fontWeight: '600'},
  ambulanceValue: {fontSize: 13, color: '#173B63', fontWeight: '600', marginTop: 4},
  ambulancePanel: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 12, marginTop: 12},
  ambulancePanelTitle: {fontSize: 13, color: '#1769AA', fontWeight: '700'},
  ambulanceLine: {fontSize: 12, color: '#526D85', marginTop: 6, lineHeight: 18},
  ambulanceBold: {fontSize: 12, color: '#173B63', fontWeight: '700'},
  ambulanceHeading: {fontSize: 12, color: '#526D85', fontWeight: '700', marginTop: 18},
  ambulanceRecord: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 12, marginTop: 8},
  ambulanceHandover: {backgroundColor: '#EFFBF2', borderWidth: 1, borderColor: '#BDE9C9', borderRadius: 8, padding: 12, marginTop: 16},
  ambulanceHandoverTitle: {fontSize: 12, color: '#258146', fontWeight: '700'},
  ambulanceSignature: {width: 150, height: 54, backgroundColor: '#fff', marginTop: 8, borderRadius: 4},
  transitSectionHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
  marginTop: 22,
  marginBottom: 12,
},
transitSectionIcon: {
  width: 36,
  height: 36,
  borderRadius: 9,
  backgroundColor: '#EAF3FC',
  alignItems: 'center',
  justifyContent: 'center',
},
transitSectionTitle: {
  flex: 1,
  fontSize: 15,
  fontWeight: '700',
  color: '#173B63',
},
transitCount: {
  fontSize: 12,
  fontWeight: '700',
  color: '#1769AA',
  backgroundColor: '#EAF3FC',
  paddingHorizontal: 10,
  paddingVertical: 5,
  borderRadius: 8,
  overflow: 'hidden',
},
transitCard: {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#DFE8F1',
  borderRadius: 12,
  padding: 12,
  marginBottom: 10,
},
transitDateRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
},
transitDate: {
  flex: 1,
  fontSize: 12,
  color: '#526D85',
},
transitPhase: {
  alignSelf: 'flex-start',
  backgroundColor: '#EAF3FC',
  color: '#1769AA',
  fontSize: 12,
  fontWeight: '600',
  paddingHorizontal: 10,
  paddingVertical: 5,
  borderRadius: 6,
  overflow: 'hidden',
  marginTop: 10,
},
vitalsGrid: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  rowGap: 8,
  marginTop: 12,
},
vitalItem: {
  width: '48.5%',
  backgroundColor: '#F5F8FB',
  borderWidth: 1,
  borderColor: '#E5EDF5',
  borderRadius: 9,
  padding: 10,
  minHeight: 76,
  justifyContent: 'center',
},
vitalLabelRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 5,
},
vitalLabel: {
  flex: 1,
  fontSize: 11,
  fontWeight: '700',
  color: '#647B91',
},
vitalValue: {
  fontSize: 13,
  color: '#233C57',
  marginTop: 8,
},
transitNotesCard: {
  backgroundColor: '#F5F8FB',
  borderRadius: 8,
  padding: 10,
  marginTop: 12,
},
transitNotesLabel: {
  fontSize: 12,
  fontWeight: '700',
  color: '#526D85',
},
transitNotesText: {
  fontSize: 13,
  color: '#173B63',
  lineHeight: 19,
  marginTop: 4,
},
transitEmptyCard: {
  backgroundColor: '#F5F8FB',
  borderWidth: 1,
  borderColor: '#DFE8F1',
  borderRadius: 10,
  padding: 22,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
},
transitEmptyText: {
  fontSize: 13,
  color: '#71849A',
  textAlign: 'center',
},
treatmentCard: {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#DFE8F1',
  borderRadius: 12,
  padding: 12,
  marginBottom: 10,
},
treatmentHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
  marginBottom: 12,
},
treatmentIcon: {
  width: 42,
  height: 42,
  backgroundColor: '#EAF3FC',
  borderRadius: 10,
  alignItems: 'center',
  justifyContent: 'center',
},
treatmentInfo: {
  flex: 1,
},
treatmentName: {
  fontSize: 14,
  fontWeight: '700',
  color: '#173B63',
},
treatmentDose: {
  fontSize: 12,
  color: '#526D85',
  marginTop: 4,
},
treatmentDivider: {
  height: 1,
  backgroundColor: '#DFE8F1',
  marginVertical: 12,
},
treatmentDetails: {
  flexDirection: 'row',
  gap: 12,
},
treatmentDetailItem: {
  flex: 1,
  backgroundColor: '#F5F8FB',
  borderRadius: 8,
  padding: 10,
},
treatmentLabel: {
  flex: 1,
  fontSize: 11,
  color: '#647B91',
  fontWeight: '700',
},
treatmentValue: {
  fontSize: 13,
  color: '#233C57',
  marginTop: 6,
},
});
