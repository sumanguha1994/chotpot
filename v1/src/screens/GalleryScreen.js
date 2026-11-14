import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

const ITEMS = [
  { emoji: '🍛', tag: 'PARTY CHEF', title: 'Birthday Catering (40 Guests)', sub: 'Full-Day Chef Booking' },
  { emoji: '🛁', tag: 'DEEP CLEANING', title: 'Bathroom Stain Removal', sub: 'Completed in 90 mins' },
  { emoji: '💡', tag: 'ELECTRICIAN', title: 'Inverter & House Wiring', sub: 'Long Work • Verified Pro' },
  { emoji: '🧺', tag: 'GO TO MARKET', title: 'Fresh Morning Sobji & Chicken', sub: 'Delivered in 38 mins' }
];

export default function GalleryScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Work Gallery</Text>
        <Text style={styles.sub}>Real work by our verified local pros</Text>
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {ITEMS.map((item, idx) => (
          <View key={idx} style={styles.card}>
            <View style={styles.thumb}>
              <Text style={{ fontSize: 38 }}>{item.emoji}</Text>
            </View>
            <View style={{ padding: 10 }}>
              <Text style={styles.tag}>{item.tag}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSub}>{item.sub}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#ffffff', padding: 18, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  grid: { padding: 14, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48.5%', backgroundColor: '#ffffff', borderRadius: 16, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  thumb: { height: 100, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  tag: { fontSize: 10, fontWeight: '800', color: '#059669' },
  cardTitle: { fontSize: 12, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  cardSub: { fontSize: 10, color: '#64748b', marginTop: 2 }
});
