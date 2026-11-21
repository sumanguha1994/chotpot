import { doc, runTransaction } from 'firebase/firestore';
import { db } from '../config/firebase';

export function normalizeIndianPhoneNumber(value) {
  const digits = String(value || '').replace(/\D/g, '');
  const nationalNumber = digits.length === 12 && digits.startsWith('91')
    ? digits.slice(2)
    : digits;
  return nationalNumber.length === 10 ? nationalNumber : null;
}

export async function ensurePhoneNumberClaim(uid, phone) {
  const nationalNumber = normalizeIndianPhoneNumber(phone);
  if (!nationalNumber) throw new Error('A valid 10-digit phone number is required to protect this account’s free-booking quota.');

  const userRef = doc(db, 'users', uid);
  const claimRef = doc(db, 'phoneNumberClaims', `91${nationalNumber}`);
  await runTransaction(db, async transaction => {
    const profile = await transaction.get(userRef);
    const claim = await transaction.get(claimRef);
    if (!profile.exists()) throw new Error('Your account profile could not be found.');
    const savedNumber = normalizeIndianPhoneNumber(profile.data().phone);
    if (savedNumber !== nationalNumber) throw new Error('Your account phone number does not match the saved profile.');
    if (claim.exists() && claim.data().uid !== uid) {
      throw new Error('This phone number is already linked to another account.');
    }
    if (!claim.exists()) transaction.set(claimRef, { uid });
  });
}
