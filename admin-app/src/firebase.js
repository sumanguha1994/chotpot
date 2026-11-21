import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth
} from 'firebase/auth';
import { Platform } from 'react-native';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyB2r62p1R5uCF2xGe8jFyuY8yttIgNPyfk',
  authDomain: 'chotpot-af0bd.firebaseapp.com',
  projectId: 'chotpot-af0bd',
  storageBucket: 'chotpot-af0bd.firebasestorage.app',
  messagingSenderId: '798377244875',
  appId: '1:798377244875:web:e8e9b795ec8b87432d034e'
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
let auth;
try {
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
} catch (error) {
  if (error.code !== 'auth/already-initialized') throw error;
  auth = getAuth(app);
}

export { auth };
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: Platform.OS !== 'web'
});
