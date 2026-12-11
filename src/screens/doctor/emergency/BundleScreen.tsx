import React from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ArrowLeft, ClipboardList} from 'lucide-react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';
import type {EmergencyStackParamList} from '../../../navigator/DoctorTabNavigator';

const bundles = [
  {name: 'ACS / STEMI Bundle', color: '#3478EA'},
  {name: 'Acute Stroke Bundle', color: '#F97316'},
  {name: 'Sepsis / Septic Shock Bundle', color: '#346EE4'},
  {name: 'Polytrauma / Massive Transfusion Bundle', color: '#D99A00'},
  {name: 'Anaphylaxis / Severe Allergic Reaction Bundle', color: '#24BF69'},
];

const BundleScreen = ({navigation, route}: NativeStackScreenProps<EmergencyStackParamList, 'Bundle'>) => {
  const {referral} = route.params;

  return (
    <View style={styles.screen}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to emergency referrals">
          <ArrowLeft size={18} color="#21476B" />
          <Text style={styles.backText}>Back to referrals</Text>
        </TouchableOpacity>

        {/* Selected referral details */}
        <View style={styles.patientCard}>
          <Text style={styles.patientName}>{referral.patient_name || 'Patient name unavailable'}</Text>
          <View style={styles.patientDetails}>
            <Text style={styles.detailBadge}>{referral.gender || 'Gender unavailable'}{referral.age ? ` · ${referral.age}` : ''}</Text>
            <Text style={styles.detailBadge}>{referral.uhid || 'UHID unavailable'}</Text>
            {!!referral.triage_level && <Text style={styles.triageBadge}>{referral.triage_level}</Text>}
          </View>
          <Text style={styles.referralText}>Referral: {referral.referral_no}</Text>
          <Text style={styles.referralText}>Status: {referral.status || 'Not available'}</Text>
          <Text style={styles.unavailable}>Vitals and allergy information unavailable</Text>
        </View>

        {/* Emergency bundle selection */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}><ClipboardList size={20} color="#1769AA" /></View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.sectionTitle}>Emergency Bundles</Text>
              <Text style={styles.sectionSubtitle}>Medication</Text>
            </View>
          </View>
          <Text style={styles.notice}>Bundle orders are not available yet.</Text>
          {bundles.map(bundle => (
            <View key={bundle.name} style={[styles.bundleCard, {backgroundColor: bundle.color}]}>
              <Text style={styles.bundleName}>{bundle.name}</Text>
              <Text style={styles.bundleDescription}>Order details unavailable</Text>
            </View>
          ))}
          <View style={styles.pharmacyCard}>
            <Text style={styles.pharmacyTitle}>Pharmacy Status</Text>
            <Text style={styles.pharmacyText}>Pharmacy information is unavailable.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default BundleScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  content: {padding: 16, paddingBottom: 28},
  backButton: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, paddingHorizontal: 14, paddingVertical: 11},
  backText: {color: '#21476B', fontWeight: '700', fontSize: 13},
  patientCard: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', borderLeftWidth: 4, borderLeftColor: '#F05A45', padding: 16, marginTop: 14},
  patientName: {fontSize: 20, fontWeight: '700', color: '#173B63'},
  patientDetails: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  detailBadge: {backgroundColor: '#EEF4FA', color: '#31516D', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '600'},
  triageBadge: {backgroundColor: '#FEE7E7', color: '#C93535', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '700'},
  referralText: {fontSize: 12, color: '#526D85', marginTop: 10},
  unavailable: {fontSize: 12, color: '#71849A', marginTop: 12},
  section: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#DFE8F1', marginTop: 16, padding: 16},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  sectionIcon: {width: 38, height: 38, borderRadius: 10, backgroundColor: '#EAF3FC', alignItems: 'center', justifyContent: 'center'},
  sectionTitleContainer: {flex: 1},
  sectionTitle: {fontSize: 17, fontWeight: '700', color: '#173B63'},
  sectionSubtitle: {fontSize: 12, color: '#71849A', marginTop: 2},
  notice: {fontSize: 12, color: '#71849A', marginTop: 14, marginBottom: 2},
  bundleCard: {borderRadius: 12, padding: 18, marginTop: 12, minHeight: 92, justifyContent: 'center'},
  bundleName: {fontSize: 16, fontWeight: '700', color: '#fff'},
  bundleDescription: {fontSize: 12, color: '#fff', marginTop: 8},
  pharmacyCard: {borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 10, padding: 16, marginTop: 16},
  pharmacyTitle: {fontSize: 15, fontWeight: '700', color: '#087C78'},
  pharmacyText: {fontSize: 12, color: '#71849A', marginTop: 8},
});
