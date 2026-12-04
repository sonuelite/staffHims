import React, {useRef, useState} from 'react';
import {ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Check, Mic, Utensils} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';
import {createCpoeDietOrder} from '../../../../network/api';
import type {CreateCpoeDietOrderPayload} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

const DietNutritionTab = ({patient}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [dictation, setDictation] = useState('');
  const [dietType, setDietType] = useState('');
  const [energy, setEnergy] = useState('');
  const [protein, setProtein] = useState('');
  const [fluid, setFluid] = useState('');
  const [consistency, setConsistency] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [verbal, setVerbal] = useState(false);
  const [referDietitian, setReferDietitian] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [openPicker, setOpenPicker] = useState<'diet' | 'consistency' | 'priority' | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

const handleSaveDietOrder = async () => {
  if (savingRef.current) {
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

  if (!dietType) {
    Alert.alert('Required field', 'Select a diet type.');
    return;
  }

  const energyValue = energy.trim() ? Number(energy) : null;
  const proteinValue = protein.trim() ? Number(protein) : null;

  if (
    (energyValue !== null &&
      (!Number.isFinite(energyValue) || energyValue < 0)) ||
    (proteinValue !== null &&
      (!Number.isFinite(proteinValue) || proteinValue < 0))
  ) {
    Alert.alert(
      'Invalid values',
      'Enter valid non-negative numbers for energy and protein.',
    );
    return;
  }

  const payload: CreateCpoeDietOrderPayload = {
    patient_id: patient.patient_id,
    ipd_admission_id: patient.ipd_admission_id,
    dr_id: patient.current_doctor_id,
    diet_type: dietType,
    energy_kcal: energyValue,
    protein_g: proteinValue,
    fluid_allowance: fluid.trim() || null,
    consistency_texture: consistency || null,
    priority,
    verbal_order: verbal,
    refer_dietitian: referDietitian,
    restrictions_instructions: instructions.trim() || null,
  };

  savingRef.current = true;
  setSaving(true);

  try {
    const response = await createCpoeDietOrder(
      accessToken,
      entityId,
      patient.uid,
      payload,
    );

    // Print API response
    if (__DEV__) {
      console.log(
        'Save Diet Order API Response:',
        JSON.stringify(response, null, 2),
      );
    }

    // Reset form fields
    setDietType('');
    setEnergy('');
    setProtein('');
    setFluid('');
    setConsistency('');
    setPriority('Routine');
    setVerbal(false);
    setReferDietitian(false);
    setInstructions('');
    setOpenPicker(null);

    Alert.alert(
      'Order placed',
      'Diet and nutrition order created successfully.',
    );
  } catch (error) {
    if (__DEV__) {
      console.log(
        'Save Diet Order API Error:',
        error instanceof Error ? error.message : 'Unknown error',
      );
    }

    Alert.alert(
      'Unable to confirm order',
      'Check the patient’s diet orders before trying again to avoid creating a duplicate.',
    );
  } finally {
    savingRef.current = false;
    setSaving(false);
  }
};

  return (
    <>
      {/* Diet dictation */}
      <View style={styles.card}>
        <View style={styles.headingRow}>
          <Mic size={18} color="#126797" />
          <Text style={styles.body}>Dictate diet details or type the round conversation below.</Text>
        </View>
        <TextInput value={dictation} onChangeText={setDictation} multiline placeholder="Type or paste the round conversation here..." placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
        <View style={styles.headingRow}>
          <Text style={styles.muted}>Text processing is not available yet.</Text>
          <TouchableOpacity onPress={() => setDictation('')}><Text style={styles.link}>Clear</Text></TouchableOpacity>
        </View>
      </View>

      {/* Patient and diet order */}
      <View style={styles.card}>
        <Text style={styles.title}>Diet &amp; Nutrition</Text>
        <Text style={styles.muted}>Diet and nutrition order and monitoring</Text>
        <View style={styles.patientCard}>
          <Text style={styles.patientName}>{patient.patient_name || 'Patient'}</Text>
          <Text style={styles.muted}>IPD No: {patient.ipd_no || 'Not available'}</Text>
          <Text style={styles.muted}>{patient.department_name || 'Department unavailable'} · {patient.ward_name || 'Ward unavailable'} · Bed {patient.bed_number || 'unavailable'}</Text>
        </View>

        <View style={styles.orderHeading}>
          <View style={styles.headingRow}>
            <Utensils size={18} color="#087F8C" />
            <Text style={styles.title}>Diet &amp; Nutrition Order</Text>
          </View>
          <Text style={styles.muted}>Raise diet and nutritional orders for the admitted patient.</Text>
        </View>

        <CpoeDropdown label="Diet type" placeholder="Select diet type" options={['Regular / Full diet', 'Diabetic diet', 'Low salt diet', 'High protein diet', 'Clear liquid diet', 'Full liquid diet', 'NPO'].map(item => ({id: item, label: item}))} value={dietType} open={openPicker === 'diet'} onToggle={() => setOpenPicker(openPicker === 'diet' ? null : 'diet')} onSelect={value => {setDietType(value); setOpenPicker(null);}} searchable={false} />
        <Text style={styles.label}>Energy (kcal/day)</Text>
        <TextInput value={energy} onChangeText={setEnergy} keyboardType="decimal-pad" placeholder="Enter energy" placeholderTextColor="#94A3B8" style={styles.input} />
        <Text style={styles.label}>Protein (g/day)</Text>
        <TextInput value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="Enter protein" placeholderTextColor="#94A3B8" style={styles.input} />
        <Text style={styles.label}>Fluid allowance</Text>
        <TextInput value={fluid} onChangeText={setFluid} placeholder="Enter fluid allowance" placeholderTextColor="#94A3B8" style={styles.input} />
        <CpoeDropdown label="Consistency / texture" placeholder="Select consistency" options={['Soft', 'Regular', 'Pureed', 'Liquid', 'Thickened'].map(item => ({id: item, label: item}))} value={consistency} open={openPicker === 'consistency'} onToggle={() => setOpenPicker(openPicker === 'consistency' ? null : 'consistency')} onSelect={value => {setConsistency(value); setOpenPicker(null);}} searchable={false} />
        <CpoeDropdown label="Priority" placeholder="Select priority" options={['Routine', 'Urgent', 'STAT'].map(item => ({id: item, label: item}))} value={priority} open={openPicker === 'priority'} onToggle={() => setOpenPicker(openPicker === 'priority' ? null : 'priority')} onSelect={value => {setPriority(value); setOpenPicker(null);}} searchable={false} />

        <TouchableOpacity style={styles.checkRow} onPress={() => setVerbal(!verbal)} accessibilityRole="checkbox" accessibilityState={{checked: verbal}}>
          <View style={styles.checkbox}>{verbal && <Check size={14} color="#126797" />}</View>
          <Text style={styles.body}>Verbal / telephonic order</Text>
        </TouchableOpacity>
        <Text style={styles.muted}>Read back and countersign within 24 hours.</Text>
        <TouchableOpacity style={styles.checkRow} onPress={() => setReferDietitian(!referDietitian)} accessibilityRole="checkbox" accessibilityState={{checked: referDietitian}}>
          <View style={styles.checkbox}>{referDietitian && <Check size={14} color="#126797" />}</View>
          <Text style={styles.body}>Refer to clinical dietitian for nutritional screening</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Restrictions &amp; feeding instructions</Text>
        <TextInput value={instructions} onChangeText={setInstructions} multiline placeholder="Enter restrictions and feeding instructions..." placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
        <TouchableOpacity onPress={handleSaveDietOrder} disabled={saving} style={[styles.saveButton, saving && styles.savingButton]} accessibilityRole="button" accessibilityState={{disabled: saving, busy: saving}}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Add diet order</Text>}
        </TouchableOpacity>

        {/* Diet orders */}
        <View style={styles.ordersHeader}><Text style={styles.title}>Diet Orders</Text></View>
        <Text style={styles.empty}>Diet orders are not connected yet.</Text>
      </View>
    </>
  );
};

export default DietNutritionTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  headingRow: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  body: {fontSize: 13, color: '#173B63', flexShrink: 1},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  link: {fontSize: 13, color: '#126797', textDecorationLine: 'underline'},
  patientCard: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12, marginVertical: 16},
  patientName: {fontSize: 14, fontWeight: '700', color: '#173B63'},
  orderHeading: {backgroundColor: '#E5F3F4', borderRadius: 6, padding: 12},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  input: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, color: '#173B63', fontSize: 13},
  textarea: {minHeight: 86, textAlignVertical: 'top', marginBottom: 10},
  checkRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14},
  checkbox: {width: 18, height: 18, borderWidth: 1, borderColor: '#94A3B8', borderRadius: 3, alignItems: 'center', justifyContent: 'center'},
  saveButton: {backgroundColor: '#126797', borderRadius: 6, padding: 12, alignItems: 'center', marginTop: 10},
  savingButton: {opacity: 0.6},
  buttonText: {color: '#FFFFFF', fontWeight: '700', fontSize: 13},
  ordersHeader: {backgroundColor: '#E5F3F4', padding: 12, marginTop: 18, borderTopLeftRadius: 6, borderTopRightRadius: 6},
  empty: {borderWidth: 1, borderColor: '#DBE5EF', padding: 18, textAlign: 'center', color: '#71849A', fontSize: 12},
});
