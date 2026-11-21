# ChotPot — React Native (Expo) + Firebase App

## 1. Quick Start
1. Extract this zip folder and open a terminal inside `chotpot-app`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the mobile preview:
   ```bash
   npx expo start
   ```
4. Scan the QR code using the **Expo Go** app on your Android or iPhone.

## 2. Connect Free Firebase (Spark Plan)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project on the **Spark (Free) Plan** (50K reads/day, 20K writes/day, 1 GB storage free).
2. Enable **Firestore Database** in test/production mode.
3. Add a **Web App** in Project Settings and copy the `firebaseConfig` object into `src/config/firebase.js`.

## 3. Admin App, Provider Availability, and Notifications
- The separate Expo admin app is in `admin-app/`. It manages providers, availability, booking statuses and assignments, payment reviews, and official review replies.
- Admin access is enforced with Firebase Authentication custom claims and Firestore rules; do not grant access by setting a client-editable profile field.
- Setup, secure admin provisioning, deployment, and push-notification requirements are in [ADMIN_SETUP.md](./ADMIN_SETUP.md).

## 4. Jhargram Service Area and Customer Locations
- Edit the service center and radius in `src/config/serviceArea.js`.
- On Home, the customer can tap the location header or pull down to refresh. The app asks for foreground location permission, checks the straight-line distance from Jhargram, and stores the latest fix in Firestore at `userLocations/{userId}`.
- Each booking also includes a `serviceLocation` object with latitude, longitude, GPS accuracy, address, distance from Jhargram, and capture time.
- Before production, replace the sample Firebase values in `src/config/firebase.js`, enable Firestore, and configure rules so the customer can write their own `userLocations/{userId}` document and authorized service staff can read it. The demo OTP in this project is not Firebase Authentication.

## 5. Work Gallery
- The Gallery tab has separate pages for Chef & Events, Driver & Car Rental, Home Services, and Runner Delivery. It includes demo photos and one sample video.
- Gallery media records are stored in the Firestore `galleryMedia` collection. Uploaded files go to the Firebase Storage `galleryMedia/` folder; direct media URLs can be added without uploading a file.
- Gallery uploads are not managed from the separate admin app yet. Use Firebase Console or a future admin upload screen; protect writes with admin-only Firestore and Storage rules.
- Enable Firebase Storage and replace the sample Firebase config, including the exact bucket name shown in Firebase Console. Rebuild the APK after installing the video module: `eas build -p android --profile preview`.


// "extra": {
    //   "eas": {
    //     "projectId": "abdb74b3-89ec-4c41-90e2-b031204ec080"
    //   }
    // }



    cai_wLrMbNhjISNQKTmcrkOxgCUmhzyy5vzS9FuSIDJwyx8