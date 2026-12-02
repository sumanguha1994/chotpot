import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, Image, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { createBookingDirectly } from '../services/bookingService';
import { getFreeBookingState } from '../services/freeQuota';
import { BOOKING_FORMS } from '../config/bookingForms';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';

const MARKET_HINTS = {
  freshMarket: 'Add vegetables, fruit, and quantities to your checklist.',
  meatMarket: 'Add the fish, meat, or poultry and the quantity you need.',
  medicineMarket: 'Add medicine names and quantities. Attach a prescription or medicine photo if useful.',
  pujaMarket: 'Add flowers, puja items, and quantities.',
  customMarket: 'Add any items you want the runner to pick up.'
};
const BILL_NOTICE_FORMS = ['medicineMarket', 'restaurantOrder'];
const ESTIMATE_FORMS = ['freshMarket', 'meatMarket', 'restaurantOrder', 'pujaMarket', 'customMarket'];

const parseTime = value => {
  const match = String(value || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  return ((hour % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + minute;
};

const isWithinServiceHours = (minutes, availability) => (
  minutes != null && minutes >= availability.startHour * 60 && minutes < availability.endHour * 60
);

const getISTMinutes = () => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date());
    const h = Number(parts.find(p => p.type === 'hour')?.value);
    const m = Number(parts.find(p => p.type === 'minute')?.value);
    if (Number.isFinite(h) && Number.isFinite(m)) return h * 60 + m;
  } catch (_) {}
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

const formatServiceHours = availability => {
  const formatHour = hour => {
    const normalized = hour % 24;
    return `${normalized % 12 || 12}:00 ${normalized < 12 ? 'AM' : 'PM'}`;
  };
  return `${formatHour(availability.startHour)} – ${formatHour(availability.endHour)}`;
};

export default function BookingScreen({ topClearance, user, service, serviceLocation, language = 'en', pricingRules, onBack, onOrderCreated }) {
  const t = value => tr(language, value);
  const safeNum = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const activeSurges = [
    pricingRules?.nightMode && { key: 'night', pct: safeNum(pricingRules.nightHikePercent) || 15 },
    pricingRules?.rainMode && { key: 'rain', pct: safeNum(pricingRules.rainHikePercent) || 40 }
  ].filter(Boolean);
  const resolvedFormId = service.name === 'Ambulance' ? 'ambulance' : service.name === 'Hospital Aaya' ? 'hospitalAaya' : (service.formId || 'homeService');
  const form = BOOKING_FORMS[resolvedFormId] || BOOKING_FORMS[service.formId] || BOOKING_FORMS.homeService;
  const [answers, setAnswers] = useState({});
  const [listItem, setListItem] = useState('');
  const [listQuantity, setListQuantity] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [marketItems, setMarketItems] = useState(() => (
    service.marketItems?.map((item, index) => ({
      id: item.id || `repeat-${index}`,
      name: item.name,
      quantity: item.quantity || item.qty || '',
      checked: false
    })) || []
  ));
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [timeUnavailable, setTimeUnavailable] = useState(false);
  const [timeUnavailableReason, setTimeUnavailableReason] = useState('This time is outside service hours.');
  const [paymentSettings, setPaymentSettings] = useState({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('per_booking');
  const [paymentTxId, setPaymentTxId] = useState('');
  const [pendingPayload, setPendingPayload] = useState(null);

  useEffect(() => {
    return onSnapshot(doc(db, 'appSettings', 'public'), snapshot => {
      setPaymentSettings(snapshot.exists() ? snapshot.data() : {});
    }, error => {
      console.warn('Could not load payment settings for booking:', error);
    });
  }, []);

  const checkedCount = useMemo(() => marketItems.filter(item => item.checked).length, [marketItems]);
  const setAnswer = (key, value) => setAnswers(current => ({ ...current, [key]: value }));

  const addListItem = () => {
    if (!listItem.trim()) return Alert.alert('Add an item', 'Enter an item name for your shopping list.');
    if (marketItems.length >= 60) return Alert.alert('Shopping list is full', 'You can add up to 60 items to a booking.');
    setMarketItems(current => [...current, {
      id: `${Date.now()}-${Math.random()}`,
      name: listItem.trim(),
      quantity: listQuantity.trim(),
      checked: false
    }]);
    setListItem('');
    setListQuantity('');
  };

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Photo access needed', 'Allow photo library access to attach a photo or slip.');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8
    });
    if (!result.canceled) setPhoto(result.assets[0]);
  };

  const executeBooking = async (txId = null, planType = 'per_booking', planAmount = 3) => {
    if (!pendingPayload) return;
    setSaving(true);
    let savedToFirebase = false;
    let savedOrder;
    try {
      const response = await createBookingDirectly({ uid: user.uid, payload: pendingPayload });
      savedOrder = response.booking;
      savedToFirebase = true;

      if (txId && txId.trim()) {
        try {
          const reqRef = doc(db, 'paymentRequests', `${user.uid}_${savedOrder.id}`);
          await setDoc(reqRef, {
            bookingId: savedOrder.id,
            orderNumber: savedOrder.orderNumber,
            userId: user.uid,
            userName: user.name || '',
            userPhone: user.phone || '',
            amount: planAmount,
            planType,
            transactionId: txId.trim(),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (paymentErr) {
          console.warn('Payment request auto-submission notice:', paymentErr);
        }
      }
    } catch (error) {
      console.error('Failed to create booking:', error);
      const isPermissionDenied = error.code === 'permission-denied';
      Alert.alert(
        isPermissionDenied ? t('Booking rules need publishing') : t('Could not send request'),
        isPermissionDenied
          ? t('Publish the updated Firestore rules from the project folder: firebase deploy --only firestore:rules --project chotpot-af0bd. Then retry your booking.')
          : error.message || t('Check your connection and Firestore booking rules, then try again.')
      );
      return;
    } finally {
      setSaving(false);
      setShowPaymentModal(false);
      setPendingPayload(null);
    }
    setConfirmation({ order: { ...savedOrder, syncStatus: savedToFirebase ? 'synced' : 'local-only' }, savedToFirebase });
  };

  const handleConfirm = async () => {
    if (!serviceLocation) return Alert.alert('Find your location first', 'Pull down on the home screen to check your location and service availability.');
    if (!serviceLocation.withinServiceArea) return Alert.alert('Outside service area', 'ChotPot currently serves within 20 km of Jhargram.');
    if (form.market && marketItems.length === 0 && !photo) {
      return Alert.alert(t('Add items or slip'), t('Add at least one item to your runner checklist or upload a photo of your handwritten item list.'));
    }
    const missingField = form.fields?.find(field => field.required && !String(answers[field.key] || '').trim());
    if (missingField) return Alert.alert(t('Required information'), `${t('Please complete')}: ${t(missingField.label)}.`);
    const invalidQuantityField = form.fields?.find(field => field.min && (
      Number(answers[field.key]) < field.min || (field.integer && !Number.isInteger(Number(answers[field.key])))
    ));
    if (invalidQuantityField) return Alert.alert(t('Check the quantity'), `${t(invalidQuantityField.label)}: ${t('Enter a whole number of cylinders, at least')} ${invalidQuantityField.min}.`);
    const restrictedHours = service.availability && !(service.availability.startHour === 0 && service.availability.endHour === 24);
    if (restrictedHours && answers.schedule === 'As soon as possible') {
      const currentMinutes = getISTMinutes();
      if (!isWithinServiceHours(currentMinutes, service.availability)) {
        return Alert.alert(`⏰ ${t('Service unavailable now')}`, `${t('This service is available')}: ${t(service.timeWindowLabel || formatServiceHours(service.availability))}. ${t('Please choose a time within service hours.')}`);
      }
    }
    if (restrictedHours && ['Today', 'Choose a time'].includes(answers.schedule)) {
      const selectedMinutes = parseTime(answers.preferredTime);
      if (answers.schedule === 'Today' && !answers.preferredTime?.trim()) {
        return Alert.alert(`⏰ ${t('Choose a time')}`, t('Enter the time you need the service today.'));
      }
      if (!isWithinServiceHours(selectedMinutes, service.availability)) {
        setTimeUnavailable(true);
        setTimeUnavailableReason('This time is outside service hours.');
        return Alert.alert(`⏰ ${t('Service unavailable at that time')}`, `${t('This service is available')}: ${t(service.timeWindowLabel || formatServiceHours(service.availability))}. ${t('Please choose a time within service hours.')}`);
      }
      if (answers.schedule === 'Today') {
        const currentMinutes = getISTMinutes();
        if (selectedMinutes < currentMinutes) {
          setTimeUnavailable(true);
          setTimeUnavailableReason('The selected time has already passed. Please choose a future time today.');
          return Alert.alert(`⏰ ${t('Choose a later time')}`, t('The selected time has already passed. Please choose a future time today.'));
        }
      }
      setTimeUnavailable(false);
    }
    if (answers.schedule === 'Choose a time' && !answers.preferredDate) {
      return Alert.alert(t('Choose a date'), t('Choose a date for your booking.'));
    }

    const payload = {
      formId: resolvedFormId,
      serviceName: service.name,
      serviceHours: service.timeWindowLabel || null,
      availability: service.availability || null,
      prioritySurchargePercentRange: form.driver && answers.requestType === 'Immediate request'
        ? { min: form.driverSurchargeMinPercent, max: form.driverSurchargeMaxPercent }
        : null,
      serviceLocation,
      workScope: answers.plan || answers.duration || answers.shiftType || form.title,
      answers,
      marketItems: form.market ? marketItems : [],
      estimatedBudget: ESTIMATE_FORMS.includes(resolvedFormId) && estimatedBudget.trim() ? Number(estimatedBudget) : null,
      medicinePhoto: photo ? { uri: photo.uri, fileName: photo.fileName || 'slip-photo' } : null,
      slipPhoto: photo ? { uri: photo.uri, fileName: photo.fileName || 'slip-photo' } : null,
    };

    const quota = getFreeBookingState(user);
    const quotaExempt = service.name === 'Ambulance';
    const activePlan = user.activeBookingPlan;
    const planExpiry = activePlan?.expiresAt?.toMillis ? activePlan.expiresAt.toMillis() : (activePlan?.expiresAt instanceof Date ? activePlan.expiresAt.getTime() : 0);
    const planActive = ['daily', 'monthly'].includes(activePlan?.type) && planExpiry > Date.now();
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const planUsageCount = activePlan?.usageDayKey === todayKey ? Number(activePlan.usageCount || 0) : 0;
    const hasActiveSubscription = planActive && planUsageCount < 4;

    if (!quotaExempt && quota.freeBookingsLeft === 0 && !hasActiveSubscription) {
      setPendingPayload(payload);
      setShowPaymentModal(true);
      return;
    }

    setPendingPayload(payload);
    executeBooking(null);
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t(service.name)}</Text>
          <Text style={styles.headerSub}>{t(form.title)}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <KeyboardSafeScrollView
          style={styles.scroll}
          contentContainerStyle={{ padding: 16, paddingBottom: 160 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {service.totalProviderCount != null && <Text style={styles.providerAvailability}>
            {service.availableProviderCount} {t('available')} • {service.busyProviderCount || 0} {t('busy')} / {service.totalProviderCount} {t('providers')}
          </Text>}
          {serviceLocation && <View style={styles.locationSummary}>
            <Ionicons name="location" size={14} color="#047857" />
            <Text style={styles.locationSummaryText} numberOfLines={1}>{t('Service location')}: {serviceLocation.address}</Text>
          </View>}
          {activeSurges.length > 0 && (
            <View style={styles.surgeNotice}>
              <Ionicons name="flash-outline" size={16} color="#b45309" />
              <Text style={styles.surgeNoticeText}>
                {language === 'bn'
                  ? `বর্তমানে মূল্য বৃদ্ধি প্রযোজ্য: ${activeSurges.map(s => `${s.key === 'night' ? 'রাত' : 'বৃষ্টি'} +${s.pct}%`).join(', ')}। চূড়ান্ত মূল্য প্রোভাইডার নিশ্চিত করবেন।`
                  : `Current pricing surge active: ${activeSurges.map(s => `${s.key === 'night' ? 'Night' : 'Rain'} +${s.pct}%`).join(', ')}. Final price is confirmed by your provider.`}
              </Text>
            </View>
          )}
          <View style={styles.card}>
            <Text style={styles.formHeaderTitle}>{t(form.title)}</Text>
            <Text style={styles.intro}>{t('Tell us what you need. The provider will share the price before you confirm.')}</Text>
            {form.notice && (
              <View style={styles.serviceNotice}>
                <Ionicons name="information-circle-outline" size={20} color="#047857" />
                <Text style={styles.serviceNoticeText}>{t(form.notice)}</Text>
              </View>
            )}

            {service.timeWindowLabel && (
              <View style={styles.availabilityNotice}>
                <Ionicons name="time-outline" size={18} color="#7c3aed" />
                <Text style={styles.availabilityNoticeText}>{t('Available')}: {t(service.timeWindowLabel)}</Text>
              </View>
            )}

            {form.fields?.map(field => (
              <View key={field.key} style={styles.fieldGroup}>
                <Text style={styles.label}>{t(field.label)}{field.required ? ' *' : ''}</Text>
                {field.type === 'choice' ? (
                  <View style={styles.choiceList}>
                    {field.options.map(option => {
                      const selected = answers[field.key] === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.choice, selected && styles.choiceSelected]}
                          onPress={() => {
                            setAnswer(field.key, option);
                            if (field.key === 'schedule') {
                              setTimeUnavailable(false);
                              setTimeUnavailableReason('This time is outside service hours.');
                            }
                          }}
                        >
                          <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{t(option)}</Text>
                          {selected && <Ionicons name="checkmark-circle" size={18} color="#059669" />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    style={[styles.input, field.multiline && styles.textArea]}
                    value={answers[field.key] || ''}
                    onChangeText={value => setAnswer(field.key, value)}
                    placeholder={t(field.placeholder || '')}
                    placeholderTextColor="#94a3b8"
                    keyboardType={field.keyboardType || 'default'}
                    multiline={!!field.multiline}
                    numberOfLines={field.multiline ? 3 : 1}
                  />
                )}
              </View>
            ))}

            {answers.schedule === 'Choose a time' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('Choose a date')} *</Text>
                <View style={styles.choiceList}>
                  {Array.from({ length: 6 }, (_, index) => {
                    const day = new Date();
                    day.setDate(day.getDate() + index + 2);
                    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
                    const weekday = day.toLocaleDateString('en-IN', { weekday: 'short' });
                    const value = `${iso} (${weekday})`;
                    const selected = answers.preferredDate === value;
                    return (
                      <TouchableOpacity
                        key={iso}
                        style={[styles.choice, { flexBasis: '31%' }, selected && styles.choiceSelected]}
                        onPress={() => setAnswer('preferredDate', value)}
                        accessibilityRole="button"
                        accessibilityLabel={`${t('Choose a date')}: ${value}`}
                      >
                        <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>
                          {day.toLocaleDateString(language === 'bn' ? 'bn-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </Text>
                        {selected && <Ionicons name="checkmark-circle" size={16} color="#059669" />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {service.availability &&
              !(service.availability.startHour === 0 && service.availability.endHour === 24) &&
              ['Today', 'Choose a time'].includes(answers.schedule) && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>{t('Preferred time')} {answers.schedule === 'Today' ? '*' : ''}</Text>
                  <TextInput
                    style={[styles.input, timeUnavailable && styles.unavailableTimeInput]}
                    value={answers.preferredTime || ''}
                    onChangeText={value => {
                      setAnswer('preferredTime', value);
                      const selectedMinutes = parseTime(value);
                      const withinHours = isWithinServiceHours(selectedMinutes, service.availability);
                      const currentMinutes = getISTMinutes();
                      const isPastToday = answers.schedule === 'Today' && selectedMinutes != null && selectedMinutes < currentMinutes;
                      setTimeUnavailable(value.length > 0 && (!withinHours || isPastToday));
                      setTimeUnavailableReason(isPastToday
                        ? 'The selected time has already passed. Please choose a future time today.'
                        : 'This time is outside service hours.');
                    }}
                    placeholder={t('Example: 2:30 PM')}
                    placeholderTextColor="#94a3b8"
                    accessibilityLabel={t('Preferred time')}
                  />
                  <Text style={[styles.timeHint, timeUnavailable && styles.timeHintUnavailable]}>
                    {timeUnavailable
                      ? t(timeUnavailableReason)
                      : `${t('Available')}: ${t(service.timeWindowLabel || formatServiceHours(service.availability))}`}
                  </Text>
                </View>
              )}

            {form.market && (
              <>
                <Text style={styles.intro}>{t(MARKET_HINTS[resolvedFormId] || MARKET_HINTS.customMarket)}</Text>
                {ESTIMATE_FORMS.includes(resolvedFormId) && <View style={styles.estimateCard}>
                  <Text style={styles.label}>{t('OPTIONAL ESTIMATED BUDGET (₹)')}</Text>
                  <TextInput style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} placeholderTextColor="#94a3b8" value={estimatedBudget} onChangeText={value => setEstimatedBudget(value.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={7} placeholder={t('Approximate amount you plan to spend')} />
                  <Text style={styles.estimateNote}>{t('This is your estimate only. The final shop bill or restaurant price may differ.')}</Text>
                </View>}
                {resolvedFormId === 'medicineMarket' && <View style={styles.billNote}><Ionicons name="receipt-outline" size={18} color="#0369a1" /><Text style={styles.billNoteText}>{t('If the shop provides a bill, the runner will hand it to you when they arrive. If the shop does not provide a bill, there will be no bill to hand over.')}</Text></View>}
                <Text style={styles.label}>{t('SHOPPING CHECKLIST')}</Text>
                <View style={styles.addRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={listItem}
                    onChangeText={setListItem}
                    placeholder={t('Item name')}
                    placeholderTextColor="#94a3b8"
                    maxLength={200}
                    onSubmitEditing={addListItem}
                  />
                  <TextInput
                    style={[styles.input, styles.quantityInput]}
                    value={listQuantity}
                    onChangeText={setListQuantity}
                    placeholder={t('Qty')}
                    placeholderTextColor="#94a3b8"
                    maxLength={100}
                  />
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={addListItem}>
                  <Ionicons name="add" size={18} color="#ffffff" />
                  <Text style={styles.addBtnText}>{t('Add to checklist')}</Text>
                </TouchableOpacity>
                {marketItems.map(item => (
                  <View key={item.id} style={styles.listItem}>
                    <TouchableOpacity style={styles.checkRow} onPress={() => setMarketItems(current => current.map(row => row.id === item.id ? { ...row, checked: !row.checked } : row))}>
                      <Ionicons name={item.checked ? 'checkbox' : 'square-outline'} size={22} color={item.checked ? '#059669' : '#64748b'} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.listItemName, item.checked && styles.checkedText]}>{item.name}</Text>
                        {!!item.quantity && <Text style={styles.listItemSub}>Quantity: {item.quantity}</Text>}
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setMarketItems(current => current.filter(row => row.id !== item.id))} accessibilityLabel={`Remove ${item.name}`}>
                      <Ionicons name="trash-outline" size={18} color="#e11d48" />
                    </TouchableOpacity>
                  </View>
                ))}

                {marketItems.length > 0 && <Text style={styles.listCount}>{checkedCount} of {marketItems.length} items checked</Text>}
              </>
            )}

            {resolvedFormId === 'restaurantOrder' && <View style={styles.billNote}><Ionicons name="receipt-outline" size={18} color="#0369a1" /><Text style={styles.billNoteText}>{t('If the restaurant provides a bill, the runner will hand it to you when they arrive. If the restaurant does not provide a bill, there will be no bill to hand over.')}</Text></View>}

            {form.photo && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{form.photoLabel || t('PHOTO / SLIP UPLOAD (OPTIONAL)')}</Text>
                <TouchableOpacity style={styles.photoButton} onPress={choosePhoto}>
                  <Ionicons name="camera-outline" size={20} color="#059669" />
                  <Text style={styles.photoButtonText}>{photo ? (language === 'bn' ? 'অন্য ছবি পরিবর্তন করুন' : 'Choose a different photo') : (language === 'bn' ? 'ফর্দ বা প্রেসক্রিপশনের ছবি আপলোড করুন' : 'Upload photo or slip')}</Text>
                </TouchableOpacity>
                {photo && <Image source={{ uri: photo.uri }} style={styles.photoPreview} />}
              </View>
            )}
          </View>

          <TouchableOpacity style={[styles.confirmBtn, saving && { opacity: 0.65 }]} onPress={handleConfirm} disabled={saving}>
            <Text style={styles.confirmBtnText}>{saving ? t('Sending request…') : t('Send Request')}</Text>
          </TouchableOpacity>
        </KeyboardSafeScrollView>
      </KeyboardAvoidingView>

      {/* Payment Popup Modal when Free Trial has ended */}
      <Modal visible={showPaymentModal} transparent animationType="slide" onRequestClose={() => setShowPaymentModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.confirmationBackdrop}>
          <View style={[styles.confirmationCard, { maxHeight: '90%' }]}>
            <KeyboardSafeScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', width: '100%', paddingBottom: 20 }}>
              <View style={[styles.confirmationIcon, { backgroundColor: '#7c3aed' }]}>
                <Ionicons name="card" size={26} color="#ffffff" />
              </View>
              <Text style={styles.confirmationTitle}>{language === 'bn' ? 'ফ্রি বুকিং সমাপ্ত • প্ল্যাটফর্ম চার্জ' : 'Free Trial Ended • Platform Fee'}</Text>
              <Text style={styles.paymentModalSub}>
                {language === 'bn'
                  ? 'আপনার ৩টি ফ্রি বুকিং ব্যবহৃত হয়েছে। প্রতি বুকিং ₹৩ অথবা ১ দিন / ৩০ দিনের পাস বেছে নিন।'
                  : 'Your 3 free bookings have been used. Pay ₹3 platform fee per order or buy a 1-day / 30-day pass.'}
              </Text>

              {/* Plans */}
              <View style={styles.modalPlanContainer}>
                {[
                  { id: 'per_booking', title: '₹3', sub: language === 'bn' ? 'এই বুকিং' : 'This order only', amount: 3 },
                  { id: 'daily', title: '₹11', sub: language === 'bn' ? '১ দিন (সর্বোচ্চ ৪টি পরিষেবা)' : '1 Day (Max 4 orders)', amount: 11 },
                  { id: 'monthly', title: '₹99', sub: language === 'bn' ? '৩০ দিন (প্রতিদিন ৪টি পরিষেবা)' : '30 Days (4 orders/day)', amount: 99 },
                ].map(p => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setSelectedPlan(p.id)}
                    style={[styles.modalPlanCard, selectedPlan === p.id && styles.modalPlanCardActive]}
                  >
                    <Text style={[styles.modalPlanTitle, selectedPlan === p.id && styles.modalPlanTitleActive]}>{p.title}</Text>
                    <Text style={[styles.modalPlanSub, selectedPlan === p.id && styles.modalPlanSubActive]}>{p.sub}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* QR Code */}
              {paymentSettings.paymentQrUrl ? (
                <View style={styles.modalQrBox}>
                  <Text style={styles.modalQrText}>{language === 'bn' ? 'অ্যাডমিন কিউআর কোড স্ক্যান করে পেমেন্ট করুন' : 'Scan Admin QR to pay'}</Text>
                  <Image source={{ uri: paymentSettings.paymentQrUrl }} style={styles.modalQrImage} resizeMode="contain" />
                </View>
              ) : (
                <View style={styles.modalQrPlaceholder}>
                  <Ionicons name="qr-code-outline" size={32} color="#94a3b8" />
                  <Text style={styles.qrPlaceholderTitle}>{t('GPay / UPI Payment')}</Text>
                  <Text style={styles.qrPlaceholderCopy}>{language === 'bn' ? 'GPay/PhonePe নম্বর: +91 81674 81272' : 'UPI / GPay: +91 81674 81272'}</Text>
                </View>
              )}

              {/* Transaction ID input */}
              <Text style={styles.modalTxLabel}>{language === 'bn' ? 'UPI ট্রানজ্যাকশন আইডি (UTR) লিখুন:' : 'Enter UPI Transaction ID (UTR):'}</Text>
              <TextInput
                style={styles.modalTxInput}
                value={paymentTxId}
                onChangeText={setPaymentTxId}
                placeholder={language === 'bn' ? 'যেমন: 4215XXXXXXXX' : 'e.g. 4215XXXXXXXX'}
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                maxLength={40}
              />

              <TouchableOpacity
                style={[styles.confirmationButton, { backgroundColor: '#059669', opacity: saving ? 0.6 : 1 }]}
                disabled={saving}
                onPress={() => {
                  const planAmount = selectedPlan === 'monthly' ? 99 : selectedPlan === 'daily' ? 11 : 3;
                  executeBooking(paymentTxId, selectedPlan, planAmount);
                }}
              >
                <Text style={styles.confirmationButtonText}>
                  {saving ? t('Sending request…') : (language === 'bn' ? 'পেমেন্ট নিশ্চিত করে বুকিং পাঠান' : 'Submit Payment & Send Request')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSkipBtn}
                disabled={saving}
                onPress={() => executeBooking(null, selectedPlan, selectedPlan === 'monthly' ? 99 : selectedPlan === 'daily' ? 11 : 3)}
              >
                <Text style={styles.modalSkipText}>{language === 'bn' ? 'এখন না দিয়ে বুকিং ট্র্যাকার থেকে পরে পেমেন্ট করুন' : 'Skip & pay later in booking tracker'}</Text>
              </TouchableOpacity>
            </KeyboardSafeScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!confirmation} transparent animationType="fade" onRequestClose={() => setConfirmation(null)}>
        <View style={styles.confirmationBackdrop}>
          <View style={styles.confirmationCard}>
            <View style={styles.confirmationIcon}><Ionicons name={confirmation?.savedToFirebase ? 'checkmark' : 'cloud-offline-outline'} size={28} color="#ffffff" /></View>
            <Text style={styles.confirmationTitle}>{t(confirmation?.savedToFirebase ? 'Request received' : 'Request saved on this device')}</Text>
            <Text style={styles.confirmationCopy}>{t(confirmation?.savedToFirebase ? 'The admin will contact you to confirm the request and quote. After you confirm, an available service provider or runner will be assigned. Their name and contact details will appear in this booking.' : 'Firebase did not confirm this request, so the admin cannot see it yet. Check Firebase settings and Firestore rules before expecting a callback.')}</Text>
            <Text style={styles.confirmationNumber}>#{confirmation?.order?.orderNumber}</Text>
            <TouchableOpacity style={styles.confirmationButton} onPress={() => {
              const order = confirmation?.order;
              setConfirmation(null);
              if (order) onOrderCreated(order);
            }}>
              <Text style={styles.confirmationButtonText}>{t('View Active Bookings')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  headerSub: { fontSize: 11, color: '#64748b' },
  scroll: { flex: 1 },
  locationSummary: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 10 },
  locationSummaryText: { flex: 1, color: '#065f46', fontSize: 10, fontWeight: '700' },
  surgeNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, marginBottom: 10 },
  surgeNoticeText: { flex: 1, color: '#92400e', fontSize: 10, lineHeight: 15, fontWeight: '700' },
  providerAvailability: { color: '#047857', fontSize: 11, fontWeight: '800', marginBottom: 8 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#d1fae5' },
  estimateCard: { backgroundColor: '#fffbeb', borderColor: '#fde68a', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  estimateNote: { color: '#92400e', fontSize: 11, lineHeight: 16 },
  billNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 10, marginBottom: 10 },
  billNoteText: { flex: 1, color: '#1e40af', fontSize: 11, lineHeight: 17 },
  serviceNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10 },
  feeNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#faf5ff', borderColor: '#ddd6fe', borderWidth: 1, borderRadius: 12, padding: 11, marginBottom: 10 },
  feeNoteText: { flex: 1, color: '#5b21b6', fontSize: 11, lineHeight: 16 },
  serviceNoticeText: { flex: 1, color: '#065f46', fontSize: 12, lineHeight: 18 },
  availabilityNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f5f3ff', borderColor: '#ddd6fe', borderWidth: 1, borderRadius: 11, padding: 10, marginBottom: 10 },
  availabilityNoticeText: { flex: 1, color: '#6d28d9', fontSize: 11, fontWeight: '800' },
  emergencyNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#fff1f2', borderColor: '#fecdd3', borderWidth: 1, borderRadius: 11, padding: 10, marginBottom: 10 },
  emergencyNoticeText: { flex: 1, color: '#9f1239', fontSize: 11, lineHeight: 16 },
  confirmationBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  confirmationCard: { width: '100%', maxWidth: 440, backgroundColor: '#ffffff', borderRadius: 22, padding: 20, alignItems: 'center' },
  confirmationIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  confirmationTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  confirmationCopy: { color: '#475569', fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  confirmationNumber: { color: '#059669', fontSize: 13, fontWeight: '800', marginTop: 10 },
  confirmationButton: { backgroundColor: '#059669', width: '100%', alignItems: 'center', paddingVertical: 14, borderRadius: 12, marginTop: 14 },
  confirmationButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  paymentModalSub: { color: '#64748b', fontSize: 12, textAlign: 'center', marginTop: 6, marginBottom: 12, lineHeight: 17 },
  modalPlanContainer: { flexDirection: 'row', gap: 8, width: '100%', marginBottom: 12 },
  modalPlanCard: { flex: 1, borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 12, padding: 10, alignItems: 'center', backgroundColor: '#f8fafc' },
  modalPlanCardActive: { borderColor: '#7c3aed', backgroundColor: '#f5f3ff' },
  modalPlanTitle: { fontSize: 16, fontWeight: '900', color: '#334155' },
  modalPlanTitleActive: { color: '#7c3aed' },
  modalPlanSub: { fontSize: 9.5, color: '#64748b', textAlign: 'center', marginTop: 3, fontWeight: '600' },
  modalPlanSubActive: { color: '#6d28d9' },
  modalQrBox: { width: '100%', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 14, padding: 12, marginVertical: 8 },
  modalQrText: { fontSize: 11, fontWeight: '700', color: '#047857', marginBottom: 8 },
  modalQrImage: { width: 180, height: 180, borderRadius: 10 },
  modalQrPlaceholder: { width: '100%', alignItems: 'center', backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa', borderRadius: 14, padding: 14, marginVertical: 8 },
  qrPlaceholderTitle: { fontSize: 13, fontWeight: '800', color: '#9a3412', marginTop: 6 },
  qrPlaceholderCopy: { fontSize: 11, color: '#c2410c', marginTop: 3 },
  modalTxLabel: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '800', color: '#475569', marginTop: 8, marginBottom: 6 },
  modalTxInput: { width: '100%', backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontWeight: '700', color: '#0f172a' },
  modalSkipBtn: { paddingVertical: 10, marginTop: 6, alignItems: 'center' },
  modalSkipText: { fontSize: 11, color: '#64748b', textDecorationLine: 'underline', fontWeight: '600' },
  formHeaderTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  intro: { fontSize: 12, color: '#64748b', lineHeight: 18, marginTop: 5, marginBottom: 12 },
  fieldGroup: { marginTop: 10 },
  label: { fontSize: 11, fontWeight: '800', color: '#475569', marginBottom: 7 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, color: '#0f172a' },
  unavailableTimeInput: { backgroundColor: '#e2e8f0', borderColor: '#94a3b8', color: '#64748b' },
  timeHint: { color: '#7c3aed', fontSize: 10, fontWeight: '700', marginTop: 5 },
  timeHintUnavailable: { color: '#64748b' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  choiceList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexBasis: '48%', flexGrow: 1, minHeight: 44, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  choiceSelected: { borderColor: '#059669', backgroundColor: '#ecfdf5' },
  choiceText: { flex: 1, fontSize: 12, color: '#334155', fontWeight: '600' },
  choiceTextSelected: { color: '#047857' },
  addRow: { flexDirection: 'row', gap: 8 },
  quantityInput: { width: 88 },
  addBtn: { backgroundColor: '#0f172a', borderRadius: 10, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 8, marginBottom: 10 },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginTop: 6 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  listItemName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  checkedText: { textDecorationLine: 'line-through', color: '#94a3b8' },
  listItemSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  listCount: { fontSize: 11, color: '#64748b', textAlign: 'right', marginTop: 8 },
  photoButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: '#059669', backgroundColor: '#f0fdf4', borderRadius: 10 },
  photoButtonText: { fontSize: 13, color: '#047857', fontWeight: '700' },
  photoPreview: { width: '100%', height: 190, resizeMode: 'cover', borderRadius: 10, marginTop: 9 },
  quoteCard: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: '#e0f2fe', padding: 12, borderRadius: 12, marginBottom: 12 },
  quoteText: { flex: 1, fontSize: 12, lineHeight: 18, color: '#075985' },
  confirmBtn: { backgroundColor: '#059669', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  confirmBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' }
});
