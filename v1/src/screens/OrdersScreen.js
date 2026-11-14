import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

export default function OrdersScreen({ orders }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Active Bookings</Text>
        <Text style={styles.sub}>Real-time synced with Firebase & Laravel Admin</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {orders.map((o) => (
          <View key={o.id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.badge}>{o.status}</Text>
                <Text style={styles.service}>{o.serviceName}</Text>
                <Text style={styles.meta}>#{o.orderNumber || o.id} • {o.workScope} • {o.createdAt}</Text>
              </View>
              <Text style={styles.amount}>₹{o.totalAmount}</Text>
            </View>
            {o.marketItems && o.marketItems.length > 0 && (
              <View style={styles.itemsBox}>
                <Text style={styles.itemsTitle}>Market List ({o.marketItems.length} items):</Text>
                {o.marketItems.map((it, idx) => (
                  <Text key={idx} style={styles.itemLine}>• {it.name} ({it.qty}) — ₹{it.price}</Text>
                ))}
              </View>
            )}
            <View style={styles.partnerRow}>
              <Text style={styles.partnerText}>Assigned Pro: {o.partnerName}</Text>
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
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#d1fae5' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between' },
  badge: {
    alignSelf: 'flex-start', backgroundColor: '#d1fae5', color: '#065f46',
    fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6
  },
  service: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  meta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '800', color: '#059669' },
  itemsBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginTop: 10 },
  itemsTitle: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  itemLine: { fontSize: 11, color: '#475569' },
  partnerRow: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  partnerText: { fontSize: 12, fontWeight: '700', color: '#334155' }
});
