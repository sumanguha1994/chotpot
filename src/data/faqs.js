export const FAQS = [
  {
    category: 'Location / অবস্থান',
    q: ['Where is ChotPot available?', 'চটপট কোথায় পাওয়া যায়?'],
    a: ['Service is currently limited to locations within 20 km of Jhargram town.', 'চটপটের পরিষেবা বর্তমানে ঝাড়গ্রাম শহরের ২০ কিলোমিটারের মধ্যে সীমাবদ্ধ।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['How is the 20 km service area measured?', '২০ কিলোমিটারের পরিষেবা এলাকা কীভাবে মাপা হয়?'],
    a: ['It is measured as a straight-line radius from the Jhargram center point configured in the app, not as road distance.', 'অ্যাপে নির্ধারিত ঝাড়গ্রাম কেন্দ্র থেকে সরলরেখার দূরত্ব মাপা হয়, রাস্তার দূরত্ব নয়।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['Why does the app ask for location access?', 'অ্যাপ কেন অবস্থানের অনুমতি চায়?'],
    a: ['Location is used when you refresh the Home screen to check service coverage and attach a pickup location to a booking.', 'হোম স্ক্রিন রিফ্রেশ করলে পরিষেবা পাওয়া যাবে কি না যাচাই করতে এবং বুকিংয়ে পিকআপের অবস্থান যোগ করতে লোকেশন ব্যবহার করা হয়।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['Does ChotPot track me all the time?', 'চটপট কি সব সময় আমার অবস্থান ট্র্যাক করে?'],
    a: ['No. This app requests foreground location only when you tap the location header or pull down to refresh. It does not request background tracking.', 'না। অবস্থানের হেডারে চাপ দিলে বা পুল-টু-রিফ্রেশ করলে অ্যাপটি শুধু সামনে খোলা অবস্থায় লোকেশন চায়। ব্যাকগ্রাউন্ড ট্র্যাকিং চায় না।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['Where is my refreshed location saved?', 'রিফ্রেশ করা অবস্থান কোথায় সংরক্ষিত হয়?'],
    a: ['The latest location is written to Firestore at userLocations/{userId}; each booking also stores a location snapshot.', 'সর্বশেষ অবস্থান Firestore-এর userLocations/{userId}-এ সংরক্ষিত হয়; প্রতিটি বুকিংয়েও অবস্থানের একটি কপি থাকে।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['What if my location appears outside the service area?', 'আমার অবস্থান পরিষেবা এলাকার বাইরে দেখালে কী হবে?'],
    a: ['Bookings are blocked outside the configured 20 km radius. Refresh again with precise location enabled if the address looks wrong.', 'নির্ধারিত ২০ কিলোমিটার এলাকার বাইরে বুকিং করা যায় না। ঠিকানা ভুল দেখালে প্রিসাইস লোকেশন চালু করে আবার রিফ্রেশ করুন।']
  },
  {
    category: 'Location / অবস্থান',
    q: ['How can I improve a slow or inaccurate location fix?', 'লোকেশন পেতে দেরি হলে বা ভুল হলে কী করব?'],
    a: ['Turn on device Location and Precise Location, then refresh near a window or outdoors. The app shows the reported GPS accuracy.', 'ফোনের Location ও Precise Location চালু করে জানালার কাছে বা বাইরে থেকে রিফ্রেশ করুন। অ্যাপটি GPS-এর দেখানো নির্ভুলতাও দেখায়।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['How do I make a booking?', 'কীভাবে বুকিং করব?'],
    a: ['Refresh your location, choose a service on Home, complete its form, and tap Send Request or Confirm Booking.', 'লোকেশন রিফ্রেশ করে হোম থেকে পরিষেবা বেছে নিন, ফর্ম পূরণ করুন, তারপর Send Request বা Confirm Booking চাপুন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['Can I hire a cook for a day, a week or a month?', 'এক দিন, এক সপ্তাহ বা এক মাসের জন্য রাঁধুনি ভাড়া করা যাবে?'],
    a: ['Yes. Choose Hire a Cook, select One day, One week or One month, then enter meals, number of people, food type and any cooking instructions.', 'হ্যাঁ। Hire a Cook বেছে এক দিন, এক সপ্তাহ বা এক মাস নির্বাচন করে খাবার, লোকসংখ্যা, খাবারের ধরন এবং রান্নার নির্দেশনা লিখুন।']},
  {
    category: 'Bookings / বুকিং',
    q: ['What information should I provide for a party chef?', 'পার্টি শেফ বুক করতে কী তথ্য দেব?'],
    a: ['Add the event type, date and time, guest count, menu or cuisine, and any kitchen or serving instructions.', 'অনুষ্ঠানের ধরন, তারিখ ও সময়, অতিথির সংখ্যা, মেনু বা রান্নার ধরন এবং রান্নাঘর বা পরিবেশনের নির্দেশনা দিন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['Can I book event helpers without a chef?', 'শেফ ছাড়া শুধু অনুষ্ঠানের সাহায্যকারী বুক করা যাবে?'],
    a: ['Yes. Choose Event Support Only and select serving staff, setup and cleanup, or another helper need.', 'হ্যাঁ। Event Support Only বেছে পরিবেশন কর্মী, সাজানো ও পরিষ্কার, অথবা অন্য সাহায্যের ধরন নির্বাচন করুন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['What is the difference between Driver Only and Car + Driver?', 'Driver Only এবং Car + Driver-এর পার্থক্য কী?'],
    a: ['Driver Only is for a driver to use your car. Car + Driver includes a rental vehicle and driver.', 'Driver Only-তে আপনার গাড়ি চালানোর জন্য চালক বুক হয়। Car + Driver-এ ভাড়ার গাড়ি ও চালক দুটোই থাকে।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['Which rental plans can I request?', 'কোন কোন ভাড়ার পরিকল্পনা চাইতে পারি?'],
    a: ['The form offers single trip, hourly, daily, weekly, and monthly plans. Add your duration, pickup, and route.', 'ফর্মে একবারের যাত্রা, ঘণ্টাভিত্তিক, দৈনিক, সাপ্তাহিক ও মাসিক পরিকল্পনা আছে। সময়কাল, পিকআপ ও রুট লিখুন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['Why is the rental price not shown?', 'গাড়ি ভাড়ার দাম দেখানো হয় না কেন?'],
    a: ['Rental and other quote-based requests do not show a fixed amount. Ask the provider for a quote before agreeing to the service.', 'গাড়ি ভাড়া ও কোট-ভিত্তিক অনুরোধে নির্দিষ্ট দাম দেখানো হয় না। পরিষেবা নিশ্চিত করার আগে প্রদানকারীর কাছ থেকে কোট নিন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['Can I change a booking after sending it?', 'অনুরোধ পাঠানোর পর বুকিং বদলাতে পারি?'],
    a: ['Contact the Help Desk and include your booking number and the changes you need. The app does not currently have an edit-booking control.', 'হেল্প ডেস্কে বুকিং নম্বর ও কী পরিবর্তন দরকার তা জানান। অ্যাপে এখনো বুকিং সম্পাদনার বোতাম নেই।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['How do I cancel a booking?', 'বুকিং বাতিল করব কীভাবে?'],
    a: ['Contact the Help Desk with your booking number. Cancellation terms should be confirmed with the provider.', 'বুকিং নম্বরসহ হেল্প ডেস্কে যোগাযোগ করুন। বাতিলের শর্ত প্রদানকারীর সঙ্গে নিশ্চিত করুন।']
  },
  {
    category: 'Bookings / বুকিং',
    q: ['What does Pending mean?', 'Pending-এর অর্থ কী?'],
    a: ['Your request is waiting for a provider or an update. Open Orders to see its latest status.', 'আপনার অনুরোধটি প্রদানকারী বা আপডেটের অপেক্ষায় আছে। সর্বশেষ অবস্থা দেখতে Orders খুলুন।']
  },
  {
    category: 'Runner & Market / রানার ও বাজার',
    q: ['What can the runner deliver?', 'রানার কী কী পৌঁছে দিতে পারে?'],
    a: ['The Home screen has separate forms for produce, meat and fish, medicine, puja items, nearby restaurants, and custom market lists.', 'হোম স্ক্রিনে ফল-সবজি, মাছ-মাংস, ওষুধ, পুজোর সামগ্রী, কাছের রেস্তোরাঁ এবং কাস্টম বাজারের আলাদা ফর্ম আছে।']
  },
  {
    category: 'Runner & Market / রানার ও বাজার',
    q: ['How does the market checklist work?', 'বাজারের চেকলিস্ট কীভাবে কাজ করে?'],
    a: ['Add each item and quantity. Tap the checkbox to mark an item as checked; you can remove items before sending the request.', 'প্রতিটি জিনিস ও পরিমাণ যোগ করুন। চেকবক্সে চাপ দিয়ে আইটেম চিহ্নিত করুন; অনুরোধ পাঠানোর আগে আইটেম মুছতেও পারবেন।']
  },
  {
    category: 'Runner & Market / রানার ও বাজার',
    q: ['How do I order from a nearby restaurant?', 'কাছের রেস্তোরাঁ থেকে কীভাবে খাবার অর্ডার করব?'],
    a: ['Open Nearby Restaurant, enter the restaurant name or nearby place, then list dishes, quantities, and special instructions.', 'Nearby Restaurant খুলে রেস্তোরাঁর নাম বা কাছের জায়গা লিখুন, তারপর খাবার, পরিমাণ ও বিশেষ নির্দেশনা দিন।']
  },
  {
    category: 'Runner & Market / রানার ও বাজার',
    q: ['Can I attach a medicine photo?', 'ওষুধের ছবি যোগ করতে পারি?'],
    a: ['The medicine form includes an optional photo picker. Add medicine names and quantities as text as well.', 'ওষুধের ফর্মে ঐচ্ছিক ছবি যোগ করার ব্যবস্থা আছে। ওষুধের নাম ও পরিমাণ লেখাও জরুরি।']
  },
  {
    category: 'Runner & Market / রানার ও বাজার',
    q: ['Can I include substitutions or shop instructions?', 'বিকল্প জিনিস বা দোকানের নির্দেশনা দিতে পারি?'],
    a: ['Yes. Use the runner-instructions field in the relevant delivery form.', 'হ্যাঁ। সংশ্লিষ্ট ডেলিভারি ফর্মের রানার নির্দেশনার ঘরে লিখুন।']
  },
  {
    category: 'Payments / পেমেন্ট',
    q: ['What payment methods are shown?', 'কোন পেমেন্ট পদ্ধতি দেখানো হয়?'],
    a: ['The booking screen currently displays Cash / UPI as the payment note. Confirm the actual payment method and amount with the provider.', 'বুকিং স্ক্রিনে বর্তমানে Cash / UPI লেখা আছে। প্রকৃত পেমেন্ট পদ্ধতি ও পরিমাণ প্রদানকারীর সঙ্গে নিশ্চিত করুন।']
  },
  {
    category: 'Payments / পেমেন্ট',
    q: ['What is the free booking quota?', 'ফ্রি বুকিং কোটা কী?'],
    a: ['The first three non-emergency bookings in each 30-day cycle from signup have no platform fee. Emergency bookings are exempt. After that, choose ₹3 per booking, ₹11 for up to four bookings in one day, or ₹99 for up to four bookings per day for 30 days. Payments are manually approved by an administrator.', 'সাইন আপ থেকে প্রতি ৩০ দিনের চক্রে প্রথম তিনটি অ-জরুরি বুকিংয়ে প্ল্যাটফর্ম ফি নেই। জরুরি বুকিং ছাড়প্রাপ্ত। এরপর প্রতি বুকিংয়ে ₹৩, দিনে সর্বোচ্চ চারটি বুকিংয়ের জন্য ₹১১, অথবা ৩০ দিনের জন্য প্রতিদিন সর্বোচ্চ চারটি বুকিংয়ের জন্য ₹৯৯ বেছে নিন। প্রশাসক পেমেন্ট হাতে যাচাই করবেন।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['Where can I see my active requests?', 'চলমান অনুরোধ কোথায় দেখব?'],
    a: ['Open Orders from the bottom navigation bar to see active requests and their status.', 'চলমান অনুরোধ ও অবস্থা দেখতে নিচের নেভিগেশন থেকে Orders খুলুন।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['What should I do if my booking status looks wrong or has not changed?', 'বুকিংয়ের অবস্থা ভুল মনে হলে বা আপডেট না হলে কী করব?'],
    a: ['Open Orders to check the latest status. If it still looks wrong, contact the Help Desk and include your booking number.', 'সর্বশেষ অবস্থা দেখতে Orders খুলুন। তবুও ভুল মনে হলে বুকিং নম্বরসহ Help Desk-এ যোগাযোগ করুন।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['How do booking notifications work?', 'বুকিংয়ের বিজ্ঞপ্তি কীভাবে কাজ করে?'],
    a: ['Allow notifications to receive booking status and provider-assignment updates. Tap a notification to open that booking tracker. You can also check the status in Orders.', 'বুকিংয়ের অবস্থা ও প্রদানকারী নিয়োগের আপডেট পেতে বিজ্ঞপ্তির অনুমতি দিন। বিজ্ঞপ্তিতে চাপ দিলে সেই বুকিংয়ের ট্র্যাকার খুলবে। Orders থেকেও অবস্থা দেখতে পারবেন।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['Where can I see previous bookings?', 'আগের বুকিং কোথায় দেখব?'],
    a: ['Open History from the bottom navigation bar. The current sample history is demo data.', 'নিচের নেভিগেশন থেকে History খুলুন। বর্তমানে দেখানো নমুনা ইতিহাস ডেমো তথ্য।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['How do I report a problem?', 'সমস্যা জানাব কীভাবে?'],
    a: ['Open Help Desk from Settings, describe the issue, and submit a complaint ticket. Include your booking number when possible.', 'Settings থেকে Help Desk খুলে সমস্যা লিখে অভিযোগ জমা দিন। সম্ভব হলে বুকিং নম্বর দিন।']
  },
  {
    category: 'Orders & Help / অর্ডার ও সহায়তা',
    q: ['How can I call the Help Desk?', 'হেল্প ডেস্কে ফোন করব কীভাবে?'],
    a: ['Open Help Desk and tap the call card. The displayed number is +91 81674 81272.', 'Help Desk খুলে কল কার্ডে চাপ দিন। দেখানো নম্বর +91 81674 81272।']
  },
  {
    category: 'Gallery / গ্যালারি',
    q: ['What is in the Work Gallery?', 'Work Gallery-তে কী আছে?'],
    a: ['The gallery is divided into Chef & Events, Driver & Car Rental, Home Services, and Runner Delivery. It includes sample photos and a demo video.', 'গ্যালারিতে Chef & Events, Driver & Car Rental, Home Services এবং Runner Delivery বিভাগ আছে। এতে নমুনা ছবি ও ডেমো ভিডিও রয়েছে।']
  },
  {
    category: 'Gallery / গ্যালারি',
    q: ['How does an admin add gallery media?', 'অ্যাডমিন কীভাবে গ্যালারিতে মিডিয়া যোগ করবেন?'],
    a: ['An admin can open Gallery, tap Manage, then paste a direct media link or choose a file to upload. Firebase Storage and Firestore must be configured.', 'অ্যাডমিন Gallery খুলে Manage চাপুন, তারপর সরাসরি মিডিয়া লিংক দিন বা ফাইল বেছে আপলোড করুন। Firebase Storage ও Firestore সেটআপ থাকা দরকার।']
  },
  {
    category: 'Gallery / গ্যালারি',
    q: ['Why can’t I see the Manage button?', 'Manage বোতামটি দেখছি না কেন?'],
    a: ['The button is shown when your user profile has role set to admin. The demo OTP login is not production authentication; Firebase rules must also protect uploads.', 'ব্যবহারকারীর প্রোফাইলে role admin থাকলেই বোতামটি দেখা যায়। ডেমো OTP লগইন প্রকৃত নিরাপদ অথেনটিকেশন নয়; Firebase rules দিয়ে আপলোড সুরক্ষিত করতে হবে।']
  },
  {
    category: 'Account & Language / অ্যাকাউন্ট ও ভাষা',
    q: ['How do I switch between English and Bengali?', 'ইংরেজি ও বাংলার মধ্যে কীভাবে বদলাব?'],
    a: ['Open Settings and choose English or বাংলা in the Language section. The choice is saved on this device.', 'Settings খুলে Language বিভাগে English বা বাংলা বেছে নিন। পছন্দটি এই ডিভাইসে সংরক্ষিত হয়।']
  },
  {
    category: 'Account & Language / অ্যাকাউন্ট ও ভাষা',
    q: ['What happens when I log out?', 'লগ আউট করলে কী হয়?'],
    a: ['Logout signs out of the current app session but keeps your account data in Firebase.', 'Logout করলে বর্তমান অ্যাপ সেশন থেকে বেরিয়ে যাবেন, কিন্তু Firebase-এ অ্যাকাউন্টের তথ্য থাকবে।']
  },
  {
    category: 'Account & Language / অ্যাকাউন্ট ও ভাষা',
    q: ['What does Delete Account remove?', 'Delete Account করলে কী মুছে যায়?'],
    a: ['After confirmation, the app deletes your profile, bookings, complaints, saved location, and gallery uploads created by that account. This demo app does not use Firebase Authentication.', 'নিশ্চিত করলে প্রোফাইল, বুকিং, অভিযোগ, সংরক্ষিত লোকেশন এবং ওই অ্যাকাউন্টের গ্যালারি আপলোড মুছে যায়। এই ডেমো অ্যাপে Firebase Authentication ব্যবহার করা হয় না।']
  },
  {
    category: 'Account & Language / অ্যাকাউন্ট ও ভাষা',
    q: ['Is the OTP login ready for production?', 'OTP লগইন কি বাস্তবে ব্যবহারের জন্য প্রস্তুত?'],
    a: ['No. The current code uses a demo OTP. Connect Firebase Authentication and secure Firestore and Storage rules before launching publicly.', 'না। বর্তমান কোডে ডেমো OTP ব্যবহার করা হয়েছে। সবার জন্য চালুর আগে Firebase Authentication এবং সুরক্ষিত Firestore ও Storage rules যুক্ত করুন।']
  },
  {
    category: 'Account & Language / অ্যাকাউন্ট ও ভাষা',
    q: ['Why are my bookings or uploads not syncing?', 'বুকিং বা আপলোড সিঙ্ক হচ্ছে না কেন?'],
    a: ['Check your internet connection, Firebase project values, enabled Firestore/Storage services, and database rules. The project still contains sample Firebase configuration until you replace it.', 'ইন্টারনেট, Firebase প্রজেক্টের তথ্য, চালু Firestore/Storage এবং ডেটাবেস rules পরীক্ষা করুন। নমুনা Firebase কনফিগারেশন বদলানো না হলে সিঙ্ক হবে না।']
  }
];
