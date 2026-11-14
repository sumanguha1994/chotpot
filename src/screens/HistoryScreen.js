import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { tr } from '../config/localization';

const PAST = [
  { id: 'CP-8104', date: '12 NOV 2026', title: 'Bathroom Deep Cleaning', price: 399, mode: 'service', sub: 'Deep Clean ₹399' },
  { id: 'CP-7921', date: '05 NOV 2026', title: 'Go To Market (Chicken + Sobji)', price: 460, mode: 'market', sub: 'Above ₹200 + ₹50 Runner Fee' }
];

export default function HistoryScreen({ topClearance, language = 'en', onReorder, onHelp }) {
  const t = value => tr(language, value);
  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <Text style={styles.title}>{t('Booking History')}</Text>
        <Text style={styles.sub}>{t('Past orders & one-tap repeat')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {PAST.map(item => (
          <View key={item.id} style={styles.card}>
            <View style={styles.row}>
              <View>
                <Text style={styles.date}>{item.date} • #{item.id}</Text>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.meta}>Completed • Platform Fee ₹0</Text>
              </View>
              <Text style={styles.price}>₹{item.price}</Text>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.repeatBtn}
                onPress={() => onReorder({ name: item.title, subtitle: item.sub, mode: item.mode })}
              >
                <Text style={styles.repeatText}>{t('Book Again')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.helpBtn} onPress={onHelp}>
                <Text style={styles.helpText}>{t('Need Help?')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#ffffff', paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 10, fontWeight: '800', color: '#94a3b8' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  meta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  price: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  repeatBtn: { flex: 1, backgroundColor: '#ecfdf5', paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  repeatText: { color: '#059669', fontSize: 12, fontWeight: '800' },
  helpBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  helpText: { color: '#475569', fontSize: 12, fontWeight: '700' }
});
