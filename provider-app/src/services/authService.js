import {
  deleteDoc, doc, getDoc, serverTimestamp, setDoc
} from 'firebase/firestore';
import { signInAnonymously, signOut } from 'firebase/auth';
import { auth, db } from '../config/firebase';

export function phoneKey(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export function isValidPhone(input) {
  return phoneKey(input).length === 10;
}

function sessionRef(uid) {
  return doc(db, 'providerSessions', uid);
}

async function ensureAnonymousUser() {
  if (auth.currentUser && auth.currentUser.isAnonymous) return auth.currentUser;
  const credential = await signInAnonymously(auth);
  return credential.user;
}

export async function restoreProviderSession() {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    const snap = await getDoc(sessionRef(user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.providerId) return null;
    return {
      uid: user.uid,
      providerId: data.providerId,
      name: data.name || '',
      phone: data.phone || ''
    };
  } catch (error) {
    console.error('Could not restore provider session:', error);
    return null;
  }
}

export async function signInWithPhone(rawPhone, pin) {
  const phone = phoneKey(rawPhone);
  if (phone.length !== 10) {
    throw new Error('Enter a valid 10-digit phone number.');
  }
  const user = await ensureAnonymousUser().catch(error => {
    if (error?.code === 'auth/operation-not-allowed') {
      throw new Error('Phone sign-in is not enabled yet. Ask the administrator to enable Anonymous sign-in in Firebase Console.');
    }
    throw error;
  });
  const loginSnap = await getDoc(doc(db, 'providerLogins', phone));
  if (!loginSnap.exists()) {
    throw new Error('This number is not registered as a provider. Contact the administrator.');
  }
  const login = loginSnap.data();
  if (login.active === false) {
    throw new Error('This provider account is inactive. Contact the administrator.');
  }
  const providerId = login.providerId;
  const name = login.name || '';
  const enteredPin = String(pin || '').trim();
  try {
    await setDoc(sessionRef(user.uid), {
      uid: user.uid,
      providerId,
      phone,
      name,
      pin: enteredPin,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    if (error?.code === 'permission-denied') {
      throw new Error('Sign-in was not allowed. Check your phone number and PIN, or contact the administrator.');
    }
    throw error;
  }
  return { uid: user.uid, providerId, name, phone };
}

export async function signOutProvider() {
  const user = auth.currentUser;
  try {
    if (user) await deleteDoc(sessionRef(user.uid));
  } catch (error) {
    console.error('Could not clear provider session:', error);
  }
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Could not sign out provider:', error);
  }
}