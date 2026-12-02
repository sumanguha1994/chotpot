# ChotPot

ChotPot is an on-demand **hyperlocal services marketplace** built for the Kharagpur / Paschim Medinipur region of West Bengal. It is a **multi-app platform**: one customer app and three operations apps (Admin, Provider, Shopkeeper), all sharing a single Firebase backend.

Built with **Expo (React Native)** and **Firebase** (Firestore, Authentication, Cloud Functions, Storage, FCM), with full **English / Bengali (EN/BN)** support.

---

## The apps at a glance

| App | Folder | Expo slug / package | Users | Purpose |
|---|---|---|---|---|
| **ChotPot (Customer)** | `/` (root) | `chotpot-app` · `com.chotpot.app` | Customers | Browse and book services, shop lists, track orders, pay |
| **ChotPot Admin** | `admin-app/` | `chotpot-admin` · `com.chotpot.admin` | Administrators | Manage orders, providers, shops, services, payments |
| **ChotPot Provider** | `provider-app/` | `chotpot-provider` · `com.chotpot.provider` | Runners / service pros | Accept and complete assigned tasks, shifts, live location, earnings |
| **ChotPot Shopkeeper** | `shopkeeper-app/` | `chotpot-shopkeeper` · `com.chotpot.shopkeeper` | Local shops | Fulfil assigned market orders, item availability, 12-step packing |

---

## Architecture

- **One Firebase project** (`chotpot-af0bd`) is shared by all apps. Each app has its own `src/config/firebase.js` (same web config) and, where required, a `google-services.json`.
- **Roles / access:**
  - **Admin** — Firebase Auth user with the custom claim `admin: true` (granted via `functions/set-admin-claim.js`).
  - **Provider / Shopkeeper** — Firebase **Anonymous Auth** plus a session document (`providerSessions/{uid}` / `shopSessions/{uid}`) mapped by phone (`providerLogins/{phone}` / `shopLogins/{phone}`), with an optional PIN stored on the provider/shop document and enforced in Firestore rules. No paid phone OTP required.
  - **Customer** — Firebase Auth user; owns their bookings, locations and payments.
- **Security:** `firestore.rules` enforces per-role, per-document access plus valid status transitions; `firestore.indexes.json` holds the composite indexes.
- **Server logic:** `functions/` (Node 20) provides callable/trigger-based Cloud Functions.

### Key Firestore collections

| Collection | Purpose |
|---|---|
| `bookings` | Service / market / driver orders, status history, assignment, payment fields, shop workflow |
| `users` | Customer profiles, free-quota and plan state |
| `providers` | Service providers and runners (with category, PIN, status) |
| `allTimeBoys` | Permanent runners assignable to any service |
| `serviceCatalog` | Per-category hours, visibility, express card, pricing rules |
| `shops` / `shopLogins` | Local shop directory and shopkeeper login identities |
| `providerLogins` / `providerSessions` | Provider login lookup and live sessions |
| `shopSessions` | Shopkeeper live sessions |
| `providerShifts` / `providerLocations` | Duty shifts and live GPS positions |
| `customerPayments` | Customer-declared service payments (UPI/Cash) pending admin verification |
| `providerPayouts` / `providerLedger` | Provider payout records and ledger |
| `galleryMedia`, `reviews`, `paymentRequests`, `appSettings` | Gallery, reviews, platform-fee requests, global settings |

---

## 1. Customer app (root)

The customer-facing marketplace.

**Features**
- Service catalog across categories: Home Services (electrician, plumber, septic tank, masseur, gas refill), Chef & Events, Driver & Car Rental, Ambulance, Hospital Aaya, Night Guard, Toto, and market/grocery lists (vegetables, meat, medicine, puja, restaurant, custom list).
- Dynamic **booking forms** per service (`src/config/bookingForms.js`) with validation, scheduling, estimates and market item lists.
- **Service-area check** — confirms the pickup is within the configured radius (default around Jhargram; `src/config/serviceArea.js`).
- **Live tracking** — order status timeline plus the provider's live GPS location on a map when the provider shares it.
- **Payments** — platform fee review via UPI/Cash, and a **service payment** card (scan admin-published QR, enter UPI reference) that goes to admin for verification. A displayed QR is never treated as verified.
- **Wallet / plans**, **order history**, **gallery**, **profile/help/FAQ/legal**, and **EN/BN language toggle**.
- Push notifications via `expo-notifications`.

**Structure**
```
App.js                     # navigation/state shell (home, orders, gallery, history, settings…)
src/
  config/    bookingForms.js  firebase.js  localization.js  payment.js  serviceArea.js
  services/  accountService.js  bookingPolicy.js  bookingService.js  freeQuota.js
             locationService.js  notificationService.js  phoneNumberClaims.js
  screens/   BookingScreen  TrackingScreen  HomeScreen  OrdersScreen  HistoryScreen
             WalletScreen  ProfileScreen  SettingsScreen  GalleryScreen  HelpScreen
             FAQScreen  LegalScreen  LoginScreen
  components/ KeyboardSafeScrollView.js  LiveMap.js
assets/      logo-mark.png (app icon)  runner.jpg  dukandar.jpg  admin-icon.png …
```

---

## 2. Admin app (`admin-app/`)

The operations console for administrators (requires the `admin` claim).

**Features**
- **Dashboard** with KPIs and charts (bookings, providers on duty, payments, service mix).
- **Orders** — search/filter/sort, expandable cards, status updates with per-service allowed states, provider/runner assignment (modal), **local-shop assignment** for market orders, customer/provider quick actions (call, WhatsApp, map), order details and photos.
- **Providers** and **All-Time Boys** management (add/edit/status/delete).
- **Services** — home-card hours and visibility, express promo card, and pricing/surge rules.
- **Shops** — Local Shop Directory CRUD (name, phone, category, area, address, PIN, active) plus **Shopkeeper logins** view and sync.
- **Payments** — platform-fee reviews, customer service-payment verify/reject, and a **Provider Payouts** workspace (gross, commission %, net payable, already paid, pending; filters/search; record payout with UPI/Bank/Cash + reference; payout history).
- **Gallery** management, **reviews** with official replies, and **customer** management.

**Structure:** `App.js` (single large console component), `app.json`, `eas.json`, `google-services.json`, `assets/`.

---

## 3. Provider app (`provider-app/`)

For runners and service professionals.

**Features**
- **Phone + optional PIN login** (Anonymous Auth + `providerSessions`/`providerLogins`).
- **Task dashboard** — Today assigned, Pending, Active, Completed today, Week done, Today earnings; aligned filters.
- **Task details** — fixed header + scrollable body, category-specific **progress steps** (grocery, meat, puja, medicine, restaurant, driver/toto, electrician/plumber/repair, chef/cooking) recorded in `statusHistory`, plus accept/reject, en-route, arrived, start, complete and issue reporting (delayed / unreachable / cancel).
- **Shift** management with **live location sharing** (foreground GPS; admin and customer can see it).
- **Earnings** and **payouts** view. EN/BN support.

**Structure:** `App.js`, `src/config/` (`categoryActions.js`, `firebase.js`, `localization.js`), `src/services/` (`authService`, `taskService`, `shiftService`, `locationService`), `src/screens/` (`TasksScreen`, `TaskDetailsScreen`, `ShiftScreen`, `EarningsScreen`), `src/components/`, `src/notifications.js`, `assets/`.

---

## 4. Shopkeeper app (`shopkeeper-app/`)

For local shops fulfilling market/grocery orders assigned by admin.

**Features**
- **Phone + optional PIN login** (Anonymous Auth + `shopSessions`/`shopLogins`; PIN checked against the shop document in rules).
- **Own-shop orders only** — queries `bookings` where `shopId == currentShop`.
- **12-step workflow:** order assigned → accepted → review list → check availability → record alternatives/partials → confirm price → picking → all picked → packing → packed & ready → handed to delivery partner → **awaiting delivery confirmation**. The shopkeeper **cannot mark delivered** — the provider/admin does.
- **Per-item availability** — Available / Not available / Partial / Alternative, with quantity and note.
- Order timeline, search/filter, EN/BN support.

**Structure:** `App.js`, `src/config/` (`workflow.js`, `firebase.js`, `localization.js`), `src/services/` (`authService.js`, `shopOrderService.js`), `src/screens/` (`OrdersScreen.js`, `OrderDetailsScreen.js`), `src/components/`, `assets/`.

---

## Cloud Functions (`functions/`)

Node 20 functions that complement the client apps:
- `createBooking` — validated booking creation.
- `refreshServiceAvailability` — updates availability when provider docs change.
- `notifyAdminsNewBooking` — notifies admins of new bookings.
- `handleBookingUpdates` — side-effects on booking status changes.
- `set-admin-claim.js` — utility to grant the `admin` custom claim to a Firebase Auth UID.

> Note: Firebase **Cloud Functions require the Blaze (pay-as-you-go) plan**. The apps are otherwise designed to work on the client directly; deploy functions only if enabled.

---

## Tech stack

- **Expo SDK 58**, React Native 0.88, React 19.
- **Firebase JS SDK v11** (Auth, Firestore, Cloud Functions, Storage, Messaging).
- `@react-native-async-storage/async-storage`, `@expo/vector-icons`, `react-native-safe-area-context`.
- App-specific Expo modules: `expo-location`, `expo-notifications`, `expo-image-picker`, `expo-image-manipulator`, `expo-media-library`, `expo-clipboard`, `expo-file-system`, `expo-video`, `react-native-webview`, `react-native-svg`.
- Cloud Functions: `firebase-admin` v13, `firebase-functions` v6.

---

## Repository structure

```
chotpot-app-v1/
├─ App.js  app.json  eas.json  package.json      # Customer app (root)
├─ src/                                          # Customer app source
├─ assets/                                       # Shared source images / icons
├─ admin-app/                                    # Admin console
├─ provider-app/                                 # Provider (runner) app
├─ shopkeeper-app/                               # Shopkeeper app
├─ functions/                                    # Cloud Functions (Node 20)
├─ firebase.json  firestore.rules  firestore.indexes.json
├─ google-services.json                          # Firebase Android config for customer app
├─ ADMIN_SETUP.md                                # Admin provisioning & deployment notes
└─ README.md
```

---

## Getting started

**Prerequisites:** Node 20/22, npm, Expo Go (device) or an emulator, and optionally the EAS CLI and Firebase CLI.

Run each app from its own folder:

```powershell
# Customer app
cd chotpot-app-v1
npm install
npx expo start

# Admin / Provider / Shopkeeper
cd admin-app      # then provider-app, shopkeeper-app
npm install
npx expo start
```

**Lockfile note (important):** EAS uses **npm 10**, but a local npm 12 will rewrite lockfiles incompatibly. When adding/updating dependencies, regenerate the lockfile with npm 10:

```powershell
npx -y npm@10 install
```

**Grant admin access** after creating the admin Firebase Auth user:

```powershell
node functions\set-admin-claim.js <firebase-auth-uid>
```

**Deploy backend config:**

```powershell
firebase use --add                 # select the chotpot-af0bd project
firebase deploy --only firestore:rules,firestore:indexes
# firebase deploy --only functions   # requires Blaze plan
```

**Build an APK** (per app folder). `--profile preview` produces an APK (`eas.json` uses `buildType: apk`):

```powershell
cd admin-app
eas build --platform android --profile preview
```

> `provider-app` and `shopkeeper-app` currently carry **placeholder EAS `projectId`s** in `app.json`. Run `eas init` inside each before building; the customer and admin apps already have real project IDs.

---

## App icons

| App | Icon source | Android adaptive icon |
|---|---|---|
| Customer | `assets/logo-mark.png` | `logo-mark.png` on `#059669` |
| Admin | `admin-app/assets/icon.png` | `admin-app/assets/adaptive-icon.png` |
| Provider | `provider-app/assets/icon.png` (from `assets/runner.jpg`) | same |
| Shopkeeper | `shopkeeper-app/assets/icon.png` (from `assets/dukandar.jpg`) | same |

---

## Security notes

- **Never commit** the Firebase Admin SDK key (`*firebase-adminsdk*.json`, `*service-account*.json`, `serviceAccount*.json`) — it is git-ignored. If one has been exposed, **rotate it** in the Firebase console.
- `.env*` files are ignored; keep secrets out of source. Shared client Firebase config files are safe to ship (they are not secrets), but **Firestore rules** are the real access boundary — always deploy them.
- Firestore reads/writes are role-scoped in `firestore.rules`; do not weaken them.
- A stray secret-like string was previously present in this README and has been **removed**.

