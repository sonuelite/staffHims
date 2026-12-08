import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {ClipboardCheck, Package} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import {getDischargeAuditSignoff, getDischargeMedicineAudit, signDischargeAudit} from '../../../../network/api';
import SignatureModal from '../../../../components/signatureModal/SignatureModal';
import type {DischargeAuditSignoff, DischargeMedicineAudit} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {patient: Patient};

const formatAmount = (amount: number) => `₹${amount.toFixed(2)}`;

const ConsumableAuditTab = ({patient}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [audit, setAudit] = useState<DischargeMedicineAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [signoff, setSignoff] = useState<DischargeAuditSignoff | null>(null);
  const [signoffLoading, setSignoffLoading] = useState(true);
  const [signoffError, setSignoffError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signingUnconfirmed, setSigningUnconfirmed] = useState(false);
  const signingRef = useRef(false);
  let signoffDisabledReason = '';
  if (signing) signoffDisabledReason = 'Signing the audit...';
  else if (loading || signoffLoading) signoffDisabledReason = 'Loading audit and sign-off status...';
  else if (signingUnconfirmed) signoffDisabledReason = 'Sign-off status is unconfirmed. Refresh the audit before trying again.';
  else if (error || !audit) signoffDisabledReason = 'Load the audit successfully before signing. Use Refresh Audit to try again.';
  else if (signoffError || !signoff) signoffDisabledReason = 'Load the nurse sign-off status before signing. Use Refresh Audit to try again.';
  else if (signoff.is_signed) signoffDisabledReason = 'This audit has already been signed.';
  else if (signoff.can_sign !== true) signoffDisabledReason = 'The server does not currently permit this audit to be signed.';
  const signoffDisabled = !!signoffDisabledReason;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setAudit(null);
    if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
      setError('A valid session and patient admission are required.');
      setLoading(false);
      return () => controller.abort();
    }
    const fetchMedicineAudit = async () => {
      try {
        const result = await getDischargeMedicineAudit(accessToken, entityId, patient.ipd_admission_id, controller.signal);
        if (!controller.signal.aborted) setAudit(result);
      } catch {
        if (!controller.signal.aborted) setError('Unable to load the audit. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchMedicineAudit();
    return () => controller.abort();
  }, [accessToken, entityId, patient.ipd_admission_id, patient.patient_id, reloadCount]);

  useEffect(() => {
    const controller = new AbortController();
    setSignoff(null);
    setSignoffLoading(true);
    setSignoffError('');
    if (!accessToken || !entityId || !patient.ipd_admission_id || !patient.patient_id) {
      setSignoffLoading(false);
      setSignoffError('A valid session and patient admission are required.');
      return () => controller.abort();
    }
    const fetchAuditSignoff = async () => {
      try {
        const result = await getDischargeAuditSignoff(accessToken, entityId, patient.ipd_admission_id, controller.signal);
        if (!controller.signal.aborted) {
          setSignoff(result);
          setSigningUnconfirmed(false);
        }
      } catch {
        if (!controller.signal.aborted) setSignoffError('Unable to load nurse sign-off. Please refresh the audit.');
      } finally {
        if (!controller.signal.aborted) setSignoffLoading(false);
      }
    };
    fetchAuditSignoff();
    return () => controller.abort();
  }, [accessToken, entityId, patient.ipd_admission_id, patient.patient_id, reloadCount]);

  const handleSignOffAudit = () => {
    if (signingRef.current || loading || error || !audit || signoffLoading || signoffError || signingUnconfirmed || !signoff || signoff.is_signed || signoff.can_sign !== true) return;
    setShowSignatureModal(true);
  };

  const handleSaveSignature = async (signatureData: string) => {
    if (signingRef.current || loading || error || !audit || signoffLoading || signoffError || signingUnconfirmed || !signoff || signoff.is_signed || signoff.can_sign !== true || !accessToken || !entityId || !patient.ipd_admission_id) return;
    if (!signatureData.startsWith('data:image/png;base64,')) {
      Alert.alert('Invalid signature', 'Please draw your signature again.');
      return;
    }
    const payload = {ipd_admission_id: patient.ipd_admission_id, signature_data: signatureData, sign_remarks: remarks};
    signingRef.current = true;
    setSigning(true);
    setShowSignatureModal(false);
    try {
      const response = await signDischargeAudit(accessToken, entityId, payload);
      if (response.success !== true || response.data?.is_signed !== true) {
        throw new Error('Sign-off not confirmed');
      }
      setSignoff({...signoff, ...response.data, signature_data: response.data.signature_data || signatureData, can_sign: false});
      Alert.alert('Consumable audit', response.message || 'Audit signed off successfully.');
    } catch {
      setSigningUnconfirmed(true);
      Alert.alert('Sign-off status unconfirmed', 'Refresh the audit to check its signing status before trying again.');
    } finally {
      signingRef.current = false;
      setSigning(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* Audit heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><Package size={20} color="#6B46C1" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Consumable Audit</Text>
          <Text style={styles.muted}>Responsible: Assigned Nurse / Ward Store</Text>
        </View>
      </View>
      <Text style={styles.description}>Review medicines and consumables issued to this admission, including usage, returns and billing.</Text>
      {loading && <ActivityIndicator color="#126797" />}
      {!!error && <Text style={styles.errorText}>{error}</Text>}

      {/* Issued items */}
      {audit && <>
      <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.itemColumn]}>Medicine / Consumable</Text>
            <Text style={styles.headerText}>Source</Text>
            <Text style={styles.headerText}>Order status</Text>
            <Text style={styles.headerText}>Issued</Text>
            <Text style={styles.headerText}>Given / Used</Text>
            <Text style={styles.headerText}>Returned</Text>
            <Text style={styles.headerText}>Return pending</Text>
            <Text style={styles.headerText}>With ward</Text>
            <Text style={styles.headerText}>Receive pending</Text>
            <Text style={styles.headerText}>Unit price</Text>
            <Text style={styles.headerText}>Net amount</Text>
            <Text style={styles.headerText}>Status</Text>
            <Text style={styles.headerText}>Open value</Text>
          </View>
          {audit.rows.length === 0 && <Text style={styles.empty}>No audit items found.</Text>}
          {audit.rows.map((row, index) => <View key={`${row.source}-${index}`} style={styles.tableRow}>
            <Text style={[styles.cellText, styles.itemColumn]}>{row.name}</Text>
            <Text style={styles.cellText}>{row.source}</Text>
            <Text style={styles.cellText}>{row.order_status ?? '—'}</Text>
            <Text style={styles.cellText}>{row.issued}</Text>
            <Text style={styles.cellText}>{row.used}</Text>
            <Text style={styles.cellText}>{row.returned}</Text>
            <Text style={styles.cellText}>{row.return_pending}</Text>
            <Text style={styles.cellText}>{row.with_ward}</Text>
            <Text style={styles.cellText}>{row.receive_pending ?? '—'}</Text>
            <Text style={styles.cellText}>{formatAmount(row.unit_price)}</Text>
            <Text style={styles.cellText}>{formatAmount(row.net_amount)}</Text>
            <Text style={styles.cellText}>{row.status}</Text>
            <Text style={styles.cellText}>{formatAmount(row.open_value)}</Text>
          </View>)}
        </View>
      </ScrollView>

      {/* Charge summary */}
      <View style={styles.summaryGrid}>
        {[
          {label: 'Items', value: String(audit.summary.items)},
          {label: 'Reconciled', value: String(audit.summary.reconciled)},
          {label: 'With ward', value: String(audit.summary.with_ward_items)},
          {label: 'Return pending', value: String(audit.summary.return_pending_items)},
          {label: 'Receive pending', value: String(audit.summary.receive_pending_items)},
          {label: 'Pharmacy charged', value: formatAmount(audit.summary.pharmacy_charged)},
          {label: 'Returns credited', value: formatAmount(audit.summary.pharmacy_returned)},
          {label: 'Pharmacy on bill', value: formatAmount(audit.summary.pharmacy_net)},
          {label: 'Consumables charged', value: formatAmount(audit.summary.consumable_charged)},
          {label: 'Consumable returns credited', value: formatAmount(audit.summary.consumable_returned)},
          {label: 'Consumables on bill', value: formatAmount(audit.summary.consumable_net)},
        ].map(({label, value}) => (
          <View key={label} style={styles.summaryCard}>
            <Text style={styles.muted}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      <View style={styles.variance}>
        <Text style={styles.varianceText}>Open variance value</Text>
        <Text style={styles.varianceText}>{formatAmount(audit.summary.open_variance)}</Text>
      </View>
      </>}

      {/* Nurse sign-off */}
      <View style={styles.signatureCard}>
        <View style={styles.heading}>
          <ClipboardCheck size={20} color="#946200" />
          <View style={styles.headingText}>
            <Text style={styles.title}>Assigned Nurse Sign-off</Text>
            <Text style={styles.muted}>{signoff?.is_signed ? 'Audit signed' : 'Assigned nurse sign-off'}</Text>
          </View>
        </View>
        {signoffLoading && <ActivityIndicator color="#126797" />}
        {!!signoffError && <Text style={styles.errorText}>{signoffError}</Text>}
        {signoff && <>
          <Text style={styles.label}>Assigned Nurse</Text>
          <View style={styles.readOnly}><Text style={styles.body}>{signoff.assigned_nurse_name || 'Not available'}</Text></View>
          {!signoff.is_signed && <>
            <Text style={styles.label}>Remarks</Text>
            <TextInput value={remarks} onChangeText={setRemarks} editable={!signing && !signingUnconfirmed && signoff.can_sign === true} placeholder="Enter signing remarks" placeholderTextColor="#94A3B8" style={styles.input} />
          </>}
          {signoff.is_signed && <>
            {signoff.signature_data ? <Image source={{uri: signoff.signature_data}} style={styles.signatureImage} resizeMode="contain" /> : null}
            <Text style={styles.label}>Signed by</Text>
            <Text style={styles.body}>{signoff.signed_by_name || 'Not available'}</Text>
            <Text style={styles.label}>Signed on</Text>
            <Text style={styles.body}>{signoff.signed_at && !Number.isNaN(new Date(signoff.signed_at).getTime()) ? new Date(signoff.signed_at).toLocaleString() : 'Not available'}</Text>
            <Text style={styles.label}>Remarks</Text>
            <Text style={styles.body}>{signoff.sign_remarks || 'Not available'}</Text>
          </>}
        </>}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleSignOffAudit} disabled={signoffDisabled} style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: signoffDisabled, busy: signing}}>{signing ? <ActivityIndicator color="#126797" /> : <Text style={signoffDisabled ? styles.disabledText : styles.refreshText}>Sign Off Audit</Text>}</TouchableOpacity>
        <TouchableOpacity onPress={() => setReloadCount(current => current + 1)} disabled={loading || signing} style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: loading || signing}}><Text style={styles.refreshText}>Refresh Audit</Text></TouchableOpacity>
      </View>
      {!!signoffDisabledReason && <Text style={styles.muted}>{signoffDisabledReason}</Text>}
      <SignatureModal visible={showSignatureModal} title="Nurse's Signature" doctorName={signoff?.assigned_nurse_name || ''} onClose={() => setShowSignatureModal(false)} onSave={handleSaveSignature} />
    </View>
  );
};

export default ConsumableAuditTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 10},
  headingText: {flex: 1},
  icon: {backgroundColor: '#F0E9FF', borderRadius: 6, padding: 9},
  title: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  body: {fontSize: 13, color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  description: {fontSize: 12, color: '#71849A', lineHeight: 18, marginVertical: 16},
  table: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, overflow: 'hidden'},
  tableHeader: {flexDirection: 'row', backgroundColor: '#126797', paddingVertical: 12},
  tableRow: {flexDirection: 'row', borderTopWidth: 1, borderColor: '#DBE5EF', paddingVertical: 12},
  cellText: {color: '#173B63', fontSize: 12, width: 110, paddingHorizontal: 10},
  headerText: {color: '#FFFFFF', fontSize: 12, fontWeight: '700', width: 110, paddingHorizontal: 10},
  itemColumn: {width: 180},
  empty: {padding: 16, textAlign: 'center', color: '#71849A', fontSize: 12},
  summaryGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  summaryCard: {flexGrow: 1, flexBasis: '45%', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12},
  value: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 6},
  variance: {backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FED7AA', borderRadius: 6, padding: 12, marginTop: 14, flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  varianceText: {fontSize: 12, fontWeight: '700', color: '#A45309'},
  signatureCard: {backgroundColor: '#FFF8DF', borderWidth: 1, borderColor: '#FFE3A1', borderRadius: 6, padding: 12, marginTop: 16},
  signatureImage: {width: 180, height: 90, backgroundColor: '#FFFFFF', marginTop: 12},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  input: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, color: '#173B63', fontSize: 13},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16},
  disabledButton: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 10},
  disabledText: {fontSize: 12, fontWeight: '600', color: '#94A3B8'},
  refreshText: {fontSize: 12, fontWeight: '600', color: '#126797'},
  errorText: {fontSize: 12, color: '#C53B3B', marginBottom: 10},
});
