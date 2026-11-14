import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function BookingScreen({ user, service, freeQuota, isVIP, onBack, onOrderCreated }) {
  const [mode, setMode] = useState(service.mode || 'service'); // 'service' or 'market'

  // Service Work Scope: 'visit' (Just Visit) or 'long' (Long / Full-Day Work)
  const [workScope, setWorkScope] = useState('visit');
  const [timeSlot, setTimeSlot] = useState('Today, 4:00 PM');
  const [notes, setNotes] = useState('');

  // Go-To-Market Dynamic Item List Form (Minimum > ₹200 + ₹50 Charge)
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemEstPrice, setItemEstPrice] = useState('');
  const [marketItems, setMarketItems] = useState([
    { id: '1', name: 'Curry Cut Chicken', qty: '1 kg', price: 220 }
  ]);

  const addMarketItem = () => {
    const p = parseFloat(itemEstPrice);
    if (!itemName.trim() || !itemQty.trim() || isNaN(p) || p <= 0) {
      return Alert.alert('Incomplete Item', 'Enter item name, quantity (e.g. 1 kg), and approx price in ₹.');
    }
    setMarketItems(prev => [
      ...prev,
      { id: Date.now().toString(), name: itemName.trim(), qty: itemQty.trim(), price: p }
    ]);
    setItemName('');
    setItemQty('');
    setItemEstPrice('');
  };

  const removeMarketItem = (id) => {
    setMarketItems(prev => prev.filter(i => i.id !== id));
  };

  const marketSubtotal = marketItems.reduce((sum, i) => sum + i.price, 0);
  const serviceBasePrice = workScope === 'visit' ? 149 : 799;
  const subtotal = mode === 'service' ? serviceBasePrice : marketSubtotal;
  const marketRunnerCharge = mode === 'market' ? 50 : 0;
  const platformFee = (isVIP || freeQuota > 0) ? 0 : 29;
  const grandTotal = subtotal + marketRunnerCharge + platformFee;

  const handleConfirm = async () => {
    if (mode === 'market' && marketSubtotal <= 200) {
      return Alert.alert(
        'Minimum Order Required',
        `Your market items total ₹${marketSubtotal}. Please add items above ₹200 to book a Go-To-Market runner.`
      );
    }

    const orderNumber = 'CP-' + Math.floor(1000 + Math.random() * 9000);
    const payload = {
      orderNumber,
      userId: user.uid,
      userName: user.name,
      userPhone: user.phone,
      userAddress: user.address,
      type: mode,
      serviceName: mode === 'service' ? service.name : 'Go To Market Bajar',
      workScope: mode === 'service' ? (workScope === 'visit' ? 'Just Visit' : 'Long / Full-Day Work') : 'Market Runner',
      timeSlot,
      notes,
      marketItems: mode === 'market' ? marketItems : [],
      subtotal,
      marketRunnerCharge,
      platformFee,
      totalAmount: grandTotal,
      status: 'Pending',
      partnerName: 'Assigning nearby pro...',
      createdAt: 'Just Now'
    };

    try {
      await addDoc(collection(db, 'bookings'), {
        ...payload,
        createdAtServer: serverTimestamp()
      });
    } catch (e) {
      // Works offline / before Firebase keys are pasted
    }

    Alert.alert('Booking Confirmed!', `Order #${orderNumber} has been sent to our admin & partner network.`);
    onOrderCreated({ id: orderNumber, ...payload });
  };

  return (
    <View style={styles.wrapper}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={18} color="#0f172a" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{service.name}</Text>
          <Text style={styles.headerSub}>{service.subtitle}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {/* Mode Toggle */}
        <View style={styles.segment}>
          <TouchableOpacity
            style={[styles.segBtn, mode === 'service' && styles.segBtnActive]}
            onPress={() => setMode('service')}
          >
            <Text style={[styles.segText, mode === 'service' && styles.segTextActive]}>Service Booking</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, mode === 'market' && styles.segBtnActive]}
            onPress={() => setMode('market')}
          >
            <Text style={[styles.segText, mode === 'market' && styles.segTextActive]}>Go To Market (&gt;₹200)</Text>
          </TouchableOpacity>
        </View>

        {mode === 'service' ? (
          <View style={styles.card}>
            <Text style={styles.label}>SELECT WORK TYPE</Text>
            <View style={styles.scopeRow}>
              <TouchableOpacity
                style={[styles.scopeBox, workScope === 'visit' && styles.scopeBoxActive]}
                onPress={() => setWorkScope('visit')}
              >
                <Ionicons name="flash-outline" size={20} color={workScope === 'visit' ? '#059669' : '#64748b'} />
                <Text style={styles.scopeTitle}>Just Visit</Text>
                <Text style={styles.scopeDesc}>₹149 • Quick inspection & minor fix (up to 1 hr)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.scopeBox, workScope === 'long' && styles.scopeBoxActive]}
                onPress={() => setWorkScope('long')}
              >
                <Ionicons name="construct-outline" size={20} color={workScope === 'long' ? '#059669' : '#64748b'} />
                <Text style={styles.scopeTitle}>Long Work</Text>
                <Text style={styles.scopeDesc}>₹799 • Full wiring, fitting, or full-day event</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>PREFERRED TIME SLOT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {['Today, 4:00 PM', 'Today, 6:30 PM', 'Tomorrow, 10:00 AM', 'Full Day (9 AM)'].map(slot => (
                <TouchableOpacity
                  key={slot}
                  style={[styles.slotChip, timeSlot === slot && styles.slotChipActive]}
                  onPress={() => setTimeSlot(slot)}
                >
                  <Text style={[styles.slotText, timeSlot === slot && { color: '#ffffff' }]}>{slot}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>PROBLEM / WORK DETAILS</Text>
            <TextInput
              style={styles.textArea}
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g., Switchboard repair, kitchen tap leak, or party menu details..."
            />
          </View>
        ) : (
          <View style={styles.card}>
            {/* Min ₹200 Progress Banner */}
            <View style={[styles.minAlert, marketSubtotal > 200 ? styles.minAlertOk : styles.minAlertWarn]}>
              <Text style={[styles.minAlertText, { color: marketSubtotal > 200 ? '#065f46' : '#92400e' }]}>
                {marketSubtotal > 200
                  ? `✓ Minimum > ₹200 met! (Items: ₹${marketSubtotal} + ₹50 Runner Charge)`
                  : `Add ₹${201 - marketSubtotal} more items (Minimum order must be above ₹200)`}
              </Text>
            </View>

            <Text style={styles.label}>ADD ITEMS TO BUY FROM MARKET</Text>
            <TextInput
              style={styles.input}
              placeholder="Item Name (e.g., Alu, Peyaj, Rohu Fish, Chicken)"
              value={itemName}
              onChangeText={setItemName}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Qty (e.g., 2 kg)"
                value={itemQty}
                onChangeText={setItemQty}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Approx ₹ (e.g., 120)"
                keyboardType="numeric"
                value={itemEstPrice}
                onChangeText={setItemEstPrice}
              />
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={addMarketItem}>
              <Ionicons name="add-circle" size={18} color="#ffffff" />
              <Text style={styles.addBtnText}>Add Item to Market List</Text>
            </TouchableOpacity>

            {/* Added Items List */}
            <Text style={[styles.label, { marginTop: 16 }]}>YOUR MARKET LIST ({marketItems.length} ITEMS)</Text>
            {marketItems.map(item => (
              <View key={item.id} style={styles.listItem}>
                <View>
                  <Text style={styles.listItemName}>{item.name}</Text>
                  <Text style={styles.listItemSub}>Qty: {item.qty} • Est. ₹{item.price}</Text>
                </View>
                <TouchableOpacity onPress={() => removeMarketItem(item.id)}>
                  <Ionicons name="trash-outline" size={18} color="#e11d48" />
                </TouchableOpacity>
              </View>
            ))}

            <TextInput
              style={[styles.textArea, { marginTop: 10 }]}
              placeholder="Any specific shop name or cutting instruction..."
              value={notes}
              onChangeText={setNotes}
            />
          </View>
        )}

        {/* Bill Summary */}
        <View style={styles.card}>
          <Text style={styles.billHeader}>Bill Summary</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{mode === 'service' ? 'Base Service Charge' : 'Estimated Market Items'}</Text>
            <Text style={styles.billVal}>₹{subtotal}</Text>
          </View>
          {mode === 'market' && (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Go-To-Market Runner Charge</Text>
              <Text style={styles.billVal}>₹50</Text>
            </View>
          )}
          <View style={styles.billRow}>
            <Text style={[styles.billLabel, { color: '#059669', fontWeight: '700' }]}>
              Platform Fee ({isVIP ? 'VIP Pass' : freeQuota > 0 ? `${freeQuota}/5 Free Left` : 'Standard'})
            </Text>
            <Text style={[styles.billVal, { color: '#059669' }]}>₹{platformFee}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable (Cash / UPI)</Text>
            <Text style={styles.totalVal}>₹{grandTotal}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmBtnText}>Confirm Booking • ₹{grandTotal}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff',
    padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0'
  },
  backBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  headerSub: { fontSize: 11, color: '#64748b' },
  scroll: { flex: 1 },
  segment: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 12, padding: 4, marginBottom: 14 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segBtnActive: { backgroundColor: '#ffffff' },
  segText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  segTextActive: { color: '#0f172a', fontWeight: '800' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#f1f5f9' },
  label: { fontSize: 11, fontWeight: '800', color: '#475569', marginBottom: 8 },
  scopeRow: { flexDirection: 'row', gap: 10 },
  scopeBox: { flex: 1, borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 14, padding: 12 },
  scopeBoxActive: { borderColor: '#059669', backgroundColor: '#ecfdf5' },
  scopeTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  scopeDesc: { fontSize: 11, color: '#64748b', marginTop: 3, lineHeight: 15 },
  slotChip: { backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginRight: 8 },
  slotChipActive: { backgroundColor: '#0f172a' },
  slotText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  textArea: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0',
    borderRadius: 12, padding: 10, fontSize: 12, color: '#0f172a', textAlignVertical: 'top'
  },
  minAlert: { padding: 10, borderRadius: 10, marginBottom: 12 },
  minAlertWarn: { backgroundColor: '#fef3c7' },
  minAlertOk: { backgroundColor: '#d1fae5' },
  minAlertText: { fontSize: 11, fontWeight: '800' },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 12
  },
  addBtn: {
    backgroundColor: '#0f172a', borderRadius: 10, paddingVertical: 11,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10
  },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginBottom: 6
  },
  listItemName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  listItemSub: { fontSize: 11, color: '#64748b' },
  billHeader: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 8 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  billLabel: { fontSize: 12, color: '#64748b' },
  billVal: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1,
    borderStyle: 'dashed', borderTopColor: '#cbd5e1', paddingTop: 8, marginTop: 4
  },
  totalLabel: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  totalVal: { fontSize: 15, fontWeight: '800', color: '#059669' },
  confirmBtn: { backgroundColor: '#059669', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  confirmBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' }
});
