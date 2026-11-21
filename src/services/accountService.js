import { collection, deleteDoc, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { db, storage } from '../config/firebase';

export async function deleteAccountData(uid) {
  if (!uid) throw new Error('Missing account ID');
  const ownedCollections = ['complaints', 'galleryMedia', 'reviews'];
  const snapshots = await Promise.all(ownedCollections.map(name =>
    getDocs(query(collection(db, name), where(name === 'galleryMedia' ? 'createdBy' : 'userId', '==', uid)))
  ));
  const notificationTokens = await getDocs(collection(db, 'userNotificationTokens', uid, 'tokens'));
  const gallery = snapshots[1].docs;
  const storagePaths = gallery.map(item => item.data().storagePath).filter(Boolean);
  await Promise.all(storagePaths.map(path => deleteObject(ref(storage, path))));
  const refs = [
    doc(db, 'users', uid),
    doc(db, 'userLocations', uid),
    doc(db, 'userActiveBookingLocks', uid),
    ...notificationTokens.docs.map(item => item.ref),
    ...snapshots.flatMap(snap => snap.docs.map(item => item.ref))
  ];
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach(reference => batch.delete(reference));
    await batch.commit();
  }
}
