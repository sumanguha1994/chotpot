import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/config/firebase';
import { tr } from './src/config/localization';
import KeyboardSafeScrollView from './src/components/KeyboardSafeScrollView';
import { restoreShopSession, signInWithPhone, signOutShop } from './src/services/authService';
import { advanceShopStep, setItemAvailability, subscribeShopOrders } from './src/services/shopOrderService';
import OrdersScreen from './src/screens/OrdersScreen';
import OrderDetailsScreen from './src/screens/OrderDetailsScreen';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('en');
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const loggingInRef = useRef(false);

  const t = useCallback(value => tr(language, value), [language]);

  useEffect(() => {
    AsyncStorage.getItem('chotpot-shopkeeper-language').then(value => {
      if (value === 'bn' || value === 'en') setLanguage(value);
    }).catch(() => {});
  }, []);

  useEffect(() => onAuthStateChanged(auth, async currentUser => {
    if (loggingInRef.current) return;
    if (!currentUser) {
      setCheckingAuth(false);
      setUser(null);
      return;
    }
    try {
      setUser(await restoreShopSession());
    } catch (sessionError) {
      console.error('Could not restore shop session:', sessionError);
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }), []);

  const shopId = user?.shopId || '';

  useEffect(() => {
    if (!shopId) return undefined;
    return subscribeShopOrders(shopId, setOrders, err => {
      console.error('Could not load shop orders:', err);
    });
  }, [shopId]);

  const handleLogin = async () => {
    if (!phone.trim()) {
      setError(t('Enter your phone number.'));
      return;
    }
    setWorking(true);
    setError('');
    loggingInRef.current = true;
    try {
      setUser(await signInWithPhone(phone, pin));
      setPin('');
    } catch (loginError) {
      console.error('Shop sign-in failed:', loginError);
      setError(loginError.message || 'Sign-in failed.');
    } finally {
      loggingInRef.current = false;
      setWorking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutShop();
    } catch (err) {
      Alert.alert('Could not sign out', err.message || 'Try again.');
    }
    setUser(null);
  };

  const handleStep = async (orderId, stepKey, label, note) => {
    setWorking(true);
    try {
      await advanceShopStep(orderId, shopId, stepKey, label, note);
    } catch (err) {
      Alert.alert(t('Could not update order'), err.message || 'Try again.');
    } finally {
      setWorking(false);
    }
  };

  const handleAvailability = async (orderId, index, availability, quantity, note) => {
    setWorking(true);
    try {
      await setItemAvailability(orderId, shopId, index, availability, quantity, note);
    } catch (err) {
      Alert.alert(t('Could not update order'), err.message || 'Try again.');
    } finally {
      setWorking(false);
    }
  };

  const handleCall = async value => {
    const clean = String(value || '').trim();
    if (!clean) return Alert.alert(t('No phone'), 'No phone number available.');
    try {
      await Linking.openURL(`tel:${clean.replace(/[^\d+]/g, '')}`);
    } catch (err) {
      Alert.alert('Could not open call', err.message || 'Try again.');
    }
  };

  if (checkingAuth) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#059669" />
        <Text style={styles.loading}>{t('Connecting')}</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.loginScreen}>
        <StatusBar style="dark" />
        <KeyboardSafeScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
          <View style={styles.loginCard}>
            <View style={styles.loginIcon}>
              <Ionicons name="storefront-outline" size={28} color="#059669" />
            </View>
            <Text style={styles.loginTitle}>{t('ChotPot Shopkeeper')}</Text>
            <Text style={styles.loginSub}>{t('Only shops added in the admin panel can sign in.')}</Text>
            {!!error && <Text style={styles.error}>{error}</Text>}
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder={t('Phone number')}
              keyboardType="phone-pad"
              placeholderTextColor="#94a3b8"
              maxLength={15}
              style={styles.input}
            />
            <TextInput
              value={pin}
              onChangeText={setPin}
              placeholder={t('PIN (if set by admin)')}
              secureTextEntry
              keyboardType="number-pad"
              placeholderTextColor="#94a3b8"
              maxLength={8}
              style={styles.input}
            />
            <TouchableOpacity style={styles.primaryButton} onPress={handleLogin} disabled={working}>
              <Text style={styles.primaryText}>{working ? `${t('Signing in')}…` : t('Sign in')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardSafeScrollView>
      </View>
    );
  }

  const selectedOrder = orders.find(order => order.id === selectedOrderId);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t('ChotPot Shopkeeper')}</Text>
          <Text style={styles.headerSub}>{user.name || user.phone}</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            const next = language === 'bn' ? 'en' : 'bn';
            setLanguage(next);
            AsyncStorage.setItem('chotpot-shopkeeper-language', next).catch(() => {});
          }}
          style={styles.langToggle}
        >
          <Ionicons name="language-outline" size={17} color="#047857" />
          <Text style={styles.langText}>{language === 'bn' ? 'বাং' : 'EN'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#475569" />
        </TouchableOpacity>
      </View>

      {working && <ActivityIndicator style={styles.busy} color="#059669" />}

      {selectedOrder ? (
        <OrderDetailsScreen
          order={selectedOrder}
          language={language}
          onBack={() => setSelectedOrderId('')}
          onAction={handleStep}
          onAvailability={handleAvailability}
          onCall={handleCall}
          busy={working}
        />
      ) : (
        <KeyboardSafeScrollView contentContainerStyle={styles.content}>
          <OrdersScreen
            orders={orders}
            language={language}
            onSelect={setSelectedOrderId}
          />
        </KeyboardSafeScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loading: { color: '#64748b', fontSize: 13, fontWeight: '600' },
  loginScreen: { flex: 1, backgroundColor: '#ecfdf5' },
  loginCard: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 22, padding: 22, shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  loginIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  loginTitle: { color: '#0f172a', fontSize: 20, fontWeight: '900', marginBottom: 4 },
  loginSub: { color: '#64748b', fontSize: 12, marginBottom: 16, lineHeight: 18 },
  error: { color: '#be123c', fontSize: 12, fontWeight: '700', marginBottom: 12, lineHeight: 18 },
  input: { width: '100%', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, color: '#0f172a', marginBottom: 10 },
  primaryButton: { width: '100%', backgroundColor: '#059669', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ecfdf5', paddingHorizontal: 16, paddingTop: 30, paddingBottom: 12 },
  headerTitle: { color: '#0f172a', fontSize: 17, fontWeight: '900' },
  headerSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  langToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  langText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  logoutBtn: { padding: 6 },
  busy: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  content: { padding: 14, paddingBottom: 30 }
});
