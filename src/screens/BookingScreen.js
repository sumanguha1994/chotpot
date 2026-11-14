import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { BOOKING_FORMS } from '../config/bookingForms';
import { tr } from '../config/localization';

const MARKET_HINTS = {
  freshMarket: 'Add vegetables, fruit, and quantities to your checklist.',
  meatMarket: 'Add the fish, meat, or poultry and the quantity you need.',
  medicineMarket: 'Add medicine names and quantities. Attach a prescription or medicine photo if useful.',
  pujaMarket: 'Add flowers, puja items, and quantities.',
  customMarket: 'Add any items you want the runner to pick up.'
};
const BILL_NOTICE_FORMS = ['medicineMarket', 'restaurantOrder'];
const ESTIMATE_FORMS = ['freshMarket', 'meatMarket', 'restaurantOrder', 'pujaMarket', 'customMarket'];

export default function BookingScreen({ topClearance, user, service, serviceLocation, freeQuota, isVIP, language = 'en', onBack, onOrderCreated }) {
  const t = value => tr(language, value);
  const formId = service.formId || 'homeService';
  const form = BOOKING_FORMS[formId] || BOOKING_FORMS.homeService;
  const [answers, setAnswers] = useState({});
  const [listItem, setListItem] = useState('');
  const [listQuantity, setListQuantity] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [marketItems, setMarketItems] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);

  const checkedCount = useMemo(() => marketItems.filter(item => item.checked).length, [marketItems]);
  const setAnswer = (key, value) => setAnswers(current => ({ ...current, [key]: value }));

  const addListItem = () => {
    if (!listItem.trim()) return Alert.alert('Add an item', 'Enter an item name for your shopping list.');
    setMarketItems(current => [...current, {
      id: `${Date.now()}-${Math.random()}`,
      name: listItem.trim(),
      quantity: listQuantity.trim(),
      checked: false
    }]);
    setListItem('');
    setListQuantity('');
  };

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Photo access needed', 'Allow photo library access to attach a medicine or prescription photo.');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8
    });
    if (!result.canceled) setPhoto(result.assets[0]);
  };

  const handleConfirm = async () => {
    if (!serviceLocation) return Alert.alert('Find your location first', 'Pull down on the home screen to check your location and service availability.');
    if (!serviceLocation.withinServiceArea) return Alert.alert('Outside service area', 'ChotPot currently serves within 20 km of Jhargram.');
    if (form.market && marketItems.length === 0) return Alert.alert('Add items', 'Add at least one item to your runner checklist.');
    if (formId === 'restaurantOrder' && !answers.order?.trim()) return Alert.alert('Add your order', 'Enter the dishes you want to order.');

    const orderNumber = 'CP-' + Math.floor(1000 + Math.random() * 9000);
    const payload = {
      orderNumber,
      userId: user.uid,
      userName: user.name,
      userPhone: user.phone,
      userAddress: serviceLocation.address || user.address,
      type: service.mode || 'service',
      formId,
      serviceName: service.name,
      serviceLocation,
      workScope: answers.plan || answers.duration || form.title,
      answers,
      marketItems: form.market ? marketItems : [],
      estimatedBudget: ESTIMATE_FORMS.includes(formId) && estimatedBudget.trim() ? Number(estimatedBudget) : null,
      medicinePhoto: form.photo && photo ? { uri: photo.uri, fileName: photo.fileName || 'medicine-photo' } : null,
      priceStatus: 'Quote required',
      totalAmount: null,
      status: 'Pending',
      partnerName: 'Finding a nearby provider',
      createdAt: 'Just Now'
    };

    setSaving(true);
    let savedToFirebase = false;
    try {
      await addDoc(collection(db, 'bookings'), { ...payload, createdAtServer: serverTimestamp() });
      savedToFirebase = true;
    } catch (error) {
      Alert.alert('Firebase did not save this request', 'The request will appear on this device only. Check src/config/firebase.js and your Firestore rules before accepting live bookings.');
    } finally {
      setSaving(false);
    }
    if (savedToFirebase) {
      Alert.alert('Request sent', `Your ${service.name} request is in Firebase with your location. The provider can share a quote before you confirm the price.`);
    }
    onOrderCreated({ id: orderNumber, ...payload });
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.topBar, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t(service.name)}</Text>
          <Text style={styles.headerSub}>{t(form.title)}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
        {serviceLocation && (
          <View style={styles.locationCard}>
            <Ionicons name="location" size={20} color="#059669" />
            <View style={{ flex: 1 }}>
              <Text style={styles.locationTitle}>{t('Service location')}</Text>
              <Text style={styles.locationAddress}>{serviceLocation.address}</Text>
              <Text style={styles.locationMeta}>
                {serviceLocation.latitude.toFixed(6)}, {serviceLocation.longitude.toFixed(6)} - GPS accuracy about {Math.round(serviceLocation.accuracyMeters || 0)} m
              </Text>
            </View>
          </View>
        )}
        <View style={styles.card}>
          <Text style={styles.formHeaderTitle}>{t(form.title)}</Text>
          <Text style={styles.intro}>{t('Tell us what you need. The provider will share the price before you confirm.')}</Text>

          {form.fields?.map(field => (
            <View key={field.key} style={styles.fieldGroup}>
              <Text style={styles.label}>{t(field.label)}</Text>
              {field.type === 'choice' ? (
                <View style={styles.choiceList}>
                  {field.options.map(option => {
                    const selected = answers[field.key] === option;
                    return (
                      <TouchableOpacity
                        key={option}
                        style={[styles.choice, selected && styles.choiceSelected]}
                        onPress={() => setAnswer(field.key, option)}
                      >
                        <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{t(option)}</Text>
                        {selected && <Ionicons name="checkmark-circle" size={18} color="#059669" />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  style={[styles.input, field.multiline && styles.textArea]}
                  value={answers[field.key] || ''}
                  onChangeText={value => setAnswer(field.key, value)}
                  placeholder={t(field.placeholder || '')}
                  placeholderTextColor="#94a3b8"
                  keyboardType={field.keyboardType || 'default'}
                  multiline={!!field.multiline}
                  numberOfLines={field.multiline ? 3 : 1}
                />
              )}
            </View>
          ))}

          {form.market && (
            <>
              <Text style={styles.intro}>{t(MARKET_HINTS[formId])}</Text>
              {ESTIMATE_FORMS.includes(formId) && <View style={styles.estimateCard}>
                <Text style={styles.label}>{t('OPTIONAL ESTIMATED BUDGET (₹)')}</Text>
                <TextInput style={styles.input} value={estimatedBudget} onChangeText={value => setEstimatedBudget(value.replace(/[^0-9]/g, ''))} keyboardType="numeric" placeholder={t('Approximate amount you plan to spend')} />
                <Text style={styles.estimateNote}>{t('This is your estimate only. The final shop bill or restaurant price may differ.')}</Text>
              </View>}
              {formId === 'medicineMarket' && <View style={styles.billNote}><Ionicons name="receipt-outline" size={18} color="#0369a1" /><Text style={styles.billNoteText}>{t('If the shop provides a bill, the runner will hand it to you when they arrive. If the shop does not provide a bill, there will be no bill to hand over.')}</Text></View>}
              <Text style={styles.label}>{t('SHOPPING CHECKLIST')}</Text>
              <View style={styles.addRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={listItem}
                  onChangeText={setListItem}
                  placeholder="Item name"
                  placeholderTextColor="#94a3b8"
                  onSubmitEditing={addListItem}
                />
                <TextInput
                  style={[styles.input, styles.quantityInput]}
                  value={listQuantity}
                  onChangeText={setListQuantity}
                  placeholder="Qty"
                  placeholderTextColor="#94a3b8"
                />
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={addListItem}>
                <Ionicons name="add" size={18} color="#ffffff" />
                <Text style={styles.addBtnText}>{t('Add to checklist')}</Text>
              </TouchableOpacity>
              {marketItems.map(item => (
                <View key={item.id} style={styles.listItem}>
                  <TouchableOpacity style={styles.checkRow} onPress={() => setMarketItems(current => current.map(row => row.id === item.id ? { ...row, checked: !row.checked } : row))}>
                    <Ionicons name={item.checked ? 'checkbox' : 'square-outline'} size={22} color={item.checked ? '#059669' : '#64748b'} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.listItemName, item.checked && styles.checkedText]}>{item.name}</Text>
                      {!!item.quantity && <Text style={styles.listItemSub}>Quantity: {item.quantity}</Text>}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setMarketItems(current => current.filter(row => row.id !== item.id))} accessibilityLabel={`Remove ${item.name}`}>
                    <Ionicons name="trash-outline" size={18} color="#e11d48" />
                  </TouchableOpacity>
                </View>
              ))}

              {marketItems.length > 0 && <Text style={styles.listCount}>{checkedCount} of {marketItems.length} items checked</Text>}
            </>
          )}

          {formId === 'restaurantOrder' && <View style={styles.billNote}><Ionicons name="receipt-outline" size={18} color="#0369a1" /><Text style={styles.billNoteText}>{t('If the restaurant provides a bill, the runner will hand it to you when they arrive. If the restaurant does not provide a bill, there will be no bill to hand over.')}</Text></View>}

          {form.photo && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('MEDICINE OR PRESCRIPTION PHOTO (OPTIONAL)')}</Text>
              <TouchableOpacity style={styles.photoButton} onPress={choosePhoto}>
                <Ionicons name="camera-outline" size={20} color="#059669" />
                <Text style={styles.photoButtonText}>{photo ? 'Choose a different photo' : 'Upload a photo'}</Text>
              </TouchableOpacity>
              {photo && <Image source={{ uri: photo.uri }} style={styles.photoPreview} />}
            </View>
          )}
        </View>

        <View style={styles.quoteCard}>
          <Ionicons name="information-circle-outline" size={21} color="#0369a1" />
          <Text style={styles.quoteText}>Price is not shown here. Review the provider's quote before agreeing to the booking.</Text>
        </View>
        <TouchableOpacity style={[styles.confirmBtn, saving && { opacity: 0.65 }]} onPress={handleConfirm} disabled={saving}>
          <Text style={styles.confirmBtnText}>{saving ? t('Sending request…') : t('Send Request')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  headerSub: { fontSize: 11, color: '#64748b' },
  scroll: { flex: 1 },
  locationCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 14, padding: 12, marginBottom: 12 },
  locationTitle: { color: '#065f46', fontSize: 12, fontWeight: '800' },
  locationAddress: { color: '#0f172a', fontSize: 12, fontWeight: '600', marginTop: 2 },
  locationMeta: { color: '#475569', fontSize: 10, marginTop: 3 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  estimateCard: { backgroundColor: '#fffbeb', borderColor: '#fde68a', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  estimateNote: { color: '#92400e', fontSize: 11, lineHeight: 16 },
  billNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 10, marginBottom: 10 },
  billNoteText: { flex: 1, color: '#1e40af', fontSize: 11, lineHeight: 17 },
  formHeaderTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  intro: { fontSize: 12, color: '#64748b', lineHeight: 18, marginTop: 5, marginBottom: 12 },
  fieldGroup: { marginTop: 10 },
  label: { fontSize: 11, fontWeight: '800', color: '#475569', marginBottom: 7 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, color: '#0f172a' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  choiceList: { gap: 7 },
  choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  choiceSelected: { borderColor: '#059669', backgroundColor: '#ecfdf5' },
  choiceText: { fontSize: 13, color: '#334155', fontWeight: '600' },
  choiceTextSelected: { color: '#047857' },
  addRow: { flexDirection: 'row', gap: 8 },
  quantityInput: { width: 88 },
  addBtn: { backgroundColor: '#0f172a', borderRadius: 10, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 8, marginBottom: 10 },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, marginTop: 6 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  listItemName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  checkedText: { textDecorationLine: 'line-through', color: '#94a3b8' },
  listItemSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  listCount: { fontSize: 11, color: '#64748b', textAlign: 'right', marginTop: 8 },
  photoButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: '#059669', backgroundColor: '#f0fdf4', borderRadius: 10 },
  photoButtonText: { fontSize: 13, color: '#047857', fontWeight: '700' },
  photoPreview: { width: '100%', height: 190, resizeMode: 'cover', borderRadius: 10, marginTop: 9 },
  quoteCard: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: '#e0f2fe', padding: 12, borderRadius: 12, marginBottom: 12 },
  quoteText: { flex: 1, fontSize: 12, lineHeight: 18, color: '#075985' },
  confirmBtn: { backgroundColor: '#059669', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  confirmBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' }
});
