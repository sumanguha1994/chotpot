import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function LoginScreen({ onLogin }) {
  const [phone, setPhone] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('1234');

  const handleSendOtp = () => {
    if (phone.length < 10) return Alert.alert('Invalid Number', 'Please enter a valid 10-digit mobile number.');
    setOtpSent(true);
    Alert.alert('OTP Sent', 'Use Demo OTP: 1234 (Free Spark tier avoids paid SMS gateway charges)');
  };

  const handleVerify = async () => {
    if (otp !== '1234') return Alert.alert('Wrong OTP', 'Please enter 1234 for demo login.');
    const uid = 'user_' + phone;
    const userData = {
      uid,
      name: 'Suman Guha Neogi',
      phone: '+91 ' + phone,
      address: 'Jhargram / Kolkata, West Bengal',
      freeBookingsLeft: 3,
      isDemo: false
    };
    try {
      await setDoc(doc(db, 'users', uid), { ...userData, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) {
      // Continues seamlessly even before Firebase keys are pasted
    }
    onLogin(userData);
  };

  return (
    <View style={styles.container}>
      <View>
        <View style={styles.logoBox}>
          <Ionicons name="flash" size={32} color="#ffffff" />
        </View>
        <Text style={styles.title}>ChotPot</Text>
        <Text style={styles.subtitle}>Electrician, Plumber, Party Chef & Go-To-Market Bajar — sob ek click-e!</Text>

        {!otpSent ? (
          <View style={styles.form}>
            <Text style={styles.label}>MOBILE NUMBER</Text>
            <View style={styles.inputRow}>
              <Text style={styles.prefix}>+91</Text>
              <TextInput
                style={styles.input}
                keyboardType="phone-pad"
                maxLength={10}
                value={phone}
                onChangeText={setPhone}
                placeholder="Enter 10-digit number"
              />
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp}>
              <Text style={styles.primaryBtnText}>Get OTP →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.otpBanner}>
              <Text style={styles.otpBannerText}>OTP sent to +91 {phone} (Use 1234)</Text>
              <TouchableOpacity onPress={() => setOtpSent(false)}>
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>ENTER 4-DIGIT OTP</Text>
            <TextInput
              style={styles.otpInput}
              keyboardType="number-pad"
              maxLength={4}
              value={otp}
              onChangeText={setOtp}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerify}>
              <Text style={styles.primaryBtnText}>Verify & Continue</Text>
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
          <Text style={styles.demoBtnText}>Instant Demo Login</Text>
        </TouchableOpacity>
        <Text style={styles.footerNote}>First 5 services every month have ₹0 Platform Fee.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', padding: 24, justifyContent: 'space-between' },
  logoBox: {
    width: 64, height: 64, borderRadius: 18, backgroundColor: '#059669',
    alignItems: 'center', justifyContent: 'center', marginTop: 24, marginBottom: 16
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
});
