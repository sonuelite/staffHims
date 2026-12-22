import React, {useState} from 'react';
import {KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {ClipboardCheck, LogOut, X} from 'lucide-react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import CpoeDropdown from '../../../components/cpoeDropdown/CpoeDropdown';
import type {EmergencyReferral} from '../../../network/api';

interface Props {
  referral: EmergencyReferral;
  onClose: () => void;
}

const DischargePatientModal = ({referral, onClose}: Props) => {
  const [dischargeType, setDischargeType] = useState('home');
  const [dischargeTypeOpen, setDischargeTypeOpen] = useState(false);
  const [dischargeNote, setDischargeNote] = useState('');

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay}>
        <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modal}>
            <View style={styles.header}>
              <View style={styles.headerIcon}><LogOut size={20} color="#fff" /></View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Discharge Patient</Text>
                <Text style={styles.subtitle}>{referral.patient_name || 'Patient name unavailable'} · {referral.uhid || 'UHID unavailable'}</Text>
              </View>
              <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close discharge patient modal"><X size={22} color="#276749" /></TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              {/* Patient identification */}
              <View style={styles.patientNotice}><Text style={styles.patientNoticeText}>UHID: {referral.uhid || 'Not available'}</Text></View>
              {/* Discharge details */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIcon}><ClipboardCheck size={20} color="#1769AA" /></View>
                  <View style={styles.headerText}>
                    <Text style={styles.cardTitle}>Discharge Initiated</Text>
                    <Text style={styles.cardSubtitle}>Responsible: Treating Doctor</Text>
                  </View>
                  <Text style={styles.status}>Not available</Text>
                </View>
                <View style={styles.details}>
                  <View style={styles.detail}><Text style={styles.label}>ADMITTED ON</Text><Text style={styles.value}>Not available</Text></View>
                  <View style={styles.detail}><Text style={styles.label}>INITIATED BY</Text><Text style={styles.value}>Not available</Text></View>
                  <View style={styles.detail}><Text style={styles.label}>INITIATED AT</Text><Text style={styles.value}>Not available</Text></View>
                  <View style={styles.detail}>
                    <CpoeDropdown label="DISCHARGE TYPE" placeholder="Select discharge type" options={[{id: 'home', label: 'Home'}]} value={dischargeType} onSelect={id => {setDischargeType(id); setDischargeTypeOpen(false);}} open={dischargeTypeOpen} onToggle={() => setDischargeTypeOpen(open => !open)} searchable={false} />
                  </View>
                </View>
                <Text style={styles.noteLabel}>ER Discharge Note <Text style={styles.required}>*</Text></Text>
                <TextInput style={styles.note} value={dischargeNote} onChangeText={setDischargeNote} multiline textAlignVertical="top" placeholder="e.g. Patient stable, vitals within normal limits. Advised follow-up in 3 days." placeholderTextColor="#94A3B8" />
                <Text style={styles.notice}>Discharge actions are unavailable until the required API is connected.</Text>
              </View>
            </ScrollView>
            <View style={styles.footer}>
              <TouchableOpacity style={styles.holdButton} disabled accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.holdText}>Put on Hold</Text></TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} disabled accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.submitText}>Initiate Discharge</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default DischargePatientModal;

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: 12},
  keyboard: {maxHeight: '100%'},
  modal: {backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', maxHeight: '100%'},
  header: {backgroundColor: '#E7F8EF', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16},
  headerIcon: {backgroundColor: '#059669', borderRadius: 9, padding: 9},
  headerText: {flex: 1},
  title: {color: '#173B32', fontSize: 18, fontWeight: '700'},
  subtitle: {color: '#526D62', fontSize: 12, marginTop: 4},
  body: {padding: 16},
  patientNotice: {backgroundColor: '#ECFDF3', borderLeftWidth: 3, borderLeftColor: '#22A45D', borderRadius: 6, padding: 12},
  patientNoticeText: {color: '#286846', fontSize: 12, fontWeight: '600'},
  card: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, padding: 14, marginTop: 16},
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  cardIcon: {backgroundColor: '#EAF3FC', borderRadius: 9, padding: 9},
  cardTitle: {color: '#173B63', fontSize: 15, fontWeight: '700'},
  cardSubtitle: {color: '#71849A', fontSize: 12, marginTop: 4},
  status: {color: '#71849A', fontSize: 11},
  details: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, marginTop: 8},
  detail: {width: '48%', flexGrow: 1},
  label: {color: '#526D85', fontSize: 11, fontWeight: '700', marginTop: 14},
  value: {color: '#173B63', fontSize: 13, marginTop: 8},
  noteLabel: {color: '#173B63', fontSize: 13, fontWeight: '700', marginTop: 18, marginBottom: 7},
  required: {color: '#DE3030'},
  note: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 7, color: '#173B63', paddingHorizontal: 10, paddingVertical: 9, fontSize: 13, minHeight: 100},
  notice: {color: '#71849A', fontSize: 12, lineHeight: 18, marginTop: 14},
  footer: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: '#DFE8F1'},
  holdButton: {backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 11, opacity: 0.6},
  holdText: {color: '#92400E', fontWeight: '700', fontSize: 12},
  submitButton: {backgroundColor: '#059669', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 11, opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 12},
});
