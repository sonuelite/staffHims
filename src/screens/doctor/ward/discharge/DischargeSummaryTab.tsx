import React, {useRef, useState} from 'react';
import {StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {ClipboardList, FileSignature} from 'lucide-react-native';

import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

type DischargeMedication = {
  id: number;
  genericName: string;
  brandName: string;
  dosage: string;
  route: string;
  frequency: string;
  duration: string;
};

const DischargeSummaryTab = ({patient}: Props) => {
  const [admissionSource, setAdmissionSource] = useState('');
  const [admissionReason, setAdmissionReason] = useState('');
  const [admissionCondition, setAdmissionCondition] = useState('');
  const [dischargeCondition, setDischargeCondition] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [comorbidities, setComorbidities] = useState('');
  const [surgicalDetails, setSurgicalDetails] = useState('');
  const [treatment, setTreatment] = useState('');
  const [directives, setDirectives] = useState('');
  const [woundCare, setWoundCare] = useState('');
  const [signingRemarks, setSigningRemarks] = useState('');
  const [medications, setMedications] = useState<DischargeMedication[]>([]);
  const nextMedicationId = useRef(0);

  const handleAddMedication = () => {
    const medication: DischargeMedication = {
      id: nextMedicationId.current++,
      genericName: '',
      brandName: '',
      dosage: '',
      route: '',
      frequency: '',
      duration: '',
    };
    setMedications(current => [...current, medication]);
  };

  const handleChangeMedication = (id: number, field: Exclude<keyof DischargeMedication, 'id'>, value: string) => {
    setMedications(current => current.map(item => item.id === id ? {...item, [field]: value} : item));
  };

  const handleRemoveMedication = (id: number) => {
    setMedications(current => current.filter(item => item.id !== id));
  };

  return (
    <View style={styles.card}>
      {/* Summary heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><ClipboardList size={20} color="#087F8C" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Discharge Summary</Text>
          <Text style={styles.muted}>Responsible: Doctor / Records</Text>
        </View>
      </View>
      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Discharge summary</Text>
        <Text style={styles.muted}>Automatic summary and saving are not connected yet. Entries are only kept while this screen is open.</Text>
      </View>

      {/* Clinical summary */}
      <Text style={styles.label}>1. Admission Source</Text>
      <TextInput value={admissionSource} onChangeText={setAdmissionSource} placeholder="Enter admission source" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>2. Reason for Admission / Chief Complaints</Text>
      <TextInput value={admissionReason} onChangeText={setAdmissionReason} placeholder="Enter reason for admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>3. Condition of Patient on Admission</Text>
      <TextInput value={admissionCondition} onChangeText={setAdmissionCondition} placeholder="Enter condition on admission" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>4. Condition of Patient on Discharge</Text>
      <TextInput value={dischargeCondition} onChangeText={setDischargeCondition} placeholder="Enter condition on discharge" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>5. Final Primary Medical Diagnosis</Text>
      <TextInput value={diagnosis} onChangeText={setDiagnosis} placeholder="Enter primary diagnosis" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>6. Associated Comorbidities</Text>
      <TextInput value={comorbidities} onChangeText={setComorbidities} placeholder="Enter associated comorbidities" placeholderTextColor="#94A3B8" style={styles.input} />
      <Text style={styles.label}>7. Surgical / Interventional Details (If Applicable)</Text>
      <TextInput value={surgicalDetails} onChangeText={setSurgicalDetails} multiline placeholder="Enter procedure, date, clinicians and relevant details" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>8. Course in Hospital / Treatment Given</Text>
      <TextInput value={treatment} onChangeText={setTreatment} multiline placeholder="Enter hospital course and treatment" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />

      {/* Discharge medications */}
      <Text style={styles.label}>Discharge Medications</Text>
      <View style={styles.medicationHeader}><Text style={styles.medicationHeaderText}>Medications</Text></View>
      {medications.length === 0 && <Text style={styles.empty}>No medications added yet.</Text>}
      {medications.map((medication, index) => (
        <View key={medication.id} style={styles.medicationCard}>
          <View style={styles.medicationTitleRow}>
            <Text style={styles.title}>Medication {index + 1}</Text>
            <TouchableOpacity onPress={() => handleRemoveMedication(medication.id)} accessibilityRole="button" accessibilityLabel={`Remove medication ${index + 1}`}>
              <Text style={styles.removeText}>Remove</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>Generic name</Text>
          <TextInput value={medication.genericName} onChangeText={value => handleChangeMedication(medication.id, 'genericName', value)} placeholder="Enter generic name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Brand name</Text>
          <TextInput value={medication.brandName} onChangeText={value => handleChangeMedication(medication.id, 'brandName', value)} placeholder="Enter brand name" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Dosage</Text>
          <TextInput value={medication.dosage} onChangeText={value => handleChangeMedication(medication.id, 'dosage', value)} placeholder="Enter dosage" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Route</Text>
          <TextInput value={medication.route} onChangeText={value => handleChangeMedication(medication.id, 'route', value)} placeholder="Enter route" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Frequency</Text>
          <TextInput value={medication.frequency} onChangeText={value => handleChangeMedication(medication.id, 'frequency', value)} placeholder="Enter frequency" placeholderTextColor="#94A3B8" style={styles.input} />
          <Text style={styles.label}>Duration</Text>
          <TextInput value={medication.duration} onChangeText={value => handleChangeMedication(medication.id, 'duration', value)} placeholder="Enter duration" placeholderTextColor="#94A3B8" style={styles.input} />
        </View>
      ))}
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleAddMedication} style={styles.outlineButton} accessibilityRole="button"><Text style={styles.addText}>+ Add Medication</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Import from CPOE Prescriptions</Text></TouchableOpacity>
      </View>

      <Text style={styles.label}>Dietary &amp; Activity Directives</Text>
      <TextInput value={directives} onChangeText={setDirectives} multiline placeholder="Enter dietary and activity directives" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
      <Text style={styles.label}>Wound / Catheter Care</Text>
      <TextInput value={woundCare} onChangeText={setWoundCare} multiline placeholder="Enter wound or catheter care instructions" placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />

      {/* Signature */}
      <View style={styles.signatureCard}>
        <View style={styles.heading}>
          <FileSignature size={20} color="#946200" />
          <View style={styles.headingText}>
            <Text style={styles.title}>Assigned Doctor / Consultant Signature</Text>
            <Text style={styles.muted}>Signing is not connected yet.</Text>
          </View>
        </View>
        <Text style={styles.label}>Assigned Doctor / Consultant</Text>
        <View style={styles.readOnly}><Text style={styles.body}>{patient.doctor_name || 'Not available'}</Text></View>
        <Text style={styles.label}>Signing Remarks</Text>
        <TextInput value={signingRemarks} onChangeText={setSigningRemarks} placeholder="Enter signing remarks" placeholderTextColor="#94A3B8" style={styles.input} />
      </View>

      {/* Summary actions */}
      <View style={styles.actions}>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Save Draft</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Sign &amp; File Summary</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.outlineButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Print</Text></TouchableOpacity>
      </View>
    </View>
  );
};

export default DischargeSummaryTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 10},
  headingText: {flex: 1},
  icon: {backgroundColor: '#E5F3F4', borderRadius: 6, padding: 9},
  title: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  body: {fontSize: 13, color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  notice: {backgroundColor: '#F1F2FF', borderWidth: 1, borderColor: '#D8DEFF', borderRadius: 6, padding: 12, marginTop: 16},
  noticeTitle: {fontSize: 13, fontWeight: '700', color: '#514FB1'},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  input: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, color: '#173B63', fontSize: 13},
  textarea: {minHeight: 90, textAlignVertical: 'top'},
  medicationHeader: {backgroundColor: '#126797', borderTopLeftRadius: 6, borderTopRightRadius: 6, padding: 12},
  medicationHeaderText: {color: '#FFFFFF', fontSize: 13, fontWeight: '700'},
  empty: {borderWidth: 1, borderColor: '#DBE5EF', padding: 16, textAlign: 'center', color: '#71849A', fontSize: 12},
  medicationCard: {borderWidth: 1, borderColor: '#DBE5EF', padding: 12},
  medicationTitleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  removeText: {fontSize: 13, color: '#C53B3B'},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  outlineButton: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 10},
  disabledText: {fontSize: 12, fontWeight: '600', color: '#94A3B8'},
  addText: {fontSize: 12, fontWeight: '600', color: '#126797'},
  signatureCard: {backgroundColor: '#FFF8DF', borderWidth: 1, borderColor: '#FFE3A1', borderRadius: 6, padding: 12, marginTop: 18},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
});
