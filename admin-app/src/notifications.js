import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { AppOwnership, ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const DEFAULT_ADMIN_EAS_PROJECT_ID = '8a19d64c-765d-47e4-bb70-92fe3d72e5b9';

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

export async function registerAdminNotifications(userId) {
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
      console.warn('Expo Go does not support remote push notifications. Build a preview/production admin APK with EAS to receive remote push notifications.');
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId || DEFAULT_ADMIN_EAS_PROJECT_ID;

    let permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (permission.status !== 'granted') {
      console.warn('Admin push notification permission was not granted.');
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!token) return null;

    await setDoc(doc(db, 'adminNotificationTokens', token), {
      uid: userId,
      token,
      updatedAt: serverTimestamp()
    }, { merge: true });

    await AsyncStorage.setItem(`chotpot-admin-push-token-${userId}`, token);
    return token;
  } catch (error) {
    console.warn('Admin push notification registration notice:', error.message || error);
    return null;
  }
}

export async function removeAdminNotificationToken(userId) {
  if (!userId) return;
  const token = await AsyncStorage.getItem(`chotpot-admin-push-token-${userId}`);
  if (!token) return;
  await deleteDoc(doc(db, 'adminNotificationTokens', token));
  await AsyncStorage.removeItem(`chotpot-admin-push-token-${userId}`);
}
