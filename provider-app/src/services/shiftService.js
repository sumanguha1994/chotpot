import { addDoc, collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from '../config/firebase';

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

function toMillis(value) {
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function subscribeActiveShift(providerId, onShift, onError) {
  if (!providerId) return () => {};
  try {
    const q = query(
      collection(db, 'providerShifts'),
      where('providerId', '==', providerId)
    );
    return onSnapshot(q, snapshot => {
      const shifts = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(shift => shift.status === 'active')
        .sort((a, b) => toMillis(b.startedAt) - toMillis(a.startedAt));
      onShift(shifts[0] || null);
    }, onError);
  } catch (error) {
    console.error('Could not subscribe to active shift:', error);
    onError?.(error);
    return () => {};
  }
}

export async function startShift(providerId) {
  const now = new Date();
  const dayKey = getISTDayKey(now);
  const shiftRef = await addDoc(collection(db, 'providerShifts'), {
    providerId,
    dateKey: dayKey,
    status: 'active',
    startedAt: serverTimestamp(),
    startedAtClient: now.toISOString(),
    updatedAt: serverTimestamp()
  });
  return shiftRef.id;
}

export async function endShift(shiftId, providerId) {
  const shiftRef = doc(db, 'providerShifts', shiftId);
  await updateDoc(shiftRef, {
    status: 'ended',
    endedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export function subscribeShiftHistory(providerId, onShifts, onError) {
  if (!providerId) return () => {};
  try {
    const q = query(
      collection(db, 'providerShifts'),
      where('providerId', '==', providerId)
    );
    return onSnapshot(q, snapshot => {
      const shifts = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => toMillis(b.startedAt) - toMillis(a.startedAt));
      onShifts(shifts);
    }, onError);
  } catch (error) {
    console.error('Could not subscribe to shift history:', error);
    onError?.(error);
    return () => {};
  }
}