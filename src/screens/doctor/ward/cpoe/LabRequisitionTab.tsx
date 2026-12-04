import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Check, Mic, TestTubeDiagonal} from 'lucide-react-native';
import {useSelector} from 'react-redux';

import CpoeDropdown from '../../../../components/cpoeDropdown/CpoeDropdown';
import {createCpoeInvestigationOrder, getCpoeLaboratoryTestList, getCpoePorters} from '../../../../network/api';
import type {CpoeLaboratoryTest, CpoePorter, CreateCpoeLaboratoryOrderPayload} from '../../../../network/api';
import type {RootState} from '../../../../store/store';
import type {Patient} from '../WardScreen';

type Props = {
  patient: Patient;
};

const LabRequisitionTab = ({patient}: Props) => {
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const entityId = useSelector((state: RootState) => state.auth.user?.primary_entity_id);
  const [tests, setTests] = useState<CpoeLaboratoryTest[]>([]);
  const [selectedTestIds, setSelectedTestIds] = useState<number[]>([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [testsError, setTestsError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [porters, setPorters] = useState<CpoePorter[]>([]);
  const [porter, setPorter] = useState('');
  const [porterOpen, setPorterOpen] = useState(false);
  const [loadingPorters, setLoadingPorters] = useState(false);
  const [portersError, setPortersError] = useState('');
  const [porterRetryCount, setPorterRetryCount] = useState(0);
  const [dictation, setDictation] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [order, setOrder] = useState('');
  const [specimen, setSpecimen] = useState('');
  const [collectionTime, setCollectionTime] = useState('');
  const [verbal, setVerbal] = useState(false);
  const [fasting, setFasting] = useState(false);
  const [indication, setIndication] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setTests([]);
    setSelectedTestIds([]);
    if (!accessToken || !entityId || !patient.uid) {
      setLoadingTests(false);
      setTestsError('Unable to load laboratory tests. Check your session and patient details.');
      return () => controller.abort();
    }

    const fetchLaboratoryTestList = async () => {
      setLoadingTests(true);
      setTestsError('');
      try {
        const response = await getCpoeLaboratoryTestList(accessToken, entityId, patient.uid, controller.signal);
        if (!controller.signal.aborted) {
          setTests(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setTestsError('Unable to load laboratory tests. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingTests(false);
        }
      }
    };

    fetchLaboratoryTestList();
    return () => controller.abort();
  }, [accessToken, entityId, patient.uid, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    setPorters([]);
    setPorter('');
    setPorterOpen(false);
    if (!accessToken || !entityId || !patient.uid) {
      setLoadingPorters(false);
      setPortersError('Unable to load porters. Check your session and patient details.');
      return () => controller.abort();
    }

    const fetchPorterList = async () => {
      setLoadingPorters(true);
      setPortersError('');
      try {
        const response = await getCpoePorters(accessToken, entityId, patient.uid, controller.signal);
        if (!controller.signal.aborted) {
          setPorters(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setPortersError('Unable to load porters. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPorters(false);
        }
      }
    };

    fetchPorterList();
    return () => controller.abort();
  }, [accessToken, entityId, patient.uid, porterRetryCount]);

  const handleSelectLaboratoryTest = (testId: number) => {
    setSelectedTestIds(current => current.includes(testId)
      ? current.filter(id => id !== testId)
      : [...current, testId]);
  };

  // const handleSaveLabRequisition = async () => {
  //   if (savingRef.current) {
  //     return;
  //   }
  //   if (!accessToken || !entityId || !patient.uid || !patient.patient_id || !patient.ipd_admission_id || !patient.current_doctor_id) {
  //     Alert.alert('Missing information', 'A valid session, patient admission and assigned doctor are required to place an order.');
  //     return;
  //   }
  //   if (selectedTestIds.length === 0 || !order.trim() || !indication.trim()) {
  //     Alert.alert('Required fields', 'Select at least one laboratory test and enter the order and clinical indication.');
  //     return;
  //   }
  //   const selectedPorter = porters.find(item => String(item.employee_id) === porter);
  //   if (!selectedPorter) {
  //     Alert.alert('Required field', 'Select the porter carrying the patient.');
  //     return;
  //   }
  //   const porterName = selectedPorter.full_name || [selectedPorter.first_name, selectedPorter.middle_name, selectedPorter.last_name].filter(Boolean).join(' ');
  //   const payload: CreateCpoeLaboratoryOrderPayload = {
  //     patient_id: patient.patient_id,
  //     ipd_admission_id: patient.ipd_admission_id,
  //     dr_id: patient.current_doctor_id,
  //     order_type: 'LAB',
  //     laboratory_id: selectedTestIds[0],
  //     laboratory_ids: selectedTestIds,
  //     radiology_id: null,
  //     priority,
  //     order: order.trim(),
  //     order_details: order.trim(),
  //     clinical_notes: indication.trim(),
  //     clinical_indication: indication.trim(),
  //     verbal_order: verbal,
  //     specimen: specimen.trim(),
  //     collection_time: collectionTime.trim(),
  //     fasting_required: fasting,
  //     porter_employee_id: selectedPorter.employee_id,
  //     porter_name: [porterName, selectedPorter.employee_code].filter(Boolean).join(' - '),
  //   };

  //   savingRef.current = true;
  //   setSaving(true);
  //   try {
  //     await createCpoeInvestigationOrder(accessToken, entityId, patient.uid, payload);
  //     setSelectedTestIds([]);
  //     setPriority('Routine');
  //     setOrder('');
  //     setSpecimen('');
  //     setCollectionTime('');
  //     setVerbal(false);
  //     setFasting(false);
  //     setIndication('');
  //     setPorter('');
  //     Alert.alert('Success', 'Lab requisition created successfully.');
  //   } catch {
  //     Alert.alert('Unable to confirm order', 'Check the laboratory orders before trying again to avoid creating a duplicate.');
  //   } finally {
  //     savingRef.current = false;
  //     setSaving(false);
  //   }
  // };

  const handleSaveLabRequisition = async () => {
  if (savingRef.current) {
    return;
  }

  if (
    !accessToken ||
    !entityId ||
    !patient.uid ||
    !patient.patient_id ||
    !patient.ipd_admission_id ||
    !patient.current_doctor_id
  ) {
    Alert.alert(
      'Missing information',
      'A valid session, patient admission and assigned doctor are required to place an order.',
    );
    return;
  }

  if (
    selectedTestIds.length === 0 ||
    !order.trim() ||
    !indication.trim()
  ) {
    Alert.alert(
      'Required fields',
      'Select at least one laboratory test and enter the order and clinical indication.',
    );
    return;
  }

  const selectedPorter = porters.find(
    item => String(item.employee_id) === porter,
  );

  if (!selectedPorter) {
    Alert.alert(
      'Required field',
      'Select the porter carrying the patient.',
    );
    return;
  }

  const porterName =
    selectedPorter.full_name ||
    [
      selectedPorter.first_name,
      selectedPorter.middle_name,
      selectedPorter.last_name,
    ]
      .filter(Boolean)
      .join(' ');

  const payload: CreateCpoeLaboratoryOrderPayload = {
    patient_id: patient.patient_id,
    ipd_admission_id: patient.ipd_admission_id,
    dr_id: patient.current_doctor_id,
    order_type: 'LAB',
    laboratory_id: selectedTestIds[0],
    laboratory_ids: selectedTestIds,
    radiology_id: null,
    priority,
    order: order.trim(),
    order_details: order.trim(),
    clinical_notes: indication.trim(),
    clinical_indication: indication.trim(),
    verbal_order: verbal,
    specimen: specimen.trim(),
    collection_time: collectionTime.trim(),
    fasting_required: fasting,
    porter_employee_id: selectedPorter.employee_id,
    porter_name: [
      porterName,
      selectedPorter.employee_code,
    ]
      .filter(Boolean)
      .join(' - '),
  };

  savingRef.current = true;
  setSaving(true);

  try {
    const response = await createCpoeInvestigationOrder(
      accessToken,
      entityId,
      patient.uid,
      payload,
    );

    // Print API response during development
    if (__DEV__) {
      console.log(
        'Save Lab Requisition API Response:',
        JSON.stringify(response, null, 2),
      );
    }

    // Reset form fields
    setSelectedTestIds([]);
    setPriority('Routine');
    setOrder('');
    setSpecimen('');
    setCollectionTime('');
    setVerbal(false);
    setFasting(false);
    setIndication('');
    setPorter('');

    Alert.alert(
      'Success',
      'Lab requisition created successfully.',
    );
  } catch (error) {
    if (__DEV__) {
      console.log(
        'Save Lab Requisition API Error:',
        error instanceof Error
          ? error.message
          : 'Unknown error',
      );
    }

    Alert.alert(
      'Unable to confirm order',
      'Check the laboratory orders before trying again to avoid creating a duplicate.',
    );
  } finally {
    savingRef.current = false;
    setSaving(false);
  }
};

  return (
    <>
      {/* Lab dictation */}
      <View style={styles.card}>
        <View style={styles.headingRow}>
          <Mic size={18} color="#126797" />
          <Text style={styles.body}>Dictate lab tests or type the round conversation below.</Text>
        </View>
        <TextInput
          value={dictation}
          onChangeText={setDictation}
          multiline
          placeholder="Type or paste the round conversation here..."
          placeholderTextColor="#94A3B8"
          style={[styles.input, styles.textarea]}
        />
        <View style={styles.headingRow}>
          <Text style={styles.muted}>Text processing is not available yet.</Text>
          <TouchableOpacity onPress={() => setDictation('')}>
            <Text style={styles.link}>Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Patient and laboratory order */}
      <View style={styles.card}>
        <Text style={styles.title}>Laboratory</Text>
        <Text style={styles.muted}>Laboratory Investigation Order &amp; Monitoring</Text>

        <View style={styles.patientCard}>
          <Text style={styles.patientName}>{patient.patient_name || 'Patient'}</Text>
          <Text style={styles.muted}>IPD No: {patient.ipd_no || 'Not available'}</Text>
          <Text style={styles.muted}>
            {patient.department_name || 'Department unavailable'} · {patient.ward_name || 'Ward unavailable'} · Bed {patient.bed_number || 'unavailable'}
          </Text>
        </View>

        <View style={styles.headingRow}>
          <TestTubeDiagonal size={20} color="#087F8C" />
          <Text style={styles.title}>Laboratory Order</Text>
        </View>
        <Text style={styles.muted}>Raise laboratory investigation orders for the admitted patient.</Text>

        <Text style={styles.label}>Select Laboratory Test <Text style={styles.required}>*</Text></Text>
        <View style={styles.notice}>
          {loadingTests && <ActivityIndicator color="#126797" />}
          {!!testsError && <>
            <Text style={styles.muted}>{testsError}</Text>
            <TouchableOpacity onPress={() => setRetryCount(current => current + 1)} accessibilityRole="button">
              <Text style={styles.link}>Retry</Text>
            </TouchableOpacity>
          </>}
          {!loadingTests && !testsError && tests.length === 0 && <Text style={styles.muted}>No laboratory tests available.</Text>}
          {tests.map(test => {
            const selected = selectedTestIds.includes(test.id);
            return (
              <TouchableOpacity key={test.id} style={styles.testRow} onPress={() => handleSelectLaboratoryTest(test.id)} accessibilityRole="checkbox" accessibilityState={{checked: selected}}>
                <View style={styles.checkbox}>{selected && <Check size={14} color="#126797" />}</View>
                <Text style={styles.body}>{test.test_name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Order Type</Text>
        <View style={styles.readOnly}><Text style={styles.body}>Laboratory</Text></View>
        <CpoeDropdown
          label="Priority"
          placeholder="Select priority"
          options={['Routine', 'Urgent', 'STAT'].map(item => ({id: item, label: item}))}
          value={priority}
          onSelect={value => { setPriority(value); setPriorityOpen(false); }}
          open={priorityOpen}
          onToggle={() => setPriorityOpen(!priorityOpen)}
          searchable={false}
        />

        <Text style={styles.label}>Order <Text style={styles.required}>*</Text></Text>
        <TextInput value={order} onChangeText={setOrder} placeholder="Enter order / investigation details..." placeholderTextColor="#94A3B8" style={styles.input} />
        <Text style={styles.label}>Specimen</Text>
        <TextInput value={specimen} onChangeText={setSpecimen} placeholder="Enter specimen" placeholderTextColor="#94A3B8" style={styles.input} />
        <Text style={styles.label}>Collection Time</Text>
        <TextInput value={collectionTime} onChangeText={setCollectionTime} placeholder="Enter collection time" placeholderTextColor="#94A3B8" style={styles.input} />

        <TouchableOpacity style={styles.checkRow} onPress={() => setVerbal(!verbal)} accessibilityRole="checkbox" accessibilityState={{checked: verbal}}>
          <View style={styles.checkbox}>{verbal && <Check size={14} color="#126797" />}</View>
          <Text style={styles.body}>Verbal / telephonic order</Text>
        </TouchableOpacity>
        <Text style={styles.muted}>Read back and countersign within 24 hours.</Text>
        <TouchableOpacity style={styles.checkRow} onPress={() => setFasting(!fasting)} accessibilityRole="checkbox" accessibilityState={{checked: fasting}}>
          <View style={styles.checkbox}>{fasting && <Check size={14} color="#126797" />}</View>
          <Text style={styles.body}>Fasting sample required</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Clinical indication &amp; special instructions <Text style={styles.required}>*</Text></Text>
        <TextInput value={indication} onChangeText={setIndication} multiline placeholder="Enter clinical indication & special instructions..." placeholderTextColor="#94A3B8" style={[styles.input, styles.textarea]} />
        {/* Porter selection */}
        <CpoeDropdown
          label="Porter's name carrying patient"
          placeholder="Select Employee"
          options={porters.map(item => ({
            id: String(item.employee_id),
            label: item.full_name || [item.first_name, item.middle_name, item.last_name].filter(Boolean).join(' '),
          }))}
          value={porter}
          required
          open={porterOpen}
          onToggle={() => setPorterOpen(!porterOpen)}
          onSelect={value => { setPorter(value); setPorterOpen(false); }}
          disabled={loadingPorters || !!portersError}
          emptyText="No porters available."
        />
        {loadingPorters && <ActivityIndicator color="#126797" />}
        {!!portersError && <View>
          <Text style={styles.muted}>{portersError}</Text>
          <TouchableOpacity onPress={() => setPorterRetryCount(current => current + 1)} accessibilityRole="button">
            <Text style={styles.link}>Retry</Text>
          </TouchableOpacity>
        </View>}

        <Text style={styles.noticeText}>Sample collection is not available yet.</Text>
        <TouchableOpacity onPress={handleSaveLabRequisition} disabled={saving} style={[styles.saveButton, saving && styles.savingButton]} accessibilityRole="button" accessibilityState={{disabled: saving, busy: saving}}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Raise Lab Requisition</Text>}
        </TouchableOpacity>

        {/* Laboratory orders */}
        <View style={styles.ordersHeader}><Text style={styles.label}>Laboratory Orders</Text></View>
        <Text style={styles.empty}>Laboratory orders are not connected yet.</Text>
      </View>
    </>
  );
};

export default LabRequisitionTab;

const styles = StyleSheet.create({
  card: {backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DBE5EF', padding: 14, marginBottom: 12},
  headingRow: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10},
  title: {fontSize: 16, fontWeight: '700', color: '#173B63'},
  body: {fontSize: 13, color: '#173B63', flexShrink: 1},
  muted: {fontSize: 12, color: '#71849A', marginTop: 4},
  link: {fontSize: 13, color: '#126797', textDecorationLine: 'underline'},
  patientCard: {borderWidth: 1, borderColor: '#DBE5EF', borderRadius: 6, padding: 12, marginVertical: 16},
  patientName: {fontSize: 14, fontWeight: '700', color: '#173B63'},
  label: {fontSize: 13, fontWeight: '700', color: '#173B63', marginTop: 16, marginBottom: 6},
  required: {color: '#DE3030'},
  input: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, color: '#173B63', fontSize: 13},
  textarea: {minHeight: 86, textAlignVertical: 'top', marginBottom: 10},
  readOnly: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  notice: {borderWidth: 1, borderColor: '#D3E0EC', borderRadius: 6, padding: 12, backgroundColor: '#F8FAFC'},
  checkRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14},
  testRow: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6},
  checkbox: {width: 18, height: 18, borderWidth: 1, borderColor: '#94A3B8', borderRadius: 3, alignItems: 'center', justifyContent: 'center'},
  noticeText: {fontSize: 12, color: '#71849A', marginTop: 16},
  saveButton: {backgroundColor: '#126797', borderRadius: 6, padding: 12, alignItems: 'center', marginTop: 10},
  savingButton: {opacity: 0.6},
  buttonText: {color: '#FFFFFF', fontWeight: '700', fontSize: 13},
  ordersHeader: {backgroundColor: '#E5F3F4', paddingHorizontal: 12, marginTop: 18, borderTopLeftRadius: 6, borderTopRightRadius: 6},
  empty: {borderWidth: 1, borderColor: '#DBE5EF', padding: 18, textAlign: 'center', color: '#71849A', fontSize: 12},
});
