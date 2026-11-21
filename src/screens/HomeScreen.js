import React, { useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert,
  RefreshControl, Linking
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getCurrentServiceLocation, saveUserLocation } from '../services/locationService';
import { SERVICE_AREA } from '../config/serviceArea';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';

const HOME_SERVICES = [
  { name: 'Electrician', sub: 'Book a home visit', time: '8:00 AM – 8:00 PM', availability: { startHour: 8, endHour: 20 }, icon: 'flash', bg: '#fef3c7', color: '#d97706', mode: 'service', formId: 'electrician' },
  { name: 'Plumber', sub: 'Pipe and tank work', time: '8:00 AM – 8:00 PM', availability: { startHour: 8, endHour: 20 }, icon: 'water', bg: '#e0f2fe', color: '#0284c7', mode: 'service', formId: 'plumber' },
  { name: 'Septic Tank Cleaner', sub: 'Septic tank cleaning', time: '8:00 AM – 3:00 PM', availability: { startHour: 8, endHour: 15 }, icon: 'sparkles', bg: '#ccfbf1', color: '#0d9488', mode: 'service', formId: 'bathCleaner' },
  { name: 'Head & Body Massager', sub: 'Head or full-body massage at home', time: '8:00 AM – 3:00 PM', availability: { startHour: 8, endHour: 15 }, icon: 'body', bg: '#f3e8ff', color: '#9333ea', mode: 'service', formId: 'masseur' },
  { name: 'Gas Cylinder Refill', sub: 'Home pickup and return', time: '10:00 AM – 3:00 PM', availability: { startHour: 10, endHour: 15 }, icon: 'flame', bg: '#ffedd5', color: '#ea580c', mode: 'service', formId: 'gasRefill' }
];

const EMERGENCY_PARTY_SERVICES = [
  { name: 'Hire a Cook', sub: 'Home cook for a day, week or month', time: '10:00 AM – 12:00 AM', availability: { startHour: 10, endHour: 24 }, icon: 'restaurant', bg: '#ffedd5', color: '#ea580c', mode: 'service', formId: 'emergencyChef' },
  { name: 'Party Chef', sub: 'Chef for your party', time: '10:00 AM – 12:00 AM', availability: { startHour: 10, endHour: 24 }, icon: 'fast-food', bg: '#fff1f2', color: '#be123c', mode: 'service', formId: 'partyChef' },
  { name: 'Event Support Only', sub: 'Helpers and serving staff', time: '10:00 AM – 12:00 AM', availability: { startHour: 10, endHour: 24 }, icon: 'wine', bg: '#e0e7ff', color: '#4f46e5', mode: 'service', formId: 'eventOnly' }
];

const DRIVER_SERVICES = [
  { name: 'Driver Only', sub: 'Hourly to monthly plans', time: 'Immediate / advance • quote-based', icon: 'person-circle', bg: '#dbeafe', color: '#1d4ed8', mode: 'driver', formId: 'driverOnly' },
  { name: 'Car + Driver Rental', sub: 'Choose a rental plan', time: 'Immediate / advance • quote-based', icon: 'car-sport', bg: '#dcfce7', color: '#15803d', mode: 'driver', formId: 'carDriver' }
];

const MANPOWER_SERVICES = [
  { name: 'Hospital Aaya', sub: 'Aaya support for hospitals', time: 'Schedule as requested', icon: 'medkit', bg: '#fce7f3', color: '#db2777', mode: 'service', formId: 'hospitalAaya', availabilityId: 'hospitalAaya' },
  { name: 'Monthly Night Guard', sub: 'Night security guard, monthly basis', time: 'Schedule as requested', icon: 'shield-checkmark', bg: '#e0e7ff', color: '#4f46e5', mode: 'service', formId: 'generalServiceRequest', availabilityId: 'nightGuard' }
];

const EMERGENCY_SERVICES = [
  { name: 'Ambulance', sub: 'Request emergency transport', time: '24/7 • subject to availability', availability: { startHour: 0, endHour: 24 }, quotaExempt: true, icon: 'ambulance', bg: '#fee2e2', color: '#dc2626', mode: 'service', formId: 'ambulance', availabilityId: 'ambulance' },
  { name: 'Toto Service', sub: 'Book a local toto ride', time: '24/7 • subject to availability', availability: { startHour: 0, endHour: 24 }, icon: 'car', bg: '#fef3c7', color: '#d97706', mode: 'service', formId: 'totoService'},
  { name: 'Medicine & Pharmacy', sub: 'Urgent medicine delivery', time: '24 hours', availability: { startHour: 0, endHour: 24 }, icon: 'medkit', bg: '#fce7f3', color: '#db2777', mode: 'market', formId: 'medicineMarket' },
  { name: 'Call for a Service Request', sub: 'Call our service help desk', icon: 'call', bg: '#dcfce7', color: '#15803d', action: 'call' }
];

const MARKET_SERVICES = [
  { name: 'Fresh Vegetables & Fruit', emoji: '🥬', sub: 'Make a shopping checklist', time: '8:00 AM – 6:00 PM', availability: { startHour: 8, endHour: 18 }, formId: 'freshMarket' },
  { name: 'Chicken, Fish & Meat', emoji: '🍗', sub: 'Make a shopping checklist', time: '8:00 AM – 6:00 PM', availability: { startHour: 8, endHour: 18 }, formId: 'meatMarket' },
  { name: 'Medicine & Pharmacy', emoji: '💊', sub: 'Add a prescription photo', time: '24 hours', availability: { startHour: 0, endHour: 24 }, formId: 'medicineMarket' },
  { name: 'Puja Samagri', emoji: '🪔', sub: 'Flowers and essentials', time: '8:00 AM – 6:00 PM', availability: { startHour: 8, endHour: 18 }, formId: 'pujaMarket' },
  { name: 'Nearby Restaurant', emoji: '🍕', sub: 'Order from a nearby restaurant', time: '8:00 AM – 6:00 PM', availability: { startHour: 8, endHour: 18 }, formId: 'restaurantOrder' },
  { name: 'Custom Market List', emoji: '🛍️', sub: 'List items for your runner', time: '8:00 AM – 6:00 PM', availability: { startHour: 8, endHour: 18 }, formId: 'customMarket' }
];

function AdPlaceholder({ section }) {
  return (
    <View style={styles.adPlaceholder}>
      <View style={styles.adLabelRow}>
        <Ionicons name="megaphone-outline" size={16} color="#7c3aed" />
        <Text style={styles.adLabel}>Custom Ads • Jhargram shops & businesses — Contact us • Ad Space</Text>
      </View>
      {/* <Text style={styles.adTitle}>Advertisement preview</Text> */}
      {/* <Text style={styles.adSub}>Your ad placement can go here</Text> */}
    </View>
  );
}

const INFO_CARDS = [
  {
    badge: '⚡ 30–60 MIN EXPRESS SERVICE',
    title: 'Apnar immediate kichu dorkar?',
    desc: 'Service book korun — 30 to 60 minute-er modhye trusted pro apnar kache available hobe!',
    backgroundColor: '#0f172a',
    icon: 'flash'
  },
  {
    badge: '🎁 ZERO PLATFORM FEE',
    title: 'First 3 Bookings Free!',
    desc: 'After your free bookings, choose ₹3 per booking, ₹11 for four bookings in a day, or ₹99 for four per day for 30 days.',
    backgroundColor: '#f59e0b',
    icon: 'gift'
  },
  {
    badge: '🚗 DRIVER & CAR RENTAL',
    title: 'Driver With or Without Car!',
    desc: 'Single trip, Daily, ba Monthly basis-e experienced driver othoba gari shoho rent korun.',
    backgroundColor: '#0284c7',
    icon: 'car-sport'
  },
  {
    badge: '🍳 EMERGENCY CHEF & COOK',
    title: 'Need a cook for Today or 1 Week?',
    desc: 'Book urgent chefs for single-day parties or weekly household cooking instantly.',
    backgroundColor: '#e11d48',
    icon: 'restaurant'
  },
  {
    badge: '🍕 MEDICINE, PUJA & RESTAURANT',
    title: 'Beyond Groceries & Vegetables!',
    desc: 'Order medicines, puja samogri, or food packages from any nearby restaurant easily.',
    backgroundColor: '#7c3aed',
    icon: 'storefront'
  }
];

export default function HomeScreen({ topClearance, freeQuota, user, language = 'en', serviceLocation, serviceAvailability = {}, serviceCatalog = {}, expressCard, onLocationRefreshed, onOpenBooking, onNavigate }) {
  const t = value => tr(language, value);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const match = (txt) => [txt, t(txt)].some(value => value.toLowerCase().includes(search.toLowerCase()));
  const expressData = expressCard && typeof expressCard === 'object' ? expressCard : null;
  const pickExpressText = (en, bn, fallback) => {
    const preferred = language === 'bn' ? bn : en;
    const alternate = language === 'bn' ? en : bn;
    return String(preferred || '').trim() || String(alternate || '').trim() || fallback;
  };
  const defaultExpress = INFO_CARDS[0];
  const expressVisible = expressData?.isActive !== false;
  const expressService = expressVisible && expressData?.targetServiceId
    ? [...HOME_SERVICES, ...EMERGENCY_PARTY_SERVICES, ...DRIVER_SERVICES, ...MANPOWER_SERVICES, ...EMERGENCY_SERVICES, ...MARKET_SERVICES]
        .find(service => (service.availabilityId || service.formId) === expressData.targetServiceId)
    : null;
  const infoCards = expressVisible
    ? [
        {
          ...defaultExpress,
          badge: pickExpressText(expressData?.badgeEn, expressData?.badgeBn, defaultExpress.badge),
          title: pickExpressText(expressData?.titleEn, expressData?.titleBn, defaultExpress.title),
          desc: pickExpressText(expressData?.subtitleEn, expressData?.subtitleBn, defaultExpress.desc)
        },
        ...INFO_CARDS.slice(1)
      ]
    : INFO_CARDS.slice(1);
  const catalogFor = item => serviceCatalog[item.availabilityId || item.formId] || {};
  const serviceVisible = item => catalogFor(item).visible !== false;
  const serviceTime = item => catalogFor(item).timeLabel || item.time;

  const openServiceBooking = (service) => {
    if (!serviceLocation) {
      Alert.alert('Find your location first', 'Pull down or tap the location at the top to check that you are within 20 km of Jhargram.');
      return;
    }
    if (!serviceLocation.withinServiceArea) {
      Alert.alert('Outside service area', `ChotPot currently serves locations within ${SERVICE_AREA.radiusKm} km of ${SERVICE_AREA.name}.`);
      return;
    }
    const availabilityId = service.availabilityId || service.formId;
    const counts = serviceAvailability[availabilityId];
    const catalog = serviceCatalog[availabilityId] || {};
    onOpenBooking({
      ...service,
      availabilityId,
      timeWindowLabel: catalog.timeLabel || service.timeWindowLabel,
      availability: catalog.startHour != null && catalog.endHour != null
        ? { startHour: catalog.startHour, endHour: catalog.endHour }
        : service.availability,
      availableProviderCount: counts?.availableCount ?? null,
      busyProviderCount: counts?.busyCount ?? null,
      totalProviderCount: counts?.totalCount ?? null
    });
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
      <KeyboardSafeScrollView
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
              <Text style={styles.quotaText}>{language === 'bn' ? `${freeQuota}/৩ বিনামূল্যে` : `${freeQuota}/3 Free`}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color="#94a3b8" />
            <TextInput
              style={styles.searchInput}
              placeholder={t('Search services, Market, Driver, Manpower...')}
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <View style={styles.body}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            style={styles.infoCards}
          >
            {infoCards.map((card, index) => {
              const isExpress = expressVisible && index === 0;
              const CardWrapper = isExpress && expressService ? TouchableOpacity : View;
              return (
                <CardWrapper
                  key={`${card.title}-${index}`}
                  style={[styles.infoCard, { backgroundColor: card.backgroundColor }]}
                  {...(isExpress && expressService ? { onPress: () => openServiceBooking(expressService), activeOpacity: 0.85 } : {})}
                >
                  <View style={styles.infoCardHeading}>
                    <Ionicons name={card.icon} size={19} color="#ffffff" />
                    <Text style={styles.infoCardBadge}>{t(card.badge)}</Text>
                  </View>
                  <Text style={styles.infoCardTitle}>{t(card.title)}</Text>
                  <Text style={styles.infoCardDesc}>{t(card.desc)}</Text>
                </CardWrapper>
              );
            })}
          </ScrollView>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Home & Personal Services')}</Text>
            <Text style={styles.secMeta}>{t('Visit / Long Work')}</Text>
          </View>
          <View style={styles.grid2}>
            {HOME_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId, availabilityId: item.availabilityId, availability: item.availability, timeWindowLabel: item.time, quotaExempt: item.quotaExempt })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                  {!!serviceTime(item) && <Text style={styles.cardTime}>{t(serviceTime(item))}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Cooks & Event Help')}</Text>
            <Text style={[styles.secMeta, styles.secMetaRed]}>{t('Day / Week / Month / Party')}</Text>
          </View>
          <View style={styles.grid2}>
            {EMERGENCY_PARTY_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId, availabilityId: item.availabilityId, availability: item.availability, timeWindowLabel: item.time, quotaExempt: item.quotaExempt })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                  {!!serviceTime(item) && <Text style={styles.cardTime}>{t(serviceTime(item))}</Text>}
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
            {MARKET_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((m) => (
              <TouchableOpacity
                key={m.name}
                style={styles.marketCard}
                onPress={() => openServiceBooking({ name: m.name, subtitle: m.sub, mode: 'market', formId: m.formId, availability: m.availability, timeWindowLabel: m.time })}
              >
                <Text style={{ fontSize: 26, marginBottom: 4 }}>{m.emoji}</Text>
                <Text style={styles.marketTitle}>{t(m.name)}</Text>
                <Text style={styles.marketSub}>{t(m.sub)}</Text>
                <Text style={styles.marketTime}>{t(serviceTime(m))}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Driver & Car Rental')}</Text>
            <Text style={[styles.secMeta, styles.secMetaBlue]}>{t('Single / Daily / Monthly')}</Text>
          </View>
          <View style={styles.grid2}>
            {DRIVER_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId, availabilityId: item.availabilityId, availability: item.availability, timeWindowLabel: item.time, quotaExempt: item.quotaExempt })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                  {!!serviceTime(item) && <Text style={styles.cardTime}>{t(serviceTime(item))}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Manpower Services')}</Text>
            <Text style={[styles.secMeta, styles.secMetaPurple]}>{t('Monthly Services')}</Text>
          </View>
          <View style={styles.grid2}>
            {MANPOWER_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId, availabilityId: item.availabilityId, availability: item.availability, timeWindowLabel: item.time })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                  {!!serviceTime(item) && <Text style={styles.cardTime}>{t(serviceTime(item))}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.secHeader}>
            <Text style={styles.secTitle}>{t('Emergency Services')}</Text>
            <Text style={[styles.secMeta, styles.secMetaRed]}>{t('Urgent Help')}</Text>
          </View>
          <View style={styles.emergencyNote}>
            <Ionicons name="infinite" size={18} color="#b91c1c" />
            <Text style={styles.emergencyNoteText}>{t('Emergency requests do not use your free non-emergency bookings. Use emergency services as often as needed; availability and situation-based conditions apply.')}</Text>
          </View>
          <View style={styles.grid2}>
            {EMERGENCY_SERVICES.filter(s => serviceVisible(s) && match(s.name)).map((item) => (
              <TouchableOpacity
                key={item.name}
                style={styles.card}
                onPress={() => item.action === 'call'
                  ? Linking.openURL('tel:+918167481272').catch(() => Alert.alert(t('Call unavailable'), t('Please call the help desk at +91 81674 81272.')))
                  : openServiceBooking({ name: item.name, subtitle: item.sub, mode: item.mode, formId: item.formId, availabilityId: item.availabilityId, availability: item.availability, timeWindowLabel: item.time, quotaExempt: item.quotaExempt })}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  {item.name === 'Ambulance'
                    ? <MaterialCommunityIcons name="ambulance" size={22} color={item.color} />
                    : <Ionicons name={item.icon} size={22} color={item.color} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t(item.name)}</Text>
                  <Text style={styles.cardSub}>{t(item.sub)}</Text>
                  {!!serviceTime(item) && <Text style={styles.cardTime}>{t(serviceTime(item))}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <AdPlaceholder section="Emergency services" />
        </View>
      </KeyboardSafeScrollView>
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
    height: 38, borderRadius: 12, paddingHorizontal: 12, marginTop: 12
  },
  searchInput: { flex: 1, height: 38, marginLeft: 8, paddingVertical: 0, fontSize: 12, color: '#0f172a' },
  body: { padding: 16, paddingBottom: 32 },
  infoCards: { marginBottom: 16, flexGrow: 0 },
  infoCard: { width: 250, minHeight: 116, borderRadius: 16, padding: 12, marginRight: 10, justifyContent: 'center' },
  infoCardHeading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 7 },
  infoCardBadge: { color: '#ffffff', fontSize: 8, fontWeight: '800', flexShrink: 1 },
  infoCardTitle: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  infoCardDesc: { color: 'rgba(255,255,255,0.9)', fontSize: 10, marginTop: 4, lineHeight: 14 },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 6 },
  secTitle: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  secMeta: { fontSize: 10, fontWeight: '700', color: '#047857', borderWidth: 1, borderColor: '#86efac', backgroundColor: '#f0fdf4', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 9, overflow: 'hidden' },
  secMetaRed: { color: '#be123c', borderColor: '#fda4af', backgroundColor: '#fff1f2' },
  secMetaBlue: { color: '#1d4ed8', borderColor: '#93c5fd', backgroundColor: '#eff6ff' },
  secMetaPurple: { color: '#6d28d9', borderColor: '#c4b5fd', backgroundColor: '#f5f3ff' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  card: {
    width: '48.5%', backgroundColor: '#ffffff', borderRadius: 16, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10,
    borderWidth: 1, borderColor: '#a7f3d0'
  },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  cardSub: { fontSize: 10, color: '#64748b', marginTop: 2 },
  cardTime: { color: '#7c3aed', fontSize: 9, fontWeight: '800', marginTop: 4 },
  cardAvailability: { color: '#047857', fontSize: 9, fontWeight: '800', marginTop: 3 },
  marketTime: { color: '#7c3aed', fontSize: 8, fontWeight: '800', marginTop: 4, textAlign: 'center' },
  emergencyNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#fff1f2', borderColor: '#fecdd3', borderWidth: 1, borderRadius: 12, padding: 11, marginBottom: 10 },
  emergencyNoteText: { flex: 1, color: '#9f1239', fontSize: 11, lineHeight: 16 },
  adPlaceholder: { backgroundColor: '#faf5ff', borderColor: '#ddd6fe', borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: 12, marginBottom: 14 },
  adLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  adLabel: { color: '#7c3aed', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  adTitle: { color: '#334155', fontSize: 12, fontWeight: '800', marginTop: 5 },
  adSub: { color: '#64748b', fontSize: 10, marginTop: 2 },
  minBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  minBadgeText: { color: '#065f46', fontSize: 10, fontWeight: '800' },
  grid3: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  marketCard: {
    width: '31.5%', backgroundColor: '#ffffff', borderRadius: 14, padding: 10,
    alignItems: 'center', borderWidth: 1, borderColor: '#a7f3d0', marginBottom: 10
  },
  marketTitle: { fontSize: 11, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  marketSub: { fontSize: 9, color: '#059669', fontWeight: '700', marginTop: 3, textAlign: 'center' },
});
