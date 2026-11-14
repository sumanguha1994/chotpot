import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { tr } from '../config/localization';

export default function OrdersScreen({ topClearance, orders, language = 'en' }) {
  const t = value => tr(language, value);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <Text style={styles.title}>{t('Active Bookings')}</Text>
        <Text style={styles.sub}>Pull down to refresh • Real-time synced with Firebase</Text>
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#059669']} />}
      >
        {orders.map((o) => (
          <View key={o.id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.badge}>{o.status}</Text>
                <Text style={styles.service}>{o.serviceName}</Text>
                <Text style={styles.meta}>#{o.orderNumber || o.id} • {o.workScope} • {o.createdAt}</Text>
              </View>
              <Text style={styles.amount}>{o.totalAmount == null ? t('Quote pending') : 'Rs. ' + o.totalAmount}</Text>
            </View>
            {o.pickupLoc ? (
              <Text style={styles.routeLine}>{t('Route')}: {o.pickupLoc} → {o.dropLoc || t('Local')}</Text>
            ) : null}
            {o.serviceLocation ? (
              <Text style={styles.routeLine}>
                {t('Service location')}: {o.serviceLocation.address} ({o.serviceLocation.latitude}, {o.serviceLocation.longitude})
              </Text>
            ) : null}
            {o.marketItems && o.marketItems.length > 0 && (
              <View style={styles.itemsBox}>
                <Text style={styles.itemsTitle}>{t('Market List')} ({o.marketItems.length}):</Text>
                {o.marketItems.map((it, idx) => (
                  <Text key={idx} style={styles.itemLine}>{it.name}{(it.quantity || it.qty) ? ' (' + (it.quantity || it.qty) + ')' : ''}{it.checked ? ' - checked' : ''}</Text>
                ))}
              </View>
            )}
            {o.answers && Object.entries(o.answers).some(([, value]) => value) && (
              <View style={styles.itemsBox}>
                <Text style={styles.itemsTitle}>{t('Request details')}:</Text>
                {Object.entries(o.answers).filter(([, value]) => value).map(([key, value]) => (
                  <Text key={key} style={styles.itemLine}>{key}: {value}</Text>
                ))}
              </View>
            )}
            <View style={styles.partnerRow}>
              <Text style={styles.partnerText}>Status / Pro: {o.partnerName}</Text>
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
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#d1fae5' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between' },
  badge: {
    alignSelf: 'flex-start', backgroundColor: '#d1fae5', color: '#065f46',
    fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6
  },
  service: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  meta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  routeLine: { fontSize: 11, color: '#1d4ed8', fontWeight: '700', marginTop: 6 },
  amount: { fontSize: 16, fontWeight: '800', color: '#059669' },
  itemsBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginTop: 10 },
  itemsTitle: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  itemLine: { fontSize: 11, color: '#475569' },
  partnerRow: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  partnerText: { fontSize: 12, fontWeight: '700', color: '#334155' }
});
