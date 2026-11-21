import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../config/localization';

const LEGAL_DOCUMENTS = {
  terms: {
    title: 'Terms & Conditions',
    bnTitle: 'শর্তাবলি',
    intro: 'These draft terms describe use of ChotPot, a local service-request app for Jhargram and locations within approximately 20 km. Please have an Indian legal professional review them before public launch.',
    bnIntro: 'এই খসড়া শর্তাবলিতে ঝাড়গ্রাম ও প্রায় ২০ কিমি এলাকার স্থানীয় পরিষেবা-অনুরোধের অ্যাপ ChotPot ব্যবহারের নিয়ম বলা হয়েছে। অ্যাপটি সবার জন্য চালুর আগে অনুগ্রহ করে ভারতের একজন যোগ্য আইনজীবীকে দিয়ে এটি পর্যালোচনা করান।',
    sections: [
      ['1. About ChotPot', 'ChotPot is operated by Suman Guha Neogi. The app helps customers submit requests to independent local service providers and runners. A request is not a confirmed appointment until ChotPot or the provider confirms availability, scope, timing, and any service quote.'],
      ['2. Service area and availability', 'Service is currently intended for Jhargram and locations within the app’s configured 20 km radius. Requests depend on provider, vehicle, item, and emergency-service availability. Displayed time windows are guidance, not a guarantee. Emergency requests are subject to the situation, provider availability, and applicable conditions.'],
      ['3. Quotes and service payments', 'Many services are quote-based. Review and agree to the provider’s final service price, item costs, travel costs, and payment method before work begins. Any platform plan fee is separate from the provider’s service price and is not an advance payment for the service itself. Do not share your UPI PIN or banking password in the app.'],
      ['4. Free bookings and platform fee', 'The first three non-emergency bookings in each 30-day cycle measured from signup have no platform fee. Emergency services are exempt from this quota and platform fee. After the free quota, choose ₹3 per booking, ₹11 for up to four bookings in one day, or ₹99 for up to four bookings per day for 30 days. Pay by UPI using the QR code shown in the tracker. An administrator manually checks the transaction reference; a submitted reference is not proof of payment or approval.'],
      ['5. Cancellation and fee refunds', 'Cancelled or rejected bookings restore a free booking or plan booking allowance when eligible. A platform payment already approved is not automatically refunded; contact the Help Desk with your booking number and UPI transaction reference to request a manual refund. Any platform plan fee is separate from amounts paid to a provider or seller.'],
      ['6. Customer responsibilities', 'Provide accurate contact, location, booking, and service details; ensure someone can receive the provider when needed; and confirm the scope and price directly before service begins. You are responsible for any purchases or instructions you authorize. Do not use the app for unlawful, unsafe, or abusive requests.'],
      ['7. Providers and service outcomes', 'Providers and sellers may be independent third parties. ChotPot does not promise that a provider will accept a request, arrive by a particular time, or achieve a particular result. Raise concerns promptly through the Help Desk. Nothing in these terms removes rights or remedies that cannot legally be excluded.'],
      ['8. Reviews, gallery, and communications', 'Reviews should be honest and must not contain unlawful, private, threatening, or abusive material. Photos or other material may be submitted only when you have the right to share them. ChotPot may moderate or remove content that violates these terms or applicable law.'],
      ['9. Account access and termination', 'The current app may use an anonymous Firebase account and an unverified phone number. You are responsible for access to the device and information you provide. Logging out, uninstalling, or losing the device may make an anonymous account difficult or impossible to recover. You may request account deletion through Settings. To reduce repeat free-quota claims after reinstall, a phone-number claim record is retained even after account deletion. The number is not currently OTP-verified.'],
      ['10. Changes and contact', 'Service details and these terms may change; material changes should be shown in the app. For assistance, complaints, or cancellation/refund requests, contact +91 81674 81272 or suman.sgn@gmail.com. Operator: Suman Guha Neogi. Address provided: Jhargram Stadium, Jhargram, West Bengal, India; the full business address should be confirmed before launch.']
    ],
    bnSections: [
      ['১. ChotPot সম্পর্কে', 'ChotPot পরিচালনা করেন Suman Guha Neogi। এই অ্যাপের মাধ্যমে গ্রাহকরা স্বাধীন স্থানীয় পরিষেবা প্রদানকারী ও রানারের কাছে অনুরোধ পাঠাতে পারেন। ChotPot বা প্রদানকারী পরিষেবার প্রাপ্যতা, কাজের পরিধি, সময় এবং প্রযোজ্য মূল্য নিশ্চিত না করা পর্যন্ত অনুরোধটি নিশ্চিত বুকিং নয়।'],
      ['২. পরিষেবা এলাকা ও প্রাপ্যতা', 'বর্তমানে অ্যাপের নির্ধারিত ঝাড়গ্রাম কেন্দ্রের প্রায় ২০ কিমি এলাকার জন্য পরিষেবা দেওয়ার পরিকল্পনা রয়েছে। প্রদানকারী, যানবাহন, পণ্য এবং জরুরি পরিষেবার প্রাপ্যতার ওপর অনুরোধ নির্ভরশীল। অ্যাপে দেখানো সময়সীমা আনুমানিক, নিশ্চয়তা নয়। জরুরি অনুরোধ পরিস্থিতি, প্রদানকারীর প্রাপ্যতা এবং প্রযোজ্য শর্তের ওপর নির্ভর করবে।'],
      ['৩. মূল্য নির্ধারণ ও পরিষেবার পেমেন্ট', 'অনেক পরিষেবার মূল্য আগে থেকে নির্দিষ্ট নয়। কাজ শুরু হওয়ার আগে প্রদানকারীর চূড়ান্ত মূল্য, পণ্যের খরচ, যাতায়াত খরচ এবং পেমেন্ট পদ্ধতি দেখে সম্মতি দিন। প্ল্যাটফর্ম প্ল্যান ফি প্রদানকারীর পরিষেবা মূল্যের বাইরে; এটি পরিষেবার অগ্রিম মূল্য নয়। অ্যাপে কখনও UPI PIN বা ব্যাংকিং পাসওয়ার্ড দেবেন না।'],
      ['৪. বিনামূল্যের বুকিং ও প্ল্যাটফর্ম ফি', 'সাইন-আপের সময় থেকে প্রতি ৩০ দিনের চক্রে প্রথম তিনটি অ-জরুরি বুকিংয়ে প্ল্যাটফর্ম ফি নেই। জরুরি পরিষেবা এই কোটা ও ফি—দুটিরই বাইরে। এরপর প্রতি বুকিংয়ে ₹৩, দিনে সর্বোচ্চ চারটি বুকিংয়ের জন্য ₹১১, অথবা ৩০ দিনের জন্য প্রতিদিন সর্বোচ্চ চারটি বুকিংয়ের জন্য ₹৯৯ বেছে নিন। ট্র্যাকারে দেখানো QR কোডে UPI পেমেন্ট করুন। প্রশাসক হাতে লেনদেন যাচাই করবেন; রেফারেন্স জমা দিলেই পেমেন্ট অনুমোদিত হয় না।'],
      ['৫. বাতিল ও ফি ফেরত', 'বাতিল বা প্রত্যাখ্যাত বুকিংয়ে প্রযোজ্য হলে বিনামূল্যের বুকিং বা প্ল্যানের বুকিং-সুযোগ ফিরিয়ে দেওয়া হয়। ইতিমধ্যে অনুমোদিত প্ল্যাটফর্ম পেমেন্ট স্বয়ংক্রিয়ভাবে ফেরত হয় না; ফেরতের অনুরোধে বুকিং নম্বর ও UPI রেফারেন্স দিয়ে Help Desk-এ যোগাযোগ করুন। প্ল্যাটফর্ম ফি প্রদানকারী বা বিক্রেতাকে দেওয়া অর্থের বাইরে।'],
      ['৬. গ্রাহকের দায়িত্ব', 'সঠিক যোগাযোগের তথ্য, অবস্থান, বুকিং ও পরিষেবার বিবরণ দিন; প্রয়োজনে প্রদানকারীকে গ্রহণ করার জন্য কাউকে উপস্থিত রাখুন; এবং কাজ শুরুর আগে কাজের পরিধি ও মূল্য নিশ্চিত করুন। আপনার অনুমোদিত কেনাকাটা বা নির্দেশনার দায় আপনার। বেআইনি, অনিরাপদ বা হয়রানিমূলক কাজে অ্যাপ ব্যবহার করবেন না।'],
      ['৭. প্রদানকারী ও পরিষেবার ফলাফল', 'প্রদানকারী ও বিক্রেতারা স্বাধীন তৃতীয় পক্ষ হতে পারেন। কোনো প্রদানকারী অনুরোধ গ্রহণ করবেন, নির্দিষ্ট সময়ে পৌঁছাবেন বা নির্দিষ্ট ফল দেবেন—ChotPot তার নিশ্চয়তা দেয় না। সমস্যা হলে দ্রুত Help Desk-এ জানান। আইন অনুযায়ী যে অধিকার বা প্রতিকার বাদ দেওয়া যায় না, এই শর্তাবলি তা বাতিল করে না।'],
      ['৮. রিভিউ, গ্যালারি ও যোগাযোগ', 'রিভিউ সৎ হওয়া উচিত এবং তাতে বেআইনি, ব্যক্তিগত, হুমকিমূলক বা আপত্তিকর বিষয় থাকা যাবে না। ছবি বা অন্য উপাদান জমা দেওয়ার অধিকার আপনার থাকতে হবে। এই শর্ত বা প্রযোজ্য আইন ভঙ্গকারী বিষয়বস্তু ChotPot পর্যালোচনা বা সরিয়ে দিতে পারে।'],
      ['৯. অ্যাকাউন্ট ব্যবহার ও বন্ধ করা', 'বর্তমান অ্যাপে Firebase-এর অ্যানোনিমাস অ্যাকাউন্ট এবং OTP-তে যাচাই না করা ফোন নম্বর ব্যবহার হতে পারে। ডিভাইস এবং আপনার দেওয়া তথ্যের নিরাপত্তা আপনার দায়িত্ব। লগ-আউট, অ্যাপ আনইনস্টল বা ডিভাইস হারালে অ্যানোনিমাস অ্যাকাউন্ট পুনরুদ্ধার কঠিন বা অসম্ভব হতে পারে। Settings থেকে অ্যাকাউন্ট মুছে দেওয়ার অনুরোধ করতে পারেন। একই ফোন নম্বরে পুনরায় ফ্রি কোটা নেওয়া ঠেকাতে নম্বরের একটি একক দাবি-রেকর্ড রাখা হয়; অ্যাকাউন্ট মুছলেও এই প্রতিরোধ-রেকর্ড রাখা হতে পারে। নম্বরটি বর্তমানে OTP-তে যাচাই করা হয় না।'],
      ['১০. পরিবর্তন ও যোগাযোগ', 'পরিষেবার বিবরণ ও শর্তাবলি পরিবর্তিত হতে পারে; গুরুত্বপূর্ণ পরিবর্তন অ্যাপে জানানো উচিত। সহায়তা, অভিযোগ, বাতিল বা ফি ফেরতের অনুরোধে +91 81674 81272 নম্বরে বা suman.sgn@gmail.com ঠিকানায় যোগাযোগ করুন। পরিচালনাকারী: Suman Guha Neogi। দেওয়া ঠিকানা: Jhargram Stadium, Jhargram, West Bengal, India; চালুর আগে সম্পূর্ণ ব্যবসায়িক ঠিকানা নিশ্চিত করতে হবে।']
    ],
    bnDisclaimer: 'এই অ্যাপের খসড়াটি সাধারণ তথ্য, আইনি পরামর্শ নয়। চালুর আগে ব্যবসার বিবরণ, পেমেন্ট/ফেরতের প্রক্রিয়া এবং আইনি বাধ্যবাধকতা একজন যোগ্য পেশাদারকে দিয়ে যাচাই করান।'
  },
  privacy: {
    title: 'Privacy Policy',
    bnTitle: 'গোপনীয়তা নীতি',
    intro: 'This draft explains information used by ChotPot to operate booking, support, review, and manual payment-verification features. Please have an Indian privacy professional review it before public launch.',
    bnIntro: 'বুকিং, সহায়তা, রিভিউ এবং হাতে পেমেন্ট যাচাইয়ের সুবিধা চালাতে ChotPot কী তথ্য ব্যবহার করে, এই খসড়ায় তা ব্যাখ্যা করা হয়েছে। অ্যাপটি সবার জন্য চালুর আগে ভারতের একজন যোগ্য গোপনীয়তা/আইনি পেশাদারকে দিয়ে এটি পর্যালোচনা করান।',
    sections: [
      ['1. Who is responsible', 'ChotPot is operated by Suman Guha Neogi. Privacy questions or requests can be sent to suman.sgn@gmail.com or +91 81674 81272. Address provided: Jhargram Stadium, Jhargram, West Bengal, India; the full business address should be confirmed before launch.'],
      ['2. Information you provide', 'The app may collect your name, mobile number (not currently verified by OTP), profile/address details, booking answers, service requests, complaints, ratings, reviews, and photos you choose to attach. A booking also stores its service location and request status. If you allow notifications, the app stores a device push token associated with your account.'],
      ['3. Location information', 'When you request a location refresh, the app uses foreground device location to check the Jhargram service area and attach a location snapshot to your request. The app does not request background location tracking. Location data may be stored in Firebase to support bookings and service-area checks.'],
      ['4. Payment references', 'For a platform plan, the app may store the UPI transaction reference you submit, the related booking, the plan amount, and the manual review status. Payment is checked manually against the operator’s GPay account. Do not submit a UPI PIN, password, card number, or banking login. ChotPot does not receive your UPI PIN through this form.'],
      ['5. How information is used and shared', 'Information is used to create and manage bookings, check coverage, contact you about requests, coordinate with the relevant provider, respond to complaints, display community reviews, verify platform-fee payments, protect the service, and meet legal obligations. If enabled, booking status and provider-assignment updates are sent to your device through Expo and the relevant Apple/Google push-notification service. Relevant booking details and location may be shared with the provider assigned to that request. Firebase/Google services provide app authentication, database, storage, and related infrastructure.'],
      ['6. Public reviews and user content', 'Community reviews may be visible to other app users, including the reviewer name, rating, review text, and submission date. Do not include sensitive personal information in public reviews. Gallery content may be visible to users when published.'],
      ['7. Retention and deletion', 'Information is kept while needed to operate the service, resolve requests, maintain records, or comply with law. You may request account-data deletion through Settings; some records may need to be retained where required by law or to resolve a dispute. Deleting your account may not erase information already shared with a provider or records that must lawfully be retained. A phone-number claim record is retained after account deletion to reduce repeat free-quota claims; the phone number is not currently verified by OTP.'],
      ['8. Security and your choices', 'Reasonable technical and organizational measures are used, but no internet service can promise absolute security. You can manage location and notification permissions in your operating-system settings, avoid entering unnecessary sensitive information, and contact ChotPot to ask about or correct your information.'],
      ['9. Children and policy updates', 'The app is intended for adults arranging services. A parent or guardian should contact ChotPot if a child’s information was provided unintentionally. This policy may be updated when app practices change; the current version should be reviewed in Settings.'],
      ['10. Contact', 'Privacy requests and questions: suman.sgn@gmail.com or +91 81674 81272. Operator: Suman Guha Neogi. Address provided: Jhargram Stadium, Jhargram, West Bengal, India; the full business address should be confirmed before launch.']
    ],
    bnSections: [
      ['১. তথ্যের দায়িত্বে কে', 'ChotPot পরিচালনা করেন Suman Guha Neogi। গোপনীয়তা সংক্রান্ত প্রশ্ন বা অনুরোধ suman.sgn@gmail.com অথবা +91 81674 81272 নম্বরে পাঠানো যায়। দেওয়া ঠিকানা: Jhargram Stadium, Jhargram, West Bengal, India; চালুর আগে সম্পূর্ণ ঠিকানা নিশ্চিত করতে হবে।'],
      ['২. আপনার দেওয়া তথ্য', 'অ্যাপ আপনার নাম, মোবাইল নম্বর (বর্তমানে OTP-তে যাচাই করা হয় না), প্রোফাইল/ঠিকানার বিবরণ, বুকিংয়ের উত্তর, পরিষেবা-অনুরোধ, অভিযোগ, রেটিং, রিভিউ এবং আপনার বেছে সংযুক্ত করা ছবি সংগ্রহ করতে পারে। বুকিংয়ে পরিষেবার অবস্থান ও অনুরোধের অবস্থাও সংরক্ষিত হয়। বিজ্ঞপ্তির অনুমতি দিলে অ্যাকাউন্টের সঙ্গে যুক্ত ডিভাইসের push token সংরক্ষিত হয়।'],
      ['৩. অবস্থানের তথ্য', 'আপনি অবস্থান রিফ্রেশ করলে, অ্যাপ সামনে খোলা থাকা অবস্থায় ডিভাইসের লোকেশন ব্যবহার করে ঝাড়গ্রামের পরিষেবা এলাকা যাচাই করে এবং অনুরোধে অবস্থানের একটি কপি যোগ করে। অ্যাপ ব্যাকগ্রাউন্ড লোকেশন ট্র্যাকিং চায় না। বুকিং ও পরিষেবা-এলাকা যাচাইয়ের জন্য Firebase-এ অবস্থানের তথ্য রাখা হতে পারে।'],
      ['৪. পেমেন্টের রেফারেন্স', 'প্ল্যাটফর্ম প্ল্যানের জন্য আপনার জমা দেওয়া UPI লেনদেনের রেফারেন্স, সংশ্লিষ্ট বুকিং, প্ল্যানের পরিমাণ এবং হাতে যাচাইয়ের অবস্থা রাখা হতে পারে। পরিচালনাকারীর GPay অ্যাকাউন্টের সঙ্গে মিলিয়ে পেমেন্ট হাতে যাচাই করা হয়। UPI PIN, পাসওয়ার্ড, কার্ড নম্বর বা ব্যাংকিং লগ-ইন দেবেন না। এই ফর্মে ChotPot আপনার UPI PIN পায় না।'],
      ['৫. তথ্য কীভাবে ব্যবহার ও শেয়ার হয়', 'বুকিং তৈরি ও পরিচালনা, পরিষেবা-এলাকা যাচাই, অনুরোধ সম্পর্কে যোগাযোগ, সংশ্লিষ্ট প্রদানকারীর সঙ্গে সমন্বয়, অভিযোগের জবাব, কমিউনিটি রিভিউ দেখানো, প্ল্যাটফর্ম ফি যাচাই, পরিষেবা সুরক্ষা এবং আইনি বাধ্যবাধকতা পালনে তথ্য ব্যবহার করা হয়। অনুমতি থাকলে, বুকিংয়ের অবস্থা ও প্রদানকারী নিয়োগের আপডেট Expo এবং প্রাসঙ্গিক Apple/Google push-notification পরিষেবার মাধ্যমে আপনার ডিভাইসে পাঠানো হয়। সংশ্লিষ্ট বুকিং ও অবস্থান নিয়োগ করা প্রদানকারীর সঙ্গে শেয়ার হতে পারে। Firebase/Google অ্যাপের সাইন-ইন, ডেটাবেস, স্টোরেজ ও সম্পর্কিত পরিকাঠামো সরবরাহ করে।'],
      ['৬. প্রকাশ্য রিভিউ ও ব্যবহারকারীর বিষয়বস্তু', 'কমিউনিটি রিভিউ অন্য অ্যাপ ব্যবহারকারীরা দেখতে পারেন; এতে রিভিউদাতার নাম, রেটিং, লেখা ও জমার তারিখ থাকতে পারে। প্রকাশ্য রিভিউতে সংবেদনশীল ব্যক্তিগত তথ্য দেবেন না। গ্যালারির প্রকাশিত বিষয়বস্তুও ব্যবহারকারীরা দেখতে পারেন।'],
      ['৭. তথ্য রাখা ও মুছে ফেলা', 'পরিষেবা চালানো, অনুরোধের সমাধান, রেকর্ড রাখা বা আইন মানার প্রয়োজন পর্যন্ত তথ্য রাখা হয়। Settings থেকে অ্যাকাউন্টের তথ্য মুছে দেওয়ার অনুরোধ করতে পারেন; আইন বা বিরোধ নিষ্পত্তির জন্য কিছু রেকর্ড রাখতে হতে পারে। অ্যাকাউন্ট মুছলেও প্রদানকারীর সঙ্গে আগে শেয়ার করা তথ্য বা আইনত রাখতে হওয়া রেকর্ড মুছে নাও যেতে পারে। একই নম্বরে বারবার ফ্রি কোটা নেওয়া ঠেকানোর ফোন-নম্বর দাবি-রেকর্ডও অ্যাকাউন্ট মোছার পর রাখা হতে পারে।'],
      ['৮. নিরাপত্তা ও আপনার পছন্দ', 'যুক্তিসঙ্গত প্রযুক্তিগত ও সাংগঠনিক নিরাপত্তা ব্যবস্থা নেওয়া হয়, তবে ইন্টারনেট পরিষেবায় সম্পূর্ণ নিরাপত্তার নিশ্চয়তা দেওয়া যায় না। ফোনের সেটিংস থেকে লোকেশন অনুমতি নিয়ন্ত্রণ করুন, অপ্রয়োজনীয় সংবেদনশীল তথ্য দেবেন না, এবং নিজের তথ্য দেখতে বা সংশোধন করতে ChotPot-এ যোগাযোগ করুন।'],
      ['৯. শিশু ও নীতির পরিবর্তন', 'পরিষেবার ব্যবস্থা করা প্রাপ্তবয়স্কদের জন্য অ্যাপটি তৈরি। অনিচ্ছাকৃতভাবে কোনো শিশুর তথ্য দেওয়া হলে অভিভাবক ChotPot-এ যোগাযোগ করুন। অ্যাপের কার্যপদ্ধতি বদলালে এই নীতি হালনাগাদ হতে পারে; Settings-এ বর্তমান নীতি দেখা উচিত।'],
      ['১০. যোগাযোগ', 'গোপনীয়তা সংক্রান্ত অনুরোধ ও প্রশ্ন: suman.sgn@gmail.com অথবা +91 81674 81272। পরিচালনাকারী: Suman Guha Neogi। দেওয়া ঠিকানা: Jhargram Stadium, Jhargram, West Bengal, India; চালুর আগে সম্পূর্ণ ঠিকানা নিশ্চিত করতে হবে।']
    ],
    bnDisclaimer: 'এই অ্যাপের খসড়াটি সাধারণ তথ্য, আইনি পরামর্শ নয়। চালুর আগে তথ্যের ব্যবহার, ব্যবসার বিবরণ এবং আইনি বাধ্যবাধকতা একজন যোগ্য পেশাদারকে দিয়ে যাচাই করান।'
  }
};

export default function LegalScreen({ topClearance, documentType, language = 'en', onBack }) {
  const document = LEGAL_DOCUMENTS[documentType] || LEGAL_DOCUMENTS.terms;
  const isBengali = language === 'bn';

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topClearance + 6 }]}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to settings">
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.title}>{isBengali ? document.bnTitle : document.title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.notice}>{isBengali ? document.bnIntro : document.intro}</Text>
        {(isBengali ? document.bnSections : document.sections).map(([heading, body]) => (
          <View key={heading} style={styles.section}>
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>
        ))}
        <Text style={styles.disclaimer}>{isBengali ? document.bnDisclaimer : 'This in-app draft is general information, not legal advice. Confirm business details, payment/refund operations, and legal compliance with a qualified professional before launch.'}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#0f172a', fontSize: 17, fontWeight: '800' },
  content: { padding: 16, paddingBottom: 32 },
  notice: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#a7f3d0', borderRadius: 14, color: '#065f46', fontSize: 12, lineHeight: 18, padding: 13, marginBottom: 12 },
  section: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1fae5', borderRadius: 14, padding: 14, marginBottom: 10 },
  heading: { color: '#0f172a', fontSize: 13, fontWeight: '800', marginBottom: 6 },
  body: { color: '#475569', fontSize: 12, lineHeight: 19 },
  disclaimer: { color: '#64748b', fontSize: 11, lineHeight: 17, marginTop: 4, paddingHorizontal: 2 }
});
