import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { WORKFLOW_STEPS, getNextStep } from '../config/workflow';

const AVAILABILITY = [
  { value: 'Available', color: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
  { value: 'Not available', color: '#be123c', bg: '#fff1f2', border: '#fecdd3' },
  { value: 'Partial', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  { value: 'Alternative', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' }
];

function formatTime(value) {
  if (!value) return '—';
  if (value?.toDate) return value.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  if (value instanceof Date) return value.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return String(value);
}

export default function OrderDetailsScreen({ order, language, onBack, onAction, onAvailability, onCall, busy }) {
  const t = value => tr(language, value);
  const [stepNote, setStepNote] = useState('');
  const [itemDraft, setItemDraft] = useState({});

  const progress = Array.isArray(order.shopProgress) ? order.shopProgress : [];
  const nextStep = getNextStep(progress);
  const items = Array.isArray(order.marketItems) ? order.marketItems : [];

  useEffect(() => {
    setItemDraft(order.shopItemAvailability && typeof order.shopItemAvailability === 'object'
      ? order.shopItemAvailability
      : {});
  }, [order.id]);

  const setItemField = (index, field, value) => {
    setItemDraft(previous => ({
      ...previous,
      [String(index)]: { ...(previous[String(index)] || {}), [field]: value }
    }));
  };

  const handleSaveItem = index => {
    const draft = itemDraft[String(index)] || {};
    if (!draft.availability) {
      return Alert.alert(t('Select availability'), t('Choose an availability option for this item.'));
    }
    onAvailability(order.id, index, draft.availability, draft.quantity || '', draft.note || '');
  };

  const handleMark = () => {
    if (!nextStep) return;
    onAction(order.id, nextStep.key, t(nextStep.label), stepNote.trim());
    setStepNote('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t('Order details')}</Text>
          <Text style={styles.headerSub}>#{order.orderNumber || order.id}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{progress.length}/12</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{order.serviceName || 'Service'}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={16} color="#64748b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t('Customer')}</Text>
              <Text style={styles.value}>{order.userName || '—'}</Text>
              {!!order.userPhone && <Text style={styles.sub}>{order.userPhone}</Text>}
            </View>
            {!!order.userPhone && (
              <TouchableOpacity style={styles.callBtn} onPress={() => onCall(order.userPhone)}>
                <Ionicons name="call-outline" size={15} color="#047857" />
                <Text style={styles.callText}>{t('Call')}</Text>
              </TouchableOpacity>
            )}
          </View>
          {!!order.userAddress && (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color="#64748b" />
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{t('Address')}</Text>
                <Text style={styles.value}>{order.userAddress}</Text>
              </View>
            </View>
          )}
          <View style={styles.infoRow}>
            <Ionicons name="cash-outline" size={16} color="#64748b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t('Amount')}</Text>
              <Text style={styles.value}>
                {order.totalAmount != null || order.paymentAmount != null
                  ? `₹${order.totalAmount ?? order.paymentAmount}`
                  : '—'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('Progress')} ({progress.length}/12)</Text>
          {WORKFLOW_STEPS.map((step, index) => {
            const done = progress.find(entry => entry.step === step.key);
            const isNext = nextStep?.key === step.key;
            return (
              <View key={step.key} style={[styles.stepRow, !done && !isNext && styles.stepLocked]}>
                <View style={[styles.stepDot, done && styles.stepDotDone]}>
                  {done
                    ? <Ionicons name="checkmark" size={12} color="#ffffff" />
                    : <Text style={styles.stepNum}>{index + 1}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>{t(step.label)}</Text>
                  {!!done && <Text style={styles.stepMeta}>{formatTime(done.changedAt)}</Text>}
                </View>
                {isNext && (
                  <TouchableOpacity style={styles.markBtn} onPress={handleMark} disabled={busy}>
                    <Text style={styles.markText}>{t('Mark step')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
          {!!nextStep && (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.label}>{t('Note (optional)')}</Text>
              <TextInput
                value={stepNote}
                onChangeText={setStepNote}
                placeholder={t('Add a note')}
                placeholderTextColor="#94a3b8"
                multiline
                style={[styles.input, styles.textArea]}
              />
            </View>
          )}
          {!nextStep && (
            <View style={styles.notice}>
              <Ionicons name="information-circle-outline" size={16} color="#1d4ed8" />
              <Text style={styles.noticeText}>{t('Delivery is confirmed by the provider or admin.')}</Text>
            </View>
          )}
        </View>

        {items.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('Item availability')}</Text>
            {items.map((item, index) => {
              const draft = itemDraft[String(index)] || {};
              const saved = order.shopItemAvailability?.[String(index)];
              return (
                <View key={`${item.name}-${index}`} style={styles.itemBox}>
                  <Text style={styles.itemName}>{index + 1}. {item.name}{item.quantity ? ` · ${item.quantity}` : ''}</Text>
                  <View style={styles.availRow}>
                    {AVAILABILITY.map(option => {
                      const active = draft.availability === option.value;
                      return (
                        <TouchableOpacity
                          key={option.value}
                          onPress={() => setItemField(index, 'availability', option.value)}
                          style={[styles.availChip, { backgroundColor: active ? option.bg : '#ffffff', borderColor: active ? option.border : '#e2e8f0' }]}
                        >
                          <Text style={[styles.availText, { color: active ? option.color : '#64748b' }]}>{t(option.value)}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <View style={styles.itemInputs}>
                    <TextInput
                      value={draft.quantity || ''}
                      onChangeText={value => setItemField(index, 'quantity', value)}
                      placeholder={t('Quantity')}
                      placeholderTextColor="#94a3b8"
                      style={[styles.input, styles.qtyInput]}
                    />
                    <TextInput
                      value={draft.note || ''}
                      onChangeText={value => setItemField(index, 'note', value)}
                      placeholder={t('Note (optional)')}
                      placeholderTextColor="#94a3b8"
                      style={[styles.input, styles.itemNote]}
                    />
                  </View>
                  <TouchableOpacity style={styles.saveBtn} onPress={() => handleSaveItem(index)} disabled={busy}>
                    <Text style={styles.saveText}>{saved ? t('Update') : t('Save')}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {progress.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('Status timeline')}</Text>
            {[...progress].reverse().map((entry, index) => (
              <View key={`${entry.step}-${index}`} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineStatus}>{entry.status || t(entry.step)}</Text>
                  <Text style={styles.timelineMeta}>{formatTime(entry.changedAt)}{entry.changedBy ? ` · ${entry.changedBy}` : ''}</Text>
                  {!!entry.note && <Text style={styles.timelineNote}>{entry.note}</Text>}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingTop: 8 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#0f172a', fontSize: 16, fontWeight: '800' },
  headerSub: { color: '#64748b', fontSize: 11, marginTop: 2 },
  badge: { backgroundColor: '#ecfdf5', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { color: '#047857', fontSize: 11, fontWeight: '900' },
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { color: '#0f172a', fontSize: 14, fontWeight: '800', marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  label: { color: '#64748b', fontSize: 10, fontWeight: '700', marginBottom: 2 },
  value: { color: '#0f172a', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  sub: { color: '#047857', fontSize: 11, marginTop: 2 },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8 },
  callText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 7, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  stepLocked: { opacity: 0.55 },
  stepDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: '#059669' },
  stepNum: { color: '#64748b', fontSize: 10, fontWeight: '800' },
  stepLabel: { color: '#0f172a', fontSize: 12, fontWeight: '700' },
  stepLabelDone: { color: '#047857' },
  stepMeta: { color: '#64748b', fontSize: 9, marginTop: 2 },
  markBtn: { backgroundColor: '#059669', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
  markText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#eff6ff', borderRadius: 10, padding: 10, marginTop: 10 },
  noticeText: { flex: 1, color: '#1d4ed8', fontSize: 11, fontWeight: '700' },
  itemBox: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 10, marginTop: 10 },
  itemName: { color: '#0f172a', fontSize: 12, fontWeight: '800', marginBottom: 8 },
  availRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  availChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  availText: { fontSize: 10, fontWeight: '800' },
  itemInputs: { flexDirection: 'row', gap: 8, marginTop: 8 },
  qtyInput: { width: 90 },
  itemNote: { flex: 1 },
  saveBtn: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingVertical: 9, alignItems: 'center', marginTop: 8 },
  saveText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 6 },
  timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#059669', marginTop: 4 },
  timelineStatus: { color: '#0f172a', fontSize: 12, fontWeight: '800' },
  timelineMeta: { color: '#64748b', fontSize: 9, marginTop: 2 },
  timelineNote: { color: '#92400e', fontSize: 10, marginTop: 2, fontStyle: 'italic' }
});
