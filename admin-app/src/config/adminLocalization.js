const BN = {
  // Tabs
  dashboard: 'ড্যাশবোর্ড',
  orders: 'অর্ডার',
  users: 'ব্যবহারকারী',
  providers: 'প্রোভাইডার',
  boys: 'রানার / বয়',
  services: 'পরিষেবা',
  payments: 'পেমেন্ট',
  gallery: 'গ্যালারি',
  reviews: 'রিভিউ',

  // Dashboard KPIs & attention
  'Users loaded': 'লোড করা ব্যবহারকারী',
  Bookings: 'বুকিং',
  'Providers ready': 'প্রস্তুত প্রোভাইডার',
  'Awaiting payment': 'পেমেন্টের অপেক্ষায়',
  'Needs attention': 'দৃষ্টি আকর্ষণ প্রয়োজন',
  'Pending Confirmation': 'যাচাইয়ের অপেক্ষায়',
  'Idle Resources': 'অবসর Resources',
  'Total Recorded': 'মোট রেকর্ডকৃত',
  'providers, ': ' প্রোভাইডার, ',
  runners: 'রানার',
  'Go to': 'যান',

  // Time ranges
  '1 week': '১ সপ্তাহ',
  '3 weeks': '৩ সপ্তাহ',
  '3 months': '৩ মাস',

  // Charts
  'Bookings over time': 'সময়ের সাথে বুকিং',
  'Recorded payments (₹)': 'রেকর্ডকৃত পেমেন্ট (₹)',
  'Bookings by service': 'পরিষেবা অনুযায়ী বুকিং',
  'Booking status mix': 'বুকিং স্ট্যাটাস মিক্স',
  'Available providers by service': 'পরিষেবা অনুযায়ী প্রোভাইডার',
  'Provider availability': 'প্রোভাইডার প্রাপ্যতা',
  available: 'উপলব্ধ',
  busy: 'ব্যস্ত',
  absent: 'অনুপস্থিত',
  total: 'মোট',
  'No data for this period yet.': 'এই সময়কালে কোনো তথ্য নেই।',
  'Sign out': 'লগ আউট',
  'Dashboard & tools': 'ড্যাশবোর্ড ও টুলস',

  // Users filters / sort
  All: 'সব',
  'Active Pass (₹11/₹99)': 'সক্রিয় পাস (₹১১/₹৯৯)',
  'No Pass': 'কোনো পাস নেই',
  'Free Quota Left (>0)': 'ফ্রি কোটা আছে (>0)',
  'Zero Free Left': 'ফ্রি কোটা শূন্য',
  Disabled: 'নিষ্ক্রিয়',
  'Name (A–Z)': 'নাম (A–Z)',
  'Most Bookings': 'সবচেয়ে বেশি বুকিং',
  'Least Bookings': 'সবচেয়ে কম বুকিং',
  'Free Quota Left': 'ফ্রি কোটা বাকি',
  'Reset filters': 'ফিল্টার রিসেট',
  users: 'ব্যবহারকারী',
  'Search name, phone, or account ID': 'নাম, ফোন বা অ্যাকাউন্ট আইডি খুঁজুন',
  Sort: 'সাজান',

  // Suggested price
  'Suggested Price': 'প্রস্তাবিত মূল্য',
  Distance: 'দূরত্ব',
  Free: 'ফ্রি',
  Chargeable: 'চার্জযোগ্য',
  'No active hikes': 'কোনো সক্রিয় বৃদ্ধি নেই',
  'Use suggested quote': 'প্রস্তাবিত মূল্য ব্যবহার করুন',
  'on top of night hike': 'রাতের বৃদ্ধির উপর',
  'Distance N/A — showing base fare only.': 'দূরত্ব নেই — শুধু বেস ভাড়া দেখানো হচ্ছে।',
  'Saving…': 'সংরক্ষণ হচ্ছে…'
};

export const adminTr = (language, text) => language === 'bn' ? (BN[text] || text) : text;
