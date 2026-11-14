import * as Location from 'expo-location';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { distanceFromServiceCenter, isInsideServiceArea, SERVICE_AREA } from '../config/serviceArea';

function withTimeout(promise, milliseconds, message) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), milliseconds);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

function formatAddress(place) {
  if (!place) return '';
  return [place.name, place.street, place.district, place.city, place.region]
    .filter((part, index, values) => part && values.indexOf(part) === index)
    .join(', ');
}

export async function getCurrentServiceLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Location permission is needed to check service availability in Jhargram.');
  }

  let position;
  let usedRecentLocation = false;
  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        mayShowUserSettingsDialog: true
      }),
      18000,
      'GPS is taking too long. Turn on precise location and try again near a window or outdoors.'
    );
  } catch (currentLocationError) {
    try {
      // A recent device fix keeps refresh usable when GPS is temporarily slow.
      position = await Location.getLastKnownPositionAsync({ maxAge: 120000, requiredAccuracy: 1000 });
      usedRecentLocation = Boolean(position);
    } catch (cachedLocationError) {
      position = null;
    }
    if (!position) throw currentLocationError;
  }
  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('The device did not return valid GPS coordinates. Try again outside or near a window.');
  }
  let address = '';

  try {
    const [place] = await withTimeout(
      Location.reverseGeocodeAsync({ latitude, longitude }),
      6000,
      'Address lookup timed out'
    );
    address = formatAddress(place);
  } catch (error) {
    // Coordinates are still useful if the geocoder is offline or unavailable.
  }

  const distanceKm = distanceFromServiceCenter(latitude, longitude);
  return {
    latitude,
    longitude,
    accuracyMeters: accuracy ?? null,
    address: address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    distanceFromJhargramKm: Number(distanceKm.toFixed(2)),
    withinServiceArea: isInsideServiceArea(distanceKm),
    serviceArea: {
      name: SERVICE_AREA.name,
      radiusKm: SERVICE_AREA.radiusKm,
      centerLatitude: SERVICE_AREA.latitude,
      centerLongitude: SERVICE_AREA.longitude
    },
    capturedAt: new Date(position.timestamp).toISOString(),
    usedRecentLocation
  };
}

// Save the most recent explicit location refresh as its own Firebase document.
export async function saveUserLocation(userId, location) {
  if (!userId) throw new Error('A signed-in user is required to save this location.');

  await withTimeout(
    setDoc(doc(db, 'userLocations', userId), {
      userId,
      ...location,
      updatedAt: serverTimestamp()
    }, { merge: true }),
    10000,
    'Firebase did not confirm the location sync within 10 seconds.'
  );
}
