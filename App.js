import React, { useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar, PanResponder, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { db } from './src/config/firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';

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
import { tr } from './src/config/localization';

function MainApp() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState('en');
  const [screen, setScreen] = useState('home');
  const [selectedService, setSelectedService] = useState({ name: 'Electrician', subtitle: 'From ₹149', mode: 'service' });
  const [serviceLocation, setServiceLocation] = useState(null);
  const [freeQuota, setFreeQuota] = useState(3);
  const [isVIP, setIsVIP] = useState(false);
  const [walletBal] = useState(0);
  const [orders, setOrders] = useState([
    {
      id: 'CP-8492',
      serviceName: 'Electrician (Just Visit)',
      type: 'service',
      workScope: 'Just Visit',
      status: 'On The Way',
      totalAmount: 149,
      platformFee: 0,
      createdAt: 'Today, 4:00 PM',
      partnerName: 'Raju Mondal'
    },
    {
      id: 'CP-8316',
      serviceName: 'Fresh Vegetables & Fruit',
      type: 'market',
      workScope: 'Runner checklist',
      marketItems: [{ name: 'Potato', quantity: '2 kg', checked: false }, { name: 'Tomato', quantity: '1 kg', checked: true }],
      status: 'Finding a nearby provider',
      totalAmount: null,
      createdAt: 'Today, 2:15 PM',
      partnerName: 'Nearby runner'
    },
    {
      id: 'CP-8097',
      serviceName: 'Emergency Chef (Today / Week)',
      type: 'service',
      workScope: 'Today',
      status: 'Completed',
      totalAmount: null,
      priceStatus: 'Quote pending',
      createdAt: 'Yesterday, 7:30 PM',
      partnerName: 'Local chef'
    }
  ]);

  const screenRef = useRef(screen);
  screenRef.current = screen;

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
    if (['wallet', 'profile', 'help', 'faq'].includes(cur)) {
      setScreen('settings');
    } else if (cur !== 'home') {
      setScreen('home');
    }
  };

  // Swipe from left edge -> right to go back (like iOS / Android gesture back)
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return (
          screenRef.current !== 'home' &&
          evt.nativeEvent.pageX < 45 &&
          gestureState.dx > 20 &&
          Math.abs(gestureState.dy) < 50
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
    if (!user || !user.uid || user.isDemo) return;
    try {
      const q = query(
        collection(db, 'bookings'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const unsub = onSnapshot(q, (snap) => {
        const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (list.length > 0) setOrders(list);
      });
      return () => unsub();
    } catch (e) {}
  }, [user]);

  const openBooking = (serviceObj) => {
    setSelectedService({ ...serviceObj, serviceLocation });
    setScreen('booking');
  };

  // Extra top clearance so status bar (clock, battery, SIM) never overlaps any button
  const topClearance = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 24) + 14;

  if (!user) {
    return (
      <View style={[styles.safe, { paddingTop: topClearance }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" translucent={false} />
            <LoginScreen language={language} onLanguageChange={changeLanguage} onLogin={(u) => { setServiceLocation(null); setUser(u); setScreen('home'); }} />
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
      <View style={styles.container}>
        {screen === 'home' && (
          <HomeScreen
            topClearance={topClearance}
            freeQuota={freeQuota}
            isVIP={isVIP}
            user={user}
            language={language}
            serviceLocation={serviceLocation}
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
            freeQuota={freeQuota}
            isVIP={isVIP}
            language={language}
            onBack={() => setScreen('home')}
            onOrderCreated={(newOrder) => {
              setOrders(prev => [newOrder, ...prev]);
              if (!isVIP && freeQuota > 0) setFreeQuota(q => q - 1);
              setScreen('orders');
            }}
          />
        )}
        {screen === 'orders' && <OrdersScreen topClearance={topClearance} orders={orders} language={language} />}
        {screen === 'gallery' && <GalleryScreen topClearance={topClearance} user={user} language={language} />}
        {screen === 'history' && (
            <HistoryScreen topClearance={topClearance} language={language} onReorder={openBooking} onHelp={() => setScreen('help')} />
        )}
        {screen === 'settings' && (
          <SettingsScreen
            topClearance={topClearance}
            user={user}
            freeQuota={freeQuota}
            language={language}
            onLanguageChange={changeLanguage}
            onNavigate={setScreen}
            onLogout={() => { setServiceLocation(null); setUser(null); setOrders([]); }}
            onDeleteAccount={() => { setServiceLocation(null); setUser(null); setOrders([]); setScreen('home'); }}
          />
        )}
        {screen === 'wallet' && (
          <WalletScreen
            topClearance={topClearance}
            language={language}
            walletBal={walletBal}
            freeQuota={freeQuota}
            isVIP={isVIP}
            onAddMoney={() => Alert.alert(language === 'bn' ? 'পেমেন্ট পরিষেবা প্রস্তুত হচ্ছে' : 'Payment service in progress', language === 'bn' ? 'আমরা নিরাপদ পেমেন্ট পরিষেবার সঙ্গে কাজ করছি। পেমেন্ট চালু হলে আপনি টাকা যোগ করতে পারবেন।' : 'We are working on the payment service portal. You will be able to add money when payments are ready.')}
            onToggleVIP={() => setIsVIP(v => !v)}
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
