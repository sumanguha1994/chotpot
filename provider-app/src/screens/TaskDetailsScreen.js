import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { getActionConfig, getNextStep, getRecordedStages } from '../config/categoryActions';

export default function TaskDetailsScreen({ task, language, onBack, onAction, onCall, onMap, busy, statusColors }) {
  const t = value => tr(language, value);
  const [eta, setEta] = useState('');
  const [amount, setAmount] = useState(task.paymentAmount != null ? String(task.paymentAmount) : '');
  const [txId, setTxId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showCompleteForm, setShowCompleteForm] = useState(false);
  const [moreAction, setMoreAction] = useState(null);
  const [reason, setReason] = useState('');
  const [stageNote, setStageNote] = useState('');

  const config = getActionConfig(task);
  const recorded = getRecordedStages(task);
  const nextStep = getNextStep(config, task);
  const status = task.status;
  const statusStyle = statusColors[status] || { color: '#047857', backgroundColor: '#ecfdf5' };
  const isPending = status === 'Confirmed';
  const isAssigned = status === 'Assigned';
  const isEnRoute = status === 'Provider on the way';
  const isArrived = status === 'Arrived';
  const isInProgress = status === 'In progress';
  const isTerminal = ['Completed', 'Cancelled', 'Rejected', 'Delivered'].includes(status);
  const canDelay = ['Assigned', 'Provider on the way', 'Arrived', 'In progress'].includes(status);
  const canUnreachable = ['Assigned', 'Provider on the way', 'Arrived'].includes(status);
  const canCancel = ['Assigned', 'Provider on the way', 'Arrived', 'Delayed'].includes(status);

  const handleAccept = () => onAction('accept', task.id);
  const handleReject = () => {
    if (!rejectReason.trim()) return Alert.alert(t('Reason required'), t('Enter a reason for rejecting this task.'));
    onAction('reject', task.id, { reason: rejectReason.trim() });
  };
  const handleEnRoute = () => onAction('enroute', task.id, { eta: eta.trim() || 'On the way' });
  const handleArrived = () => onAction('arrived', task.id);
  const handleStart = () => onAction('start', task.id);
  const handleComplete = () => {
    if (amount && (!Number.isFinite(Number(amount)) || Number(amount) < 0 || Number(amount) > 1000000)) {
      return Alert.alert(t('Invalid amount'), t('Enter a valid amount between ₹0 and ₹10,00,000.'));
    }
    onAction('complete', task.id, { amount: amount || null, txId: txId.trim() || null });
  };

  const location = task.serviceLocation;
  const history = Array.isArray(task.statusHistory) ? task.statusHistory : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t('Task details')}</Text>
          <Text style={styles.headerSub}>#{task.orderNumber || task.id}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor }]}>
          <Text style={[styles.statusText, { color: statusStyle.color }]}>{status}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.serviceIcon, { backgroundColor: statusStyle.backgroundColor }]}>
              <Ionicons name="receipt-outline" size={22} color={statusStyle.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.serviceTitle}>{task.serviceName || 'Service'}</Text>
              <Text style={styles.serviceMeta}>{task.workScope || task.formId || ''}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={17} color="#64748b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>{t('Customer')}</Text>
              <Text style={styles.infoValue}>{task.userName || '—'}</Text>
              {!!task.userPhone && <Text style={styles.infoSub}>{task.userPhone}</Text>}
            </View>
            {!!task.userPhone && (
              <TouchableOpacity style={styles.callBtn} onPress={() => onCall(task.userPhone)}>
                <Ionicons name="call-outline" size={16} color="#047857" />
                <Text style={styles.callBtnText}>{t('Call')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={17} color="#64748b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>{t('Service address')}</Text>
              <Text style={styles.infoValue}>{location?.address || task.userAddress || t('No address')}</Text>
            </View>
            {!!location?.latitude && (
              <TouchableOpacity style={styles.callBtn} onPress={() => onMap(location)}>
                <Ionicons name="map-outline" size={16} color="#047857" />
                <Text style={styles.callBtnText}>{t('Open map')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="cash-outline" size={17} color="#64748b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>{t('Amount')}</Text>
              <Text style={styles.infoValue}>
                {task.totalAmount != null || task.paymentAmount != null
                  ? `₹${task.totalAmount ?? task.paymentAmount}`
                  : t('Not recorded')}
              </Text>
            </View>
          </View>

          {!!task.estimatedArrival && (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={17} color="#64748b" />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{t('Estimated arrival')}</Text>
                <Text style={styles.infoValue}>{task.estimatedArrival}</Text>
              </View>
            </View>
          )}
        </View>

        {(!!task.shopName || (Array.isArray(task.shopProgress) && task.shopProgress.length > 0)) && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('Shop packing')}</Text>
            {!!task.shopName && <Text style={styles.infoValue}>{task.shopName}</Text>}
            {!!(Array.isArray(task.shopProgress) && task.shopProgress.length) && (
              <Text style={styles.timelineMeta}>
                {task.shopProgress.length}/12 · {task.shopProgress[task.shopProgress.length - 1]?.status || ''}
              </Text>
            )}
          </View>
        )}

        {!isTerminal && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('Actions')}</Text>

            {isPending && (
              <View style={styles.actionGroup}>
                {!showRejectForm ? (
                  <View style={styles.buttonRow}>
                    <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn]} onPress={() => setShowRejectForm(true)} disabled={busy}>
                      <Ionicons name="close-outline" size={17} color="#be123c" />
                      <Text style={[styles.actionBtnText, { color: '#be123c' }]}>{t('Reject')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, styles.acceptBtn]} onPress={handleAccept} disabled={busy}>
                      <Ionicons name="checkmark-outline" size={17} color="#fff" />
                      <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('Accept')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View>
                    <Text style={styles.fieldLabel}>{t('Reason')}</Text>
                    <TextInput
                      value={rejectReason}
                      onChangeText={setRejectReason}
                      placeholder={t('Why are you rejecting this task?')}
                      placeholderTextColor="#94a3b8"
                      multiline
                      style={[styles.input, styles.textArea]}
                    />
                    <View style={styles.buttonRow}>
                      <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => { setShowRejectForm(false); setRejectReason(''); }}>
                        <Text style={styles.actionBtnText}>{t('Cancel')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn]} onPress={handleReject} disabled={busy}>
                        <Text style={[styles.actionBtnText, { color: '#be123c' }]}>{t('Confirm')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}

            {isAssigned && (
              <View>
                <Text style={styles.fieldLabel}>{t('Estimated arrival')}</Text>
                <TextInput
                  value={eta}
                  onChangeText={setEta}
                  placeholder={t('e.g. 20 minutes')}
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                />
                <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={handleEnRoute} disabled={busy}>
                  <Ionicons name="navigate-outline" size={17} color="#fff" />
                  <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('Go on the way')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {isEnRoute && (
              <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={handleArrived} disabled={busy}>
                <Ionicons name="location-outline" size={17} color="#fff" />
                <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('Mark as arrived')}</Text>
              </TouchableOpacity>
            )}

            {isArrived && (
              <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={handleStart} disabled={busy}>
                <Ionicons name="play-outline" size={17} color="#fff" />
                <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('Start task')}</Text>
              </TouchableOpacity>
            )}

            {isInProgress && (
              <View>
                {config.steps.length > 0 && (
                  <View style={styles.stageList}>
                    <Text style={styles.sectionTitle}>{t('Progress steps')}</Text>
                    {config.steps.map(step => {
                      const done = recorded.find(entry => entry.stage === step.key);
                      const isNext = nextStep?.key === step.key;
                      return (
                        <View key={step.key} style={[styles.stageRow, !done && !isNext && styles.stageRowLocked]}>
                          <View style={[styles.stageDot, done && styles.stageDotDone]}>
                            {done
                              ? <Ionicons name="checkmark" size={12} color="#ffffff" />
                              : <Ionicons name={step.icon} size={13} color={isNext ? '#059669' : '#94a3b8'} />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.stageLabel, done && styles.stageLabelDone]}>{t(step.label)}</Text>
                            {!!done && <Text style={styles.stageMeta}>{formatTime(done.changedAt)}</Text>}
                          </View>
                          {isNext && (
                            <TouchableOpacity
                              style={styles.stageAction}
                              disabled={busy}
                              onPress={() => {
                                onAction('stage', task.id, { stage: step.key, label: step.label, note: stageNote.trim() });
                                setStageNote('');
                              }}
                            >
                              <Text style={styles.stageActionText}>{t('Mark')}</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                    {!!nextStep && (
                      <View>
                        <Text style={styles.fieldLabel}>{t('Note (optional)')}</Text>
                        <TextInput
                          value={stageNote}
                          onChangeText={setStageNote}
                          placeholder={t('Add a note')}
                          placeholderTextColor="#94a3b8"
                          multiline
                          style={[styles.input, styles.textArea]}
                        />
                      </View>
                    )}
                  </View>
                )}
                {!showCompleteForm ? (
                  <TouchableOpacity style={[styles.actionBtn, styles.completeBtn]} onPress={() => setShowCompleteForm(true)} disabled={busy}>
                    <Ionicons name="checkmark-done-outline" size={17} color="#fff" />
                    <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t(config.finishLabel)}</Text>
                  </TouchableOpacity>
                ) : (
                  <View>
                    <Text style={styles.fieldLabel}>{t('Amount received')}</Text>
                    <TextInput
                      value={amount}
                      onChangeText={setAmount}
                      placeholder="₹0"
                      keyboardType="decimal-pad"
                      placeholderTextColor="#94a3b8"
                      style={styles.input}
                    />
                    <Text style={styles.fieldLabel}>{t('Payment transaction ID (optional)')}</Text>
                    <TextInput
                      value={txId}
                      onChangeText={setTxId}
                      placeholder={t('UPI / Cash reference')}
                      placeholderTextColor="#94a3b8"
                      autoCapitalize="characters"
                      style={styles.input}
                    />
                    <View style={styles.buttonRow}>
                      <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => setShowCompleteForm(false)}>
                        <Text style={styles.actionBtnText}>{t('Cancel')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBtn, styles.completeBtn]} onPress={handleComplete} disabled={busy}>
                        <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('Confirm')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {!isTerminal && (canDelay || canUnreachable || canCancel) && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('Report an issue')}</Text>
            {!moreAction ? (
              <View style={styles.moreRow}>
                {canDelay && (
                  <TouchableOpacity style={[styles.moreBtn, styles.moreBtnDelay]} onPress={() => setMoreAction('delayed')}>
                    <Ionicons name="time-outline" size={16} color="#c2410c" />
                    <Text style={[styles.moreBtnText, { color: '#c2410c' }]}>{t('Delayed')}</Text>
                  </TouchableOpacity>
                )}
                {canUnreachable && (
                  <TouchableOpacity style={[styles.moreBtn, styles.moreBtnDelay]} onPress={() => setMoreAction('unreachable')}>
                    <Ionicons name="call-disconnected-outline" size={16} color="#c2410c" />
                    <Text style={[styles.moreBtnText, { color: '#c2410c' }]}>{t('Customer unreachable')}</Text>
                  </TouchableOpacity>
                )}
                {canCancel && (
                  <TouchableOpacity style={[styles.moreBtn, styles.moreBtnDanger]} onPress={() => setMoreAction('cancel')}>
                    <Ionicons name="close-circle-outline" size={16} color="#be123c" />
                    <Text style={[styles.moreBtnText, { color: '#be123c' }]}>{t('Cancelled')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View>
                <Text style={styles.fieldLabel}>
                  {moreAction === 'cancel' ? t('Reason for cancelling') : moreAction === 'unreachable' ? t('Note') : t('Reason for delay')}
                </Text>
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder={t('Add a note')}
                  placeholderTextColor="#94a3b8"
                  multiline
                  style={[styles.input, styles.textArea]}
                />
                <View style={styles.buttonRow}>
                  <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => { setMoreAction(null); setReason(''); }}>
                    <Text style={styles.actionBtnText}>{t('Cancel')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, moreAction === 'cancel' ? styles.rejectBtn : styles.primaryBtn]}
                    onPress={() => { onAction(moreAction, task.id, { reason: reason.trim() }); setMoreAction(null); setReason(''); }}
                    disabled={busy}
                  >
                    <Text style={[styles.actionBtnText, { color: moreAction === 'cancel' ? '#be123c' : '#fff' }]}>{t('Confirm')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {history.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('Status timeline')}</Text>
            {history.map((event, index) => (
              <View key={index} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineStatus}>{event.status || 'Updated'}</Text>
                  <Text style={styles.timelineMeta}>{formatTime(event.changedAt)}{event.changedBy ? ` · ${event.changedBy}` : ''}</Text>
                  {!!event.note && <Text style={styles.timelineNote}>{event.note}</Text>}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function formatTime(value) {
  if (!value) return '—';
  if (value?.toDate) return value.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  if (value instanceof Date) return value.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return String(value);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingTop: 8 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#0f172a', fontSize: 16, fontWeight: '800' },
  headerSub: { color: '#64748b', fontSize: 11, marginTop: 2 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 11, fontWeight: '900' },
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  serviceIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  serviceTitle: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  serviceMeta: { color: '#64748b', fontSize: 11, marginTop: 2 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  infoLabel: { color: '#64748b', fontSize: 10, fontWeight: '700', marginBottom: 2 },
  infoValue: { color: '#0f172a', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  infoSub: { color: '#047857', fontSize: 11, marginTop: 2 },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 8 },
  callBtnText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  sectionTitle: { color: '#0f172a', fontSize: 13, fontWeight: '800', marginBottom: 12 },
  actionGroup: { marginTop: 4 },
  buttonRow: { flexDirection: 'row', gap: 9, marginTop: 4 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 12, borderRadius: 11, marginTop: 6 },
  actionBtnText: { fontSize: 13, fontWeight: '800' },
  acceptBtn: { backgroundColor: '#059669' },
  rejectBtn: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3' },
  cancelBtn: { backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  primaryBtn: { backgroundColor: '#059669', marginTop: 10 },
  completeBtn: { backgroundColor: '#059669', marginTop: 10 },
  fieldLabel: { color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 5, marginTop: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  stageList: { marginBottom: 12 },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  stageRowLocked: { opacity: 0.55 },
  stageDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  stageDotDone: { backgroundColor: '#059669' },
  stageLabel: { color: '#0f172a', fontSize: 12, fontWeight: '700' },
  stageLabelDone: { color: '#047857' },
  stageMeta: { color: '#64748b', fontSize: 9, marginTop: 2 },
  stageAction: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 7 },
  stageActionText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 6 },
  timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#059669', marginTop: 4 },
  timelineStatus: { color: '#0f172a', fontSize: 12, fontWeight: '800' },
  timelineMeta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  timelineNote: { color: '#92400e', fontSize: 10, marginTop: 2, fontStyle: 'italic' },
  moreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  moreBtnDelay: { backgroundColor: '#fff7ed', borderColor: '#fed7aa' },
  moreBtnDanger: { backgroundColor: '#fff1f2', borderColor: '#fecdd3' },
  moreBtnText: { fontSize: 11, fontWeight: '800' }
});