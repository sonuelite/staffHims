import React from 'react';
import {ActivityIndicator, Alert, PermissionsAndroid, Platform, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ClipboardList} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import ReactNativeBlobUtil from 'react-native-blob-util';
import FileViewer from 'react-native-file-viewer';
import {downloadEmergencyRadiologyReport, getEmergencyOrderItems} from '../../../network/api';
import type {EmergencyOrderItem} from '../../../network/api';
import type {RootState} from '../../../store/store';

interface DiagnosticTabProps {
  referralId: number;
}

const DiagnosticTab = ({referralId}: DiagnosticTabProps) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [orders, setOrders] = React.useState<EmergencyOrderItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [refreshCount, setRefreshCount] = React.useState(0);

  const [openingReportId, setOpeningReportId] = React.useState<number | null>(null);
  const [reportAction, setReportAction] = React.useState<'open' | 'download' | null>(null);
  const reportRequest = React.useRef<ReturnType<typeof downloadEmergencyRadiologyReport> | null>(null);
  const reportBusy = React.useRef(false);
  const reportSession = React.useRef(0);

  React.useEffect(() => {
    const controller = new AbortController();
    const fetchRadiologyOrders = async () => {
      setOrders([]);
      if (!accessToken || !entityId || !referralId) {
        setError('Unable to load radiology orders. Please check the referral and your session.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const response = await getEmergencyOrderItems(accessToken, entityId, referralId, 'RADIOLOGY', controller.signal);
        if (!controller.signal.aborted) setOrders(response);
      } catch {
        if (!controller.signal.aborted) setError('Unable to load radiology orders. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchRadiologyOrders();
    return () => controller.abort();
  }, [accessToken, entityId, referralId, refreshCount]);

  React.useEffect(() => {
    setOpeningReportId(null);
    return () => {
      reportSession.current += 1;
      reportRequest.current?.cancel(() => {});
    };
  }, [accessToken, entityId, referralId]);

  const handleRadiologyReport = async (order: EmergencyOrderItem, action: 'open' | 'download') => {
    if (reportBusy.current) return;
    if (!accessToken || !entityId || !order.reference_id) {
      Alert.alert('Report unavailable', 'The report reference or session is unavailable.');
      return;
    }
    reportBusy.current = true;
    const session = reportSession.current;
    setOpeningReportId(order.id);
    setReportAction(action);
    const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/radiology-report-${Date.now()}.pdf`;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let openingViewer = false;
    let savingReport = false;
    try {
      if (action === 'download' && Platform.OS === 'android' && Number(Platform.Version) < 29) {
        const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
        if (permission !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('Storage permission is required to save the report.');
        if (session !== reportSession.current) throw new Error('Report request cancelled');
      }
      const request = downloadEmergencyRadiologyReport(accessToken, entityId, order.reference_id, path);
      reportRequest.current = request;
      const response = await Promise.race([
        request,
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => {
            reject(new Error('Report download timed out. Please try again.'));
            request.cancel().catch(() => {});
          }, 30000);
        }),
      ]);
      clearTimeout(timeout);
      if (session !== reportSession.current) throw new Error('Report request cancelled');
      const contentType = Object.entries(response.info().headers).find(([key]) => key.toLowerCase() === 'content-type')?.[1];
      if (response.info().status !== 200 || !String(contentType).toLowerCase().includes('application/pdf')) {
        throw new Error(`The server could not provide a PDF report (status ${response.info().status}).`);
      }
      if (action === 'download') {
        savingReport = true;
        const fileName = `radiology-report-${Date.now()}.pdf`;
        if (Platform.OS === 'android') {
          await ReactNativeBlobUtil.media.copyToMediaStore({name: fileName, mime: 'application/pdf', parentFolder: 'staffHims'}, 'Download', path);
        } else {
          await ReactNativeBlobUtil.fs.cp(path, `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${fileName}`);
        }
        ReactNativeBlobUtil.fs.unlink(path).catch(() => {});
        if (session === reportSession.current) Alert.alert('Report downloaded', Platform.OS === 'android' ? 'Saved in Downloads/staffHims.' : 'Saved in Files under On My iPhone > staffHims.');
        return;
      }
      openingViewer = true;
      await Promise.race([
        FileViewer.open(path, {onDismiss: () => { ReactNativeBlobUtil.fs.unlink(path).catch(() => {}); }}),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error('The PDF viewer did not respond. Please check that a PDF viewer is installed.')), 15000);
        }),
      ]);
    } catch (reportError) {
      if (!openingViewer || !(reportError instanceof Error && reportError.message.startsWith('The PDF viewer'))) {
        ReactNativeBlobUtil.fs.unlink(path).catch(() => {});
      }
      if (session === reportSession.current) {
        const message = reportError instanceof Error && (reportError.message.startsWith('Report download timed out') || reportError.message.startsWith('The server') || reportError.message.startsWith('The PDF viewer') || reportError.message.startsWith('Storage permission'))
          ? reportError.message
          : openingViewer ? 'Could not open the PDF. Please check that a PDF viewer is installed.' : savingReport ? 'Could not save the report to your device.' : 'Could not download the report. Please check your connection and try again.';
        Alert.alert(action === 'open' ? 'Unable to open report' : 'Unable to download report', message);
      }
    } finally {
      clearTimeout(timeout);
      reportRequest.current = null;
      reportBusy.current = false;
      if (session === reportSession.current) {
        setOpeningReportId(null);
        setReportAction(null);
      }
    }
  };

  return (
    <View>
      {/* Radiology orders */}
      <View style={styles.header}>
        <View style={styles.icon}><ClipboardList size={20} color="#1769AA" /></View>
        <Text style={styles.title}>Radiology Orders{!loading && !error ? ` (${orders.length})` : ''}</Text>
      </View>
      {loading && <ActivityIndicator color="#145C98" style={styles.emptyText} />}
      {!!error && <View><Text style={styles.emptyText}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(value => value + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
      {!loading && !error && orders.length === 0 && <Text style={styles.emptyText}>No radiology orders found.</Text>}
      {!loading && !error && orders.map(order => {
        const completed = order.status?.toUpperCase() === 'COMPLETED';
        const details = [order.priority || (order.is_stat ? 'STAT' : null), order.radiology?.body_part].filter(Boolean).join(' · ');
        return (
          <View key={order.id} style={[styles.orderCard, completed && styles.completedCard]}>
            <View style={styles.orderInfo}>
              <Text style={styles.orderName}>{order.item_name?.trim() || order.radiology?.test_name?.trim() || 'Radiology test unavailable'}</Text>
              {!!details && <Text style={styles.orderDetails}>{details}</Text>}
              {!!order.instructions && <Text style={styles.test}>{order.instructions}</Text>}
              {completed && <>
                <TouchableOpacity onPress={() => handleRadiologyReport(order, 'open')} disabled={openingReportId !== null} accessibilityRole="button" accessibilityState={{disabled: openingReportId !== null, busy: openingReportId === order.id && reportAction === 'open'}}><Text style={styles.reportLink}>{openingReportId === order.id && reportAction === 'open' ? 'Opening report...' : 'Open report'}</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleRadiologyReport(order, 'download')} disabled={openingReportId !== null} accessibilityRole="button" accessibilityState={{disabled: openingReportId !== null, busy: openingReportId === order.id && reportAction === 'download'}}><Text style={styles.reportLink}>{openingReportId === order.id && reportAction === 'download' ? 'Downloading report...' : 'Download report'}</Text></TouchableOpacity>
              </>}
            </View>
            <Text style={[styles.status, completed && styles.completedStatus]}>{order.status || 'Status unavailable'}</Text>
          </View>
        );
      })}
    </View>
  );
};

export default DiagnosticTab;

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#DFE8F1', paddingBottom: 12},
  icon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  emptyText: {fontSize: 12, color: '#71849A', marginTop: 14},
  retry: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 8},
  reportLink: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 10},
  orderCard: {flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#3478EA', borderRadius: 8, padding: 14, marginTop: 10},
  completedCard: {borderLeftColor: '#20A85A'},
  orderInfo: {flex: 1},
  orderName: {fontSize: 14, fontWeight: '700', color: '#173B63'},
  orderDetails: {fontSize: 12, color: '#71849A', marginTop: 6},
  test: {alignSelf: 'flex-start', fontSize: 12, color: '#526D85', backgroundColor: '#F5F8FB', overflow: 'hidden', padding: 6, borderRadius: 5, marginTop: 8},
  status: {fontSize: 10, fontWeight: '700', color: '#2457B3', backgroundColor: '#E1EDFF', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12},
  completedStatus: {color: '#258146', backgroundColor: '#E1F8E9'},
});
