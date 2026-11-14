import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';

export default function WalletScreen({ topClearance, walletBal, freeQuota, isVIP, language = 'en', onAddMoney, onToggleVIP, onBack }) {
  const t = value => tr(language, value);
  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('Wallet & Free Quota')}</Text>
      </View>

      <View style={{ padding: 16 }}>
        <View style={styles.walletCard}>
          <View style={styles.row}>
            <View>
              <Text style={{ color: '#94a3b8', fontSize: 12 }}>{t('ChotPot Wallet Balance')}</Text>
              <Text style={styles.bal}>₹{walletBal.toFixed(2)}</Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={onAddMoney}>
              <Text style={styles.addText}>{t('+ Add ₹200')}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.quotaBox}>
            <Text style={{ color: '#e2e8f0', fontSize: 12 }}>{t('Monthly Free Bookings:')}</Text>
            <Text style={{ color: '#fbbf24', fontWeight: '800', fontSize: 12 }}>{language === 'bn' ? `৩টির মধ্যে ${freeQuota}টি বাকি` : `${freeQuota} of 3 Left`}</Text>
          </View>
        </View>

        <View style={styles.vipCard}>
          <Text style={styles.vipTag}>{t('UNLIMITED PASS • ₹99/MO')}</Text>
          <Text style={styles.vipTitle}>{t('Zero Platform Fees All Month')}</Text>
          <Text style={styles.vipSub}>{t('Used all 3 free monthly services? Upgrade to skip platform charges on every order.')}</Text>
          <TouchableOpacity style={[styles.vipBtn, isVIP && { backgroundColor: '#059669' }]} onPress={onToggleVIP}>
            <Text style={styles.vipBtnText}>{t(isVIP ? '✓ VIP Pass Active' : 'Activate VIP Pass (₹99/mo)')}</Text>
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
  walletCard: { backgroundColor: '#0f172a', borderRadius: 22, padding: 20, marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bal: { color: '#ffffff', fontSize: 28, fontWeight: '800', marginTop: 4 },
  addBtn: { backgroundColor: '#10b981', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  addText: { color: '#022c22', fontWeight: '800', fontSize: 12 },
  quotaBox: {
    flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 12, borderRadius: 12, marginTop: 16
  },
  vipCard: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 18, padding: 16 },
  vipTag: { fontSize: 10, fontWeight: '800', color: '#d97706' },
  vipTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  vipSub: { fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 17 },
  vipBtn: { backgroundColor: '#0f172a', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  vipBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 }
});
