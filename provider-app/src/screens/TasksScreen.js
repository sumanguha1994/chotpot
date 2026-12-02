import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { matchesBucket } from '../services/taskService';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' }
];

function getFilterMatch(status, filter) {
  if (filter === 'all') return true;
  return matchesBucket(status, filter);
}

export default function TasksScreen({ tasks, language, onSelect, stats, statusColors, formatTime }) {
  const t = value => tr(language, value);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const s = stats || {};

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter(task => {
      if (!getFilterMatch(task.status, filter)) return false;
      if (!query) return true;
      return (
        String(task.orderNumber || task.id).toLowerCase().includes(query) ||
        String(task.serviceName || '').toLowerCase().includes(query) ||
        String(task.userName || '').toLowerCase().includes(query) ||
        String(task.userPhone || '').toLowerCase().includes(query)
      );
    });
  }, [tasks, filter, search]);

  return (
    <View>
      <View style={styles.summaryGrid}>
        {[
          { icon: 'calendar-outline', color: '#2563eb', bg: '#eff6ff', value: s.todayAssigned || 0, label: 'Today assigned' },
          { icon: 'time-outline', color: '#1d4ed8', bg: '#eff6ff', value: s.pending || 0, label: 'Pending tasks' },
          { icon: 'bicycle-outline', color: '#047857', bg: '#ecfdf5', value: s.active || 0, label: 'In progress' },
          { icon: 'checkmark-done-outline', color: '#047857', bg: '#ecfdf5', value: s.completedToday || 0, label: 'Completed today' },
          { icon: 'calendar-outline', color: '#0369a1', bg: '#e0f2fe', value: s.completedWeek || 0, label: 'This week done' },
          { icon: 'cash-outline', color: '#b45309', bg: '#fffbeb', value: `₹${s.todayEarnings || 0}`, label: 'Today earnings' }
        ].map(card => (
          <View key={card.label} style={[styles.summaryCard, { backgroundColor: card.bg }]}>
            <Ionicons name={card.icon} size={16} color={card.color} />
            <Text style={[styles.summaryValue, { color: card.color }]}>{card.value}</Text>
            <Text style={styles.summaryLabel}>{t(card.label)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color="#6B7280" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t('Search tasks')}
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

      {filtered.map(task => {
        const statusStyle = statusColors[task.status] || { color: '#047857', backgroundColor: '#ecfdf5' };
        const location = task.serviceLocation;
        return (
          <TouchableOpacity
            key={task.id}
            style={styles.taskCard}
            onPress={() => onSelect(task.id)}
            accessibilityRole="button"
            accessibilityLabel={`View task ${task.orderNumber || task.id}`}
          >
            <View style={styles.taskHeader}>
              <View style={[styles.taskIcon, { backgroundColor: statusStyle.backgroundColor }]}>
                <Ionicons name="receipt-outline" size={18} color={statusStyle.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.taskTitle}>{task.serviceName || 'Service'}</Text>
                <Text style={styles.taskMeta}>#{task.orderNumber || task.id} · {formatTime(task.createdAtServer || task.createdAt)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor }]}>
                <Text style={[styles.statusText, { color: statusStyle.color }]}>{task.status}</Text>
              </View>
            </View>
            <View style={styles.taskRow}>
              <Ionicons name="person-outline" size={14} color="#64748b" />
              <Text style={styles.taskRowText}>{task.userName || 'Customer'} · {task.userPhone || 'No phone'}</Text>
            </View>
            {!!location?.address && (
              <View style={styles.taskRow}>
                <Ionicons name="location-outline" size={14} color="#64748b" />
                <Text style={styles.taskRowText} numberOfLines={2}>{location.address}</Text>
              </View>
            )}
            <View style={styles.taskRow}>
              <Ionicons name="cash-outline" size={14} color="#64748b" />
              <Text style={styles.taskRowText}>
                {task.totalAmount != null || task.paymentAmount != null
                  ? `₹${task.totalAmount ?? task.paymentAmount}`
                  : t('Not recorded')}
              </Text>
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.viewDetails}>{t('View details')} →</Text>
            </View>
          </TouchableOpacity>
        );
      })}

      {filtered.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name="file-tray-outline" size={48} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>{tasks.length === 0 ? t('No active tasks') : t('No tasks')}</Text>
          <Text style={styles.emptySub}>{tasks.length === 0 ? t('New tasks will appear here') : t('Try a different filter')}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  summaryCard: { flexGrow: 1, flexBasis: '47%', borderRadius: 12, padding: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  summaryValue: { fontSize: 17, fontWeight: '900' },
  summaryLabel: { flexBasis: '100%', color: '#475569', fontSize: 9, fontWeight: '700', marginTop: 1 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 12, marginBottom: 12 },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 13, color: '#0f172a' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  filterChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  filterChipActive: { backgroundColor: '#059669', borderColor: '#059669' },
  filterText: { color: '#475569', fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: '#fff', fontWeight: '800' },
  taskCard: { backgroundColor: '#fff', borderRadius: 15, padding: 14, marginBottom: 11, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#0f172a', shadowOpacity: 0.03, shadowRadius: 4, elevation: 1 },
  taskHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  taskIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  taskTitle: { color: '#0f172a', fontSize: 14, fontWeight: '800' },
  taskMeta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  statusBadge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 10, fontWeight: '800' },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginBottom: 5 },
  taskRowText: { flex: 1, color: '#475569', fontSize: 11, lineHeight: 16 },
  cardFooter: { marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  viewDetails: { color: '#047857', fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyTitle: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  emptySub: { color: '#64748b', fontSize: 12 }
});