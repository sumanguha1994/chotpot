import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';

export default function ProfileScreen({ topClearance, user, language = 'en', onUpdateUser, onBack }) {
  const t = value => tr(language, value);
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(user.address);

  const handleSave = () => {
    onUpdateUser({ ...user, name, address });
    Alert.alert(t('Saved'), t('Profile updated successfully!'));
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('Edit Profile')}</Text>
      </View>

      <View style={{ padding: 16 }}>
        <View style={styles.card}>
          <Text style={styles.label}>{t('FULL NAME')}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} />

          <Text style={styles.label}>{t('MOBILE NUMBER')}</Text>
          <TextInput style={[styles.input, { backgroundColor: '#f1f5f9', color: '#64748b' }]} value={user.phone} editable={false} />

          <Text style={styles.label}>{t('SAVED HOME ADDRESS')}</Text>
          <TextInput style={styles.input} multiline value={address} onChangeText={setAddress} />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveText}>{t('Save Changes')}</Text>
          </TouchableOpacity>
        </View>
      </View>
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
