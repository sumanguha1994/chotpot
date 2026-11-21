import React, { useEffect, useState } from 'react';
import { Alert, View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';
import KeyboardSafeScrollView from '../components/KeyboardSafeScrollView';
import { deleteAccountData } from '../services/accountService';
import { db } from '../config/firebase';
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { auth } from '../config/firebase';
import { deleteUser } from 'firebase/auth';

export default function SettingsScreen({ topClearance, user, freeQuota, language = 'en', onLanguageChange, onNavigate, onLogout, onDeleteAccount }) {
  const t = value => tr(language, value);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittedReviews, setSubmittedReviews] = useState([]);
  const [reviewsError, setReviewsError] = useState('');
  const [reviewScrollOffset, setReviewScrollOffset] = useState(0);
  const [reviewViewportHeight, setReviewViewportHeight] = useState(0);
  const [reviewContentHeight, setReviewContentHeight] = useState(0);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const reviewsQuery = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    return onSnapshot(reviewsQuery, snapshot => {
      const reviews = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      setSubmittedReviews(reviews);
      setReviewsError('');
    }, error => {
      console.error('Failed to load community reviews:', error);
      setReviewsError(error.message || t('Could not load reviews. Check Firestore review rules.'));
    });
  }, [user?.uid, language]);

  const deleteAccount = () => Alert.alert(t('Confirm account deletion'), t('This removes your ChotPot profile and app data. Order and payment records are retained for service history and administration. Your phone number is not verified.'), [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Delete Account'), style: 'destructive', onPress: async () => {
      try {
        await deleteAccountData(user?.uid);
        if (!auth.currentUser) throw new Error('No signed-in Firebase account was found.');
        await deleteUser(auth.currentUser);
        Alert.alert(t('Account deleted'), t('Your profile and related app data were deleted. Order and payment records remain available to administrators.'));
        onDeleteAccount?.();
      } catch (error) {
        console.error('Failed to delete account data:', error);
        Alert.alert(
          t('Could not delete account'),
          error.message || t('Could not remove all account data. Check your connection and Firebase permissions, then try again.')
        );
      }
    } }
  ]);
  const confirmLogout = () => Alert.alert(
    t('Log out?'),
    t('This guest account has no verified recovery method. Logging out will make this account and its bookings inaccessible on this device.'),
    [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Logout'), style: 'destructive', onPress: onLogout }
    ]
  );
  const submitReview = async () => {
    if (!rating) return Alert.alert(t('Select a rating'), t('Please choose a star rating before submitting.'));
    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        userId: user.uid,
        userName: user.name,
        rating,
        review: review.trim(),
        createdAt: serverTimestamp()
      });
      setRating(0);
      setReview('');
      Alert.alert(t('Thank you'), t('Your rating and review have been submitted.'));
    } catch (error) {
      console.error('Failed to submit review:', error);
      Alert.alert(t('Could not submit review'), error.message || t('Please check your connection and Firestore review rules, then try again.'));
    } finally {
      setSubmittingReview(false);
    }
  };
  return <View style={styles.container}>
    <View style={[styles.header, { paddingTop: topClearance + 6 }]}><Text style={styles.title}>{t('Account & Settings')}</Text></View>
    <KeyboardSafeScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TouchableOpacity style={styles.profileCard} onPress={() => onNavigate('profile')}>
        <View style={styles.avatar}><Text style={styles.avatarText}>SG</Text></View>
        <View style={{ flex: 1 }}><Text style={styles.name}>{user.name}</Text><Text style={styles.phone}>{user.phone} • {t('Phone number not verified')}</Text><Text style={styles.phone}>{t('Edit Profile')}</Text></View>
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
        <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('faq')}><Ionicons name="chatbubbles" size={18} color="#2563eb" /><Text style={styles.menuText}>{t('Frequently Asked Questions')}</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert(
            t('Become a Service Provider - Earn Weekly'),
            t('Interested in earning weekly by providing services? Contact our help desk to register your interest.'),
            [
              { text: t('Cancel'), style: 'cancel' },
              { text: t('Contact Help Desk'), onPress: () => onNavigate('help') }
            ]
          )}
        >
          <Ionicons name="briefcase" size={18} color="#7c3aed" />
          <Text style={styles.menuText}>{t('Become a Service Provider - Earn Weekly')}</Text>
          <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => onNavigate('terms')}><Ionicons name="document-text" size={18} color="#7c3aed" /><Text style={styles.menuText}>{t('Terms & Conditions')}</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
        <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => onNavigate('privacy')}><Ionicons name="shield-checkmark" size={18} color="#0f766e" /><Text style={styles.menuText}>{t('Privacy Policy')}</Text><Ionicons name="chevron-forward" size={16} color="#94a3b8" /></TouchableOpacity>
      </View>
      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <View style={styles.reviewHeading}>
            <Ionicons name="star" size={19} color="#f59e0b" />
            <Text style={styles.reviewTitle}>{t('Rating & Review')}</Text>
          </View>
        </View>
        <Text style={styles.reviewPrompt}>{t('How is your ChotPot experience?')}</Text>
        <View style={styles.ratingStars}>
          {[1, 2, 3, 4, 5].map(star => (
            <TouchableOpacity key={star} onPress={() => setRating(star)} accessibilityLabel={`${star} stars`}>
              <Ionicons name={rating >= star ? 'star' : 'star-outline'} size={30} color="#f59e0b" />
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={styles.reviewInput}
          value={review}
          onChangeText={setReview}
          placeholder={t('Write a review (optional)')}
          placeholderTextColor="#94a3b8"
          multiline
          maxLength={500}
        />
        <TouchableOpacity style={[styles.reviewButton, submittingReview && styles.reviewButtonDisabled]} onPress={submitReview} disabled={submittingReview}>
          <Text style={styles.reviewButtonText}>{submittingReview ? t('Submitting…') : t('Submit Rating')}</Text>
        </TouchableOpacity>
        <View style={styles.submittedReviews}>
          <Text style={styles.submittedTitle}>{t('Community reviews')} ({submittedReviews.length})</Text>
          <View style={styles.reviewFeed}>
            <ScrollView
              style={styles.reviewFeedScroll}
              contentContainerStyle={styles.reviewFeedContent}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              onLayout={event => setReviewViewportHeight(event.nativeEvent.layout.height)}
              onContentSizeChange={(_, height) => setReviewContentHeight(height)}
              onScroll={event => setReviewScrollOffset(event.nativeEvent.contentOffset.y)}
              scrollEventThrottle={16}
            >
              {submittedReviews.map(item => (
                <View key={item.id} style={styles.submittedReview}>
                  <View style={styles.reviewerHeader}>
                    <View style={styles.reviewerAvatar}>
                      <Text style={styles.reviewerInitial}>{(item.userName || 'C').trim().charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.reviewerIdentity}>
                      <Text style={styles.reviewerName}>{item.userName || t('ChotPot user')}</Text>
                      <Text style={styles.submittedDate}>{item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : t('Just submitted')}</Text>
                    </View>
                    <View style={styles.submittedStars}>
                      {Array.from({ length: item.rating }, (_, index) => <Ionicons key={index} name="star" size={13} color="#f59e0b" />)}
                    </View>
                  </View>
                  {!!item.review && <Text style={styles.submittedCopy}>{item.review}</Text>}
                  {!!item.adminResponse && <View style={styles.adminResponse}>
                    <Text style={styles.adminResponseLabel}>{t('ChotPot response')}</Text>
                    <Text style={styles.submittedCopy}>{item.adminResponse}</Text>
                  </View>}
                </View>
              ))}
              {submittedReviews.length === 0 && !reviewsError && <Text style={styles.reviewEmpty}>{t('No reviews yet. Be the first to share your experience.')}</Text>}
              {!!reviewsError && <Text style={styles.reviewError}>{reviewsError}</Text>}
            </ScrollView>
            {reviewContentHeight > reviewViewportHeight && reviewViewportHeight > 0 && (
              <View style={styles.reviewScrollTrack}>
                <View style={[
                  styles.reviewScrollThumb,
                  {
                    height: Math.max(26, (reviewViewportHeight * reviewViewportHeight) / reviewContentHeight),
                    top: (reviewScrollOffset / (reviewContentHeight - reviewViewportHeight))
                      * (reviewViewportHeight - Math.max(26, (reviewViewportHeight * reviewViewportHeight) / reviewContentHeight))
                  }
                ]} />
              </View>
            )}
          </View>
        </View>
      </View>
      <View style={styles.accountActions}>
        <TouchableOpacity style={styles.deleteBtn} onPress={deleteAccount}><Text style={styles.deleteText}>{t('Delete Account')}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}><Text style={styles.logoutText}>{t('Logout')}</Text></TouchableOpacity>
      </View>
    </KeyboardSafeScrollView>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' }, header: { backgroundColor: '#fff', paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }, title: { fontSize: 18, fontWeight: '800', color: '#0f172a' }, content: { padding: 16, paddingBottom: 32 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12 }, avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#059669', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 }, name: { fontSize: 15, fontWeight: '800', color: '#0f172a' }, phone: { fontSize: 12, color: '#64748b', marginTop: 2 },
  languageCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 }, languageHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 }, languageTitle: { fontWeight: '800', color: '#334155', fontSize: 13 }, languageOptions: { flexDirection: 'row', gap: 9 }, languageOption: { flex: 1, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }, languageSelected: { borderColor: '#059669', backgroundColor: '#ecfdf5' }, languageOptionText: { fontSize: 13, color: '#475569', fontWeight: '700' }, languageSelectedText: { color: '#047857' },
  menuBox: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', marginBottom: 16 }, menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }, menuText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#334155' },
  reviewCard: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#a7f3d0' },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  reviewHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  reviewPrompt: { fontSize: 12, color: '#64748b', marginTop: 10 },
  ratingStars: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 12, backgroundColor: '#f0fdf4', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  reviewInput: { minHeight: 76, backgroundColor: '#f8fffc', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 12, padding: 12, fontSize: 13, textAlignVertical: 'top', color: '#0f172a' },
  reviewButton: { backgroundColor: '#059669', alignItems: 'center', paddingVertical: 12, borderRadius: 12, marginTop: 10 },
  reviewButtonDisabled: { opacity: 0.6 },
  reviewButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  submittedReviews: { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#d1fae5' },
  submittedTitle: { color: '#334155', fontSize: 12, fontWeight: '800', marginBottom: 8 },
  reviewFeed: { height: 220, flexDirection: 'row', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 12, overflow: 'hidden', backgroundColor: '#fcfffd' },
  reviewFeedScroll: { flex: 1 },
  reviewFeedContent: { paddingHorizontal: 9, paddingVertical: 4 },
  submittedReview: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 11, marginVertical: 5, borderWidth: 1, borderColor: '#ecfdf5' },
  reviewerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewerAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center' },
  reviewerInitial: { color: '#047857', fontSize: 13, fontWeight: '800' },
  reviewerIdentity: { flex: 1 },
  reviewerName: { color: '#334155', fontSize: 11, fontWeight: '800' },
  submittedStars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  submittedCopy: { color: '#475569', fontSize: 12, marginTop: 5, lineHeight: 18 },
  adminResponse: { marginTop: 8, padding: 8, borderLeftWidth: 3, borderLeftColor: '#059669', backgroundColor: '#ecfdf5', borderRadius: 6 },
  adminResponseLabel: { color: '#047857', fontSize: 10, fontWeight: '800' },
  submittedDate: { color: '#94a3b8', fontSize: 9, marginTop: 2 },
  reviewScrollTrack: { width: 4, marginVertical: 7, marginRight: 4, backgroundColor: '#ecfdf5', borderRadius: 2 },
  reviewScrollThumb: { position: 'absolute', width: 4, left: 0, backgroundColor: '#059669', borderRadius: 2 },
  reviewEmpty: { color: '#64748b', fontSize: 11, lineHeight: 17 },
  reviewError: { color: '#b91c1c', fontSize: 11, lineHeight: 17 },
  accountActions: { flexDirection: 'row', gap: 10 },
  deleteBtn: { flex: 1, minWidth: 0, minHeight: 48, backgroundColor: '#ffe4e6', paddingHorizontal: 8, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: '#be123c', fontWeight: '800', fontSize: 13, textAlign: 'center', flexWrap: 'wrap' },
  logoutBtn: { flex: 1, minWidth: 0, minHeight: 48, backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  logoutText: { color: '#334155', fontWeight: '800', fontSize: 13, textAlign: 'center', flexWrap: 'wrap' }
});
