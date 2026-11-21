import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, Linking, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';
import * as ImagePicker from 'expo-image-picker';

export default function HelpScreen({ topClearance, user, orders, language = 'en', onBack }) {
  const t = value => tr(language, value);
  const [issue, setIssue] = useState('');
  const [tickets, setTickets] = useState([]);
  const [category, setCategory] = useState('Service delay');
  const [orderRef, setOrderRef] = useState(orders[0]?.orderNumber || orders[0]?.id || '');
  const [contactMethod, setContactMethod] = useState('Phone call');
  const [callbackTime, setCallbackTime] = useState('Any time');
  const [evidence, setEvidence] = useState(null);

  const complaintCategories = ['Service delay', 'Order status or assignment', 'Notifications or app issue', 'Provider conduct', 'Price or payment', 'Missing or incorrect items', 'Safety concern', 'Other'];
  const chooseEvidence = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert(t('Photo access needed'), t('Allow photo library access to attach evidence.'));
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.75 });
    if (!result.canceled) setEvidence(result.assets[0]);
  };

  const submitTicket = async () => {
    if (!issue.trim()) return Alert.alert(t('Required'), t('Please describe your issue first.'));
    const ticketId = 'TKT-' + Math.floor(10000 + Math.random() * 90000);
    const data = {
      ticketId,
      userId: user.uid,
      userPhone: user.phone,
      orderRef: orderRef || 'General complaint',
      category,
      contactMethod,
      callbackTime,
      description: issue.trim(),
      evidenceUri: evidence?.uri || null,
      status: 'Open'
    };
    try {
      await addDoc(collection(db, 'complaints'), { ...data, createdAt: serverTimestamp() });
    } catch (error) {
      console.error('Failed to submit complaint:', error);
      Alert.alert(t('Could not submit complaint'), error.message || t('Check your connection and Firestore complaint rules, then try again.'));
      return;
    }
    setTickets(prev => [data, ...prev]);
    setIssue('');
    setEvidence(null);
    Alert.alert(t('Complaint Registered'), language === 'bn' ? `টিকিট ${ticketId} তৈরি হয়েছে।` : `Ticket ${ticketId} was submitted.`);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('Help Desk & Complaints')}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <KeyboardSafeScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.directCallCard} onPress={() => Linking.openURL('tel:+918167481272')}>
          <Ionicons name="call" size={22} color="#ffffff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.callTitle}>{t('Call Help Desk (+91 81674 81272)')}</Text>
            <Text style={styles.callSub}>{t('30–60 min emergency service-er bishod jante call korun')}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('Register a Complaint')}</Text>
          <Text style={styles.label}>{t('ISSUE TYPE')}</Text>
          <View style={styles.chips}>{complaintCategories.map(item => <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{language === 'bn' ? ({ 'Service delay': 'পরিষেবায় দেরি', 'Order status or assignment': 'অর্ডারের অবস্থা বা প্রদানকারী নিয়োগ', 'Notifications or app issue': 'বিজ্ঞপ্তি বা অ্যাপের সমস্যা', 'Provider conduct': 'পরিষেবা প্রদানকারীর আচরণ', 'Price or payment': 'মূল্য বা পেমেন্ট', 'Missing or incorrect items': 'জিনিস অনুপস্থিত বা ভুল', 'Safety concern': 'নিরাপত্তা সংক্রান্ত', Other: 'অন্যান্য' }[item]) : item}</Text></TouchableOpacity>)}</View>
          <Text style={styles.label}>{t('RELATED BOOKING')}</Text>
          <View style={styles.chips}><TouchableOpacity onPress={() => setOrderRef('')} style={[styles.chip, !orderRef && styles.chipActive]}><Text style={[styles.chipText, !orderRef && styles.chipTextActive]}>{t('No specific booking')}</Text></TouchableOpacity>{orders.map(order => { const id = order.orderNumber || order.id; return <TouchableOpacity key={id} onPress={() => setOrderRef(id)} style={[styles.chip, orderRef === id && styles.chipActive]}><Text style={[styles.chipText, orderRef === id && styles.chipTextActive]}>{id}</Text></TouchableOpacity>; })}</View>
          <Text style={styles.label}>{t('PREFERRED CONTACT')}</Text>
          <View style={styles.chips}>{['Phone call', 'SMS', 'In-app reply'].map(item => <TouchableOpacity key={item} onPress={() => setContactMethod(item)} style={[styles.chip, contactMethod === item && styles.chipActive]}><Text style={[styles.chipText, contactMethod === item && styles.chipTextActive]}>{language === 'bn' ? ({ 'Phone call': 'ফোন কল', SMS: 'SMS', 'In-app reply': 'অ্যাপে উত্তর' }[item]) : item}</Text></TouchableOpacity>)}</View>
          <Text style={styles.label}>{t('CALLBACK TIME')}</Text>
          <TextInput style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} placeholderTextColor="#94a3b8" value={callbackTime} onChangeText={setCallbackTime} placeholder={t('e.g. 4 PM to 6 PM')} />
          <Text style={styles.label}>{t('DESCRIBE YOUR ISSUE')}</Text>
          <TextInput
            style={[styles.textArea, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={4}
            placeholder={t('Write about delayed arrival, overcharging, or missing market items...')}
            value={issue}
            onChangeText={setIssue}
          />
          <TouchableOpacity style={styles.evidenceButton} onPress={chooseEvidence}><Ionicons name="image-outline" size={18} color="#059669" /><Text style={styles.evidenceText}>{evidence ? (evidence.fileName || t('Evidence photo selected')) : t('Attach a photo (optional)')}</Text></TouchableOpacity>
          <TouchableOpacity style={styles.submitBtn} onPress={submitTicket}>
            <Text style={styles.submitText}>{t('Submit Complaint Ticket')}</Text>
          </TouchableOpacity>
        </View>

        {tickets.map(t => (
          <View key={t.ticketId} style={styles.ticketCard}>
            <Text style={styles.ticketId}>{t.ticketId} • {t.status}</Text>
            <Text style={styles.ticketDesc}>{t.description}</Text>
          </View>
        ))}
        </KeyboardSafeScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  directCallCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#059669',
    padding: 16, borderRadius: 16, marginBottom: 14
  },
  callTitle: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  callSub: { color: '#d1fae5', fontSize: 11, marginTop: 2 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6 },
  textArea: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0',
    borderRadius: 12, padding: 12, fontSize: 13, textAlignVertical: 'top'
  },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 7 }, chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 18, backgroundColor: '#f1f5f9' }, chipActive: { backgroundColor: '#d1fae5', borderWidth: 1, borderColor: '#6ee7b7' }, chipText: { fontSize: 11, color: '#475569', fontWeight: '600' }, chipTextActive: { color: '#047857' }, evidenceButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }, evidenceText: { color: '#059669', fontSize: 12, fontWeight: '700' },
  submitBtn: { backgroundColor: '#e11d48', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  ticketCard: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', padding: 12, borderRadius: 12, marginBottom: 8 },
  ticketId: { fontSize: 12, fontWeight: '800', color: '#9f1239' },
  ticketDesc: { fontSize: 12, color: '#334155', marginTop: 4 }
});
