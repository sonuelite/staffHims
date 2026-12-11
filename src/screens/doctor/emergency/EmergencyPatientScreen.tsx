import React, {useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Ambulance, ClipboardList, RefreshCw, Search, X} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import DoctorHeader from '../../../components/doctorHeader/DoctorHeader';
import {getEmergencyReferrals} from '../../../network/api';
import type {EmergencyReferralResponse} from '../../../network/api';
import type {RootState} from '../../../store/store';
import type {EmergencyStackParamList} from '../../../navigator/DoctorTabNavigator';

type ReferralFilter = 'total' | 'RED' | 'ORANGE' | 'YELLOW' | 'mlc';

const EmergencyPatientScreen = ({navigation}: NativeStackScreenProps<EmergencyStackParamList, 'EmergencyPatients'>) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [result, setResult] = useState<EmergencyReferralResponse | null>(null);
  const [page, setPage] = useState(1);
  const [refreshCount, setRefreshCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<ReferralFilter>('total');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    const fetchEmergencyPatients = async () => {
      if (!accessToken || !entityId) {
        setError('Unable to load referrals. Please check your session.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const response = await getEmergencyReferrals(accessToken, entityId, page, controller.signal);
        if (!controller.signal.aborted) {
          setResult(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load emergency referrals. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    fetchEmergencyPatients();
    return () => controller.abort();
  }, [accessToken, entityId, page, refreshCount]);

  const formatReferralDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const filteredReferrals = result?.data.filter(referral => {
    const matchesFilter = selectedFilter === 'total' ||
      (selectedFilter === 'mlc' ? referral.is_mlc : referral.triage_level === selectedFilter);
    const query = searchText.trim().toLowerCase();
    const matchesSearch = !query || [referral.patient_name, referral.uhid, referral.referral_no]
      .some(value => value?.toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  }) ?? [];

  return (
    <View style={styles.screen}>
      <DoctorHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Emergency queue overview */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <Ambulance size={23} color="#fff" />
          </View>
          <View style={styles.bannerText}>
            <Text style={styles.title}>Emergency Referrals & Triage Queue</Text>
            <Text style={styles.subtitle}>Emergency patient log and triage</Text>
          </View>
        </View>

        <View style={styles.summary}>
          <Text style={styles.filterHeading}>Filter referrals</Text>
          <View style={styles.filterRow}>
            {([
              {key: 'total', label: 'Total Referrals', count: result?.stats.total, badge: styles.totalBadge, text: styles.totalText},
              {key: 'RED', label: 'RED (Level 1)', count: result?.stats.red, badge: styles.redBadge, text: styles.redText},
              {key: 'ORANGE', label: 'ORANGE (Level 2)', count: result?.stats.orange, badge: styles.orangeBadge, text: styles.orangeText},
              {key: 'YELLOW', label: 'YELLOW (Level 3)', count: result?.stats.yellow, badge: styles.yellowBadge, text: styles.yellowText},
              {key: 'mlc', label: 'MLC Cases', count: result?.stats.mlc, badge: styles.mlcBadge, text: styles.mlcText},
            ] as const).map(filter => (
              <TouchableOpacity key={filter.key} style={[styles.badge, filter.badge, selectedFilter === filter.key && styles.selectedFilter]} onPress={() => setSelectedFilter(filter.key)} accessibilityRole="button" accessibilityState={{selected: selectedFilter === filter.key}} accessibilityLabel={`${filter.label}: ${filter.count ?? 'unavailable'}`}>
                <Text style={filter.text}>{filter.label}: {filter.count ?? '—'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.filterHint}>Search and filters apply to the current page. Counts show all referrals.</Text>
        </View>

        {/* Emergency patient list */}
        <View style={styles.listCard}>
          <View style={styles.listHeader}>
            <ClipboardList size={19} color="#fff" />
            <Text style={styles.listTitle}>Emergency Patient Triage Listing</Text>
            <TouchableOpacity onPress={() => setRefreshCount(current => current + 1)} disabled={loading} accessibilityRole="button" accessibilityLabel="Refresh emergency referrals" accessibilityState={{disabled: loading}}><RefreshCw size={20} color="#fff" /></TouchableOpacity>
          </View>
          <View style={styles.searchContainer}>
            <Search size={19} color="#71849A" />
            <TextInput
              style={styles.searchInput}
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search name, UHID or referral number"
              placeholderTextColor="#71849A"
              accessibilityLabel="Search by patient name, UHID or referral number"
              autoCorrect={false}
            />
            {!!searchText && <TouchableOpacity onPress={() => setSearchText('')} accessibilityRole="button" accessibilityLabel="Clear search"><X size={19} color="#71849A" /></TouchableOpacity>}
          </View>
          {loading && <ActivityIndicator size="large" color="#145C98" style={styles.loading} />}
          {!!error && <View style={styles.emptyState}><Text style={styles.emptyTitle}>{error}</Text><TouchableOpacity onPress={() => setRefreshCount(current => current + 1)} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></TouchableOpacity></View>}
          {!loading && !error && !!result && filteredReferrals.length === 0 && <View style={styles.emptyState}><ClipboardList size={30} color="#9BAFC1" /><Text style={styles.emptyTitle}>{selectedFilter === 'total' && !searchText.trim() ? 'No emergency referrals found.' : 'No matching referrals on this page.'}</Text></View>}
          {!loading && !error && filteredReferrals.map(referral => (
            <TouchableOpacity key={referral.id} style={styles.patientCard} onPress={() => navigation.navigate('Bundle', {referral})} accessibilityRole="button" accessibilityLabel={`Open emergency bundles for ${referral.patient_name || referral.referral_no}`}>
              <View style={styles.cardHeading}>
                <View style={styles.referralInfo}><Text style={styles.referralNo}>{referral.referral_no}</Text><Text style={styles.muted}>{formatReferralDate(referral.createdAt)}</Text></View>
                <View style={[styles.badge, referral.triage_level === 'RED' ? styles.redBadge : referral.triage_level === 'ORANGE' ? styles.orangeBadge : referral.triage_level === 'YELLOW' ? styles.yellowBadge : styles.totalBadge]}><Text style={referral.triage_level === 'RED' ? styles.redText : referral.triage_level === 'ORANGE' ? styles.orangeText : referral.triage_level === 'YELLOW' ? styles.yellowText : styles.totalText}>{referral.triage_level || 'Not available'}</Text></View>
              </View>
              <Text style={styles.patientName}>{referral.patient_name || 'Not available'}</Text>
              <Text style={styles.muted}>{referral.uhid || 'UHID unavailable'}{referral.uhid_type ? ` · ${referral.uhid_type}` : ''}</Text>
              <Text style={styles.muted}>Age: {referral.age || 'Not available'} · Gender: {referral.gender || 'Not available'}</Text>
              {!!referral.triage_level_desc && <Text style={styles.muted}>{referral.triage_level_desc}</Text>}
              <View style={styles.divider} />
              <Text style={styles.detailLabel}>Accompanied by</Text>
              <Text style={styles.detailText}>{referral.brought_by_name || 'Not available'}{referral.brought_by_relationship ? ` (${referral.brought_by_relationship})` : ''}</Text>
              {!!referral.brought_by_contact && <Text style={styles.muted}>{referral.brought_by_contact}</Text>}
              <Text style={styles.detailLabel}>Consultant</Text>
              <Text style={styles.detailText}>{referral.admitting_consultant_name || 'Not available'}</Text>
              {!!referral.consultant_digital_sign && <Text style={styles.signed}>{referral.consultant_digital_sign}</Text>}
              <View style={styles.cardFooter}>
                <Text style={referral.is_mlc ? styles.redText : styles.totalText}>{referral.is_mlc ? 'MLC Case' : 'Non-MLC'}</Text>
                <Text style={styles.statusText}>{referral.status || 'Status unavailable'}</Text>
              </View>
              {referral.is_mlc && !!referral.mlc_causes?.length && <Text style={styles.muted}>{referral.mlc_causes.join(', ')}</Text>}
              {referral.is_revisit && <Text style={styles.revisit}>Revisit</Text>}
            </TouchableOpacity>
          ))}
          {!loading && !error && !!result && result.totalPages > 1 && <View style={styles.pagination}>
            <TouchableOpacity style={[styles.pageButton, page <= 1 && styles.disabled]} disabled={page <= 1} onPress={() => setPage(current => current - 1)} accessibilityRole="button"><Text style={styles.pageButtonText}>Previous</Text></TouchableOpacity>
            <Text style={styles.muted}>Page {result.page} of {result.totalPages}</Text>
            <TouchableOpacity style={[styles.pageButton, page >= result.totalPages && styles.disabled]} disabled={page >= result.totalPages} onPress={() => setPage(current => current + 1)} accessibilityRole="button"><Text style={styles.pageButtonText}>Next</Text></TouchableOpacity>
          </View>}
        </View>
      </ScrollView>
    </View>
  );
};

export default EmergencyPatientScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F2F6FA'},
  content: {padding: 16, paddingBottom: 24},
  banner: {backgroundColor: '#145C98', borderTopLeftRadius: 10, borderTopRightRadius: 10, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12},
  bannerIcon: {width: 44, height: 44, borderRadius: 9, backgroundColor: '#3579B1', alignItems: 'center', justifyContent: 'center'},
  bannerText: {flex: 1},
  title: {color: '#fff', fontSize: 17, fontWeight: '700'},
  subtitle: {color: '#D9EAF7', fontSize: 12, marginTop: 4},
  summary: {backgroundColor: '#fff', borderBottomLeftRadius: 10, borderBottomRightRadius: 10, padding: 14},
  filterHeading: {fontSize: 13, fontWeight: '700', color: '#31516D', marginBottom: 10},
  filterRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  selectedFilter: {borderColor: '#145C98'},
  filterHint: {fontSize: 11, color: '#71849A', marginTop: 10},
  badge: {borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 2, borderColor: 'transparent'},
  totalBadge: {backgroundColor: '#E8EDF4'},
  redBadge: {backgroundColor: '#FEE7E7'},
  orangeBadge: {backgroundColor: '#FFF0DF'},
  yellowBadge: {backgroundColor: '#FFF8D5'},
  mlcBadge: {backgroundColor: '#F0EAFE'},
  totalText: {fontSize: 11, color: '#334E68', fontWeight: '700'},
  redText: {fontSize: 11, color: '#C93535', fontWeight: '700'},
  orangeText: {fontSize: 11, color: '#C45E10', fontWeight: '700'},
  yellowText: {fontSize: 11, color: '#977000', fontWeight: '700'},
  mlcText: {fontSize: 11, color: '#7041B8', fontWeight: '700'},
  listCard: {backgroundColor: '#fff', borderRadius: 10, marginTop: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#DFE8F1'},
  listHeader: {backgroundColor: '#145C98', padding: 15, flexDirection: 'row', alignItems: 'center', gap: 8},
  listTitle: {color: '#fff', fontSize: 15, fontWeight: '700', flex: 1},
  searchContainer: {flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, marginTop: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: '#D9E5EF', borderRadius: 8, backgroundColor: '#F8FBFE'},
  searchInput: {flex: 1, color: '#173B63', fontSize: 14, paddingVertical: 10, paddingHorizontal: 8},
  emptyState: {alignItems: 'center', paddingHorizontal: 24, paddingVertical: 42},
  emptyTitle: {fontSize: 14, fontWeight: '700', color: '#31516D', textAlign: 'center', marginTop: 12},
  loading: {paddingVertical: 40},
  retry: {fontSize: 13, color: '#126797', fontWeight: '700', marginTop: 12},
  patientCard: {marginHorizontal: 12, marginTop: 12, padding: 16, borderWidth: 1, borderColor: '#D9E5EF', borderLeftWidth: 4, borderLeftColor: '#3B82B6', borderRadius: 10, backgroundColor: '#F8FBFE'},
  cardHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  referralInfo: {flex: 1},
  referralNo: {fontSize: 13, fontWeight: '700', color: '#126797'},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  patientName: {fontSize: 18, fontWeight: '700', color: '#173B63', marginTop: 14},
  divider: {height: 1, backgroundColor: '#DFE8F1', marginVertical: 12},
  detailLabel: {fontSize: 11, fontWeight: '700', color: '#647B91', marginTop: 10, textTransform: 'uppercase'},
  detailText: {fontSize: 13, color: '#233C57', marginTop: 3},
  signed: {fontSize: 11, color: '#1E7B4F', marginTop: 4},
  cardFooter: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#DFE8F1'},
  statusText: {fontSize: 12, fontWeight: '700', color: '#31516D'},
  revisit: {fontSize: 11, fontWeight: '700', color: '#977000', marginTop: 8},
  pagination: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14},
  pageButton: {backgroundColor: '#145C98', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 10},
  pageButtonText: {color: '#fff', fontSize: 12, fontWeight: '700'},
  disabled: {opacity: 0.4},
});
