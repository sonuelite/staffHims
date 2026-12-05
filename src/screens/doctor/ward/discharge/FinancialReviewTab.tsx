import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ReceiptText, Wallet} from 'lucide-react-native';

const FinancialReviewTab = () => {
  return (
    <View style={styles.card}>
      {/* Financial review heading */}
      <View style={styles.heading}>
        <View style={styles.icon}><Wallet size={20} color="#087F8C" /></View>
        <View style={styles.headingText}>
          <Text style={styles.title}>Financial Review</Text>
          <Text style={styles.muted}>Responsible: Billing</Text>
        </View>
      </View>

      {/* Payer information */}
      <Text style={styles.sectionTitle}>Payment details</Text>
      <View style={styles.detailsCard}>
        {['Payment route', 'Payer / TPA', 'Policy / referral no.', 'Sanctioned amount'].map(label => (
          <View key={label} style={styles.detailRow}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>Not available</Text>
          </View>
        ))}
      </View>

      {/* Bill breakdown */}
      <Text style={styles.sectionTitle}>Bill breakdown</Text>
      <View style={styles.emptyCard}>
        <ReceiptText size={20} color="#94A3B8" />
        <Text style={styles.emptyTitle}>Bill details unavailable</Text>
        <Text style={styles.empty}>The billing breakdown is not connected yet.</Text>
      </View>

      {/* Bill totals */}
      <Text style={styles.sectionTitle}>Bill summary</Text>
      <View style={styles.totalsCard}>
        {['Gross bill', 'Payer covers', 'Advance paid', 'Pharmacy credit', 'Net patient payable'].map(label => (
          <View key={label} style={[styles.totalRow, label === 'Net patient payable' && styles.payableRow]}>
            <Text style={[styles.totalLabel, label === 'Net patient payable' && styles.payableText]}>{label}</Text>
            <Text style={[styles.totalValue, label === 'Net patient payable' && styles.payableText]}>Not available</Text>
          </View>
        ))}
      </View>
      <Text style={styles.muted}>Financial review and bill approval are not connected yet.</Text>
      <TouchableOpacity disabled style={styles.disabledButton} accessibilityRole="button" accessibilityState={{disabled: true}}>
        <ReceiptText size={16} color="#94A3B8" />
        <Text style={styles.disabledText}>Approve Final Bill</Text>
      </TouchableOpacity>
    </View>
  );
};

export default FinancialReviewTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12},
  headingText: {flex: 1},
  icon: {backgroundColor: '#E5F3F4', borderRadius: 6, padding: 9},
  title: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 8},
  sectionTitle: {fontSize: 14, fontWeight: '700', color: '#173B63', marginTop: 20, marginBottom: 10},
  detailsCard: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 8, paddingHorizontal: 12},
  detailRow: {paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DBE5EF'},
  label: {fontSize: 12, color: '#71849A'},
  value: {fontSize: 13, fontWeight: '600', color: '#173B63', marginTop: 4},
  emptyCard: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 8, backgroundColor: '#F8FAFC', padding: 20, alignItems: 'center'},
  emptyTitle: {fontSize: 13, fontWeight: '700', color: '#526984', marginTop: 8},
  empty: {textAlign: 'center', color: '#71849A', fontSize: 12, marginTop: 4},
  totalsCard: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 8, overflow: 'hidden'},
  totalRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DBE5EF'},
  totalLabel: {fontSize: 13, color: '#526984', flexShrink: 1},
  totalValue: {fontSize: 13, fontWeight: '600', color: '#173B63'},
  payableRow: {backgroundColor: '#E5F3F4'},
  payableText: {fontWeight: '700', color: '#075C68'},
  disabledButton: {flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: '#E9EEF3', borderRadius: 6, padding: 12, marginTop: 16},
  disabledText: {fontSize: 13, fontWeight: '700', color: '#94A3B8'},
});
