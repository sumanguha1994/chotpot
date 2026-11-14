import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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

export default function App() {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState('home');
  const [selectedService, setSelectedService] = useState({ name: 'Electrician', subtitle: 'From ₹199', mode: 'service' });
  const [freeQuota, setFreeQuota] = useState(3);
  const [isVIP, setIsVIP] = useState(false);
  const [walletBal, setWalletBal] = useState(250);
  const [orders, setOrders] = useState([
    {
      id: 'CP-8492',
      serviceName: 'Electrician (Just Visit)',
      type: 'service',
      workScope: 'Just Visit',
      status: 'On The Way',
      totalAmount: 199,
      platformFee: 0,
      createdAt: 'Today, 4:00 PM',
      partnerName: 'Raju Mondal'
    }
  ]);

  // Real-time Firestore listener (works automatically once Firebase config is added)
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
    } catch (e) {
      console.log('Running in local/demo fallback mode');
    }
  }, [user]);

  const openBooking = (serviceObj) => {
    setSelectedService(serviceObj);
    setScreen('booking');
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <LoginScreen onLogin={(u) => { setUser(u); setScreen('home'); }} />
      </SafeAreaView>
    );
  }

  const showBottomBar = ['home', 'orders', 'gallery', 'history', 'settings'].includes(screen);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#059669" />
      <View style={styles.container}>
        {screen === 'home' && (
          <HomeScreen
            freeQuota={freeQuota}
            isVIP={isVIP}
            onOpenBooking={openBooking}
            onNavigate={setScreen}
          />
        )}
        {screen === 'booking' && (
          <BookingScreen
            user={user}
            service={selectedService}
            freeQuota={freeQuota}
            isVIP={isVIP}
            onBack={() => setScreen('home')}
            onOrderCreated={(newOrder) => {
              setOrders(prev => [newOrder, ...prev]);
              if (!isVIP && freeQuota > 0) setFreeQuota(q => q - 1);
              setScreen('orders');
            }}
          />
        )}
        {screen === 'orders' && <OrdersScreen orders={orders} />}
        {screen === 'gallery' && <GalleryScreen />}
        {screen === 'history' && (
          <HistoryScreen onReorder={openBooking} onHelp={() => setScreen('help')} />
        )}
        {screen === 'settings' && (
          <SettingsScreen
            user={user}
            freeQuota={freeQuota}
            onNavigate={setScreen}
            onLogout={() => setUser(null)}
          />
        )}
        {screen === 'wallet' && (
          <WalletScreen
            walletBal={walletBal}
            freeQuota={freeQuota}
            isVIP={isVIP}
            onAddMoney={() => setWalletBal(b => b + 200)}
            onToggleVIP={() => setIsVIP(v => !v)}
            onBack={() => setScreen('settings')}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen user={user} onUpdateUser={setUser} onBack={() => setScreen('settings')} />
        )}
        {screen === 'help' && (
          <HelpScreen user={user} orders={orders} onBack={() => setScreen('settings')} />
        )}
      </View>

      {showBottomBar && (
        <View style={styles.bottomBar}>
          {[
            { key: 'home', label: 'Home', icon: 'home' },
            { key: 'orders', label: 'Orders', icon: 'receipt' },
            { key: 'gallery', label: 'Gallery', icon: 'images' },
            { key: 'history', label: 'History', icon: 'time' },
            { key: 'settings', label: 'Settings', icon: 'settings' }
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
    </SafeAreaView>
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
    paddingVertical: 8,
    justifyContent: 'space-around'
  },
  tabBtn: { alignItems: 'center', width: 64 },
  tabLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
  tabLabelActive: { color: '#059669', fontWeight: '800' }
});
