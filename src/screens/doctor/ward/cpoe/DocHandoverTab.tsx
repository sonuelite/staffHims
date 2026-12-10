import React, {useState} from 'react';
import {StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {ChevronDown, ClipboardList} from 'lucide-react-native';

import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

const fields = [
  {key: 'summary', label: '1. Clinical Summary', placeholder: 'Brief clinical summary, diagnosis, current condition, relevant history...'},
  {key: 'stability', label: '2. Clinical Stability / Early Warning Scores', placeholder: 'Clinical stability, vitals, NEWS/EWS score, deterioration concerns...'},
  {key: 'interventions', label: '3. Key Interventions Completed Today', placeholder: 'Procedures, treatments, investigations, interventions completed today...'},
  {key: 'diagnostics', label: '4. Outstanding / Pending Diagnostic Loops', placeholder: 'Pending lab reports, imaging, cultures, consultations, diagnostic follow-up...'},
  {key: 'medications', label: '5. Medication Changes / Stop Order', placeholder: 'New medications, stopped medications, dose changes, special medication instructions...'},
  {key: 'escalation', label: '6. Specific Escalation Triggers', placeholder: 'Specific conditions that require escalation, urgent review, ICU call, consultant call...'},
  {key: 'discharge', label: '7. Discharge / Disposition Plan', placeholder: 'Expected discharge plan, transfer, follow-up, pending discharge requirements...'},
  {key: 'remarks', label: 'Remarks', placeholder: 'Additional remarks...'},
] as const;

type FieldKey = typeof fields[number]['key'];
type HandoverFields = Record<FieldKey, string>;

const emptyFields: HandoverFields = {
  summary: '', stability: '', interventions: '', diagnostics: '',
  medications: '', escalation: '', discharge: '', remarks: '',
};

const DocHandoverTab = ({patient}: Props) => {
  const [form, setForm] = useState<HandoverFields>(emptyFields);
  const date = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  return (
    <>
      {/* Patient and handover details */}
      <View style={styles.card}>
        <View style={styles.detailsRow}>
          <View style={styles.detail}><Text style={styles.muted}>Patient</Text><Text style={styles.value}>{patient.patient_name || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>IPD No.</Text><Text style={styles.value}>{patient.ipd_no || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>Current Doctor</Text><Text style={styles.value}>{patient.doctor_name || 'Not available'}</Text></View>
          <View style={styles.detail}><Text style={styles.muted}>Handover Date</Text><Text style={styles.value}>{date}</Text></View>
        </View>
      </View>

      {/* Doctor handover form */}
      <View style={styles.card}>
        <View style={styles.heading}><ClipboardList size={19} color="#126797" /><Text style={styles.title}>Create Doctor Handover</Text></View>
        <Text style={styles.notice}>Current doctor will change only after acceptance</Text>
        <Text style={styles.label}>Current Doctor <Text style={styles.required}>*</Text></Text>
        <View style={styles.readOnly}><Text style={styles.value}>{patient.doctor_name || 'Not available'}</Text></View>
        <Text style={styles.helper}>Current doctor remains unchanged until handover is accepted.</Text>
        <Text style={styles.label}>Handover To Doctor <Text style={styles.required}>*</Text></Text>
        <View style={styles.select} accessibilityState={{disabled: true}}><Text style={styles.muted}>Select Receiving Doctor</Text><ChevronDown size={18} color="#71849A" /></View>
        <Text style={styles.helper}>Receiving doctor selection is unavailable until the doctor list is connected.</Text>

        {fields.map(field => (
          <View key={field.key}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              value={form[field.key]}
              onChangeText={value => setForm(current => ({...current, [field.key]: value}))}
              placeholder={field.placeholder}
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={styles.textarea}
            />
          </View>
        ))}

        <Text style={styles.label}>Current Doctor E-Signature <Text style={styles.required}>*</Text></Text>
        <View style={styles.signatureRow}>
          <Text style={styles.required}>Signature required</Text>
          <TouchableOpacity style={[styles.outlineButton, styles.disabled]} disabled accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.outlineText}>Sign Handover</Text></TouchableOpacity>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.clearButton} onPress={() => setForm(emptyFields)} accessibilityRole="button"><Text style={styles.clearText}>Clear</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.submitButton, styles.disabled]} disabled accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.submitText}>Create Handover</Text></TouchableOpacity>
        </View>
      </View>

      {/* Handover history */}
      <View style={styles.card}>
        <Text style={styles.title}>Doctor Handover History</Text>
        <Text style={styles.history}>Handover history is unavailable.</Text>
      </View>
    </>
  );
};

export default DocHandoverTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, padding: 16, marginBottom: 12},
  detailsRow: {flexDirection: 'row', flexWrap: 'wrap'},
  detail: {width: '50%', marginBottom: 12},
  muted: {fontSize: 12, color: '#71849A'},
  value: {fontSize: 13, fontWeight: '600', color: '#233C57', marginTop: 4},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: '#E5EDF3', paddingBottom: 12},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  notice: {color: '#B85D00', backgroundColor: '#FFF7ED', padding: 10, marginTop: 12, fontSize: 12},
  label: {fontSize: 13, fontWeight: '700', color: '#233C57', marginTop: 16, marginBottom: 7},
  required: {color: '#D42E38', fontSize: 12, fontWeight: '700'},
  readOnly: {borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  helper: {fontSize: 11, color: '#71849A', marginTop: 6},
  select: {borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  textarea: {borderWidth: 1, borderColor: '#D7E2EC', borderRadius: 6, padding: 12, minHeight: 90, color: '#233C57', fontSize: 13},
  signatureRow: {flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'},
  outlineButton: {borderWidth: 1, borderColor: '#BFD1E2', borderRadius: 6, padding: 10},
  outlineText: {color: '#126797', fontWeight: '700', fontSize: 13},
  disabled: {opacity: 0.5},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22},
  clearButton: {backgroundColor: '#E2E8F0', borderRadius: 6, padding: 12},
  clearText: {color: '#233C57', fontWeight: '700', fontSize: 13},
  submitButton: {backgroundColor: '#126797', borderRadius: 6, padding: 12},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 13},
  history: {textAlign: 'center', color: '#71849A', fontSize: 13, paddingVertical: 30},
});
