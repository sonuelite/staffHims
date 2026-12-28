import React, {useEffect, useRef, useState} from 'react';
import axios from 'axios';
import {ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Ban, Brain, Check, Droplet, Heart, Hourglass, Timer, TriangleAlert, X} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';

import CpoeDropdown from './cpoeDropdown/CpoeDropdown';
import SignatureModal from './signatureModal/SignatureModal';
import {getLaboratoryTestList, getMedicineFrequencyList, getMedicineList, getMedicineRouteList, getRadiologyTestList, submitEmergencyCpoeOrder} from '../network/api';
import type {EmergencyBundle} from '../network/api';
import type {RootState} from '../store/store';

const NURSING_PRESETS = [
  {name: 'NIH Stroke Scale Assessment', icon: Brain, color: '#DF6D88'},
  {name: 'Continuous Cardiac Monitor', icon: Heart, color: '#E02D41'},
  {name: 'Q15 min Vitals', icon: Timer, color: '#526D85'},
  {name: 'Strict Intake/Output', icon: Droplet, color: '#00A9D8'},
  {name: 'Fall Risk Precautions', icon: TriangleAlert, color: '#D8A600'},
  {name: 'NPO Status', icon: Ban, color: '#D84636'},
  {name: 'Oxygen Titration Protocol', icon: Hourglass, color: '#71849A'},
  {name: 'Blood Glucose Monitoring Q1H', icon: Droplet, color: '#DC3044'},
];

type Category = 'DIAGNOSTIC' | 'RADIOLOGY' | 'MEDICATION' | 'NURSING';
type CatalogItem = {id: number; test_name?: string; test_code?: string; item_code?: string; item_name?: string; generic_name?: string; status?: string | boolean; price?: string | number | null; selling_price?: string | number | null};
type Order = {key: string; type: string; name: string; code?: string | null; catalogId?: number | null; unit?: string | null; defaultQuantity?: number | null; nursingCategory: string; notes: string; priority: string; bundleDefault: string; dose: string; route: string; frequency: string; quantity: string; price: string; selected: boolean};

interface Props {
  bundle: EmergencyBundle | null;
  referralId: number;
  onClose: () => void;
  onSubmitted: () => void;
}

const EmergencyBundleModal = ({bundle, referralId, onClose, onSubmitted}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const user = useSelector((state: RootState) => state.auth.user);
  const [tab, setTab] = useState<'add' | 'active'>('active');
  const [category, setCategory] = useState<Category>('DIAGNOSTIC');
  const [orders, setOrders] = useState<Order[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [itemId, setItemId] = useState('');
  const [dropdown, setDropdown] = useState('');
  const [nursingName, setNursingName] = useState('');
  const [nursingCategory, setNursingCategory] = useState('');
  const [priority, setPriority] = useState('STAT');
  const [notes, setNotes] = useState('');
  const [dose, setDose] = useState('');
  const [route, setRoute] = useState('');
  const [frequency, setFrequency] = useState('');
  const [routes, setRoutes] = useState<{id: string; label: string}[]>([]);
  const [frequencies, setFrequencies] = useState<{id: string; label: string}[]>([]);
  const [medicationOptionsLoading, setMedicationOptionsLoading] = useState(false);
  const [medicationOptionsError, setMedicationOptionsError] = useState('');
  const [quantity, setQuantity] = useState('');
  const [signature, setSignature] = useState('');
  const [showSignature, setShowSignature] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!bundle) return;
    setOrders((Array.isArray(bundle.items) ? bundle.items : []).filter(item => item.is_active && !item.is_deleted).sort((a, b) => a.sequence - b.sequence).map(item => ({
      key: `bundle-${item.id}`, type: item.item_type, name: item.item_name || 'Order name unavailable', code: item.item_code, catalogId: item.item_type === 'DIAGNOSTIC' ? item.laboratory_id : item.item_type === 'RADIOLOGY' ? item.radiology_id : item.item_type === 'MEDICATION' ? item.medicine_id : null, unit: item.unit, defaultQuantity: item.default_quantity, nursingCategory: '', notes: item.instructions || '', priority: item.is_stat ? 'STAT' : 'Not specified',
      bundleDefault: item.default_quantity != null ? `${item.default_quantity}${item.unit ? ` ${item.unit}` : ''}` : '', dose: '',
      route: item.route || '', frequency: '', quantity: '', price: item.item_type === 'MEDICATION' ? item.medicine?.selling_price || '' : '', selected: true,
    })));
    setTab('active'); setCategory('DIAGNOSTIC'); setItemId(''); setNursingName(''); setNursingCategory(''); setPriority('STAT'); setNotes(''); setDose(''); setRoute(''); setFrequency(''); setQuantity(''); setSignature(''); setDropdown('');
  }, [bundle]);

  useEffect(() => {
    let active = true;
    setCatalog([]); setItemId(''); setDropdown(''); setCatalogError('');
    if (!bundle || category === 'NURSING') { setCatalogLoading(false); return () => { active = false; }; }
    if (!accessToken || !user?.primary_entity_id) { setCatalogLoading(false); setCatalogError('Unable to load options. Check your session.'); return () => { active = false; }; }
    const fetchOptions = async () => {
      setCatalogLoading(true);
      try {
        const response = category === 'DIAGNOSTIC' ? await getLaboratoryTestList(accessToken, user.primary_entity_id) : category === 'RADIOLOGY' ? await getRadiologyTestList(accessToken, user.primary_entity_id) : await getMedicineList(accessToken, user.primary_entity_id);
        if (!Array.isArray(response.data)) throw new Error('Invalid catalog response');
        if (active) setCatalog(response.data.filter((item: CatalogItem) => item.id != null && (item.status == null || item.status === true || item.status === 'ACTIVE')));
      } catch {
        if (active) setCatalogError('Unable to load options. Please try again.');
      } finally { if (active) setCatalogLoading(false); }
    };
    fetchOptions();
    return () => { active = false; };
  }, [bundle, category, accessToken, user?.primary_entity_id, catalogRefresh]);

  useEffect(() => {
    let active = true;
    setRoutes([]); setFrequencies([]); setRoute(''); setFrequency(''); setMedicationOptionsError('');
    if (!bundle || category !== 'MEDICATION') { setMedicationOptionsLoading(false); return () => { active = false; }; }
    if (!accessToken || !user?.primary_entity_id) { setMedicationOptionsLoading(false); setMedicationOptionsError('Unable to load medication options. Check your session.'); return () => { active = false; }; }
    const fetchMedicationOptions = async () => {
      setMedicationOptionsLoading(true);
      try {
        const [routeResponse, frequencyResponse] = await Promise.all([getMedicineRouteList(accessToken, user.primary_entity_id), getMedicineFrequencyList(accessToken, user.primary_entity_id)]);
        if (!Array.isArray(routeResponse.data) || !Array.isArray(frequencyResponse.data)) throw new Error('Invalid medication options');
        if (active) {
          setRoutes(routeResponse.data.filter((item: {route_id: number; route_name: string; status?: string; is_deleted?: boolean}) => item.route_id != null && item.route_name && !item.is_deleted && (!item.status || item.status === 'ACTIVE')).map((item: {route_id: number; route_name: string}) => ({id: String(item.route_id), label: item.route_name})));
          setFrequencies(frequencyResponse.data.filter((item: {frequency_id: number; frequency_name: string; status?: string; is_deleted?: boolean}) => item.frequency_id != null && item.frequency_name && !item.is_deleted && (!item.status || item.status === 'ACTIVE')).map((item: {frequency_id: number; frequency_name: string}) => ({id: String(item.frequency_id), label: item.frequency_name})));
        }
      } catch { if (active) setMedicationOptionsError('Unable to load routes and frequencies. Please try again.'); }
      finally { if (active) setMedicationOptionsLoading(false); }
    };
    fetchMedicationOptions();
    return () => { active = false; };
  }, [bundle, category, accessToken, user?.primary_entity_id, catalogRefresh]);

  const selectedOrders = orders.filter(order => order.selected);
  const options = catalog.map(item => ({id: String(item.id), label: item.test_name || item.item_name || item.generic_name || 'Name unavailable'}));
  const selectedMedicine = catalog.find(item => String(item.id) === itemId);
  const doctorName = [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(' ');

  const handleAddOrder = () => {
    const item = catalog.find(entry => String(entry.id) === itemId);
    const name = category === 'NURSING' ? nursingName.trim() : item?.test_name || item?.item_name || item?.generic_name;
    if (!name || (category === 'MEDICATION' && (!dose.trim() || !route || !frequency || !quantity.trim() || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0))) {
      Alert.alert('Required fields', 'Select an order and enter the required medication dose, route, frequency and dispensing quantity.'); return;
    }
    const key = category === 'NURSING' ? `nursing-${name.toLowerCase()}` : `${category}-${itemId}`;
    if (orders.some(order => order.key === key || (order.type === category && order.name.trim().toLowerCase() === name.trim().toLowerCase()))) {
      Alert.alert('Order already added', 'This order is already in the cart.'); return;
    }
    setOrders(current => [...current, {key, type: category, name, code: item?.test_code || item?.item_code, catalogId: item?.id, nursingCategory: category === 'NURSING' ? nursingCategory.trim() : '', notes: notes.trim(), priority, bundleDefault: '', dose: dose.trim(), route: routes.find(option => option.id === route)?.label || '', frequency: frequencies.find(option => option.id === frequency)?.label || '', quantity: category === 'MEDICATION' ? quantity.trim() : '', price: category === 'MEDICATION' && item?.selling_price != null ? String(item.selling_price) : '', selected: true}]);
    setSignature(''); setItemId(''); setNursingName(''); setNursingCategory(''); setNotes(''); setDose(''); setRoute(''); setFrequency(''); setQuantity(''); setTab('active');
  };

  const updateOrder = (key: string, changes: Partial<Order>) => {
    setOrders(current => current.map(order => order.key === key ? {...order, ...changes} : order));
    setSignature('');
  };

  const handleSubmitOrders = async () => {
    if (submittingRef.current) return;
    if (!bundle || !referralId || !accessToken || !user?.primary_entity_id || !user.employee_id || !doctorName) {
      Alert.alert('Unable to submit', 'Please check the referral and your session.'); return;
    }
    if (!signature || !selectedOrders.length) {
      Alert.alert('Required fields', 'Select at least one order and add your signature.'); return;
    }
    if (selectedOrders.some(order => order.type !== 'NURSING' && !order.catalogId)) {
      Alert.alert('Order details missing', 'A selected order is missing its catalog ID. Please remove it and add it from the catalog.'); return;
    }
    if (selectedOrders.some(order => order.type === 'MEDICATION' && (!order.quantity.trim() || !Number.isFinite(Number(order.quantity)) || Number(order.quantity) <= 0))) {
      Alert.alert('Quantity required', 'Enter a valid dispensing quantity for each selected medication.'); return;
    }
    const payload = {
      emergency_referral_id: referralId, bundle_id: bundle.id, clinical_notes: '', ordered_by_id: user.employee_id, ordered_by_name: doctorName,
      esign: {signature_data: signature, signed_by: user.employee_id, signed_by_name: doctorName, signed_at: new Date().toISOString(), order_type: 'CPOE_ORDER' as const},
      digital_sign: 'E_SIGN_VERIFIED' as const,
      items: selectedOrders.map(order => ({
        item_type: order.type, item_name: order.name, item_code: order.code,
        ...(order.type === 'DIAGNOSTIC' ? {laboratory_id: order.catalogId} : {}),
        ...(order.type === 'RADIOLOGY' ? {radiology_id: order.catalogId} : {}),
        ...(order.type === 'MEDICATION' ? {medicine_id: order.catalogId} : {}),
        quantity: order.type === 'MEDICATION' ? Number(order.quantity) : order.defaultQuantity ?? 1,
        unit: order.unit, ...(order.price.trim() && Number.isFinite(Number(order.price)) ? {unit_price: Number(order.price)} : {}),
        ...(order.route ? {route: order.route} : {}), is_stat: order.priority === 'STAT',
        instructions: [order.notes, order.dose ? `Dose: ${order.dose}` : '', order.frequency ? `Frequency: ${order.frequency}` : '', order.nursingCategory ? `Category: ${order.nursingCategory}` : '', order.priority === 'URGENT' ? 'Priority: Urgent' : ''].filter(Boolean).join('; '),
      })),
    };
    submittingRef.current = true; setSubmitting(true);
    try {
      const response = await submitEmergencyCpoeOrder(accessToken, user.primary_entity_id, payload);
      onSubmitted();
      Alert.alert('Orders submitted', response.message);
    } catch (error) {
      const message = axios.isAxiosError(error) && typeof error.response?.data?.message === 'string' ? error.response.data.message : 'Unable to submit orders. Please check order history before retrying.';
      Alert.alert('Submission failed', message);
    } finally { submittingRef.current = false; setSubmitting(false); }
  };

  return (
    <Modal visible={!!bundle} animationType="slide" onRequestClose={() => {if (!submitting) onClose();}}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <View style={styles.headerText}><Text style={styles.title}>{bundle?.name}</Text>{!!bundle?.description && <Text style={styles.subtitle}>{bundle.description}</Text>}</View>
          <TouchableOpacity onPress={onClose} disabled={submitting} accessibilityRole="button" accessibilityLabel="Close bundle"><X size={22} color="#526D85" /></TouchableOpacity>
        </View>
        <View style={styles.tabs} pointerEvents={submitting ? 'none' : 'auto'}>
          <TouchableOpacity style={[styles.tab, tab === 'add' && styles.activeTab]} onPress={() => setTab('add')} accessibilityRole="tab" accessibilityState={{selected: tab === 'add'}}><Text style={[styles.tabText, tab === 'add' && styles.activeTabText]}>Add Orders</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'active' && styles.activeTab]} onPress={() => setTab('active')} accessibilityRole="tab" accessibilityState={{selected: tab === 'active'}}><Text style={[styles.tabText, tab === 'active' && styles.activeTabText]}>Active Orders ({selectedOrders.length})</Text></TouchableOpacity>
        </View>
        <ScrollView style={styles.body} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" nestedScrollEnabled pointerEvents={submitting ? 'none' : 'auto'}>
          {tab === 'add' ? <>
            <Text style={styles.sectionTitle}>ADD CUSTOM ORDER</Text>
            <View style={styles.categoryRow}>{(['DIAGNOSTIC', 'RADIOLOGY', 'MEDICATION', 'NURSING'] as Category[]).map(type => <TouchableOpacity key={type} onPress={() => setCategory(type)} style={[styles.category, category === type && styles.categorySelected]} accessibilityRole="button" accessibilityState={{selected: category === type}}><Text style={[styles.categoryText, category === type && styles.categorySelectedText]}>{type === 'DIAGNOSTIC' ? 'Laboratory' : type === 'RADIOLOGY' ? 'Radiology' : type === 'MEDICATION' ? 'Medications' : 'Nursing'}</Text></TouchableOpacity>)}</View>
            {category === 'NURSING' ? <>
              <Text style={styles.sectionTitle}>QUICK PRESETS</Text>
              <View style={styles.presetGrid}>{NURSING_PRESETS.map(item => {
                const Icon = item.icon;
                return <TouchableOpacity key={item.name} style={styles.presetCard} onPress={() => {setNursingName(item.name); setNursingCategory(''); setNotes('');}} accessibilityRole="button" accessibilityLabel={`Choose ${item.name}`}><Icon size={19} color={item.color} /><Text style={styles.presetText}>{item.name}</Text></TouchableOpacity>;
              })}</View>
              <Text style={styles.customHeading}>OR CREATE A CUSTOM DIRECTIVE</Text>
              <View style={styles.nursingForm}>
                <Text style={styles.label}>DIRECTIVE NAME *</Text><TextInput value={nursingName} onChangeText={setNursingName} style={styles.input} placeholder="Enter directive name" placeholderTextColor="#94A3B8" />
                <Text style={styles.label}>CATEGORY</Text><TextInput value={nursingCategory} onChangeText={setNursingCategory} style={styles.input} placeholder="Enter category" placeholderTextColor="#94A3B8" />
              </View>
            </> : <>
              {catalogLoading && <ActivityIndicator color="#1769AA" />}
              {!!catalogError && <View><Text style={styles.message}>{catalogError}</Text><TouchableOpacity onPress={() => setCatalogRefresh(value => value + 1)}><Text style={styles.link}>Retry</Text></TouchableOpacity></View>}
              <CpoeDropdown label={category === 'MEDICATION' ? 'MEDICINE NAME' : 'SELECT TEST'} placeholder={category === 'MEDICATION' ? 'Select medicine from master' : 'Select an option'} options={options} value={itemId} onSelect={value => {setItemId(value); setDropdown('');}} open={dropdown === 'item'} onToggle={() => setDropdown(dropdown === 'item' ? '' : 'item')} disabled={catalogLoading || !!catalogError} required />
            </>}
            {category === 'MEDICATION' && <>
              {medicationOptionsLoading && <ActivityIndicator color="#1769AA" />}
              {!!medicationOptionsError && <View><Text style={styles.message}>{medicationOptionsError}</Text><TouchableOpacity onPress={() => setCatalogRefresh(value => value + 1)} accessibilityRole="button"><Text style={styles.link}>Retry</Text></TouchableOpacity></View>}
              <Text style={styles.label}>DOSAGE *</Text><TextInput style={styles.input} value={dose} onChangeText={setDose} placeholder="Dose and unit" placeholderTextColor="#94A3B8" />
              <CpoeDropdown label="ROUTE" placeholder="Select route" options={routes} value={route} onSelect={value => {setRoute(value); setDropdown('');}} open={dropdown === 'route'} onToggle={() => setDropdown(dropdown === 'route' ? '' : 'route')} disabled={medicationOptionsLoading || !!medicationOptionsError} required />
              <CpoeDropdown label="FREQUENCY" placeholder="Select frequency" options={frequencies} value={frequency} onSelect={value => {setFrequency(value); setDropdown('');}} open={dropdown === 'frequency'} onToggle={() => setDropdown(dropdown === 'frequency' ? '' : 'frequency')} disabled={medicationOptionsLoading || !!medicationOptionsError} required />
              <View style={styles.amountRow}><View style={styles.amountField}><Text style={styles.label}>QUANTITY (UNITS) *</Text><TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="Dispensing quantity" placeholderTextColor="#94A3B8" /></View><View style={styles.amountField}><Text style={styles.label}>UNIT PRICE (â‚¹)</Text><TextInput style={styles.input} value={selectedMedicine?.selling_price != null ? String(selectedMedicine.selling_price) : ''} editable={false} placeholder="From medicine master" placeholderTextColor="#94A3B8" /></View></View>
            </>}
            <CpoeDropdown label="PRIORITY" placeholder="Select priority" options={[{id: 'STAT', label: 'STAT'}, {id: 'URGENT', label: 'Urgent'}, {id: 'ROUTINE', label: 'Routine'}]} value={priority} onSelect={value => {setPriority(value); setDropdown('');}} open={dropdown === 'priority'} onToggle={() => setDropdown(dropdown === 'priority' ? '' : 'priority')} searchable={false} />
            <Text style={styles.label}>{category === 'NURSING' ? 'NOTES / INSTRUCTIONS' : category === 'MEDICATION' ? 'INSTRUCTIONS' : 'CLINICAL NOTES'}</Text><TextInput style={[styles.input, styles.notes]} value={notes} onChangeText={setNotes} placeholder="Enter clinical notes" placeholderTextColor="#94A3B8" multiline />
          </> : <>
            <Text style={styles.sectionTitle}>ACTIVE ORDER CART Â· {selectedOrders.length} SELECTED</Text>
            {orders.length === 0 && <Text style={styles.message}>No orders in the cart.</Text>}
            {orders.map(order => {
              const amount = Number(order.quantity) * Number(order.price);
              const hasAmount = order.quantity.trim() !== '' && order.price.trim() !== '' && Number.isFinite(amount) && Number(order.quantity) > 0 && Number(order.price) >= 0;
              return <View key={order.key} style={styles.orderCard}>
                <View style={styles.orderHeader}><TouchableOpacity style={[styles.checkbox, order.selected && styles.checked]} onPress={() => updateOrder(order.key, {selected: !order.selected})} accessibilityRole="checkbox" accessibilityLabel={order.name} accessibilityState={{checked: order.selected}}>{order.selected && <Check size={14} color="#fff" />}</TouchableOpacity><View style={styles.orderNameWrap}><Text style={styles.orderName}>{order.name}</Text><Text style={styles.orderType}>{order.type}</Text></View><Text style={styles.priority}>{order.priority}</Text></View>
                {!!order.nursingCategory && <Text style={styles.orderDetail}>Category: {order.nursingCategory}</Text>}
                {!!order.notes && <Text style={styles.orderDetail}>{order.notes}</Text>}
                {order.type === 'MEDICATION' && <>{!!order.bundleDefault && <Text style={styles.orderDetail}>Bundle default quantity: {order.bundleDefault}</Text>}<Text style={styles.orderDetail}>Dose: {order.dose || 'Not specified'} Â· Route: {order.route || 'Not available'} Â· Frequency: {order.frequency || 'Not specified'}</Text><View style={styles.amountRow}><View style={styles.amountField}><Text style={styles.label}>DISPENSING QTY</Text><TextInput style={styles.input} value={order.quantity} onChangeText={value => updateOrder(order.key, {quantity: value})} keyboardType="decimal-pad" placeholder="Required" placeholderTextColor="#94A3B8" /></View><View style={styles.amountField}><Text style={styles.label}>UNIT PRICE (â‚¹)</Text><TextInput style={styles.input} value={order.price} editable={false} placeholder="Unavailable" placeholderTextColor="#94A3B8" /></View></View><Text style={styles.orderDetail}>Total: {hasAmount ? `â‚¹${amount.toFixed(2)}` : 'Unavailable'}</Text></>}
              </View>;
            })}
            <Text style={styles.sectionTitle}>DOCTOR E-SIGNATURE</Text>
            {signature ? <Image source={{uri: signature}} style={styles.signature} resizeMode="contain" accessibilityLabel="Doctor signature" /> : <Text style={styles.message}>Signature required for submission.</Text>}
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setShowSignature(true)} disabled={!selectedOrders.length} accessibilityRole="button"><Text style={styles.link}>{signature ? 'Replace signature' : 'Add signature'}</Text></TouchableOpacity>
          </>}
        </ScrollView>
        <View style={styles.footer}>{tab === 'add' ? <TouchableOpacity style={styles.button} onPress={handleAddOrder} disabled={submitting} accessibilityRole="button"><Text style={styles.buttonText}>{category === 'NURSING' ? 'Add Nursing Directive' : 'Add to Active Orders'}</Text></TouchableOpacity> : <TouchableOpacity style={[styles.button, (!signature || !selectedOrders.length || submitting) && styles.disabledButton]} onPress={handleSubmitOrders} disabled={!signature || !selectedOrders.length || submitting} accessibilityRole="button" accessibilityState={{disabled: !signature || !selectedOrders.length || submitting}}><Text style={styles.buttonText}>{submitting ? 'Submitting...' : `Sign & Submit Orders (${selectedOrders.length})`}</Text></TouchableOpacity>}</View>
        <SignatureModal visible={showSignature} doctorName={doctorName || 'Current doctor'} onClose={() => setShowSignature(false)} onSave={setSignature} />
      </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default EmergencyBundleModal;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#fff'}, header: {flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderBottomWidth: 1, borderColor: '#DFE8F1', gap: 12}, headerText: {flex: 1}, title: {fontSize: 17, fontWeight: '700', color: '#173B63'}, subtitle: {fontSize: 12, color: '#71849A', marginTop: 6, lineHeight: 18},
  tabs: {flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#F2F6FA'}, tab: {flex: 1, padding: 11, borderRadius: 8, alignItems: 'center'}, activeTab: {backgroundColor: '#1769AA'}, tabText: {fontSize: 13, fontWeight: '700', color: '#526D85'}, activeTabText: {color: '#fff'}, body: {flex: 1}, content: {padding: 16, paddingBottom: 28}, sectionTitle: {fontSize: 13, fontWeight: '700', color: '#31516D', marginVertical: 10},
  categoryRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12}, category: {paddingVertical: 9, paddingHorizontal: 12, backgroundColor: '#EEF4FA', borderRadius: 8}, categorySelected: {backgroundColor: '#1769AA'}, categoryText: {fontSize: 12, fontWeight: '600', color: '#526D85'}, categorySelectedText: {color: '#fff'}, label: {fontSize: 11, fontWeight: '700', color: '#526D85', marginTop: 12, marginBottom: 6}, input: {borderWidth: 1, borderColor: '#CFDCE8', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, color: '#173B63', fontSize: 13, backgroundColor: '#fff'}, notes: {minHeight: 80, textAlignVertical: 'top'}, message: {fontSize: 12, color: '#71849A', marginVertical: 8}, link: {color: '#1769AA', fontWeight: '700', fontSize: 13},
  presetGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8}, presetCard: {flexBasis: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, backgroundColor: '#fff'}, presetText: {flex: 1, color: '#173B63', fontSize: 12, fontWeight: '600'}, customHeading: {fontSize: 11, fontWeight: '700', color: '#71849A', textAlign: 'center', marginTop: 22, marginBottom: 10}, nursingForm: {backgroundColor: '#F5F8FB', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, padding: 12},
  orderCard: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, padding: 12, marginBottom: 10}, orderHeader: {flexDirection: 'row', alignItems: 'center', gap: 10}, checkbox: {height: 22, width: 22, borderWidth: 1, borderColor: '#8AA4BB', borderRadius: 4, alignItems: 'center', justifyContent: 'center'}, checked: {backgroundColor: '#1769AA', borderColor: '#1769AA'}, orderNameWrap: {flex: 1}, orderName: {fontSize: 13, fontWeight: '700', color: '#173B63'}, orderType: {fontSize: 11, color: '#71849A', marginTop: 3}, priority: {fontSize: 11, fontWeight: '700', color: '#C93535', backgroundColor: '#FEE7E7', padding: 6, borderRadius: 6, overflow: 'hidden'}, orderDetail: {fontSize: 12, color: '#526D85', marginTop: 8, lineHeight: 18}, amountRow: {flexDirection: 'row', gap: 10}, amountField: {flex: 1}, signature: {width: 150, height: 55, backgroundColor: '#F5F8FB'}, secondaryButton: {alignSelf: 'flex-start', paddingVertical: 10}, footer: {padding: 16, borderTopWidth: 1, borderColor: '#DFE8F1', backgroundColor: '#fff'}, button: {backgroundColor: '#3075F0', padding: 14, borderRadius: 8, alignItems: 'center'}, disabledButton: {backgroundColor: '#A9B9C8'}, buttonText: {color: '#fff', fontSize: 13, fontWeight: '700'}, footerNote: {textAlign: 'center', color: '#71849A', fontSize: 11, marginTop: 6},
});
