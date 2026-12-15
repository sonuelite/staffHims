import React, {useEffect, useRef, useState} from 'react';
import axios from 'axios';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Trash2, X} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';

import CpoeDropdown from './cpoeDropdown/CpoeDropdown';
import {createEmergencyBundle, getLaboratoryTestList, getMedicineFrequencyList, getMedicineList, getMedicineRouteList, getRadiologyTestList} from '../network/api';
import type {RootState} from '../store/store';

const COLORS = ['#075B94', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#10B981', '#8B5CF6', '#EC4899', '#64748B', '#3B82F6'];
const CATEGORIES = [
  {id: 'DIAGNOSTIC', label: 'Laboratory'}, {id: 'RADIOLOGY', label: 'Radiology'},
  {id: 'MEDICATION', label: 'Medication'}, {id: 'NURSING', label: 'Nursing'},
] as const;
const TIME_PRESETS = [
  {name: 'Door-to-ECG', minutes: 10}, {name: 'Door-to-Balloon (PCI)', minutes: 90},
  {name: 'Door-to-CT Scan', minutes: 25}, {name: 'Door-to-Needle (Thrombolysis)', minutes: 60},
  {name: 'Hour-1 Bundle (Antibiotics & Lactate)', minutes: 60},
];
const NURSING_PRESETS = ['NIH Stroke Scale Assessment', 'Continuous Cardiac Monitor', 'Q15 min Vitals', 'Strict Intake/Output', 'Fall Risk Precautions', 'NPO Status', 'Oxygen Titration Protocol', 'Blood Glucose Monitoring Q1H'];

type Category = typeof CATEGORIES[number]['id'];
type CatalogItem = {id: number; test_name?: string; test_code?: string; item_code?: string; item_name?: string; generic_name?: string; status?: string | boolean};
type BundleOrder = {key: string; category: Category; itemId?: number; code?: string; name: string; priority: string; notes: string; unit?: string; route?: string; frequency?: string; quantity?: number};
type TimeTarget = {name: string; minutes: number};

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const CreateBundleModal = ({visible, onClose, onCreated}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [category, setCategory] = useState<Category>('DIAGNOSTIC');
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [itemId, setItemId] = useState('');
  const [nursingName, setNursingName] = useState('');
  const [priority, setPriority] = useState('STAT');
  const [notes, setNotes] = useState('');
  const [dropdown, setDropdown] = useState('');
  const [orders, setOrders] = useState<BundleOrder[]>([]);
  const [targets, setTargets] = useState<TimeTarget[]>([]);
  const [milestone, setMilestone] = useState('');
  const [minutes, setMinutes] = useState('');
  const [unit, setUnit] = useState('');
  const [route, setRoute] = useState('');
  const [frequency, setFrequency] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [routes, setRoutes] = useState<{id: string; label: string}[]>([]);
  const [frequencies, setFrequencies] = useState<{id: string; label: string}[]>([]);
  const [routeError, setRouteError] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setCatalog([]); setItemId(''); setDropdown(''); setCatalogError('');
    if (!visible || category === 'NURSING') { setCatalogLoading(false); return () => { active = false; }; }
    if (!accessToken || !entityId) { setCatalogLoading(false); setCatalogError('Unable to load options. Check your session.'); return () => { active = false; }; }
    const fetchCatalog = async () => {
      setCatalogLoading(true);
      try {
        const response = category === 'DIAGNOSTIC' ? await getLaboratoryTestList(accessToken, entityId) : category === 'RADIOLOGY' ? await getRadiologyTestList(accessToken, entityId) : await getMedicineList(accessToken, entityId);
        if (!Array.isArray(response.data)) throw new Error('Invalid catalog response');
        if (active) setCatalog(response.data.filter((item: CatalogItem) => item.id != null && (item.status == null || item.status === true || item.status === 'ACTIVE')));
      } catch {
        if (active) setCatalogError('Unable to load options. Please try again.');
      } finally { if (active) setCatalogLoading(false); }
    };
    fetchCatalog();
    return () => { active = false; };
  }, [visible, category, accessToken, entityId, refreshCount]);

  useEffect(() => {
    let active = true;
    setRoutes([]); setFrequencies([]); setRoute(''); setFrequency(''); setRouteError('');
    if (!visible || category !== 'MEDICATION') { setRouteLoading(false); return () => { active = false; }; }
    if (!accessToken || !entityId) { setRouteLoading(false); setRouteError('Unable to load routes. Check your session.'); return () => { active = false; }; }
    const fetchRoutes = async () => {
      setRouteLoading(true);
      try {
        const [routeResponse, frequencyResponse] = await Promise.all([getMedicineRouteList(accessToken, entityId), getMedicineFrequencyList(accessToken, entityId)]);
        if (!Array.isArray(routeResponse.data) || !Array.isArray(frequencyResponse.data)) throw new Error('Invalid medication options');
        if (active) {
          setRoutes(routeResponse.data.filter((item: {route_id: number; route_name: string; status?: string; is_deleted?: boolean}) => item.route_id != null && item.route_name && !item.is_deleted && (!item.status || item.status === 'ACTIVE')).map((item: {route_id: number; route_name: string}) => ({id: String(item.route_id), label: item.route_name})));
          setFrequencies(frequencyResponse.data.filter((item: {frequency_id: number; frequency_name: string; status?: string; is_deleted?: boolean}) => item.frequency_id != null && item.frequency_name && !item.is_deleted && (!item.status || item.status === 'ACTIVE')).map((item: {frequency_id: number; frequency_name: string}) => ({id: String(item.frequency_id), label: item.frequency_name})));
        }
      } catch { if (active) setRouteError('Unable to load routes and frequencies. Please try again.'); }
      finally { if (active) setRouteLoading(false); }
    };
    fetchRoutes();
    return () => { active = false; };
  }, [visible, category, accessToken, entityId, refreshCount]);

  const codePreview = name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const canCreate = !!name.trim() && orders.length > 0;

  const handleAddOrder = () => {
    const item = catalog.find(entry => String(entry.id) === itemId);
    const orderName = category === 'NURSING' ? nursingName.trim() : item?.test_name || item?.item_name || item?.generic_name;
    if (!orderName) { Alert.alert('Required field', 'Select an order or enter a nursing directive.'); return; }
    if (category === 'MEDICATION' && (!unit.trim() || !route || !frequency || !quantity.trim() || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0)) { Alert.alert('Required fields', 'Enter a dosage, route, frequency and valid quantity for the medication.'); return; }
    const key = category === 'NURSING' ? `${category}-${orderName.toLowerCase()}` : `${category}-${itemId}`;
    if (orders.some(order => order.key === key)) { Alert.alert('Order already added', 'This order is already in the bundle.'); return; }
    setOrders(current => [...current, {key, category, itemId: item?.id, code: item?.test_code || item?.item_code, name: orderName, priority, notes: notes.trim(), unit: category === 'MEDICATION' ? unit.trim() : undefined, route: category === 'MEDICATION' ? routes.find(option => option.id === route)?.label : undefined, frequency: category === 'MEDICATION' ? frequencies.find(option => option.id === frequency)?.label : undefined, quantity: category === 'MEDICATION' ? Number(quantity) : undefined}]);
    setItemId(''); setNursingName(''); setNotes(''); setUnit(''); setRoute(''); setFrequency(''); setQuantity('1'); setDropdown('');
  };

  const handleCreateBundle = async () => {
    if (creatingRef.current) return;
    if (!canCreate || !accessToken || !entityId) { Alert.alert('Unable to create bundle', 'Enter a bundle name and at least one order, and check your session.'); return; }
    if (milestone.trim() || minutes.trim()) { Alert.alert('Time target not added', 'Add or clear the unfinished time target before creating the bundle.'); return; }
    const payload = {
      name: name.trim(), description: description.trim(), color,
      items: orders.map((order, index) => ({
        item_type: order.category, item_name: order.name,
        ...(order.code ? {item_code: order.code} : {}),
        ...(order.category === 'DIAGNOSTIC' ? {laboratory_id: order.itemId, unit: 'TEST'} : {}),
        ...(order.category === 'RADIOLOGY' ? {radiology_id: order.itemId, unit: 'TEST'} : {}),
        ...(order.category === 'MEDICATION' ? {medicine_id: order.itemId, ...(order.unit ? {unit: order.unit} : {}), ...(order.route ? {route: order.route} : {})} : {}),
        default_quantity: order.quantity ?? 1, is_stat: order.priority === 'STAT', ...((order.notes || order.frequency) ? {instructions: [order.frequency ? `Frequency: ${order.frequency}` : '', order.notes].filter(Boolean).join('; ')} : {}), sequence: index + 1,
      })),
      targets: targets.map((target, index) => ({milestone_name: target.name, target_minutes: target.minutes, sequence: index + 1, linked_item_indexes: []})),
    };
    creatingRef.current = true; setCreating(true);
    try {
      const response = await createEmergencyBundle(accessToken, entityId, payload);
      onCreated();
      Alert.alert('Bundle created', response.message);
    } catch (error) {
      const message = axios.isAxiosError(error) && typeof error.response?.data?.message === 'string' ? error.response.data.message : error instanceof Error && !axios.isAxiosError(error) ? error.message : 'Unable to confirm creation. Check the bundle list before retrying.';
      Alert.alert('Unable to create bundle', message);
    } finally { creatingRef.current = false; setCreating(false); }
  };

  const handleAddTarget = (targetName: string, targetMinutes: number) => {
    if (!targetName.trim() || !Number.isInteger(targetMinutes) || targetMinutes <= 0) {
      Alert.alert('Invalid time target', 'Enter a milestone and a whole number of minutes greater than zero.'); return;
    }
    if (targets.some(target => target.name.toLowerCase() === targetName.trim().toLowerCase())) {
      Alert.alert('Target already added', 'This milestone is already in the bundle.'); return;
    }
    setTargets(current => [...current, {name: targetName.trim(), minutes: targetMinutes}]);
    setMilestone(''); setMinutes('');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => {if (!creating) onClose();}}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Fixed header */}
          <View style={styles.header}><View style={styles.headerText}><Text style={styles.title}>Create New Bundle</Text><Text style={styles.subtitle}>Bundle code and icon will be auto-generated</Text></View><TouchableOpacity onPress={onClose} disabled={creating} accessibilityRole="button" accessibilityLabel="Close create bundle"><X size={22} color="#526D85" /></TouchableOpacity></View>
          <ScrollView style={styles.body} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" nestedScrollEnabled pointerEvents={creating ? 'none' : 'auto'}>
            {/* Bundle details */}
            <Text style={styles.label}>BUNDLE NAME *</Text><TextInput value={name} onChangeText={setName} style={styles.input} placeholder="e.g. Cardiac Arrest Protocol" placeholderTextColor="#94A3B8" />
            <Text style={styles.hint}>Auto code preview: BND_{codePreview || '...'}</Text>
            <Text style={styles.label}>DESCRIPTION</Text><TextInput value={description} onChangeText={setDescription} style={[styles.input, styles.multiline]} placeholder="Short description about this bundle" placeholderTextColor="#94A3B8" multiline />
            <Text style={styles.label}>COLOR</Text><View style={styles.colors}>{COLORS.map(option => <TouchableOpacity key={option} onPress={() => setColor(option)} style={[styles.colorOuter, color === option && styles.colorSelected]} accessibilityRole="radio" accessibilityLabel={`Color ${option}`} accessibilityState={{selected: color === option}}><View style={[styles.colorCircle, {backgroundColor: option}]} /></TouchableOpacity>)}</View>

            {/* Bundle orders */}
            <Text style={styles.sectionTitle}>BUNDLE ORDERS *</Text><Text style={styles.hint}>Orders are added to the cart when the bundle is applied.</Text>
            <View style={styles.tabs}>{CATEGORIES.map(option => <TouchableOpacity key={option.id} style={[styles.tab, category === option.id && styles.tabSelected]} onPress={() => {setCategory(option.id); setNursingName(''); setNotes('');}} accessibilityRole="tab" accessibilityState={{selected: category === option.id}}><Text style={[styles.tabText, category === option.id && styles.tabTextSelected]}>{option.label}</Text></TouchableOpacity>)}</View>
            <View style={styles.formCard}>
              {category === 'NURSING' ? <><View style={styles.presets}>{NURSING_PRESETS.map(preset => <TouchableOpacity key={preset} style={styles.preset} onPress={() => setNursingName(preset)} accessibilityRole="button"><Text style={styles.presetText}>+ {preset}</Text></TouchableOpacity>)}</View><Text style={styles.label}>DIRECTIVE *</Text><TextInput value={nursingName} onChangeText={setNursingName} style={styles.input} placeholder="e.g. Continuous SpO2 monitoring" placeholderTextColor="#94A3B8" /></> : <>
                {catalogLoading && <ActivityIndicator color="#1769AA" />}
                {!!catalogError && <View><Text style={styles.hint}>{catalogError}</Text><TouchableOpacity onPress={() => setRefreshCount(value => value + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
                <CpoeDropdown label={category === 'MEDICATION' ? 'MEDICINE' : 'SELECT TEST'} placeholder="Select an option" options={catalog.map(item => ({id: String(item.id), label: item.test_name || item.item_name || item.generic_name || 'Name unavailable'}))} value={itemId} onSelect={value => {setItemId(value); setDropdown('');}} open={dropdown === 'item'} onToggle={() => setDropdown(dropdown === 'item' ? '' : 'item')} disabled={catalogLoading || !!catalogError} required />
              </>}
              {category === 'MEDICATION' && <><Text style={styles.label}>DOSAGE *</Text><TextInput value={unit} onChangeText={setUnit} style={styles.input} placeholder="e.g. 300mg" placeholderTextColor="#94A3B8" />{routeLoading && <ActivityIndicator color="#1769AA" />}{!!routeError && <View><Text style={styles.hint}>{routeError}</Text><TouchableOpacity onPress={() => setRefreshCount(value => value + 1)}><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}<CpoeDropdown label="ROUTE" placeholder="Select route" options={routes} value={route} onSelect={value => {setRoute(value); setDropdown('');}} open={dropdown === 'route'} onToggle={() => setDropdown(dropdown === 'route' ? '' : 'route')} disabled={routeLoading || !!routeError} required /><CpoeDropdown label="FREQUENCY" placeholder="Select frequency" options={frequencies} value={frequency} onSelect={value => {setFrequency(value); setDropdown('');}} open={dropdown === 'frequency'} onToggle={() => setDropdown(dropdown === 'frequency' ? '' : 'frequency')} disabled={routeLoading || !!routeError} required /><Text style={styles.label}>QTY (UNITS) *</Text><TextInput value={quantity} onChangeText={setQuantity} style={styles.input} placeholder="1" placeholderTextColor="#94A3B8" keyboardType="decimal-pad" /></>}
              <CpoeDropdown label="PRIORITY" placeholder="Select priority" options={[{id: 'STAT', label: 'STAT'}, {id: 'ROUTINE', label: 'Routine'}]} value={priority} onSelect={value => {setPriority(value); setDropdown('');}} open={dropdown === 'priority'} onToggle={() => setDropdown(dropdown === 'priority' ? '' : 'priority')} searchable={false} />
              <TextInput value={notes} onChangeText={setNotes} style={[styles.input, styles.notes]} placeholder="Clinical notes (optional)" placeholderTextColor="#94A3B8" multiline />
              <TouchableOpacity style={styles.addButton} onPress={handleAddOrder} accessibilityRole="button"><Text style={styles.addButtonText}>+ Add {category === 'NURSING' ? 'Directive' : category === 'MEDICATION' ? 'Medication' : 'Test'}</Text></TouchableOpacity>
            </View>
            {orders.length === 0 ? <Text style={styles.empty}>No orders added yet. Add at least one order to the bundle.</Text> : orders.map(order => <View key={order.key} style={styles.listRow}><View style={styles.rowText}><Text style={styles.listTitle}>{order.name}</Text><Text style={styles.hint}>{CATEGORIES.find(option => option.id === order.category)?.label} · {order.priority}{order.notes ? ` · ${order.notes}` : ''}</Text>{order.category === 'MEDICATION' && <Text style={styles.hint}>Dosage: {order.unit} · Route: {order.route} · Frequency: {order.frequency} · Qty: {order.quantity}</Text>}</View><TouchableOpacity onPress={() => setOrders(current => current.filter(entry => entry.key !== order.key))} accessibilityRole="button" accessibilityLabel={`Remove ${order.name}`}><Trash2 size={19} color="#C93535" /></TouchableOpacity></View>)}

            {/* Critical time targets */}
            <Text style={styles.sectionTitle}>CRITICAL TIME TARGETS</Text><Text style={styles.hint}>Choose a preset or add a custom milestone and target window.</Text>
            <View style={styles.presets}>{TIME_PRESETS.map(target => <TouchableOpacity key={target.name} style={styles.preset} onPress={() => handleAddTarget(target.name, target.minutes)} accessibilityRole="button"><Text style={styles.presetText}>+ {target.name} ≤ {target.minutes} min</Text></TouchableOpacity>)}</View>
            {targets.map(target => <View key={target.name} style={styles.listRow}><View style={styles.rowText}><Text style={styles.listTitle}>{target.name}</Text><Text style={styles.hint}>{target.minutes} min</Text></View><TouchableOpacity onPress={() => setTargets(current => current.filter(entry => entry.name !== target.name))} accessibilityRole="button" accessibilityLabel={`Remove ${target.name}`}><Trash2 size={19} color="#C93535" /></TouchableOpacity></View>)}
            <Text style={styles.label}>MILESTONE</Text><TextInput value={milestone} onChangeText={setMilestone} style={styles.input} placeholder="e.g. Door-to-ECG" placeholderTextColor="#94A3B8" />
            <Text style={styles.label}>TARGET WINDOW (MIN)</Text><TextInput value={minutes} onChangeText={setMinutes} style={styles.input} placeholder="e.g. 10" placeholderTextColor="#94A3B8" keyboardType="number-pad" />
            <TouchableOpacity style={styles.addButton} onPress={() => handleAddTarget(milestone, Number(minutes))} accessibilityRole="button"><Text style={styles.addButtonText}>+ Add Time Target</Text></TouchableOpacity>
            <Text style={styles.info}>Icon and display order will be assigned by the system.</Text>
          </ScrollView>
          {/* Fixed footer */}
          <View style={styles.footer}><TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={creating} accessibilityRole="button"><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[styles.createButton, (!canCreate || creating) && styles.disabled]} disabled={!canCreate || creating} onPress={handleCreateBundle} accessibilityRole="button" accessibilityState={{disabled: !canCreate || creating}}><Text style={styles.createText}>{creating ? 'Creating...' : `Create Bundle (${orders.length})`}</Text></TouchableOpacity></View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default CreateBundleModal;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#fff'}, header: {flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderBottomWidth: 1, borderColor: '#DFE8F1', gap: 12}, headerText: {flex: 1}, title: {fontSize: 17, fontWeight: '700', color: '#173B63'}, subtitle: {fontSize: 12, color: '#71849A', marginTop: 6, lineHeight: 18}, body: {flex: 1}, content: {padding: 16, paddingBottom: 24}, label: {fontSize: 12, fontWeight: '700', color: '#526D85', marginTop: 14, marginBottom: 7}, input: {borderWidth: 1, borderColor: '#DCE6F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: '#173B63', backgroundColor: '#fff', minHeight: 44}, multiline: {height: 80, textAlignVertical: 'top'}, notes: {marginTop: 8, minHeight: 48, textAlignVertical: 'top'}, hint: {fontSize: 12, color: '#71849A', marginTop: 5, lineHeight: 18}, colors: {flexDirection: 'row', flexWrap: 'wrap', gap: 8}, colorOuter: {padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 25}, colorSelected: {borderColor: '#3B82F6'}, colorCircle: {width: 30, height: 30, borderRadius: 15}, sectionTitle: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 22}, tabs: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12}, tab: {paddingVertical: 9, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: '#DCE6F0'}, tabSelected: {backgroundColor: '#1769AA', borderColor: '#1769AA'}, tabText: {color: '#526D85', fontSize: 12, fontWeight: '600'}, tabTextSelected: {color: '#fff'}, formCard: {backgroundColor: '#F5F8FB', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, padding: 12, marginTop: 12}, addButton: {alignSelf: 'flex-end', backgroundColor: '#10B981', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 7, marginTop: 10}, addButtonText: {color: '#fff', fontSize: 12, fontWeight: '700'}, empty: {borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFDCE8', borderRadius: 8, textAlign: 'center', color: '#71849A', fontSize: 12, padding: 15, marginTop: 10}, listRow: {flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 12, marginTop: 9}, rowText: {flex: 1, marginRight: 12}, listTitle: {fontSize: 13, fontWeight: '700', color: '#173B63'}, presets: {flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12}, preset: {borderRadius: 18, backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#CBD5FF', paddingVertical: 8, paddingHorizontal: 10}, presetText: {fontSize: 11, color: '#3F51B5'}, info: {color: '#315DA8', backgroundColor: '#EFF6FF', borderRadius: 8, padding: 12, marginTop: 18, fontSize: 12}, retry: {color: '#1769AA', fontWeight: '700', marginVertical: 6}, footer: {flexDirection: 'row', gap: 10, padding: 16, borderTopWidth: 1, borderColor: '#DFE8F1', backgroundColor: '#fff'}, cancelButton: {padding: 13, borderRadius: 8, backgroundColor: '#EFF4F8', alignItems: 'center'}, cancelText: {color: '#173B63', fontWeight: '700'}, createButton: {flex: 1, padding: 13, borderRadius: 8, backgroundColor: '#1769AA', alignItems: 'center'}, disabled: {backgroundColor: '#A9B9C8'}, createText: {color: '#fff', fontWeight: '700'},
});
