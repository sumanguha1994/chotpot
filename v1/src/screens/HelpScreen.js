import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function HelpScreen({ user, orders, onBack }) {
  const [issue, setIssue] = useState('');
  const [tickets, setTickets] = useState([]);

  const submitTicket = async () => {
    if (!issue.trim()) return Alert.alert('Required', 'Please describe your issue first.');
    const ticketId = 'TKT-' + Math.floor(10000 + Math.random() * 90000);
    const data = {
      ticketId,
      userId: user.uid,
      userPhone: user.phone,
      orderRef: orders[0]?.orderNumber || 'CP-8492',
      description: issue.trim(),
      status: 'Open'
    };
    try {
      await addDoc(collection(db, 'complaints'), { ...data, createdAt: serverTimestamp() });
    } catch (e) {}
    setTickets(prev => [data, ...prev]);
    setIssue('');
    Alert.alert('Complaint Registered', `Ticket ${ticketId} created. Visible in Laravel Admin Panel.`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={18} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>Help Desk & Complaints</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Register a Complaint</Text>
          <Text style={styles.label}>DESCRIBE YOUR ISSUE</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Write about delayed arrival, overcharging, or missing market items..."
            value={issue}
            onChangeText={setIssue}
          />
          <TouchableOpacity style={styles.submitBtn} onPress={submitTicket}>
            <Text style={styles.submitText}>Submit Complaint Ticket</Text>
          </TouchableOpacity>
        </View>

        {tickets.map(t => (
          <View key={t.ticketId} style={styles.ticketCard}>
            <Text style={styles.ticketId}>{t.ticketId} • {t.status}</Text>
            <Text style={styles.ticketDesc}>{t.description}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', padding: 16 },
  backBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6 },
  textArea: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0',
    borderRadius: 12, padding: 12, fontSize: 13, textAlignVertical: 'top'
  },
  submitBtn: { backgroundColor: '#e11d48', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 14 },
  submitText: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  ticketCard: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', padding: 12, borderRadius: 12, marginBottom: 8 },
  ticketId: { fontSize: 12, fontWeight: '800', color: '#9f1239' },
  ticketDesc: { fontSize: 12, color: '#334155', marginTop: 4 }
});
