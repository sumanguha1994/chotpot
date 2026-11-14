import React, { useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert,
  RefreshControl, Modal, Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentServiceLocation, saveUserLocation } from '../services/locationService';
import { SERVICE_AREA } from '../config/serviceArea';
import { tr } from '../config/localization';

const HOME_SERVICES = [
  { name: 'Electrician', sub: 'Book a home visit', icon: 'flash', bg: '#fef3c7', color: '#d97706', mode: 'service', formId: 'electrician' },
  { name: 'Plumber', sub: 'Pipe and tank work', icon: 'water', bg: '#e0f2fe', color: '#0284c7', mode: 'service', formId: 'plumber' },
  { name: 'Bath Cleaner', sub: 'Home cleaning', icon: 'sparkles', bg: '#ccfbf1', color: '#0d9488', mode: 'service', formId: 'bathCleaner' },
  { name: 'Masseur', sub: 'Home spa booking', icon: 'body', bg: '#f3e8ff', color: '#9333ea', mode: 'service', formId: 'masseur' }
];

const EMERGENCY_PARTY_SERVICES = [
  { name: 'Emergency Chef (Today / Week)', sub: 'Urgent household cook', icon: 'restaurant', bg: '#ffe4e6', color: '#e11d48', mode: 'service', formId: 'emergencyChef' },
  { name: 'Party Chef', sub: 'Chef for your party', icon: 'fast-food', bg: '#fff1f2', color: '#be123c', mode: 'service', formId: 'partyChef' },
  { name: 'Event Support Only', sub: 'Helpers and serving staff', icon: 'wine', bg: '#e0e7ff', color: '#4f46e5', mode: 'service', formId: 'eventOnly' }
];

const DRIVER_SERVICES = [
  { name: 'Driver Only', sub: 'Hourly to monthly plans', icon: 'person-circle', bg: '#dbeafe', color: '#1d4ed8', mode: 'driver', formId: 'driverOnly' },
  { name: 'Car + Driver Rental', sub: 'Choose a rental plan', icon: 'car-sport', bg: '#dcfce7', color: '#15803d', mode: 'driver', formId: 'carDriver' }
];

const MARKET_SERVICES = [
  { name: 'Fresh Vegetables & Fruit', emoji: '🥬', sub: 'Make a shopping checklist', formId: 'freshMarket' },
  { name: 'Chicken, Fish & Meat', emoji: '🍗', sub: 'Make a shopping checklist', formId: 'meatMarket' },
  { name: 'Medicine & Pharmacy', emoji: '💊', sub: 'Add a prescription photo', formId: 'medicineMarket' },
  { name: 'Puja Samagri', emoji: '🪔', sub: 'Flowers and essentials', formId: 'pujaMarket' },
  { name: 'Nearby Restaurant', emoji: '🍕', sub: 'Order from a nearby restaurant', formId: 'restaurantOrder' },
  { name: 'Custom Market List', emoji: '🛍️', sub: 'List items for your runner', formId: 'customMarket' }
];

const INFO_SLIDES = [
  {
    badge: '⚡ 30–60 MIN EXPRESS SERVICE',
    title: 'Apnar immediate kichu dorkar?',
    desc: 'Service book korun — 30 to 60 minute-er modhye trusted pro apnar kache available hobe!',
    cta: 'Call Help Desk',
    action: 'call',
    backgroundColor: '#0f172a',
    icon: 'flash'
  },
  {
    badge: '🎁 ZERO PLATFORM FEE',
    title: 'First 3 Bookings Free Every Month!',
    desc: 'Electrician, Plumber, Chef ba Driver booking-e prothom 5-bar kono platform charge lagbe na.',
    cta: 'Explore Services',
    action: 'explore',
    backgroundColor: '#f59e0b',
    icon: 'gift'
  },
  {
    badge: '🚗 DRIVER & CAR RENTAL',
    title: 'Driver With or Without Car!',
    desc: 'Single trip, Daily, ba Monthly basis-e experienced driver othoba gari shoho rent korun.',
    cta: 'Book Driver / Car',
    action: 'driver',
    backgroundColor: '#0284c7',
    icon: 'car-sport'
  },
  {
    badge: '🍳 EMERGENCY CHEF & COOK',
    title: 'Need a cook for Today or 1 Week?',
    desc: 'Book urgent chefs for single-day parties or weekly household cooking instantly.',
    cta: 'Book Chef',
    action: 'explore',
    backgroundColor: '#e11d48',
    icon: 'restaurant'
  },
  {
    badge: '🍕 MEDICINE, PUJA & RESTAURANT',
    title: 'Beyond Groceries & Vegetables!',
    desc: 'Order medicines, puja samogri, or food packages from any nearby XYZ restaurant easily.',
    cta: 'Explore Market',
    action: 'explore',
    backgroundColor: '#7c3aed',
    icon: 'storefront'
  }
];

export default function HomeScreen({ topClearance, freeQuota, isVIP, user, language = 'en', serviceLocation, onLocationRefreshed, onOpenBooking, onNavigate }) {
  const t = value => tr(language, value);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [infoIndex, setInfoIndex] = useState(0);

  const match = (txt) => [txt, t(txt)].some(value => value.toLowerCase().includes(search.toLowerCase()));

  const openServiceBooking = (service) => {
    if (!serviceLocation) {
      Alert.alert('Find your location first', 'Pull down or tap the location at the top to check that you are within 20 km of Jhargram.');
      return;
    }
    if (!serviceLocation.withinServiceArea) {
      Alert.alert('Outside service area', `ChotPot currently serves locations within ${SERVICE_AREA.radiusKm} km of ${SERVICE_AREA.name}.`);
      return;
    }
    onOpenBooking(service);
  };

  const onRefresh = async () => {
    if (refreshing || savingLocation) return;
    setRefreshing(true);
    setLocationStatus('Finding your location…');
    onLocationRefreshed(null);
    try {
      const freshLocation = await getCurrentServiceLocation();
      setRefreshing(false);
      setSavingLocation(true);
      setLocationStatus('Location found - syncing to Firebase...');
      onLocationRefreshed(freshLocation);
      let savedToFirebase = false;
      let firebaseSaveFailed = false;
      try {
        await saveUserLocation(user?.uid, freshLocation);
        setLocationStatus('Saved to Firebase');
        savedToFirebase = true;
      } catch (saveError) {
        firebaseSaveFailed = true;
        setLocationStatus('Firebase sync not confirmed');
      }
      onLocationRefreshed({ ...freshLocation, savedToFirebase });

      if (!freshLocation.withinServiceArea) {
        Alert.alert('Outside service area', `Your location is ${freshLocation.distanceFromJhargramKm} km from Jhargram. Service is available within ${SERVICE_AREA.radiusKm} km.${firebaseSaveFailed ? ' Firebase did not confirm the sync; check your connection and Firestore rules.' : ' Your location was saved to Firebase.'}`);
      } else if (firebaseSaveFailed) {
        Alert.alert('Firebase sync not confirmed', 'Your GPS fix was found, but Firebase has not confirmed the save. Check your connection, Firebase configuration, and Firestore rules.');
      } else if (savedToFirebase) {
        Alert.alert('Location updated', `You are within the Jhargram service area (${freshLocation.distanceFromJhargramKm} km from the center).`);
      }
    } catch (error) {
      setLocationStatus('Location unavailable');
      Alert.alert('Could not get location', error.message || 'Check that location services are enabled and try again.');
    } finally {
      setSavingLocation(false);
      setRefreshing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Modal visible={showWelcomeModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.stepPill}>{language === 'bn' ? `তথ্য ${infoIndex + 1} / ${INFO_SLIDES.length}` : `Info ${infoIndex + 1} of ${INFO_SLIDES.length}`}</Text>
              <TouchableOpacity onPress={() => setShowWelcomeModal(false)}>
                <Ionicons name="close-circle" size={26} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalIconCircle}>
              <Ionicons
                name={INFO_SLIDES[infoIndex].icon || 'information-circle'}
                size={30}
                color="#059669"
              />
            </View>

            <Text style={styles.modalBadge}>{t(INFO_SLIDES[infoIndex].badge)}</Text>
            <Text style={styles.modalTitle}>{t(INFO_SLIDES[infoIndex].title)}</Text>
            <Text style={styles.modalDesc}>{t(INFO_SLIDES[infoIndex].desc)}</Text>

            <View style={styles.dotsRow}>
              {INFO_SLIDES.map((_, i) => (
                <View key={i} style={[styles.dot, infoIndex === i && styles.dotActive]} />
              ))}
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.callHelpBtn}
                onPress={() => Linking.openURL('tel:+919876543210')}
              >
                <Ionicons name="call" size={15} color="#059669" />
                <Text style={styles.callHelpText}>{t('Help Desk')}</Text>
              </TouchableOpacity>

              {infoIndex < INFO_SLIDES.length - 1 ? (
                <TouchableOpacity style={styles.nextBtn} onPress={() => setInfoIndex(infoIndex + 1)}>
                  <Text style={styles.nextBtnText}>{t('Next Info →')}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.nextBtn} onPress={() => setShowWelcomeModal(false)}>
                  <Text style={styles.nextBtnText}>{t('Get Started ✓')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#059669']} tintColor="#059669" />
        }
      >
        <View style={[styles.header, { paddingTop: topClearance + 8 }]}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.locRow} onPress={onRefresh} disabled={refreshing || savingLocation}>
              <View style={styles.locIcon}>
                <Ionicons name="location" size={16} color="#fcd34d" />
              </View>
              <View style={{ flex: 1, maxWidth: 210 }}>
                <Text style={styles.locLabel}>{t('Current location - Jhargram within 20 km')}</Text>
                <Text numberOfLines={1} style={styles.locValue}>
                  {refreshing ? t('Finding location...') : (serviceLocation?.address || (language === 'bn' ? 'অবস্থান খুঁজতে চাপ দিন বা নিচে টানুন' : 'Tap or pull down to find location'))}
                </Text>
                {!!serviceLocation && !refreshing && (
                  <Text numberOfLines={1} style={styles.locLabel}>
                    {serviceLocation.withinServiceArea ? serviceLocation.distanceFromJhargramKm + (language === 'bn' ? ' কিমি কেন্দ্র থেকে' : ' km from center') : t('Outside service area')}
                    {locationStatus ? ' - ' + locationStatus : ' - ' + Math.round(serviceLocation.accuracyMeters || 0) + ' m GPS accuracy'}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quotaPill} onPress={() => onNavigate('wallet')}>
              <Ionicons name="gift" size={14} color="#fcd34d" />
              <Text style={styles.quotaText}>{isVIP ? t('VIP Unlimited') : (language === 'bn' ? `${freeQuota}/৩ বিনামূল্যে` : `${freeQuota}/3 Free`)}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color="#94a3b8" />
            <TextInput
              style={styles.searchInput}
              placeholder={t('Search Chef, Medicine, Puja, Restaurant, Driver...')}
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <View style={styles.body}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" style={{ marginBottom: 16, backgroundColor: 'transparent' }}>
            {INFO_SLIDES.map((slide, idx) => (
              <View key={`${slide.title}-${idx}`} style={[styles.infoBanner, { backgroundColor: slide.backgroundColor || '#334155' }]}>
                <Text style={styles.bannerBadge}>{t(slide.badge)}</Text>
                <Text style={styles.bannerTitle}>{t(slide.title)}</Text>
                <Text style={styles.bannerSub}>{t(slide.desc)}</Text>
                <TouchableOpacity
                  style={styles.bannerCtaBtn}
                  onPress={() => {
                    if (slide.action === 'call') Linking.openURL('tel:+919876543210');
                    else if (slide.action === 'driver') openServiceBooking({ name: 'Car + Driver Rental', subtitle: 'Choose a rental plan', mode: 'driver', formId: 'carDriver' });
                    else onNavigate('help');
                  }}
                >
                  <Text style={styles.bannerCtaText}>{t(slide.cta)} →</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Home & Personal Services')}</Text>
            <Text style={styles.secMeta}>{t('Visit / Long Work')}</Text>
          </View>
          <View style={styles.grid2}>
            {HOME_SERVICES.filter(s => match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Party & Emergency Chef / Help')}</Text>
            <Text style={[styles.secMeta, { color: '#be123c' }]}>{t('Today / 1 Week / Party')}</Text>
          </View>
          <View style={styles.grid2}>
            {EMERGENCY_PARTY_SERVICES.filter(s => match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Driver & Car Rental')}</Text>
            <Text style={[styles.secMeta, { color: '#1d4ed8' }]}>{t('Single / Daily / Monthly')}</Text>
          </View>
          <View style={styles.grid2}>
            {DRIVER_SERVICES.filter(s => match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Go To Market, Pharmacy & Restaurant')}</Text>
            <View style={styles.minBadge}>
              <Text style={styles.minBadgeText}>{t('Runner Delivery')}</Text>
            </View>
          </View>
          <View style={styles.grid3}>
            {MARKET_SERVICES.filter(s => match(s.name)).map((m) => (
              <TouchableOpacity
                key={m.name}
                style={styles.marketCard}
                onPress={() => openServiceBooking({ name: m.name, subtitle: m.sub, mode: 'market', formId: m.formId })}
              >
                <Text style={{ fontSize: 26, marginBottom: 4 }}>{m.emoji}</Text>
                <Text style={styles.marketTitle}>{t(m.name)}</Text>
                <Text style={styles.marketSub}>{t(m.sub)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    backgroundColor: '#059669', paddingHorizontal: 20, paddingBottom: 20,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  locIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  locLabel: { fontSize: 10, color: '#d1fae5' },
  locValue: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
  quotaPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)'
  },
  quotaText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 14
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13, color: '#0f172a' },
  body: { padding: 16, paddingBottom: 32 },
  infoBanner: {
    width: 285, borderRadius: 18, padding: 15, marginRight: 12, justifyContent: 'space-between'
  },
  bannerBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)', alignSelf: 'flex-start', color: '#ffffff',
    fontSize: 9, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 6
  },
  bannerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  bannerSub: { color: 'rgba(255,255,255,0.9)', fontSize: 11, marginTop: 4, lineHeight: 15 },
  bannerCtaBtn: {
    backgroundColor: '#ffffff', alignSelf: 'flex-start', paddingHorizontal: 12,
    paddingVertical: 6, borderRadius: 10, marginTop: 10
  },
  bannerCtaText: { color: '#0f172a', fontSize: 11, fontWeight: '800' },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 6 },
  secTitle: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  secMeta: { fontSize: 11, fontWeight: '700', color: '#059669' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  card: {
    width: '48.5%', backgroundColor: '#ffffff', borderRadius: 16, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10,
    borderWidth: 1, borderColor: '#f1f5f9'
  },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  cardSub: { fontSize: 10, color: '#64748b', marginTop: 2 },
  minBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  minBadgeText: { color: '#065f46', fontSize: 10, fontWeight: '800' },
  grid3: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  marketCard: {
    width: '31.5%', backgroundColor: '#ffffff', borderRadius: 14, padding: 10,
    alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9', marginBottom: 10
  },
  marketTitle: { fontSize: 11, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  marketSub: { fontSize: 9, color: '#059669', fontWeight: '700', marginTop: 3, textAlign: 'center' },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'center', alignItems: 'center', padding: 22
  },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 22, width: '100%', alignItems: 'center' },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  stepPill: { backgroundColor: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  modalIconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  modalBadge: { fontSize: 10, fontWeight: '800', color: '#059669', letterSpacing: 0.5 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', textAlign: 'center', marginTop: 4 },
  modalDesc: { fontSize: 13, color: '#475569', textAlign: 'center', marginTop: 8, lineHeight: 19 },
  dotsRow: { flexDirection: 'row', gap: 6, marginVertical: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#cbd5e1' },
  dotActive: { width: 22, backgroundColor: '#059669' },
  modalBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  callHelpBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#ecfdf5', paddingVertical: 13, borderRadius: 14
  },
  callHelpText: { color: '#059669', fontWeight: '800', fontSize: 13 },
  nextBtn: { flex: 1.3, backgroundColor: '#059669', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  nextBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 13 }
});
