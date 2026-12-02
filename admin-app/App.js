import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Linking, Modal, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Clipboard from 'expo-clipboard';
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from 'firebase/auth';
import {
  addDoc, collection, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction,
  deleteDoc, serverTimestamp, setDoc, startAfter, updateDoc, where, Timestamp
} from 'firebase/firestore';
import Svg, { Circle, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from './src/firebase';
import { registerAdminNotifications, removeAdminNotificationToken } from './src/notifications';
import { adminTr } from './src/config/adminLocalization';
import KeyboardSafeScrollView from './src/components/KeyboardSafeScrollView';
import LiveMap from './src/components/LiveMap';

const CATEGORIES = [
  ['electrician', 'Electrician'], ['plumber', 'Plumber'], ['bathCleaner', 'Septic Tank Cleaner'],
  ['masseur', 'Head & Body Massager'], ['gasRefill', 'Gas Cylinder Refill'], ['emergencyChef', 'Hire a Cook'],
  ['partyChef', 'Party Chef'], ['eventOnly', 'Event Support'], ['driverOnly', 'Driver Only'],
  ['carDriver', 'Car + Driver'], ['freshMarket', 'Vegetables & Fruit'], ['meatMarket', 'Chicken, Fish & Meat'],
  ['medicineMarket', 'Medicine & Pharmacy'], ['pujaMarket', 'Puja Samagri'], ['restaurantOrder', 'Restaurant'],
  ['customMarket', 'Custom Market List'], ['hospitalAaya', 'Hospital Aaya'], ['nightGuard', 'Night Guard'],
  ['ambulance', 'Ambulance'], ['totoService', 'Toto Service']
].map(([id, name]) => ({ id, name }));

const PROVIDER_STATES = ['available', 'busy', 'absent', 'not_reached', 'inactive'];
const PROVIDER_STATUS_LABELS = {
  available: 'Idle / available',
  busy: 'In work',
  absent: 'Absent',
  not_reached: 'Not reached',
  inactive: 'Inactive'
};
const GALLERY_CATEGORIES = [
  { id: 'chef-events', title: 'Chef & Events' },
  { id: 'driver-rental', title: 'Driver & Car Rental' },
  { id: 'home-services', title: 'Home Services' },
  { id: 'runner-delivery', title: 'Runner Delivery' }
];
const ORDER_STATES = ['Pending admin confirmation', 'Confirmed', 'Assigned', 'Provider on the way', 'Arrived', 'In progress', 'Delayed', 'Completed', 'Cancelled', 'Rejected'];
const MARKET_FORM_IDS = ['freshMarket', 'meatMarket', 'medicineMarket', 'pujaMarket', 'restaurantOrder', 'customMarket'];
const PLATFORM_COMMISSION_PERCENT = 10;
const safeAmount = value => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const DEFAULT_EXPRESS_CARD = {
  badgeEn: '⚡ 30–60 MIN EXPRESS SERVICE',
  badgeBn: '⚡ ৩০-৬০ মিনিট এক্সপ্রেস সার্ভিস',
  titleEn: 'Apnar immediate kichu dorkar?',
  titleBn: 'আপনার কি জরুরি কিছু দরকার?',
  subtitleEn: 'Service book korun — 30 to 60 minute-er modhye trusted pro apnar kache available hobe!',
  subtitleBn: 'পরিষেবা বুক করুন — ৩০ থেকে ৬০ মিনিটের মধ্যে বিশ্বস্ত প্রো আপনার কাছে পৌঁছে যাবে!'
};
const DEFAULT_PRICING_RULES = {
  baseFare: 0,
  freeKm: 2,
  over2KmRate: 10,
  nightMode: false,
  nightHikePercent: 15,
  rainMode: false,
  rainHikePercent: 40
};
const PRICING_HUB = { latitude: 22.4539, longitude: 86.9949 };
const ORDER_STATUS_FILTERS = [
  ['all', 'All'],
  ['Pending admin confirmation', 'Pending'],
  ['Confirmed', 'Confirmed'],
  ['Order Accepted', 'Order Accepted'],
  ['Boy Assigned', 'Boy Assigned'],
  ['Arrived', 'Arrived'],
  ['Delivered', 'Delivered'],
  ['Cancelled', 'Cancelled']
];

const SERVICE_STATUS_MAP = {
  // Delivery & Market services
  freshMarket: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  meatMarket: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  medicineMarket: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  pujaMarket: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  customMarket: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  restaurantOrder: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Shopping in progress', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],
  gasRefill: ['Pending confirmation', 'Order Accepted', 'Boy Assigned', 'Out for delivery', 'Delivered', 'Cancelled', 'Rejected'],

  // Ambulance emergency service
  ambulance: ['Emergency Call Received', 'Ambulance Dispatched', 'Arrived at pickup location', 'Patient Admitted / Completed', 'Cancelled', 'Rejected'],

  // Drivers & Toto
  driverOnly: ['Booking Confirmed', 'Driver Assigned', 'Driver En Route', 'Trip Started', 'Trip Completed', 'Cancelled', 'Rejected'],
  carDriver: ['Booking Confirmed', 'Driver Assigned', 'Driver En Route', 'Trip Started', 'Trip Completed', 'Cancelled', 'Rejected'],
  totoService: ['Booking Confirmed', 'Driver Assigned', 'Driver En Route', 'Trip Started', 'Trip Completed', 'Cancelled', 'Rejected'],

  // Default Home services / Chef / Aaya / Electrician / Plumber / Guard
  default: ['Pending admin confirmation', 'Confirmed', 'Assigned', 'Provider on the way', 'In progress', 'Completed', 'Cancelled', 'Rejected']
};

function getOrderStatesForBooking(booking) {
  const formId = booking.availabilityId || booking.formId;
  return SERVICE_STATUS_MAP[formId] || SERVICE_STATUS_MAP.default;
}

const PAYMENT_STATES = ['approved', 'rejected', 'refunded'];
const TERMINAL_STATES = new Set([
  'Completed', 'Cancelled', 'Rejected', 'Delivered',
  'Trip Completed', 'Patient Admitted / Completed'
]);
const STATUS_COLORS = {
  'Awaiting platform payment': { backgroundColor: '#fef3c7', color: '#92400e' },
  'Awaiting ₹9 platform fee': { backgroundColor: '#fef3c7', color: '#92400e' },
  'Awaiting ₹3 platform fee': { backgroundColor: '#fef3c7', color: '#92400e' },
  'Pending confirmation': { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'Pending admin confirmation': { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'Request received': { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  Confirmed: { backgroundColor: '#ede9fe', color: '#6d28d9' },
  'Order Accepted': { backgroundColor: '#ede9fe', color: '#6d28d9' },
  'Booking Confirmed': { backgroundColor: '#ede9fe', color: '#6d28d9' },
  'Emergency Call Received': { backgroundColor: '#fee2e2', color: '#b91c1c' },
  Assigned: { backgroundColor: '#cffafe', color: '#0e7490' },
  'Boy Assigned': { backgroundColor: '#cffafe', color: '#0e7490' },
  'Driver Assigned': { backgroundColor: '#cffafe', color: '#0e7490' },
  'Provider Assigned': { backgroundColor: '#cffafe', color: '#0e7490' },
  'Ambulance Dispatched': { backgroundColor: '#fef08a', color: '#854d0e' },
  'Provider on the way': { backgroundColor: '#e0e7ff', color: '#4338ca' },
  'Driver En Route': { backgroundColor: '#e0e7ff', color: '#4338ca' },
  'Out for delivery': { backgroundColor: '#e0e7ff', color: '#4338ca' },
  Arrived: { backgroundColor: '#ffedd5', color: '#c2410c' },
  'Arrived at pickup location': { backgroundColor: '#ffedd5', color: '#c2410c' },
  Completed: { backgroundColor: '#d1fae5', color: '#047857' },
  Delivered: { backgroundColor: '#d1fae5', color: '#047857' },
  'Trip Completed': { backgroundColor: '#d1fae5', color: '#047857' },
  'Patient Admitted / Completed': { backgroundColor: '#d1fae5', color: '#047857' },
  Delayed: { backgroundColor: '#ffedd5', color: '#c2410c' },
  Cancelled: { backgroundColor: '#ffe4e6', color: '#be123c' },
  Rejected: { backgroundColor: '#ffe4e6', color: '#be123c' },
  'In progress': { backgroundColor: '#e0f2fe', color: '#0369a1' },
  'Shopping in progress': { backgroundColor: '#e0f2fe', color: '#0369a1' },
  'Trip Started': { backgroundColor: '#e0f2fe', color: '#0369a1' },
  'Work in progress': { backgroundColor: '#e0f2fe', color: '#0369a1' }
};
const CHART_COLORS = ['#059669', '#2563eb', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#84cc16'];

function getQuotaState(profile, now = Date.now()) {
  const createdAt = profile.createdAt?.toMillis
    ? profile.createdAt.toMillis()
    : profile.createdAt instanceof Date
      ? profile.createdAt.getTime()
      : null;
  const cycleNumber = createdAt == null || now < createdAt
    ? 0
    : Math.floor((now - createdAt) / (30 * 24 * 60 * 60 * 1000));
  const savedCycleNumber = Number.isInteger(profile.freeQuotaCycleNumber) ? profile.freeQuotaCycleNumber : 0;
  const savedQuota = Number.isInteger(profile.freeBookingsLeft)
    ? Math.max(0, Math.min(3, profile.freeBookingsLeft))
    : 3;
  return {
    cycleNumber,
    freeBookingsLeft: savedCycleNumber === cycleNumber ? savedQuota : 3
  };
}

function getISTDayKey(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const y = parts.find(p => p.type === 'year')?.value;
    const m = parts.find(p => p.type === 'month')?.value;
    const d = parts.find(p => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch (_) {}
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function endOfISTDay(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const y = Number(parts.find(p => p.type === 'year')?.value);
    const m = Number(parts.find(p => p.type === 'month')?.value);
    const d = Number(parts.find(p => p.type === 'day')?.value);
    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      const utcGuess = Date.UTC(y, m - 1, d, 18, 29, 59, 999);
      return new Date(utcGuess);
    }
  } catch (_) {}
  const fallback = new Date(date);
  fallback.setHours(23, 59, 59, 999);
  return fallback;
}

function getDate(value) {
  if (value?.toDate) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatAdminValue(value) {
  if (value == null || value === '') return '—';
  if (value?.toDate) return value.toDate().toLocaleString();
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === 'object') {
    return JSON.stringify(value, (key, nestedValue) => {
      if (nestedValue && typeof nestedValue === 'object' && Number.isFinite(nestedValue.seconds) && Number.isFinite(nestedValue.nanoseconds)) {
        return new Date(nestedValue.seconds * 1000).toLocaleString();
      }
      return nestedValue;
    }, 2);
  }
  return String(value);
}

function looksLikeBase64(value) {
  return typeof value === 'string' && value.length >= 200 && /^[A-Za-z0-9+/=\r\n]+$/.test(value);
}

function normalizeImageUri(value, knownImageField = false) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || trimmed === '-') return null;
  if (/^(data:image\/|https?:\/\/)/i.test(trimmed)) return { uri: trimmed, loadable: true };
  if (knownImageField && looksLikeBase64(trimmed)) {
    return { uri: `data:image/jpeg;base64,${trimmed}`, loadable: true };
  }
  return { uri: trimmed, loadable: false };
}

function getOrderImageEntries(booking) {
  if (!booking) return [];
  const entries = [];
  const push = (label, value, knownImageField = false) => {
    const rawUri = typeof value === 'string' ? value : value?.uri;
    const normalized = normalizeImageUri(rawUri, knownImageField);
    if (!normalized) return;
    const fileName = typeof value === 'object' ? value?.fileName : null;
    entries.push({
      label,
      uri: normalized.uri,
      fileName: fileName || `${label}.jpg`,
      loadable: normalized.loadable
    });
  };
  push('medicinePhoto', booking.medicinePhoto, true);
  push('slipPhoto', booking.slipPhoto, true);
  push('photo', booking.photo, true);
  Object.entries(booking).forEach(([key, value]) => {
    if (['medicinePhoto', 'slipPhoto', 'photo'].includes(key)) return;
    if (typeof value === 'string' && /^(data:image\/|https?:\/\/)/i.test(value.trim()) &&
        !entries.some(entry => entry.uri === value.trim())) {
      push(key, value);
    }
  });
  return entries;
}

function splitImageDataUri(uri) {
  const match = /^data:image\/([^;]+);base64,([\s\S]+)$/i.exec(uri || '');
  return match ? { mime: match[1], base64: match[2] } : null;
}

function parseMarketItems(value) {
  let items = value;
  if (typeof items === 'string') {
    const trimmed = items.trim();
    if (!trimmed) return [];
    try { items = JSON.parse(trimmed); } catch (_) { return [{ name: trimmed, quantity: '' }]; }
  }
  if (!Array.isArray(items)) return [];
  return items.map(item => {
    if (typeof item === 'string') return { name: item, quantity: '' };
    if (item && typeof item === 'object') {
      return {
        name: item.name || item.title || item.label || item.item || '',
        quantity: item.quantity || item.qty || ''
      };
    }
    return null;
  }).filter(item => item && String(item.name).trim());
}

function getOrderSortTimestamp(order) {
  const raw = order?.createdAtServer || order?.createdAt;
  const date = getDate(raw);
  if (date && !Number.isNaN(date.getTime())) return date.getTime();
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw > 1e12 ? raw : raw * 1000;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function safeNumeric(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function haversineDistanceKm(from, to) {
  const lat1 = Number(from?.latitude);
  const lon1 = Number(from?.longitude);
  const lat2 = Number(to?.latitude);
  const lon2 = Number(to?.longitude);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null;
  if (lat1 < -90 || lat1 > 90 || lat2 < -90 || lat2 > 90 || lon1 < -180 || lon1 > 180 || lon2 < -180 || lon2 > 180) return null;
  const radians = value => (value * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const raw = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  const haversine = Math.min(1, Math.max(0, raw));
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function getBookingDistanceKm(booking) {
  if (!booking) return null;
  const stored = Number(booking.serviceLocation?.distanceFromJhargramKm);
  if (Number.isFinite(stored) && stored >= 0) return stored;
  const destination = booking.serviceLocation || booking.liveLocation;
  const fromHub = haversineDistanceKm(PRICING_HUB, destination);
  if (fromHub != null) return fromHub;
  if (booking.pickupLoc && booking.serviceLocation) {
    const fromPickup = haversineDistanceKm(booking.pickupLoc, booking.serviceLocation);
    if (fromPickup != null) return fromPickup;
  }
  return null;
}

function calculateSuggestedPrice(distanceKm, rules) {
  const baseFare = Math.max(0, safeNumeric(rules?.baseFare, DEFAULT_PRICING_RULES.baseFare));
  const freeKm = Math.max(0, safeNumeric(rules?.freeKm, DEFAULT_PRICING_RULES.freeKm));
  const rate = Math.max(0, safeNumeric(rules?.over2KmRate, DEFAULT_PRICING_RULES.over2KmRate));
  const nightPct = Math.max(0, safeNumeric(rules?.nightHikePercent, DEFAULT_PRICING_RULES.nightHikePercent));
  const rainPct = Math.max(0, safeNumeric(rules?.rainHikePercent, DEFAULT_PRICING_RULES.rainHikePercent));
  const night = rules?.nightMode === true;
  const rain = rules?.rainMode === true;
  const distance = Number.isFinite(distanceKm) ? Math.max(0, distanceKm) : 0;
  const extraKm = Math.max(0, distance - freeKm);
  const distanceCharge = extraKm * rate;
  const subtotal = baseFare + distanceCharge;
  const nightAmount = night ? subtotal * nightPct / 100 : 0;
  const rainAmount = rain ? (subtotal + nightAmount) * rainPct / 100 : 0;
  return {
    distance,
    distanceAvailable: Number.isFinite(distanceKm),
    freeKm,
    rate,
    extraKm,
    baseFare,
    distanceCharge,
    subtotal,
    night,
    nightPct,
    nightAmount,
    rain,
    rainPct,
    rainAmount,
    total: subtotal + nightAmount + rainAmount
  };
}

function getRecentMonths(count = 3) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - count + index + 1, 1);
    return { key: monthKey(date), label: date.toLocaleString('en', { month: 'short' }) };
  });
}

function getRecentPeriods(range, now = new Date()) {
  if (range === '3m') return getRecentMonths(3);
  const days = range === '1w' ? 7 : 21;
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + index + 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return {
      key,
      label: range === '1w'
        ? date.toLocaleString('en', { weekday: 'short' })
        : date.toLocaleString('en', { month: 'short', day: 'numeric' })
    };
  });
}

function periodKey(date, range) {
  if (range === '3m') return monthKey(date);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function MiniChart({ title, rows, valueLabel = value => String(value) }) {
  const max = Math.max(1, ...rows.map(row => row.value));
  return (
    <View style={styles.chartCard}>
      <Text style={styles.cardTitle}>{title}</Text>
      {rows.map(row => (
        <View key={row.label} style={styles.chartRow}>
          <Text style={styles.chartLabel} numberOfLines={1}>{row.label}</Text>
          <View style={styles.chartTrack}>
            <View style={[styles.chartBar, { width: `${Math.max(row.value ? 4 : 0, row.value / max * 100)}%`, backgroundColor: row.color || CHART_COLORS[0] }]} />
          </View>
          <Text style={styles.chartValue}>{valueLabel(row.value, row)}</Text>
        </View>
      ))}
    </View>
  );
}

function BarChartWithValues({ title, totalLabel, rows, valueLabel = value => String(value) }) {
  const safeVal = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const max = Math.max(1, ...rows.map(row => safeVal(row.value)));
  return (
    <View style={styles.chartCard}>
      <View style={styles.opsCardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        {!!totalLabel && <Text style={styles.opsTotal}>{totalLabel}</Text>}
      </View>
      <View style={styles.opsBarChart}>
        {rows.map((row, index) => {
          const val = safeVal(row.value);
          const isCurrent = index === rows.length - 1;
          const heightPct = val > 0 ? Math.max(6, (val / max) * 100) : 0;
          return (
            <View key={row.key || row.label} style={styles.opsBarColumn}>
              <Text style={[styles.opsBarValue, isCurrent && styles.opsBarValueActive]} numberOfLines={1}>
                {valueLabel(val, row)}
              </Text>
              <View style={styles.opsBarTrack}>
                <View style={[
                  styles.opsBarFill,
                  isCurrent && styles.opsBarFillActive,
                  { height: `${heightPct}%`, backgroundColor: isCurrent ? '#0F766E' : '#A7F3D0' }
                ]} />
              </View>
              <Text style={[styles.opsBarLabel, isCurrent && styles.opsBarLabelActive]} numberOfLines={1}>{row.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function MiniChartWithValues({ title, rows, valueLabel = value => String(value), shareLabel }) {
  const safeVal = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const max = Math.max(1, ...rows.map(row => safeVal(row.value)));
  return (
    <View style={styles.chartCard}>
      <View style={styles.opsCardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {rows.map(row => {
        const val = safeVal(row.value);
        return (
          <View key={row.label} style={styles.opsMiniRow}>
            <Text style={styles.opsMiniLabel} numberOfLines={2}>{row.label}</Text>
            <View style={styles.opsMiniTrack}>
              <View style={[styles.opsMiniBar, { width: `${val > 0 ? Math.max(4, val / max * 100) : 0}%` }]} />
            </View>
            <View style={styles.opsMiniValueWrap}>
              <Text style={styles.opsMiniValue}>{valueLabel(val, row)}</Text>
              {shareLabel && <Text style={styles.opsMiniShare} numberOfLines={1}>{shareLabel(row)}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PieChartWithLegend({ title, rows, totalCaption = 'total' }) {
  const safeVal = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const visibleRows = rows.filter(row => safeVal(row.value) > 0);
  const total = visibleRows.reduce((sum, row) => sum + safeVal(row.value), 0);
  const center = 52;
  const radius = 46;
  let angle = -Math.PI / 2;
  const slices = visibleRows.map((row, index) => {
    const val = safeVal(row.value);
    const fraction = total > 0 ? val / total : 0;
    const endAngle = angle + fraction * Math.PI * 2;
    const start = { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
    const end = { x: center + radius * Math.cos(endAngle), y: center + radius * Math.sin(endAngle) };
    const path = fraction >= 0.999
      ? null
      : `M ${center} ${center} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${fraction > 0.5 ? 1 : 0} 1 ${end.x} ${end.y} Z`;
    angle = endAngle;
    return { ...row, color: row.color || CHART_COLORS[index % CHART_COLORS.length], path };
  });

  return (
    <View style={styles.chartCard}>
      <View style={styles.opsCardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.opsTotal}>{total} {totalCaption}</Text>
      </View>
      {total > 0 ? (
        <View style={styles.opsPieLayout}>
          <View style={styles.opsPieWrap}>
            <Svg width={104} height={104} viewBox="0 0 104 104">
              {slices.length === 1
                ? <Circle cx={center} cy={center} r={radius} fill={slices[0].color} />
                : slices.map((slice, index) => <Path key={`${slice.label}-${index}`} d={slice.path} fill={slice.color} />)}
              <Circle cx={center} cy={center} r={30} fill="#ffffff" />
            </Svg>
            <View style={styles.opsPieCenter}>
              <Text style={styles.opsPieCount}>{total}</Text>
              <Text style={styles.opsPieCaption}>{totalCaption}</Text>
            </View>
          </View>
          <View style={styles.opsPieLegend}>
            {slices.map(slice => (
              <View key={slice.label} style={styles.opsLegendRow}>
                <View style={[styles.opsLegendDot, { backgroundColor: slice.color }]} />
                <Text style={styles.opsLegendLabel} numberOfLines={2}>{slice.label}</Text>
                <Text style={styles.opsLegendValue}>{safeVal(slice.value)}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : <Text style={styles.emptyChart}>No data for this period yet.</Text>}
    </View>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [language, setLanguage] = useState('en');
  const [dashboardRange, setDashboardRange] = useState('3m');
  const [focusedBookingId, setFocusedBookingId] = useState('');
  const [orders, setOrders] = useState([]);
  const [providers, setProviders] = useState([]);
  const [liveProviderLocations, setLiveProviderLocations] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [lastCustomerSnapshot, setLastCustomerSnapshot] = useState(null);
  const [hasMoreCustomers, setHasMoreCustomers] = useState(false);
  const [loadingMoreCustomers, setLoadingMoreCustomers] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [serviceCatalog, setServiceCatalog] = useState({});
  const [reviews, setReviews] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customerPayments, setCustomerPayments] = useState([]);
  const [providerPayouts, setProviderPayouts] = useState([]);
  const [payoutFilter, setPayoutFilter] = useState('all');
  const [payoutSearch, setPayoutSearch] = useState('');
  const [payoutFormProvider, setPayoutFormProvider] = useState(null);
  const [payoutForm, setPayoutForm] = useState({ amount: '', mode: 'UPI', reference: '', note: '' });
  const [shops, setShops] = useState([]);
  const [shopLogins, setShopLogins] = useState([]);
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopCategory, setShopCategory] = useState('');
  const [shopArea, setShopArea] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopActive, setShopActive] = useState(true);
  const [shopPin, setShopPin] = useState('');
  const [shopSearch, setShopSearch] = useState('');
  const [editingShopId, setEditingShopId] = useState('');
  const [galleryMedia, setGalleryMedia] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState({});
  const [expressCardForm, setExpressCardForm] = useState({ ...DEFAULT_EXPRESS_CARD, isActive: true, targetServiceId: '' });
  const [pricingRules, setPricingRules] = useState({ ...DEFAULT_PRICING_RULES });
  const [customerStatusFilter, setCustomerStatusFilter] = useState('all');
  const [customerSort, setCustomerSort] = useState('name');
  const [galleryCategory, setGalleryCategory] = useState(GALLERY_CATEGORIES[0].id);
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryAsset, setGalleryAsset] = useState(null);
  const [qrAsset, setQrAsset] = useState(null);
  const [qrUploadBusy, setQrUploadBusy] = useState(false);
  const [openBookingId, setOpenBookingId] = useState('');
  const [orderDrafts, setOrderDrafts] = useState({});
  const [providerModalBookingId, setProviderModalBookingId] = useState('');
  const [shopModalBookingId, setShopModalBookingId] = useState('');
  const [providerModalManualEntry, setProviderModalManualEntry] = useState(false);
  const [newAssignedProviderName, setNewAssignedProviderName] = useState('');
  const [newAssignedProviderPhone, setNewAssignedProviderPhone] = useState('');
  const [expandedCustomerOrderId, setExpandedCustomerOrderId] = useState('');
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [timeLabel, setTimeLabel] = useState('');
  const [startHour, setStartHour] = useState('');
  const [endHour, setEndHour] = useState('');
  const [serviceVisible, setServiceVisible] = useState(true);
  const [providerName, setProviderName] = useState('');
  const [providerPhone, setProviderPhone] = useState('');
  const [providerPin, setProviderPin] = useState('');
  const [providerSearch, setProviderSearch] = useState('');
  const [providerStatusFilter, setProviderStatusFilter] = useState('all');
  const [providerCategoryFilter, setProviderCategoryFilter] = useState('all');
  const [providerSort, setProviderSort] = useState('name');
  const [expandedProviderId, setExpandedProviderId] = useState('');
  const [statusSavingId, setStatusSavingId] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [openReviewReplyId, setOpenReviewReplyId] = useState('');
  const [allTimeBoys, setAllTimeBoys] = useState([]);
  const [boyName, setBoyName] = useState('');
  const [boyPhone, setBoyPhone] = useState('');
  const [boyVehicle, setBoyVehicle] = useState('Bike');
  const [boyArea, setBoyArea] = useState('');
  const [boySearch, setBoySearch] = useState('');
  const [boyStatusFilter, setBoyStatusFilter] = useState('all');
  const [boyAreaFilter, setBoyAreaFilter] = useState('all');
  const [boySort, setBoySort] = useState('name');
  const [providerHistoryTarget, setProviderHistoryTarget] = useState(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [orderDetailsBooking, setOrderDetailsBooking] = useState(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderCategoryFilter, setOrderCategoryFilter] = useState('all');
  const [orderSort, setOrderSort] = useState('newest');
  const [locationCopied, setLocationCopied] = useState(false);
  const [imageViewerUri, setImageViewerUri] = useState(null);
  const [savingImage, setSavingImage] = useState(false);
  const [mediaLibraryPermission, setMediaLibraryPermission] = useState(null);
  const availabilityInitialized = useRef(false);
  const t = value => adminTr(language, value);

  useEffect(() => {
    AsyncStorage.getItem('chotpot-admin-language').then(value => {
      if (value === 'bn' || value === 'en') setLanguage(value);
    }).catch(() => {});
  }, []);

  const changeLanguage = value => {
    setLanguage(value);
    AsyncStorage.setItem('chotpot-admin-language', value).catch(() => {});
  };

  useEffect(() => onAuthStateChanged(auth, async currentUser => {
    setCheckingAuth(false);
    if (!currentUser) {
      setUser(null);
      return;
    }
    setError('');
    try {
      const token = await currentUser.getIdTokenResult(true);
      if (token.claims.admin !== true) {
        await signOut(auth);
        setUser(null);
        setError('This account does not have the Firebase admin custom claim.');
        return;
      }
      setUser(currentUser);
    } catch (authError) {
      console.error('Could not verify admin access:', authError);
      setError(authError.message || 'Could not verify admin access.');
      await signOut(auth);
    }
  }), []);

  useEffect(() => {
    if (!user) {
      availabilityInitialized.current = false;
      return undefined;
    }
    const subscriptions = [
      onSnapshot(collection(db, 'bookings'), snapshot => {
        setOrders(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((left, right) => (
          (getDate(right.createdAtServer)?.getTime() || 0) - (getDate(left.createdAtServer)?.getTime() || 0)
        )));
      }, handleListenError('orders')),
      onSnapshot(query(collection(db, 'providers'), orderBy('createdAt', 'desc')), snapshot => {
        const providerList = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        setProviders(providerList);
        if (!availabilityInitialized.current) {
          availabilityInitialized.current = true;
          Promise.all(CATEGORIES.map(category => {
            const categoryProviders = providerList.filter(provider => provider.categoryId === category.id);
            return setDoc(doc(db, 'serviceAvailability', category.id), {
              categoryId: category.id,
              availableCount: categoryProviders.filter(provider => provider.status === 'available').length,
              busyCount: categoryProviders.filter(provider => provider.status === 'busy').length,
              totalCount: categoryProviders.filter(provider => provider.status !== 'inactive').length,
              updatedAt: serverTimestamp(),
              updatedBy: user.uid
            });
          })).catch(availabilityError => {
            console.error('Could not initialize service availability counts:', availabilityError);
            setError(`Could not initialize provider availability: ${availabilityError.message}`);
          });
        }
      }, handleListenError('providers')),
      onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100)), snapshot => {
        const firstPage = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        const firstPageIds = new Set(firstPage.map(customer => customer.id));
        setCustomers(previous => [
          ...firstPage,
          ...previous.filter(customer => !firstPageIds.has(customer.id))
        ]);
        setLastCustomerSnapshot(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMoreCustomers(snapshot.size === 100);
      }, handleListenError('users')),
      onSnapshot(collection(db, 'serviceCatalog'), snapshot => {
        setServiceCatalog(Object.fromEntries(snapshot.docs.map(item => [item.id, item.data()])));
      }, handleListenError('service settings')),
      onSnapshot(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(500)), snapshot => {
        setReviews(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      }, handleListenError('reviews')),
      onSnapshot(collection(db, 'paymentRequests'), snapshot => {
        setPayments(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((left, right) => (
          (getDate(right.createdAt)?.getTime() || 0) - (getDate(left.createdAt)?.getTime() || 0)
        )));
      }, handleListenError('payment requests')),
      onSnapshot(collection(db, 'customerPayments'), snapshot => {
        setCustomerPayments(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((left, right) => (
          (getDate(right.recordedAt)?.getTime() || 0) - (getDate(left.recordedAt)?.getTime() || 0)
        )));
      }, handleListenError('customer payments')),
      onSnapshot(query(collection(db, 'providerPayouts'), orderBy('createdAt', 'desc')), snapshot => {
        setProviderPayouts(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      }, handleListenError('provider payouts')),
      onSnapshot(query(collection(db, 'galleryMedia'), orderBy('createdAt', 'desc'), limit(100)), snapshot => {
        setGalleryMedia(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      }, handleListenError('gallery media')),
      onSnapshot(query(collection(db, 'allTimeBoys'), orderBy('createdAt', 'desc')), snapshot => {
        setAllTimeBoys(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      }, handleListenError('all-time boys')),
      onSnapshot(collection(db, 'shops'), snapshot => {
        setShops(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((a, b) => (
          (getDate(b.createdAt)?.getTime() || 0) - (getDate(a.createdAt)?.getTime() || 0)
        )));
      }, handleListenError('shops')),
      onSnapshot(collection(db, 'shopLogins'), snapshot => {
        setShopLogins(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      }, handleListenError('shop logins')),
      onSnapshot(doc(db, 'appSettings', 'public'), snapshot => {
        setPaymentSettings(snapshot.exists() ? snapshot.data() : {});
      }, handleListenError('payment settings')),
      onSnapshot(doc(db, 'appSettings', 'pricing'), snapshot => {
        const data = snapshot.exists() ? snapshot.data() : {};
        setPricingRules({
          baseFare: String(safeNumeric(data.baseFare, DEFAULT_PRICING_RULES.baseFare)),
          freeKm: String(safeNumeric(data.freeKm, DEFAULT_PRICING_RULES.freeKm)),
          over2KmRate: String(safeNumeric(data.over2KmRate, DEFAULT_PRICING_RULES.over2KmRate)),
          nightMode: data.nightMode === true,
          nightHikePercent: String(safeNumeric(data.nightHikePercent, DEFAULT_PRICING_RULES.nightHikePercent)),
          rainMode: data.rainMode === true,
          rainHikePercent: String(safeNumeric(data.rainHikePercent, DEFAULT_PRICING_RULES.rainHikePercent))
        });
      }, handleListenError('pricing rules')),
      onSnapshot(doc(db, 'appSettings', 'expressCard'), snapshot => {
        const data = snapshot.exists() ? snapshot.data() : {};
        setExpressCardForm({
          badgeEn: data.badgeEn || DEFAULT_EXPRESS_CARD.badgeEn,
          badgeBn: data.badgeBn || DEFAULT_EXPRESS_CARD.badgeBn,
          titleEn: data.titleEn || DEFAULT_EXPRESS_CARD.titleEn,
          titleBn: data.titleBn || DEFAULT_EXPRESS_CARD.titleBn,
          subtitleEn: data.subtitleEn || DEFAULT_EXPRESS_CARD.subtitleEn,
          subtitleBn: data.subtitleBn || DEFAULT_EXPRESS_CARD.subtitleBn,
          isActive: data.isActive !== false,
          targetServiceId: data.targetServiceId || ''
        });
      }, handleListenError('express card'))
    ];
    return () => subscriptions.forEach(unsubscribe => unsubscribe());
  }, [user]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    registerAdminNotifications(user.uid).catch(notificationError => {
      console.error('Could not register admin notifications:', notificationError);
      setError(notificationError.message || 'Could not register admin notifications.');
    });
    const handleResponse = response => {
      const bookingId = response?.notification.request.content.data?.bookingId;
      if (typeof bookingId !== 'string') return;
      setFocusedBookingId(bookingId);
      setOpenBookingId(bookingId);
      setTab('orders');
      Notifications.clearLastNotificationResponseAsync().catch(notificationError => {
        console.error('Could not clear the handled admin notification:', notificationError);
      });
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    Notifications.getLastNotificationResponseAsync().then(handleResponse).catch(notificationError => {
      console.error('Could not read the last admin notification:', notificationError);
    });
    return () => subscription.remove();
  }, [user?.uid]);

  useEffect(() => {
    const config = serviceCatalog[categoryId];
    setTimeLabel(config?.timeLabel || '');
    setStartHour(config?.startHour == null ? '' : String(config.startHour));
    setEndHour(config?.endHour == null ? '' : String(config.endHour));
    setServiceVisible(config?.visible !== false);
  }, [categoryId, serviceCatalog]);

  function handleListenError(label) {
    return listenError => {
      console.error(`Could not load admin ${label}:`, listenError);
      setError(`Could not load ${label}: ${listenError.message}`);
    };
  }

  const availableProviders = useMemo(
    () => providers.filter(provider => provider.status === 'available'),
    [providers]
  );

  const providerCategories = useMemo(() => {
    const ids = Array.from(new Set([
      ...CATEGORIES.map(category => category.id),
      ...providers.map(provider => provider.categoryId).filter(Boolean)
    ]));
    return ids.map(id => ({ id, name: CATEGORIES.find(category => category.id === id)?.name || id }));
  }, [providers]);

  const providerOrderCounts = useMemo(() => {
    const counts = {};
    providers.forEach(provider => {
      counts[provider.id] = orders.filter(order =>
        order.assignedProvider?.id === provider.id ||
        (order.partnerPhone && order.partnerPhone === provider.phone)
      ).length;
    });
    return counts;
  }, [providers, orders]);

  const filteredProviders = useMemo(() => {
    const search = providerSearch.trim().toLowerCase();
    const list = providers.filter(provider => {
      const categoryLabel = CATEGORIES.find(category => category.id === provider.categoryId)?.name ||
        provider.categoryId || '';
      const matchesSearch = !search ||
        String(provider.name || '').toLowerCase().includes(search) ||
        String(provider.phone || '').toLowerCase().includes(search) ||
        String(categoryLabel).toLowerCase().includes(search);
      const matchesStatus = providerStatusFilter === 'all' || provider.status === providerStatusFilter;
      const matchesCategory = providerCategoryFilter === 'all' || provider.categoryId === providerCategoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
    return list.sort((left, right) => {
      if (providerSort === 'name') {
        return String(left.name || '').localeCompare(String(right.name || ''));
      }
      const leftCount = providerOrderCounts[left.id] || 0;
      const rightCount = providerOrderCounts[right.id] || 0;
      return providerSort === 'most' ? rightCount - leftCount : leftCount - rightCount;
    });
  }, [providers, providerSearch, providerStatusFilter, providerCategoryFilter, providerSort, providerOrderCounts]);

  const boyAreas = useMemo(
    () => Array.from(new Set(allTimeBoys.map(boy => String(boy.area || '').trim()).filter(Boolean))).sort(),
    [allTimeBoys]
  );

  const boyOrderCounts = useMemo(() => {
    const counts = {};
    allTimeBoys.forEach(boy => {
      counts[boy.id] = orders.filter(order =>
        order.assignedProvider?.id === boy.id ||
        (boy.phone && order.partnerPhone === boy.phone) ||
        (boy.name && order.partnerName === boy.name)
      ).length;
    });
    return counts;
  }, [allTimeBoys, orders]);

  const filteredBoys = useMemo(() => {
    const search = boySearch.trim().toLowerCase();
    const list = allTimeBoys.filter(boy => {
      const matchesSearch = !search ||
        String(boy.name || '').toLowerCase().includes(search) ||
        String(boy.phone || '').toLowerCase().includes(search) ||
        String(boy.area || '').toLowerCase().includes(search);
      const matchesStatus = boyStatusFilter === 'all' ||
        (boyStatusFilter === 'on_duty' ? boy.status === 'on_duty' : boy.status !== 'on_duty');
      const matchesArea = boyAreaFilter === 'all' || String(boy.area || 'All zones') === boyAreaFilter;
      return matchesSearch && matchesStatus && matchesArea;
    });
    return list.sort((left, right) => {
      if (boySort === 'name') return String(left.name || '').localeCompare(String(right.name || ''));
      const leftCount = boyOrderCounts[left.id] || 0;
      const rightCount = boyOrderCounts[right.id] || 0;
      return boySort === 'most' ? rightCount - leftCount : leftCount - rightCount;
    });
  }, [allTimeBoys, boySearch, boyStatusFilter, boyAreaFilter, boySort, boyOrderCounts]);

  const orderStatusCounts = useMemo(() => {
    const counts = { all: orders.length };
    ORDER_STATUS_FILTERS.forEach(([value]) => {
      counts[value] = orders.filter(order => order.status === value).length;
    });
    return counts;
  }, [orders]);

  const orderCategories = useMemo(
    () => Array.from(new Set(orders.map(order => String(order.serviceName || order.formId || '').trim()).filter(Boolean))),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const search = orderSearch.trim().toLowerCase().replace(/^#/, '').replace(/^cp-?/, '');
    const list = orders.filter(order => {
      const orderId = String(order.orderNumber || order.id || '').toLowerCase().replace(/^#/, '').replace(/^cp-?/, '');
      const matchesSearch = !search ||
        orderId.includes(search) ||
        String(order.userName || '').toLowerCase().includes(search) ||
        String(order.userPhone || '').toLowerCase().includes(search) ||
        String(order.serviceName || '').toLowerCase().includes(search) ||
        String(order.formId || '').toLowerCase().includes(search);
      const matchesStatus = orderStatusFilter === 'all' || order.status === orderStatusFilter;
      const matchesCategory = orderCategoryFilter === 'all' ||
        String(order.serviceName || order.formId || '') === orderCategoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
    return list.sort((left, right) => {
      if (orderSort === 'oldest') return getOrderSortTimestamp(left) - getOrderSortTimestamp(right);
      if (orderSort === 'pending') {
        const leftPending = left.status === 'Pending admin confirmation' ? 0 : 1;
        const rightPending = right.status === 'Pending admin confirmation' ? 0 : 1;
        if (leftPending !== rightPending) return leftPending - rightPending;
      }
      return getOrderSortTimestamp(right) - getOrderSortTimestamp(left);
    });
  }, [orders, orderSearch, orderStatusFilter, orderCategoryFilter, orderSort]);

  const loadMoreCustomers = async () => {
    if (!lastCustomerSnapshot || !hasMoreCustomers || loadingMoreCustomers) return;
    setLoadingMoreCustomers(true);
    try {
      const nextPage = await getDocs(query(
        collection(db, 'users'),
        orderBy('createdAt', 'desc'),
        startAfter(lastCustomerSnapshot),
        limit(100)
      ));
      const nextCustomers = nextPage.docs.map(item => ({ id: item.id, ...item.data() }));
      setCustomers(previous => {
        const existingIds = new Set(previous.map(customer => customer.id));
        return [...previous, ...nextCustomers.filter(customer => !existingIds.has(customer.id))];
      });
      setLastCustomerSnapshot(nextPage.docs[nextPage.docs.length - 1] || lastCustomerSnapshot);
      setHasMoreCustomers(nextPage.size === 100);
    } catch (loadError) {
      console.error('Could not load more users:', loadError);
      Alert.alert('Could not load more users', loadError.message || 'Check admin Firestore permissions.');
    } finally {
      setLoadingMoreCustomers(false);
    }
  };

  const refreshServiceAvailability = async serviceCategoryId => {
    const snapshot = await getDocs(query(collection(db, 'providers'), where('categoryId', '==', serviceCategoryId)));
    const currentProviders = snapshot.docs.map(item => item.data());
    await setDoc(doc(db, 'serviceAvailability', serviceCategoryId), {
      categoryId: serviceCategoryId,
      availableCount: currentProviders.filter(provider => provider.status === 'available').length,
      busyCount: currentProviders.filter(provider => provider.status === 'busy').length,
      totalCount: currentProviders.filter(provider => provider.status !== 'inactive').length,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid
    });
  };

  const runAdminAction = async (label, action) => {
    setWorking(true);
    try {
      await action();
      setError('');
    } catch (actionError) {
      console.error(`${label} failed:`, actionError);
      Alert.alert(`${label} failed`, actionError.message || 'Check your connection and Firebase permissions.');
      return false;
    } finally {
      setWorking(false);
    }
    return true;
  };

  const chooseImage = async setter => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access required', 'Allow photo-library access to select an image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85
      });
      if (!result.canceled) setter(result.assets[0]);
    } catch (pickerError) {
      console.error('Could not open the image picker:', pickerError);
      Alert.alert('Could not open photos', pickerError.message || 'Check photo-library permissions and try again.');
    }
  };

  const createFirestoreImageUrl = async (asset, maxWidth) => {
    const result = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: maxWidth } }],
      { compress: 0.62, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    if (!result.base64) throw new Error('The selected image could not be compressed.');
    const imageUrl = `data:image/jpeg;base64,${result.base64}`;
    if (imageUrl.length > 300000) {
      throw new Error('This image is still too large for free Firestore storage. Choose a smaller or lower-resolution image.');
    }
    return imageUrl;
  };

  const publishGalleryImage = async () => {
    if (!galleryTitle.trim()) return Alert.alert('Title required', 'Enter a short title for this image.');
    if (!galleryAsset) return Alert.alert('Choose an image', 'Select a photo before publishing.');
    if (galleryAsset.fileSize > 15 * 1024 * 1024) return Alert.alert('Image too large', 'Choose an image smaller than 15 MB.');
    setWorking(true);
    try {
      const url = await createFirestoreImageUrl(galleryAsset, 1024);
      await addDoc(collection(db, 'galleryMedia'), {
        categoryId: galleryCategory,
        categoryTitle: GALLERY_CATEGORIES.find(category => category.id === galleryCategory)?.title || galleryCategory,
        title: galleryTitle.trim(),
        description: galleryCaption.trim(),
        type: 'image',
        url,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
      setGalleryTitle('');
      setGalleryCaption('');
      setGalleryAsset(null);
      setError('');
      Alert.alert('Gallery updated', 'This image is now visible in the customer Gallery and all admin accounts.');
    } catch (uploadError) {
      console.error('Gallery image upload failed:', uploadError);
      Alert.alert('Could not publish image', uploadError.message || 'Check Firestore rules and try a smaller image.');
    } finally {
      setWorking(false);
    }
  };

  const savePaymentQr = async () => {
    if (!qrAsset) return Alert.alert('Choose a QR image', 'Select your payment QR image first.');
    if (qrAsset.fileSize > 10 * 1024 * 1024) return Alert.alert('Image too large', 'Choose a QR image smaller than 10 MB.');
    setQrUploadBusy(true);
    try {
      const paymentQrUrl = await createFirestoreImageUrl(qrAsset, 700);
      await setDoc(doc(db, 'appSettings', 'public'), {
        paymentQrUrl,
        paymentQrUpdatedAt: serverTimestamp(),
        paymentQrUpdatedBy: user.email || user.uid
      }, { merge: true });
      setQrAsset(null);
      Alert.alert('Payment QR updated', 'The new QR code is shared with both apps and all admin accounts.');
    } catch (uploadError) {
      console.error('Payment QR upload failed:', uploadError);
      Alert.alert('Could not save QR code', uploadError.message || 'Check Firestore rules and try a smaller image.');
    } finally {
      setQrUploadBusy(false);
    }
  };

  const deleteGalleryImage = image => Alert.alert('Delete gallery image?', `${image.title || 'This image'} will be removed for all customers.`, [
    { text: 'Keep', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => runAdminAction('Delete gallery image', async () => {
      await deleteDoc(doc(db, 'galleryMedia', image.id));
    }) }
  ]);

  const renderGallery = () => (
    <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Publish to customer Gallery</Text>
        <Text style={styles.copy}>Images published here appear in the customer app and are shared across every authorized admin login.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {GALLERY_CATEGORIES.map(category => (
            <TouchableOpacity key={category.id} onPress={() => setGalleryCategory(category.id)} style={[styles.chip, galleryCategory === category.id && styles.chipSelected]}>
              <Text style={[styles.chipText, galleryCategory === category.id && styles.chipTextSelected]}>{category.title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TextInput value={galleryTitle} onChangeText={setGalleryTitle} placeholder="Image title" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={100} />
        <TextInput value={galleryCaption} onChangeText={setGalleryCaption} placeholder="Caption (optional)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={500} />
        <TouchableOpacity style={styles.secondaryButton} onPress={() => chooseImage(setGalleryAsset)}>
          <Text style={styles.secondaryButtonText}>{galleryAsset?.fileName || 'Choose image'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryButton} onPress={publishGalleryImage} disabled={working}>
          <Text style={styles.primaryButtonText}>{working ? 'Uploading…' : 'Publish image'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.sectionHeading}>Published Gallery images</Text>
      {galleryMedia.map(image => (
        <View key={image.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{image.title || 'Gallery image'}</Text>
              <Text style={styles.meta}>{image.categoryTitle || image.categoryId || 'Uncategorized'} · {image.createdBy || 'Admin'}</Text>
            </View>
            <TouchableOpacity style={styles.deleteProviderButton} onPress={() => deleteGalleryImage(image)} accessibilityRole="button" accessibilityLabel={`Delete ${image.title || 'gallery image'}`}>
              <Ionicons name="trash-outline" size={18} color="#be123c" />
            </TouchableOpacity>
          </View>
          {!!image.description && <Text style={styles.copy}>{image.description}</Text>}
        </View>
      ))}
    </>
  );

  const login = async () => {
    if (!email.trim() || !password) {
      setError('Enter your admin email and password.');
      return;
    }
    setWorking(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (loginError) {
      console.error('Admin sign-in failed:', loginError);
      setError(loginError.code === 'auth/operation-not-allowed'
        ? 'Email/Password sign-in is disabled in Firebase. In Firebase Console, open project chotpot-af0bd → Authentication → Sign-in method (or Sign-in providers), enable Email/Password, and save. Then create an admin user under Authentication → Users and sign in again.'
        : loginError.message || 'Admin sign-in failed.');
    } finally {
      setWorking(false);
    }
  };

  useEffect(() => {
    const q = query(collection(db, 'providerLocations'), where('isSharing', '==', true));
    return onSnapshot(q, snapshot => {
      setLiveProviderLocations(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
    }, error => {
      console.error('Could not load live provider locations:', error);
    });
  }, []);

  const addProvider = () => {
    const digits = providerPhone.replace(/\D/g, '');
    const normalizedPhone = providerPhone.replace(/[^\d+]/g, '');
    if (!providerName.trim()) return Alert.alert('Name required', 'Enter the provider name.');
    if (digits.length < 10) return Alert.alert('Phone required', 'Enter a valid provider phone number.');
    const pin = providerPin.trim();
    if (pin && !/^\d{4,8}$/.test(pin)) return Alert.alert('Invalid PIN', 'PIN must be 4 to 8 digits.');
    runAdminAction('Add provider', async () => {
      const ref = await addDoc(collection(db, 'providers'), {
        name: providerName.trim(),
        phone: normalizedPhone,
        categoryId,
        pin,
        status: 'available',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      const phone = digits.length > 10 ? digits.slice(-10) : digits;
      await setDoc(doc(db, 'providerLogins', phone), {
        providerId: ref.id,
        phone,
        name: providerName.trim(),
        active: true,
        updatedAt: serverTimestamp()
      });
      await refreshServiceAvailability(categoryId);
      setProviderName('');
      setProviderPhone('');
      setProviderPin('');
    });
  };

  const syncProviderLogins = () => {
    runAdminAction('Sync provider logins', async () => {
      const snapshot = await getDocs(collection(db, 'providers'));
      let count = 0;
      for (const providerDoc of snapshot.docs) {
        const data = providerDoc.data();
        const digits = String(data.phone || '').replace(/\D/g, '');
        const phone = digits.length > 10 ? digits.slice(-10) : digits;
        if (!phone) continue;
        await setDoc(doc(db, 'providerLogins', phone), {
          providerId: providerDoc.id,
          phone,
          name: data.name || '',
          active: true,
          updatedAt: serverTimestamp()
        }, { merge: true });
        count += 1;
      }
      Alert.alert('Provider logins synced', `${count} provider(s) can now sign in with their phone number.`);
    });
  };

  const syncShopLogins = () => {
    runAdminAction('Sync shop logins', async () => {
      const snapshot = await getDocs(collection(db, 'shops'));
      let count = 0;
      for (const shopDoc of snapshot.docs) {
        const data = shopDoc.data();
        const digits = String(data.phone || '').replace(/\D/g, '');
        const phone = digits.length > 10 ? digits.slice(-10) : digits;
        if (!phone) continue;
        await setDoc(doc(db, 'shopLogins', phone), {
          shopId: shopDoc.id,
          phone,
          name: data.name || '',
          active: data.active !== false,
          updatedAt: serverTimestamp()
        }, { merge: true });
        count += 1;
      }
      Alert.alert('Shop logins synced', `${count} shop(s) can now sign in with their phone number.`);
    });
  };

  const deleteProvider = provider => {
    Alert.alert(
      'Delete provider?',
      `${provider.name} will be removed from the provider list. Existing bookings keep their saved assignment details.`,
      [
        { text: 'Keep provider', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => runAdminAction('Delete provider', async () => {
            await deleteDoc(doc(db, 'providers', provider.id));
            const digits = String(provider.phone || '').replace(/\D/g, '');
            const phone = digits.length > 10 ? digits.slice(-10) : digits;
            if (phone) {
              await deleteDoc(doc(db, 'providerLogins', phone)).catch(() => {});
            }
            await refreshServiceAvailability(provider.categoryId);
          })
        }
      ]
    );
  };

  const setCustomerDisabled = customer => {
    if (customer.historicalOnly) return;
    const disabled = customer.accountDisabled !== true;
    Alert.alert(
      disabled ? 'Disable this account?' : 'Reactivate this account?',
      disabled
        ? `${customer.name || 'This customer'} will be signed out on their next app check and cannot create bookings until reactivated. Existing order history will remain.`
        : `${customer.name || 'This customer'} will be able to sign in and create bookings again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: disabled ? 'Disable account' : 'Reactivate',
          style: disabled ? 'destructive' : 'default',
          onPress: () => runAdminAction(disabled ? 'Disable customer account' : 'Reactivate customer account', () => updateDoc(doc(db, 'users', customer.id), {
            accountDisabled: disabled,
            accountStatus: disabled ? 'disabled' : 'active',
            accountStatusUpdatedAt: serverTimestamp(),
            accountStatusUpdatedBy: user.email || user.uid
          }))
        }
      ]
    );
  };

  const callPhone = async phone => {
    const clean = String(phone || '').trim();
    if (!clean) return Alert.alert('No phone number', 'No phone number available.');
    try {
      await Linking.openURL(`tel:${clean.replace(/[^\d+]/g, '')}`);
    } catch (callError) {
      console.error('Could not open call link:', callError);
      Alert.alert('Could not start call', callError.message || 'Check phone permissions and try again.');
    }
  };

  const normalizePhone = (phone) => {
    const clean = String(phone || '').replace(/\D/g, '');
    if (!clean) return null;
    if (clean.length === 10) return `91${clean}`;
    if (clean.length === 11 && clean.startsWith('0')) return `91${clean.slice(1)}`;
    if (clean.startsWith('91') && clean.length >= 12) return clean;
    return clean.length >= 10 ? clean : null;
  };

  const getWhatsAppMessage = (context, lang = 'en') => {
    const t = (en, bn) => lang === 'bn' ? bn : en;
    const { type, booking, provider, boy, status } = context;
    
    if (type === 'booking') {
      const b = booking;
      const orderId = `#${b.orderNumber || b.id}`;
      const service = b.serviceName || 'Service request';
      
      switch (status) {
        case 'Pending admin confirmation':
          return t(
            `Hello! Your order ${orderId} for ${service} has been received and is pending admin confirmation. We'll update you shortly.`,
            `হ্যালো! আপনার অর্ডার ${orderId} ${service}-এর জন্য পেয়েছি এবং এডমিন যাচাইয়ের জন্য অপেক্ষমান। শীঘ্রই আপডেট দেব।`
          );
        case 'Confirmed':
          return t(
            `Great news! Your order ${orderId} for ${service} has been confirmed by our admin. A provider will be assigned soon.`,
            `খুব ভালো খবর! আপনার অর্ডার ${orderId} ${service}-এর জন্য এডমিন যাচাই করেছেন। শীঘ্রই একজন প্রোভাইডার বরাদ্দ করা হবে।`
          );
        case 'Assigned':
        case 'Boy Assigned':
        case 'Provider Assigned':
        case 'Driver Assigned':
        case 'Ambulance Dispatched':
          const pName = b.assignedProvider?.name || b.partnerName || 'our provider';
          const pPhone = b.assignedProvider?.phone || b.partnerPhone || '';
          return t(
            `Your order ${orderId} for ${service} has been assigned to ${pName}.${pPhone ? ` Contact: ${pPhone}` : ''} They will reach you soon.`,
            `আপনার অর্ডার ${orderId} ${service}-এর জন্য ${pName}-কে বরাদ্দ করা হয়েছে।${pPhone ? ` যোগাযোগ: ${pPhone}` : ''} তিনি শীঘ্রই পৌঁছাবেন।`
          );
        case 'Provider on the way':
        case 'Driver En Route':
        case 'Out for delivery':
          const pName2 = b.assignedProvider?.name || b.partnerName || 'your provider';
          return t(
            `Your order ${orderId}: ${pName2} is on the way!${b.estimatedArrival ? ` Estimated arrival: ${b.estimatedArrival}.` : ''}`,
            `আপনার অর্ডার ${orderId}: ${pName2} পথে আছেন!${b.estimatedArrival ? ` আনুমানিক পৌঁছানোর সময়: ${b.estimatedArrival}.` : ''}`
          );
        case 'Arrived':
          return t(
            `Your provider has arrived for order ${orderId}. Please be ready to receive the service.`,
            `আপনার প্রোভাইডার অর্ডার ${orderId}-এর জন্য পৌঁছেছেন। সার্ভিস পাওয়ার জন্য প্রস্তুত থাকুন।`
          );
        case 'Completed':
        case 'Delivered':
        case 'Trip Completed':
        case 'Patient Admitted / Completed':
          return t(
            `Your order ${orderId} for ${service} has been completed. Thank you for choosing ChotPot!`,
            `আপনার অর্ডার ${orderId} ${service} সম্পন্ন হয়েছে। ChotPot বেছে নেওয়ার জন্য ধন্যবাদ!`
          );
        case 'Cancelled':
          return t(
            `Your order ${orderId} for ${service} has been cancelled.${b.rejectionReason ? ` Reason: ${b.rejectionReason}` : ''} Contact us if you have questions.`,
            `আপনার অর্ডার ${orderId} ${service} বাতিল করা হয়েছে।${b.rejectionReason ? ` কারণ: ${b.rejectionReason}` : ''} প্রশ্ন থাকলে যোগাযোগ করুন।`
          );
        case 'Rejected':
          return t(
            `Unfortunately, your order ${orderId} for ${service} could not be accepted.${b.rejectionReason ? ` Reason: ${b.rejectionReason}` : ''} Please try again or contact support.`,
            `দুঃখিত, আপনার অর্ডার ${orderId} ${service} গ্রহণ করা সম্ভব হয়নি।${b.rejectionReason ? ` কারণ: ${b.rejectionReason}` : ''} আবার চেষ্টা করুন বা সাপোর্টে যোগাযোগ করুন।`
          );
        case 'Delayed':
          return t(
            `Your order ${orderId} for ${service} is delayed. We apologize for the inconvenience. New ETA will be shared soon.`,
            `আপনার অর্ডার ${orderId} ${service} দেরি হয়েছে। অসুবিধার জন্য দুঃখিত। নতুন অনুমানিক সময় শীঘ্র জানাব।`
          );
        default:
          return t(
            `Update for your order ${orderId} (${service}): Status is now ${status}.`,
            `আপনার অর্ডার ${orderId} (${service})-এর আপডেট: এখন স্ট্যাটাস ${status}।`
          );
      }
    }
    
    if (type === 'provider') {
      const p = provider;
      return t(
        `Hi ${p.name}, this is ChotPot Admin. You have a new assignment. Please check the admin panel for details.`,
        `হ্যালো ${p.name}, এটি ChotPot Admin। আপনার একটি নতুন এসাইনমেন্ট আছে। বিস্তারিত জানতে অ্যাডমিন প্যানেল দেখুন।`
      );
    }
    
    if (type === 'boy') {
      return t(
        `Hi ${boy.name}, this is ChotPot Admin. You have a new task. Please check the app for details.`,
        `হ্যালো ${boy.name}, এটি ChotPot Admin। আপনার একটি নতুন কাজ আছে। বিস্তারিত জানতে অ্যাপ দেখুন।`
      );
    }
    
    return 'Hello from ChotPot Admin';
  };

  const whatsappPhone = async (phone, context, lang = 'en') => {
    const wa = normalizePhone(phone);
    if (!wa) return Alert.alert('No phone number', 'No valid phone number available.');
    const message = typeof context === 'string' ? context : getWhatsAppMessage(context, lang);
    try {
      await Linking.openURL(`https://wa.me/${wa}?text=${encodeURIComponent(message)}`);
    } catch (shareError) {
      console.error('Could not open WhatsApp:', shareError);
      Alert.alert('Could not open WhatsApp', shareError.message || 'Check WhatsApp availability and try again.');
    }
  };

  const callProvider = provider => callPhone(provider.phone);

  const addAllTimeBoy = () => {
    const name = boyName.trim();
    const phone = boyPhone.replace(/[^\d+]/g, '');
    if (!name) return Alert.alert('Name required', 'Enter the runner / boy’s name.');
    if (phone.replace(/\D/g, '').length < 10) return Alert.alert('Phone required', 'Enter a valid 10-digit phone number.');
    runAdminAction('Add all-time boy', async () => {
      await addDoc(collection(db, 'allTimeBoys'), {
        name,
        phone,
        vehicle: boyVehicle || 'Bike',
        area: boyArea.trim() || 'All zones',
        status: 'on_duty',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: user.uid
      });
      setBoyName('');
      setBoyPhone('');
      setBoyArea('');
      Alert.alert('Runner Registered', `${name} has been added as an All-Time Boy.`);
    });
  };

  const toggleBoyDuty = boy => {
    const nextStatus = boy.status === 'on_duty' ? 'off_duty' : 'on_duty';
    runAdminAction('Update duty status', () => updateDoc(doc(db, 'allTimeBoys', boy.id), {
      status: nextStatus,
      updatedAt: serverTimestamp()
    }));
  };

  const deleteBoy = boy => {
    Alert.alert('Remove Runner / Boy?', `${boy.name} will be removed from All-Time Boys list.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => runAdminAction('Remove boy', () => deleteDoc(doc(db, 'allTimeBoys', boy.id)))
      }
    ]);
  };

  const resetShopForm = () => {
    setEditingShopId('');
    setShopName('');
    setShopPhone('');
    setShopCategory('');
    setShopArea('');
    setShopAddress('');
    setShopActive(true);
    setShopPin('');
  };

  const saveShop = () => {
    const name = shopName.trim();
    const phone = shopPhone.replace(/[^\d+]/g, '');
    if (!name) return Alert.alert('Name required', 'Enter the shop name.');
    if (phone.replace(/\D/g, '').length < 10) return Alert.alert('Phone required', 'Enter a valid 10-digit phone number.');
    const isEdit = Boolean(editingShopId);
    const payload = {
      name,
      phone,
      category: shopCategory.trim(),
      area: shopArea.trim(),
      address: shopAddress.trim(),
      active: shopActive,
      pin: shopPin.trim(),
      updatedAt: serverTimestamp(),
      updatedBy: user.uid
    };
    runAdminAction(isEdit ? 'Update shop' : 'Add shop', async () => {
      let shopRefId = editingShopId;
      if (isEdit) await updateDoc(doc(db, 'shops', editingShopId), payload);
      else {
        const shopRef = await addDoc(collection(db, 'shops'), { ...payload, createdAt: serverTimestamp(), createdBy: user.uid });
        shopRefId = shopRef.id;
      }
      const digits = phone.replace(/\D/g, '');
      const phoneKey = digits.length > 10 ? digits.slice(-10) : digits;
      await setDoc(doc(db, 'shopLogins', phoneKey), {
        shopId: shopRefId,
        phone: phoneKey,
        name,
        active: shopActive,
        updatedAt: serverTimestamp()
      }, { merge: true });
      resetShopForm();
      Alert.alert(isEdit ? 'Shop updated' : 'Shop added', `${name} has been saved and can sign in with its phone number.`);
    });
  };

  const editShop = shop => {
    setEditingShopId(shop.id);
    setShopName(shop.name || '');
    setShopPhone(shop.phone || '');
    setShopCategory(shop.category || '');
    setShopArea(shop.area || '');
    setShopAddress(shop.address || '');
    setShopActive(shop.active !== false);
    setShopPin(shop.pin || '');
  };

  const toggleShopActive = shop => {
    runAdminAction('Update shop status', () => updateDoc(doc(db, 'shops', shop.id), {
      active: shop.active === false,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid
    }));
  };

  const deleteShop = shop => {
    Alert.alert('Remove shop?', `${shop.name} will be removed from the local shop directory.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => runAdminAction('Remove shop', async () => {
          await deleteDoc(doc(db, 'shops', shop.id));
          if (editingShopId === shop.id) resetShopForm();
        })
      }
    ]);
  };

  const grantUserPlan = (customer, type) => {
    const now = new Date();
    const dayKey = getISTDayKey(now);
    const expiry = new Date(now);
    if (type === 'daily') {
      const eod = endOfISTDay(now);
      expiry.setTime(eod.getTime());
    } else {
      expiry.setDate(expiry.getDate() + 30);
    }
    runAdminAction(`Grant ${type === 'daily' ? '1-day' : '30-day'} pass`, async () => {
      await updateDoc(doc(db, 'users', customer.id), {
        activeBookingPlan: {
          type,
          expiresAt: Timestamp.fromDate(expiry),
          usageDayKey: dayKey,
          usageCount: 0,
          usageWindowStartedAt: Timestamp.fromDate(now)
        },
        updatedAt: serverTimestamp()
      });
      Alert.alert('Plan Activated', `${type === 'daily' ? '1-Day Pass (₹11)' : '30-Day Pass (₹99)'} granted to ${customer.name || 'user'}.`);
    });
  };

  const resetCustomerFreeTrials = customer => {
    runAdminAction('Reset 3 Free Bookings', async () => {
      await updateDoc(doc(db, 'users', customer.id), {
        freeBookingsLeft: 3,
        updatedAt: serverTimestamp()
      });
      Alert.alert('Quota Reset', `3 free bookings quota reset for ${customer.name || 'user'}.`);
    });
  };

  const cancelUserPlan = customer => {
    Alert.alert('Cancel subscription pass?', `Remove the active subscription for ${customer.name || 'user'}?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Pass',
        style: 'destructive',
        onPress: () => runAdminAction('Cancel pass', () => updateDoc(doc(db, 'users', customer.id), {
          activeBookingPlan: null,
          updatedAt: serverTimestamp()
        }))
      }
    ]);
  };

  const getOrderLocation = booking => {
    const hasSharedLocation = Boolean(booking.liveLocation);
    const location = hasSharedLocation
      ? booking.liveLocation
      : booking.serviceLocation;
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;
    return {
      latitude,
      longitude,
      shared: hasSharedLocation,
      live: booking.locationSharingEnabled === true
        && hasSharedLocation
        && Date.now() - (getDate(location.updatedAt || booking.locationSharingUpdatedAt)?.getTime() || 0) <= 90000,
      accuracyMeters: location.accuracyMeters,
      updatedAt: location.updatedAt || booking.locationSharingUpdatedAt || location.capturedAt
    };
  };

  const openOrderLocation = async booking => {
    const location = getOrderLocation(booking);
    if (!location) return Alert.alert('Location unavailable', 'This order does not have valid saved location coordinates.');
    const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
    try {
      await Linking.openURL(url);
    } catch (locationError) {
      console.error('Could not open booking location in Maps:', locationError);
      Alert.alert('Could not open map', locationError.message || 'Check that a maps app or browser is available.');
    }
  };

  const saveOrderImage = async entry => {
    const uri = entry?.uri;
    if (!uri) return;
    if (!entry.loadable) {
      return Alert.alert(
        'Photo not available here',
        'This image was saved as a local path on the customer’s phone, so it cannot be downloaded from this device.'
      );
    }
    setSavingImage(true);
    let savedFile = null;
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      setMediaLibraryPermission(permission.granted);
      if (!permission.granted) {
        Alert.alert('Photo access required', 'Allow photo-library access to save this image.');
        return;
      }
      const safeName = String(entry.fileName || 'order-image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const data = splitImageDataUri(uri);
      if (data) {
        const file = new FileSystem.File(FileSystem.Paths.cache, `${Date.now()}-${safeName}`);
        file.create();
        await file.write(data.base64, { encoding: FileSystem.EncodingType.Base64 });
        savedFile = file;
      } else {
        savedFile = await FileSystem.File.downloadFileAsync(
          uri,
          new FileSystem.File(FileSystem.Paths.cache, `${Date.now()}-${safeName}`),
          { idempotent: true }
        );
      }
      await MediaLibrary.Asset.create(savedFile.uri);
      Alert.alert('Image saved', 'The image is now in your phone’s gallery.');
    } catch (saveError) {
      console.error('Could not save order image:', saveError);
      Alert.alert('Could not save image', saveError.message || 'Check permissions and try again.');
    } finally {
      setSavingImage(false);
      if (savedFile) {
        try { savedFile.delete(); } catch (_) {}
      }
    }
  };

  const shareOrderLocationToProvider = async booking => {
    const location = getOrderLocation(booking);
    if (!location) return Alert.alert('Location unavailable', 'This order does not have valid saved location coordinates.');
    const phone = String(booking.partnerPhone || booking.assignedProvider?.phone || '').replace(/\D/g, '');
    if (!phone) return Alert.alert('Provider phone unavailable', 'Assign a provider with a saved phone number before sharing this location.');
    const whatsappPhone = phone.length === 10 ? `91${phone}` : phone.startsWith('0') && phone.length === 11 ? `91${phone.slice(1)}` : phone;
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
    const locationLabel = location.live
      ? 'Latest live location'
      : location.shared ? 'Last known shared location' : 'Service location saved with booking';
    const message = `${locationLabel} for ${booking.serviceName || 'service'} #${booking.orderNumber || booking.id}: ${mapUrl}${location.updatedAt ? `\nLast update: ${formatAdminValue(location.updatedAt)}` : ''}\nThis WhatsApp map pin is a snapshot, not a continuously updating live link.`;
    try {
      await Linking.openURL(`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`);
    } catch (shareError) {
      console.error('Could not open WhatsApp location share:', shareError);
      Alert.alert('Could not open WhatsApp', shareError.message || 'Check WhatsApp availability and try again.');
    }
  };

  const chooseOrderProvider = (booking, provider) => {
    setOrderDrafts(previous => ({
      ...previous,
      [booking.id]: {
        ...(previous[booking.id] || {}),
        status: 'Assigned',
        providerId: provider.id,
        providerName: provider.name,
        providerPhone: provider.phone
      }
    }));
    setProviderModalBookingId('');
    setProviderModalManualEntry(false);
  };

  const assignShopToOrder = (booking, shop) => {
    setShopModalBookingId('');
    if (booking.shopId === shop.id) return;
    const reassignment = Boolean(booking.shopId) && booking.shopId !== shop.id;
    runAdminAction(reassignment ? 'Reassign shop' : 'Assign shop', async () => {
      await updateDoc(doc(db, 'bookings', booking.id), {
        shopId: shop.id,
        shopName: shop.name || '',
        shopStatus: 'new',
        shopProgress: [],
        shopItemAvailability: {},
        ...(reassignment ? { shopReassignedAt: serverTimestamp(), shopReassignedBy: user.uid } : {}),
        updatedAt: serverTimestamp()
      });
      Alert.alert(reassignment ? 'Shop reassigned' : 'Shop assigned', `${shop.name || 'Shop'} will now receive this order.`);
    });
  };

  const clearShopAssignment = booking => {
    setShopModalBookingId('');
    Alert.alert('Remove shop assignment?', 'The shop will no longer see this order. Progress and item availability will be cleared.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => runAdminAction('Remove shop assignment', () => updateDoc(doc(db, 'bookings', booking.id), {
          shopId: null,
          shopName: null,
          shopStatus: null,
          shopProgress: [],
          shopItemAvailability: {},
          updatedAt: serverTimestamp()
        }))
      }
    ]);
  };

  const createProviderForOrder = booking => {
    const name = newAssignedProviderName.trim();
    const phone = newAssignedProviderPhone.replace(/[^\d+]/g, '');
    if (!name) return Alert.alert('Name required', 'Enter the new provider’s name.');
    if (phone.replace(/\D/g, '').length < 10) return Alert.alert('Phone required', 'Enter a valid phone number.');
    const serviceCategoryId = booking.availabilityId || booking.formId;
    runAdminAction('Add provider and assign', async () => {
      const providerRef = await addDoc(collection(db, 'providers'), {
        name,
        phone,
        categoryId: serviceCategoryId,
        status: 'available',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: user.uid
      });
      await refreshServiceAvailability(serviceCategoryId);
      setOrderDrafts(previous => ({
        ...previous,
        [booking.id]: {
          ...(previous[booking.id] || {}),
          status: 'Assigned',
          providerId: providerRef.id,
          providerName: name,
          providerPhone: phone
        }
      }));
      setNewAssignedProviderName('');
      setNewAssignedProviderPhone('');
      setProviderModalManualEntry(false);
      setProviderModalBookingId('');
    });
  };

  const saveOrderUpdate = booking => {
    const draft = orderDrafts[booking.id] || {};
    const status = draft.status || booking.status;
    const allowedStates = getOrderStatesForBooking(booking);
    if (!allowedStates.includes(status)) {
      return Alert.alert('Invalid status', `"${status}" is not a valid status for this service type. Choose one from the status chips.`);
    }
    if (status === booking.status && !draft.providerName && !draft.providerPhone &&
        !draft.estimatedArrival && !draft.rejectionReason && !draft.actualDuration &&
        !draft.paymentAmount && !draft.paymentTransactionId && !draft.quoteAmount &&
        !draft.customerBehavior && !draft.providerFeedback) {
      return Alert.alert('No changes', 'No changes were made to this booking.');
    }
    const providerNameValue = (draft.providerName ?? booking.partnerName ?? '').trim();
    const providerPhoneValue = (draft.providerPhone ?? booking.partnerPhone ?? '').trim();
    const estimatedArrival = (draft.estimatedArrival ?? booking.estimatedArrival ?? '').trim();
    const rejectionReason = (draft.rejectionReason ?? booking.rejectionReason ?? '').trim();
    const actualDuration = (draft.actualDuration ?? booking.actualDuration ?? '').trim();
    const customerBehavior = (draft.customerBehavior ?? booking.customerBehavior ?? '').trim();
    const providerFeedback = (draft.providerFeedback ?? booking.providerFeedback ?? '').trim();
    const rawAmount = (draft.paymentAmount ?? String(booking.paymentAmount ?? '')).trim();
    const paymentAmount = rawAmount ? Number(rawAmount) : null;
    const rawQuote = (draft.quoteAmount ?? String(booking.totalAmount ?? '')).trim();
    const quoteAmount = rawQuote ? Number(rawQuote) : null;
    const paymentTransactionId = (draft.paymentTransactionId ?? booking.paymentTransactionId ?? '').trim();

    const isAssigned = ['Assigned', 'Boy Assigned', 'Driver Assigned', 'Provider Assigned', 'Ambulance Dispatched'].includes(status);
    const isEnRoute = ['Provider on the way', 'Driver En Route', 'Out for delivery'].includes(status);
    const isCompleted = ['Completed', 'Delivered', 'Trip Completed', 'Patient Admitted / Completed'].includes(status);
    const isConfirmed = ['Confirmed', 'Order Accepted', 'Booking Confirmed', 'Emergency Call Received'].includes(status);
    const isTerminal = TERMINAL_STATES.has(status);

    if (isAssigned && !draft.providerId && !providerNameValue) {
      return Alert.alert('Provider required', 'Select an existing provider, all-time boy, or add one using “Not in the list”.');
    }
    if (isEnRoute && !estimatedArrival) {
      return Alert.alert('Arrival estimate required', 'Enter the ETA shown to the customer, such as 20–30 minutes.');
    }
    if (['Cancelled', 'Rejected'].includes(status) && !rejectionReason) {
      return Alert.alert('Reason required', 'Enter the reason shown to the customer.');
    }
    if (paymentAmount != null && (!Number.isFinite(paymentAmount) || paymentAmount < 0 || paymentAmount > 1000000)) {
      return Alert.alert('Invalid amount', 'Enter a payment amount from ₹0 to ₹10,00,000.');
    }
    if (isConfirmed && (!rawQuote || !Number.isFinite(quoteAmount) || quoteAmount < 0 || quoteAmount > 1000000)) {
      return Alert.alert('Quote required', 'Enter an estimated service amount from ₹0 to ₹10,00,000.');
    }
    if (paymentTransactionId.length > 80) return Alert.alert('Transaction ID too long', 'Use 80 characters or fewer.');

    return runAdminAction('Save order update', async () => {
      await runTransaction(db, async transaction => {
        const bookingRef = doc(db, 'bookings', booking.id);
        const bookingSnapshot = await transaction.get(bookingRef);
        if (!bookingSnapshot.exists()) throw new Error('Booking no longer exists.');
        const currentBooking = bookingSnapshot.data();
        if (currentBooking.platformFeeStatus === 'required' &&
          (isAssigned || isEnRoute || isCompleted || ['Arrived', 'In progress'].includes(status))) {
          const paymentSnapshot = await transaction.get(doc(db, 'paymentRequests', `${currentBooking.userId}_${booking.id}`));
          if (!paymentSnapshot.exists() || paymentSnapshot.data().status !== 'approved') {
            throw new Error('Approve this booking’s platform payment before assigning a provider.');
          }
        }
        let providerSnapshot = null;
        let providerRef = null;
        if (isAssigned && draft.providerId) {
          providerRef = doc(db, 'providers', draft.providerId);
          providerSnapshot = await transaction.get(providerRef);
        }
        const terminal = isTerminal;
        const lockRef = currentBooking.userId ? doc(db, 'userActiveBookingLocks', currentBooking.userId) : null;
        const lockSnapshot = terminal && lockRef ? await transaction.get(lockRef) : null;
        const assignedProviderId = currentBooking.assignedProvider?.id;
        const assignedProviderRef = terminal && assignedProviderId
          ? doc(db, 'providers', assignedProviderId)
          : null;
        const assignedProviderSnapshot = assignedProviderRef
          ? await transaction.get(assignedProviderRef)
          : null;
        const nextBooking = {
          status,
          statusHistory: [
            ...(Array.isArray(currentBooking.statusHistory) ? currentBooking.statusHistory : [{
              status: currentBooking.status || 'Request received',
              changedAt: getDate(currentBooking.createdAtServer) || Timestamp.now(),
              changedBy: 'Historical record'
            }]),
            ...(status !== currentBooking.status ? [{
              status,
              changedAt: Timestamp.now(),
              changedBy: user.email || user.uid
            }] : [])
          ],
          ...(status === 'Cancelled' || status === 'Rejected' ? { assignmentStatus: 'cancelled', rejectionReason } : {}),
          ...(isConfirmed ? {
            assignmentStatus: 'confirmed',
            ...(quoteAmount != null ? { totalAmount: quoteAmount, priceStatus: 'Quoted' } : {})
          } : {}),
          ...(isAssigned ? {
            assignmentStatus: 'assigned',
            partnerName: providerNameValue,
            partnerPhone: providerPhoneValue,
            assignedProvider: { id: draft.providerId || null, name: providerNameValue, phone: providerPhoneValue, categoryId: currentBooking.availabilityId || currentBooking.formId }
          } : {}),
          ...(isEnRoute ? { assignmentStatus: 'en_route', estimatedArrival } : {}),
          ...(status === 'Arrived' || status === 'Arrived at pickup location' ? { assignmentStatus: 'arrived' } : {}),
          ...(['In progress', 'Shopping in progress', 'Trip Started', 'Work in progress'].includes(status) ? { assignmentStatus: 'in_progress' } : {}),
          ...(isCompleted ? {
            assignmentStatus: 'completed',
            actualDuration: actualDuration || 'Completed',
            customerBehavior: customerBehavior || 'Good',
            providerFeedback: providerFeedback || 'Service completed successfully',
            paymentAmount,
            paymentTransactionId: paymentTransactionId || null,
            paymentRecordedAt: paymentTransactionId ? serverTimestamp() : null
          } : {}),
          ...(terminal ? {
            locationSharingEnabled: false,
            locationSharingStoppedAt: serverTimestamp()
          } : {}),
          updatedAt: serverTimestamp()
        };

        const isEligibleFreeBooking = currentBooking.freeQuotaConsumptionPolicyVersion === 2 &&
          currentBooking.platformFeeStatus === 'free' && currentBooking.quotaExempt !== true;
        const consumesQuota = isCompleted && isEligibleFreeBooking && currentBooking.freeQuotaConsumed !== true;
        const restoresQuota = ['Cancelled', 'Rejected'].includes(status) && currentBooking.freeQuotaConsumed === true;
        const restoresPlanQuota = ['Cancelled', 'Rejected'].includes(status) &&
          currentBooking.planQuotaConsumed === true && currentBooking.planUsageDayKey;

        if (consumesQuota || restoresQuota || restoresPlanQuota) {
          if (!currentBooking.userId) throw new Error('Booking does not have a customer account ID.');
          const userRef = doc(db, 'users', currentBooking.userId);
          const userSnapshot = await transaction.get(userRef);
          if (!userSnapshot.exists()) throw new Error('Customer profile not found; quota was not changed.');
          const profile = userSnapshot.data();
          const quota = getQuotaState(profile);
          const profileUpdate = { updatedAt: serverTimestamp() };
          if (consumesQuota || restoresQuota) {
            let freeBookingsLeft = quota.freeBookingsLeft;
            if (consumesQuota) {
              freeBookingsLeft = Math.max(0, freeBookingsLeft - 1);
              nextBooking.freeQuotaConsumed = true;
              nextBooking.freeQuotaConsumedCycleNumber = quota.cycleNumber;
              nextBooking.freeQuotaConsumedAt = serverTimestamp();
            } else {
              if (currentBooking.freeQuotaConsumedCycleNumber === quota.cycleNumber) {
                freeBookingsLeft = Math.min(3, freeBookingsLeft + 1);
              }
              nextBooking.freeQuotaConsumed = false;
              nextBooking.freeQuotaRestoredAt = serverTimestamp();
            }
            Object.assign(profileUpdate, {
              freeBookingsLeft,
              freeQuotaCycleNumber: quota.cycleNumber
            });
          }
          if (restoresPlanQuota) {
            const activePlan = profile.activeBookingPlan;
            if (activePlan && activePlan.usageDayKey === currentBooking.planUsageDayKey) {
              profileUpdate.activeBookingPlan = {
                ...activePlan,
                usageCount: Math.max(0, Number(activePlan.usageCount || 0) - 1)
              };
              nextBooking.planQuotaConsumed = false;
              nextBooking.planQuotaRestoredAt = serverTimestamp();
            }
          }
          transaction.update(userRef, profileUpdate);
        }
        transaction.update(bookingRef, nextBooking);
        if (providerRef && providerSnapshot?.exists() && providerSnapshot.data().status === 'available') {
          transaction.update(providerRef, { status: 'busy', updatedAt: serverTimestamp() });
        }
        if (lockSnapshot?.exists() && lockSnapshot.data().bookingId === booking.id) {
          transaction.delete(lockRef);
        }
        if (assignedProviderSnapshot?.exists() && assignedProviderSnapshot.data().status === 'busy') {
          transaction.update(assignedProviderRef, { status: 'available', updatedAt: serverTimestamp() });
        }
      });
      if (draft.providerId && isAssigned) {
        await refreshServiceAvailability(booking.availabilityId || booking.formId);
      }
      if (isTerminal && booking.assignedProvider?.id) {
        await refreshServiceAvailability(booking.availabilityId || booking.formId);
      }
    });
  };

  const changeProviderStatus = (provider, status) => runAdminAction('Update provider', async () => {
    await updateDoc(doc(db, 'providers', provider.id), { status, updatedAt: serverTimestamp() });
    await refreshServiceAvailability(provider.categoryId);
  });

  const handleProviderStatusChange = async (provider, status) => {
    if (working || statusSavingId) return;
    setStatusSavingId(provider.id);
    try {
      await changeProviderStatus(provider, status);
    } finally {
      setStatusSavingId('');
    }
  };

  const resetProviderFilters = () => {
    setProviderSearch('');
    setProviderStatusFilter('all');
    setProviderCategoryFilter('all');
    setProviderSort('name');
  };

  const resetBoyFilters = () => {
    setBoySearch('');
    setBoyStatusFilter('all');
    setBoyAreaFilter('all');
    setBoySort('name');
  };

  const resetOrderFilters = () => {
    setOrderSearch('');
    setOrderStatusFilter('all');
    setOrderCategoryFilter('all');
    setOrderSort('newest');
  };

  const resetCustomerFilters = () => {
    setCustomerStatusFilter('all');
    setCustomerSort('name');
  };

  const copyOrderLocation = async () => {
    const location = orderDetailsBooking?.serviceLocation;
    if (!location) return;
    const lines = [
      location.address ? `Address: ${location.address}` : null,
      location.latitude != null ? `Latitude: ${location.latitude}` : null,
      location.longitude != null ? `Longitude: ${location.longitude}` : null,
      location.distanceFromJhargramKm != null ? `Distance from Jhargram: ${location.distanceFromJhargramKm} km` : null
    ].filter(Boolean);
    if (!lines.length) return;
    try {
      await Clipboard.setStringAsync(lines.join('\n'));
      setLocationCopied(true);
      setTimeout(() => setLocationCopied(false), 1600);
    } catch (copyError) {
      console.error('Could not copy order location:', copyError);
      Alert.alert('Could not copy location', copyError.message || 'Check clipboard access and try again.');
    }
  };

  const saveServiceSettings = () => {
    const start = Number(startHour);
    const end = Number(endHour);
    if (!timeLabel.trim()) return Alert.alert('Time label required', 'Enter the hours to display on the customer home card.');
    if (!Number.isInteger(start) || start < 0 || start > 23) return Alert.alert('Invalid start hour', 'Use a whole hour from 0 to 23.');
    if (!Number.isInteger(end) || end < 1 || end > 24 || end <= start) return Alert.alert('Invalid end hour', 'Use a whole hour from 1 to 24, later than the start hour.');
    runAdminAction('Save service settings', () => setDoc(doc(db, 'serviceCatalog', categoryId), {
      categoryId,
      timeLabel: timeLabel.trim(),
      startHour: start,
      endHour: end,
      visible: serviceVisible,
      updatedBy: user.email || user.uid,
      updatedAt: serverTimestamp()
    }, { merge: true }));
  };

  const saveExpressCard = () => runAdminAction('Save express card', async () => {
    await setDoc(doc(db, 'appSettings', 'expressCard'), {
      badgeEn: String(expressCardForm.badgeEn || '').trim(),
      badgeBn: String(expressCardForm.badgeBn || '').trim(),
      titleEn: String(expressCardForm.titleEn || '').trim(),
      titleBn: String(expressCardForm.titleBn || '').trim(),
      subtitleEn: String(expressCardForm.subtitleEn || '').trim(),
      subtitleBn: String(expressCardForm.subtitleBn || '').trim(),
      isActive: expressCardForm.isActive !== false,
      targetServiceId: String(expressCardForm.targetServiceId || '').trim(),
      updatedAt: serverTimestamp(),
      updatedBy: user.email || user.uid
    }, { merge: true });
    Alert.alert('Card saved', 'The express card is now live on the customer Home screen.');
  });

  const savePricingRules = () => {
    const baseFare = safeNumeric(pricingRules.baseFare, null);
    const freeKm = safeNumeric(pricingRules.freeKm, null);
    const rate = safeNumeric(pricingRules.over2KmRate, null);
    const nightPercent = safeNumeric(pricingRules.nightHikePercent, null);
    const rainPercent = safeNumeric(pricingRules.rainHikePercent, null);
    if ([baseFare, freeKm, rate, nightPercent, rainPercent].some(value => value == null || value < 0)) {
      return Alert.alert('Invalid pricing rules', 'Enter valid non-negative numbers for every amount, distance and hike percentage.');
    }
    return runAdminAction('Save pricing rules', async () => {
      await setDoc(doc(db, 'appSettings', 'pricing'), {
        baseFare,
        freeKm,
        over2KmRate: rate,
        nightMode: pricingRules.nightMode === true,
        nightHikePercent: nightPercent,
        rainMode: pricingRules.rainMode === true,
        rainHikePercent: rainPercent,
        updatedAt: serverTimestamp(),
        updatedBy: user.email || user.uid
      }, { merge: true });
      Alert.alert('Pricing rules saved', 'Suggested prices in Orders now use these rates and hike settings.');
    });
  };

  const replyToReview = review => {
    const response = (replyDrafts[review.id] || '').trim();
    if (!response) return Alert.alert('Reply required', 'Write a response before saving.');
    runAdminAction('Save review reply', () => updateDoc(doc(db, 'reviews', review.id), {
      adminResponse: response,
      adminResponseBy: user.email || user.uid,
      adminResponseAt: serverTimestamp()
    })).then(saved => {
      if (saved) {
        setReplyDrafts(previous => ({ ...previous, [review.id]: '' }));
        setOpenReviewReplyId('');
      }
    });
  };

  const updatePayment = (payment, status) => runAdminAction('Review payment', () => runTransaction(db, async transaction => {
    const paymentRef = doc(db, 'paymentRequests', payment.id);
    const paymentSnapshot = await transaction.get(paymentRef);
    if (!paymentSnapshot.exists()) throw new Error('Payment request no longer exists.');
    const currentPayment = paymentSnapshot.data();
    const hasBooking = Boolean(currentPayment.bookingId);

    if (status !== 'approved') {
      transaction.update(paymentRef, {
        status,
        reviewedBy: user.email || user.uid,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      if (hasBooking) {
        const bookingRef = doc(db, 'bookings', currentPayment.bookingId);
        const bookingSnapshot = await transaction.get(bookingRef);
        if (bookingSnapshot.exists()) {
          const booking = bookingSnapshot.data();
          transaction.update(bookingRef, {
            statusHistory: [
              ...(Array.isArray(booking.statusHistory) ? booking.statusHistory : [{
                status: booking.status || 'Request received',
                changedAt: getDate(booking.createdAtServer) || Timestamp.now(),
                changedBy: 'Historical record'
              }]),
              {
                status: `Platform payment ${status}`,
                changedAt: Timestamp.now(),
                changedBy: user.email || user.uid,
                transactionId: currentPayment.transactionId || ''
              }
            ],
            updatedAt: serverTimestamp()
          });
        }
      }
      return;
    }

    if (currentPayment.status === 'approved') return;
    if (currentPayment.status === 'refunded') throw new Error('A refunded payment cannot be approved again.');

    const userRef = doc(db, 'users', currentPayment.userId);
    const userSnapshot = await transaction.get(userRef);
    if (!userSnapshot.exists()) throw new Error('The customer profile for this payment could not be found.');

    let bookingRef = null;
    let bookingSnapshot = null;
    if (hasBooking) {
      bookingRef = doc(db, 'bookings', currentPayment.bookingId);
      bookingSnapshot = await transaction.get(bookingRef);
      if (!bookingSnapshot.exists()) throw new Error('The booking for this payment could not be found.');
      if (TERMINAL_STATES.has(bookingSnapshot.data().status)) {
        throw new Error('The booking is already closed. Do not approve a payment for it; handle any refund separately.');
      }
    }

    const legacyFee = !currentPayment.planType && Number(currentPayment.amount) === 9;
    const planType = ['daily', 'monthly'].includes(currentPayment.planType) ? currentPayment.planType : 'per_booking';
    const expectedAmount = legacyFee ? 9 : planType === 'monthly' ? 99 : planType === 'daily' ? 11 : 3;
    if (Number(currentPayment.amount) !== expectedAmount) {
      throw new Error(`The payment amount (₹${currentPayment.amount}) does not match expected ₹${expectedAmount} for ${planType}.`);
    }

    transaction.update(paymentRef, {
      status,
      reviewedBy: user.email || user.uid,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const now = new Date();
    const dayKey = getISTDayKey(now);

    if (hasBooking && bookingRef && bookingSnapshot) {
      transaction.update(bookingRef, {
        platformFeeStatus: planType === 'per_booking' ? 'paid' : 'subscription',
        platformFeeAmount: Number(currentPayment.amount),
        platformPaymentPlan: planType,
        ...(planType !== 'per_booking' ? {
          bookingPlanType: planType,
          planUsageDayKey: dayKey,
          planQuotaConsumed: true
        } : {}),
        statusHistory: [
          ...(Array.isArray(bookingSnapshot.data().statusHistory) ? bookingSnapshot.data().statusHistory : [{
            status: bookingSnapshot.data().status || 'Request received',
            changedAt: getDate(bookingSnapshot.data().createdAtServer) || Timestamp.now(),
            changedBy: 'Historical record'
          }]),
          {
            status: `Platform payment approved`,
            changedAt: Timestamp.now(),
            changedBy: user.email || user.uid
          }
        ],
        status: 'Pending admin confirmation',
        updatedAt: serverTimestamp()
      });
    }

    if (planType !== 'per_booking') {
      const expiry = new Date(now);
      if (planType === 'daily') expiry.setTime(endOfISTDay(now).getTime());
      else expiry.setDate(expiry.getDate() + 30);
      transaction.update(userRef, {
        activeBookingPlan: {
          type: planType,
          expiresAt: Timestamp.fromDate(expiry),
          usageDayKey: dayKey,
          usageCount: hasBooking ? 1 : 0,
          usageWindowStartedAt: Timestamp.fromDate(now),
          lastBookingId: currentPayment.bookingId || null
        },
        updatedAt: serverTimestamp()
      });
    }
  }));

  const logout = async () => {
    try {
      await removeAdminNotificationToken(user?.uid);
    } catch (notificationError) {
      console.error('Could not remove the admin notification token:', notificationError);
      Alert.alert('Could not disable admin notifications', notificationError.message || 'The account will still be signed out.');
    }
    try {
      await signOut(auth);
    } catch (signOutError) {
      console.error('Admin sign-out failed:', signOutError);
      Alert.alert('Could not sign out', signOutError.message || 'Try again.');
    }
  };

  const renderTabs = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabContent}>
      {[
        ['dashboard', 'dashboard', 'grid-outline'],
        ['users', 'users', 'people-circle-outline'],
        ['orders', 'orders', 'receipt-outline'],
        ['providers', 'providers', 'people-outline'],
        ['boys', 'boys', 'body-outline'],
        ['services', 'services', 'construct-outline'],
        ['shops', 'shops', 'storefront-outline'],
        ['payments', 'payments', 'card-outline'],
        ['gallery', 'gallery', 'images-outline'],
        ['reviews', 'reviews', 'star-outline']
      ].map(([value, labelKey, icon]) => (
        <TouchableOpacity key={value} onPress={() => setTab(value)} style={[styles.tab, tab === value && styles.tabActive]}>
          <View style={[styles.tabIconWrap, tab === value && styles.tabIconWrapActive]}>
            <Ionicons name={icon} size={19} color={tab === value ? '#047857' : '#64748b'} />
          </View>
          <Text style={[styles.tabText, tab === value && styles.tabTextActive]}>{language === 'bn' ? t(labelKey) : labelKey.charAt(0).toUpperCase() + labelKey.slice(1)}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderOrders = () => {
    const hasOrderFilters = Boolean(orderSearch.trim()) ||
      orderStatusFilter !== 'all' ||
      orderCategoryFilter !== 'all' ||
      orderSort !== 'newest';

    const renderOrderCard = booking => {
    const key = booking.availabilityId || booking.formId;
    const candidates = availableProviders.filter(provider => provider.categoryId === key);
    const expanded = openBookingId === booking.id;
    const draft = orderDrafts[booking.id] || {};
    const selectedStatus = draft.status || booking.status;
    const customerLocation = getOrderLocation(booking);
    const orderStates = getOrderStatesForBooking(booking);
    const isAssignedStatus = ['Assigned', 'Boy Assigned', 'Driver Assigned', 'Provider Assigned', 'Ambulance Dispatched'].includes(selectedStatus);
    const isEnRouteStatus = ['Provider on the way', 'Driver En Route', 'Out for delivery'].includes(selectedStatus);
    const isCompletedStatus = ['Completed', 'Delivered', 'Trip Completed', 'Patient Admitted / Completed'].includes(selectedStatus);
    const isConfirmedStatus = ['Confirmed', 'Order Accepted', 'Booking Confirmed', 'Emergency Call Received'].includes(selectedStatus);
    const setDraft = (field, value) => setOrderDrafts(previous => ({
      ...previous,
      [booking.id]: { ...(previous[booking.id] || {}), [field]: value }
    }));
    const statusColor = STATUS_COLORS[booking.status];
    const distanceKm = getBookingDistanceKm(booking);
    const suggestion = calculateSuggestedPrice(distanceKm, pricingRules);
    return (
      <View key={booking.id} style={[styles.orderCard, booking.id === focusedBookingId && styles.focusedCard]}>
        <TouchableOpacity onPress={() => setOpenBookingId(expanded ? '' : booking.id)} accessibilityRole="button" accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} order ${booking.orderNumber || booking.id}`}>
          <View style={styles.orderCardHeader}>
            <View style={[styles.orderServiceIcon, { backgroundColor: statusColor?.backgroundColor || '#ecfdf5' }]}>
              <Ionicons name="receipt-outline" size={18} color={statusColor?.color || '#047857'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{booking.serviceName || 'Service request'}</Text>
              <Text style={styles.meta}>#{booking.orderNumber || booking.id} · {booking.userName || 'Customer'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={[styles.badge, statusColor && { backgroundColor: statusColor.backgroundColor, color: statusColor.color }]}>{booking.status}</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color="#047857" />
            </View>
          </View>
        </TouchableOpacity>
{expanded && <>
            <View style={styles.orderQuickActions}>
              {!!booking.userPhone && (
                <TouchableOpacity style={styles.orderQuickBtn} onPress={() => callPhone(booking.userPhone)}>
                  <Ionicons name="call-outline" size={14} color="#047857" />
                  <Text style={styles.orderQuickBtnText}>Call</Text>
                </TouchableOpacity>
              )}
{!!booking.userPhone && (
                <TouchableOpacity style={styles.orderQuickBtn} onPress={() => whatsappPhone(booking.userPhone, { type: 'booking', booking, status: booking.status }, language)}>
                  <Ionicons name="logo-whatsapp" size={14} color="#047857" />
                  <Text style={styles.orderQuickBtnText}>WhatsApp</Text>
                </TouchableOpacity>
              )}
              {!!customerLocation && (
                <TouchableOpacity style={styles.orderQuickBtn} onPress={() => openOrderLocation(booking)}>
                  <Ionicons name="map-outline" size={14} color="#047857" />
                  <Text style={styles.orderQuickBtnText}>Map</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.orderQuickBtn} onPress={() => setOrderDetailsBooking(booking)}>
                <Ionicons name="list-outline" size={14} color="#047857" />
                <Text style={styles.orderQuickBtnText}>Order Details &amp; Photos</Text>
              </TouchableOpacity>
            </View>
          <Text style={styles.meta}>{booking.userPhone || ''}</Text>
          {!!booking.workScope && <Text style={styles.copy}>{booking.workScope}</Text>}
          {!!booking.userAddress && <Text style={styles.copy}>Address: {booking.userAddress}</Text>}
          {!!customerLocation && <>
            <Text style={styles.locationSharingStatus}>
              {customerLocation.live
                ? '🟢 Live customer location'
                : customerLocation.shared ? '🟡 Last known shared location' : '📍 Saved service location'}
            </Text>
            <Text style={styles.meta}>
              {customerLocation.latitude.toFixed(5)}, {customerLocation.longitude.toFixed(5)}
              {customerLocation.accuracyMeters != null ? ` · ±${Math.round(customerLocation.accuracyMeters)} m` : ''}
              {customerLocation.updatedAt ? ` · ${formatAdminValue(customerLocation.updatedAt)}` : ''}
            </Text>
            <View style={styles.locationActionRow}>
              <TouchableOpacity style={styles.locationActionButton} onPress={() => openOrderLocation(booking)}>
                <Ionicons name="map-outline" size={16} color="#047857" />
                <Text style={styles.locationActionText}>Open Google Maps</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.locationActionButton, (!booking.partnerPhone && !booking.assignedProvider?.phone) && styles.locationActionDisabled]}
                onPress={() => shareOrderLocationToProvider(booking)}
                disabled={!booking.partnerPhone && !booking.assignedProvider?.phone}
              >
                <Ionicons name="logo-whatsapp" size={16} color="#047857" />
                <Text style={styles.locationActionText}>WhatsApp runner</Text>
              </TouchableOpacity>
            </View>
            {(customerLocation.shared || customerLocation.live) && <Text style={styles.locationDisclaimer}>WhatsApp sends the latest coordinate as a map pin, not a continuous live link.</Text>}
          </>}
          {!!booking.partnerName && <Text style={styles.copy}>Assigned: {booking.partnerName} · {booking.partnerPhone || ''}</Text>}
          {!!booking.estimatedArrival && <Text style={styles.copy}>Arrival estimate: {booking.estimatedArrival}</Text>}
          {!!booking.rejectionReason && <Text style={styles.copy}>Reason: {booking.rejectionReason}</Text>}
          <View style={styles.suggestedCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.suggestedTitle}>{t('Suggested Price')}</Text>
              <Text style={styles.suggestedAmount}>₹{Math.round(suggestion.total)}</Text>
            </View>
            <View style={styles.suggestedBadges}>
              {suggestion.night && <Text style={styles.suggestedNightBadge}>{language === 'bn' ? 'রাত' : 'Night'} +{suggestion.nightPct}%</Text>}
              {suggestion.rain && <Text style={styles.suggestedRainBadge}>{language === 'bn' ? 'বৃষ্টি' : 'Rain'} +{suggestion.rainPct}%</Text>}
              {!suggestion.night && !suggestion.rain && <Text style={styles.suggestedNeutralBadge}>{t('No active hikes')}</Text>}
            </View>
            {suggestion.distanceAvailable ? (
              <>
                <Text style={styles.meta}>{language === 'bn' ? `দূরত্ব` : 'Distance'}: {suggestion.distance.toFixed(2)} km · {t('Free')}: {suggestion.freeKm} km · {t('Chargeable')}: {suggestion.extraKm.toFixed(2)} km</Text>
                <Text style={styles.meta}>{language === 'bn' ? 'বেস' : 'Base'} ₹{Math.round(suggestion.baseFare)} + {suggestion.extraKm.toFixed(2)} km × ₹{suggestion.rate}/km = ₹{Math.round(suggestion.subtotal)}</Text>
                {suggestion.night && <Text style={styles.meta}>{language === 'bn' ? 'রাত' : 'Night'} +{suggestion.nightPct}% = +₹{Math.round(suggestion.nightAmount)}</Text>}
                {suggestion.rain && <Text style={styles.meta}>{language === 'bn' ? 'বৃষ্টি' : 'Rain'} +{suggestion.rainPct}%{suggestion.night ? ` ${t('on top of night hike')}` : ''} = +₹{Math.round(suggestion.rainAmount)}</Text>}
              </>
            ) : (
              <Text style={styles.meta}>{t('Distance N/A — showing base fare only.')}</Text>
            )}
            <TouchableOpacity style={styles.suggestedUseButton} onPress={() => setDraft('quoteAmount', String(Math.round(suggestion.total)))} disabled={working}>
              <Text style={styles.suggestedUseText}>{t('Use suggested quote')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>ORDER STATUS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {orderStates.map(status => (
              <TouchableOpacity key={status} onPress={() => setDraft('status', status)} style={[styles.chip, { borderColor: STATUS_COLORS[status]?.color || '#e2e8f0', backgroundColor: STATUS_COLORS[status]?.backgroundColor || '#fff' }, selectedStatus === status && styles.chipSelected]}>
                <Text style={[styles.chipText, { color: STATUS_COLORS[status]?.color || '#64748b' }, selectedStatus === status && styles.chipTextSelected]}>{status}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {isConfirmedStatus && <>
            <Text style={styles.label}>CUSTOMER QUOTE</Text>
            <TextInput value={draft.quoteAmount ?? String(booking.totalAmount ?? '')} onChangeText={value => setDraft('quoteAmount', value.replace(/[^0-9.]/g, ''))} placeholder="Estimated service amount (₹)" keyboardType="decimal-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          </>}
          {isAssignedStatus && <>
            <Text style={styles.label}>ASSIGN PROVIDER / BOY</Text>
            <TouchableOpacity style={styles.providerDropdown} onPress={() => {
              setProviderModalBookingId(booking.id);
              setProviderModalManualEntry(false);
            }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerDropdownLabel}>{draft.providerId ? 'Selected from provider list' : 'Choose from provider list or All-Time Boys'}</Text>
                <Text style={styles.providerDropdownValue} numberOfLines={1}>
                  {draft.providerName || booking.partnerName || 'Select a provider'}
                  {(draft.providerPhone || booking.partnerPhone) ? ` · ${draft.providerPhone || booking.partnerPhone}` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#047857" />
            </TouchableOpacity>
          </>}
          {MARKET_FORM_IDS.includes(booking.formId) && <>
            <Text style={styles.label}>ASSIGN SHOP</Text>
            <TouchableOpacity style={styles.providerDropdown} onPress={() => setShopModalBookingId(booking.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerDropdownLabel}>{booking.shopId ? 'Assigned shop — tap to reassign' : 'Choose a local shop'}</Text>
                <Text style={styles.providerDropdownValue} numberOfLines={1}>{booking.shopName || 'No shop assigned'}</Text>
              </View>
              <Ionicons name="storefront-outline" size={20} color="#047857" />
            </TouchableOpacity>
            {!!booking.shopId && (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => clearShopAssignment(booking)}>
                <Text style={styles.secondaryButtonText}>Remove shop assignment</Text>
              </TouchableOpacity>
            )}
            {!!(Array.isArray(booking.shopProgress) && booking.shopProgress.length) && (
              <View style={{ marginTop: 6 }}>
                <Text style={styles.meta}>Shop progress: {booking.shopProgress.length}/12 · {booking.shopProgress[booking.shopProgress.length - 1]?.status || ''}</Text>
              </View>
            )}
          </>}
          {isEnRouteStatus && <>
            <Text style={styles.label}>ARRIVAL ESTIMATE SHOWN TO CUSTOMER</Text>
            <TextInput value={draft.estimatedArrival ?? booking.estimatedArrival ?? ''} onChangeText={value => setDraft('estimatedArrival', value)} placeholder="e.g. 20–30 minutes" maxLength={100} placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          </>}
          {['Cancelled', 'Rejected'].includes(selectedStatus) && <>
            <Text style={styles.label}>CUSTOMER-FACING REASON</Text>
            <TextInput value={draft.rejectionReason ?? booking.rejectionReason ?? ''} onChangeText={value => setDraft('rejectionReason', value)} placeholder="Explain why this order was cancelled or rejected" maxLength={500} placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} multiline />
          </>}
          {isCompletedStatus && <>
            <Text style={styles.label}>COMPLETION DETAILS</Text>
            <TextInput value={draft.actualDuration ?? booking.actualDuration ?? ''} onChangeText={value => setDraft('actualDuration', value)} placeholder="Actual time taken (e.g. 45 minutes)" maxLength={100} placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TextInput value={draft.paymentAmount ?? String(booking.paymentAmount ?? '')} onChangeText={value => setDraft('paymentAmount', value.replace(/[^0-9.]/g, ''))} placeholder="Actual amount received (₹)" keyboardType="decimal-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TextInput value={draft.paymentTransactionId ?? booking.paymentTransactionId ?? ''} onChangeText={value => setDraft('paymentTransactionId', value)} placeholder="Service payment transaction ID" autoCapitalize="characters" maxLength={80} placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TextInput value={draft.customerBehavior ?? booking.customerBehavior ?? ''} onChangeText={value => setDraft('customerBehavior', value)} placeholder="Customer behavior" maxLength={500} placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TextInput value={draft.providerFeedback ?? booking.providerFeedback ?? ''} onChangeText={value => setDraft('providerFeedback', value)} placeholder="Provider feedback" maxLength={500} placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} multiline />
          </>}
          <TouchableOpacity style={styles.primaryButton} onPress={() => saveOrderUpdate(booking)} disabled={working}>
            <Text style={styles.primaryButtonText}>Save order update</Text>
          </TouchableOpacity>
        </>}
      </View>
    );
    };

    return (
      <>
        <View style={styles.orderToolbar}>
          <View style={styles.orderSearchWrap}>
            <Ionicons name="search-outline" size={17} color="#6B7280" style={styles.orderSearchIcon} />
            <TextInput
              value={orderSearch}
              onChangeText={setOrderSearch}
              placeholder="Search ID, customer, phone, or service"
              placeholderTextColor="#6B7280"
              color="#111827"
              style={[styles.orderSearchInput, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            />
            {!!orderSearch && (
              <TouchableOpacity onPress={() => setOrderSearch('')} style={styles.orderSearchClear} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={19} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {ORDER_STATUS_FILTERS.map(([value, label]) => {
              const active = orderStatusFilter === value;
              const pendingAccent = value === 'Pending admin confirmation';
              return (
                <TouchableOpacity
                  key={value}
                  onPress={() => setOrderStatusFilter(value)}
                  style={[
                    styles.orderFilterPill,
                    pendingAccent && styles.orderFilterPending,
                    active && styles.orderFilterPillActive,
                    pendingAccent && active && styles.orderFilterPendingActive
                  ]}
                >
                  {pendingAccent && <View style={styles.orderPendingDot} />}
                  <Text style={[
                    styles.orderFilterPillText,
                    pendingAccent && styles.orderFilterPendingText,
                    active && styles.orderFilterPillTextActive,
                    pendingAccent && active && styles.orderFilterPendingTextActive
                  ]}>
                    {label} ({orderStatusCounts[value] || 0})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {['all', ...orderCategories].map(category => (
              <TouchableOpacity
                key={category}
                onPress={() => setOrderCategoryFilter(category)}
                style={[styles.chip, orderCategoryFilter === category && styles.chipSelected]}
              >
                <Text style={[styles.chipText, orderCategoryFilter === category && styles.chipTextSelected]}>
                  {category === 'all' ? 'All Categories' : category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.orderSortRow}>
            <Text style={styles.orderSortLabel}>Sort</Text>
            <View style={styles.orderSortControl}>
              {[
                ['newest', 'Newest First'],
                ['oldest', 'Oldest First'],
                ['pending', 'Pending First']
              ].map(([value, label]) => (
                <TouchableOpacity key={value} onPress={() => setOrderSort(value)} style={[styles.orderSortOption, orderSort === value && styles.orderSortOptionActive]}>
                  <Text style={[styles.orderSortOptionText, orderSort === value && styles.orderSortOptionTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.orderResultRow}>
            <Text style={styles.orderResultCount}>Showing {filteredOrders.length} of {orders.length} orders</Text>
            {hasOrderFilters && (
              <TouchableOpacity onPress={resetOrderFilters} accessibilityRole="button" accessibilityLabel="Reset order filters">
                <Text style={styles.orderResetText}>Reset filters</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {filteredOrders.map(renderOrderCard)}
        {!filteredOrders.length && (
          <Text style={styles.empty}>{orders.length ? 'No orders match these filters.' : 'No bookings yet.'}</Text>
        )}
      </>
    );
  };

  const renderProviders = () => {
    const hasProviderFilters = Boolean(providerSearch.trim()) ||
      providerStatusFilter !== 'all' ||
      providerCategoryFilter !== 'all' ||
      providerSort !== 'name';

    const renderProviderPill = provider => {
      const expanded = expandedProviderId === provider.id;
      const orderCount = providerOrderCounts[provider.id] || 0;
      const initials = String(provider.name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
      const categoryName = CATEGORIES.find(item => item.id === provider.categoryId)?.name || provider.categoryId || 'Uncategorized';
      const statusLabel = PROVIDER_STATUS_LABELS[provider.status] || provider.status || 'Unknown';
      const statusStyle = provider.status === 'available'
        ? styles.badgeGreen
        : provider.status === 'busy'
          ? styles.badgeAmber
          : ['absent', 'not_reached', 'inactive'].includes(provider.status) ? styles.badgeRed : null;
      const dotStyle = provider.status === 'available'
        ? styles.dotGreen
        : provider.status === 'busy' ? styles.dotAmber : styles.dotRed;
      const isSaving = statusSavingId === provider.id;

      return (
        <View key={provider.id} style={[styles.providerPill, expanded && styles.providerPillExpanded]}>
          <TouchableOpacity
            onPress={() => setExpandedProviderId(expanded ? '' : provider.id)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${provider.name || 'provider'}`}
            style={styles.providerPillHeader}
          >
            <View style={styles.providerInitials}>
              <Text style={styles.providerInitialsText}>{initials}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.providerPillName} numberOfLines={1}>{provider.name || 'Unnamed provider'}</Text>
              <Text style={styles.providerPillCategory} numberOfLines={1}>{categoryName}</Text>
            </View>
            <View style={styles.providerPillRight}>
              <View style={[styles.providerStatusBadge, statusStyle]}>
                <View style={[styles.providerStatusDot, dotStyle]} />
                <Text style={styles.providerStatusText} numberOfLines={1}>{statusLabel}</Text>
              </View>
              <Text style={styles.providerOrderCount}>{orderCount} {orderCount === 1 ? 'order' : 'orders'}</Text>
            </View>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="#047857" style={styles.providerChevron} />
          </TouchableOpacity>

          {expanded && (
            <View style={styles.providerPillDetails}>
              <View style={styles.providerDetailRow}>
                <Text style={styles.providerDetailLabel}>Name</Text>
                <Text style={styles.providerDetailValue}>{provider.name || '—'}</Text>
              </View>
              <View style={styles.providerDetailRow}>
                <Text style={styles.providerDetailLabel}>Phone</Text>
                <Text style={styles.providerDetailValue}>{provider.phone || '—'}</Text>
              </View>
              <View style={styles.providerCardActions}>
                <TouchableOpacity style={styles.callProviderButton} onPress={() => callProvider(provider)} disabled={working}>
                  <Ionicons name="call-outline" size={15} color="#047857" />
                  <Text style={styles.callProviderText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.callProviderButton} onPress={() => whatsappPhone(provider.phone, { type: 'provider', provider }, language)} disabled={working}>
                  <Ionicons name="logo-whatsapp" size={15} color="#047857" />
                  <Text style={styles.callProviderText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.historyProviderButton} onPress={() => setProviderHistoryTarget(provider)} disabled={working}>
                  <Ionicons name="time-outline" size={15} color="#2563eb" />
                  <Text style={styles.historyProviderText}>History</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteProviderButton} onPress={() => deleteProvider(provider)} disabled={working}>
                  <Ionicons name="trash-outline" size={15} color="#be123c" />
                </TouchableOpacity>
              </View>
              <Text style={styles.label}>CHANGE STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {PROVIDER_STATES.map(status => (
                  <TouchableOpacity
                    key={status}
                    onPress={() => handleProviderStatusChange(provider, status)}
                    style={[styles.chip, provider.status === status && styles.chipSelected, isSaving && styles.chipBusy]}
                    disabled={working || isSaving}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="#047857" />
                    ) : (
                      <Text style={[styles.chipText, provider.status === status && styles.chipTextSelected]}>{PROVIDER_STATUS_LABELS[status]}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      );
    };

    const liveProviderMarkers = liveProviderLocations
      .filter(loc => loc.isSharing === true && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude))
      .map(loc => {
        const provider = providers.find(item => item.id === loc.providerId);
        const time = loc.updatedAt?.toDate
          ? loc.updatedAt.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : '';
        return {
          latitude: loc.latitude,
          longitude: loc.longitude,
          color: '#059669',
          label: (provider?.name || 'Provider') + (time ? ` · ${time}` : '')
        };
      });

    return (
      <>
        {liveProviderMarkers.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Live provider locations ({liveProviderMarkers.length})</Text>
            <LiveMap markers={liveProviderMarkers} center={liveProviderMarkers[0]} height={240} zoom={12} />
          </View>
        )}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add a provider</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {CATEGORIES.map(category => (
              <TouchableOpacity key={category.id} onPress={() => setCategoryId(category.id)} style={[styles.chip, categoryId === category.id && styles.chipSelected]}>
                <Text style={[styles.chipText, categoryId === category.id && styles.chipTextSelected]}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput value={providerName} onChangeText={setProviderName} placeholder="Provider name" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          <TextInput value={providerPhone} onChangeText={setProviderPhone} placeholder="Phone number" keyboardType="phone-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          <TextInput value={providerPin} onChangeText={setProviderPin} placeholder="Login PIN (optional, 4-8 digits; leave blank for phone-only)" keyboardType="number-pad" maxLength={8} placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          <TouchableOpacity style={styles.primaryButton} onPress={addProvider} disabled={working}>
            <Text style={styles.primaryButtonText}>Add available provider</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingVertical: 11, marginTop: 10, backgroundColor: '#ecfdf5' }} onPress={syncProviderLogins} disabled={working}>
            <Text style={{ color: '#047857', fontSize: 12, fontWeight: '800' }}>Sync logins for existing providers</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.providerToolbar}>
          <View style={styles.providerSearchWrap}>
            <Ionicons name="search-outline" size={17} color="#6B7280" style={styles.providerSearchIcon} />
            <TextInput
              value={providerSearch}
              onChangeText={setProviderSearch}
              placeholder="Search name or phone"
              placeholderTextColor="#6B7280"
              color="#111827"
              style={[styles.providerSearchInput, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            />
            {!!providerSearch && (
              <TouchableOpacity onPress={() => setProviderSearch('')} style={styles.providerSearchClear} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={19} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {['all', ...PROVIDER_STATES].map(status => (
              <TouchableOpacity key={status} onPress={() => setProviderStatusFilter(status)} style={[styles.chip, providerStatusFilter === status && styles.chipSelected]}>
                <Text style={[styles.chipText, providerStatusFilter === status && styles.chipTextSelected]}>{status === 'all' ? 'All' : PROVIDER_STATUS_LABELS[status]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[{ id: 'all', name: 'All Categories' }, ...providerCategories].map(category => (
              <TouchableOpacity key={category.id} onPress={() => setProviderCategoryFilter(category.id)} style={[styles.chip, providerCategoryFilter === category.id && styles.chipSelected]}>
                <Text style={[styles.chipText, providerCategoryFilter === category.id && styles.chipTextSelected]}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.providerSortRow}>
            <Text style={styles.providerSortLabel}>Sort</Text>
            <View style={styles.providerSortControl}>
              {[
                ['name', 'Name (A–Z)'],
                ['most', 'Most Orders'],
                ['least', 'Least Orders']
              ].map(([value, label]) => (
                <TouchableOpacity key={value} onPress={() => setProviderSort(value)} style={[styles.providerSortOption, providerSort === value && styles.providerSortOptionActive]}>
                  <Text style={[styles.providerSortOptionText, providerSort === value && styles.providerSortOptionTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.providerResultRow}>
            <Text style={styles.providerResultCount}>Showing {filteredProviders.length} of {providers.length} providers</Text>
            {hasProviderFilters && (
              <TouchableOpacity onPress={resetProviderFilters} accessibilityRole="button" accessibilityLabel="Reset filters">
                <Text style={styles.providerResetText}>Reset filters</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {filteredProviders.map(renderProviderPill)}
        {!filteredProviders.length && <Text style={styles.empty}>No providers match these filters.</Text>}
      </>
    );
  };

  const renderServices = () => {
    const selected = CATEGORIES.find(item => item.id === categoryId);
    return (
      <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Home card hours and visibility</Text>
        <Text style={styles.copy}>Set the customer-facing hours and enable or hide each service card. Start/end hours use 24-hour time.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIES.map(category => (
            <TouchableOpacity key={category.id} onPress={() => setCategoryId(category.id)} style={[styles.chip, categoryId === category.id && styles.chipSelected]}>
              <Text style={[styles.chipText, categoryId === category.id && styles.chipTextSelected]}>{category.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={styles.label}>{selected?.name || categoryId}</Text>
        <TextInput value={timeLabel} onChangeText={setTimeLabel} placeholder="Card label, e.g. 8:00 AM – 8:00 PM" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
        <View style={styles.hourRow}>
          <TextInput value={startHour} onChangeText={setStartHour} placeholder="Start hour 0–23" keyboardType="number-pad" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.hourInput]} />
          <TextInput value={endHour} onChangeText={setEndHour} placeholder="End hour 1–24" keyboardType="number-pad" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.hourInput]} />
        </View>
        <TouchableOpacity style={[styles.visibilityButton, serviceVisible && styles.visibilityEnabled]} onPress={() => setServiceVisible(value => !value)}>
          <Text style={[styles.visibilityText, serviceVisible && styles.visibilityTextEnabled]}>{serviceVisible ? 'Visible on customer home' : 'Hidden from customer home'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryButton} onPress={saveServiceSettings} disabled={working}>
          <Text style={styles.primaryButtonText}>Save service card settings</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Express promo card (customer Home)</Text>
        <Text style={styles.copy}>Edit the dark express card in both languages. Blank fields fall back to the other language or the built-in default. Turn the card off with the visibility toggle.</Text>
        <Text style={styles.label}>BADGE</Text>
        <TextInput value={expressCardForm.badgeEn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, badgeEn: value }))} placeholder="Badge (English)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={100} />
        <TextInput value={expressCardForm.badgeBn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, badgeBn: value }))} placeholder="ব্যাজ (বাংলা)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={100} />
        <Text style={styles.label}>TITLE</Text>
        <TextInput value={expressCardForm.titleEn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, titleEn: value }))} placeholder="Title (English)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={150} />
        <TextInput value={expressCardForm.titleBn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, titleBn: value }))} placeholder="শিরোনাম (বাংলা)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={150} />
        <Text style={styles.label}>SUBTITLE</Text>
        <TextInput value={expressCardForm.subtitleEn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, subtitleEn: value }))} placeholder="Subtitle (English)" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} maxLength={400} multiline />
        <TextInput value={expressCardForm.subtitleBn} onChangeText={value => setExpressCardForm(previous => ({ ...previous, subtitleBn: value }))} placeholder="বিবরণ (বাংলা)" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} maxLength={400} multiline />
        <Text style={styles.label}>TARGET SERVICE (OPTIONAL)</Text>
        <TextInput value={expressCardForm.targetServiceId} onChangeText={value => setExpressCardForm(previous => ({ ...previous, targetServiceId: value }))} placeholder="Service ID, e.g. ambulance" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={80} />
        <TouchableOpacity style={[styles.visibilityButton, expressCardForm.isActive && styles.visibilityEnabled]} onPress={() => setExpressCardForm(previous => ({ ...previous, isActive: !previous.isActive }))}>
          <Text style={[styles.visibilityText, expressCardForm.isActive && styles.visibilityTextEnabled]}>
            {expressCardForm.isActive ? 'Card active on customer home' : 'Card hidden from customer home'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryButton} onPress={saveExpressCard} disabled={working}>
          <Text style={styles.primaryButtonText}>Save Card</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pricing &amp; Surge Settings</Text>
        <Text style={styles.copy}>Suggestions in Orders = base fare + (distance − free km) × per-km rate, then active hikes. Rain is applied on top of any night hike, so both can stack.</Text>
        <Text style={styles.label}>BASE FARE (₹)</Text>
        <TextInput value={String(pricingRules.baseFare)} onChangeText={value => setPricingRules(previous => ({ ...previous, baseFare: value }))} placeholder="0" placeholderTextColor="#6B7280" keyboardType="decimal-pad" style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
        <Text style={styles.label}>FREE DISTANCE (KM)</Text>
        <TextInput value={String(pricingRules.freeKm)} onChangeText={value => setPricingRules(previous => ({ ...previous, freeKm: value }))} placeholder="2" placeholderTextColor="#6B7280" keyboardType="decimal-pad" style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
        <Text style={styles.label}>RATE PER KM OVER FREE DISTANCE (₹)</Text>
        <TextInput value={String(pricingRules.over2KmRate)} onChangeText={value => setPricingRules(previous => ({ ...previous, over2KmRate: value }))} placeholder="10" placeholderTextColor="#6B7280" keyboardType="decimal-pad" style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
        <TouchableOpacity style={[styles.visibilityButton, pricingRules.nightMode && styles.visibilityEnabled]} onPress={() => setPricingRules(previous => ({ ...previous, nightMode: !previous.nightMode }))}>
          <Text style={[styles.visibilityText, pricingRules.nightMode && styles.visibilityTextEnabled]}>
            {pricingRules.nightMode ? 'Night Mode: ON' : 'Night Mode: OFF'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.label}>NIGHT HIKE (%)</Text>
        <TextInput value={String(pricingRules.nightHikePercent)} onChangeText={value => setPricingRules(previous => ({ ...previous, nightHikePercent: value }))} placeholder="15" placeholderTextColor="#6B7280" keyboardType="decimal-pad" style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
        <TouchableOpacity style={[styles.visibilityButton, pricingRules.rainMode && styles.visibilityEnabled]} onPress={() => setPricingRules(previous => ({ ...previous, rainMode: !previous.rainMode }))}>
          <Text style={[styles.visibilityText, pricingRules.rainMode && styles.visibilityTextEnabled]}>
            {pricingRules.rainMode ? 'Raining Mode: ON' : 'Raining Mode: OFF'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.label}>RAIN HIKE (%)</Text>
        <TextInput value={String(pricingRules.rainHikePercent)} onChangeText={value => setPricingRules(previous => ({ ...previous, rainHikePercent: value }))} placeholder="40" placeholderTextColor="#6B7280" keyboardType="decimal-pad" style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} />
        <TouchableOpacity style={styles.primaryButton} onPress={savePricingRules} disabled={working}>
          <Text style={styles.primaryButtonText}>Save Pricing Rules</Text>
        </TouchableOpacity>
      </View>
      </>
    );
  };

  const renderDashboard = () => {
    const periods = getRecentPeriods(dashboardRange);
    const paymentRequestsApproved = payments.filter(payment => payment.status === 'approved');
    const safeNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    
    // KPI data
    const pendingAdminConfirm = safeNum(orders.filter(o => o.status === 'Pending admin confirmation').length);
    const idleProviders = safeNum(availableProviders.length);
    const idleBoys = safeNum(allTimeBoys.filter(b => b.status === 'on_duty').length);
    const totalRecorded = safeNum(paymentRequestsApproved
      .reduce((sum, p) => sum + safeNum(p.amount), 0) +
      orders.filter(o => o.paymentTransactionId)
        .reduce((sum, o) => sum + safeNum(o.paymentAmount ?? o.totalAmount), 0));
    
    // Chart data
    const serviceRows = CATEGORIES.map(category => ({
      label: category.name,
      value: safeNum(orders.filter(order => (order.availabilityId || order.formId) === category.id).length)
    })).filter(row => row.value > 0).sort((a, b) => b.value - a.value).slice(0, 6);
    
    const statusRows = ORDER_STATES.map(status => ({
      label: status,
      value: safeNum(orders.filter(order => order.status === status).length),
      color: STATUS_COLORS[status]?.color
    })).filter(row => row.value > 0);
    
    const periodsWithCounts = periods.map(period => ({
      key: period.key,
      label: period.label,
      bookings: safeNum(orders.filter(order => {
        const date = getDate(order.createdAtServer) || getDate(order.createdAt);
        return date && periodKey(date, dashboardRange) === period.key;
      }).length)
    }));
    
    const periodPayments = periods.map(period => {
      const platformAmount = safeNum(paymentRequestsApproved
        .filter(payment => {
          const date = getDate(payment.reviewedAt) || getDate(payment.createdAt);
          return date && periodKey(date, dashboardRange) === period.key;
        })
        .reduce((sum, payment) => sum + safeNum(payment.amount), 0));
      const orderAmount = safeNum(orders
        .filter(order => {
          const date = getDate(order.paymentRecordedAt) || getDate(order.createdAtServer) || getDate(order.createdAt);
          return order.paymentTransactionId && date && periodKey(date, dashboardRange) === period.key;
        })
        .reduce((sum, order) => sum + safeNum(order.paymentAmount ?? order.totalAmount), 0));
      return { key: period.key, label: period.label, value: safeNum(platformAmount + orderAmount) };
    });
    
    const providerRows = CATEGORIES.map(category => {
      const categoryProviders = providers.filter(provider => provider.categoryId === category.id);
      return {
        label: category.name,
        value: safeNum(categoryProviders.filter(provider => provider.status === 'available').length),
        total: safeNum(categoryProviders.length)
      };
    }).filter(row => row.total > 0).sort((a, b) => b.value - a.value);
    
    const busyProviders = safeNum(providers.filter(p => p.status === 'busy').length);
    const absentProviders = safeNum(providers.filter(p => p.status === 'absent').length);
    
    // Navigation helpers
    const goToTab = (tabName) => { setTab(tabName); setOpenBookingId(''); };
    
    const nowDate = new Date();
    const todayKey = getISTDayKey(nowDate);
    const todayBookings = safeNum(orders.filter(order => {
      const date = getDate(order.createdAtServer) || getDate(order.createdAt);
      return date && getISTDayKey(date) === todayKey;
    }).length);
    const dateLabel = `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][nowDate.getMonth()]} ${nowDate.getDate()}`;
    const nightOn = pricingRules?.nightMode === true;
    const rainOn = pricingRules?.rainMode === true;
    const ratePerKm = safeNum(pricingRules?.over2KmRate);
    const freeKm = safeNum(pricingRules?.freeKm);

    const revenueByCategory = {};
    CATEGORIES.forEach(category => {
      revenueByCategory[category.id] = safeNum(orders
        .filter(order => (order.availabilityId || order.formId) === category.id && order.paymentTransactionId)
        .reduce((sum, order) => sum + safeNum(order.paymentAmount ?? order.totalAmount), 0));
    });
    const bookingsPeriodTotal = periodsWithCounts.reduce((sum, row) => sum + safeNum(row.bookings), 0);
    const paymentsPeriodTotal = periodPayments.reduce((sum, row) => sum + safeNum(row.value), 0);
    const onDutyBoys = safeNum(allTimeBoys.filter(boy => boy.status === 'on_duty').length);

    const goPending = () => { goToTab('orders'); setOrderStatusFilter('Pending admin confirmation'); };

    return (
      <>
        {/* Compact Header & Live Action Strip */}
        <View style={styles.opsHeader}>
          <View style={styles.opsHeaderTop}>
            <View style={styles.opsHeaderTitleRow}>
              <View style={styles.opsLiveDot} />
              <Text style={styles.opsHeaderTitle}>{language === 'bn' ? 'অপারেশনাল ওভারভিউ' : 'Operations overview'}</Text>
              <Text style={styles.opsHeaderDate}>{dateLabel}</Text>
            </View>
            <Text style={styles.opsHeaderSub}>
              {language === 'bn'
                ? `আজ ${todayBookings} নতুন বুকিং · ${pendingAdminConfirm} যাচাইয়ের অপেক্ষায়`
                : `${todayBookings} new today · ${pendingAdminConfirm} awaiting confirmation`}
            </Text>
          </View>
          <View style={styles.opsHeaderPills}>
            <TouchableOpacity style={styles.opsPendingPill} onPress={goPending} accessibilityRole="button" accessibilityLabel={t('Pending Confirmation')}>
              <Ionicons name="alert-circle" size={14} color="#B45309" />
              <Text style={styles.opsPendingPillText}>{t('Pending Confirmation')} · {pendingAdminConfirm}</Text>
              <Ionicons name="chevron-forward" size={12} color="#B45309" />
            </TouchableOpacity>
            <View style={styles.opsPricingPill}>
              <Ionicons name="pricetag-outline" size={14} color="#0F766E" />
              <Text style={styles.opsPricingPillText}>₹{ratePerKm}/km · {freeKm}km {language === 'bn' ? 'ফ্রি' : 'free'}</Text>
              <Text style={[styles.opsPricingMode, (nightOn || rainOn) && styles.opsPricingModeActive]}>
                {`N:${nightOn ? 'ON' : 'OFF'} R:${rainOn ? 'ON' : 'OFF'}`}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.opsIdlePill} onPress={() => goToTab('providers')} accessibilityRole="button">
            <Ionicons name="people-outline" size={13} color="#0F766E" />
            <Text style={styles.opsIdlePillText}>
              {language === 'bn'
                ? `অবসর: ${idleProviders} প্রোভাইডার · ${onDutyBoys} রানার`
                : `Idle: ${idleProviders} providers · ${onDutyBoys} runners`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tight 2x2 KPI Grid */}
        <View style={styles.metricsGrid}>
          {[
            ['Users', customers.length, 'people-outline', '#2563eb', '#EFF6FF', 'users'],
            ['Bookings', orders.length, 'receipt-outline', '#0F766E', '#ECFDF5', 'orders'],
            ['Providers Ready', availableProviders.length, 'checkmark-circle-outline', '#7c3aed', '#F5F3FF', 'providers'],
            ['Awaiting Payment', payments.filter(payment => payment.status === 'pending').length, 'card-outline', '#D97706', '#FFFBEB', 'payments']
          ].map(([label, value, icon, color, tint, targetTab]) => (
            <TouchableOpacity key={label} style={styles.metricCard} onPress={() => goToTab(targetTab)} accessibilityRole="button" accessibilityLabel={`${t('Go to')} ${label}`}>
              <View style={[styles.metricIconBadge, { backgroundColor: tint }]}>
                <Ionicons name={icon} size={16} color={color} />
              </View>
              <Text style={styles.metricValue}>{safeNum(value)}</Text>
              <View style={styles.metricFooter}>
                <Text style={styles.metricLabel}>{label}</Text>
                <Ionicons name="chevron-forward" size={13} color="#94A3B8" />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Compact period toggle */}
        <View style={styles.rangePicker}>
          {[['1w', '1 week'], ['3w', '3 weeks'], ['3m', '3 months']].map(([value, label]) => (
            <TouchableOpacity key={value} onPress={() => setDashboardRange(value)} style={[styles.rangeButton, dashboardRange === value && styles.rangeButtonSelected]}>
              <Text style={[styles.rangeButtonText, dashboardRange === value && styles.rangeButtonTextSelected]}>{t(label)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Readable bar charts */}
        <BarChartWithValues
          title={t('Bookings over time')}
          totalLabel={`${language === 'bn' ? 'মোট' : 'Total'}: ${bookingsPeriodTotal} ${language === 'bn' ? 'বুকিং' : 'bookings'}`}
          rows={periodsWithCounts}
          valueLabel={v => String(safeNum(v))}
        />
        <BarChartWithValues
          title={t('Recorded payments (₹)')}
          totalLabel={`${language === 'bn' ? 'মোট' : 'Total'}: ₹${Math.round(paymentsPeriodTotal).toLocaleString()}`}
          rows={periodPayments}
          valueLabel={v => `₹${Math.round(safeNum(v)).toLocaleString()}`}
        />

        {serviceRows.length > 0 && (
          <MiniChartWithValues
            title={t('Bookings by service')}
            rows={serviceRows.map(row => ({ ...row, revenue: safeNum(revenueByCategory[CATEGORIES.find(c => c.name === row.label)?.id]) }))}
            valueLabel={v => String(safeNum(v))}
            shareLabel={row => `₹${Math.round(safeNum(row.revenue)).toLocaleString()}`}
          />
        )}

        <PieChartWithLegend
          title={t('Booking status mix')}
          rows={statusRows}
          totalCaption={language === 'bn' ? 'মোট' : 'total'}
        />

        {providerRows.length > 0 && (
          <MiniChartWithValues
            title={t('Available providers by service')}
            rows={providerRows}
            valueLabel={(v, row) => `${safeNum(v)}/${safeNum(row.total)}`}
          />
        )}

        {/* Fleet & Provider Readiness */}
        <View style={styles.chartCard}>
          <View style={styles.opsCardHeader}>
            <Text style={styles.cardTitle}>{language === 'bn' ? 'ফ্লিট ও প্রোভাইডার প্রস্তুতি' : 'Fleet & provider readiness'}</Text>
          </View>
          <View style={styles.opsFleetRow}>
            <Text style={styles.opsFleetLabel}>{language === 'bn' ? 'প্রোভাইডার' : 'Providers'}</Text>
            <View style={styles.opsFleetPills}>
              {[
                [language === 'bn' ? 'উপলব্ধ' : 'Available', availableProviders.length, '#047857'],
                [t('busy'), busyProviders, '#D97706'],
                [t('absent'), absentProviders, '#DC2626'],
                [t('total'), providers.length, '#0F172A']
              ].map(([label, value, color]) => (
                <View key={label} style={styles.opsFleetPill}>
                  <Text style={styles.opsFleetPillValue}>{safeNum(value)}</Text>
                  <Text style={styles.opsFleetPillLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.opsFleetRow}>
            <Text style={styles.opsFleetLabel}>{language === 'bn' ? 'রানার / বয়' : 'Runners / Boys'}</Text>
            <View style={styles.opsFleetPills}>
              {[
                [language === 'bn' ? 'ডিউটিতে' : 'On Duty', onDutyBoys, '#047857'],
                [t('total'), allTimeBoys.length, '#0F172A']
              ].map(([label, value, color]) => (
                <View key={label} style={styles.opsFleetPill}>
                  <Text style={styles.opsFleetPillValue}>{safeNum(value)}</Text>
                  <Text style={styles.opsFleetPillLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </>
    );
  };

  const renderCustomers = () => {
    const search = customerSearch.trim().toLowerCase();
    const customerById = new Map(customers.map(customer => [customer.id, customer]));
    orders.forEach(order => {
      if (order.userId && !customerById.has(order.userId)) {
        customerById.set(order.userId, {
          id: order.userId,
          name: order.userName || 'Former customer',
          phone: order.userPhone || '',
          historicalOnly: true
        });
      }
    });
    const allCustomers = [...customerById.values()];
    
    // Filter and sort logic
    const isActivePass = customer => {
      const plan = customer.activeBookingPlan;
      const expiry = plan?.expiresAt ? getDate(plan?.expiresAt) : null;
      return !!expiry && expiry > new Date();
    };
    
    const filteredCustomers = allCustomers.filter(customer => {
      const matchesSearch = !search ||
        String(customer.name || '').toLowerCase().includes(search) ||
        String(customer.phone || '').toLowerCase().includes(search) ||
        customer.id.toLowerCase().includes(search);
      
      if (!matchesSearch) return false;
      
      const hasPass = isActivePass(customer);
      const freeLeft = customer.historicalOnly ? 0 : (customer.freeBookingsLeft ?? 3);
      const bookingsCount = orders.filter(o => o.userId === customer.id).length;
      
      switch (customerStatusFilter) {
        case 'active_pass': return hasPass;
        case 'no_pass': return !hasPass;
        case 'free_left': return !customer.historicalOnly && freeLeft > 0;
        case 'zero_free': return !customer.historicalOnly && freeLeft === 0;
        case 'disabled': return customer.accountDisabled === true;
        default: return true;
      }
    });
    
    // Sort
    let sortedCustomers = [...filteredCustomers];
    switch (customerSort) {
      case 'most_bookings':
        sortedCustomers.sort((a, b) => {
          const aCount = orders.filter(o => o.userId === a.id).length;
          const bCount = orders.filter(o => o.userId === b.id).length;
          return bCount - aCount;
        });
        break;
      case 'least_bookings':
        sortedCustomers.sort((a, b) => {
          const aCount = orders.filter(o => o.userId === a.id).length;
          const bCount = orders.filter(o => o.userId === b.id).length;
          return aCount - bCount;
        });
        break;
      case 'name':
        sortedCustomers.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
        break;
      case 'free_quota':
        sortedCustomers.sort((a, b) => {
          const aFree = a.historicalOnly ? 0 : (a.freeBookingsLeft ?? 3);
          const bFree = b.historicalOnly ? 0 : (b.freeBookingsLeft ?? 3);
          return aFree - bFree;
        });
        break;
    }
    
    const hasCustomerFilters = customerStatusFilter !== 'all' || customerSort !== 'name';
    const selectedCustomer = allCustomers.find(customer => customer.id === selectedCustomerId);
    const customerOrders = selectedCustomer
      ? orders.filter(order => order.userId === selectedCustomer.id)
      : [];
    const usageRows = getRecentMonths().map(month => ({
      label: month.label,
      value: customerOrders.filter(order => {
        const date = getDate(order.createdAtServer) || getDate(order.createdAt);
        return date && monthKey(date) === month.key;
      }).length
    }));
    const renderCustomerOrder = order => {
      const expanded = expandedCustomerOrderId === order.id;
      const history = Array.isArray(order.statusHistory) && order.statusHistory.length
        ? order.statusHistory
        : [{
          status: order.status || 'Request received',
          changedAt: order.createdAtServer || order.createdAt,
          changedBy: 'Historical record (older order)'
        }];
      const orderPayments = payments.filter(payment => payment.bookingId === order.id);
      return (
        <View key={order.id} style={styles.customerOrderCard}>
          <TouchableOpacity style={styles.customerOrderHeader} onPress={() => setExpandedCustomerOrderId(expanded ? '' : order.id)} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{order.serviceName || 'Service request'} · #{order.orderNumber || order.id}</Text>
              <Text style={styles.meta}>{order.status || 'Unknown status'} · {formatAdminValue(order.createdAtServer || order.createdAt)}</Text>
            </View>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color="#047857" />
          </TouchableOpacity>
          {expanded && <>
            <Text style={styles.label}>STATUS TIMELINE</Text>
            {history.map((event, index) => (
              <View key={`${order.id}-history-${index}`} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineStatus}>{event.status || 'Status updated'}</Text>
                  <Text style={styles.timelineMeta}>{formatAdminValue(event.changedAt || event.at)} · {event.changedBy || 'Admin'}</Text>
                  {!!event.transactionId && <Text style={styles.timelineMeta}>UPI reference: {event.transactionId}</Text>}
                </View>
              </View>
            ))}
            <Text style={styles.label}>PAYMENT / ADMIN VERIFICATION</Text>
            {orderPayments.length ? orderPayments.map(payment => (
              <View key={payment.id} style={styles.paymentHistory}>
                <Text style={styles.copy}>₹{payment.amount ?? '—'} · {payment.planType || 'Legacy fee'} · {payment.status}</Text>
                <Text style={styles.meta}>UPI reference: {payment.transactionId || 'Not provided'}</Text>
                <Text style={styles.meta}>Reviewed by: {payment.reviewedBy || 'Not reviewed'} · {formatAdminValue(payment.reviewedAt)}</Text>
              </View>
            )) : <Text style={styles.meta}>No separate platform payment request for this booking.</Text>}
            <Text style={styles.label}>ALL ORDER DETAILS</Text>
            {Object.entries(order).filter(([field]) => field !== 'id' && field !== 'statusHistory').map(([field, value]) => (
              <View key={`${order.id}-${field}`} style={styles.detailRow}>
                <Text style={styles.detailKey}>{field}</Text>
                <Text selectable style={styles.detailValue}>{formatAdminValue(value)}</Text>
              </View>
            ))}
          </>}
        </View>
      );
    };

    return (
      <>
        <View style={styles.userToolbar}>
          <View style={styles.userSearchWrap}>
            <Ionicons name="search-outline" size={17} color="#6B7280" style={styles.userSearchIcon} />
            <TextInput
              value={customerSearch}
              onChangeText={setCustomerSearch}
              placeholder={t('Search name, phone, or account ID')}
              placeholderTextColor="#6B7280"
              color="#111827"
              style={[styles.userSearchInput, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            />
            {!!customerSearch && (
              <TouchableOpacity onPress={() => setCustomerSearch('')} style={styles.userSearchClear} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={19} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[
              ['all', 'All'],
              ['active_pass', 'Active Pass (₹11/₹99)'],
              ['no_pass', 'No Pass'],
              ['free_left', 'Free Quota Left (>0)'],
              ['zero_free', 'Zero Free Left'],
              ['disabled', 'Disabled']
            ].map(([value, label]) => (
              <TouchableOpacity key={value} onPress={() => setCustomerStatusFilter(value)} style={[styles.chip, customerStatusFilter === value && styles.chipSelected]}>
                <Text style={[styles.chipText, customerStatusFilter === value && styles.chipTextSelected]}>{t(label)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[
              ['name', 'Name (A–Z)'],
              ['most_bookings', 'Most Bookings'],
              ['least_bookings', 'Least Bookings'],
              ['free_quota', 'Free Quota Left']
            ].map(([value, label]) => (
              <TouchableOpacity key={value} onPress={() => setCustomerSort(value)} style={[styles.userSortOption, customerSort === value && styles.userSortOptionActive]}>
                <Text style={[styles.userSortOptionText, customerSort === value && styles.userSortOptionTextActive]}>{t(label)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.userResultRow}>
            <Text style={styles.userResultCount}>{language === 'bn' ? `দেখানো হচ্ছে ${sortedCustomers.length} / ${allCustomers.length} ব্যবহারকারী` : `Showing ${sortedCustomers.length} of ${allCustomers.length} users`}</Text>
            {hasCustomerFilters && (
              <TouchableOpacity onPress={() => { setCustomerStatusFilter('all'); setCustomerSort('name'); }} accessibilityRole="button" accessibilityLabel={t('Reset filters')}>
                <Text style={styles.userResetText}>{t('Reset filters')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {selectedCustomer && (() => {
          const plan = selectedCustomer.activeBookingPlan;
          const planExpiry = plan?.expiresAt ? getDate(plan.expiresAt) : null;
          const now = new Date();
          const planActive = planExpiry && planExpiry > now;
          const daysLeft = planExpiry ? Math.max(0, Math.ceil((planExpiry - now) / (1000 * 60 * 60 * 24))) : 0;
          const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          const todayUsage = (planActive && plan.usageDayKey === todayKey) ? (plan.usageCount || 0) : 0;
          return (
            <View style={[styles.card, styles.userCard]}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{selectedCustomer.name || 'Customer'}</Text>
                <TouchableOpacity onPress={() => setSelectedCustomerId('')} accessibilityRole="button" accessibilityLabel="Close user usage">
                  <Ionicons name="close-circle-outline" size={22} color="#64748b" />
                </TouchableOpacity>
              </View>
              <Text style={styles.meta}>{selectedCustomer.phone || 'No phone'} · {selectedCustomer.id}</Text>
              {!selectedCustomer.historicalOnly && <>
                <View style={styles.subscriptionBox}>
                  <Text style={styles.subscriptionTitle}>Subscription / Plan Status</Text>
                  <View style={styles.subRow}>
                    <Ionicons name={planActive ? 'checkmark-circle' : 'close-circle'} size={16} color={planActive ? '#047857' : '#be123c'} />
                    <Text style={styles.subText}>
                      {planActive
                        ? `${plan.type === 'monthly' ? '30-Day Pass (₹99)' : '1-Day Pass (₹11)'} · ${daysLeft} day(s) left`
                        : 'No active subscription'}
                    </Text>
                  </View>
                  {planActive && (
                    <Text style={styles.subMeta}>Today's usage: {todayUsage} / 4 · Expires: {planExpiry.toLocaleDateString()}</Text>
                  )}
                  <Text style={styles.subMeta}>Free bookings left: {selectedCustomer.freeBookingsLeft ?? 3} / 3</Text>
                  <View style={styles.subActions}>
                    <TouchableOpacity style={styles.subActionBtn} onPress={() => grantUserPlan(selectedCustomer, 'daily')} disabled={working}>
                      <Text style={styles.subActionText}>Grant 1-Day (₹11)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.subActionBtn} onPress={() => grantUserPlan(selectedCustomer, 'monthly')} disabled={working}>
                      <Text style={styles.subActionText}>Grant 30-Day (₹99)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.subActionBtnSecondary} onPress={() => resetCustomerFreeTrials(selectedCustomer)} disabled={working}>
                      <Text style={styles.subActionTextSecondary}>Reset Free Quota</Text>
                    </TouchableOpacity>
                    {planActive && (
                      <TouchableOpacity style={styles.subActionBtnDanger} onPress={() => cancelUserPlan(selectedCustomer)} disabled={working}>
                        <Text style={styles.subActionTextDanger}>Cancel Pass</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={[styles.accountStatus, selectedCustomer.accountDisabled && styles.accountStatusDisabled]}>
                    {selectedCustomer.accountDisabled ? 'Account disabled' : 'Account active'}
                  </Text>
                  <TouchableOpacity
                    style={[styles.accountAction, selectedCustomer.accountDisabled && styles.accountActionEnable]}
                    onPress={() => setCustomerDisabled(selectedCustomer)}
                    disabled={working}
                  >
                    <Text style={[styles.accountActionText, selectedCustomer.accountDisabled && styles.accountActionTextEnable]}>
                      {selectedCustomer.accountDisabled ? 'Reactivate account' : 'Disable account'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>}
              {selectedCustomer.historicalOnly && <Text style={styles.accountStatus}>Account removed</Text>}
              <MiniChart title="This user's bookings per month (latest 500)" rows={usageRows} />
              <Text style={styles.sectionHeading}>Complete booking history ({customerOrders.length})</Text>
              {customerOrders.length
                ? customerOrders.map(renderCustomerOrder)
                : <Text style={styles.empty}>No bookings are recorded for this user.</Text>}
            </View>
          );
        })()}
        {sortedCustomers.map(customer => {
          const plan = customer.activeBookingPlan;
          const planExpiry = plan?.expiresAt ? getDate(plan.expiresAt) : null;
          const planActive = planExpiry && planExpiry > new Date();
          return (
            <TouchableOpacity key={customer.id} style={[styles.card, styles.userCard]} onPress={() => setSelectedCustomerId(customer.id)}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{customer.name || 'Customer'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {customer.historicalOnly
                    ? <Text style={styles.accountStatus}>Account removed</Text>
                    : <Text style={[styles.accountStatus, customer.accountDisabled && styles.accountStatusDisabled]}>
                      {customer.accountDisabled ? 'Disabled' : 'Active'}
                    </Text>}
                  <Ionicons name="chevron-forward" size={17} color="#059669" />
                </View>
              </View>
              <Text style={styles.meta}>{customer.phone || 'No phone'} · {customer.id}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <Text style={styles.meta}>Free: {customer.historicalOnly ? '—' : (customer.freeBookingsLeft ?? 3)}/3</Text>
                {planActive && <View style={styles.planPill}><Text style={styles.planPillText}>{plan.type === 'monthly' ? '30-Day' : '1-Day'} Pass</Text></View>}
              </View>
            </TouchableOpacity>
          );
        })}
        {!sortedCustomers.length && <Text style={styles.empty}>No matching users in the loaded pages.</Text>}
        {hasMoreCustomers && (
          <TouchableOpacity style={styles.secondaryButton} onPress={loadMoreCustomers} disabled={loadingMoreCustomers}>
            <Text style={styles.secondaryButtonText}>{loadingMoreCustomers ? 'Loading…' : 'Load more users'}</Text>
          </TouchableOpacity>
        )}
      </>
    );
  };

  const verifyCustomerPayment = (payment, status) => runAdminAction('Review service payment', () => runTransaction(db, async transaction => {
    const paymentRef = doc(db, 'customerPayments', payment.id);
    const paymentSnapshot = await transaction.get(paymentRef);
    if (!paymentSnapshot.exists()) throw new Error('Payment no longer exists.');
    if (paymentSnapshot.data().status !== 'pending') throw new Error('Only pending payments can be reviewed.');
    transaction.update(paymentRef, {
      status,
      verifiedAt: serverTimestamp(),
      verifiedBy: user.email || user.uid
    });
  }));

  const getProviderEarningsSummary = provider => {
    const gross = orders
      .filter(order => order.assignedProvider?.id === provider.id && ['Completed', 'Delivered'].includes(order.status))
      .reduce((sum, order) => sum + safeAmount(order.paymentAmount ?? order.totalAmount ?? 0), 0);
    const commission = Math.round(gross * PLATFORM_COMMISSION_PERCENT) / 100;
    const netPayable = Math.max(0, gross - commission);
    const own = providerPayouts.filter(payout => payout.providerId === provider.id);
    const alreadyPaid = own.filter(payout => payout.status === 'completed').reduce((sum, payout) => sum + safeAmount(payout.amount), 0);
    const pendingRecords = own.filter(payout => payout.status === 'pending').reduce((sum, payout) => sum + safeAmount(payout.amount), 0);
    const pendingPayout = Math.max(0, netPayable - alreadyPaid - pendingRecords);
    return { gross, commission, netPayable, alreadyPaid, pendingRecords, pendingPayout };
  };

  const openPayoutForm = (provider, summary) => {
    setPayoutFormProvider(provider);
    setPayoutForm({
      amount: String(Math.round(summary.pendingPayout * 100) / 100 || 0),
      mode: 'UPI',
      reference: '',
      note: ''
    });
  };

  const recordProviderPayout = () => {
    const provider = payoutFormProvider;
    if (!provider) return;
    const amount = safeAmount(payoutForm.amount);
    if (amount <= 0) return Alert.alert('Invalid amount', 'Enter a positive payout amount.');
    const summary = getProviderEarningsSummary(provider);
    runAdminAction('Record provider payout', async () => {
      await addDoc(collection(db, 'providerPayouts'), {
        providerId: provider.id,
        providerName: provider.name || '',
        amount,
        mode: payoutForm.mode || 'UPI',
        reference: payoutForm.reference.trim() || null,
        note: payoutForm.note.trim() || null,
        status: 'pending',
        period: 'manual',
        grossAmount: summary.gross,
        commissionAmount: summary.commission,
        netPayable: summary.netPayable,
        createdAt: serverTimestamp(),
        createdBy: user.email || user.uid
      });
      await updateDoc(doc(db, 'providers', provider.id), {
        lastPayoutAmount: amount,
        lastPayoutMode: payoutForm.mode || 'UPI',
        lastPayoutAt: serverTimestamp(),
        pendingPayoutAmount: Math.max(0, summary.pendingPayout - amount),
        updatedAt: serverTimestamp()
      });
      setPayoutFormProvider(null);
      setPayoutForm({ amount: '', mode: 'UPI', reference: '', note: '' });
      Alert.alert('Payout recorded', `${provider.name || 'Provider'} payout of ₹${amount.toLocaleString('en-IN')} is pending.`);
    });
  };

  const completeProviderPayout = (payout) => {
    Alert.alert('Mark payout completed', `Confirm ₹${payout.amount} has been paid to ${payout.providerName || 'provider'}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: () => runAdminAction('Complete payout', () => updateDoc(doc(db, 'providerPayouts', payout.id), {
          status: 'completed',
          completedAt: serverTimestamp(),
          completedBy: user.email || user.uid
        }))
      }
    ]);
  };

  const renderProviderPayouts = () => {
    const inr = value => `₹${safeAmount(value).toLocaleString('en-IN')}`;
    const searchText = payoutSearch.trim().toLowerCase();
    const rows = providers
      .map(provider => ({ provider, summary: getProviderEarningsSummary(provider) }))
      .filter(({ provider }) => {
        if (!searchText) return true;
        return [provider.name, provider.phone, provider.id, provider.categoryId]
          .some(value => String(value || '').toLowerCase().includes(searchText));
      })
      .filter(({ summary }) => {
        if (payoutFilter === 'pending') return summary.pendingPayout > 0;
        if (payoutFilter === 'settled') return summary.netPayable > 0 && summary.pendingPayout <= 0;
        return true;
      })
      .sort((a, b) => b.summary.pendingPayout - a.summary.pendingPayout);
    const recent = [...providerPayouts]
      .sort((a, b) => (getDate(b.createdAt)?.getTime() || 0) - (getDate(a.createdAt)?.getTime() || 0))
      .slice(0, 20);

    return (
      <>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Provider payouts</Text>
            <Text style={styles.meta}>Commission {PLATFORM_COMMISSION_PERCENT}%</Text>
          </View>
          <Text style={styles.copy}>Net payable = gross order amount − platform commission. Pending payout subtracts both already-paid and recorded-but-uncompleted payouts. Missing values default to ₹0.</Text>
          <TextInput value={payoutSearch} onChangeText={setPayoutSearch} placeholder="Search provider name, phone, or ID" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[
              ['all', 'All'],
              ['pending', 'Has pending payout'],
              ['settled', 'Settled']
            ].map(([value, label]) => (
              <TouchableOpacity key={value} onPress={() => setPayoutFilter(value)} style={[styles.chip, payoutFilter === value && styles.chipSelected]}>
                <Text style={[styles.chipText, payoutFilter === value && styles.chipTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {rows.map(({ provider, summary }) => (
          <View key={provider.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{provider.name || 'Provider'}</Text>
                <Text style={styles.meta}>{provider.phone || 'No phone'} · {provider.id}</Text>
              </View>
              <View style={[styles.dutyBadge, summary.pendingPayout > 0 ? styles.dutyBadgeOff : styles.dutyBadgeOn]}>
                <Text style={[styles.dutyBadgeText, summary.pendingPayout > 0 ? styles.dutyBadgeTextOff : styles.dutyBadgeTextOn]}>
                  {summary.pendingPayout > 0 ? 'Pending' : 'Settled'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {[
                ['Gross / Order Amount', inr(summary.gross)],
                [`Platform Fee / Commission (${PLATFORM_COMMISSION_PERCENT}%)`, inr(summary.commission)],
                ['Net Payable to Provider', inr(summary.netPayable)],
                ['Already Paid', inr(summary.alreadyPaid)],
                ['Pending Payout', inr(summary.pendingPayout)]
              ].map(([label, value]) => (
                <View key={label} style={{ flexGrow: 1, flexBasis: '47%', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 10 }}>
                  <Text style={{ color: '#64748b', fontSize: 10, fontWeight: '700' }}>{label}</Text>
                  <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '900', marginTop: 2 }}>{value}</Text>
                </View>
              ))}
            </View>
            {summary.pendingRecords > 0 && <Text style={styles.meta}>Recorded but uncompleted: {inr(summary.pendingRecords)}</Text>}
            {summary.pendingPayout > 0 ? (
              <TouchableOpacity style={styles.addShopButton} onPress={() => openPayoutForm(provider, summary)} disabled={working}>
                <Text style={styles.addShopButtonText}>Record payout {inr(summary.pendingPayout)}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.meta}>No pending payout.</Text>
            )}
          </View>
        ))}
        {!rows.length && <Text style={styles.empty}>No providers match these filters.</Text>}

        <Text style={styles.sectionHeading}>Recent payout history</Text>
        {recent.map(payout => (
          <View key={payout.id} style={styles.card}>
            <Text style={styles.cardTitle}>{inr(payout.amount)} · {payout.providerName || payout.providerId} · {payout.status}</Text>
            <Text style={styles.meta}>Mode: {payout.mode || 'UPI'}{payout.reference ? ` · Ref: ${payout.reference}` : ''}</Text>
            {!!payout.note && <Text style={styles.copy}>{payout.note}</Text>}
            <Text style={styles.meta}>Created {getDate(payout.createdAt)?.toLocaleString() || ''}</Text>
            {payout.status === 'pending' && (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => completeProviderPayout(payout)}>
                <Text style={styles.secondaryButtonText}>Mark completed</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {!recent.length && <Text style={styles.empty}>No payout records yet.</Text>}
      </>
    );
  };

  const renderPayments = () => {
    const months = getRecentMonths();
    const monthlyTotals = months.map(month => {
      const platformAmount = payments
        .filter(payment => payment.status === 'approved')
        .filter(payment => {
          const date = getDate(payment.reviewedAt) || getDate(payment.createdAt);
          return date && monthKey(date) === month.key;
        })
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      const orderAmount = orders
        .filter(order => order.paymentTransactionId)
        .filter(order => {
          const date = getDate(order.paymentRecordedAt) || getDate(order.createdAtServer) || getDate(order.createdAt);
          return date && monthKey(date) === month.key;
        })
        .reduce((sum, order) => sum + Number(order.paymentAmount ?? order.totalAmount ?? 0), 0);
      return { label: month.label, value: platformAmount + orderAmount };
    });
    const orderPayments = orders.filter(order => order.paymentTransactionId);

    const verifiedCustomer = customerPayments.filter(payment => payment.status === 'verified');
    const pendingCustomer = customerPayments.filter(payment => payment.status === 'pending');
    const totalCollections = verifiedCustomer.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const pendingCollections = pendingCustomer.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const completedPayoutList = providerPayouts.filter(payout => payout.status === 'completed');
    const pendingPayoutList = providerPayouts.filter(payout => payout.status === 'pending');
    const pendingPayoutsTotal = pendingPayoutList.reduce((sum, payout) => sum + Number(payout.amount || 0), 0);
    const completedPayoutsTotal = completedPayoutList.reduce((sum, payout) => sum + Number(payout.amount || 0), 0);
    const earningsByProvider = {};
    orders
      .filter(order => order.assignedProvider?.id && ['Completed', 'Delivered'].includes(order.status))
      .forEach(order => {
        const providerId = order.assignedProvider.id;
        earningsByProvider[providerId] = (earningsByProvider[providerId] || 0) + Number(order.paymentAmount ?? order.totalAmount ?? 0);
      });
    const totalProviderEarnings = Object.values(earningsByProvider).reduce((sum, value) => sum + Number(value || 0), 0);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    const sumInRange = (list, field, from) => list
      .filter(item => { const date = getDate(item[field]); return date && date >= from; })
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const collectedToday = sumInRange(verifiedCustomer, 'verifiedAt', startOfToday);
    const collectedWeek = sumInRange(verifiedCustomer, 'verifiedAt', startOfWeek);
    const paidToday = sumInRange(completedPayoutList, 'completedAt', startOfToday);
    const paidWeek = sumInRange(completedPayoutList, 'completedAt', startOfWeek);
    const inr = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
    const kpis = [
      ['Total collections', inr(totalCollections), '#047857'],
      ['Pending payments', inr(pendingCollections), '#b45309'],
      ['Provider earnings', inr(totalProviderEarnings), '#0369a1'],
      ['Pending payouts', inr(pendingPayoutsTotal), '#b45309'],
      ['Completed payouts', inr(completedPayoutsTotal), '#047857'],
      ['Today (in / out)', `${inr(collectedToday)} / ${inr(paidToday)}`, '#334155'],
      ['This week (in / out)', `${inr(collectedWeek)} / ${inr(paidWeek)}`, '#334155']
    ];

    return (
      <>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment dashboard</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {kpis.map(([label, value, color]) => (
              <View key={label} style={{ flexGrow: 1, flexBasis: '47%', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 10 }}>
                <Text style={{ color: '#64748b', fontSize: 10, fontWeight: '700' }}>{label}</Text>
                <Text style={{ color, fontSize: 15, fontWeight: '900', marginTop: 2 }}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer payment QR</Text>
          <Text style={styles.copy}>Upload your QR once. It is stored in Firebase and displayed to customers at payment time.</Text>
          {paymentSettings.paymentQrUrl
            ? <>
              <Text style={styles.meta}>A QR code is currently published for both apps.</Text>
              <Image source={{ uri: paymentSettings.paymentQrUrl }} style={styles.adminQrPreview} resizeMode="contain" />
            </>
            : <Text style={styles.meta}>No payment QR has been uploaded yet.</Text>}
          <TouchableOpacity style={styles.secondaryButton} onPress={() => chooseImage(setQrAsset)}>
            <Text style={styles.secondaryButtonText}>{qrAsset?.fileName || 'Choose payment QR image'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={savePaymentQr} disabled={qrUploadBusy}>
            <Text style={styles.primaryButtonText}>{qrUploadBusy ? 'Uploading…' : 'Publish payment QR'}</Text>
          </TouchableOpacity>
        </View>
        <MiniChart title="Monthly recorded payments (₹)" rows={monthlyTotals} valueLabel={value => `₹${value}`} />

        <Text style={styles.sectionHeading}>Customer service payments</Text>
        {customerPayments.length
          ? customerPayments.map(payment => (
            <View key={payment.id} style={styles.card}>
              <Text style={styles.cardTitle}>₹{payment.amount || 0} · {payment.method === 'cash' ? 'Cash' : 'UPI'} · {payment.status}</Text>
              <Text style={styles.meta}>#{payment.orderNumber || payment.bookingId} · {payment.userName || payment.userId}</Text>
              {!!payment.reference && <Text style={styles.copy}>Reference: {payment.reference}</Text>}
              {payment.status === 'pending' ? (
                <View style={styles.actionRow}>
                  <TouchableOpacity onPress={() => verifyCustomerPayment(payment, 'verified')} style={[styles.chip, styles.chipSelected]}>
                    <Text style={[styles.chipText, styles.chipTextSelected]}>Verify</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => verifyCustomerPayment(payment, 'rejected')} style={styles.chip}>
                    <Text style={styles.chipText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.meta}>Reviewed by {payment.verifiedBy || 'admin'}{payment.verifiedAt ? ` · ${getDate(payment.verifiedAt)?.toLocaleString() || ''}` : ''}</Text>
              )}
            </View>
          ))
          : <Text style={styles.empty}>No customer service payments recorded yet.</Text>}

        {renderProviderPayouts()}

        <Text style={styles.sectionHeading}>Platform fee reviews</Text>
        {payments.map(payment => (
          <View key={payment.id} style={styles.card}>
            <Text style={styles.cardTitle}>₹{payment.amount || 3} · {payment.status}</Text>
            <Text style={styles.meta}>Booking #{payment.orderNumber || payment.bookingId} · User {payment.userId}</Text>
            <Text style={styles.meta}>Plan: {payment.planType || 'Previous per-booking fee'}</Text>
            <Text style={styles.copy}>UPI reference: {payment.transactionId || 'Not provided'}</Text>
            <View style={styles.actionRow}>
              {PAYMENT_STATES.map(status => (
                <TouchableOpacity key={status} onPress={() => updatePayment(payment, status)} style={[styles.chip, payment.status === status && styles.chipSelected]}>
                  <Text style={[styles.chipText, payment.status === status && styles.chipTextSelected]}>{status}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
        <Text style={styles.sectionHeading}>Service payment transactions</Text>
        {orderPayments.length
          ? orderPayments.map(order => (
            <View key={order.id} style={styles.card}>
              <Text style={styles.cardTitle}>₹{order.paymentAmount ?? order.totalAmount ?? 0} · {order.serviceName || 'Service'}</Text>
              <Text style={styles.meta}>#{order.orderNumber || order.id} · {order.userName || order.userId}</Text>
              <Text style={styles.copy}>Transaction ID: {order.paymentTransactionId}</Text>
            </View>
          ))
          : <Text style={styles.empty}>No service transactions have been recorded yet.</Text>}
      </>
    );
  };

  const renderReviews = () => reviews.map(review => (
    <View key={review.id} style={styles.card}>
      <Text style={styles.cardTitle}>{review.userName || 'Customer'} · {review.rating || 0}/5</Text>
      {!!review.review && <Text style={styles.copy}>{review.review}</Text>}
      {!!review.adminResponse && <Text style={styles.replyPreview}>Current reply: {review.adminResponse}</Text>}
      <TouchableOpacity
        style={styles.replyToggle}
        onPress={() => setOpenReviewReplyId(current => current === review.id ? '' : review.id)}
        accessibilityRole="button"
        accessibilityLabel={openReviewReplyId === review.id ? 'Hide reply form' : 'Reply to review'}
      >
        <Ionicons name="arrow-undo-outline" size={17} color="#047857" />
        <Text style={styles.replyToggleText}>{review.adminResponse ? 'Edit response' : 'Reply'}</Text>
        <Ionicons name={openReviewReplyId === review.id ? 'chevron-up' : 'chevron-down'} size={16} color="#047857" />
      </TouchableOpacity>
      {openReviewReplyId === review.id && (
        <>
          <TextInput
            value={replyDrafts[review.id] ?? review.adminResponse ?? ''}
            onChangeText={value => setReplyDrafts(previous => ({ ...previous, [review.id]: value }))}
            placeholder="Write an official response"
            multiline
            maxLength={1000}
            placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={() => replyToReview(review)} disabled={working}>
            <Text style={styles.primaryButtonText}>Save response</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  ));

  const providerModalBooking = orders.find(booking => booking.id === providerModalBookingId);
  const shopModalBooking = orders.find(booking => booking.id === shopModalBookingId);
  const payoutFormSummary = payoutFormProvider ? getProviderEarningsSummary(payoutFormProvider) : null;
  const modalProviderCandidates = providerModalBooking
    ? availableProviders.filter(provider => provider.categoryId === (providerModalBooking.availabilityId || providerModalBooking.formId))
    : [];

  const renderShops = () => {
    const normalized = shopSearch.trim().toLowerCase();
    const filtered = shops.filter(shop => {
      if (!normalized) return true;
      return [shop.name, shop.phone, shop.area, shop.category, shop.address]
        .some(value => String(value || '').toLowerCase().includes(normalized));
    });
    return (
      <>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{editingShopId ? 'Edit local shop' : 'Add local shop'}</Text>
          <Text style={styles.copy}>Local shops can be assigned to market orders. Only admins can add, edit, or remove them.</Text>
          <TextInput value={shopName} onChangeText={setShopName} placeholder="Shop name" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={120} />
          <TextInput value={shopPhone} onChangeText={setShopPhone} placeholder="Phone number" keyboardType="phone-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={15} />
          <TextInput value={shopCategory} onChangeText={setShopCategory} placeholder="Category (e.g. Grocery, Meat, Pharmacy)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={80} />
          <TextInput value={shopArea} onChangeText={setShopArea} placeholder="Area / Zone (e.g. Ward 5, Main Market)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={80} />
          <TextInput value={shopAddress} onChangeText={setShopAddress} placeholder="Full address" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} maxLength={300} multiline />
          <TextInput value={shopPin} onChangeText={setShopPin} placeholder="Shopkeeper PIN (optional, max 8 digits)" keyboardType="number-pad" secureTextEntry placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={8} />
          <TouchableOpacity style={[styles.visibilityButton, shopActive && styles.visibilityEnabled]} onPress={() => setShopActive(value => !value)}>
            <Text style={[styles.visibilityText, shopActive && styles.visibilityTextEnabled]}>{shopActive ? 'Active' : 'Inactive'}</Text>
          </TouchableOpacity>
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.addShopButton} onPress={saveShop} disabled={working}>
              <Text style={styles.addShopButtonText}>{editingShopId ? 'Save changes' : 'Add shop'}</Text>
            </TouchableOpacity>
            {!!editingShopId && (
              <TouchableOpacity style={styles.secondaryButton} onPress={resetShopForm}>
                <Text style={styles.secondaryButtonText}>Cancel edit</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingVertical: 11, marginTop: 10, backgroundColor: '#ecfdf5' }} onPress={syncShopLogins} disabled={working}>
            <Text style={{ color: '#047857', fontSize: 12, fontWeight: '800' }}>Sync logins for existing shops</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.providerToolbar}>
          <View style={styles.providerSearchWrap}>
            <Ionicons name="search-outline" size={17} color="#6B7280" style={styles.providerSearchIcon} />
            <TextInput
              value={shopSearch}
              onChangeText={setShopSearch}
              placeholder="Search shops by name, phone, category, or area"
              placeholderTextColor="#6B7280"
              color="#111827"
              style={[styles.providerSearchInput, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            />
            {!!shopSearch && (
              <TouchableOpacity onPress={() => setShopSearch('')} style={styles.providerSearchClear} accessibilityRole="button" accessibilityLabel="Clear shop search">
                <Ionicons name="close-circle" size={19} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={styles.sectionHeading}>Local shop directory ({filtered.length})</Text>
        {filtered.map(shop => (
          <View key={shop.id} style={styles.card}>
            <View style={styles.boyCardTop}>
              <View style={styles.boyAvatarWrap}>
                <Ionicons name="storefront-outline" size={24} color="#047857" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{shop.name}</Text>
                <Text style={styles.meta}>{shop.category || 'Uncategorized'} · {shop.area || 'All areas'}</Text>
                <Text style={styles.meta}>{shop.phone}</Text>
                {!!shop.address && <Text style={styles.copy}>{shop.address}</Text>}
              </View>
              <View style={[styles.dutyBadge, shop.active === false ? styles.dutyBadgeOff : styles.dutyBadgeOn]}>
                <Text style={[styles.dutyBadgeText, shop.active === false ? styles.dutyBadgeTextOff : styles.dutyBadgeTextOn]}>
                  {shop.active === false ? 'Inactive' : 'Active'}
                </Text>
              </View>
            </View>
            <View style={styles.boyActions}>
              <TouchableOpacity style={styles.callProviderButton} onPress={() => callPhone(shop.phone)}>
                <Ionicons name="call-outline" size={15} color="#047857" />
                <Text style={styles.callProviderText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.callProviderButton} onPress={() => editShop(shop)}>
                <Ionicons name="create-outline" size={15} color="#047857" />
                <Text style={styles.callProviderText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.callProviderButton, { flex: 1.4 }]} onPress={() => toggleShopActive(shop)}>
                <Ionicons name={shop.active === false ? 'checkmark-circle-outline' : 'pause-circle-outline'} size={15} color="#047857" />
                <Text style={styles.callProviderText}>{shop.active === false ? 'Activate' : 'Deactivate'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteProviderButton} onPress={() => deleteShop(shop)}>
                <Ionicons name="trash-outline" size={15} color="#be123c" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {!filtered.length && (
          <Text style={styles.empty}>{shops.length ? 'No shops match this search.' : 'No local shops have been added yet.'}</Text>
        )}

        <Text style={styles.sectionHeading}>Shopkeeper logins ({shopLogins.length})</Text>
        {shopLogins.map(login => {
          const linkedShop = shops.find(shop => shop.id === login.shopId);
          return (
            <View key={login.id} style={styles.card}>
              <Text style={styles.cardTitle}>{login.name || 'Shopkeeper'} · {login.phone}</Text>
              <Text style={styles.meta}>Shop: {linkedShop?.name || login.shopId || '—'}</Text>
              <Text style={styles.meta}>Status: {login.active === false ? 'Inactive' : 'Active'}</Text>
            </View>
          );
        })}
        {!shopLogins.length && (
          <Text style={styles.empty}>No shopkeeper logins yet. Add a shop or use "Sync logins for existing shops".</Text>
        )}
      </>
    );
  };

  const renderAllTimeBoys = () => {
    const hasBoyFilters = Boolean(boySearch.trim()) ||
      boyStatusFilter !== 'all' ||
      boyAreaFilter !== 'all' ||
      boySort !== 'name';

    return (
      <>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Register All-Time Runner / Boy</Text>
          <Text style={styles.copy}>Permanent runners who can be assigned to any service. They appear at the top of the assign list.</Text>
          <TextInput value={boyName} onChangeText={setBoyName} placeholder="Full name" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={80} />
          <TextInput value={boyPhone} onChangeText={setBoyPhone} placeholder="Phone number" keyboardType="phone-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={15} />
          <TextInput value={boyVehicle} onChangeText={setBoyVehicle} placeholder="Vehicle (Bike / Cycle / On foot)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={40} />
          <TextInput value={boyArea} onChangeText={setBoyArea} placeholder="Area / Zone (e.g. Ward 5, Main Market)" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={80} />
          <TouchableOpacity style={styles.primaryButton} onPress={addAllTimeBoy} disabled={working}>
            <Text style={styles.primaryButtonText}>Add All-Time Boy</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.providerToolbar}>
          <View style={styles.providerSearchWrap}>
            <Ionicons name="search-outline" size={17} color="#6B7280" style={styles.providerSearchIcon} />
            <TextInput
              value={boySearch}
              onChangeText={setBoySearch}
              placeholder="Search name, phone, or area"
              placeholderTextColor="#6B7280"
              color="#111827"
              style={[styles.providerSearchInput, { color: '#111827', backgroundColor: '#FFFFFF' }]}
            />
            {!!boySearch && (
              <TouchableOpacity onPress={() => setBoySearch('')} style={styles.providerSearchClear} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={19} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[
              ['all', 'All'],
              ['on_duty', 'On Duty'],
              ['off_duty', 'Off Duty']
            ].map(([value, label]) => (
              <TouchableOpacity
                key={value}
                onPress={() => setBoyStatusFilter(value)}
                style={[styles.chip, boyStatusFilter === value && styles.chipSelected]}
              >
                <Text style={[styles.chipText, boyStatusFilter === value && styles.chipTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {['all', ...boyAreas].map(area => (
              <TouchableOpacity
                key={area}
                onPress={() => setBoyAreaFilter(area)}
                style={[styles.chip, boyAreaFilter === area && styles.chipSelected]}
              >
                <Text style={[styles.chipText, boyAreaFilter === area && styles.chipTextSelected]}>
                  {area === 'all' ? 'All Areas' : area}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.providerSortRow}>
            <Text style={styles.providerSortLabel}>Sort</Text>
            <View style={styles.providerSortControl}>
              {[
                ['name', 'Name (A–Z)'],
                ['most', 'Most Orders'],
                ['least', 'Least Orders']
              ].map(([value, label]) => (
                <TouchableOpacity key={value} onPress={() => setBoySort(value)} style={[styles.providerSortOption, boySort === value && styles.providerSortOptionActive]}>
                  <Text style={[styles.providerSortOptionText, boySort === value && styles.providerSortOptionTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.providerResultRow}>
            <Text style={styles.providerResultCount}>Showing {filteredBoys.length} of {allTimeBoys.length} runners</Text>
            {hasBoyFilters && (
              <TouchableOpacity onPress={resetBoyFilters} accessibilityRole="button" accessibilityLabel="Reset runner filters">
                <Text style={styles.providerResetText}>Reset filters</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {filteredBoys.map(boy => (
          <View key={boy.id} style={styles.boyCard}>
            <View style={styles.boyCardTop}>
              <View style={styles.boyAvatarWrap}>
                <Ionicons name="bicycle" size={24} color="#047857" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{boy.name}</Text>
                <Text style={styles.meta}>{boy.vehicle || 'Bike'} · {boy.area || 'All zones'}</Text>
                <Text style={styles.meta}>{boy.phone}</Text>
                <Text style={styles.meta}>{boyOrderCounts[boy.id] || 0} orders</Text>
              </View>
              <View style={[styles.dutyBadge, boy.status === 'on_duty' ? styles.dutyBadgeOn : styles.dutyBadgeOff]}>
                <Text style={[styles.dutyBadgeText, boy.status === 'on_duty' ? styles.dutyBadgeTextOn : styles.dutyBadgeTextOff]}>
                  {boy.status === 'on_duty' ? 'On Duty' : 'Off Duty'}
                </Text>
              </View>
            </View>
<View style={styles.boyActions}>
              <TouchableOpacity style={styles.callProviderButton} onPress={() => callPhone(boy.phone)}>
                <Ionicons name="call-outline" size={15} color="#047857" />
                <Text style={styles.callProviderText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.callProviderButton} onPress={() => whatsappPhone(boy.phone, { type: 'boy', boy }, language)}>
                <Ionicons name="logo-whatsapp" size={15} color="#047857" />
                <Text style={styles.callProviderText}>WhatsApp</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.callProviderButton, { flex: 1.5 }]} onPress={() => toggleBoyDuty(boy)}>
                <Ionicons name={boy.status === 'on_duty' ? 'pause-circle-outline' : 'play-circle-outline'} size={15} color="#047857" />
                <Text style={styles.callProviderText}>{boy.status === 'on_duty' ? 'Mark Off Duty' : 'Mark On Duty'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteProviderButton} onPress={() => deleteBoy(boy)}>
                <Ionicons name="trash-outline" size={15} color="#be123c" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {!filteredBoys.length && (
          <Text style={styles.empty}>{allTimeBoys.length ? 'No runners match these filters.' : 'No all-time boys registered yet.'}</Text>
        )}
      </>
    );
  };

  const renderOrderDetailsModal = () => {
    const booking = orderDetailsBooking;
    if (!booking) return null;
    const answers = booking.answers && typeof booking.answers === 'object' ? booking.answers : {};
    const detailRow = (label, value) => (
      <View key={label} style={styles.detailRow}>
        <Text style={styles.detailKey}>{label}</Text>
        <Text selectable style={styles.detailValue}>{String(value)}</Text>
      </View>
    );
    const rawDistance = Number(booking.serviceLocation?.distanceFromJhargramKm);
    const locationRows = [
      ['Address', booking.serviceLocation?.address],
      ['Latitude', booking.serviceLocation?.latitude],
      ['Longitude', booking.serviceLocation?.longitude],
      ['Distance from Jhargram', Number.isFinite(rawDistance) ? `${rawDistance.toFixed(1)} km` : null]
    ].filter(([, value]) => value !== null && value !== undefined && value !== '');
    const summaryRows = [
      ['Estimated budget', booking.estimatedBudget],
      ['Work scope', booking.workScope],
      ['Booking plan', booking.bookingPlanType],
      ['Platform fee status', booking.platformFeeStatus]
    ].filter(([, value]) => value !== null && value !== undefined && value !== '');
    const instructionRows = ['instructions', 'schedule', 'preferredDate', 'preferredTime']
      .filter(key => answers[key] != null && String(answers[key]).trim() !== '');
    const images = getOrderImageEntries(booking);

    return (
      <Modal
        visible={!!booking}
        transparent
        animationType="slide"
        onRequestClose={() => setOrderDetailsBooking(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.detailSheet}>
            <View style={styles.detailSheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Order Details &amp; Photos</Text>
                <Text style={styles.meta}>#{booking.orderNumber || booking.id} · {booking.serviceName || 'Service'}</Text>
              </View>
              <TouchableOpacity onPress={() => setOrderDetailsBooking(null)} accessibilityLabel="Close order details">
                <Ionicons name="close-circle" size={26} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.detailSheetScroll} contentContainerStyle={{ paddingBottom: 24 }}>
              <Text style={styles.detailSectionTitle}>Bajar / Market Items</Text>
              {parseMarketItems(booking.marketItems).length ? parseMarketItems(booking.marketItems).map((item, index) => (
                <View key={`${booking.id}-item-${index}`} style={styles.marketItemRow}>
                  <Text style={styles.marketItemName}>
                    {item.name}{item.quantity ? ` - ${item.quantity}` : ''}
                  </Text>
                </View>
              )) : <Text style={styles.meta}>No market items for this order.</Text>}

              <Text style={styles.detailSectionTitle}>Instructions & Schedule</Text>
              {instructionRows.length ? instructionRows.map(key => detailRow(key, answers[key]))
                : <Text style={styles.meta}>No instructions or schedule saved.</Text>}

              <Text style={styles.detailSectionTitle}>Location</Text>
              {locationRows.length ? locationRows.map(([label, value]) => detailRow(label, value))
                : <Text style={styles.meta}>No service location saved.</Text>}
              <View style={styles.detailLocationActions}>
                <TouchableOpacity style={styles.detailMapButton} onPress={() => openOrderLocation(booking)}>
                  <Ionicons name="map-outline" size={15} color="#047857" />
                  <Text style={styles.detailMapButtonText}>Open in Maps</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.detailCopyButton} onPress={copyOrderLocation} accessibilityRole="button" accessibilityLabel="Copy location">
                  <Ionicons name={locationCopied ? 'checkmark-circle-outline' : 'copy-outline'} size={15} color={locationCopied ? '#047857' : '#475569'} />
                  <Text style={[styles.detailCopyButtonText, locationCopied && styles.detailCopyButtonTextDone]}>
                    {locationCopied ? 'Copied!' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.detailSectionTitle}>Order Summary</Text>
              {summaryRows.length ? summaryRows.map(([label, value]) => detailRow(label, value))
                : <Text style={styles.meta}>No summary details saved.</Text>}

              <Text style={styles.detailSectionTitle}>Uploaded Photos</Text>
              {images.length ? images.map(entry => (
                <View key={`${entry.label}-${entry.uri}`} style={styles.photoCard}>
                  {entry.loadable ? (
                    <TouchableOpacity onPress={() => setImageViewerUri(entry.uri)} accessibilityLabel={`Zoom ${entry.label}`}>
                      <Image source={{ uri: entry.uri }} style={styles.detailThumb} resizeMode="cover" />
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.detailThumb, styles.photoUnavailable]}>
                      <Ionicons name="image-outline" size={20} color="#94a3b8" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.photoLabel}>{entry.label}</Text>
                    <Text style={styles.photoMeta} numberOfLines={1}>{entry.fileName}</Text>
                    {!entry.loadable && (
                      <Text style={styles.photoMeta}>Saved on customer device — unavailable here</Text>
                    )}
                    <TouchableOpacity style={styles.photoSaveBtn} onPress={() => saveOrderImage(entry)} disabled={savingImage}>
                      <Ionicons name="download-outline" size={13} color="#047857" />
                      <Text style={styles.photoSaveBtnText}>{savingImage ? 'Saving…' : 'Save Image'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )) : <Text style={styles.meta}>No uploaded photos for this order.</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  if (checkingAuth) return <View style={styles.center}><ActivityIndicator size="large" color="#059669" /></View>;

  if (!user) {
    return (
      <View style={styles.loginScreen}>
        <StatusBar style="dark" />
        <KeyboardSafeScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
          <View style={styles.loginCard}>
            <View style={styles.loginIcon}><Ionicons name="shield-checkmark" size={28} color="#059669" /></View>
            <Text style={styles.title}>ChotPot Admin</Text>
            <Text style={styles.copy}>Sign in with an authorized admin account.</Text>
            {!!error && <Text style={styles.error}>{error}</Text>}
            <TextInput value={email} onChangeText={setEmail} placeholder="Admin email" autoCapitalize="none" keyboardType="email-address" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TextInput value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
            <TouchableOpacity style={styles.primaryButton} onPress={login} disabled={working}>
              <Text style={styles.primaryButtonText}>{working ? 'Signing in…' : 'Sign in'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardSafeScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>ChotPot Admin</Text>
          <Text style={styles.meta}>{user.email || user.uid}</Text>
        </View>
        <TouchableOpacity
          onPress={() => changeLanguage(language === 'bn' ? 'en' : 'bn')}
          style={styles.languageToggle}
          accessibilityRole="button"
          accessibilityLabel={t('Dashboard & tools')}
        >
          <Ionicons name="language-outline" size={17} color="#047857" />
          <Text style={styles.languageToggleText}>{language === 'bn' ? 'বাং' : 'EN'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={logout} accessibilityRole="button" accessibilityLabel={t('Sign out')}>
          <Ionicons name="log-out-outline" size={22} color="#475569" />
        </TouchableOpacity>
      </View>
      {renderTabs()}
      {!!error && <Text style={styles.errorBanner}>{error}</Text>}
      {working && <ActivityIndicator style={styles.busy} color="#059669" />}
      <KeyboardSafeScrollView contentContainerStyle={styles.content}>
        {tab === 'dashboard' && renderDashboard()}
        {tab === 'orders' && !!focusedBookingId && (
          <Text style={styles.focusMessage}>Opened from notification · #{focusedBookingId}</Text>
        )}
        {tab === 'orders' && renderOrders()}
        {tab === 'providers' && renderProviders()}
        {tab === 'boys' && renderAllTimeBoys()}
        {tab === 'services' && renderServices()}
        {tab === 'shops' && renderShops()}
        {tab === 'payments' && renderPayments()}
        {tab === 'gallery' && renderGallery()}
        {tab === 'reviews' && (reviews.length ? renderReviews() : <Text style={styles.empty}>No reviews yet.</Text>)}
        {tab === 'users' && renderCustomers()}
      </KeyboardSafeScrollView>
      <Modal
        visible={!!providerModalBooking}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setProviderModalBookingId('');
          setProviderModalManualEntry(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.providerModal}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{providerModalManualEntry ? 'Add provider not in the list' : 'Select service provider'}</Text>
                {!!providerModalBooking && <Text style={styles.meta}>Service category: {providerModalBooking.availabilityId || providerModalBooking.formId}</Text>}
              </View>
              <TouchableOpacity onPress={() => {
                setProviderModalBookingId('');
                setProviderModalManualEntry(false);
              }} accessibilityLabel="Close provider selection">
                <Ionicons name="close-circle" size={25} color="#64748b" />
              </TouchableOpacity>
            </View>
            {providerModalManualEntry ? (
              <KeyboardSafeScrollView style={{ maxHeight: '60%' }} contentContainerStyle={{ paddingBottom: 24 }}>
                <Text style={styles.copy}>New provider will be saved in the Providers list under this booking’s service category.</Text>
                <TextInput value={newAssignedProviderName} onChangeText={setNewAssignedProviderName} placeholder="New provider name" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={100} />
                <TextInput value={newAssignedProviderPhone} onChangeText={setNewAssignedProviderPhone} placeholder="New provider phone" keyboardType="phone-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={40} />
                <TouchableOpacity style={styles.primaryButton} onPress={() => providerModalBooking && createProviderForOrder(providerModalBooking)} disabled={working}>
                  <Text style={styles.primaryButtonText}>Add to provider list</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => setProviderModalManualEntry(false)}>
                  <Text style={styles.secondaryButtonText}>Back to provider list</Text>
                </TouchableOpacity>
              </KeyboardSafeScrollView>
            ) : (
              <ScrollView style={styles.providerModalList}>
                {allTimeBoys.filter(b => b.status === 'on_duty').length > 0 && <>
                  <Text style={styles.label}>ALL-TIME BOYS (ON DUTY)</Text>
                  {allTimeBoys.filter(b => b.status === 'on_duty').map(boy => (
                    <TouchableOpacity key={boy.id} style={[styles.providerModalOption, { borderColor: '#a7f3d0' }]} onPress={() => {
                      if (!providerModalBooking) return;
                      setOrderDrafts(previous => ({
                        ...previous,
                        [providerModalBooking.id]: {
                          ...(previous[providerModalBooking.id] || {}),
                          status: orderDrafts[providerModalBooking.id]?.status || providerModalBooking.status,
                          providerId: null,
                          providerName: boy.name,
                          providerPhone: boy.phone
                        }
                      }));
                      setProviderModalBookingId('');
                      setProviderModalManualEntry(false);
                    }}>
                      <Ionicons name="bicycle" size={18} color="#047857" style={{ marginRight: 4 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.providerChoiceName}>{boy.name}</Text>
                        <Text style={styles.providerChoicePhone}>{boy.phone} · {boy.vehicle || 'Bike'} · {boy.area || 'All zones'}</Text>
                      </View>
                      <Text style={styles.badge}>On Duty</Text>
                    </TouchableOpacity>
                  ))}
                  <Text style={styles.label}>SERVICE PROVIDERS (AVAILABLE)</Text>
                </>}
                {modalProviderCandidates.map(provider => (
                  <TouchableOpacity key={provider.id} style={styles.providerModalOption} onPress={() => providerModalBooking && chooseOrderProvider(providerModalBooking, provider)}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.providerChoiceName}>{provider.name}</Text>
                      <Text style={styles.providerChoicePhone}>{provider.phone}</Text>
                    </View>
                    <Text style={styles.badge}>Available</Text>
                  </TouchableOpacity>
                ))}
                {!modalProviderCandidates.length && <Text style={styles.empty}>No available providers for this category.</Text>}
                <TouchableOpacity style={styles.newProviderOption} onPress={() => setProviderModalManualEntry(true)}>
                  <Ionicons name="person-add-outline" size={19} color="#047857" />
                  <Text style={styles.newProviderOptionText}>Not in the list — add new provider</Text>
                  <Ionicons name="chevron-forward" size={17} color="#047857" />
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
      <Modal
        visible={!!shopModalBooking}
        transparent
        animationType="slide"
        onRequestClose={() => setShopModalBookingId('')}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.providerModal}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Assign local shop</Text>
                {!!shopModalBooking && <Text style={styles.meta}>Order #{shopModalBooking.orderNumber || shopModalBooking.id} · {shopModalBooking.serviceName || 'Market order'}</Text>}
              </View>
              <TouchableOpacity onPress={() => setShopModalBookingId('')} accessibilityLabel="Close shop selection">
                <Ionicons name="close-circle" size={25} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.providerModalList}>
              {shops.filter(shop => shop.active !== false).map(shop => (
                <TouchableOpacity key={shop.id} style={styles.providerModalOption} onPress={() => shopModalBooking && assignShopToOrder(shopModalBooking, shop)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.providerChoiceName}>{shop.name}</Text>
                    <Text style={styles.providerChoicePhone}>{shop.category || 'Shop'} · {shop.area || 'All areas'} · {shop.phone}</Text>
                  </View>
                  {shopModalBooking?.shopId === shop.id && <Text style={styles.badge}>Current</Text>}
                </TouchableOpacity>
              ))}
              {!shops.filter(shop => shop.active !== false).length && <Text style={styles.empty}>No active shops yet. Add one in the Shops tab.</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        visible={!!payoutFormProvider}
        transparent
        animationType="slide"
        onRequestClose={() => setPayoutFormProvider(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.providerModal}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Record provider payout</Text>
                <Text style={styles.meta}>
                  {payoutFormProvider?.name || 'Provider'}{payoutFormSummary ? ` · Pending ₹${safeAmount(payoutFormSummary.pendingPayout).toLocaleString('en-IN')}` : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPayoutFormProvider(null)} accessibilityLabel="Close payout form">
                <Ionicons name="close-circle" size={25} color="#64748b" />
              </TouchableOpacity>
            </View>
            <KeyboardSafeScrollView style={{ maxHeight: '60%' }} contentContainerStyle={{ paddingBottom: 24 }}>
              <Text style={styles.label}>PAYOUT AMOUNT (₹)</Text>
              <TextInput value={payoutForm.amount} onChangeText={value => setPayoutForm(previous => ({ ...previous, amount: value.replace(/[^0-9.]/g, '') }))} placeholder="0" keyboardType="decimal-pad" placeholderTextColor="#6B7280" color="#111827" style={styles.input} />
              <Text style={styles.label}>PAYMENT MODE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {['UPI', 'Bank', 'Cash'].map(mode => (
                  <TouchableOpacity key={mode} onPress={() => setPayoutForm(previous => ({ ...previous, mode }))} style={[styles.chip, payoutForm.mode === mode && styles.chipSelected]}>
                    <Text style={[styles.chipText, payoutForm.mode === mode && styles.chipTextSelected]}>{mode}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={styles.label}>REFERENCE (OPTIONAL)</Text>
              <TextInput value={payoutForm.reference} onChangeText={value => setPayoutForm(previous => ({ ...previous, reference: value }))} placeholder="UPI / bank reference" placeholderTextColor="#6B7280" color="#111827" style={styles.input} maxLength={100} />
              <Text style={styles.label}>NOTE (OPTIONAL)</Text>
              <TextInput value={payoutForm.note} onChangeText={value => setPayoutForm(previous => ({ ...previous, note: value }))} placeholder="Add a note" placeholderTextColor="#6B7280" color="#111827" style={[styles.input, styles.multiline]} maxLength={300} multiline />
              <TouchableOpacity style={styles.addShopButton} onPress={recordProviderPayout} disabled={working}>
                <Text style={styles.addShopButtonText}>Save payout</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setPayoutFormProvider(null)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </KeyboardSafeScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        visible={!!providerHistoryTarget}
        transparent
        animationType="slide"
        onRequestClose={() => setProviderHistoryTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.providerModal}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Order History — {providerHistoryTarget?.name || ''}</Text>
                <Text style={styles.meta}>{providerHistoryTarget?.phone || ''}</Text>
              </View>
              <TouchableOpacity onPress={() => setProviderHistoryTarget(null)}>
                <Ionicons name="close-circle" size={25} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.providerModalList}>
              {(() => {
                if (!providerHistoryTarget) return null;
                const history = orders.filter(o =>
                  o.assignedProvider?.id === providerHistoryTarget.id ||
                  (providerHistoryTarget.phone && o.partnerPhone === providerHistoryTarget.phone) ||
                  (providerHistoryTarget.name && o.partnerName === providerHistoryTarget.name)
                );
                if (!history.length) return <Text style={styles.empty}>No orders found for this provider.</Text>;
                return history.map(o => (
                  <View key={o.id} style={styles.customerOrderCard}>
                    <Text style={styles.cardTitle}>{o.serviceName || 'Service'}</Text>
                    <Text style={styles.meta}>#{o.orderNumber || o.id}</Text>
                    <Text style={styles.meta}>Customer: {o.userName || '—'} · {o.userPhone || ''}</Text>
                    <Text style={styles.meta}>Status: {o.status || '—'}</Text>
                    <Text style={styles.meta}>Amount: ₹{o.paymentAmount ?? o.totalAmount ?? '—'}</Text>
                    <Text style={styles.meta}>Date: {formatAdminValue(o.createdAtServer || o.createdAt)}</Text>
                  </View>
                ));
              })()}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {renderOrderDetailsModal()}
      <Modal
        visible={!!imageViewerUri}
        transparent
        animationType="fade"
        onRequestClose={() => setImageViewerUri(null)}
      >
        <View style={styles.imageViewerBackdrop}>
          <TouchableOpacity style={styles.imageViewerClose} onPress={() => setImageViewerUri(null)} accessibilityLabel="Close image viewer">
            <Ionicons name="close-circle" size={32} color="#ffffff" />
          </TouchableOpacity>
          <ScrollView
            style={styles.imageViewerScroll}
            contentContainerStyle={styles.imageViewerScrollContent}
            minimumZoomScale={1}
            maximumZoomScale={4}
            bouncesZoom
            centerContent
          >
            {!!imageViewerUri && (
              <Image source={{ uri: imageViewerUri }} style={styles.imageViewerImage} resizeMode="contain" />
            )}
          </ScrollView>
          <TouchableOpacity style={styles.imageViewerSave} onPress={() => saveOrderImage({ uri: imageViewerUri, fileName: 'order-image.jpg', loadable: true })} disabled={savingImage}>
            <Ionicons name="download-outline" size={17} color="#ffffff" />
            <Text style={styles.imageViewerSaveText}>{savingImage ? 'Saving…' : 'Save Image'}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loginScreen: { flex: 1, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', padding: 22 },
  loginCard: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 22, padding: 22 },
  loginIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ecfdf5', paddingHorizontal: 18, paddingTop: 30, paddingBottom: 12 },
  languageToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  languageToggleText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  title: { color: '#0f172a', fontSize: 20, fontWeight: '900' },
  meta: { color: '#64748b', fontSize: 11, marginTop: 4 },
  tabs: { flexGrow: 0, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#d1fae5' },
  tabContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, gap: 6 },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: '#f8fafc' },
  tabActive: { backgroundColor: '#d1fae5' },
  tabIconWrap: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  tabIconWrapActive: { backgroundColor: '#ffffff' },
  tabText: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  tabTextActive: { color: '#047857' },
  content: { padding: 14, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 15, padding: 14, marginBottom: 11, shadowColor: '#0f172a', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  dashboardHero: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#047857', borderRadius: 18, padding: 16, marginBottom: 11 },
  dashboardHeroIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center' },
  dashboardHeroTitle: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
  dashboardHeroCopy: { color: '#d1fae5', fontSize: 11, lineHeight: 16, marginTop: 3 },
  rangePicker: { flexDirection: 'row', alignSelf: 'flex-start', gap: 4, backgroundColor: '#F1F5F9', borderRadius: 10, padding: 4, marginBottom: 12 },
  rangeButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  rangeButtonSelected: { backgroundColor: '#0F766E' },
  rangeButtonText: { color: '#64748B', fontSize: 11, fontWeight: '800' },
  rangeButtonTextSelected: { color: '#FFFFFF', fontWeight: '900' },
  chartCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, padding: 13, marginBottom: 12, shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },
  chartRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 11 },
  chartLabel: { width: 70, color: '#475569', fontSize: 10, fontWeight: '700' },
  chartTrack: { flex: 1, height: 9, backgroundColor: '#f1f5f9', borderRadius: 5, overflow: 'hidden' },
  chartBar: { height: '100%', borderRadius: 5 },
  chartValue: { width: 40, textAlign: 'right', color: '#0f172a', fontSize: 10, fontWeight: '800' },
  barChart: { height: 150, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', gap: 3, marginTop: 12 },
  barColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  barValue: { color: '#334155', fontSize: 8, fontWeight: '800', marginBottom: 4, maxWidth: '100%' },
  barColumnTrack: { width: '70%', height: 105, justifyContent: 'flex-end', backgroundColor: '#f1f5f9', borderRadius: 6, overflow: 'hidden' },
  barColumnFill: { width: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  barLabel: { color: '#64748b', fontSize: 8, marginTop: 5, maxWidth: '100%' },
  pieLayout: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
  pieLegend: { flex: 1, gap: 8 },
  pieLegendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pieSwatch: { width: 9, height: 9, borderRadius: 5 },
  pieLegendLabel: { flex: 1, color: '#475569', fontSize: 10, fontWeight: '700' },
  pieLegendValue: { color: '#0f172a', fontSize: 10, fontWeight: '900' },
  emptyChart: { color: '#94a3b8', fontSize: 11, textAlign: 'center', paddingVertical: 26 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  metricCard: { width: '47%', minHeight: 96, flexGrow: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, padding: 12, shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 5, elevation: 1 },
  metricValue: { color: '#0F172A', fontSize: 22, fontWeight: '900', marginTop: 7 },
  metricLabel: { color: '#475569', fontSize: 12, fontWeight: '700' },
  sectionHeading: { color: '#0f172a', fontSize: 14, fontWeight: '900', marginTop: 10, marginBottom: 8 },
  focusedCard: { borderColor: '#059669', borderWidth: 2 },
  orderCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  adminQrPreview: { width: 180, height: 180, alignSelf: 'center', marginTop: 10 },
  userSearch: { marginTop: 16 },
  userCard: { marginTop: 9 },
  customerOrderCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 13, padding: 12, marginBottom: 9 },
  customerOrderHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 6 },
  timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#059669', marginTop: 4 },
  timelineStatus: { color: '#0f172a', fontSize: 11, fontWeight: '800' },
  timelineMeta: { color: '#64748b', fontSize: 10, lineHeight: 14, marginTop: 2 },
  paymentHistory: { padding: 9, backgroundColor: '#f8fafc', borderRadius: 9, marginBottom: 7 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  detailKey: { width: '34%', color: '#64748b', fontSize: 10, fontWeight: '700' },
  detailValue: { flex: 1, color: '#334155', fontSize: 10, lineHeight: 15 },
  focusMessage: { color: '#047857', fontSize: 11, fontWeight: '800', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { color: '#0f172a', fontSize: 14, fontWeight: '800' },
  badge: { color: '#047857', backgroundColor: '#ecfdf5', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '800' },
  copy: { color: '#475569', fontSize: 12, marginTop: 7, lineHeight: 18 },
  label: { color: '#64748b', fontWeight: '800', fontSize: 10, marginTop: 12, marginBottom: 5 },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 4, paddingVertical: 6, alignItems: 'center' },
  chip: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, minHeight: 34, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', flexShrink: 0 },
  chipSelected: { borderColor: '#15803d', backgroundColor: '#15803d' },
  chipText: { color: '#1f2937', fontSize: 12, fontWeight: '700', lineHeight: 16 },
  chipTextSelected: { color: '#ffffff', fontWeight: '800' },
  providerChoice: { backgroundColor: '#f0fdf4', borderRadius: 10, padding: 9, marginRight: 4 },
  providerChoiceSelected: { borderWidth: 2, borderColor: '#059669' },
  providerChoiceName: { color: '#065f46', fontSize: 11, fontWeight: '800' },
  providerChoicePhone: { color: '#64748b', fontSize: 10, marginTop: 3 },
  providerCardActions: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 },
  callProviderButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 40, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10 },
  callProviderText: { color: '#047857', fontSize: 12, fontWeight: '800' },
  locationSharingStatus: { color: '#047857', fontSize: 11, fontWeight: '800', marginTop: 10 },
  locationActionRow: { flexDirection: 'row', gap: 8, marginTop: 9 },
  locationActionButton: { flex: 1, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 9 },
  locationActionDisabled: { opacity: 0.45 },
  locationActionText: { color: '#047857', fontSize: 10, fontWeight: '800' },
  locationDisclaimer: { color: '#64748b', fontSize: 9, lineHeight: 14, marginTop: 7 },
  accountStatus: { color: '#047857', fontSize: 11, fontWeight: '800', marginTop: 10 },
  accountStatusDisabled: { color: '#be123c' },
  accountAction: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 10, backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', marginTop: 8 },
  accountActionEnable: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  accountActionText: { color: '#be123c', fontSize: 11, fontWeight: '800' },
  accountActionTextEnable: { color: '#047857' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.5)' },
  providerModal: { maxHeight: '82%', backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28 },
  providerModalList: { marginTop: 12 },
  providerModalOption: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 12, padding: 12, marginBottom: 8 },
  newProviderOption: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 12, padding: 13, marginTop: 8 },
  newProviderOptionText: { flex: 1, color: '#047857', fontSize: 12, fontWeight: '800' },
  providerActions: { alignItems: 'center', gap: 8 },
  deleteProviderButton: { width: 34, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff1f2', borderRadius: 9 },
  input: { borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: '#111827', backgroundColor: '#fff', marginTop: 9, fontSize: 13 },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  primaryButton: { backgroundColor: '#059669', alignItems: 'center', borderRadius: 12, paddingVertical: 18, marginTop: 10 },
  primaryButtonText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  addShopButton: { backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12, minHeight: 44, marginTop: 10, alignSelf: 'flex-start' },
  addShopButtonText: { color: '#fff', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  secondaryButton: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', alignItems: 'center', borderRadius: 12, paddingVertical: 16, marginTop: 9, marginBottom: 10 },
  secondaryButtonText: { color: '#047857', fontSize: 17, fontWeight: '800' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  hourRow: { flexDirection: 'row', gap: 8 },
  hourInput: { flex: 1 },
  visibilityButton: { borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, padding: 11, marginTop: 10 },
  visibilityEnabled: { borderColor: '#059669', backgroundColor: '#ecfdf5' },
  visibilityText: { color: '#64748b', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  visibilityTextEnabled: { color: '#047857' },
  replyPreview: { color: '#047857', fontSize: 12, marginTop: 7, fontWeight: '700' },
  replyToggle: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingVertical: 8, paddingHorizontal: 9, marginTop: 8, borderRadius: 9, backgroundColor: '#ecfdf5' },
  replyToggleText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 30 },
  error: { color: '#b91c1c', fontSize: 12, marginVertical: 10 },
  errorBanner: { color: '#b91c1c', fontSize: 11, paddingHorizontal: 14, paddingTop: 8 },
  busy: { position: 'absolute', top: 78, right: 12, zIndex: 2 },

  // Order card
  orderCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderServiceIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  orderQuickActions: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 4 },
  orderQuickBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#a7f3d0' },
  orderQuickBtnText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  providerDropdown: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, padding: 12, marginTop: 9, backgroundColor: '#f0fdf4' },
  providerDropdownLabel: { color: '#64748b', fontSize: 10, fontWeight: '700' },
  providerDropdownValue: { color: '#0f172a', fontSize: 13, fontWeight: '700', marginTop: 2 },

  // Provider cards
  providerCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  providerAvatarWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  providerOrderCount: { color: '#64748b', fontSize: 10, fontWeight: '700' },
  badgeGreen: { backgroundColor: '#d1fae5', color: '#047857' },
  badgeAmber: { backgroundColor: '#fef3c7', color: '#92400e' },
  badgeRed: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  historyProviderButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 36, backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 10 },
  historyProviderText: { color: '#2563eb', fontSize: 11, fontWeight: '800' },

  // All-Time Boys
  boyCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  boyCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  boyAvatarWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  boyActions: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  dutyBadge: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1 },
  dutyBadgeOn: { backgroundColor: '#d1fae5', borderColor: '#6ee7b7' },
  dutyBadgeOff: { backgroundColor: '#fee2e2', borderColor: '#fca5a5' },
  dutyBadgeText: { fontSize: 10, fontWeight: '800' },
  dutyBadgeTextOn: { color: '#047857' },
  dutyBadgeTextOff: { color: '#b91c1c' },

  // Subscription box in user detail
  subscriptionBox: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 14, padding: 13, marginTop: 12, marginBottom: 8 },
  subscriptionTitle: { color: '#065f46', fontSize: 13, fontWeight: '900', marginBottom: 8 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  subText: { color: '#0f172a', fontSize: 12, fontWeight: '700', flex: 1 },
  subMeta: { color: '#64748b', fontSize: 11, marginTop: 4 },
  subActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  subActionBtn: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10, backgroundColor: '#059669' },
  subActionText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  subActionBtnSecondary: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0' },
  subActionTextSecondary: { color: '#047857', fontSize: 11, fontWeight: '800' },
  subActionBtnDanger: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10, backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3' },
  subActionTextDanger: { color: '#be123c', fontSize: 11, fontWeight: '800' },

  // Plan pill on user list cards
  planPill: { backgroundColor: '#ede9fe', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  planPillText: { color: '#6d28d9', fontSize: 10, fontWeight: '800' },

  // Order details modal and image viewer
  detailSheet: { maxHeight: '86%', backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 16 },
  detailSheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  detailSheetScroll: { paddingHorizontal: 18 },
  detailSectionTitle: { color: '#0f172a', fontSize: 13, fontWeight: '900', marginTop: 16, marginBottom: 6 },
  marketItemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  marketItemName: { flex: 1, color: '#334155', fontSize: 12, fontWeight: '700' },
  marketItemQty: { color: '#047857', fontSize: 12, fontWeight: '800' },
  detailMapButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, marginTop: 8, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10 },
  detailMapButtonText: { color: '#047857', fontSize: 12, fontWeight: '800' },
  photoCard: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 10, marginBottom: 8 },
  detailThumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#e2e8f0' },
  photoUnavailable: { alignItems: 'center', justifyContent: 'center' },
  photoLabel: { color: '#0f172a', fontSize: 12, fontWeight: '800' },
  photoMeta: { color: '#64748b', fontSize: 10, marginTop: 2, lineHeight: 14 },
  photoSaveBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, marginTop: 7, borderRadius: 8, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0' },
  photoSaveBtnText: { color: '#047857', fontSize: 10, fontWeight: '800' },
  imageViewerBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.94)' },
  imageViewerClose: { position: 'absolute', top: 44, right: 18, zIndex: 3 },
  imageViewerScroll: { flex: 1, marginTop: 80, marginBottom: 90 },
  imageViewerScrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  imageViewerImage: { width: '100%', height: 460 },
  imageViewerSave: { position: 'absolute', bottom: 34, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#059669', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 13 },
  imageViewerSaveText: { color: '#fff', fontSize: 14, fontWeight: '800' },

  // Providers toolbar, search, filters and compact expandable pills
  providerToolbar: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 15, padding: 12, marginBottom: 11 },
  providerSearchWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 10 },
  providerSearchIcon: { marginRight: 7 },
  providerSearchInput: { flex: 1, minHeight: 42, fontSize: 13, color: '#111827', backgroundColor: '#FFFFFF' },
  providerSearchClear: { padding: 6 },
  providerSortRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  providerSortLabel: { color: '#64748b', fontSize: 11, fontWeight: '800' },
  providerSortControl: { flex: 1, flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 10, padding: 4 },
  providerSortOption: { flex: 1, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, minHeight: 36, justifyContent: 'center' },
  providerSortOptionActive: { backgroundColor: '#15803d', shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  providerSortOptionText: { color: '#1f2937', fontSize: 11, fontWeight: '700', lineHeight: 16 },
  providerSortOptionTextActive: { color: '#ffffff', fontWeight: '800' },
  providerResultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  providerResultCount: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  providerResetText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  providerPill: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, marginBottom: 9, overflow: 'hidden' },
  providerPillExpanded: { borderColor: '#a7f3d0', shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  providerPillHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11 },
  providerInitials: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  providerInitialsText: { color: '#047857', fontSize: 13, fontWeight: '900' },
  providerPillName: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  providerPillCategory: { color: '#64748b', fontSize: 10, marginTop: 2 },
  providerPillRight: { alignItems: 'flex-end', gap: 4, maxWidth: 110 },
  providerStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f1f5f9', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, maxWidth: 110 },
  providerStatusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#64748b' },
  dotGreen: { backgroundColor: '#059669' },
  dotAmber: { backgroundColor: '#d97706' },
  dotRed: { backgroundColor: '#be123c' },
  providerStatusText: { color: '#475569', fontSize: 9, fontWeight: '800' },
  providerChevron: { marginLeft: 2 },
  providerPillDetails: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 },
  providerDetailRow: { flexDirection: 'row', gap: 10, paddingVertical: 3 },
  providerDetailLabel: { width: 48, color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  providerDetailValue: { flex: 1, color: '#334155', fontSize: 12, fontWeight: '700' },
  chipBusy: { opacity: 0.6 },

  // Orders search, filters, sort and detail location actions
  orderToolbar: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 15, padding: 12, marginBottom: 11 },
  orderSearchWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 10 },
  orderSearchIcon: { marginRight: 7 },
  orderSearchInput: { flex: 1, minHeight: 42, fontSize: 13, color: '#111827', backgroundColor: '#FFFFFF' },
  orderSearchClear: { padding: 6 },
  orderFilterPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, minHeight: 34, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  orderFilterPillActive: { borderColor: '#15803d', backgroundColor: '#15803d' },
  orderFilterPending: { borderColor: '#fcd34d', backgroundColor: '#fffbeb' },
  orderFilterPendingActive: { borderColor: '#d97706', backgroundColor: '#fef3c7' },
  orderPendingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#d97706' },
  orderFilterPillText: { color: '#1f2937', fontSize: 11, fontWeight: '800', lineHeight: 16 },
  orderFilterPillTextActive: { color: '#ffffff', fontWeight: '900' },
  orderFilterPendingText: { color: '#92400e', fontWeight: '800' },
  orderFilterPendingTextActive: { color: '#92400e', fontWeight: '900' },
  orderSortRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  orderSortLabel: { color: '#64748b', fontSize: 11, fontWeight: '800' },
  orderSortControl: { flex: 1, flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 10, padding: 4 },
  orderSortOption: { flex: 1, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, minHeight: 36, justifyContent: 'center' },
  orderSortOptionActive: { backgroundColor: '#15803d', shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  orderSortOptionText: { color: '#1f2937', fontSize: 11, fontWeight: '700', lineHeight: 16 },
  orderSortOptionTextActive: { color: '#ffffff', fontWeight: '800' },
  orderResultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  orderResultCount: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  orderResetText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  detailLocationActions: { flexDirection: 'row', gap: 8 },
  detailCopyButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, marginTop: 8, paddingHorizontal: 14, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10 },
  detailCopyButtonText: { color: '#475569', fontSize: 12, fontWeight: '800' },
  detailCopyButtonTextDone: { color: '#047857' },

  // Distance-based suggested pricing
  suggestedCard: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 12, padding: 12, marginTop: 10 },
  suggestedTitle: { color: '#0f172a', fontSize: 12, fontWeight: '900' },
  suggestedAmount: { color: '#047857', fontSize: 18, fontWeight: '900' },
  suggestedBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6, marginBottom: 4 },
  suggestedNightBadge: { backgroundColor: '#e0e7ff', color: '#4338ca', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3, fontSize: 10, fontWeight: '800' },
  suggestedRainBadge: { backgroundColor: '#e0f2fe', color: '#0369a1', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3, fontSize: 10, fontWeight: '800' },
  suggestedNeutralBadge: { backgroundColor: '#f1f5f9', color: '#64748b', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3, fontSize: 10, fontWeight: '800' },
  suggestedUseButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 9, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0' },
  suggestedUseText: { color: '#047857', fontSize: 11, fontWeight: '800' },

  // Dashboard redesign
  attentionCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 12, padding: 10, marginBottom: 10 },
  attentionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  attentionItem: { flex: 1, minWidth: 100, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fefce8', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 10, padding: 10 },
  attentionWarning: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  attentionLabel: { color: '#64748b', fontSize: 10, fontWeight: '700' },
  attentionCount: { color: '#0f172a', fontSize: 16, fontWeight: '900' },

  // BarChartWithValues
  barChart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 160, paddingTop: 20 },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  barColumnTrack: { width: '100%', height: '100%', backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' },
  barColumnFill: { width: '100%', borderRadius: 4 },
  barValue: { color: '#0f172a', fontSize: 10, fontWeight: '800' },
  barLabel: { color: '#64748b', fontSize: 9, textAlign: 'center', marginTop: 2 },

  // User toolbar styles
  userToolbar: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 15, padding: 12, marginBottom: 11 },
  userSearchWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 10 },
  userSearchIcon: { marginRight: 7 },
  userSearchInput: { flex: 1, minHeight: 42, fontSize: 13, color: '#111827', backgroundColor: '#FFFFFF' },
  userSearchClear: { padding: 6 },
  userSortOption: { flex: 1, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, minHeight: 36, justifyContent: 'center', backgroundColor: '#f1f5f9', marginHorizontal: 2 },
  userSortOptionActive: { backgroundColor: '#15803d', shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  userSortOptionText: { color: '#1f2937', fontSize: 11, fontWeight: '700', lineHeight: 16 },
  userSortOptionTextActive: { color: '#ffffff', fontWeight: '800' },
  userResultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  userResultCount: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  userResetText: { color: '#047857', fontSize: 11, fontWeight: '800' },

  // Modern compact operations dashboard
  opsHeader: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 14, marginBottom: 12, shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },
  opsHeaderTop: { marginBottom: 10 },
  opsHeaderTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  opsLiveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#15803D', shadowColor: '#15803D', shadowOpacity: 0.5, shadowRadius: 3, elevation: 2 },
  opsHeaderTitle: { color: '#0F172A', fontSize: 15, fontWeight: '900', flex: 1 },
  opsHeaderDate: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  opsHeaderSub: { color: '#64748B', fontSize: 11, marginTop: 5, fontWeight: '600' },
  opsHeaderPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opsPendingPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FCD34D', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 8 },
  opsPendingPillText: { color: '#92400E', fontSize: 11, fontWeight: '800' },
  opsPricingPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 8 },
  opsPricingPillText: { color: '#0F766E', fontSize: 11, fontWeight: '800' },
  opsPricingMode: { color: '#64748B', fontSize: 9, fontWeight: '800', marginLeft: 2 },
  opsPricingModeActive: { color: '#B45309' },
  opsIdlePill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E5E7EB' },
  opsIdlePillText: { color: '#475569', fontSize: 10, fontWeight: '700' },
  metricIconBadge: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginTop: 3 },
  opsCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  opsTotal: { color: '#0F766E', fontSize: 11, fontWeight: '900', textAlign: 'right' },
  opsBarChart: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 124, marginTop: 6, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  opsBarColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  opsBarValue: { color: '#475569', fontSize: 10, fontWeight: '800', marginBottom: 3 },
  opsBarValueActive: { color: '#0F766E', fontSize: 11 },
  opsBarTrack: { width: '72%', height: 86, justifyContent: 'flex-end' },
  opsBarFill: { width: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6, minHeight: 0 },
  opsBarFillActive: { borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  opsBarLabel: { color: '#64748B', fontSize: 10, fontWeight: '700', marginTop: 6, textAlign: 'center' },
  opsBarLabelActive: { color: '#0F766E', fontWeight: '900' },
  opsMiniRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  opsMiniLabel: { width: 96, color: '#334155', fontSize: 10, fontWeight: '700', lineHeight: 13 },
  opsMiniTrack: { flex: 1, height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden' },
  opsMiniBar: { height: '100%', borderRadius: 4, backgroundColor: '#15803D' },
  opsMiniValueWrap: { minWidth: 52, alignItems: 'flex-end' },
  opsMiniValue: { color: '#0F172A', fontSize: 11, fontWeight: '900' },
  opsMiniShare: { color: '#94A3B8', fontSize: 9, fontWeight: '700', marginTop: 1 },
  opsPieLayout: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  opsPieWrap: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center' },
  opsPieCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  opsPieCount: { color: '#0F172A', fontSize: 18, fontWeight: '900' },
  opsPieCaption: { color: '#94A3B8', fontSize: 9, fontWeight: '700' },
  opsPieLegend: { flex: 1, gap: 7 },
  opsLegendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  opsLegendDot: { width: 8, height: 8, borderRadius: 4 },
  opsLegendLabel: { flex: 1, color: '#334155', fontSize: 10, fontWeight: '700', lineHeight: 13 },
  opsLegendValue: { color: '#0F172A', fontSize: 11, fontWeight: '900' },
  opsFleetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  opsFleetLabel: { width: 76, color: '#475569', fontSize: 10, fontWeight: '800' },
  opsFleetPills: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  opsFleetPill: { minWidth: 56, alignItems: 'center', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6 },
  opsFleetPillValue: { color: '#0F172A', fontSize: 13, fontWeight: '900' },
  opsFleetPillLabel: { color: '#94A3B8', fontSize: 9, fontWeight: '700', marginTop: 1 },
});
