import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import {
  addDoc, collection, onSnapshot, orderBy, query, serverTimestamp
} from 'firebase/firestore';
import {
  deleteObject, getDownloadURL, ref, uploadBytesResumable
} from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { tr } from '../config/localization';

const CATEGORIES = [
  { id: 'chef-events', title: 'Chef & Events', subtitle: 'Emergency cooks, parties and event staff', icon: 'restaurant', color: '#e11d48' },
  { id: 'driver-rental', title: 'Driver & Car Rental', subtitle: 'Driver-only and car rental work', icon: 'car-sport', color: '#2563eb' },
  { id: 'home-services', title: 'Home Services', subtitle: 'Electrician, plumber, cleaning and more', icon: 'home', color: '#059669' },
  { id: 'runner-delivery', title: 'Runner Delivery', subtitle: 'Markets, pharmacy and nearby restaurants', icon: 'bicycle', color: '#7c3aed' }
];

const SAMPLE_VIDEO = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';

const DEMO_MEDIA = [
  { id: 'sample-chef-1', categoryId: 'chef-events', type: 'image', title: 'A fresh meal prepared at home', description: 'Sample chef service photo', url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=85' },
  { id: 'sample-chef-2', categoryId: 'chef-events', type: 'image', title: 'Party dining setup', description: 'Sample event service photo', url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85' },
  { id: 'sample-video-1', categoryId: 'chef-events', type: 'video', title: 'Sample service video', description: 'Demo video player sample', url: SAMPLE_VIDEO },
  { id: 'sample-driver-1', categoryId: 'driver-rental', type: 'image', title: 'Car rental sample', description: 'Sample driver and car rental photo', url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85' },
  { id: 'sample-home-1', categoryId: 'home-services', type: 'image', title: 'Home repair sample', description: 'Sample home service photo', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=85' },
  { id: 'sample-market-1', categoryId: 'runner-delivery', type: 'image', title: 'Fresh market produce', description: 'Sample runner delivery photo', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=85' }
];

function GalleryVideo({ item }) {
  const player = useVideoPlayer(item.url, instance => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={styles.video}
      nativeControls
      contentFit="cover"
    />
  );
}

function MediaCard({ item, onOpenImage, language = 'en' }) {
  const t = value => tr(language, value);
  return (
    <View style={styles.mediaCard}>
      {item.type === 'video' ? (
        <GalleryVideo item={item} />
      ) : (
        <TouchableOpacity onPress={() => onOpenImage(item)} activeOpacity={0.9}>
          <Image source={{ uri: item.url }} style={styles.mediaImage} resizeMode="cover" />
        </TouchableOpacity>
      )}
      <View style={styles.mediaCopy}>
        <View style={styles.mediaTagRow}>
          <Text style={styles.mediaType}>{item.type === 'video' ? 'VIDEO' : 'PHOTO'}</Text>
          {item.isDemo && <Text style={styles.demoTag}>DEMO</Text>}
        </View>
        <Text style={styles.mediaTitle}>{t(item.title)}</Text>
        {!!item.description && <Text style={styles.mediaDescription}>{t(item.description)}</Text>}
      </View>
    </View>
  );
}

export default function GalleryScreen({ topClearance, user, language = 'en' }) {
  const t = value => tr(language, value);
  const [categoryId, setCategoryId] = useState(null);
  const [manageMode, setManageMode] = useState(false);
  const [remoteMedia, setRemoteMedia] = useState([]);
  const [galleryError, setGalleryError] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState(CATEGORIES[0].id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [linkType, setLinkType] = useState('image');
  const [asset, setAsset] = useState(null);
  const [working, setWorking] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const isAdmin = user?.isAdmin === true;
  const selectedCategory = CATEGORIES.find(item => item.id === categoryId);
  const categoryMedia = useMemo(() => {
    if (!categoryId) return [];
    return [
      ...DEMO_MEDIA.filter(item => item.categoryId === categoryId).map(item => ({ ...item, isDemo: true })),
      ...remoteMedia.filter(item => item.categoryId === categoryId)
    ];
  }, [categoryId, remoteMedia]);

  useEffect(() => {
    if (!user?.uid || user.isDemo) return undefined;
    try {
      const galleryQuery = query(collection(db, 'galleryMedia'), orderBy('createdAt', 'desc'));
      return onSnapshot(galleryQuery, snapshot => {
        setRemoteMedia(snapshot.docs.map(document => ({ id: document.id, ...document.data() })));
        setGalleryError('');
      }, () => {
        setGalleryError('Live gallery is unavailable. Check Firebase Firestore access.');
      });
    } catch (error) {
      setGalleryError('Live gallery is unavailable. Check Firebase Firestore access.');
      return undefined;
    }
  }, [user?.uid, user?.isDemo]);

  const chooseMedia = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.85,
        videoMaxDuration: 180
      });
      if (result.canceled) return;
      const chosen = result.assets[0];
      if (chosen.fileSize && chosen.fileSize > 150 * 1024 * 1024) {
        return Alert.alert('File too large', 'Choose an image or video smaller than 150 MB.');
      }
      const type = chosen.type === 'video' || chosen.mimeType?.startsWith('video/') ? 'video' : 'image';
      setAsset({ ...chosen, mediaType: type });
      setLink('');
    } catch (error) {
      Alert.alert('Could not open media library', error.message || 'Try again.');
    }
  };

  const addMedia = async () => {
    if (!isAdmin) return Alert.alert('Admin only', 'Ask an administrator to add gallery media.');
    if (!title.trim()) return Alert.alert('Add a title', 'Enter a short title for this gallery item.');
    if (!asset && !link.trim()) return Alert.alert('Choose media', 'Pick an image or video, or paste a direct media link.');
    if (!asset && !/^https?:\/\//i.test(link.trim())) return Alert.alert('Invalid link', 'Use a direct HTTPS or HTTP image/video URL.');

    setWorking(true);
    setUploadProgress(0);
    let storagePath = '';
    let fileBlob = null;
    try {
      let url = link.trim();
      const type = asset?.mediaType || linkType;

      if (asset) {
        const fileName = (asset.fileName || `gallery-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_');
        storagePath = `galleryMedia/${user.uid}/${Date.now()}-${fileName}`;
        const fileResponse = await fetch(asset.uri);
        if (!fileResponse.ok) throw new Error('Could not read the selected file. Choose it again and retry.');
        fileBlob = await fileResponse.blob();
        const mediaRef = ref(storage, storagePath);
        const task = uploadBytesResumable(mediaRef, fileBlob, {
          contentType: asset.mimeType || (type === 'video' ? 'video/mp4' : 'image/jpeg')
        });
        const uploadSnapshot = await new Promise((resolve, reject) => {
          task.on('state_changed', snapshot => {
            setUploadProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
          }, reject, () => resolve(task.snapshot));
        });
        url = await getDownloadURL(uploadSnapshot.ref);
      }

      const category = CATEGORIES.find(item => item.id === categoryDraft);
      await addDoc(collection(db, 'galleryMedia'), {
        categoryId: categoryDraft,
        categoryTitle: category?.title || categoryDraft,
        title: title.trim(),
        description: description.trim(),
        type,
        url,
        storagePath,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
      setTitle('');
      setDescription('');
      setLink('');
      setAsset(null);
      setUploadProgress(0);
      Alert.alert('Gallery updated', 'The media item is now available in its category.');
    } catch (error) {
      if (storagePath) {
        try { await deleteObject(ref(storage, storagePath)); } catch (cleanupError) {}
      }
      Alert.alert('Could not add media', error.message || 'Check Firebase Storage and Firestore configuration and rules.');
    } finally {
      if (typeof fileBlob?.close === 'function') fileBlob.close();
      setWorking(false);
    }
  };

  const headerTitle = t(manageMode ? 'Manage Gallery' : selectedCategory ? selectedCategory.title : 'Work Gallery');
  const headerSubtitle = t(manageMode
    ? 'Add an image or video by file or link'
    : selectedCategory ? selectedCategory.subtitle : 'Photos and videos from local service providers');

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <View style={styles.headerRow}>
          {(selectedCategory || manageMode) ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => { setManageMode(false); setCategoryId(null); }}
              accessibilityLabel="Back to gallery categories"
            >
              <Ionicons name="arrow-back" size={20} color="#0f172a" />
            </TouchableOpacity>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{headerTitle}</Text>
            <Text style={styles.sub}>{headerSubtitle}</Text>
          </View>
          {isAdmin && !manageMode && (
            <TouchableOpacity style={styles.manageButton} onPress={() => setManageMode(true)}>
              <Ionicons name="cloud-upload-outline" size={16} color="#ffffff" />
            <Text style={styles.manageButtonText}>{t('Manage')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {manageMode ? (
        <ScrollView contentContainerStyle={styles.managerContent} keyboardShouldPersistTaps="handled">
          <View style={styles.managerCard}>
            <Text style={styles.sectionHeading}>{t('New gallery item')}</Text>
            <Text style={styles.fieldLabel}>{t('SECTION')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryChoices}>
              {CATEGORIES.map(category => (
                <TouchableOpacity
                  key={category.id}
                  style={[styles.categoryChip, categoryDraft === category.id && styles.categoryChipActive]}
                  onPress={() => setCategoryDraft(category.id)}
                >
                  <Text style={[styles.categoryChipText, categoryDraft === category.id && styles.categoryChipTextActive]}>{t(category.title)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>{t('TITLE')}</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder={t('e.g. Birthday dinner by our party chef')} />
            <Text style={styles.fieldLabel}>{t('CAPTION (OPTIONAL)')}</Text>
            <TextInput style={[styles.input, styles.captionInput]} value={description} onChangeText={setDescription} placeholder={t('Short description')} multiline />

            <Text style={styles.fieldLabel}>{t('ADD BY')}</Text>
            <View style={styles.sourceTabs}>
              <TouchableOpacity style={[styles.sourceTab, !asset && styles.sourceTabActive]} onPress={() => setAsset(null)}>
                <Text style={[styles.sourceTabText, !asset && styles.sourceTabTextActive]}>{t('Media link')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.sourceTab, asset && styles.sourceTabActive]} onPress={chooseMedia}>
                <Text style={[styles.sourceTabText, asset && styles.sourceTabTextActive]}>{t('Upload file')}</Text>
              </TouchableOpacity>
            </View>

            {asset ? (
              <View style={styles.chosenFile}>
                <Ionicons name={asset.mediaType === 'video' ? 'videocam' : 'image'} size={21} color="#059669" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>{asset.fileName || 'Selected media'}</Text>
                  <Text style={styles.fileMeta}>{asset.mediaType === 'video' ? 'Video' : 'Image'}{asset.fileSize ? ` - ${(asset.fileSize / 1024 / 1024).toFixed(1)} MB` : ''}</Text>
                </View>
                <TouchableOpacity onPress={() => setAsset(null)} accessibilityLabel="Remove selected file">
                  <Ionicons name="close-circle" size={22} color="#64748b" />
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.sourceTabs}>
                  {['image', 'video'].map(type => (
                    <TouchableOpacity key={type} style={[styles.sourceTab, linkType === type && styles.sourceTabActive]} onPress={() => setLinkType(type)}>
                      <Text style={[styles.sourceTabText, linkType === type && styles.sourceTabTextActive]}>{t(type === 'image' ? 'Image URL' : 'Video URL')}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  value={link}
                  onChangeText={setLink}
                  placeholder={t('Paste a direct .jpg, .png, or .mp4 link')}
                  autoCapitalize="none"
                  keyboardType="url"
                />
              </>
            )}

            {working && uploadProgress > 0 && <Text style={styles.progressText}>Uploading {uploadProgress}%</Text>}
            <TouchableOpacity style={[styles.publishButton, working && styles.buttonDisabled]} onPress={addMedia} disabled={working}>
              <Ionicons name="cloud-upload" size={18} color="#ffffff" />
              <Text style={styles.publishButtonText}>{t(working ? 'Adding media...' : 'Publish to gallery')}</Text>
            </TouchableOpacity>
            {!!galleryError && <Text style={styles.errorText}>{galleryError}</Text>}
            <Text style={styles.helpText}>{t('Uploaded files go to Firebase Storage; the gallery item and link go to Firestore. Direct links are saved as provided.')}</Text>
          </View>
        </ScrollView>
      ) : selectedCategory ? (
        <ScrollView contentContainerStyle={styles.detailContent}>
          <View style={styles.categoryIntro}>
            <Text style={styles.categoryIntroText}>{t(selectedCategory.subtitle)}</Text>
            <Text style={styles.mediaCount}>{categoryMedia.length} {categoryMedia.length === 1 ? 'item' : 'items'}</Text>
          </View>
          {categoryMedia.map(item => <MediaCard key={item.id} item={item} onOpenImage={setPreviewImage} language={language} />)}
          {categoryMedia.length === 0 && <Text style={styles.emptyText}>{t('No photos or videos here yet.')}</Text>}
          {!!galleryError && <Text style={styles.errorText}>{galleryError}</Text>}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.categoryGrid}>
          {CATEGORIES.map(category => {
            const cover = DEMO_MEDIA.find(item => item.categoryId === category.id && item.type === 'image');
            const itemCount = DEMO_MEDIA.filter(item => item.categoryId === category.id).length + remoteMedia.filter(item => item.categoryId === category.id).length;
            return (
              <TouchableOpacity key={category.id} style={styles.categoryCard} onPress={() => setCategoryId(category.id)} activeOpacity={0.9}>
                {cover ? <Image source={{ uri: cover.url }} style={styles.categoryCover} resizeMode="cover" /> : <View style={[styles.categoryCover, { backgroundColor: `${category.color}18` }]} />}
                <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                  <Ionicons name={category.icon} size={20} color="#ffffff" />
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>{t(category.title)}</Text>
                  <Text style={styles.categorySubtitle}>{t(category.subtitle)}</Text>
                  <Text style={styles.categoryCount}>{language === 'bn' ? `${itemCount}টি ছবি ও ভিডিও` : `${itemCount} photos & videos`}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>
            );
          })}
          {!!galleryError && <Text style={styles.errorText}>{galleryError}</Text>}
        </ScrollView>
      )}

      <Modal visible={!!previewImage} transparent animationType="fade" onRequestClose={() => setPreviewImage(null)}>
        <View style={styles.previewBackdrop}>
          <TouchableOpacity style={styles.previewClose} onPress={() => setPreviewImage(null)}>
            <Ionicons name="close-circle" size={32} color="#ffffff" />
          </TouchableOpacity>
          {!!previewImage && <Image source={{ uri: previewImage.url }} style={styles.fullImage} resizeMode="contain" />}
          {!!previewImage && <Text style={styles.previewTitle}>{previewImage.title}</Text>}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#ffffff', paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  manageButton: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#059669', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 },
  manageButtonText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  categoryGrid: { padding: 14, gap: 12 },
  categoryCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#ffffff', borderRadius: 16, padding: 10, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden' },
  categoryCover: { width: 76, height: 76, borderRadius: 11, backgroundColor: '#e2e8f0' },
  categoryIcon: { position: 'absolute', left: 60, top: 59, width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffffff' },
  categoryCopy: { flex: 1, marginLeft: 4 },
  categoryTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  categorySubtitle: { fontSize: 11, lineHeight: 16, color: '#64748b', marginTop: 3 },
  categoryCount: { fontSize: 10, color: '#059669', fontWeight: '700', marginTop: 5 },
  detailContent: { padding: 14, paddingBottom: 30 },
  categoryIntro: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  categoryIntroText: { fontSize: 12, color: '#64748b', flex: 1 },
  mediaCount: { fontSize: 10, fontWeight: '700', color: '#059669' },
  mediaCard: { backgroundColor: '#ffffff', borderRadius: 16, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  mediaImage: { width: '100%', height: 205, backgroundColor: '#e2e8f0' },
  video: { width: '100%', height: 220, backgroundColor: '#0f172a' },
  mediaCopy: { padding: 12 },
  mediaTagRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  mediaType: { color: '#059669', fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
  demoTag: { color: '#7c3aed', fontSize: 9, fontWeight: '900', backgroundColor: '#f3e8ff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  mediaTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  mediaDescription: { fontSize: 11, color: '#64748b', marginTop: 3 },
  emptyText: { padding: 20, textAlign: 'center', color: '#64748b', fontSize: 13 },
  managerContent: { padding: 14, paddingBottom: 30 },
  managerCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  sectionHeading: { color: '#0f172a', fontWeight: '800', fontSize: 15, marginBottom: 14 },
  fieldLabel: { color: '#475569', fontSize: 10, fontWeight: '900', marginBottom: 7, marginTop: 11, letterSpacing: 0.4 },
  categoryChoices: { flexGrow: 0 },
  categoryChip: { paddingVertical: 8, paddingHorizontal: 11, borderRadius: 9, backgroundColor: '#f1f5f9', marginRight: 7 },
  categoryChipActive: { backgroundColor: '#059669' },
  categoryChipText: { color: '#475569', fontSize: 10, fontWeight: '700' },
  categoryChipTextActive: { color: '#ffffff' },
  input: { minHeight: 42, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, color: '#0f172a', fontSize: 12 },
  captionInput: { minHeight: 68, textAlignVertical: 'top' },
  sourceTabs: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 10, padding: 3, marginBottom: 9 },
  sourceTab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 8 },
  sourceTabActive: { backgroundColor: '#ffffff', shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  sourceTabText: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  sourceTabTextActive: { color: '#0f172a' },
  chosenFile: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, padding: 11, backgroundColor: '#ecfdf5' },
  fileName: { color: '#0f172a', fontSize: 12, fontWeight: '700' },
  fileMeta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  publishButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, backgroundColor: '#059669', paddingVertical: 13, borderRadius: 11, marginTop: 15 },
  publishButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  buttonDisabled: { opacity: 0.6 },
  progressText: { color: '#059669', fontSize: 11, fontWeight: '800', marginTop: 10, textAlign: 'center' },
  helpText: { color: '#64748b', fontSize: 10, lineHeight: 15, marginTop: 12 },
  errorText: { color: '#b91c1c', fontSize: 11, marginTop: 10 },
  previewBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.96)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  previewClose: { position: 'absolute', top: 48, right: 20, zIndex: 1 },
  fullImage: { width: '100%', height: '78%' },
  previewTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700', marginTop: 12 }
});
