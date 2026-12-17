import React from 'react';
import {ActivityIndicator, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ClipboardList} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {getEmergencyOrderItems} from '../../../network/api';
import type {EmergencyOrderItem} from '../../../network/api';
import type {RootState} from '../../../store/store';

interface LabRequisitionTabProps {
  referralId: number;
}

const LabRequisitionTab = ({referralId}: LabRequisitionTabProps) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [orders, setOrders] = React.useState<EmergencyOrderItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [refreshCount, setRefreshCount] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchLabRequisitions = async () => {
      setOrders([]);
      if (!accessToken || !entityId || !referralId) {
        setError('Unable to load lab requisitions. Please check the referral and your session.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const response = await getEmergencyOrderItems(accessToken, entityId, referralId, 'DIAGNOSTIC', controller.signal);
        if (!controller.signal.aborted) setOrders(response);
      } catch {
        if (!controller.signal.aborted) setError('Unable to load lab requisitions. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchLabRequisitions();
    return () => controller.abort();
  }, [accessToken, entityId, referralId, refreshCount]);

  return (
    <View>
      {/* Lab requisitions */}
      <View style={styles.header}>
        <View style={styles.icon}><ClipboardList size={20} color="#1769AA" /></View>
        <Text style={styles.title}>Lab Requisitions{!loading && !error ? ` (${orders.length})` : ''}</Text>
      </View>
      {loading && <ActivityIndicator color="#145C98" style={styles.emptyText} />}
      {!!error && <View><Text style={styles.emptyText}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(value => value + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
      {!loading && !error && orders.length === 0 && <Text style={styles.emptyText}>No lab requisitions found.</Text>}
      {!loading && !error && orders.map(order => {
        const completed = order.status?.toUpperCase() === 'COMPLETED';
        const details = [order.priority || (order.is_stat ? 'STAT' : null), order.laboratory?.sample_type].filter(Boolean).join(' · ');
        return (
          <View key={order.id} style={[styles.orderCard, completed && styles.completedCard]}>
            <View style={styles.orderInfo}>
              <Text style={styles.orderName}>{order.item_name?.trim() || order.laboratory?.test_name?.trim() || 'Lab test unavailable'}</Text>
              {!!details && <Text style={styles.orderDetails}>{details}</Text>}
              {!!order.instructions && <Text style={styles.test}>{order.instructions}</Text>}
            </View>
            <Text style={[styles.status, completed && styles.completedStatus]}>{order.status || 'Status unavailable'}</Text>
          </View>
        );
      })}
    </View>
  );
};

export default LabRequisitionTab;

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#DFE8F1', paddingBottom: 12},
  icon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  emptyText: {fontSize: 12, color: '#71849A', marginTop: 14},
  retry: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 8},
  orderCard: {flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#F05252', borderRadius: 8, padding: 14, marginTop: 10},
  completedCard: {borderLeftColor: '#20A85A'},
  orderInfo: {flex: 1},
  orderName: {fontSize: 14, fontWeight: '700', color: '#173B63'},
  orderDetails: {fontSize: 12, color: '#71849A', marginTop: 6},
  test: {alignSelf: 'flex-start', fontSize: 12, color: '#526D85', backgroundColor: '#F5F8FB', overflow: 'hidden', padding: 6, borderRadius: 5, marginTop: 8},
  status: {fontSize: 10, fontWeight: '700', color: '#B73535', backgroundColor: '#FDE5E5', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12},
  completedStatus: {color: '#258146', backgroundColor: '#E1F8E9'},
});
