import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';

function formatDate(date) {
  if (!date) return '—';
  if (date?.toDate) return date.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  if (date instanceof Date) return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return String(date);
}

export default function ShiftScreen({ activeShift, shiftHistory, locationSharing, language, onStart, onEnd, onStartLocation, onStopLocation, busy, formatTime }) {
  const t = value => tr(language, value);

  return (
    <View>
      <View style={[styles.statusCard, activeShift ? styles.statusCardOn : styles.statusCardOff]}>
        <View style={styles.statusHeader}>
          <View style={[styles.statusIcon, activeShift ? styles.statusIconOn : styles.statusIconOff]}>
            <Ionicons name={activeShift ? 'bicycle-outline' : 'moon-outline'} size={26} color={activeShift ? '#047857' : '#64748b'} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>{activeShift ? t('You are on shift') : t('You are off duty')}</Text>
            <Text style={styles.statusSub}>
              {activeShift
                ? t('Started') + ' ' + formatTime(activeShift.startedAtServer || activeShift.startedAt)
                : t('Start your shift to receive new tasks')}
            </Text>
          </View>
          <View style={[styles.shiftDot, activeShift ? styles.shiftDotOn : styles.shiftDotOff]}>
            <Text style={[styles.shiftDotText, activeShift ? { color: '#047857' } : { color: '#64748b' }]}>
              {activeShift ? t('Active') : t('Offline')}
            </Text>
          </View>
        </View>

        {!activeShift ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={onStart} disabled={busy}>
            <Ionicons name="play-outline" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>{busy ? t('Starting') + '…' : t('Start shift')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.endBtn} onPress={onEnd} disabled={busy}>
            <Ionicons name="stop-circle-outline" size={18} color="#be123c" />
            <Text style={styles.endBtnText}>{busy ? t('Ending') + '…' : t('End shift')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {!!activeShift && (
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={styles.cardTitleIcon}>
              <Ionicons name="locate-outline" size={19} color="#047857" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{t('Live location sharing')}</Text>
              <Text style={styles.cardSub}>
                {locationSharing
                  ? t('Admin can see your location while on shift')
                  : t('Location sharing is not active')}
              </Text>
            </View>
            <View style={[
              styles.toggle,
              locationSharing ? styles.toggleOn : styles.toggleOff
            ]}>
              <View style={[
                styles.toggleKnob,
                locationSharing ? styles.toggleKnobOn : styles.toggleKnobOff
              ]} />
            </View>
          </View>
          {locationSharing ? (
            <TouchableOpacity style={styles.stopLocationBtn} onPress={onStopLocation}>
              <Text style={styles.stopLocationText}>{t('Stop sharing location')}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.startLocationBtn} onPress={onStartLocation} disabled={busy}>
              <Ionicons name="locate-outline" size={16} color="#047857" />
              <Text style={styles.startLocationText}>{t('Start sharing location')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <View style={styles.cardTitleIcon}>
            <Ionicons name="time-outline" size={19} color="#047857" />
          </View>
          <Text style={styles.cardTitle}>{t('Shift history')}</Text>
        </View>

        {shiftHistory.length === 0 ? (
          <View style={styles.emptyHistory}>
            <Ionicons name="calendar-outline" size={34} color="#cbd5e1" />
            <Text style={styles.emptyHistoryText}>{t('No shifts recorded yet')}</Text>
          </View>
        ) : (
          shiftHistory.slice(0, 15).map(shift => (
            <View key={shift.id} style={styles.historyRow}>
              <View style={[styles.historyDot, shift.status === 'active' ? styles.historyDotActive : styles.historyDotEnded]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.historyTitle}>
                  {shift.status === 'active' ? t('Active shift') : t('Completed shift')}
                </Text>
                <Text style={styles.historySub}>
                  {formatDate(shift.startedAtServer || shift.startedAt)}
                  {shift.endedAt ? ` → ${formatTime(shift.endedAt)}` : ''}
                </Text>
              </View>
              <View style={[styles.historyBadge, shift.status === 'active' ? styles.historyBadgeActive : styles.historyBadgeEnded]}>
                <Text style={[styles.historyBadgeText, shift.status === 'active' ? { color: '#047857' } : { color: '#64748b' }]}>
                  {shift.status === 'active' ? t('Active') : t('Ended')}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusCard: { borderRadius: 17, padding: 15, marginBottom: 13 },
  statusCardOn: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0' },
  statusCardOff: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' },
  statusHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  statusIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  statusIconOn: { backgroundColor: '#d1fae5' },
  statusIconOff: { backgroundColor: '#f1f5f9' },
  statusTitle: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  statusSub: { color: '#64748b', fontSize: 11, marginTop: 3, lineHeight: 16 },
  shiftDot: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 },
  shiftDotOn: { backgroundColor: '#d1fae5' },
  shiftDotOff: { backgroundColor: '#f1f5f9' },
  shiftDotText: { fontSize: 10, fontWeight: '800' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#059669', borderRadius: 12, paddingVertical: 13 },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  endBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', borderRadius: 12, paddingVertical: 13 },
  endBtnText: { color: '#be123c', fontSize: 14, fontWeight: '800' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  cardTitleIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  cardSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  toggle: { width: 46, height: 27, borderRadius: 14, padding: 3, justifyContent: 'center' },
  toggleOn: { backgroundColor: '#059669' },
  toggleOff: { backgroundColor: '#cbd5e1' },
  toggleKnob: { width: 21, height: 21, borderRadius: 11, backgroundColor: '#fff' },
  toggleKnobOn: { alignSelf: 'flex-end' },
  toggleKnobOff: { alignSelf: 'flex-start' },
  stopLocationBtn: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', borderRadius: 9, alignItems: 'center', paddingVertical: 9, marginTop: 2 },
  stopLocationText: { color: '#be123c', fontSize: 11, fontWeight: '800' },
  startLocationBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingVertical: 10, marginTop: 2 },
  startLocationText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  locationNote: { color: '#64748b', fontSize: 10, marginTop: 2, fontStyle: 'italic' },
  emptyHistory: { alignItems: 'center', paddingVertical: 26, gap: 7 },
  emptyHistoryText: { color: '#64748b', fontSize: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  historyDot: { width: 9, height: 9, borderRadius: 5, marginTop: 5 },
  historyDotActive: { backgroundColor: '#059669' },
  historyDotEnded: { backgroundColor: '#cbd5e1' },
  historyTitle: { color: '#0f172a', fontSize: 12, fontWeight: '800' },
  historySub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  historyBadge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  historyBadgeActive: { backgroundColor: '#d1fae5' },
  historyBadgeEnded: { backgroundColor: '#f1f5f9' },
  historyBadgeText: { fontSize: 9, fontWeight: '800' }
});