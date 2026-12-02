import * as Location from 'expo-location';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export async function startLocationSharing(providerId) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Location permission is required to share your location with admin.');
  }

  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Could not get valid location coordinates.');
  }

  await setDoc(doc(db, 'providerLocations', providerId), {
    providerId,
    latitude,
    longitude,
    accuracyMeters: Number.isFinite(accuracy) ? accuracy : null,
    isSharing: true,
    updatedAt: serverTimestamp()
  }, { merge: true });

  return Location.watchPositionAsync({
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 30000,
    distanceInterval: 30
  }, position => {
    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    setDoc(doc(db, 'providerLocations', providerId), {
      providerId,
      latitude,
      longitude,
      accuracyMeters: Number.isFinite(accuracy) ? accuracy : null,
      isSharing: true,
      updatedAt: serverTimestamp()
    }, { merge: true }).catch(error => {
      console.error('Could not update provider location:', error);
    });
  });
}

export async function stopLocationSharing(providerId) {
  await setDoc(doc(db, 'providerLocations', providerId), {
    providerId,
    isSharing: false,
    stoppedAt: serverTimestamp()
  }, { merge: true });
}