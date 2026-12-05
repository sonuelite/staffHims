import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Circle, LockKeyhole} from 'lucide-react-native';

const checks = [
  {label: 'Discharge summary signed', source: 'Discharge Summary'},
  {label: 'Nursing notes & vitals chart complete', source: 'IPD CPOE'},
  {label: 'Medication administration record closed', source: 'IPD CPOE'},
  {label: 'Consumable audit signed', source: 'Ward Store'},
  {label: 'Investigation reports attached', source: 'IPD CPOE'},
  {label: 'Consent forms scanned', source: 'MRD'},
];

const FinalChartLockTab = () => {
  return (
    <View style={styles.card}>
      {/* Chart lock heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><LockKeyhole size={20} color="#C83B3B" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Final Chart Lock</Text>
          <Text style={styles.muted}>Responsible: Duty Nurse / Ward In-charge</Text>
        </View>
      </View>

      {/* Required checks */}
      <View style={styles.checkList}>
        {checks.map(check => (
          <View key={check.label} style={styles.checkCard}>
            <Circle size={17} color="#94A3B8" />
            <View style={styles.checkDetails}>
              <Text style={styles.checkTitle}>{check.label}</Text>
              <Text style={styles.source}>{check.source}</Text>
              <Text style={styles.muted}>Status not available</Text>
            </View>
            <Text style={styles.status}>Unavailable</Text>
          </View>
        ))}
      </View>

      <View style={styles.notice}>
        <Text style={styles.noticeText}>Chart checks and locking are not connected yet.</Text>
      </View>
      <TouchableOpacity disabled style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: true}}>
        <LockKeyhole size={15} color="#94A3B8" />
        <Text style={styles.disabledText}>Lock Final Chart</Text>
      </TouchableOpacity>
    </View>
  );
};

export default FinalChartLockTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12},
  headingText: {flex: 1},
  icon: {backgroundColor: '#FEECEC', borderRadius: 6, padding: 9},
  title: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  checkList: {gap: 8, marginTop: 16},
  checkCard: {flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12},
  checkDetails: {flex: 1},
  checkTitle: {fontSize: 13, fontWeight: '700', color: '#173B63'},
  source: {fontSize: 11, color: '#526984', marginTop: 4},
  status: {fontSize: 11, color: '#71849A'},
  notice: {backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FED7AA', borderRadius: 6, padding: 12, marginTop: 16},
  noticeText: {fontSize: 12, color: '#A45309'},
  disabledButton: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E9EEF3', borderRadius: 6, padding: 12, marginTop: 16},
  disabledText: {fontSize: 13, fontWeight: '700', color: '#94A3B8'},
});
