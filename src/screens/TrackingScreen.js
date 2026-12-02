import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Modal, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';
import LiveMap from '../components/LiveMap';
import { auth, db } from '../config/firebase';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const STATUS_COLORS = {
  'Awaiting platform payment': { color: '#b45309', backgroundColor: '#fef3c7' },
  'Awaiting ₹9 platform fee': { color: '#b45309', backgroundColor: '#fef3c7' },
  'Pending admin confirmation': { color: '#1d4ed8', backgroundColor: '#dbeafe' },
  Confirmed: { color: '#6d28d9', backgroundColor: '#ede9fe' },
  Assigned: { color: '#0e7490', backgroundColor: '#cffafe' },
  'Provider on the way': { color: '#4338ca', backgroundColor: '#e0e7ff' },
  Arrived: { color: '#c2410c', backgroundColor: '#ffedd5' },
  Completed: { color: '#047857', backgroundColor: '#d1fae5' },
  Delayed: { color: '#c2410c', backgroundColor: '#ffedd5' },
  Cancelled: { color: '#be123c', backgroundColor: '#ffe4e6' },
  Rejected: { color: '#be123c', backgroundColor: '#ffe4e6' },
  'In progress': { color: '#0369a1', backgroundColor: '#e0f2fe' }
};

function DemoAd() {
  return (
    <View style={styles.adCard}>
      <View style={styles.adHeading}>
        <Ionicons name="megaphone-outline" size={16} color="#7c3aed" />
        <Text style={styles.adLabel}>ADVERTISEMENT • DEMO SPACE</Text>
      </View>
      <Text style={styles.adTitle}>Your sponsored message could appear here</Text>
      <Text style={styles.adSub}>Google AdMob placement preview</Text>
    </View>
  );
}

function formatRelativeTime(ms) {
  const diff = Date.now() - ms;
  if (diff < 60000) return 'Updated just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Updated ${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs} hr ago`;
  return `Updated ${Math.floor(hrs / 24)} day(s) ago`;
}

export default function TrackingScreen({ topClearance, order, userId, language = 'en', onBack }) {
  const t = value => tr(language, value);
  const availabilityText = value => ({
    'Available': t('In stock'),
    'Not available': t('Out of stock'),
    'Partial': t('Partially available'),
    'Alternative': t('Alternative suggested')
  }[value] || t(value || ''));
  const { width } = useWindowDimensions();
  const mapHeight = Math.min(220, Math.max(180, Math.round(width * 0.5)));
  const [paymentRequest, setPaymentRequest] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState({});
  const [selectedPlan, setSelectedPlan] = useState('per_booking');
  const [locationSharing, setLocationSharing] = useState(order.locationSharingEnabled === true);
  const [providerLocation, setProviderLocation] = useState(null);
  const [servicePayment, setServicePayment] = useState(null);
  const [serviceMethod, setServiceMethod] = useState('upi');
  const [serviceReference, setServiceReference] = useState('');
  const [submittingService, setSubmittingService] = useState(false);
  const [showCompletedModal, setShowCompletedModal] = useState(false);
  const completionPopupShownRef = useRef(false);
  const locationSubscription = useRef(null);
  const providerName = order.partnerName || order.assignedProvider?.name;
  const providerPhone = order.partnerPhone || order.assignedProvider?.phone || '';
  const maskedProviderPhone = providerPhone.replace(/\D/g, '').length > 2
    ? `******${providerPhone.replace(/\D/g, '').slice(-2)}`
    : providerPhone ? '**' : '';
  const providerRating = order.partnerRating || order.assignedProvider?.rating;
  const providerReviews = order.partnerReviewCount || order.assignedProvider?.reviewCount;
  const isProviderAssigned = order.assignmentStatus === 'assigned' || !!order.assignedProvider || !!providerName;
  const amount = order.totalAmount ?? order.paymentAmount;
  const isComplete = /complete|delivered/i.test(order.status || '');
  const isCancelled = order.status === 'Cancelled' || order.status === 'Rejected';
  const isTerminal = isComplete || isCancelled;
  const isArrived = order.status === 'Arrived';
  const statusColor = STATUS_COLORS[order.status] || { color: '#047857', backgroundColor: '#ecfdf5' };
  const progressWidth = isComplete ? '100%' : isCancelled ? '0%' : isArrived ? '86%' : isProviderAssigned ? '68%' : order.status === 'Confirmed' ? '42%' : '20%';
  const location = order.serviceLocation?.address || order.userAddress || t('Location saved with booking');
  const statusHistory = Array.isArray(order.statusHistory) && order.statusHistory.length
    ? order.statusHistory
    : [{ status: order.status || 'Request received', changedAt: order.createdAtServer || order.createdAt, changedBy: 'Historical record (older order)' }];
  const needsPlatformPayment = order.platformFeeStatus === 'required' && !isTerminal;
  const needsServicePayment = isComplete && !isCancelled && !servicePayment
    && (order.totalAmount != null || order.paymentAmount != null);
  const paymentRef = needsPlatformPayment && userId
    ? doc(db, 'paymentRequests', `${userId}_${order.id}`)
    : null;
  const paymentPlan = {
    per_booking: { amount: 3, label: '₹3 this booking' },
    daily: { amount: 11, label: '₹11 · up to 4 bookings today' },
    monthly: { amount: 99, label: '₹99 · up to 4 bookings/day for 30 days' }
  };
  const activePlan = paymentPlan[selectedPlan] || paymentPlan.per_booking;

  useEffect(() => {
    setLocationSharing(order.locationSharingEnabled === true);
  }, [order.id, order.locationSharingEnabled]);

  useEffect(() => {
    if (isComplete && !completionPopupShownRef.current) {
      completionPopupShownRef.current = true;
      setShowCompletedModal(true);
    }
  }, [isComplete]);

  useEffect(() => {
    let active = true;
    if (!locationSharing || !isProviderAssigned || isTerminal || !userId || auth.currentUser?.uid !== userId) {
      return () => {
        active = false;
        locationSubscription.current?.remove();
        locationSubscription.current = null;
        if (locationSharing && userId && auth.currentUser?.uid === userId) {
          updateDoc(doc(db, 'bookings', order.id), {
            locationSharingEnabled: false,
            locationSharingStoppedAt: serverTimestamp()
          }).catch(error => {
            console.error('Could not mark order location sharing as stopped:', error);
          });
        }
      };
    }

    Location.watchPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 30000,
      distanceInterval: 30
    }, position => {
      if (!active) return;
      const { latitude, longitude, accuracy } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
      updateDoc(doc(db, 'bookings', order.id), {
        liveLocation: {
          latitude,
          longitude,
          accuracyMeters: Number.isFinite(accuracy) ? accuracy : null,
          updatedAt: serverTimestamp()
        },
        locationSharingUpdatedAt: serverTimestamp()
      }).catch(error => {
        console.error('Could not update order live location:', error);
        Alert.alert(t('Location update failed'), error.message || t('Check your connection and location permission.'));
      });
    }).then(subscription => {
      if (active) locationSubscription.current = subscription;
      else subscription.remove();
    }).catch(error => {
      if (!active) return;
      console.error('Could not start order location updates:', error);
      setLocationSharing(false);
      updateDoc(doc(db, 'bookings', order.id), {
        locationSharingEnabled: false,
        locationSharingStoppedAt: serverTimestamp()
      }).catch(updateError => {
        console.error('Could not stop failed order location sharing:', updateError);
      });
      Alert.alert(t('Live location unavailable'), error.message || t('Could not start live location sharing.'));
    });

    return () => {
      active = false;
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    };
  }, [locationSharing, isProviderAssigned, isTerminal, userId, order.id]);

  const startLocationSharing = () => {
    if (!isProviderAssigned || isTerminal || !userId || auth.currentUser?.uid !== userId) {
      return Alert.alert(t('Live location unavailable'), t('Live sharing is available only for an active order with an assigned provider.'));
    }
    Alert.alert(
      t('Share live location?'),
      t('ChotPot administrators will see your live location while you keep this order screen open. An administrator may send the latest map pin to your assigned provider by WhatsApp. Sharing stops when you leave this screen, turn it off, or the order ends.'),
      [
        { text: t('Not now'), style: 'cancel' },
        { text: t('Continue'), onPress: enableLocationSharing }
      ]
    );
  };

  const enableLocationSharing = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        return Alert.alert(t('Location permission needed'), t('Allow location while using the app to share your live location during this order.'));
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude, accuracy } = position.coords;
      await updateDoc(doc(db, 'bookings', order.id), {
        locationSharingEnabled: true,
        locationSharingUpdatedAt: serverTimestamp(),
        liveLocation: {
          latitude,
          longitude,
          accuracyMeters: Number.isFinite(accuracy) ? accuracy : null,
          updatedAt: serverTimestamp()
        }
      });
      setLocationSharing(true);
    } catch (error) {
      console.error('Could not enable order location sharing:', error);
      Alert.alert(t('Could not share location'), error.message || t('Check your connection and location permission.'));
    }
  };

  const stopLocationSharing = async () => {
    try {
      await updateDoc(doc(db, 'bookings', order.id), {
        locationSharingEnabled: false,
        locationSharingStoppedAt: serverTimestamp()
      });
      setLocationSharing(false);
    } catch (error) {
      console.error('Could not stop order location sharing:', error);
      Alert.alert(t('Could not stop sharing'), error.message || t('Check your connection and try again.'));
    }
  };

  useEffect(() => {
    return onSnapshot(doc(db, 'appSettings', 'public'), snapshot => {
      setPaymentSettings(snapshot.exists() ? snapshot.data() : {});
    }, error => {
      console.error('Failed to load shared payment settings:', error);
      setPaymentError(error.message || t('Could not load payment settings.'));
    });
  }, []);

  const providerIdForMap = order.assignedProvider?.id || '';
  useEffect(() => {
    if (!providerIdForMap) {
      setProviderLocation(null);
      return undefined;
    }
    return onSnapshot(doc(db, 'providerLocations', providerIdForMap), snapshot => {
      setProviderLocation(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
    }, error => {
      console.error('Failed to load provider location:', error);
      setProviderLocation(null);
    });
  }, [providerIdForMap]);

  useEffect(() => {
    if (!isComplete) {
      setServicePayment(null);
      return undefined;
    }
    return onSnapshot(doc(db, 'customerPayments', order.id), snapshot => {
      setServicePayment(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
    }, error => {
      console.error('Failed to load service payment:', error);
      setServicePayment(null);
    });
  }, [order.id, isComplete]);

  useEffect(() => {
    if (!paymentRef) return undefined;
    return onSnapshot(paymentRef, snapshot => {
      const request = snapshot.exists() ? snapshot.data() : null;
      setPaymentRequest(request);
      if (request?.planType && paymentPlan[request.planType]) setSelectedPlan(request.planType);
      setPaymentError('');
    }, error => {
      console.error('Failed to load payment review status:', error);
      setPaymentError(error.message || t('Could not load payment status. Check Firestore payment rules.'));
    });
  }, [paymentRef?.path]);

  const submitPaymentReference = async () => {
    const reference = transactionId.trim();
    const plan = paymentPlan[selectedPlan];
    if (!paymentSettings.paymentQrUrl) return Alert.alert(t('GPay QR not configured'), t('Payment submission will be available after an administrator adds the payment QR code.'));
    if (!/^[A-Za-z0-9-]{6,40}$/.test(reference)) {
      return Alert.alert(t('Check transaction ID'), t('Enter the UPI transaction reference shown by your payment app.'));
    }
    if (!paymentRef || !userId || auth.currentUser?.uid !== userId) {
      return Alert.alert(t('Could not submit payment'), t('Your signed-in account does not match this booking.'));
    }

    setSubmittingPayment(true);
    try {
      const request = {
        bookingId: order.id,
        orderNumber: order.orderNumber,
        userId,
        amount: plan.amount,
        planType: selectedPlan,
        transactionId: reference,
        status: 'pending',
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      };
      await setDoc(paymentRef, request);
      setTransactionId('');
      Alert.alert(t('Payment submitted'), t('Your UPI reference was sent for manual verification. A provider cannot be assigned until approval.'));
    } catch (error) {
      console.error('Failed to submit payment reference:', error);
      Alert.alert(t('Could not submit payment'), error.message || t('Check your connection and Firestore payment rules, then try again.'));
    } finally {
      setSubmittingPayment(false);
    }
  };

  const submitServicePayment = async () => {
    if (!userId || auth.currentUser?.uid !== userId) {
      return Alert.alert(t('Could not record payment'), t('Your signed-in account does not match this booking.'));
    }
    const amount = Number(order.totalAmount ?? order.paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return Alert.alert(t('No amount to pay'), t('The service amount has not been recorded yet. Please contact support.'));
    }
    if (serviceMethod === 'upi') {
      if (!paymentSettings.paymentQrUrl) {
        return Alert.alert(t('GPay QR not configured'), t('UPI payment is unavailable until an administrator adds the payment QR code.'));
      }
      if (!/^[A-Za-z0-9-]{6,40}$/.test(serviceReference.trim())) {
        return Alert.alert(t('Check transaction ID'), t('Enter the UPI transaction reference shown by your payment app.'));
      }
    }
    setSubmittingService(true);
    try {
      await setDoc(doc(db, 'customerPayments', order.id), {
        bookingId: order.id,
        orderNumber: order.orderNumber,
        userId,
        userName: order.userName || null,
        providerId: order.assignedProvider?.id || null,
        providerName: providerName || order.assignedProvider?.name || null,
        amount,
        method: serviceMethod,
        reference: serviceMethod === 'upi' ? serviceReference.trim() : null,
        status: 'pending',
        recordedAt: serverTimestamp()
      });
      setServiceReference('');
      Alert.alert(
        t('Payment recorded'),
        t('Your payment is recorded and pending admin verification. The provider is notified only after the admin verifies it.')
      );
    } catch (error) {
      console.error('Failed to record service payment:', error);
      Alert.alert(t('Could not record payment'), error.message || t('Check your connection and try again.'));
    } finally {
      setSubmittingService(false);
    }
  };

  const providerLat = Number(providerLocation?.latitude);
  const providerLng = Number(providerLocation?.longitude);
  const hasProviderCoords = Number.isFinite(providerLat) && Number.isFinite(providerLng)
    && Math.abs(providerLat) <= 90 && Math.abs(providerLng) <= 180;
  const updatedAtMs = providerLocation?.updatedAt?.toMillis
    ? providerLocation.updatedAt.toMillis()
    : (providerLocation?.updatedAt instanceof Date ? providerLocation.updatedAt.getTime() : null);
  const isProviderSharing = providerLocation?.isSharing === true && hasProviderCoords
    && (updatedAtMs == null || Date.now() - updatedAtMs < 15 * 60 * 1000);
  const customerLat = Number(order.serviceLocation?.latitude);
  const customerLng = Number(order.serviceLocation?.longitude);
  const hasCustomerCoords = Number.isFinite(customerLat) && Number.isFinite(customerLng);
  const lastUpdateText = updatedAtMs ? formatRelativeTime(updatedAtMs) : '';
  const mapMarkers = [];
  if (isProviderSharing) {
    mapMarkers.push({ latitude: providerLat, longitude: providerLng, color: '#059669', label: `${t('Provider')}${lastUpdateText ? ' · ' + lastUpdateText : ''}` });
  }
  if (hasCustomerCoords) {
    mapMarkers.push({ latitude: customerLat, longitude: customerLng, color: '#2563eb', label: t('Your location') });
  }
  const mapCenter = isProviderSharing
    ? { latitude: providerLat, longitude: providerLng }
    : (hasCustomerCoords ? { latitude: customerLat, longitude: customerLng } : undefined);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} accessibilityRole="button" accessibilityLabel={t('Back to bookings')}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{t('Booking Tracker')}</Text>
          <Text style={styles.subtitle}>#{order.orderNumber || order.id} • {t(order.serviceName || 'Service request')}</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <KeyboardSafeScrollView contentContainerStyle={[styles.content, { paddingBottom: 60 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.mapCard}>
          {isProviderSharing || hasCustomerCoords ? (
            <LiveMap markers={mapMarkers} center={mapCenter} height={mapHeight} zoom={13} />
          ) : (
            <View style={[styles.mapCanvas, { height: mapHeight, alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="location-outline" size={34} color="#94a3b8" />
              <Text style={styles.mapEmptyText}>{t('Location will appear here once it is available.')}</Text>
            </View>
          )}
          {isProviderSharing && (
            <View style={styles.mapStatusPill}>
              <View style={styles.liveDot} />
              <Text style={styles.mapStatusText}>{t('LIVE PROVIDER LOCATION')}{lastUpdateText ? ` · ${lastUpdateText}` : ''}</Text>
            </View>
          )}
          {isProviderSharing && (
            <View style={styles.mapLegend}>
              <Text style={styles.mapLegendText}>● {t('Provider')}     ● {t('Your location')}</Text>
            </View>
          )}
          <View style={styles.locationBlock}>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={18} color="#059669" />
              <View style={{ flex: 1 }}>
                <Text style={styles.locationLabel}>{t('Your service location')}</Text>
                <Text style={styles.locationText}>{location}</Text>
              </View>
            </View>
            {isProviderAssigned && !isTerminal && (
              <View style={styles.liveLocationControls}>
                <View style={styles.liveLocationCopy}>
                  <Ionicons name={locationSharing ? 'radio-button-on' : 'location-outline'} size={18} color={locationSharing ? '#047857' : '#64748b'} />
                  <Text style={styles.liveLocationText}>
                    {locationSharing
                      ? t('Live location is shared with ChotPot while this screen is open.')
                      : t('Share your live location with ChotPot and your assigned provider?')}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.liveLocationButton, locationSharing && styles.liveLocationStopButton]}
                  onPress={locationSharing ? stopLocationSharing : startLocationSharing}
                  accessibilityRole="button"
                >
                  <Text style={[styles.liveLocationButtonText, locationSharing && styles.liveLocationStopText]}>
                    {locationSharing ? t('Stop sharing') : t('Share live location')}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.liveLocationPrivacy}>
                  {t('Sharing is optional, uses foreground location only, and stops when the order ends or you turn it off. A WhatsApp location pin is a snapshot, not a live link.')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {needsPlatformPayment && (
          <View style={styles.paymentCard}>
            <View style={styles.paymentHeading}>
              <Ionicons name="card-outline" size={20} color="#6d28d9" />
              <Text style={styles.sectionTitle}>{t('Platform payment')}</Text>
            </View>
            {paymentRequest?.status === 'approved' ? (
              <View style={styles.paymentStatus}>
                <Ionicons name="checkmark-circle" size={20} color="#059669" />
                <Text style={styles.approvedText}>{t('Payment approved. The admin may now assign a provider.')}</Text>
              </View>
            ) : paymentRequest?.status === 'refunded' ? (
              <View style={styles.paymentStatus}>
                <Ionicons name="arrow-undo-circle-outline" size={20} color="#059669" />
                <Text style={styles.approvedText}>{t('The platform fee was marked as refunded by the admin.')}</Text>
              </View>
            ) : paymentRequest?.status === 'pending' ? (
              <View style={styles.paymentStatus}>
                <Ionicons name="time-outline" size={20} color="#b45309" />
                <Text style={styles.pendingText}>{t('Payment reference submitted. Waiting for manual admin verification.')}</Text>
              </View>
            ) : (
              <>
                <Text style={styles.paymentCopy}>{t('Choose a plan and pay by GPay/UPI. The provider’s service price is separate; an admin will verify the transaction manually.')}</Text>
                <View style={styles.planChoices}>
                  {Object.entries(paymentPlan).map(([key, plan]) => (
                    <TouchableOpacity key={key} onPress={() => setSelectedPlan(key)} style={[styles.planChoice, selectedPlan === key && styles.planChoiceSelected]}>
                      <Text style={[styles.planChoiceText, selectedPlan === key && styles.planChoiceTextSelected]}>{t(plan.label)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {paymentSettings.paymentQrUrl ? (
                  <Image source={{ uri: paymentSettings.paymentQrUrl }} style={styles.qrImage} resizeMode="contain" />
                ) : (
                  <View style={styles.qrPlaceholder}>
                    <Ionicons name="qr-code-outline" size={34} color="#94a3b8" />
                    <Text style={styles.qrPlaceholderTitle}>{t('Payment QR not set up')}</Text>
                    <Text style={styles.qrPlaceholderCopy}>{t('Ask an administrator to upload the QR in Admin → Payments.')}</Text>
                  </View>
                )}
                {['paid', 'subscription'].includes(order.platformFeeStatus) && (
                  <View style={styles.paymentCard}>
                    <View style={styles.paymentStatus}>
                      <Ionicons name="checkmark-circle" size={20} color="#059669" />
                      <Text style={styles.approvedText}>{t('Platform payment verified by an administrator.')}</Text>
                    </View>
                  </View>
                )}
                <TextInput
                  style={styles.transactionInput}
                  value={transactionId}
                  onChangeText={setTransactionId}
                  placeholder={t('UPI transaction reference')}
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="characters"
                  maxLength={40}
                  editable={!submittingPayment && paymentRequest?.status !== 'approved'}
                />
                <TouchableOpacity
                  style={[styles.paymentButton, (!paymentSettings.paymentQrUrl || submittingPayment || paymentRequest?.status === 'approved') && styles.paymentButtonDisabled]}
                  onPress={submitPaymentReference}
                  disabled={!paymentSettings.paymentQrUrl || submittingPayment || paymentRequest?.status === 'approved'}
                >
                  <Text style={styles.paymentButtonText}>{submittingPayment ? t('Submitting…') : `${t('Submit')} ₹${activePlan.amount} ${t('payment for manual review')}`}</Text>
                </TouchableOpacity>
                {paymentRequest?.status === 'rejected' && <Text style={styles.rejectedText}>{t('The last reference was not approved. Check it and submit a new UPI reference.')}</Text>}
                {!!paymentRequest?.transactionId && <Text style={styles.referenceText}>{t('Submitted reference')}: {paymentRequest.transactionId}</Text>}
              </>
            )}
            {!isProviderAssigned && (
              <TouchableOpacity
                style={styles.cancelLink}
                onPress={() => Linking.openURL('tel:+918167481272').catch(error => {
                  console.error('Could not open Help Desk phone link:', error);
                  Alert.alert(t('Call unavailable'), t('Please call the help desk at +91 81674 81272.'));
                })}
              >
                <Text style={styles.cancelLinkText}>{t('Request cancellation before provider assignment / ask about a fee refund: +91 81674 81272')}</Text>
              </TouchableOpacity>
            )}
            {!!paymentError && <Text style={styles.paymentError}>{paymentError}</Text>}
          </View>
        )}

        <View style={styles.providerCard}>
          <Text style={styles.sectionTitle}>{t('Assigned service provider')}</Text>
          <View style={styles.providerRow}>
            {order.partnerPhotoUrl || order.assignedProvider?.photoUrl ? (
              <Image source={{ uri: order.partnerPhotoUrl || order.assignedProvider.photoUrl }} style={styles.providerPhoto} />
            ) : (
              <View style={styles.providerPhotoPlaceholder}>
                <Ionicons name="person" size={25} color="#047857" />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.providerName}>{providerName || t('Finding an available provider')}</Text>
              {!!maskedProviderPhone && <Text style={styles.reviewCount}>{t('Provider phone')}: {maskedProviderPhone}</Text>}
              {providerRating ? (
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color="#f59e0b" />
                  <Text style={styles.ratingText}>{providerRating.toFixed ? providerRating.toFixed(1) : providerRating}</Text>
                  {!!providerReviews && <Text style={styles.reviewCount}>({providerReviews} {t('reviews')})</Text>}
                </View>
              ) : (
                <Text style={styles.reviewCount}>{t('Provider rating appears after assignment')}</Text>
              )}
            </View>
            <Ionicons name="shield-checkmark" size={22} color="#059669" />
          </View>
          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>{t('Confirmed amount')}</Text>
            <Text style={styles.amount}>{amount == null ? t(isTerminal ? 'Amount not recorded' : 'Quote pending') : `₹${amount}`}</Text>
          </View>
          {order.prioritySurchargePercentRange && (
            <Text style={styles.surchargeNote}>
              {t('Immediate request surcharge')}: {order.prioritySurchargePercentRange.min}–{order.prioritySurchargePercentRange.max}% • {t('final price confirmed by provider')}
            </Text>
          )}
        </View>

        {needsServicePayment && (
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>{t('Pay for service')}</Text>
            <Text style={styles.paymentCopy}>{t('Payment is pending until admin verification.')}</Text>
            <Text style={styles.amountLabel}>{t('Total amount')}</Text>
            <Text style={styles.amountValue}>₹{amount}</Text>
            {paymentSettings.paymentQrUrl ? (
              <Image source={{ uri: paymentSettings.paymentQrUrl }} style={styles.qrImage} resizeMode="contain" />
            ) : (
              <View style={styles.qrPlaceholder}>
                <Ionicons name="qr-code-outline" size={26} color="#64748b" />
                <Text style={styles.qrPlaceholderText}>{t('Add QR')}</Text>
              </View>
            )}
            <Text style={styles.payViaLabel}>{t('PAYMENT INSTRUCTIONS')}</Text>
            <Text style={styles.upiHint}>{t('Scan with GPay / PhonePe / UPI')}</Text>
            <View style={styles.planChoices}>
              {[
                { key: 'upi', icon: 'phone-portrait-outline', title: t('UPI') },
                { key: 'cash', icon: 'cash-outline', title: t('Cash') }
              ].map(option => (
                <TouchableOpacity
                  key={option.key}
                  onPress={() => setServiceMethod(option.key)}
                  style={[styles.planChoice, serviceMethod === option.key && styles.planChoiceSelected]}
                >
                  <View style={[styles.planIconWrap, serviceMethod === option.key && styles.planIconWrapSelected]}>
                    <Ionicons name={option.icon} size={17} color={serviceMethod === option.key ? '#047857' : '#64748b'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.planChoiceTitle, serviceMethod === option.key && { color: '#047857' }]}>{option.title}</Text>
                  </View>
                  {serviceMethod === option.key && <Ionicons name="checkmark-circle" size={18} color="#047857" />}
                </TouchableOpacity>
              ))}
            </View>
            {serviceMethod === 'upi' && (
              <TextInput
                value={serviceReference}
                onChangeText={setServiceReference}
                placeholder={t('Enter UPI transaction ID')}
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                maxLength={40}
                style={styles.input}
              />
            )}
            {serviceMethod === 'cash' && (
              <Text style={styles.cashHint}>{t('Pay cash to your provider and record it here for admin verification.')}</Text>
            )}
            <TouchableOpacity style={styles.primaryButton} onPress={submitServicePayment} disabled={submittingService}>
              <Text style={styles.primaryButtonText}>{submittingService ? t('Saving') + '…' : t('Record payment')}</Text>
            </TouchableOpacity>
            <Text style={styles.paymentNote}>{t('Displayed QR does not verify payment. Admin must approve before it is marked paid.')}</Text>
          </View>
        )}

        {servicePayment && isComplete && (
          <View style={styles.paymentCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={styles.paymentTitle}>{t('Service payment')}</Text>
              <View style={[styles.statusPill, servicePayment.status === 'verified' ? styles.successPill : servicePayment.status === 'rejected' ? styles.rejectPill : styles.warningPill]}>
                <Text style={[styles.statusPillText, servicePayment.status === 'verified' ? styles.successPillText : servicePayment.status === 'rejected' ? styles.rejectPillText : styles.warningPillText]}>
                  {servicePayment.status === 'verified' ? t('Verified') : servicePayment.status === 'rejected' ? t('Rejected') : t('Pending verification')}
                </Text>
              </View>
            </View>
            <Text style={styles.paymentCopy}>₹{servicePayment.amount} · {servicePayment.method === 'cash' ? t('Cash') : t('UPI')}{servicePayment.reference ? ` · ${servicePayment.reference}` : ''}</Text>
            <Text style={styles.paymentNote}>
              {servicePayment.status === 'pending'
                ? t('Your payment is recorded and awaiting admin verification. It is not marked paid yet.')
                : servicePayment.status === 'verified'
                  ? t('Admin verified your payment.')
                  : t('Admin could not verify this payment. Please contact support.')}
            </Text>
          </View>
        )}

        {(!!order.shopName || (Array.isArray(order.shopProgress) && order.shopProgress.length > 0)) && (
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>{t('Shop order')}</Text>
            {!!order.shopName && <Text style={styles.paymentCopy}>{t('Shop')}: {order.shopName}</Text>}
            {!!(Array.isArray(order.shopProgress) && order.shopProgress.length) && (
              <>
                <Text style={styles.meta}>
                  {t('Packing progress')}: {order.shopProgress.length}/12 · {order.shopProgress[order.shopProgress.length - 1]?.status || ''}
                </Text>
                {!!(Array.isArray(order.marketItems) && order.marketItems.length) && (
                  <View style={{ marginTop: 8 }}>
                    {order.marketItems.map((item, index) => {
                      const info = order.shopItemAvailability?.[String(index)];
                      return (
                        <View key={`${item.name}-${index}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: '#f1f5f9' }}>
                          <Text style={styles.copy}>{item.name}{item.quantity ? ` · ${item.quantity}` : ''}</Text>
                          {!!info && (
                            <Text style={styles.meta}>
                              {availabilityText(info.availability)}{info.quantity ? ` · ${info.quantity}` : ''}
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        <View style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={[styles.statusIcon, { backgroundColor: statusColor.color }]}>
              <Ionicons name={isComplete ? 'checkmark' : isCancelled ? 'close' : isArrived ? 'location' : 'navigate'} size={19} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={[styles.statusBadge, { backgroundColor: statusColor.backgroundColor }]}>
                <Text style={[styles.statusTitle, { color: statusColor.color }]}>{t(order.status || 'Request received')}</Text>
              </View>
              <Text style={styles.etaText}>
                {isComplete
                  ? t('Service completed')
                  : isCancelled
                    ? t(order.status === 'Cancelled' ? 'This booking was cancelled.' : 'This request was not accepted.')
                    : isArrived
                    ? t('Your runner has arrived at the service location.')
                    : order.status === 'Assigned'
                      ? t('A provider has been assigned and is preparing to reach your destination.')
                    : isProviderAssigned
                      ? `${t('Your runner is assigned and on the way.')}${order.estimatedArrival ? ` ${t('Estimated arrival')}: ${order.estimatedArrival}` : ''}`
                      : t('Waiting for a runner or service provider to be assigned.')}
              </Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth, backgroundColor: statusColor.color }]} />
          </View>
          {!isTerminal && <Text style={styles.disclaimer}>{t('This is a demo tracker. Live provider location will appear after provider GPS sharing and map integration are connected.')}</Text>}
          <Text style={styles.timelineHeading}>{t('Order status timeline')}</Text>
          {statusHistory.map((event, index) => {
            const eventDate = event.changedAt?.toDate
              ? event.changedAt.toDate()
              : event.changedAt instanceof Date
                ? event.changedAt
                : event.changedAt ? new Date(event.changedAt) : null;
            const eventTime = eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate.toLocaleString() : t('Time not recorded');
            return (
              <View key={`${order.id}-status-${index}`} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineStatus}>{t(event.status || 'Status updated')}</Text>
                  <Text style={styles.timelineMeta}>{eventTime}{event.changedBy ? ` · ${event.changedBy}` : ''}</Text>
                  {!!event.note && <Text style={styles.timelineMeta}>{event.note}</Text>}
                </View>
              </View>
            );
          })}
        </View>
        {(order.actualDuration || order.customerBehavior || order.providerFeedback || order.rejectionReason) && (
          <View style={styles.statusCard}>
            <Text style={styles.sectionTitle}>{t(isCancelled ? 'Order outcome' : 'Service details')}</Text>
            {!!order.actualDuration && <Text style={styles.detailText}>{t('Actual time')}: {order.actualDuration}</Text>}
            {!!order.customerBehavior && <Text style={styles.detailText}>{t('Customer behavior')}: {order.customerBehavior}</Text>}
            {!!order.providerFeedback && <Text style={styles.detailText}>{t('Provider feedback')}: {order.providerFeedback}</Text>}
            {!!order.rejectionReason && <Text style={styles.detailText}>{t('Reason')}: {order.rejectionReason}</Text>}
          </View>
        )}
        <DemoAd />
        </KeyboardSafeScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showCompletedModal} transparent animationType="fade" onRequestClose={() => setShowCompletedModal(false)}>
        <View style={styles.completedBackdrop}>
          <View style={styles.completedCard}>
            <View style={styles.completedIcon}>
              <Ionicons name="checkmark-done-circle" size={54} color="#059669" />
            </View>
            <Text style={styles.completedTitle}>{language === 'bn' ? 'কাজ সম্পন্ন হয়েছে! 🎉' : 'Work Done! 🎉'}</Text>
            <Text style={styles.completedSubtitle}>
              {language === 'bn'
                ? 'অনুগ্রহ করে রানার বা ডেলিভারি বয়কে নির্ধারিত মূল্য পরিশোধ করুন:'
                : 'Please pay the runner or boy with the selected amount:'}
            </Text>
            <View style={styles.completedAmountBox}>
              <Text style={styles.completedAmountLabel}>{language === 'bn' ? 'পরিশোধের পরিমাণ' : 'Payable Amount'}</Text>
              <Text style={styles.completedAmountValue}>
                {amount != null ? `₹${amount}` : (order.estimatedBudget ? `₹${order.estimatedBudget}` : (language === 'bn' ? 'আলোচনা অনুযায়ী মূল্য' : 'Agreed Amount'))}
              </Text>
            </View>
            <TouchableOpacity style={styles.completedButton} onPress={() => setShowCompletedModal(false)}>
              <Text style={styles.completedButtonText}>{language === 'bn' ? 'ঠিক আছে (বুঝেছি)' : 'OK / Got it'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 },
  title: { color: '#0f172a', fontSize: 17, fontWeight: '800' },
  subtitle: { color: '#64748b', fontSize: 11, marginTop: 2 },
  content: { padding: 16, paddingBottom: 32 },
  paymentCard: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#c4b5fd', borderRadius: 16, padding: 14, marginBottom: 12 },
  callProvider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#ecfdf5', borderRadius: 12, padding: 12, marginBottom: 12 },
  callProviderText: { color: '#047857', fontSize: 12, fontWeight: '800' },
  paymentHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  paymentCopy: { color: '#475569', fontSize: 12, lineHeight: 18 },
  payViaLabel: { color: '#334155', fontSize: 9, fontWeight: '800', letterSpacing: 0.5, marginTop: 12 },
  upiHint: { color: '#64748b', fontSize: 11, marginTop: 4 },
  cashHint: { color: '#92400e', fontSize: 11, marginTop: 8, lineHeight: 16 },
  paymentNote: { color: '#94a3b8', fontSize: 10, marginTop: 8, lineHeight: 15, textAlign: 'center' },
  qrImage: { width: 190, height: 190, alignSelf: 'center', marginVertical: 12 },
  qrPlaceholder: { alignItems: 'center', justifyContent: 'center', minHeight: 150, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#d1fae5', borderStyle: 'dashed', borderRadius: 12, marginTop: 12, padding: 16 },
  qrPlaceholderTitle: { color: '#334155', fontSize: 12, fontWeight: '800', marginTop: 7 },
  qrPlaceholderCopy: { color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 4 },
  upiId: { color: '#334155', fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  transactionInput: { borderWidth: 1, borderColor: '#ddd6fe', backgroundColor: '#faf5ff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#0f172a', fontSize: 12, marginTop: 12 },
  planChoices: { gap: 8, marginTop: 11 },
  planChoice: { borderWidth: 1, borderColor: '#ddd6fe', borderRadius: 10, padding: 11, backgroundColor: '#ffffff' },
  planChoiceSelected: { borderColor: '#6d28d9', backgroundColor: '#f5f3ff' },
  planChoiceText: { color: '#475569', fontSize: 12, fontWeight: '700' },
  planChoiceTextSelected: { color: '#5b21b6' },
  paymentButton: { backgroundColor: '#6d28d9', alignItems: 'center', paddingVertical: 12, borderRadius: 11, marginTop: 9 },
  paymentButtonDisabled: { opacity: 0.45 },
  paymentButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  paymentStatus: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#f8fafc', borderRadius: 10, padding: 11 },
  approvedText: { flex: 1, color: '#047857', fontSize: 12, fontWeight: '700', lineHeight: 18 },
  pendingText: { flex: 1, color: '#92400e', fontSize: 12, fontWeight: '700', lineHeight: 18 },
  rejectedText: { color: '#b91c1c', fontSize: 11, lineHeight: 16, marginTop: 8 },
  referenceText: { color: '#64748b', fontSize: 10, marginTop: 7 },
  cancelLink: { marginTop: 10 },
  cancelLinkText: { color: '#6d28d9', fontSize: 10, lineHeight: 15, fontWeight: '700' },
  paymentError: { color: '#b91c1c', fontSize: 10, marginTop: 8 },
  detailText: { color: '#475569', fontSize: 12, lineHeight: 18, marginTop: 7 },
  mapCard: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  mapCanvas: { height: 210, backgroundColor: '#eaf5e9', overflow: 'hidden' },
  road: { position: 'absolute', backgroundColor: '#ffffff', borderColor: '#dbe6dd', borderWidth: 1, borderRadius: 20 },
  roadOne: { width: '130%', height: 25, top: 62, left: -20, transform: [{ rotate: '-13deg' }] },
  roadTwo: { width: 24, height: '130%', top: -20, left: '59%', transform: [{ rotate: '18deg' }] },
  roadThree: { width: '120%', height: 18, top: 151, left: -15, transform: [{ rotate: '9deg' }] },
  routeLine: { position: 'absolute', height: 5, borderRadius: 5, backgroundColor: '#059669' },
  routeOne: { width: '35%', left: '23%', top: 108, transform: [{ rotate: '-30deg' }] },
  routeTwo: { width: '30%', left: '49%', top: 94, transform: [{ rotate: '30deg' }] },
  mapMarker: { position: 'absolute', width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff', elevation: 3 },
  providerMarker: { left: '20%', top: 112, backgroundColor: '#059669' },
  destinationMarker: { right: '16%', top: 62, backgroundColor: '#e11d48' },
  mapStatusPill: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#ffffff', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12 },
  demoDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#f59e0b' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#059669' },
  mapEmptyText: { color: '#64748b', fontSize: 12, fontWeight: '600', marginTop: 8, paddingHorizontal: 20, textAlign: 'center' },
  mapStatusText: { color: '#475569', fontSize: 9, fontWeight: '800' },
  mapLegend: { position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  mapLegendText: { color: '#475569', fontSize: 9, fontWeight: '700' },
  locationBlock: { padding: 12 },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  locationLabel: { color: '#64748b', fontSize: 10, fontWeight: '700' },
  locationText: { color: '#0f172a', fontSize: 12, fontWeight: '700', marginTop: 2 },
  liveLocationControls: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12, marginTop: 12, gap: 10 },
  liveLocationCopy: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  liveLocationText: { flex: 1, color: '#334155', fontSize: 11, fontWeight: '700', lineHeight: 16 },
  liveLocationButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', backgroundColor: '#047857', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10 },
  liveLocationStopButton: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3' },
  liveLocationButtonText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  liveLocationStopText: { color: '#be123c' },
  liveLocationPrivacy: { color: '#64748b', fontSize: 10, lineHeight: 14, marginTop: 4, fontStyle: 'italic' },
  statusCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#d1fae5', marginBottom: 12 },
  statusTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center' },
  statusIconComplete: { backgroundColor: '#047857' },
  statusBadge: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusTitle: { fontSize: 12, fontWeight: '900' },
  etaText: { color: '#059669', fontSize: 11, fontWeight: '700', marginTop: 3 },
  progressTrack: { height: 5, backgroundColor: '#e2e8f0', borderRadius: 3, marginTop: 14, overflow: 'hidden' },
  progressFill: { width: '62%', height: '100%', backgroundColor: '#059669', borderRadius: 3 },
  progressComplete: { width: '100%' },
  disclaimer: { color: '#64748b', fontSize: 10, lineHeight: 15, marginTop: 10 },
  timelineHeading: { color: '#334155', fontSize: 11, fontWeight: '800', marginTop: 15, marginBottom: 8 },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 6 },
  timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#059669', marginTop: 4 },
  timelineStatus: { color: '#0f172a', fontSize: 11, fontWeight: '800' },
  timelineMeta: { color: '#64748b', fontSize: 9, lineHeight: 14, marginTop: 2 },
  providerCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#d1fae5', marginBottom: 12 },
  sectionTitle: { color: '#0f172a', fontSize: 13, fontWeight: '800', marginBottom: 12 },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  providerPhoto: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#f1f5f9' },
  providerPhotoPlaceholder: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center' },
  providerName: { color: '#0f172a', fontSize: 14, fontWeight: '800' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  ratingText: { color: '#334155', fontSize: 11, fontWeight: '800' },
  reviewCount: { color: '#64748b', fontSize: 10, marginTop: 3 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f1f5f9', marginTop: 12, paddingTop: 10 },
  amountLabel: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  amount: { color: '#047857', fontSize: 15, fontWeight: '800' },
  surchargeNote: { color: '#7c3aed', fontSize: 10, lineHeight: 15, marginTop: 8 },
  adCard: { backgroundColor: '#faf5ff', borderColor: '#ddd6fe', borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: 13 },
  adHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  adLabel: { color: '#7c3aed', fontSize: 9, fontWeight: '800', letterSpacing: 0.4 },
  adTitle: { color: '#334155', fontSize: 12, fontWeight: '800', marginTop: 7 },
  adSub: { color: '#64748b', fontSize: 10, marginTop: 3 },
  completedBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.68)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  completedCard: { width: '100%', maxWidth: 380, backgroundColor: '#ffffff', borderRadius: 24, padding: 24, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  completedIcon: { marginBottom: 12 },
  completedTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  completedSubtitle: { fontSize: 13, color: '#475569', textAlign: 'center', marginTop: 8, lineHeight: 19 },
  completedAmountBox: { width: '100%', backgroundColor: '#ecfdf5', borderWidth: 1.5, borderColor: '#a7f3d0', borderRadius: 16, padding: 14, alignItems: 'center', marginVertical: 16 },
  completedAmountLabel: { fontSize: 11, fontWeight: '700', color: '#047857' },
  completedAmountValue: { fontSize: 26, fontWeight: '900', color: '#065f46', marginTop: 4 },
  completedButton: { backgroundColor: '#059669', width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  completedButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' }
});
