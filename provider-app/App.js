import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/config/firebase';
import { registerProviderNotifications, removeProviderNotificationToken } from './src/notifications';
import { tr } from './src/config/localization';
import KeyboardSafeScrollView from './src/components/KeyboardSafeScrollView';
import { restoreProviderSession, signInWithPhone, signOutProvider } from './src/services/authService';
import {
  acceptTask, cancelTask, completeTask, computeTaskStats, getTaskEarnings, markArrived, markDelayed, markEnRoute, markUnreachable, recordTaskStage, rejectTask, startTask, subscribeProviderPayouts, subscribeProviderTasks
} from './src/services/taskService';
import { startLocationSharing, stopLocationSharing } from './src/services/locationService';
import { endShift, startShift, subscribeActiveShift, subscribeShiftHistory } from './src/services/shiftService';
import TasksScreen from './src/screens/TasksScreen';
import TaskDetailsScreen from './src/screens/TaskDetailsScreen';
import ShiftScreen from './src/screens/ShiftScreen';
import EarningsScreen from './src/screens/EarningsScreen';

const TABS = [
  { key: 'tasks', label: 'Tasks', icon: 'list-outline' },
  { key: 'shift', label: 'Shift', icon: 'time-outline' },
  { key: 'earnings', label: 'Earnings', icon: 'wallet-outline' }
];

const STATUS_COLORS = {
  'Pending admin confirmation': { color: '#1d4ed8', backgroundColor: '#dbeafe' },
  'Confirmed': { color: '#6d28d9', backgroundColor: '#ede9fe' },
  'Assigned': { color: '#0e7490', backgroundColor: '#cffafe' },
  'Provider on the way': { color: '#4338ca', backgroundColor: '#e0e7ff' },
  'Arrived': { color: '#c2410c', backgroundColor: '#ffedd5' },
  'In progress': { color: '#0369a1', backgroundColor: '#e0f2fe' },
  'Completed': { color: '#047857', backgroundColor: '#d1fae5' },
  'Cancelled': { color: '#be123c', backgroundColor: '#ffe4e6' },
  'Rejected': { color: '#be123c', backgroundColor: '#ffe4e6' },
  'Delivered': { color: '#047857', backgroundColor: '#d1fae5' }
};

function getDate(value) {
  if (value?.toDate) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function formatTime(value) {
  const date = getDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('en');
  const [tab, setTab] = useState('tasks');
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [activeShift, setActiveShift] = useState(null);
  const [shiftHistory, setShiftHistory] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [locationSharing, setLocationSharing] = useState(false);
  const [earnings, setEarnings] = useState({ today: { count: 0, totalEarned: 0 }, week: { count: 0, totalEarned: 0 }, month: { count: 0, totalEarned: 0 } });

  const t = useCallback(value => tr(language, value), [language]);
  const locationSubRef = useRef(null);
  const loggingInRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem('chotpot-provider-language').then(value => {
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
      const session = await restoreProviderSession();
      setUser(session);
    } catch (sessionError) {
      console.error('Could not restore provider session:', sessionError);
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }), []);

  const providerId = user?.providerId || '';

  useEffect(() => {
    if (!providerId) return undefined;
    registerProviderNotifications(providerId).catch(err => {
      console.error('Could not register provider notifications:', err);
    });
    const handleResponse = response => {
      const taskId = response?.notification.request.content.data?.taskId;
      if (typeof taskId === 'string') {
        setSelectedTaskId(taskId);
        setTab('tasks');
      }
    };
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    Notifications.getLastNotificationResponseAsync().then(handleResponse).catch(() => {});
    return () => sub.remove();
  }, [providerId]);

  useEffect(() => {
    if (!providerId) return undefined;
    const unsubTasks = subscribeProviderTasks(providerId, setTasks, err => {
      console.error('Could not load tasks:', err);
    });
    const unsubShift = subscribeActiveShift(providerId, setActiveShift, err => {
      console.error('Could not load active shift:', err);
    });
    const unsubHistory = subscribeShiftHistory(providerId, setShiftHistory, err => {
      console.error('Could not load shift history:', err);
    });
    const unsubPayouts = subscribeProviderPayouts(providerId, setPayouts, err => {
      console.error('Could not load payouts:', err);
    });
    return () => { unsubTasks(); unsubShift(); unsubHistory(); unsubPayouts(); };
  }, [providerId]);

  useEffect(() => {
    if (!providerId) return;
    const updateEarnings = async () => {
      try {
        const [today, week, month] = await Promise.all([
          getTaskEarnings(providerId, 'today'),
          getTaskEarnings(providerId, 'week'),
          getTaskEarnings(providerId, 'month')
        ]);
        setEarnings({ today, week, month });
      } catch (err) {
        console.error('Could not load earnings:', err);
      }
    };
    updateEarnings();
    const interval = setInterval(updateEarnings, 60000);
    return () => clearInterval(interval);
  }, [providerId, tasks]);

  const handleStartLocation = async () => {
    if (!providerId) return;
    if (!activeShift) {
      return Alert.alert(t('Start a shift first'), t('Location sharing is available only while you are on an active shift.'));
    }
    try {
      const sub = await startLocationSharing(providerId);
      locationSubRef.current = sub;
      setLocationSharing(true);
    } catch (err) {
      console.error('Could not start location sharing:', err);
      setLocationSharing(false);
      Alert.alert(t('Could not start location'), err.message || t('Allow location access to share your location with admin.'));
    }
  };

  const handleStopLocation = async () => {
    try {
      locationSubRef.current?.remove?.();
      locationSubRef.current = null;
      await stopLocationSharing(providerId);
      setLocationSharing(false);
      Alert.alert(t('Location stopped'), t('Your live location is no longer shared with admin.'));
    } catch (err) {
      Alert.alert(t('Could not stop location'), err.message || 'Try again.');
    }
  };

  useEffect(() => {
    if (!activeShift && locationSharing) {
      locationSubRef.current?.remove?.();
      locationSubRef.current = null;
      stopLocationSharing(providerId).catch(() => {});
      setLocationSharing(false);
    }
  }, [activeShift?.id, locationSharing, providerId]);

  const handleLogin = async () => {
    if (!phone.trim()) {
      setError(t('Enter your phone number.'));
      return;
    }
    setWorking(true);
    setError('');
    loggingInRef.current = true;
    try {
      const session = await signInWithPhone(phone, pin);
      setUser(session);
      setPin('');
    } catch (loginError) {
      console.error('Provider sign-in failed:', loginError);
      setError(loginError.message || 'Sign-in failed.');
    } finally {
      loggingInRef.current = false;
      setWorking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutProvider();
    } catch (err) {
      Alert.alert('Could not sign out', err.message || 'Try again.');
    }
    setUser(null);
  };

  const handleStartShift = async () => {
    setWorking(true);
    try {
      await startShift(providerId);
    } catch (err) {
      Alert.alert('Could not start shift', err.message || 'Try again.');
    } finally {
      setWorking(false);
    }
  };

  const handleEndShift = async () => {
    if (!activeShift) return;
    Alert.alert(t('End shift'), t('Are you sure you want to end your current shift?'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Confirm'),
        style: 'destructive',
        onPress: async () => {
          setWorking(true);
          try {
            await endShift(activeShift.id, providerId);
            locationSubRef.current?.remove?.();
            locationSubRef.current = null;
            setLocationSharing(false);
          } catch (err) {
            Alert.alert('Could not end shift', err.message || 'Try again.');
          } finally {
            setWorking(false);
          }
        }
      }
    ]);
  };

  const handleTaskAction = async (action, taskId, extra = {}) => {
    setWorking(true);
    try {
      if (action === 'accept') await acceptTask(taskId, providerId);
      else if (action === 'reject') await rejectTask(taskId, providerId, extra.reason);
      else if (action === 'enroute') await markEnRoute(taskId, providerId, extra.eta);
      else if (action === 'arrived') await markArrived(taskId, providerId);
      else if (action === 'start') await startTask(taskId, providerId);
      else if (action === 'complete') await completeTask(taskId, providerId, extra.amount, extra.txId);
      else if (action === 'delayed') await markDelayed(taskId, providerId, extra.reason);
      else if (action === 'unreachable') await markUnreachable(taskId, providerId, extra.reason);
      else if (action === 'stage') await recordTaskStage(taskId, providerId, extra.stage, extra.label, extra.note);
      else if (action === 'cancel') await cancelTask(taskId, providerId, extra.reason);
      setSelectedTaskId('');
    } catch (err) {
      Alert.alert(t('Could not update task'), err.message || 'Try again.');
    } finally {
      setWorking(false);
    }
  };

  const callPhone = async phone => {
    const clean = String(phone || '').trim();
    if (!clean) return Alert.alert(t('No phone'), t('No phone number available.'));
    try {
      await Linking.openURL(`tel:${clean.replace(/[^\d+]/g, '')}`);
    } catch (err) {
      Alert.alert('Could not open call', err.message || 'Try again.');
    }
  };

  const openMap = async location => {
    if (!location?.latitude || !location?.longitude) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
    try {
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert('Could not open map', err.message || 'Try again.');
    }
  };

  if (checkingAuth) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#059669" />
        <Text style={styles.loadingText}>{t('Connecting')}</Text>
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
              <Ionicons name="briefcase-outline" size={28} color="#059669" />
            </View>
            <Text style={styles.loginTitle}>{t('ChotPot Provider')}</Text>
            <Text style={styles.loginSub}>{t('Sign in with your registered provider phone number')}</Text>
            {!!error && <Text style={styles.errorText}>{error}</Text>}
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
              <Text style={styles.primaryButtonText}>{working ? t('Signing in') + '…' : t('Sign in')}</Text>
            </TouchableOpacity>
            <Text style={styles.loginHint}>
              {t('Only numbers added in the admin panel can sign in. Contact the administrator to be added.')}
            </Text>
          </View>
        </KeyboardSafeScrollView>
      </View>
    );
  }

  const selectedTask = tasks.find(task => task.id === selectedTaskId);
  const stats = computeTaskStats(tasks);
  const pendingCount = stats.pending;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t('ChotPot Provider')}</Text>
          <Text style={styles.headerSub}>{user.name || user.phone}</Text>
        </View>
        {!!activeShift && locationSharing && (
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>{t('Live')}</Text>
          </View>
        )}
        <TouchableOpacity
          onPress={() => {
            const next = language === 'bn' ? 'en' : 'bn';
            setLanguage(next);
            AsyncStorage.setItem('chotpot-provider-language', next).catch(() => {});
          }}
          style={styles.langToggle}
        >
          <Ionicons name="language-outline" size={17} color="#047857" />
          <Text style={styles.langToggleText}>{language === 'bn' ? 'বাং' : 'EN'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#475569" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {TABS.map(item => {
          const active = tab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => { setTab(item.key); setSelectedTaskId(''); }}
              style={[styles.tab, active && styles.tabActive]}
            >
              <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                <Ionicons name={active ? item.icon.replace('-outline', '') : item.icon} size={18} color={active ? '#047857' : '#64748b'} />
                {item.key === 'tasks' && pendingCount > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{pendingCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t(item.label)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {!!error && <Text style={styles.errorBanner}>{error}</Text>}
      {working && <ActivityIndicator style={styles.busy} color="#059669" />}

      {selectedTask ? (
        <TaskDetailsScreen
          task={selectedTask}
          language={language}
          onBack={() => setSelectedTaskId('')}
          onAction={handleTaskAction}
          onCall={callPhone}
          onMap={openMap}
          busy={working}
          statusColors={STATUS_COLORS}
        />
      ) : (
        <KeyboardSafeScrollView contentContainerStyle={styles.content}>
          {tab === 'tasks' && (
            <TasksScreen
              tasks={tasks}
              language={language}
              onSelect={setSelectedTaskId}
              stats={stats}
              statusColors={STATUS_COLORS}
              formatTime={formatTime}
            />
          )}
          {tab === 'shift' && (
            <ShiftScreen
              activeShift={activeShift}
              shiftHistory={shiftHistory}
              locationSharing={locationSharing}
              language={language}
              onStart={handleStartShift}
              onEnd={handleEndShift}
              onStartLocation={handleStartLocation}
              onStopLocation={handleStopLocation}
              busy={working}
              formatTime={formatTime}
            />
          )}
          {tab === 'earnings' && (
            <EarningsScreen
              earnings={earnings}
              language={language}
              tasks={tasks}
              payouts={payouts}
              statusColors={STATUS_COLORS}
              formatTime={formatTime}
              onSelectTask={setSelectedTaskId}
            />
          )}
        </KeyboardSafeScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: '#64748b', fontSize: 13, fontWeight: '600' },
  loginScreen: { flex: 1, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', padding: 22 },
  loginCard: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 22, padding: 22, shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  loginIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  loginTitle: { color: '#0f172a', fontSize: 20, fontWeight: '900', marginBottom: 4 },
  loginSub: { color: '#64748b', fontSize: 12, marginBottom: 16, lineHeight: 18 },
  loginHint: { color: '#94a3b8', fontSize: 10, marginTop: 12, lineHeight: 15, textAlign: 'center' },
  errorText: { color: '#be123c', fontSize: 12, fontWeight: '700', marginBottom: 12, lineHeight: 18 },
  input: { width: '100%', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, color: '#0f172a', marginBottom: 10 },
  primaryButton: { width: '100%', backgroundColor: '#059669', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  primaryButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ecfdf5', paddingHorizontal: 16, paddingTop: 30, paddingBottom: 12 },
  headerTitle: { color: '#0f172a', fontSize: 17, fontWeight: '900' },
  headerSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  langToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  langToggleText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  logoutBtn: { padding: 6 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#059669' },
  liveText: { color: '#047857', fontSize: 10, fontWeight: '800' },
  tabs: { flexGrow: 0, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#d1fae5' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 8, backgroundColor: '#fff' },
  tabActive: { backgroundColor: '#ecfdf5', borderBottomWidth: 2, borderBottomColor: '#059669' },
  tabIconWrap: { position: 'relative' },
  tabIconWrapActive: {},
  tabText: { color: '#64748b', fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: '#047857', fontWeight: '900' },
  tabBadge: { position: 'absolute', top: -5, right: -8, backgroundColor: '#ef4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  errorBanner: { color: '#be123c', fontSize: 11, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 6, backgroundColor: '#fff1f2' },
  busy: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  content: { padding: 14, paddingBottom: 30 }
});