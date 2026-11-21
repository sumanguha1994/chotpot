# ChotPot Admin, Provider Availability, and Booking Notifications

## What this adds

- The separate `admin-app/` Expo app manages provider phone numbers and availability, customer-facing service hours/visibility, bookings and assignments, payment reviews and QR uploads, shared Gallery images, and official review replies.
- Customer and admin apps use the same Firebase project (`chotpot-af0bd`) and shared Firestore data; you do not need a second Firebase project. Admin sign-in uses a separate Email/Password account with the `admin: true` custom claim.
- `providers/{providerId}` stores each provider. Use `available` (idle), `busy` (in work), `absent`, `not_reached`, or `inactive`; customer booking forms show available/busy counts for their service category.
- `serviceAvailability/{categoryId}` contains aggregate counts only. The admin app updates these counts directly so they work without Cloud Functions. Provider phone numbers are not readable by customer accounts.
- `serviceCatalog/{categoryId}` stores admin-managed customer card hours/visibility and booking time windows.
- Customer booking creation writes a booking and active-booking lock together in a Firestore transaction. Firestore rules restrict customer-created bookings to their own account, initial pending states, valid service names, service-area coordinates, and a matching lock. Free and subscription allowances are consumed when a booking is submitted and restored when it is cancelled or rejected.
- The first three non-emergency bookings are free in each 30-day signup cycle. After that, customers can pay ₹3 per booking, ₹11 for up to four bookings in one day, or ₹99 for up to four bookings per day for 30 days. The admin reviews UPI references manually. Payment QR settings and compressed Gallery images are shared through Firestore, so Firebase Storage and a Blaze upgrade are not required.
- This booking path does not require Cloud Functions or a Blaze upgrade. Because clients write directly, the client-side service-area/time checks and quota calculations are not equivalent to trusted server validation; see the limitations below.
- Booking status/assignment push notifications and live provider-availability aggregation still require deployed Cloud Functions. These are optional for booking submission but require Blaze.
- Admin writes require the Firebase Authentication custom claim `admin: true`. A `users/{uid}.role` field is not an authorization check.

## Configure admin access

1. In Firebase Console, enable **Authentication → Sign-in method → Email/Password**.
2. Create an account for each administrator. Do not use the customer app's anonymous sign-in for admins.
3. Copy the admin's Firebase Auth UID from Authentication → Users.
4. Create/download a Firebase service-account key for local one-time setup. Keep it outside this repository and never put it in an app or commit it.
5. In PowerShell from the project root, grant the claim:

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\secure\firebase-admin-key.json"
   $env:FIREBASE_PROJECT_ID = "chotpot-af0bd"
   node .\functions\set-admin-claim.js FIREBASE_AUTH_UID
   ```

6. Publish the Firestore rules from the project root. Booking submissions require these rules:

   ```powershell
   firebase login
   firebase use chotpot-af0bd
   firebase deploy --only firestore:rules --project chotpot-af0bd
   ```

   Review the rules against your current production data and test them before deployment. Admin status changes, assignments, provider data, payment decisions, and review replies are denied to ordinary accounts.

### Firestore-only booking limitations

- Service-area and schedule validation runs on the app, so a modified client can bypass those checks.
- Firestore rules prevent ordinary accounts from approving payments or changing booking status, provider assignment, prices, or plan grants. The usage counter is protected by paired booking transactions and rules. Time-based quota resets and client-provided booking details still rely partly on device-side logic because this no-Functions design has no trusted booking backend.
- Push notifications on booking/status changes will not update unless the corresponding Firebase Functions are deployed. Provider availability counts are updated by the admin app and do not require Functions.
- If you later choose to enable billing, backend notifications and server-side validation can be restored by deploying Functions; booking submission itself no longer depends on them.

## Run the admin app

From `admin-app/`, install dependencies and start Expo:

```powershell
npm install
npx expo start
```

Sign in with an account that has the custom claim. To create Android/iOS builds, configure EAS for this separate app and use its `com.chotpot.admin` bundle/package IDs.

## Build Android APKs

The customer and admin apps are separate Expo projects and produce separate APKs. They share the Firebase project, but each needs its own APK build:

1. Install Node.js, then create/sign in to your Expo account at `https://expo.dev`.
2. Open a PowerShell terminal in the customer project folder and build the customer APK:

   ```powershell
   cd D:\expo\chotpot-app-v1
   npx eas-cli login
   npx eas-cli build --platform android --profile preview
   ```

   The customer app already has an EAS project ID and `eas.json` APK profile.
3. Configure the admin app as its own EAS project, then build its APK:

   ```powershell
   cd D:\expo\chotpot-app-v1\admin-app
   npx eas-cli init
   npx eas-cli build --platform android --profile preview
   ```

   During `eas init`, use the same Expo account and create a **new admin EAS project**. It will add the admin project's ID to the Expo configuration. Keep the existing app IDs (`com.chotpot.app` and `com.chotpot.admin`) distinct.
4. When each build finishes, open its build page and download the `.apk`. Transfer it to the matching Android device and allow installation from that source if Android asks.
5. Before signing in to the admin APK, finish the admin Firebase setup above (Email/Password account, `admin: true` custom claim, and deployed Firestore rules).

APK builds can be created before push credentials are set up. Booking creation, Gallery uploads, payment QR updates, and provider counts work without Functions or Firebase Storage. Admin compresses Gallery/QR images and stores them in Firestore; choose a smaller image if it exceeds the Firestore document-size limit. Remote push delivery needs Android FCM credentials and the deployed notification Functions. Publish the Firestore rules before using admin uploads or the new payment flow.

## Enable real push notifications

1. This is optional and requires the **Blaze** plan. Functions may fit within no-cost usage allowances, but Blaze requires a billing account and usage can incur charges; set a budget alert in Google Cloud Billing. Skip this section if you do not want to link billing.
2. Configure EAS project IDs, Android FCM v1 credentials, and Apple Push Notification service credentials for both the customer and admin apps. Use EAS credentials management; do not put service-account keys in either app.
3. Build and install a development or production customer app on a physical device. Expo Go does not provide production remote-push behavior for this setup.
4. Accept the notification permission prompt in each app. Customer tokens are stored under `userNotificationTokens/{uid}/tokens/`; admin tokens are stored in `adminNotificationTokens/`. Tokens are restricted to their signed-in owner and the server.
5. Deploy the notification and provider-availability Functions. New bookings notify admins; booking status and provider-assignment changes notify the customer and admins through Expo's push service. Tapping the notification opens the customer tracker or highlights the booking in admin Orders. Booking creation itself continues to use Firestore and does not depend on deploying the `createBooking` callable.

The customer app still uses anonymous Firebase accounts and manually entered, unverified phone numbers. This admin setup does not verify customer phone ownership.
