import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { isTerminalBooking } from '../services/bookingPolicy';

const STATUS_COLORS = {
  'Awaiting platform payment': { color: '#92400e', backgroundColor: '#fef3c7' },
  'Awaiting ₹9 platform fee': { color: '#92400e', backgroundColor: '#fef3c7' },
  'Pending admin confirmation': { color: '#1d4ed8', backgroundColor: '#dbeafe' },
  Confirmed: { color: '#6d28d9', backgroundColor: '#ede9fe' },
  Assigned: { color: '#0e7490', backgroundColor: '#cffafe' },
  'Provider on the way': { color: '#4338ca', backgroundColor: '#e0e7ff' },
  Arrived: { color: '#c2410c', backgroundColor: '#ffedd5' },
  Completed: { color: '#047857', backgroundColor: '#d1fae5' },
  Delayed: { color: '#c2410c', backgroundColor: '#ffedd5' },
  Cancelled: { color: '#be123c', backgroundColor: '#ffe4e6' },
  Rejected: { color: '#be123c', backgroundColor: '#ffe4e6' },
  'In progress': { color: '#0369a1', backgroundColor: '#e0f2fe' }
};

export default function OrdersScreen({ topClearance, orders, language = 'en', onOpenOrder, onDeleteOrder, onGoHome }) {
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
        contentContainerStyle={orders.length ? { padding: 16 } : styles.emptyContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#059669']} />}
      >
        {orders.map((o, index) => {
          const canDelete = true;
          const terminal = isTerminalBooking(o.status);
          const amount = o.totalAmount ?? o.paymentAmount;
          const amountLabel = amount != null
            ? `₹${amount}`
            : terminal ? t('Amount not recorded') : t('Quote pending');
          return (
          <View key={`${o.id || o.orderNumber || 'booking'}-${index}`} style={styles.card}>
            <TouchableOpacity activeOpacity={0.85} onPress={() => onOpenOrder?.(o)} accessibilityRole="button" accessibilityLabel={`${t('Track booking')} ${o.orderNumber || o.id}`}>
              <View style={styles.topRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.badge, STATUS_COLORS[o.status] && { color: STATUS_COLORS[o.status].color, backgroundColor: STATUS_COLORS[o.status].backgroundColor }]}>{o.status}</Text>
                  <Text style={styles.service}>{o.serviceName}</Text>
                  <Text style={styles.meta}>#{o.orderNumber || o.id} • {o.workScope} • {o.createdAt}</Text>
                </View>
                <Text style={[styles.amount, canDelete && styles.terminalAmount]}>{amountLabel}</Text>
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
                    <Text key={`${o.id}-item-${idx}`} style={styles.itemLine}>{it.name}{(it.quantity || it.qty) ? ' (' + (it.quantity || it.qty) + ')' : ''}{it.checked ? ` - ${t('checked')}` : ''}</Text>
                  ))}
                </View>
              )}
              {o.answers && Object.entries(o.answers).some(([, value]) => value) && (
                <View style={styles.itemsBox}>
                  <Text style={styles.itemsTitle}>{t('Request details')}:</Text>
                  {Object.entries(o.answers).filter(([, value]) => value).map(([key, value]) => (
                    <Text key={`${o.id}-${key}`} style={styles.itemLine}>{key}: {value}</Text>
                  ))}
                </View>
              )}
              <View style={styles.partnerRow}>
                <Text style={styles.partnerText}>{o.partnerName ? `${t('Service provider')}: ${o.partnerName}` : t('Waiting for provider assignment')}</Text>
                {!!o.estimatedArrival && <Text style={styles.partnerMeta}>{t('Estimated arrival')}: {o.estimatedArrival}</Text>}
                <Text style={styles.trackLink}>{t('Track this booking')} →</Text>
              </View>
            </TouchableOpacity>
            {canDelete && (
              <TouchableOpacity style={styles.deleteButton} onPress={() => onDeleteOrder?.(o)} accessibilityRole="button" accessibilityLabel={`${t('Delete booking')} ${o.orderNumber || o.id}`}>
                <Ionicons name="eye-off-outline" size={15} color="#be123c" />
                <Text style={styles.deleteText}>{t('Hide from my list')}</Text>
              </TouchableOpacity>
            )}
          </View>
          );
        })}
        {orders.length === 0 && (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Ionicons name="receipt-outline" size={27} color="#059669" /></View>
            <Text style={styles.emptyTitle}>{t('No recent orders')}</Text>
            <Text style={styles.emptyCopy}>{t('Your active service requests will appear here after you book.')}</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={onGoHome}>
              <Ionicons name="flash" size={17} color="#ffffff" />
              <Text style={styles.emptyButtonText}>{t('Make a quick booking')}</Text>
            </TouchableOpacity>
          </View>
        )}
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
  terminalAmount: { color: '#64748b', fontSize: 12 },
  itemsBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginTop: 10 },
  itemsTitle: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  itemLine: { fontSize: 11, color: '#475569' },
  partnerRow: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  partnerText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  partnerMeta: { fontSize: 11, fontWeight: '700', color: '#4338ca', marginTop: 4 },
  trackLink: { fontSize: 11, color: '#059669', fontWeight: '800', marginTop: 6 },
  deleteButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10, paddingVertical: 9, borderRadius: 10, backgroundColor: '#fff1f2' },
  deleteText: { color: '#be123c', fontSize: 11, fontWeight: '800' },
  emptyContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  emptyCard: { alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 18, padding: 22, marginTop: 8 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: '#0f172a', fontSize: 16, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  emptyCopy: { color: '#64748b', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  emptyButton: { backgroundColor: '#059669', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 },
  emptyButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '800' }
});
