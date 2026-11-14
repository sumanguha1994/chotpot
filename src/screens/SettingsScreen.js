import React from 'react';
import { Alert, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import { deleteAccountData } from '../services/accountService';

export default function SettingsScreen({ topClearance, user, freeQuota, language = 'en', onLanguageChange, onNavigate, onLogout, onDeleteAccount }) {
  const t = value => tr(language, value);
  const deleteAccount = () => Alert.alert(t('Confirm account deletion'), t('This removes your ChotPot profile, bookings, complaints, saved location, and gallery uploads from Firebase. This demo login is not a Firebase Authentication account.'), [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Delete Account'), style: 'destructive', onPress: async () => {
      try {
        if (!user?.isDemo) await deleteAccountData(user?.uid);
        Alert.alert(t('Account deleted'), t('Your profile and related app data were deleted.'));
        onDeleteAccount?.();
      } catch (error) {
        Alert.alert(t('Could not delete account'), t('Could not remove all account data. Check your connection and Firebase permissions, then try again.'));
      }
    } }
  ]);
  return <View style={styles.container}>
    <View style={[styles.header, { paddingTop: topClearance + 6 }]}><Text style={styles.title}>{t('Account & Settings')}</Text></View>
    <View style={styles.content}>
      <TouchableOpacity style={styles.profileCard} onPress={() => onNavigate('profile')}>
        <View style={styles.avatar}><Text style={styles.avatarText}>SG</Text></View>
        <View style={{ flex: 1 }}><Text style={styles.name}>{user.name}</Text><Text style={styles.phone}>{user.phone} • {t('Edit Profile')}</Text></View>
        <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
      </TouchableOpacity>
      <View style={styles.languageCard}>
        <View style={styles.languageHeading}><Ionicons name="language" size={18} color="#059669" /><Text style={styles.languageTitle}>{t('Language')}</Text></View>
        <View style={styles.languageOptions}>
          {[['en', 'English'], ['bn', 'বাংলা']].map(([value, label]) => <TouchableOpacity key={value} onPress={() => onLanguageChange?.(value)} style={[styles.languageOption, language === value && styles.languageSelected]}><Text style={[styles.languageOptionText, language === value && styles.languageSelectedText]}>{label}</Text></TouchableOpacity>)}
        </View>
      </View>
      <View style={styles.menuBox}>
        <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('wallet')}><Ionicons name="wallet" size={18} color="#059669" /><Text style={styles.menuText}>{t('Wallet & Free Quota')} ({freeQuota}/3)</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('help')}><Ionicons name="help-circle" size={18} color="#f59e0b" /><Text style={styles.menuText}>{t('Help Desk & Complaint Registration')}</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
        <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => onNavigate('faq')}><Ionicons name="chatbubbles" size={18} color="#2563eb" /><Text style={styles.menuText}>{t('Frequently Asked Questions')}</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
      </View>
      <View style={styles.accountActions}>
        <TouchableOpacity style={styles.deleteBtn} onPress={deleteAccount}><Text style={styles.deleteText}>{t('Delete Account')}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}><Text style={styles.logoutText}>{t('Logout')}</Text></TouchableOpacity>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' }, header: { backgroundColor: '#fff', paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }, title: { fontSize: 18, fontWeight: '800', color: '#0f172a' }, content: { padding: 16 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12 }, avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 }, name: { fontSize: 15, fontWeight: '800', color: '#0f172a' }, phone: { fontSize: 12, color: '#64748b', marginTop: 2 },
  languageCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 }, languageHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 }, languageTitle: { fontWeight: '800', color: '#334155', fontSize: 13 }, languageOptions: { flexDirection: 'row', gap: 9 }, languageOption: { flex: 1, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }, languageSelected: { borderColor: '#059669', backgroundColor: '#ecfdf5' }, languageOptionText: { fontSize: 13, color: '#475569', fontWeight: '700' }, languageSelectedText: { color: '#047857' },
  menuBox: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', marginBottom: 16 }, menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }, menuText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#334155' },
  accountActions: { flexDirection: 'row', gap: 10 }, deleteBtn: { flex: 1, backgroundColor: '#ffe4e6', paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, deleteText: { color: '#be123c', fontWeight: '800', fontSize: 13, textAlign: 'center' }, logoutBtn: { flex: 1, backgroundColor: '#f1f5f9', paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, logoutText: { color: '#334155', fontWeight: '800', fontSize: 13 }
});
