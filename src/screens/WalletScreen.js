import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, TextInput, Alert, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { tr } from '../config/localization';
import { PLATFORM_FEE_AMOUNT } from '../config/payment';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';

export default function WalletScreen({ topClearance, freeQuota = 3, user, language = 'en', onBack }) {
  const t = value => tr(language, value);
  const [paymentSettings, setPaymentSettings] = useState({});
  const [profile, setProfile] = useState(user || {});
  const [selectedPlan, setSelectedPlan] = useState('daily');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'appSettings', 'public'), snapshot => {
      setPaymentSettings(snapshot.exists() ? snapshot.data() : {});
    }, error => {
      console.warn('Could not load payment QR:', error);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = onSnapshot(doc(db, 'users', user.uid), snapshot => {
      if (snapshot.exists()) setProfile(snapshot.data());
    }, error => {
      console.warn('Could not load user subscription details:', error);
    });
    return unsub;
  }, [user?.uid]);

  const activePlan = profile.activeBookingPlan;
  const now = Date.now();
  const planExpiry = activePlan?.expiresAt?.toMillis
    ? activePlan.expiresAt.toMillis()
    : (activePlan?.expiresAt instanceof Date ? activePlan.expiresAt.getTime() : 0);
  const isPlanActive = ['daily', 'monthly'].includes(activePlan?.type) && planExpiry > now;
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const todayUsage = activePlan?.usageDayKey === todayKey ? Number(activePlan.usageCount || 0) : 0;

  const expiryDateFormatted = planExpiry ? new Date(planExpiry).toLocaleDateString(language === 'bn' ? 'bn-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : '';

  const plans = {
    per_booking: {
      amount: 3,
      title: '₹3',
      label: language === 'bn' ? 'একক বুকিং ফি' : 'Per-Booking Fee',
      desc: language === 'bn' ? 'শুধুমাত্র বর্তমান একটি বুকিংয়ের প্ল্যাটফর্ম চার্জ' : 'Platform fee for a single booking'
    },
    daily: {
      amount: 11,
      title: '₹11',
      label: language === 'bn' ? '১ দিনের পাস' : '1-Day Pass (₹11)',
      desc: language === 'bn' ? 'আজকের বাকি সময়ে সর্বোচ্চ ৪টি পরিষেবায় প্ল্যাটফর্ম চার্জ ফ্রি' : 'Up to 4 services for the rest of today (IST) with ₹0 platform fee'
    },
    monthly: {
      amount: 99,
      title: '₹99',
      label: language === 'bn' ? '৩০ দিনের সুপার সেভার পাস' : '30-Day Pass (₹99)',
      desc: language === 'bn' ? 'ক্রয়ের দিন থেকে টানা ৩০ দিন প্রতিদিন ৪টি করে মোট ১২০টি পরিষেবা' : '4 services each day for 30 continuous days from purchase date'
    }
  };

  const currentPlanObj = plans[selectedPlan] || plans.daily;

  const handleSubmitPayment = async () => {
    const ref = transactionId.trim();
    if (!ref || ref.length < 5) {
      return Alert.alert(
        language === 'bn' ? 'ট্রানজ্যাকশন আইডি লিখুন' : 'Enter Transaction ID',
        language === 'bn' ? 'GPay, PhonePe বা Paytm-এর UTR / Transaction ID দিন।' : 'Please enter the UPI Transaction Reference ID (UTR).'
      );
    }
    if (!user?.uid) {
      return Alert.alert('Sign in required', 'Please sign in to buy a subscription pass.');
    }

    setSubmitting(true);
    try {
      const requestId = `${user.uid}_sub_${Date.now()}`;
      await setDoc(doc(db, 'paymentRequests', requestId), {
        requestId,
        userId: user.uid,
        userName: profile.name || user.name || '',
        userPhone: profile.phone || user.phone || '',
        amount: currentPlanObj.amount,
        planType: selectedPlan,
        transactionId: ref,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setTransactionId('');
      Alert.alert(
        language === 'bn' ? 'পেমেন্ট জমা পড়েছে 🎉' : 'Payment Submitted 🎉',
        language === 'bn'
          ? `আপনার ₹${currentPlanObj.amount} পেমেন্টের রেফারেন্স অ্যাডমিনের কাছে যাচাইয়ের জন্য পাঠানো হয়েছে। যাচাই শেষে সাবস্ক্রিপশন চালু হবে।`
          : `Your ₹${currentPlanObj.amount} payment reference was submitted. Admin will verify and activate your pass shortly.`
      );
    } catch (error) {
      console.error('Failed to submit subscription payment:', error);
      Alert.alert(
        language === 'bn' ? 'জমা দেওয়া যায়নি' : 'Submission failed',
        error.message || 'Check your internet connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('Wallet & Subscriptions')}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <KeyboardSafeScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Free Quota Card */}
          <View style={styles.quotaCard}>
            <View style={styles.icon}><Ionicons name="gift" size={26} color="#059669" /></View>
            <Text style={styles.quotaTitle}>
              {language === 'bn' ? `৩টির মধ্যে ${profile.freeBookingsLeft ?? freeQuota}টি ফ্রি বুকিং বাকি` : `${profile.freeBookingsLeft ?? freeQuota} of 3 free bookings left`}
            </Text>
            <Text style={styles.quotaCopy}>
              {language === 'bn'
                ? 'নতুন গ্রাহকদের জন্য প্রথম ৩টি বুকিং সম্পূর্ণ ফ্রি। অ্যাম্বুলেন্স জরুরি পরিষেবা সর্বদা সম্পূর্ণ ফ্রি।'
                : 'First 3 non-emergency bookings are 100% free. Emergency ambulance is always exempt.'}
            </Text>
          </View>

          {/* Active Subscription Status */}
          <View style={[styles.subscriptionStatusCard, isPlanActive && styles.subscriptionStatusCardActive]}>
            <View style={styles.subStatusRow}>
              <Ionicons
                name={isPlanActive ? 'shield-checkmark' : 'information-circle-outline'}
                size={22}
                color={isPlanActive ? '#059669' : '#64748b'}
              />
              <Text style={[styles.subStatusTitle, isPlanActive && styles.subStatusTitleActive]}>
                {isPlanActive
                  ? (activePlan.type === 'monthly' ? (language === 'bn' ? '৩০ দিনের সুপার সেভার পাস সক্রিয়' : '30-Day Super Saver Active') : (language === 'bn' ? '১ দিনের পাস সক্রিয়' : '1-Day Pass Active'))
                  : (language === 'bn' ? 'কোনো সক্রিয় পাস নেই' : 'No Active Subscription')}
              </Text>
            </View>
            {isPlanActive ? (
              <View style={styles.subActiveDetails}>
                <Text style={styles.subDetailText}>
                  {language === 'bn' ? `আজকের ব্যবহৃত পরিষেবা: ${todayUsage} / ৪টি` : `Today's Usage: ${todayUsage} of 4 services`}
                </Text>
                <Text style={styles.subDetailText}>
                  {language === 'bn' ? `মেয়াদ শেষ: ${expiryDateFormatted}` : `Expires on: ${expiryDateFormatted}`}
                </Text>
              </View>
            ) : (
              <Text style={styles.subStatusCopy}>
                {language === 'bn'
                  ? '৩টি ফ্রি বুকিং শেষ হওয়ার পর প্রতি বুকিংয়ে ₹৩ প্ল্যাটফর্ম ফি প্রযোজ্য, অথবা নিচের পাস কিনলে প্রতিদিন সর্বোচ্চ ৪টি পরিষেবাতে ছাড় পাবেন।'
                  : 'After 3 free bookings, ₹3 platform fee applies per booking, or buy a daily/monthly pass for up to 4 services per day.'}
              </Text>
            )}
          </View>

          {/* Subscription Tier Selection */}
          <View style={styles.purchaseSection}>
            <Text style={styles.sectionHeading}>{language === 'bn' ? 'সাবস্ক্রিপশন পাস বেছে নিন' : 'Choose a Subscription Pass'}</Text>
            <View style={styles.planOptions}>
              {Object.entries(plans).map(([key, item]) => {
                const selected = selectedPlan === key;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.planCard, selected && styles.planCardSelected]}
                    onPress={() => setSelectedPlan(key)}
                  >
                    <View style={styles.planHeader}>
                      <Text style={[styles.planPrice, selected && styles.planPriceSelected]}>{item.title}</Text>
                      {selected && <Ionicons name="checkmark-circle" size={18} color="#7c3aed" />}
                    </View>
                    <Text style={[styles.planLabel, selected && styles.planLabelSelected]}>{item.label}</Text>
                    <Text style={styles.planDesc}>{item.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* QR Code Section */}
            <View style={styles.qrSection}>
              <Text style={styles.qrHeaderTitle}>
                {language === 'bn' ? `অ্যাডমিন কিউআর কোড স্ক্যান করুন (₹${currentPlanObj.amount})` : `Scan Admin QR to Pay ₹${currentPlanObj.amount}`}
              </Text>
              {paymentSettings.paymentQrUrl ? (
                <View style={styles.qrBox}>
                  <Image source={{ uri: paymentSettings.paymentQrUrl }} style={styles.qrImage} resizeMode="contain" />
                  <Text style={styles.qrSub}>
                    {language === 'bn' ? 'Google Pay, PhonePe, Paytm বা যেকোনো UPI অ্যাপ দিয়ে স্ক্যান করুন।' : 'Scan using GPay, PhonePe, Paytm, or any UPI app.'}
                  </Text>
                </View>
              ) : (
                <View style={styles.qrPlaceholder}>
                  <Ionicons name="qr-code-outline" size={36} color="#94a3b8" />
                  <Text style={styles.qrPlaceholderTitle}>{language === 'bn' ? 'কিউআর কোড প্রস্তুত হচ্ছে' : 'Admin Payment QR'}</Text>
                  <Text style={styles.qrPlaceholderCopy}>
                    {language === 'bn' ? 'অ্যাডমিন UPI / GPay নম্বর: +91 81674 81272' : 'UPI / GPay mobile number: +91 81674 81272'}
                  </Text>
                </View>
              )}

              {/* UTR Reference Input */}
              <Text style={styles.inputLabel}>{language === 'bn' ? 'UPI ট্রানজ্যাকশন আইডি (UTR) লিখুন:' : 'Enter UPI Transaction ID / UTR:'}</Text>
              <TextInput
                style={styles.input}
                value={transactionId}
                onChangeText={setTransactionId}
                placeholder={language === 'bn' ? 'যেমন: 4215XXXXXXXX' : 'e.g. 4215XXXXXXXX'}
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                maxLength={40}
              />

              <TouchableOpacity
                style={[styles.payButton, submitting && { opacity: 0.65 }]}
                onPress={handleSubmitPayment}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.payButtonText}>
                    {language === 'bn' ? `₹${currentPlanObj.amount} পেমেন্ট জমা দিন` : `Submit ₹${currentPlanObj.amount} Payment`}
                  </Text>
                )}
              </TouchableOpacity>
              <Text style={styles.footnote}>
                {language === 'bn'
                  ? 'অ্যাডমিন পেমেন্ট যাচাই করে অবিলম্বে আপনার পাস সক্রিয় করে দেবে।'
                  : 'An administrator will verify your UPI transaction and activate your plan.'}
              </Text>
            </View>
          </View>
        </KeyboardSafeScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  content: { padding: 16, paddingBottom: 140 },
  quotaCard: { backgroundColor: '#ffffff', borderColor: '#a7f3d0', borderWidth: 1.5, borderRadius: 18, padding: 18, alignItems: 'center', marginBottom: 14 },
  icon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center' },
  quotaTitle: { color: '#0f172a', fontSize: 16, fontWeight: '800', marginTop: 10, textAlign: 'center' },
  quotaCopy: { color: '#64748b', fontSize: 12, lineHeight: 18, marginTop: 5, textAlign: 'center' },
  subscriptionStatusCard: { backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 18, padding: 16, marginBottom: 14 },
  subscriptionStatusCardActive: { borderColor: '#a7f3d0', backgroundColor: '#f0fdf4' },
  subStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subStatusTitle: { fontSize: 14, fontWeight: '800', color: '#334155' },
  subStatusTitleActive: { color: '#047857' },
  subStatusCopy: { fontSize: 11.5, color: '#64748b', marginTop: 8, lineHeight: 17 },
  subActiveDetails: { marginTop: 8, backgroundColor: '#ffffff', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#d1fae5' },
  subDetailText: { fontSize: 12, fontWeight: '700', color: '#065f46', marginVertical: 2 },
  purchaseSection: { marginTop: 4 },
  sectionHeading: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  planOptions: { gap: 10, marginBottom: 14 },
  planCard: { backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 16, padding: 14 },
  planCardSelected: { borderColor: '#7c3aed', backgroundColor: '#faf5ff' },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planPrice: { fontSize: 20, fontWeight: '900', color: '#334155' },
  planPriceSelected: { color: '#7c3aed' },
  planLabel: { fontSize: 13, fontWeight: '800', color: '#1e293b', marginTop: 3 },
  planLabelSelected: { color: '#6d28d9' },
  planDesc: { fontSize: 11, color: '#64748b', marginTop: 4, lineHeight: 16 },
  qrSection: { backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 18, padding: 16, alignItems: 'center' },
  qrHeaderTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  qrBox: { alignItems: 'center', width: '100%', marginBottom: 12 },
  qrImage: { width: 190, height: 190, borderRadius: 12, marginVertical: 8 },
  qrSub: { fontSize: 11, color: '#64748b', textAlign: 'center', marginTop: 4 },
  qrPlaceholder: { alignItems: 'center', width: '100%', backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa', borderRadius: 14, padding: 16, marginVertical: 10 },
  qrPlaceholderTitle: { fontSize: 13, fontWeight: '800', color: '#9a3412', marginTop: 6 },
  qrPlaceholderCopy: { fontSize: 11.5, color: '#c2410c', marginTop: 4 },
  inputLabel: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '800', color: '#475569', marginTop: 10, marginBottom: 6 },
  input: { width: '100%', backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, fontWeight: '700', color: '#0f172a' },
  payButton: { backgroundColor: '#059669', width: '100%', alignItems: 'center', paddingVertical: 14, borderRadius: 12, marginTop: 14 },
  payButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  footnote: { fontSize: 10.5, color: '#64748b', textAlign: 'center', marginTop: 8, lineHeight: 15 }
});
