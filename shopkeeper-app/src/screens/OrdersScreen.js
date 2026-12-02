import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { getStepIndex } from '../config/workflow';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' }
];

function formatTime(value, language) {
  const d = value?.toDate ? value.toDate() : (value instanceof Date ? value : null);
  if (!d) return '—';
  return d.toLocaleString(language === 'bn' ? 'bn-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function OrdersScreen({ orders, language, onSelect, formatTime: formatProp }) {
  const t = value => tr(language, value);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(order => {
      const idx = getStepIndex(order.shopProgress);
      if (filter === 'active' && idx >= 12) return false;
      if (filter === 'completed' && idx < 12) return false;
      if (!q) return true;
      return [order.orderNumber, order.id, order.serviceName, order.userName, order.userPhone]
        .some(value => String(value || '').toLowerCase().includes(q));
    });
  }, [orders, filter, search]);

  const displayTime = formatProp || (value => formatTime(value, language));

  return (
    <View>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color="#6B7280" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t('Search orders')}
          placeholderTextColor="#94a3b8"
          style={styles.searchInput}
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map(item => (
          <TouchableOpacity
            key={item.key}
            onPress={() => setFilter(item.key)}
            style={[styles.filterChip, filter === item.key && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>{t(item.label)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.map(order => {
        const idx = getStepIndex(order.shopProgress);
        return (
          <TouchableOpacity key={order.id} style={styles.card} onPress={() => onSelect(order.id)} accessibilityRole="button">
            <View style={styles.cardTop}>
              <View style={styles.iconWrap}>
                <Ionicons name="storefront-outline" size={18} color="#047857" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{order.serviceName || 'Service'}</Text>
                <Text style={styles.meta}>#{order.orderNumber || order.id} · {displayTime(order.createdAtServer || order.createdAt)}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{idx}/12</Text>
              </View>
            </View>
            <View style={styles.row}>
              <Ionicons name="person-outline" size={14} color="#64748b" />
              <Text style={styles.rowText}>{order.userName || 'Customer'} · {order.userPhone || '—'}</Text>
            </View>
            {!!order.userAddress && (
              <View style={styles.row}>
                <Ionicons name="location-outline" size={14} color="#64748b" />
                <Text style={styles.rowText} numberOfLines={2}>{order.userAddress}</Text>
              </View>
            )}
            <View style={styles.row}>
              <Ionicons name="cash-outline" size={14} color="#64748b" />
              <Text style={styles.rowText}>
                {order.totalAmount != null || order.paymentAmount != null
                  ? `₹${order.totalAmount ?? order.paymentAmount}`
                  : t('Not recorded')}
              </Text>
            </View>
            <Text style={styles.view}>{t('View details')} →</Text>
          </TouchableOpacity>
        );
      })}

      {!filtered.length && (
        <View style={styles.empty}>
          <Ionicons name="file-tray-outline" size={46} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>{orders.length ? t('No orders match your search') : t('No orders')}</Text>
          {!orders.length && <Text style={styles.emptySub}>{t('New shop orders will appear here')}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 12, marginBottom: 12 },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 13, color: '#0f172a' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  filterChipActive: { backgroundColor: '#059669', borderColor: '#059669' },
  filterText: { color: '#475569', fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: '#fff', fontWeight: '800' },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 14, marginBottom: 11, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  iconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#0f172a', fontSize: 14, fontWeight: '800' },
  meta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  badge: { backgroundColor: '#ecfdf5', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { color: '#047857', fontSize: 11, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginBottom: 5 },
  rowText: { flex: 1, color: '#475569', fontSize: 11, lineHeight: 16 },
  view: { color: '#047857', fontSize: 11, fontWeight: '800', marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyTitle: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  emptySub: { color: '#64748b', fontSize: 12 }
});
