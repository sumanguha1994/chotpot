import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { AppOwnership, ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './config/firebase';

const DEFAULT_PROVIDER_EAS_PROJECT_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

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

export async function registerProviderNotifications(providerId) {
  if (Platform.OS === 'web' || !providerId) return null;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('tasks', {
        name: 'Task assignments',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#059669',
        sound: 'default'
      });
    }

    if (runningInExpoGo()) {
      console.warn('Expo Go does not support remote push notifications. Build a preview/production APK with EAS to receive remote push notifications.');
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId || DEFAULT_PROVIDER_EAS_PROJECT_ID;

    let permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (permission.status !== 'granted') {
      console.warn('Provider push notification permission was not granted.');
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!token) return null;

    await setDoc(doc(db, 'providerNotificationTokens', token), {
      providerId,
      token,
      updatedAt: serverTimestamp()
    }, { merge: true });

    await AsyncStorage.setItem(`chotpot-provider-push-token-${providerId}`, token);
    return token;
  } catch (error) {
    console.warn('Provider push notification registration notice:', error.message || error);
    return null;
  }
}

export async function removeProviderNotificationToken(providerId) {
  if (!providerId) return;
  const token = await AsyncStorage.getItem(`chotpot-provider-push-token-${providerId}`);
  if (!token) return;
  await deleteDoc(doc(db, 'providerNotificationTokens', token));
  await AsyncStorage.removeItem(`chotpot-provider-push-token-${providerId}`);
}