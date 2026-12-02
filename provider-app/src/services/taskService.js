import {
  collection, doc, getDocs, onSnapshot, query, runTransaction, serverTimestamp, Timestamp, updateDoc, where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getActionConfig } from '../config/categoryActions';

const PROVIDER_TERMINAL_STATUSES = new Set(['Completed', 'Cancelled', 'Rejected', 'Delivered']);
const ACTIVE_STATUSES = ['Confirmed', 'Assigned', 'Provider on the way', 'Arrived', 'In progress'];
const ASSIGNABLE_STATUSES = ['Confirmed', 'Assigned'];

function toMillis(value) {
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function getISTDayKey(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const y = parts.find(p => p.type === 'year')?.value;
    const m = parts.find(p => p.type === 'month')?.value;
    const d = parts.find(p => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch (_) {}
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export const TASK_BUCKETS = {
  pending: ['Confirmed', 'Assigned'],
  active: ['Provider on the way', 'Arrived', 'In progress', 'Delayed'],
  completed: ['Completed', 'Delivered'],
  cancelled: ['Cancelled', 'Rejected']
};

export function matchesBucket(status, bucket) {
  const list = TASK_BUCKETS[bucket];
  return Array.isArray(list) && list.includes(status);
}

export function getStatusTimeMillis(task, statuses) {
  const wanted = Array.isArray(statuses) ? statuses : [statuses];
  const history = Array.isArray(task?.statusHistory) ? task.statusHistory : [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (wanted.includes(history[i]?.status)) {
      const ms = toMillis(history[i]?.changedAt);
      if (ms) return ms;
    }
  }
  return toMillis(task?.updatedAt) || toMillis(task?.createdAtServer) || toMillis(task?.createdAt);
}

export function computeTaskStats(tasks) {
  const now = new Date();
  const todayKey = getISTDayKey(now);
  const weekKey = getISTDayKey(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000));
  const stats = {
    total: 0, todayAssigned: 0, pending: 0, active: 0,
    completedToday: 0, completedWeek: 0, todayEarnings: 0, weekEarnings: 0
  };
  const list = Array.isArray(tasks) ? tasks : [];
  stats.total = list.length;
  for (const task of list) {
    const status = task.status;
    if (matchesBucket(status, 'pending')) stats.pending += 1;
    if (matchesBucket(status, 'active')) stats.active += 1;

    const assignedMs = getStatusTimeMillis(task, 'Assigned');
    if (assignedMs && getISTDayKey(new Date(assignedMs)) === todayKey) stats.todayAssigned += 1;

    if (matchesBucket(status, 'completed')) {
      const completedMs = getStatusTimeMillis(task, ['Completed', 'Delivered']);
      const key = completedMs ? getISTDayKey(new Date(completedMs)) : '';
      if (key && key === todayKey) stats.completedToday += 1;
      if (key && key >= weekKey && key <= todayKey) {
        stats.completedWeek += 1;
        const earned = Number(task.paymentAmount ?? task.totalAmount ?? 0);
        stats.weekEarnings += earned;
        if (key === todayKey) stats.todayEarnings += earned;
      }
    }
  }
  return stats;
}

export function isProviderTask(booking) {
  if (!booking) return false;
  return booking.assignedProvider?.id != null || !!booking.partnerPhone;
}

export function isTaskActive(status) {
  return ACTIVE_STATUSES.includes(status);
}

export function isTaskTerminal(status) {
  return PROVIDER_TERMINAL_STATUSES.has(status);
}

export function subscribeProviderTasks(providerId, onTasks, onError) {
  if (!providerId) return () => {};
  try {
    const q = query(
      collection(db, 'bookings'),
      where('assignedProvider.id', '==', providerId)
    );
    return onSnapshot(q, snapshot => {
      const tasks = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
      tasks.sort((a, b) => toMillis(b.createdAtServer) - toMillis(a.createdAtServer));
      onTasks(tasks);
    }, onError);
  } catch (error) {
    console.error('Could not subscribe to provider tasks:', error);
    onError?.(error);
    return () => {};
  }
}

export async function acceptTask(bookingId, providerId) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.status !== 'Confirmed' && data.status !== 'Assigned') {
      throw new Error('This task is not in an acceptable state.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Assigned',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Assigned', changedAt: Timestamp.now(), changedBy: `provider:${providerId}` }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function rejectTask(bookingId, providerId, reason) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.status !== 'Confirmed' && data.status !== 'Assigned') {
      throw new Error('This task is not in a state that can be rejected.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Rejected',
      rejectionReason: reason || 'Provider rejected the task',
      assignmentStatus: 'cancelled',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Rejected', changedAt: Timestamp.now(), changedBy: `provider:${providerId}`, note: reason }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function markEnRoute(bookingId, providerId, eta) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.status !== 'Assigned') {
      throw new Error('Accept the task before marking en route.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Provider on the way',
      assignmentStatus: 'en_route',
      estimatedArrival: eta || 'On the way',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Provider on the way', changedAt: Timestamp.now(), changedBy: `provider:${providerId}` }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function markArrived(bookingId, providerId) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (!['Assigned', 'Provider on the way', 'Delayed'].includes(data.status)) {
      throw new Error('This task cannot be marked as arrived in its current state.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Arrived',
      assignmentStatus: 'arrived',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Arrived', changedAt: Timestamp.now(), changedBy: `provider:${providerId}` }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function startTask(bookingId, providerId) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.status !== 'Arrived') {
      throw new Error('Mark as arrived before starting the task.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'In progress',
      assignmentStatus: 'in_progress',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'In progress', changedAt: Timestamp.now(), changedBy: `provider:${providerId}` }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function completeTask(bookingId, providerId, paymentAmount, paymentTransactionId) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.status !== 'In progress') {
      throw new Error('Start the task before completing it.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    const amount = paymentAmount != null && paymentAmount !== '' ? Number(paymentAmount) : null;
    if (amount != null && (!Number.isFinite(amount) || amount < 0 || amount > 1000000)) {
      throw new Error('Invalid payment amount.');
    }
    const txId = paymentTransactionId?.trim() || null;
    transaction.update(bookingRef, {
      status: 'Completed',
      assignmentStatus: 'completed',
      actualDuration: 'Completed',
      customerBehavior: 'Good',
      providerFeedback: 'Service completed successfully',
      paymentAmount: amount,
      paymentTransactionId: txId,
      paymentRecordedAt: txId ? serverTimestamp() : null,
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Completed', changedAt: Timestamp.now(), changedBy: `provider:${providerId}` }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function markDelayed(bookingId, providerId, reason) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (!['Assigned', 'Provider on the way', 'Arrived', 'In progress'].includes(data.status)) {
      throw new Error('This task cannot be marked as delayed in its current state.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Delayed',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Delayed', changedAt: Timestamp.now(), changedBy: `provider:${providerId}`, note: reason || 'Provider reported a delay' }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function markUnreachable(bookingId, providerId, note) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (!['Assigned', 'Provider on the way', 'Arrived'].includes(data.status)) {
      throw new Error('This task cannot be marked unreachable in its current state.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Delayed',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Delayed', changedAt: Timestamp.now(), changedBy: `provider:${providerId}`, note: note || 'Customer unreachable' }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function cancelTask(bookingId, providerId, reason) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (!['Assigned', 'Provider on the way', 'Arrived', 'Delayed'].includes(data.status)) {
      throw new Error('This task cannot be cancelled in its current state.');
    }
    if (data.assignedProvider?.id !== providerId) {
      throw new Error('This task is not assigned to you.');
    }
    transaction.update(bookingRef, {
      status: 'Cancelled',
      assignmentStatus: 'cancelled',
      statusHistory: [
        ...(Array.isArray(data.statusHistory) ? data.statusHistory : []),
        { status: 'Cancelled', changedAt: Timestamp.now(), changedBy: `provider:${providerId}`, note: reason || 'Provider cancelled the task' }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export async function recordTaskStage(bookingId, providerId, stepKey, label, note) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This task no longer exists.');
    const data = snap.data();
    if (data.assignedProvider?.id !== providerId) throw new Error('This task is not assigned to you.');
    if (data.status !== 'In progress') throw new Error('Start the task before recording progress.');
    const config = getActionConfig(data);
    const step = config.steps.find(item => item.key === stepKey);
    if (!step) throw new Error('This step is not available for this task.');
    const history = Array.isArray(data.statusHistory) ? data.statusHistory : [];
    const recorded = history.filter(entry => typeof entry?.stage === 'string').map(entry => entry.stage);
    if (recorded.includes(stepKey)) throw new Error('This step has already been recorded.');
    const expected = config.steps.find(item => !recorded.includes(item.key));
    if (!expected || expected.key !== stepKey) throw new Error('Complete the previous step first.');
    transaction.update(bookingRef, {
      statusHistory: [
        ...history,
        {
          status: label || step.label,
          stage: stepKey,
          changedAt: Timestamp.now(),
          changedBy: `provider:${providerId}`,
          ...(note?.trim() ? { note: note.trim().slice(0, 500) } : {})
        }
      ],
      updatedAt: serverTimestamp()
    });
  });
}

export function subscribeProviderPayouts(providerId, onPayouts, onError) {
  if (!providerId) return () => {};
  const q = query(
    collection(db, 'providerPayouts'),
    where('providerId', '==', providerId)
  );
  return onSnapshot(q, snapshot => {
    const payouts = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      });
    onPayouts(payouts);
  }, onError);
}

export async function getTaskEarnings(providerId, period = 'today') {
  const now = new Date();
  const dayKey = getISTDayKey(now);
  let startKey = dayKey;
  if (period === 'week') {
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    startKey = getISTDayKey(weekAgo);
  } else if (period === 'month') {
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    startKey = getISTDayKey(monthAgo);
  }
  const q = query(
    collection(db, 'bookings'),
    where('assignedProvider.id', '==', providerId)
  );
  const snapshot = await getDocs(q);
  const completed = snapshot.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(b => matchesBucket(b.status, 'completed'));
  const filtered = completed.filter(b => {
    const ms = getStatusTimeMillis(b, ['Completed', 'Delivered']);
    if (!ms) return false;
    return getISTDayKey(new Date(ms)) >= startKey;
  });
  const totalEarned = filtered.reduce((sum, b) => sum + Number(b.paymentAmount ?? b.totalAmount ?? 0), 0);
  return {
    count: filtered.length,
    totalEarned,
    tasks: filtered
  };
}

export async function subscribeEarnings(providerId, period, onEarnings, onError) {
  if (!providerId) return () => {};
  getTaskEarnings(providerId, period).then(onEarnings).catch(onError);
  const q = query(
    collection(db, 'bookings'),
    where('assignedProvider.id', '==', providerId)
  );
  return onSnapshot(q, () => {
    getTaskEarnings(providerId, period).then(onEarnings).catch(onError);
  }, onError);
}