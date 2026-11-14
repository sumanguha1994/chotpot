import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const HOME_SERVICES = [
  { name: 'Electrician', sub: 'Visit ₹149 • Long Work', icon: 'flash', bg: '#fef3c7', color: '#d97706', mode: 'service' },
  { name: 'Plumber', sub: 'Visit ₹149 • Pipe/Tank', icon: 'water', bg: '#e0f2fe', color: '#0284c7', mode: 'service' },
  { name: 'Bath Cleaner', sub: 'Deep Clean ₹399', icon: 'sparkles', bg: '#ccfbf1', color: '#0d9488', mode: 'service' },
  { name: 'Masseur', sub: 'Home Spa ₹599/hr', icon: 'body', bg: '#f3e8ff', color: '#9333ea', mode: 'service' }
];

const EVENT_SERVICES = [
  { name: 'Party Chef', sub: 'Full Day ₹1,200', icon: 'restaurant', bg: '#ffe4e6', color: '#e11d48', mode: 'service' },
  { name: 'Event Helper', sub: 'Serving ₹600/day', icon: 'wine', bg: '#e0e7ff', color: '#4f46e5', mode: 'service' }
];

const MARKET_SERVICES = [
  { name: 'Fresh Sobji & Fruits', emoji: '🥬', tag: 'Min ₹200 + ₹50 Fee' },
  { name: 'Chicken, Fish & Meat', emoji: '🍗', tag: 'Min ₹200 + ₹50 Fee' },
  { name: 'Custom Market List', emoji: '🛍️', tag: 'Min ₹200 + ₹50 Fee' }
];

export default function HomeScreen({ freeQuota, isVIP, onOpenBooking, onNavigate }) {
  const [search, setSearch] = useState('');

  const match = (txt) => txt.toLowerCase().includes(search.toLowerCase());

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Emerald Header */}
      <View style={styles.header}>
        <View style={styles.topRow}>
          <View style={styles.locRow}>
            <View style={styles.locIcon}>
              <Ionicons name="location" size={16} color="#fcd34d" />
            </View>
            <View>
              <Text style={styles.locLabel}>Current Location</Text>
              <Text style={styles.locValue}>Jhargram / Kolkata ▾</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.quotaPill} onPress={() => onNavigate('wallet')}>
            <Ionicons name="gift" size={14} color="#fcd34d" />
            <Text style={styles.quotaText}>{isVIP ? 'VIP Unlimited' : `${freeQuota}/5 Free Left`}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#94a3b8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Electrician, Plumber, Chef, Sobji..."
            placeholderTextColor="#94a3b8"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <View style={styles.body}>
        {/* Promo Banner */}
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerBadge}>ZERO PLATFORM FEE</Text>
            <Text style={styles.bannerTitle}>First 5 Bookings Free Every Month!</Text>
            <Text style={styles.bannerSub}>Just Visit or Full-Day Work — book trusted locals.</Text>
          </View>
          <Text style={{ fontSize: 34 }}>🎉</Text>
        </View>

        {/* Home & Personal Services */}
        <View style={styles.secHeader}>
          <Text style={styles.secTitle}>Home & Personal Services</Text>
          <Text style={styles.secMeta}>Visit / Long Work</Text>
        </View>
        <View style={styles.grid2}>
          {HOME_SERVICES.filter(s => match(s.name)).map((item) => (
            <TouchableOpacity
              key={item.name}
              style={styles.card}
              onPress={() => onOpenBooking({ name: item.name, subtitle: item.sub, mode: 'service' })}
            >
              <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardSub}>{item.sub}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Party & Full-Day Helpers */}
        <View style={styles.secHeader}>
          <Text style={styles.secTitle}>Party & Full-Day Helpers</Text>
          <Text style={[styles.secMeta, { color: '#ea580c' }]}>Birthday / Event</Text>
        </View>
        <View style={styles.grid2}>
          {EVENT_SERVICES.filter(s => match(s.name)).map((item) => (
            <TouchableOpacity
              key={item.name}
              style={styles.card}
              onPress={() => onOpenBooking({ name: item.name, subtitle: item.sub, mode: 'service' })}
            >
              <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardSub}>{item.sub}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Go To Market (Min ₹200 + ₹50 Charge) */}
        <View style={styles.secHeader}>
          <Text style={styles.secTitle}>Go To Market (Bajar Runner)</Text>
          <View style={styles.minBadge}>
            <Text style={styles.minBadgeText}>Min ₹200 • ₹50 Fee</Text>
          </View>
        </View>
        <View style={styles.grid3}>
          {MARKET_SERVICES.filter(s => match(s.name)).map((m) => (
            <TouchableOpacity
              key={m.name}
              style={styles.marketCard}
              onPress={() => onOpenBooking({ name: m.name, subtitle: 'Min ₹200 items + ₹50 Runner Fee', mode: 'market' })}
            >
              <Text style={{ fontSize: 26, marginBottom: 4 }}>{m.emoji}</Text>
              <Text style={styles.marketTitle}>{m.name}</Text>
              <Text style={styles.marketSub}>Add Item List</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    backgroundColor: '#059669', padding: 20, paddingTop: 14,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  locIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  locLabel: { fontSize: 11, color: '#d1fae5' },
  locValue: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
  quotaPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)'
  },
  quotaText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 16
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13, color: '#0f172a' },
  body: { padding: 16, paddingBottom: 28 },
  banner: {
    backgroundColor: '#f59e0b', borderRadius: 18, padding: 16,
    flexDirection: 'row', alignItems: 'center', marginBottom: 18
  },
  bannerBadge: {
    backgroundColor: 'rgba(255,255,255,0.28)', alignSelf: 'flex-start', color: '#ffffff',
    fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginBottom: 4
  },
  bannerTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  bannerSub: { color: '#fef3c7', fontSize: 11, marginTop: 2 },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 6 },
  secTitle: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  secMeta: { fontSize: 11, fontWeight: '700', color: '#059669' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 12 },
  card: {
    width: '48.5%', backgroundColor: '#ffffff', borderRadius: 16, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10,
    borderWidth: 1, borderColor: '#f1f5f9'
  },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  cardSub: { fontSize: 10, color: '#64748b', marginTop: 2 },
  minBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  minBadgeText: { color: '#065f46', fontSize: 10, fontWeight: '800' },
  grid3: { flexDirection: 'row', justifyContent: 'space-between' },
  marketCard: {
    width: '31.5%', backgroundColor: '#ffffff', borderRadius: 16, padding: 12,
    alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9'
  },
  marketTitle: { fontSize: 11, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  marketSub: { fontSize: 10, color: '#059669', fontWeight: '700', marginTop: 3 }
});
