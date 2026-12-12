import React from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ArrowLeft, ClipboardList} from 'lucide-react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';

import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';
import type {EmergencyStackParamList} from '../../../navigator/DoctorTabNavigator';
import {getEmergencyBundles, getEmergencyCpoeOrders, getEmergencyMedicationOrders, getEmergencyPharmacyStatus} from '../../../network/api';
import type {EmergencyBundle, EmergencyCpoeOrder, EmergencyMedicationOrder, EmergencyPharmacyStatus} from '../../../network/api';
import type {RootState} from '../../../store/store';

const BundleScreen = ({navigation, route}: NativeStackScreenProps<EmergencyStackParamList, 'Bundle'>) => {
  const {referral} = route.params;
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [bundles, setBundles] = React.useState<EmergencyBundle[]>([]);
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
        const orders = await getEmergencyMedicationOrders(accessToken, entityId, referral.id, controller.signal);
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
          <Text style={styles.unavailable}>Vitals and allergy information unavailable</Text>
        </View>

        {/* Emergency bundle selection */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}><ClipboardList size={20} color="#1769AA" /></View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.sectionTitle}>Emergency Bundles</Text>
              <Text style={styles.sectionSubtitle}>Medication</Text>
            </View>
          </View>
          {loading && <ActivityIndicator color="#145C98" style={styles.notice} />}
          {!!error && <View><Text style={styles.notice}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(current => current + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
          {!loading && !error && bundles.length === 0 && <Text style={styles.notice}>No emergency bundles found.</Text>}
          {!loading && !error && bundles.map(bundle => (
            <View key={bundle.id} style={[styles.bundleCard, {backgroundColor: bundle.color || '#3478EA'}]}>
              <Text style={styles.bundleName}>{bundle.name}</Text>
              {!!bundle.description && <Text style={styles.bundleDescription}>{bundle.description}</Text>}
              <Text style={styles.bundleDescription}>{Array.isArray(bundle.items) ? `${bundle.items.filter(item => item.is_active && !item.is_deleted).length} pre-filled orders` : 'Order count unavailable'}</Text>
            </View>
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
        </View>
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
      </ScrollView>
    </View>
  );
};

export default BundleScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  content: {padding: 16, paddingBottom: 28},
  backButton: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, paddingHorizontal: 14, paddingVertical: 11},
  backText: {color: '#21476B', fontWeight: '700', fontSize: 13},
  patientCard: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#F05A45', padding: 16, marginTop: 14},
  patientName: {fontSize: 20, fontWeight: '700', color: '#173B63'},
  patientDetails: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  detailBadge: {backgroundColor: '#EEF4FA', color: '#31516D', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '600'},
  triageBadge: {backgroundColor: '#FEE7E7', color: '#C93535', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '700'},
  referralText: {fontSize: 12, color: '#526D85', marginTop: 10},
  unavailable: {fontSize: 12, color: '#71849A', marginTop: 12},
  section: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', marginTop: 16, padding: 16},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  sectionIcon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  sectionTitleContainer: {flex: 1},
  sectionTitle: {fontSize: 17, fontWeight: '700', color: '#173B63'},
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
});
