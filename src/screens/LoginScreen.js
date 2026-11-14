import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { tr } from '../config/localization';

export default function LoginScreen({ onLogin, language = 'en', onLanguageChange }) {
  const [phone, setPhone] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('1234');
  const t = value => tr(language, value);

  const handleSendOtp = () => {
    if (phone.length < 10) return Alert.alert(t('Invalid Number'), t('Please enter a valid 10-digit mobile number.'));
    setOtpSent(true);
    Alert.alert(t('OTP Sent'), t('Use Demo OTP: 1234'));
  };

  const handleVerify = async () => {
    if (otp !== '1234') return Alert.alert(t('Wrong OTP'), t('Please enter 1234 for demo login.'));
    const uid = 'user_' + phone;
    const userData = {
      uid,
      name: 'Suman Guha Neogi',
      phone: '+91 ' + phone,
      address: 'Jhargram / Kolkata, West Bengal',
      freeBookingsLeft: 3,
      isDemo: false
    };
    let isAdmin = false;
    const userRef = doc(db, 'users', uid);
    try {
      const existingUser = await getDoc(userRef);
      isAdmin = existingUser.data()?.role === 'admin';
    } catch (e) {}
    try {
      await setDoc(userRef, { ...userData, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) {}
    onLogin({ ...userData, isAdmin });
  };

  return (
    <View style={styles.container}>
      <View>
        <View style={styles.languageRow}>{[['en', 'English'], ['bn', 'বাংলা']].map(([value, label]) => <TouchableOpacity key={value} onPress={() => onLanguageChange?.(value)} style={[styles.languageBtn, language === value && styles.languageBtnActive]}><Text style={[styles.languageText, language === value && styles.languageTextActive]}>{label}</Text></TouchableOpacity>)}</View>
        <View style={styles.logoBox}>
          <Ionicons name="flash" size={32} color="#ffffff" />
        </View>
        <Text style={styles.title}>ChotPot</Text>
        <Text style={styles.subtitle}>{language === 'bn' ? 'ইলেকট্রিশিয়ান, প্লাম্বার, চালক/গাড়ি ভাড়া এবং বাজার ডেলিভারি — দ্রুত পরিষেবা!' : 'Electrician, Plumber, Driver/Car Rental & Go-To-Market Bajar — 30 to 60 min-e available!'}</Text>

        {!otpSent ? (
          <View style={styles.form}>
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
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp}>
              <Text style={styles.primaryBtnText}>{t('Get OTP →')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.otpBanner}>
              <Text style={styles.otpBannerText}>{t('OTP sent to +91')} {phone} ({t('Use 1234')})</Text>
              <TouchableOpacity onPress={() => setOtpSent(false)}>
                <Text style={styles.editLink}>{t('Edit')}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>{t('ENTER 4-DIGIT OTP')}</Text>
            <TextInput
              style={styles.otpInput}
              keyboardType="number-pad"
              maxLength={4}
              value={otp}
              onChangeText={setOtp}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerify}>
              <Text style={styles.primaryBtnText}>{t('Verify & Continue')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View>
        <TouchableOpacity
          style={styles.demoBtn}
          onPress={() => onLogin({
            uid: 'demo_user',
            name: 'Suman Guha Neogi',
            phone: '+91 9876543210',
            address: 'Jhargram / Kolkata, West Bengal',
            isDemo: true
          })}
        >
          <Ionicons name="rocket" size={18} color="#fbbf24" />
          <Text style={styles.demoBtnText}>{t('Instant Demo Login')}</Text>
        </TouchableOpacity>
        <Text style={styles.footerNote}>{language === 'bn' ? 'প্রতি মাসে প্রথম ৩টি পরিষেবায় প্ল্যাটফর্ম ফি ₹০।' : 'First 3 services every month have ₹0 Platform Fee.'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', padding: 24, justifyContent: 'space-between' },
  logoBox: {
    width: 64, height: 64, borderRadius: 18, backgroundColor: '#059669',
    alignItems: 'center', justifyContent: 'center', marginTop: 12, marginBottom: 16
  },
  title: { fontSize: 30, fontWeight: '800', color: '#0f172a' },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 19 },
  form: { marginTop: 28 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6, letterSpacing: 0.5 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#cbd5e1',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#f8fafc', marginBottom: 16
  },
  prefix: { fontWeight: '800', color: '#334155', paddingRight: 10, borderRightWidth: 1, borderRightColor: '#cbd5e1' },
  input: { flex: 1, paddingLeft: 10, fontSize: 16, fontWeight: '700', color: '#0f172a' },
  otpBanner: {
    flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#ecfdf5',
    padding: 12, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#a7f3d0'
  },
  otpBannerText: { fontSize: 12, color: '#065f46', fontWeight: '600' },
  editLink: { fontSize: 12, color: '#059669', fontWeight: '800', textDecorationLine: 'underline' },
  otpInput: {
    borderWidth: 1.5, borderColor: '#cbd5e1', borderRadius: 14, paddingVertical: 12,
    textAlign: 'center', fontSize: 24, fontWeight: '800', letterSpacing: 14, backgroundColor: '#f8fafc', marginBottom: 16
  },
  primaryBtn: { backgroundColor: '#059669', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  demoBtn: {
    backgroundColor: '#0f172a', paddingVertical: 15, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8
  },
  demoBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  footerNote: { textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 12 }
  ,languageRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 2, marginBottom: 6 }, languageBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: '#f1f5f9' }, languageBtnActive: { backgroundColor: '#ecfdf5' }, languageText: { color: '#64748b', fontSize: 12, fontWeight: '700' }, languageTextActive: { color: '#047857' }
});
