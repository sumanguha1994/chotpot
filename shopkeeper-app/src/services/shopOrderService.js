import {
  collection, doc, onSnapshot, query, runTransaction, serverTimestamp, Timestamp, where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { WORKFLOW_STEPS, getNextStep } from '../config/workflow';

function toMillis(value) {
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function subscribeShopOrders(shopId, onOrders, onError) {
  if (!shopId) return () => {};
  try {
    const q = query(collection(db, 'bookings'), where('shopId', '==', shopId));
    return onSnapshot(q, snapshot => {
      const orders = snapshot.docs
        .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
        .sort((a, b) => toMillis(b.createdAtServer) - toMillis(a.createdAtServer));
      onOrders(orders);
    }, onError);
  } catch (error) {
    console.error('Could not subscribe to shop orders:', error);
    onError?.(error);
    return () => {};
  }
}

export async function advanceShopStep(bookingId, shopId, stepKey, label, note) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This order no longer exists.');
    const data = snap.data();
    if (data.shopId !== shopId) throw new Error('This order is not assigned to your shop.');
    const step = WORKFLOW_STEPS.find(item => item.key === stepKey);
    if (!step) throw new Error('This step is not available.');
    const expected = getNextStep(data.shopProgress);
    if (!expected || expected.key !== stepKey) throw new Error('Complete the previous step first.');
    const progress = Array.isArray(data.shopProgress) ? data.shopProgress : [];
    const isLast = stepKey === WORKFLOW_STEPS[WORKFLOW_STEPS.length - 1].key;
    transaction.update(bookingRef, {
      shopProgress: [
        ...progress,
        {
          step: stepKey,
          status: label || step.label,
          changedAt: Timestamp.now(),
          changedBy: `shop:${shopId}`,
          ...(note?.trim() ? { note: note.trim().slice(0, 500) } : {})
        }
      ],
      shopStatus: isLast ? 'awaiting_delivery' : 'in_progress',
      updatedAt: serverTimestamp()
    });
  });
}

export async function setItemAvailability(bookingId, shopId, index, availability, quantity, note) {
  const bookingRef = doc(db, 'bookings', bookingId);
  await runTransaction(db, async transaction => {
    const snap = await transaction.get(bookingRef);
    if (!snap.exists()) throw new Error('This order no longer exists.');
    const data = snap.data();
    if (data.shopId !== shopId) throw new Error('This order is not assigned to your shop.');
    if (!['Available', 'Not available', 'Partial', 'Alternative'].includes(availability)) {
      throw new Error('Invalid availability value.');
    }
    const current = data.shopItemAvailability && typeof data.shopItemAvailability === 'object'
      ? data.shopItemAvailability
      : {};
    transaction.update(bookingRef, {
      shopItemAvailability: {
        ...current,
        [String(index)]: {
          availability,
          quantity: String(quantity || '').slice(0, 100),
          note: String(note || '').slice(0, 300),
          updatedAt: Timestamp.now(),
          updatedBy: `shop:${shopId}`
        }
      },
      updatedAt: serverTimestamp()
    });
  });
}
