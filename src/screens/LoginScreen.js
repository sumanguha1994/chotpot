import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { auth, db, firebaseConfigured } from '../config/firebase';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';

export default function LoginScreen({ onLogin, language = 'en', onLanguageChange }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const t = value => tr(language, value);

  const handleContinue = async () => {
    const normalizedPhone = phone.replace(/\D/g, '');
    if (!name.trim()) return Alert.alert(t('Required'), t('Please enter your name.'));
    if (normalizedPhone.length !== 10) return Alert.alert(t('Invalid Number'), t('Please enter a valid 10-digit mobile number.'));
    if (!firebaseConfigured) {
      return Alert.alert(t('Firebase setup required'), t('Add your Firebase project configuration and enable Anonymous sign-in before continuing.'));
    }

    setSubmitting(true);
    try {
      const credential = auth.currentUser
        ? { user: auth.currentUser }
        : await signInAnonymously(auth);
      const uid = credential.user.uid;
      const userRef = doc(db, 'users', uid);
      const phoneClaimRef = doc(db, 'phoneNumberClaims', `91${normalizedPhone}`);
      let userData;

      await runTransaction(db, async transaction => {
        const existingUser = await transaction.get(userRef);
        const existingClaim = await transaction.get(phoneClaimRef);
        const existingData = existingUser.data() || {};
        if (existingData.accountDisabled === true) {
          const disabledError = new Error('This account has been disabled by ChotPot support. Contact the Help Desk for assistance.');
          disabledError.code = 'account/disabled';
          throw disabledError;
        }
        const existingDigits = String(existingData.phone || '').replace(/\D/g, '');
        if (existingDigits && !existingDigits.endsWith(normalizedPhone)) {
          throw new Error(t('This account is already linked to a different phone number. Contact the Help Desk if you need to correct it.'));
        }
        if (existingClaim.exists() && existingClaim.data().uid !== uid) {
          throw new Error(t('This phone number is already linked to another account.'));
        }

        userData = {
          uid,
          name: existingData.name || name.trim(),
          phone: existingData.phone || '+91 ' + normalizedPhone,
          phoneVerified: false,
          authProvider: 'anonymous',
          address: existingData.address || '',
          freeBookingsLeft: existingData.freeBookingsLeft ?? 3,
          ...(existingData.freeQuotaCycleNumber != null ? { freeQuotaCycleNumber: existingData.freeQuotaCycleNumber } : {}),
          createdAt: existingData.createdAt || new Date(),
          isDemo: false
        };
        if (!existingClaim.exists()) transaction.set(phoneClaimRef, { uid });
        transaction.set(userRef, {
          ...userData,
          createdAt: existingData.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });
      });

      onLogin(userData);
    } catch (error) {
      const message = ['auth/operation-not-allowed', 'auth/admin-restricted-operation'].includes(error.code)
        ? t('Anonymous sign-in is disabled. In Firebase Console, open Authentication > Sign-in method, enable Anonymous, and save.')
        : error.code === 'account/disabled'
          ? error.message
        : error.code === 'permission-denied'
          ? t('This phone number may already be linked to another account, or phone-number claim rules are not enabled in Firestore.')
          : error.message || t('Please check your connection and Firebase setup, then try again.');
      Alert.alert(t('Could not continue'), message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#ffffff' }}
    >
      <KeyboardSafeScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.languageRow}>{[['en', 'English'], ['bn', 'বাংলা']].map(([value, label]) => <TouchableOpacity key={value} onPress={() => onLanguageChange?.(value)} style={[styles.languageBtn, language === value && styles.languageBtnActive]}><Text style={[styles.languageText, language === value && styles.languageTextActive]}>{label}</Text></TouchableOpacity>)}</View>
        <View style={styles.logoBox}>
          <Image source={require('../../assets/logo-mark.png')} style={styles.logoMark} resizeMode="contain" />
        </View>
        <View style={styles.promoCard}>
          <View style={styles.promoRow}>
            <Text style={styles.promoBadge}>{language === 'bn' ? 'প্রতি ৩০ দিনে ৩টি বুকিং ফ্রি' : '3 FREE BOOKINGS / 30 DAYS'}</Text>
            <Text style={styles.promoText}>{language === 'bn' ? '₹০ প্ল্যাটফর্ম ফি' : '₹0 Platform Fee'}</Text>
          </View>
          <Text style={styles.title}>
            {language === 'bn'
              ? 'ইলেকট্রিশিয়ান, শেফ, ক্লিনার বা দৈনিক বাজার — এক ক্লিকেই!'
              : 'Electrician, Chef, Cleaner ba Daily Bajar — sob ek click-e!'}
          </Text>
          <Text style={styles.subtitle}>
            {language === 'bn'
              ? 'বিশ্বস্ত স্থানীয় পরিষেবা আপনার দরজায় ৩০–৬০ মিনিটে। কোনো লুকানো সাবস্ক্রিপশন নেই।'
              : 'Trusted local pros at your doorstep in 30–60 mins. No hidden subscription required.'}
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>{t('FULL NAME')}</Text>
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            placeholder={t('Enter your name')}
            placeholderTextColor="#94a3b8"
            autoCapitalize="words"
            maxLength={80}
          />
          <Text style={styles.label}>{t('MOBILE NUMBER')}</Text>
          <View style={styles.inputRow}>
            <Text style={styles.prefix}>+91</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
              placeholder={t('Enter 10-digit number')}
            />
          </View>
          <TouchableOpacity style={[styles.primaryBtn, submitting && styles.primaryBtnDisabled]} onPress={handleContinue} disabled={submitting}>
            <Text style={styles.primaryBtnText}>{submitting ? t('Connecting...') : t('Continue without OTP →')}</Text>
          </TouchableOpacity>
          <Text style={styles.authNote}>{t('Your phone number is not verified. This guest account cannot be recovered if you log out or uninstall the app.')}</Text>
        </View>

        <View style={{ marginTop: 20 }}>
          <Text style={styles.footerNote}>{language === 'bn' ? 'প্রতি ৩০ দিনের চক্রে প্রথম ৩টি অ-জরুরি বুকিংয়ে প্ল্যাটফর্ম ফি ₹০।' : 'First 3 non-emergency bookings in each 30-day signup cycle have no platform fee. Emergencies are exempt.'}</Text>
        </View>
      </KeyboardSafeScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, backgroundColor: '#ffffff', padding: 24, paddingTop: 4, paddingBottom: 60, justifyContent: 'space-between' },
  logoBox: {
    width: 64, height: 64, borderRadius: 18, backgroundColor: '#059669',
    alignItems: 'center', justifyContent: 'center', marginTop: 2, marginBottom: 10
  },
  logoMark: { width: 68, height: 68, borderRadius: 18, borderWidth: 2, borderColor: '#ffffff' },
  promoCard: { borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 24, backgroundColor: '#f0fdf9', padding: 12 },
  promoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  promoBadge: { overflow: 'hidden', backgroundColor: '#059669', color: '#ffffff', fontSize: 11, fontWeight: '800', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16 },
  promoText: { color: '#065f46', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '800', color: '#0f172a', lineHeight: 30 },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 8, lineHeight: 23 },
  serviceRow: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: '#d1fae5', marginTop: 20, paddingTop: 14 },
  serviceTile: { flex: 1, minHeight: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fffc', borderRadius: 14, paddingVertical: 10 },
  serviceIcon: { fontSize: 12, marginBottom: 5 },
  serviceLabel: { color: '#0f172a', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  form: { marginTop: 20 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6, letterSpacing: 0.5 },
  nameInput: {
    borderWidth: 1.5, borderColor: '#a7f3d0', borderRadius: 14, paddingHorizontal: 14,
    paddingVertical: 12, fontSize: 15, fontWeight: '600', color: '#0f172a',
    backgroundColor: '#f8fafc', marginBottom: 16
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#a7f3d0',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#f8fafc', marginBottom: 16
  },
  prefix: { fontWeight: '800', color: '#334155', paddingRight: 10, borderRightWidth: 1, borderRightColor: '#cbd5e1' },
  input: { flex: 1, paddingLeft: 10, fontSize: 16, fontWeight: '700', color: '#0f172a' },
  primaryBtn: { backgroundColor: '#059669', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  authNote: { textAlign: 'center', fontSize: 10, color: '#b45309', marginTop: 10, lineHeight: 15 },
  footerNote: { textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 12 }
  ,languageRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 2, marginBottom: 6 }, languageBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: '#f1f5f9' }, languageBtnActive: { backgroundColor: '#ecfdf5' }, languageText: { color: '#64748b', fontSize: 12, fontWeight: '700' }, languageTextActive: { color: '#047857' }
});
