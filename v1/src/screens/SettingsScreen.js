import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SettingsScreen({ user, freeQuota, onNavigate, onLogout }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Account & Settings</Text>
      </View>

      <View style={{ padding: 16 }}>
        <TouchableOpacity style={styles.profileCard} onPress={() => onNavigate('profile')}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>SG</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.phone}>{user.phone} • Edit Profile</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </TouchableOpacity>

        <View style={styles.menuBox}>
          <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('wallet')}>
            <Ionicons name="wallet" size={18} color="#059669" />
            <Text style={styles.menuText}>Wallet & Free Quota ({freeQuota}/5 Left)</Text>
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('help')}>
            <Ionicons name="help-circle" size={18} color="#f59e0b" />
            <Text style={styles.menuText}>Help Desk & Complaint Registration</Text>
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#ffffff', padding: 18, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff',
    padding: 16, borderRadius: 16, marginBottom: 14
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
  name: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  phone: { fontSize: 12, color: '#64748b', marginTop: 2 },
  menuBox: { backgroundColor: '#ffffff', borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16,
    borderBottomWidth: 1, borderBottomColor: '#f1f5f9'
  },
  menuText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#334155' },
  logoutBtn: { backgroundColor: '#ffe4e6', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  logoutText: { color: '#e11d48', fontWeight: '800', fontSize: 13 }
});
