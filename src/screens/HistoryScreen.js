import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { isTerminalBooking } from '../services/bookingPolicy';

const STATUS_COLORS = {
  Completed: { color: '#047857', backgroundColor: '#d1fae5' },
  Delivered: { color: '#047857', backgroundColor: '#d1fae5' },
  Cancelled: { color: '#be123c', backgroundColor: '#ffe4e6' },
  Rejected: { color: '#be123c', backgroundColor: '#ffe4e6' }
};

export default function HistoryScreen({ topClearance, orders = [], language = 'en', onOpenOrder, onReorder, onDeleteOrder, onHelp, onGoHome }) {
  const t = value => tr(language, value);
  const pastOrders = orders.filter(order => isTerminalBooking(order.status));
  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <Text style={styles.title}>{t('Booking History')}</Text>
        <Text style={styles.sub}>{t('Past orders & one-tap repeat')}</Text>
      </View>
      <ScrollView contentContainerStyle={pastOrders.length ? { padding: 16 } : styles.emptyContent}>
        {pastOrders.map(item => (
          <View key={item.id} style={styles.card}>
            <TouchableOpacity activeOpacity={0.88} onPress={() => onOpenOrder?.(item)} accessibilityRole="button" accessibilityLabel={`${t('View order details')} ${item.orderNumber || item.id}`}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.date}>#{item.orderNumber || item.id}</Text>
                  <Text style={styles.cardTitle}>{item.serviceName}</Text>
                  <View style={[styles.statusBadge, STATUS_COLORS[item.status] && { backgroundColor: STATUS_COLORS[item.status].backgroundColor }]}>
                    <Text style={[styles.statusText, STATUS_COLORS[item.status] && { color: STATUS_COLORS[item.status].color }]}>{t(item.status)}</Text>
                  </View>
                  <Text style={styles.meta}>{item.createdAt || ''}</Text>
                </View>
                <Text style={styles.price}>
                  {(item.totalAmount ?? item.paymentAmount) != null
                    ? `₹${item.totalAmount ?? item.paymentAmount}`
                    : t('Amount not recorded')}
                </Text>
              </View>
              <Text style={styles.detailsLink}>{t('View full order timeline and details')} →</Text>
            </TouchableOpacity>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.repeatBtn}
                onPress={() => onReorder({
                  name: item.serviceName,
                  subtitle: item.workScope,
                  mode: item.type,
                  formId: item.formId,
                  availability: item.availability,
                  timeWindowLabel: item.timeWindowLabel,
                  marketItems: item.marketItems
                })}
              >
                <Text style={styles.repeatText}>{t('Book Again')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.helpBtn} onPress={onHelp}>
                <Text style={styles.helpText}>{t('Need Help?')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => onDeleteOrder?.(item)} accessibilityRole="button" accessibilityLabel={`${t('Delete booking')} ${item.orderNumber || item.id}`}>
                <Ionicons name="eye-off-outline" size={15} color="#be123c" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {pastOrders.length === 0 && (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Ionicons name="time-outline" size={27} color="#059669" /></View>
            <Text style={styles.emptyTitle}>{t('No booking history yet')}</Text>
            <Text style={styles.meta}>{t('Completed or cancelled bookings will appear here.')}</Text>
            <TouchableOpacity style={styles.quickButton} onPress={onGoHome}>
              <Ionicons name="flash" size={17} color="#ffffff" />
              <Text style={styles.quickButtonText}>{t('Make a quick booking')}</Text>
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
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 10, fontWeight: '800', color: '#94a3b8' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  meta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  statusBadge: { alignSelf: 'flex-start', backgroundColor: '#f1f5f9', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, marginTop: 4 },
  statusText: { fontSize: 10, fontWeight: '800', color: '#475569' },
  price: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  detailsLink: { color: '#047857', fontSize: 11, fontWeight: '800', marginTop: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  repeatBtn: { flex: 1, backgroundColor: '#ecfdf5', paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  repeatText: { color: '#059669', fontSize: 12, fontWeight: '800' },
  helpBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  helpText: { color: '#475569', fontSize: 12, fontWeight: '700' },
  deleteBtn: { backgroundColor: '#fff1f2', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emptyContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  emptyCard: { alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 18, padding: 22 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: '#0f172a', fontSize: 16, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  quickButton: { backgroundColor: '#059669', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 },
  quickButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '800' }
});
