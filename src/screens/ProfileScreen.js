import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';
import { db } from '../config/firebase';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

export default function ProfileScreen({ topClearance, user, language = 'en', onUpdateUser, onBack }) {
  const t = value => tr(language, value);
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(user.address);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert(t('Required'), t('Please enter your name.'));
    setSaving(true);
    try {
      if (!user.isDemo) await setDoc(doc(db, 'users', user.uid), { uid: user.uid, name: name.trim(), phone: user.phone, address: address.trim(), updatedAt: serverTimestamp() }, { merge: true });
      onUpdateUser({ ...user, name: name.trim(), address: address.trim() });
      Alert.alert(t('Saved'), t('Profile updated successfully!'));
    } catch (error) {
      Alert.alert(t('Could not save profile'), t('Check your Firebase configuration and Firestore rules, then try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('Edit Profile')}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <KeyboardSafeScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.label}>{t('FULL NAME')}</Text>
            <TextInput style={[styles.input, { color: '#111827', backgroundColor: '#FFFFFF' }]} placeholderTextColor="#94a3b8" value={name} onChangeText={setName} placeholder={t('Your name')} />

            <Text style={styles.label}>{t('MOBILE NUMBER')}</Text>
            <TextInput style={[styles.input, { backgroundColor: '#f1f5f9', color: '#64748b' }]} value={user.phone} editable={false} />

            <Text style={styles.label}>{t('SAVED HOME ADDRESS')}</Text>
            <TextInput style={[styles.input, { minHeight: 70, textAlignVertical: 'top', color: '#111827', backgroundColor: '#FFFFFF' }]} placeholderTextColor="#94a3b8" multiline value={address} onChangeText={setAddress} placeholder={t('Your home address')} />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveText}>{saving ? t('Saving...') : t('Save Changes')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardSafeScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0',
    borderRadius: 12, padding: 12, fontSize: 13, fontWeight: '600', color: '#0f172a'
  },
  saveBtn: { backgroundColor: '#059669', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 18 },
  saveText: { color: '#ffffff', fontWeight: '800', fontSize: 13 }
});
