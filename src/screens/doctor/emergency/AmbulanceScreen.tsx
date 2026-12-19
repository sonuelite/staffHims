import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {Activity, Ambulance, BedDouble, HeartPulse, MapPin, UserRound} from 'lucide-react-native';
import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';

const AmbulanceScreen = () => {
  return (
    <View style={styles.screen}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Receiving board overview */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Ambulance size={23} color="#fff" /></View>
          <View style={styles.bannerText}>
            <Text style={styles.title}>Ambulance Receiving Board</Text>
            <Text style={styles.subtitle}>Inbound patients and pre-hospital information</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Ambulance size={20} color="#E11D48" />
          <Text style={styles.sectionTitle}>Inbound Ambulances</Text>
          <Text style={styles.sampleBadge}>Sample</Text>
        </View>
        <Text style={styles.sampleNotice}>Example data for layout preview</Text>

        {/* Example inbound patient card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeading}>
              <Text style={styles.ambulanceName}>LifeLine-7 (ALS)</Text>
              <View style={styles.badgeRow}>
                <Text style={styles.alsBadge}>ALS · Advanced Life Support</Text>
                <Text style={styles.triageBadge}>YELLOW · Level 3: Urgent</Text>
              </View>
            </View>
            <View style={styles.etaBox}>
              <Text style={styles.etaLabel}>ETA</Text>
              <Text style={styles.etaValue}>&lt;1 min</Text>
            </View>
          </View>
          <View style={styles.incidentRow}>
            <MapPin size={15} color="#71849A" />
            <Text style={styles.incidentText}>Incident: Green Park Apartments, Block C</Text>
          </View>

          <View style={styles.patientPanel}>
            <Text style={styles.patientName}>Demo Arjun Mehta</Text>
            <Text style={styles.patientDetails}>67 years · Male</Text>
            <Text style={styles.condition}>Syncope</Text>
            <Text style={styles.description}>Brief fainting episode, now conscious and oriented</Text>
            <View style={styles.bayRow}>
              <BedDouble size={15} color="#E11D48" />
              <Text style={styles.bayText}>Assigned bay: Resuscitation Bay 2</Text>
            </View>
          </View>

          {/* Example transit vitals */}
          <View style={styles.telemetryHeader}>
            <HeartPulse size={17} color="#E11D48" />
            <Text style={styles.telemetryTitle}>Bedside Telemetry</Text>
          </View>
          <Text style={styles.rhythm}>ECG: Sinus rhythm</Text>
          <View style={styles.vitalsGrid}>
            {[
              {label: 'HR (bpm)', value: '76'},
              {label: 'BP (mmHg)', value: '132/84'},
              {label: 'SpO₂', value: '98%'},
              {label: 'RR (/min)', value: '16'},
              {label: 'Pain', value: '0/10'},
              {label: 'GCS', value: '15/15'},
            ].map(vital => (
              <View key={vital.label} style={styles.vitalCard}>
                <Text style={styles.vitalLabel}>{vital.label}</Text>
                <Text style={styles.vitalValue}>{vital.value}</Text>
              </View>
            ))}
          </View>
          <View style={styles.interventions}>
            <Activity size={16} color="#526D85" />
            <Text style={styles.interventionsText}>Recent interventions: 0</Text>
          </View>
          <View style={styles.paramedicRow}>
            <UserRound size={16} color="#71849A" />
            <Text style={styles.paramedicText}>Paramedic: <Text style={styles.paramedicName}>Priya Nair, NRP</Text></Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default AmbulanceScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  content: {padding: 16, paddingBottom: 28},
  banner: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#173B63', borderRadius: 12, padding: 16},
  bannerIcon: {width: 44, height: 44, borderRadius: 10, backgroundColor: '#E11D48', alignItems: 'center', justifyContent: 'center'},
  bannerText: {flex: 1, marginLeft: 12},
  title: {fontSize: 18, fontWeight: '700', color: '#fff'},
  subtitle: {fontSize: 12, color: '#D9E8F5', marginTop: 4},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22},
  sectionTitle: {flex: 1, fontSize: 16, fontWeight: '700', color: '#173B63'},
  sampleBadge: {fontSize: 11, fontWeight: '700', color: '#876000', backgroundColor: '#FFF3CD', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 6, overflow: 'hidden'},
  sampleNotice: {fontSize: 12, color: '#71849A', marginTop: 6, marginBottom: 12},
  card: {backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE8F1', borderTopWidth: 3, borderTopColor: '#F59E0B', borderRadius: 12, padding: 15},
  cardHeader: {flexDirection: 'row', alignItems: 'flex-start', gap: 10},
  cardHeading: {flex: 1},
  ambulanceName: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  badgeRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8},
  alsBadge: {fontSize: 11, color: '#C93535', backgroundColor: '#FEE7E7', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, overflow: 'hidden'},
  triageBadge: {fontSize: 11, color: '#A35B00', backgroundColor: '#FFF0C2', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, overflow: 'hidden'},
  etaBox: {backgroundColor: '#F5F8FB', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center'},
  etaLabel: {fontSize: 10, color: '#71849A', fontWeight: '700'},
  etaValue: {fontSize: 14, color: '#173B63', fontWeight: '700', marginTop: 3},
  incidentRow: {flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12},
  incidentText: {flex: 1, fontSize: 12, color: '#71849A'},
  patientPanel: {backgroundColor: '#F5F8FB', borderWidth: 1, borderColor: '#E5EDF5', borderRadius: 10, padding: 12, marginTop: 14},
  patientName: {fontSize: 15, fontWeight: '700', color: '#173B63'},
  patientDetails: {fontSize: 12, color: '#71849A', marginTop: 4},
  condition: {fontSize: 13, fontWeight: '700', color: '#E11D48', marginTop: 8},
  description: {fontSize: 12, color: '#526D85', lineHeight: 18, marginTop: 4},
  bayRow: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10},
  bayText: {flex: 1, fontSize: 12, fontWeight: '600', color: '#173B63'},
  telemetryHeader: {flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16},
  telemetryTitle: {fontSize: 13, fontWeight: '700', color: '#173B63'},
  rhythm: {fontSize: 12, color: '#526D85', marginTop: 6},
  vitalsGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginTop: 10},
  vitalCard: {width: '31.5%', borderWidth: 1, borderColor: '#DFE8F1', borderRadius: 8, alignItems: 'center', paddingVertical: 10},
  vitalLabel: {fontSize: 10, color: '#71849A'},
  vitalValue: {fontSize: 14, fontWeight: '700', color: '#173B63', marginTop: 5},
  interventions: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#E5EDF5', borderRadius: 8, padding: 12, marginTop: 12},
  interventionsText: {fontSize: 12, color: '#526D85'},
  paramedicRow: {flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14},
  paramedicText: {fontSize: 12, color: '#71849A'},
  paramedicName: {fontWeight: '700', color: '#173B63'},
});
