import React from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ClipboardCheck, Package} from 'lucide-react-native';

const ConsumableAuditTab = () => {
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

      {/* Issued items */}
      <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.itemColumn]}>Medicine / Consumable</Text>
            <Text style={styles.headerText}>Type</Text>
            <Text style={styles.headerText}>Issued</Text>
            <Text style={styles.headerText}>Given / Used</Text>
            <Text style={styles.headerText}>Returned</Text>
            <Text style={styles.headerText}>Net billed</Text>
            <Text style={styles.headerText}>Unreconciled</Text>
          </View>
          <Text style={styles.empty}>Audit items are not connected yet.</Text>
        </View>
      </ScrollView>

      {/* Charge summary */}
      <View style={styles.summaryGrid}>
        {['Pharmacy charged', 'Returns credited', 'Pharmacy on bill', 'Consumables charged', 'Consumable returns credited', 'Consumables on bill'].map(label => (
          <View key={label} style={styles.summaryCard}>
            <Text style={styles.muted}>{label}</Text>
            <Text style={styles.value}>Not available</Text>
          </View>
        ))}
      </View>
      <View style={styles.variance}>
        <Text style={styles.varianceText}>Open variance value</Text>
        <Text style={styles.varianceText}>Not available</Text>
      </View>

      {/* Nurse sign-off */}
      <View style={styles.signatureCard}>
        <View style={styles.heading}>
          <ClipboardCheck size={20} color="#946200" />
          <View style={styles.headingText}>
            <Text style={styles.title}>Assigned Nurse Sign-off</Text>
            <Text style={styles.muted}>Audit sign-off details are not connected yet.</Text>
          </View>
        </View>
        <Text style={styles.label}>Signing As</Text>
        <View style={styles.readOnly}><Text style={styles.body}>Not available</Text></View>
        <Text style={styles.label}>Remarks</Text>
        <View style={styles.readOnly}><Text style={styles.muted}>Not available</Text></View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity disabled style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Sign Off Audit</Text></TouchableOpacity>
        <TouchableOpacity disabled style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: true}}><Text style={styles.disabledText}>Refresh Audit</Text></TouchableOpacity>
      </View>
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
  headerText: {color: '#FFFFFF', fontSize: 12, fontWeight: '700', width: 110, paddingHorizontal: 10},
  itemColumn: {width: 180},
  empty: {padding: 16, textAlign: 'center', color: '#71849A', fontSize: 12},
  summaryGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  summaryCard: {flexGrow: 1, flexBasis: '45%', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12},
  value: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 6},
  variance: {backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FED7AA', borderRadius: 6, padding: 12, marginTop: 14, flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  varianceText: {fontSize: 12, fontWeight: '700', color: '#A45309'},
  signatureCard: {backgroundColor: '#FFF8DF', borderWidth: 1, borderColor: '#FFE3A1', borderRadius: 6, padding: 12, marginTop: 16},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16},
  disabledButton: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 10},
  disabledText: {fontSize: 12, fontWeight: '600', color: '#94A3B8'},
});
