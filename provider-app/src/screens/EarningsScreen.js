import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';

function getPeriodLabel(period, language) {
  const t = value => tr(language, value);
  if (period === 'today') return t('Today');
  if (period === 'week') return t('This week');
  if (period === 'month') return t('This month');
  return period;
}

export default function EarningsScreen({ earnings, language, tasks, payouts = [], statusColors, formatTime, onSelectTask }) {
  const t = value => tr(language, value);
  const periods = [
    { key: 'today', icon: 'sunny-outline', color: '#d97706', bg: '#fef3c7' },
    { key: 'week', icon: 'calendar-outline', color: '#047857', bg: '#ecfdf5' },
    { key: 'month', icon: 'calendar-number-outline', color: '#2563eb', bg: '#eff6ff' }
  ];

  const completedTasks = tasks.filter(task => task.status === 'Completed');

  return (
    <View>
      <View style={styles.periodRow}>
        {periods.map(p => {
          const data = earnings[p.key] || { count: 0, totalEarned: 0 };
          return (
            <View key={p.key} style={[styles.periodCard, { backgroundColor: p.bg }]}>
              <View style={[styles.periodIcon, { backgroundColor: p.bg }]}>
                <Ionicons name={p.icon} size={21} color={p.color} />
              </View>
              <Text style={[styles.periodValue, { color: p.color }]}>₹{Number(data.totalEarned || 0).toLocaleString('en-IN')}</Text>
              <Text style={styles.periodLabel}>{getPeriodLabel(p.key, language)}</Text>
              <Text style={styles.periodCount}>{data.count} {t('tasks')}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <View style={styles.cardTitleIcon}>
            <Ionicons name="receipt-outline" size={19} color="#047857" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{t('Recent earnings')}</Text>
            <Text style={styles.cardSub}>{t('Completed tasks and amounts recorded')}</Text>
          </View>
        </View>

        {completedTasks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="cash-outline" size={36} color="#cbd5e1" />
            <Text style={styles.emptyText}>{t('No completed tasks yet')}</Text>
          </View>
        ) : (
          completedTasks.slice(0, 20).map(task => {
            const statusStyle = statusColors[task.status] || { color: '#047857', backgroundColor: '#ecfdf5' };
            const amount = task.totalAmount ?? task.paymentAmount ?? 0;
            return (
              <TouchableOpacity
                key={task.id}
                style={styles.earningRow}
                onPress={() => onSelectTask(task.id)}
                accessibilityRole="button"
                accessibilityLabel={`View completed task ${task.orderNumber || task.id}`}
              >
                <View style={[styles.earningIcon, { backgroundColor: statusStyle.backgroundColor }]}>
                  <Ionicons name="checkmark-done-outline" size={17} color={statusStyle.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.earningTitle}>{task.serviceName || 'Service'}</Text>
                  <Text style={styles.earningSub}>
                    #{task.orderNumber || task.id} · {formatTime(task.completedAtServer || task.updatedAtServer || task.updatedAt)}
                  </Text>
                </View>
                <Text style={styles.earningAmount}>₹{Number(amount).toLocaleString('en-IN')}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      <View style={styles.noteCard}>
        <Ionicons name="information-circle-outline" size={16} color="#64748b" />
        <Text style={styles.noteText}>
          {t('Earnings reflect completed tasks and amounts recorded by you. Contact admin for any payment disputes.')}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <View style={styles.cardTitleIcon}>
            <Ionicons name="cash-outline" size={19} color="#047857" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{t('Payouts')}</Text>
            <Text style={styles.cardSub}>{t('Payments made to you by admin')}</Text>
          </View>
        </View>
        {payouts.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="wallet-outline" size={34} color="#cbd5e1" />
            <Text style={styles.emptyText}>{t('No payouts yet')}</Text>
          </View>
        ) : (
          payouts.map(payout => (
            <View key={payout.id} style={styles.earningRow}>
              <View style={[styles.earningIcon, { backgroundColor: payout.status === 'completed' ? '#d1fae5' : '#fef3c7' }]}>
                <Ionicons name={payout.status === 'completed' ? 'checkmark-done-outline' : 'time-outline'} size={17} color={payout.status === 'completed' ? '#047857' : '#b45309'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.earningTitle}>{payout.status === 'completed' ? t('Completed') : t('Pending')}</Text>
                <Text style={styles.earningSub}>{formatTime(payout.completedAt || payout.createdAt)}</Text>
              </View>
              <Text style={styles.earningAmount}>₹{Number(payout.amount || 0).toLocaleString('en-IN')}</Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  periodRow: { flexDirection: 'row', gap: 9, marginBottom: 13 },
  periodCard: { flex: 1, borderRadius: 15, padding: 12, alignItems: 'center' },
  periodIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  periodValue: { fontSize: 17, fontWeight: '900', marginBottom: 2 },
  periodLabel: { color: '#475569', fontSize: 10, fontWeight: '700' },
  periodCount: { color: '#64748b', fontSize: 9, marginTop: 3 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  cardTitleIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  cardSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 28, gap: 7 },
  emptyText: { color: '#64748b', fontSize: 12 },
  earningRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  earningIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  earningTitle: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  earningSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  earningAmount: { color: '#047857', fontSize: 14, fontWeight: '900' },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 12 },
  noteText: { flex: 1, color: '#64748b', fontSize: 10, lineHeight: 16 }
});