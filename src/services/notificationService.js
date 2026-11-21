import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants, { AppOwnership, ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const DEFAULT_EAS_PROJECT_ID = 'b2a4d6e1-7869-4928-afe8-451fa5a448f3';

function runningInExpoGo() {
  return Constants.appOwnership === AppOwnership.Expo ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function registerForBookingNotifications(userId) {
  if (Platform.OS === 'web' || !userId) return null;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Booking updates',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#059669',
        sound: 'default'
      });
    }

    if (runningInExpoGo()) {
      console.warn('Expo Go does not support remote push notifications in modern Expo SDK. Build a preview/production APK with EAS to receive remote push notifications.');
      return null;
    }

    let permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (permission.status !== 'granted') {
      console.warn('Push notification permission was not granted by user.');
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId || DEFAULT_EAS_PROJECT_ID;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!token) return null;

    await setDoc(doc(db, 'userNotificationTokens', userId, 'tokens', token), {
      token,
      updatedAt: serverTimestamp()
    }, { merge: true });

    await AsyncStorage.setItem(`chotpot-push-token-${userId}`, token);
    return token;
  } catch (error) {
    console.warn('Push notification registration notice:', error.message || error);
    return null;
  }
}

export async function removeBookingNotificationToken(userId) {
  if (!userId) return;
  const token = await AsyncStorage.getItem(`chotpot-push-token-${userId}`);
  if (!token) return;
  await deleteDoc(doc(db, 'userNotificationTokens', userId, 'tokens', token));
  await AsyncStorage.removeItem(`chotpot-push-token-${userId}`);
}
