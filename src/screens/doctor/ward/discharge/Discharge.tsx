import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import type {RouteProp} from '@react-navigation/native';
import {ArrowLeft} from 'lucide-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {RootStackParamList} from '../../../../navigator/StackNavigator';
import DischargeTab from './DischargeTab';
import DischargeSummaryTab from './DischargeSummaryTab';
import ConsumableAuditTab from './ConsumableAuditTab';
import FinalChartLockTab from './FinalChartLockTab';
import FinancialReviewTab from './FinancialReviewTab';

const tabs = [
  'Discharge Initiated',
  'Discharge Summary',
  'Consumable Audit',
  'Final Chart Lock',
  'Financial Review',
  'Ledger Clearance',
];

const Discharge = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'Discharge'>>();
  const {patient} = route.params;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(tabs[0]);

  return (
    <View style={[styles.screen, {paddingTop: insets.top}]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
          <ArrowLeft size={22} color="#173B63" />
        </TouchableOpacity>
        <Text style={styles.heading}>Discharge</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 16}]}>
        {/* Selected patient */}
        <View style={styles.patientCard}>
          <Text style={styles.patientName}>{patient.patient_name || 'Patient'}</Text>
          <Text style={styles.patientDetails}>{[patient.age, patient.gender, patient.uhid].filter(Boolean).join(' · ')}</Text>
          <Text style={styles.patientDetails}>{[patient.ipd_no, patient.ward_name, patient.doctor_name].filter(Boolean).join(' · ')}</Text>
        </View>

        {/* Discharge stages */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map((item, index) => (
            <TouchableOpacity key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.activeTab]} accessibilityRole="tab" accessibilityState={{selected: tab === item}}>
              <Text style={[styles.tabText, tab === item && styles.activeTabText]}>{index + 1}. {item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={tab === tabs[0] ? styles.visible : styles.hidden}>
          <DischargeTab key={`${patient.uid}-${patient.ipd_admission_id}`} patient={patient} />
        </View>
        <View style={tab === tabs[1] ? styles.visible : styles.hidden}>
          <DischargeSummaryTab key={`${patient.uid}-${patient.ipd_admission_id}`} patient={patient} isActive={tab === tabs[1]} />
        </View>
        {tab === tabs[2] && <ConsumableAuditTab key={`${patient.uid}-${patient.ipd_admission_id}`} patient={patient} />}
        {tab === tabs[3] && <FinalChartLockTab />}
        {tab === tabs[4] && <FinancialReviewTab />}
        {tab !== tabs[0] && tab !== tabs[1] && tab !== tabs[2] && tab !== tabs[3] && tab !== tabs[4] && <View style={styles.emptyCard}>
          <Text style={styles.sectionTitle}>{tab}</Text>
          <Text style={styles.emptyText}>This section is not available yet.</Text>
        </View>}
      </ScrollView>
    </View>
  );
};

export default Discharge;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  header: {backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16},
  heading: {fontSize: 20, fontWeight: '700', color: '#173B63'},
  content: {padding: 14},
  patientCard: {backgroundColor: '#E5F3FC', borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 10, padding: 14, marginBottom: 12},
  patientName: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  patientDetails: {fontSize: 12, color: '#526984', marginTop: 6},
  tabs: {gap: 8, paddingBottom: 12},
  tab: {borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#FFFFFF'},
  activeTab: {backgroundColor: '#126797'},
  tabText: {fontSize: 12, fontWeight: '600', color: '#526984'},
  activeTabText: {color: '#FFFFFF'},
  visible: {display: 'flex'},
  hidden: {display: 'none'},
  emptyCard: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 16},
  sectionTitle: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  emptyText: {fontSize: 13, color: '#71849A', marginTop: 10},
});
