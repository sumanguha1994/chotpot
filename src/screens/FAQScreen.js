import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FAQS } from '../data/faqs';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';

export default function FAQScreen({ topClearance, language = 'en', onBack }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const index = language === 'bn' ? 1 : 0;
  const visible = useMemo(() => FAQS.map((item, i) => ({ ...item, id: i })).filter(item =>
    `${item.q[index]} ${item.a[index]} ${item.category}`.toLowerCase().includes(search.trim().toLowerCase())
  ), [index, search]);
  return <View style={styles.screen}>
    <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
      <TouchableOpacity onPress={onBack} style={styles.back}><Ionicons name="arrow-back" size={20} color="#0f172a" /></TouchableOpacity>
      <Text style={styles.title}>{tr(language, 'Frequently Asked Questions')}</Text>
    </View>
    <KeyboardSafeScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.intro}>{tr(language, 'Find answers about services, bookings, location, payments and your account.')}</Text>
      <TextInput value={search} onChangeText={setSearch} placeholder={tr(language, 'Search questions')} placeholderTextColor="#94a3b8" style={[styles.search, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
      {visible.map(item => <View key={item.id} style={styles.card}>
        <TouchableOpacity style={styles.question} onPress={() => setExpanded(expanded === item.id ? null : item.id)}>
          <View style={{ flex: 1 }}><Text style={styles.category}>{item.category}</Text><Text style={styles.q}>{item.q[index]}</Text></View>
          <Ionicons name={expanded === item.id ? 'chevron-up' : 'chevron-down'} size={18} color="#059669" />
        </TouchableOpacity>
        {expanded === item.id && <Text style={styles.answer}>{item.a[index]}</Text>}
      </View>)}
      {!visible.length && <Text style={styles.empty}>{tr(language, 'No matching questions. Try another search.')}</Text>}
    </KeyboardSafeScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' }, header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }, title: { flex: 1, color: '#0f172a', fontWeight: '800', fontSize: 17 }, content: { padding: 16, paddingBottom: 30 },
  intro: { fontSize: 13, color: '#64748b', lineHeight: 20, marginBottom: 14 }, search: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, marginBottom: 12, color: '#0f172a' },
  card: { backgroundColor: '#fff', borderRadius: 14, marginBottom: 9, overflow: 'hidden' }, question: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14 }, category: { fontSize: 10, fontWeight: '800', color: '#059669', marginBottom: 4 }, q: { fontSize: 14, fontWeight: '700', color: '#0f172a', lineHeight: 20 }, answer: { fontSize: 13, color: '#475569', lineHeight: 21, paddingHorizontal: 14, paddingBottom: 15 }, empty: { textAlign: 'center', padding: 20, color: '#64748b' }
});
