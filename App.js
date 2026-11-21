import React, { useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar, PanResponder, Alert, ActivityIndicator } from 'react-native';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from './src/config/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, where, orderBy, serverTimestamp, updateDoc } from 'firebase/firestore';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import BookingScreen from './src/screens/BookingScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import GalleryScreen from './src/screens/GalleryScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import WalletScreen from './src/screens/WalletScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import HelpScreen from './src/screens/HelpScreen';
import FAQScreen from './src/screens/FAQScreen';
import TrackingScreen from './src/screens/TrackingScreen';
import LegalScreen from './src/screens/LegalScreen';
import { tr } from './src/config/localization';
import { getFreeBookingState } from './src/services/freeQuota';
import { isTerminalBooking } from './src/services/bookingPolicy';
import { ensurePhoneNumberClaim } from './src/services/phoneNumberClaims';
import { registerForBookingNotifications, removeBookingNotificationToken } from './src/services/notificationService';

function MainApp() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [language, setLanguage] = useState('en');
  const [screen, setScreen] = useState('home');
  const [selectedService, setSelectedService] = useState({ name: 'Electrician', subtitle: 'From ₹149', mode: 'service' });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [serviceLocation, setServiceLocation] = useState(null);
  const [freeQuota, setFreeQuota] = useState(3);
  const [orders, setOrders] = useState([]);
  const [serviceAvailability, setServiceAvailability] = useState({});
  const [serviceCatalog, setServiceCatalog] = useState({});
  const [expressCard, setExpressCard] = useState(null);
  const [pricingRules, setPricingRules] = useState(null);
  const [syncWarning, setSyncWarning] = useState('');
  const [pendingNotificationBookingId, setPendingNotificationBookingId] = useState(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;

  useEffect(() => {
    let revision = 0;
    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
      const currentRevision = ++revision;
      if (!firebaseUser) {
        setUser(null);
        setOrders([]);
        setFreeQuota(3);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await getDoc(doc(db, 'users', firebaseUser.uid));
        const tokenResult = await firebaseUser.getIdTokenResult();
        if (currentRevision !== revision) return;
        if (!profile.exists()) {
          setUser(null);
        } else {
          const profileData = profile.data();
          if (profileData.accountDisabled !== true) {
            await ensurePhoneNumberClaim(firebaseUser.uid, profileData.phone);
            if (currentRevision !== revision) return;
          }
          setFreeQuota(getFreeBookingState(profileData).freeBookingsLeft);
          setUser({
            ...profileData,
            uid: firebaseUser.uid,
            isDemo: false,
            isAdmin: tokenResult.claims.admin === true,
            phoneVerified: false
          });
        }
      } catch (error) {
        if (currentRevision !== revision) return;
        console.error('Failed to restore Firebase user profile:', error);
        Alert.alert(
          error.code === 'permission-denied' ? 'Phone identity check needs Firestore rules' : 'Could not load your account',
          error.code === 'permission-denied'
            ? 'Publish the owner-only get and create rules for phoneNumberClaims, then reopen ChotPot. Existing claims are read rather than overwritten. Do not make this collection publicly readable.'
            : error.message || 'Check your connection and Firebase permissions, then try again.'
        );
        setUser(null);
      } finally {
        if (currentRevision === revision) setAuthReady(true);
      }
    }, error => {
      console.error('Firebase authentication state error:', error);
      Alert.alert('Authentication error', error.message || 'Could not check your sign-in session.');
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user?.uid || user.isDemo) return undefined;
    return onSnapshot(doc(db, 'users', user.uid), snapshot => {
      if (!snapshot.exists()) return;
      const profile = snapshot.data();
      setFreeQuota(getFreeBookingState(profile).freeBookingsLeft);
      setUser(current => {
        if (current?.uid !== snapshot.id || current.accountDisabled === (profile.accountDisabled === true)) return current;
        return { ...current, accountDisabled: profile.accountDisabled === true, accountStatus: profile.accountStatus || 'active' };
      });
    }, error => {
      console.error('Failed to keep free-booking count current:', error);
    });
  }, [user?.uid, user?.isDemo]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const bookingId = response.notification.request.content.data?.bookingId;
      if (typeof bookingId === 'string') setPendingNotificationBookingId(bookingId);
    });
    Notifications.getLastNotificationResponseAsync().then(response => {
      const bookingId = response?.notification.request.content.data?.bookingId;
      if (typeof bookingId === 'string') setPendingNotificationBookingId(bookingId);
    }).catch(error => {
      console.error('Could not read the last notification response:', error);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!user?.uid || user.accountDisabled || !pendingNotificationBookingId) return undefined;
    let active = true;
    getDoc(doc(db, 'bookings', pendingNotificationBookingId)).then(snapshot => {
      if (!active) return;
      if (!snapshot.exists() || snapshot.data().userId !== user.uid) {
        Alert.alert(tr(language, 'Booking unavailable'), tr(language, 'This notification does not belong to the signed-in account.'));
        return;
      }
      setSelectedOrder({ id: snapshot.id, ...snapshot.data() });
      setScreen('tracking');
    }).catch(error => {
      if (!active) return;
      console.error('Could not open booking from notification:', error);
      Alert.alert(tr(language, 'Could not open booking'), error.message || tr(language, 'Check your connection and booking permissions, then try again.'));
    }).finally(() => {
      if (active) {
        setPendingNotificationBookingId(null);
        Notifications.clearLastNotificationResponseAsync().catch(error => {
          console.error('Could not clear the handled notification response:', error);
        });
      }
    });
    return () => { active = false; };
  }, [user?.uid, user?.accountDisabled, pendingNotificationBookingId, language]);

  useEffect(() => {
    if (!user?.uid || user.accountDisabled) return undefined;
    registerForBookingNotifications(user.uid).catch(error => {
      console.error('Could not register booking notifications:', error);
      Alert.alert(tr(language, 'Notifications unavailable'), error.message || tr(language, 'Check notification permission and Firebase token rules.'));
    });
    return undefined;
  }, [user?.uid, user?.accountDisabled]);

  useEffect(() => {
    AsyncStorage.getItem('chotpot-language').then(value => {
      if (value === 'bn' || value === 'en') setLanguage(value);
    }).catch(() => {});
  }, []);
  const changeLanguage = (value) => {
    setLanguage(value);
    AsyncStorage.setItem('chotpot-language', value).catch(() => {});
  };

  const goBack = () => {
    const cur = screenRef.current;
    if (cur === 'tracking') {
      setScreen('orders');
    } else if (cur === 'booking') {
      setScreen('home');
    } else if (['wallet', 'profile', 'help', 'faq', 'terms', 'privacy'].includes(cur)) {
      setScreen('settings');
    } else if (cur !== 'home') {
      setScreen('home');
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screenRef.current === 'home') return false;
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  // Swipe from left edge -> right to go back (like iOS / Android gesture back)
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return (
          screenRef.current !== 'home' &&
          evt.nativeEvent.pageX < 72 &&
          gestureState.dx > 20 &&
          Math.abs(gestureState.dy) < Math.max(50, Math.abs(gestureState.dx) * 0.6)
        );
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx > 70) {
          goBack();
        }
      }
    })
  ).current;

  useEffect(() => {
    if (!user || !user.uid || user.isDemo || user.accountDisabled) return;
    try {
      const q = query(
        collection(db, 'bookings'),
        where('userId', '==', user.uid),
        orderBy('createdAtServer', 'desc')
      );
      const unsub = onSnapshot(q, (snap) => {
        const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setOrders(Array.from(new Map(list.map(order => [order.id, order])).values()));
      }, error => {
        console.error('Failed to load bookings:', error);
        Alert.alert('Could not load bookings', error.message || 'Check your connection and Firestore rules, then try again.');
      });
      return () => unsub();
    } catch (error) {
      console.error('Failed to subscribe to bookings:', error);
      Alert.alert('Could not load bookings', error.message || 'Check your Firebase configuration and Firestore rules.');
    }
  }, [user?.uid, user?.isDemo, user?.accountDisabled]);

  useEffect(() => {
    if (!user?.uid || user.isDemo || user.accountDisabled) return undefined;
    return onSnapshot(collection(db, 'serviceAvailability'), snapshot => {
      setServiceAvailability(Object.fromEntries(snapshot.docs.map(item => [item.id, item.data()])));
    }, error => {
      console.error('Failed to load provider availability:', error);
      const message = error.code === 'permission-denied'
        ? tr(language, 'Publish firestore.rules to Firebase project chotpot-af0bd, then restart the app.')
        : error.message || tr(language, 'Check Firestore service availability rules and try again.');
      Alert.alert(tr(language, 'Could not load availability'), message);
    });
  }, [user?.uid, user?.isDemo, user?.accountDisabled]);

  useEffect(() => {
    if (!user?.uid || user.isDemo || user.accountDisabled) return undefined;
    return onSnapshot(collection(db, 'serviceCatalog'), snapshot => {
      setServiceCatalog(Object.fromEntries(snapshot.docs.map(item => [item.id, item.data()])));
    }, error => {
      console.error('Failed to load service catalog:', error);
      const message = error.code === 'permission-denied'
        ? tr(language, 'Publish firestore.rules to Firebase project chotpot-af0bd, then restart the app.')
        : error.message || tr(language, 'Check Firestore service catalog rules and try again.');
      Alert.alert(tr(language, 'Could not load service settings'), message);
    });
  }, [user?.uid, user?.isDemo, user?.accountDisabled]);

  useEffect(() => {
    if (!user?.uid || user.isDemo || user.accountDisabled) return undefined;
    return onSnapshot(doc(db, 'appSettings', 'expressCard'), snapshot => {
      setExpressCard(snapshot.exists() ? snapshot.data() : null);
    }, error => {
      console.error('Failed to load express card:', error);
      setSyncWarning(tr(language, 'Some live settings could not load.'));
    });
  }, [user?.uid, user?.isDemo, user?.accountDisabled]);

  useEffect(() => {
    if (!user?.uid || user.isDemo || user.accountDisabled) return undefined;
    return onSnapshot(doc(db, 'appSettings', 'pricing'), snapshot => {
      setPricingRules(snapshot.exists() ? snapshot.data() : null);
    }, error => {
      console.error('Failed to load pricing rules:', error);
      setSyncWarning(tr(language, 'Some live settings could not load.'));
    });
  }, [user?.uid, user?.isDemo, user?.accountDisabled]);

  const openBooking = (serviceObj) => {
    const serviceId = serviceObj.availabilityId || serviceObj.formId;
    const catalogEntry = serviceCatalog[serviceId];
    if (catalogEntry?.visible === false) {
      Alert.alert(tr(language, 'Service unavailable'), tr(language, 'This service is currently unavailable. Please choose another service or contact the Help Desk.'));
      return;
    }
    const availability = serviceAvailability[serviceId];
    setSelectedService({
      ...serviceObj,
      timeWindowLabel: catalogEntry?.timeLabel || serviceObj.timeWindowLabel,
      availability: catalogEntry?.startHour != null && catalogEntry?.endHour != null
        ? { startHour: catalogEntry.startHour, endHour: catalogEntry.endHour }
        : serviceObj.availability,
      serviceLocation,
      availableProviderCount: availability?.availableCount ?? null,
      totalProviderCount: availability?.totalCount ?? null
    });
    setScreen('booking');
  };

  const confirmDeleteOrder = order => {
    Alert.alert(
      tr(language, 'Hide this booking?'),
      tr(language, 'This removes the booking from your list only. ChotPot keeps the full record for support and admin history; your free-booking count will not change. Hiding an active booking does not cancel it.'),
      [
        { text: tr(language, 'Keep booking'), style: 'cancel' },
        {
          text: tr(language, 'Hide booking'),
          style: 'destructive',
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'bookings', order.id), {
                hiddenFromUser: true,
                hiddenAt: serverTimestamp()
              });
            } catch (error) {
              console.error('Failed to hide booking from customer list:', error);
              Alert.alert(tr(language, 'Could not hide booking'), error.message || tr(language, 'Check your connection and Firebase booking rules, then try again.'));
            }
          }
        }
      ]
    );
  };

  // Extra top clearance so status bar (clock, battery, SIM) never overlaps any button
  const topClearance = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 24) + 14;

  if (!authReady) {
    return (
      <View style={[styles.safe, styles.loading]}>
        <ActivityIndicator size="large" color="#059669" />
        <Text style={styles.loadingText}>Connecting to ChotPot…</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.safe, { paddingTop: topClearance }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" translucent={false} />
            <LoginScreen language={language} onLanguageChange={changeLanguage} onLogin={(u) => { setServiceLocation(null); setFreeQuota(getFreeBookingState(u).freeBookingsLeft); setUser(u); setScreen('home'); }} />
      </View>
    );
  }

  if (user.accountDisabled === true) {
    return (
      <View style={[styles.safe, styles.accountDisabledScreen, { paddingTop: topClearance }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" translucent={false} />
        <View style={styles.accountDisabledCard}>
          <Ionicons name="lock-closed" size={34} color="#be123c" />
          <Text style={styles.accountDisabledTitle}>Account temporarily disabled</Text>
          <Text style={styles.accountDisabledCopy}>
            ChotPot support has disabled this account. Contact the Help Desk for assistance. This screen will update automatically if your account is reactivated.
          </Text>
        </View>
      </View>
    );
  }

  const showBottomBar = ['home', 'orders', 'gallery', 'history', 'settings'].includes(screen);

  return (
    <View style={styles.safe} {...panResponder.panHandlers}>
      <StatusBar
        barStyle={screen === 'home' ? 'light-content' : 'dark-content'}
        backgroundColor={screen === 'home' ? '#059669' : '#ffffff'}
        translucent={false}
      />
      {!!syncWarning && (
        <View style={styles.syncBanner}>
          <Ionicons name="cloud-offline-outline" size={15} color="#92400e" />
          <Text style={styles.syncBannerText}>{syncWarning}</Text>
          <TouchableOpacity onPress={() => setSyncWarning('')} accessibilityRole="button" accessibilityLabel="Dismiss">
            <Ionicons name="close-circle-outline" size={17} color="#92400e" />
          </TouchableOpacity>
        </View>
      )}
      <View style={styles.container}>
        {screen === 'home' && (
          <HomeScreen
            topClearance={topClearance}
            freeQuota={freeQuota}
            user={user}
            language={language}
            serviceLocation={serviceLocation}
            serviceAvailability={serviceAvailability}
            serviceCatalog={serviceCatalog}
            expressCard={expressCard}
            onLocationRefreshed={setServiceLocation}
            onOpenBooking={openBooking}
            onNavigate={setScreen}
          />
        )}
        {screen === 'booking' && (
          <BookingScreen
            topClearance={topClearance}
            user={user}
            service={selectedService}
            serviceLocation={serviceLocation}
            language={language}
            pricingRules={pricingRules}
            onBack={() => setScreen('home')}
            onOrderCreated={(newOrder) => {
              setOrders(prev => [newOrder, ...prev.filter(order => order.id !== newOrder.id)]);
              if (Number.isInteger(newOrder.freeBookingsLeft)) setFreeQuota(newOrder.freeBookingsLeft);
              setScreen('orders');
            }}
          />
        )}
        {screen === 'orders' && (
          <OrdersScreen
            topClearance={topClearance}
            orders={orders.filter(order => order.hiddenFromUser !== true)}
            language={language}
            onOpenOrder={order => { setSelectedOrder(order); setScreen('tracking'); }}
            onDeleteOrder={confirmDeleteOrder}
            onGoHome={() => setScreen('home')}
          />
        )}
        {screen === 'tracking' && selectedOrder && (
          <TrackingScreen
            topClearance={topClearance}
            order={orders.find(item => item.id === selectedOrder.id) || selectedOrder}
            userId={user.uid}
            language={language}
            onBack={() => setScreen('orders')}
          />
        )}
        {screen === 'gallery' && <GalleryScreen topClearance={topClearance} user={user} language={language} />}
        {screen === 'history' && (
            <HistoryScreen topClearance={topClearance} orders={orders.filter(order => order.hiddenFromUser !== true)} language={language} onOpenOrder={order => { setSelectedOrder(order); setScreen('tracking'); }} onReorder={openBooking} onDeleteOrder={confirmDeleteOrder} onHelp={() => setScreen('help')} onGoHome={() => setScreen('home')} />
        )}
        {screen === 'settings' && (
          <SettingsScreen
            topClearance={topClearance}
            user={user}
            freeQuota={freeQuota}
            language={language}
            onLanguageChange={changeLanguage}
            onNavigate={setScreen}
            onLogout={async () => {
              try {
                try {
                  await removeBookingNotificationToken(user?.uid);
                } catch (error) {
                  console.error('Could not remove notification token before logout:', error);
                  Alert.alert(tr(language, 'Could not disable notifications'), error.message || tr(language, 'The account will still be signed out.'));
                }
                await signOut(auth);
                setServiceLocation(null);
                setOrders([]);
                setScreen('home');
              } catch (error) {
                Alert.alert('Could not log out', error.message || 'Please try again.');
              }
            }}
            onDeleteAccount={() => { setServiceLocation(null); setUser(null); setOrders([]); setScreen('home'); }}
          />
        )}
        {screen === 'wallet' && (
          <WalletScreen
            topClearance={topClearance}
            language={language}
            freeQuota={freeQuota}
            user={user}
            onBack={() => setScreen('settings')}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen topClearance={topClearance} user={user} language={language} onUpdateUser={setUser} onBack={() => setScreen('settings')} />
        )}
        {screen === 'help' && (
          <HelpScreen topClearance={topClearance} user={user} orders={orders} language={language} onBack={() => setScreen('settings')} />
        )}
        {screen === 'faq' && <FAQScreen topClearance={topClearance} language={language} onBack={() => setScreen('settings')} />}
        {(screen === 'terms' || screen === 'privacy') && (
          <LegalScreen
            topClearance={topClearance}
            documentType={screen}
            language={language}
            onBack={() => setScreen('settings')}
          />
        )}
      </View>

      {showBottomBar && (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {[
            { key: 'home', label: tr(language, 'Home'), icon: 'home' },
            { key: 'orders', label: tr(language, 'Orders'), icon: 'receipt' },
            { key: 'gallery', label: tr(language, 'Gallery'), icon: 'images' },
            { key: 'history', label: tr(language, 'History'), icon: 'time' },
            { key: 'settings', label: tr(language, 'Settings'), icon: 'settings' }
          ].map(tab => {
            const active = screen === tab.key;
            return (
              <TouchableOpacity key={tab.key} style={styles.tabBtn} onPress={() => setScreen(tab.key)}>
                <Ionicons name={active ? tab.icon : `${tab.icon}-outline`} size={22} color={active ? '#059669' : '#94a3b8'} />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#64748b', fontSize: 13, fontWeight: '600' },
  syncBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fffbeb', borderBottomWidth: 1, borderBottomColor: '#fde68a', paddingHorizontal: 14, paddingVertical: 8 },
  syncBannerText: { flex: 1, color: '#92400e', fontSize: 11, fontWeight: '700' },
  accountDisabledScreen: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  accountDisabledCard: { width: '100%', maxWidth: 420, alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#fecdd3', borderRadius: 20, padding: 24 },
  accountDisabledTitle: { color: '#881337', fontSize: 19, fontWeight: '900', textAlign: 'center', marginTop: 14 },
  accountDisabledCopy: { color: '#475569', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 9 },
  container: { flex: 1 },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 8,
    justifyContent: 'space-around'
  },
  tabBtn: { alignItems: 'center', width: 64 },
  tabLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
  tabLabelActive: { color: '#059669', fontWeight: '800' }
});
