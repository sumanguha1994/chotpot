// Edit these definitions to change each booking form's fields and choices.
// Each Home screen card passes its formId into BookingScreen.
export const BOOKING_FORMS = {
  homeService: {
    title: 'Home service request',
    fields: [
      { key: 'workType', label: 'What do you need?', type: 'choice', options: ['Inspection / visit', 'Repair or longer work'] },
      { key: 'schedule', label: 'When do you need it?', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Describe the work', placeholder: 'Add details, timing, or anything the provider should know', multiline: true }
    ]
  },
  gasRefill: {
    title: 'Gas cylinder refill request',
    notice: 'We will collect the empty cylinder from your home, refill it at the gas office, and bring it back. Service charge: ₹50 per cylinder.',
    serviceChargePerCylinder: 50,
    fields: [
      { key: 'cylinders', label: 'Number of empty cylinders', placeholder: 'Enter quantity', keyboardType: 'numeric', required: true, min: 1, integer: true },
      { key: 'schedule', label: 'Preferred time', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Additional instructions', placeholder: 'Add any pickup or delivery instructions', multiline: true }
    ]
  },
  totoService: {
    title: 'Toto service booking form',
    fields: [
      { key: 'pickup', label: 'Where will you board from?', placeholder: 'Pickup place or landmark', required: true },
      { key: 'drop', label: 'Where will you get down?', placeholder: 'Drop place or landmark', required: true },
      { key: 'passengers', label: 'Number of passengers', placeholder: 'Passengers Number', keyboardType: 'numeric', required: true },
      { key: 'tripType', label: 'Trip type', type: 'choice', options: ['One way', 'Round trip', 'Hourly hire'] },
      { key: 'schedule', label: 'When do you need the toto?', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Extra details', placeholder: 'Landmark, waiting time, any special request...', multiline: true }
    ]
  },
  generalServiceRequest: {
    title: 'Service request',
    fields: [
      { key: 'schedule', label: 'When do you need the service?', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Describe what you need', placeholder: 'Add any details that will help us arrange this service', multiline: true, required: true }
    ]
  },
  electrician: {
    title: 'Electrician booking form',
    fields: [
      { key: 'workType', label: 'Electrical work', type: 'choice', options: ['Inspection', 'Repair', 'Installation', 'Other'] },
      { key: 'schedule', label: 'Preferred time', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Describe the issue or work', placeholder: 'Add details and any safety notes', multiline: true }
    ]
  },
  plumber: {
    title: 'Plumber booking form',
    fields: [
      { key: 'workType', label: 'Plumbing work', type: 'choice', options: ['Inspection', 'Leak repair', 'Pipe or tank work', 'Installation', 'Other'] },
      { key: 'schedule', label: 'Preferred time', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Describe the issue or work', placeholder: 'Add details and any access notes', multiline: true }
    ]
  },
  bathCleaner: {
    title: 'Septic tank cleaner booking form',
    fields: [
      { key: 'tankSize', label: 'Approximate tank size', type: 'choice', options: ['Small (up to 1,000 L)', 'Medium (1,000–3,000 L)', 'Large (3,000+ L)', 'Not sure'] },
      { key: 'tanks', label: 'Number of tanks', placeholder: 'Number of tanks', keyboardType: 'numeric' },
      { key: 'schedule', label: 'Preferred time', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Access and tank details', placeholder: 'Tank location, road access for the tanker, when last cleaned...', multiline: true }
    ]
  },
  masseur: {
    title: 'Head & body massage booking form',
    fields: [
      { key: 'massageType', label: 'Massage type', type: 'choice', options: ['Head massage', 'Body massage', 'Head + body'] },
    ]
  },
  emergencyChef: {
    title: 'Hire a cook booking form',
    fields: [
      { key: 'duration', label: 'How long do you need a cook?', type: 'choice', options: ['One day', 'One week', 'One month'], required: true },
      { key: 'schedule', label: 'Start date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'mealType', label: 'Meals needed', placeholder: 'Breakfast, lunch, dinner...', required: true },
      { key: 'people', label: 'How many people?', placeholder: 'Number of people', keyboardType: 'numeric', required: true },
      { key: 'foodType', label: 'Food type', type: 'choice', options: ['Vegetarian', 'Non-vegetarian', 'Both'], required: true },
      { key: 'details', label: 'Cooking instructions', placeholder: 'Who buys the groceries, cuisine, allergies, kitchen details...', multiline: true }
    ]
  },
  partyChef: {
    title: 'Party chef request',
    fields: [
      { key: 'eventType', label: 'Type of party', placeholder: 'Birthday, family gathering, Baby shower, Picnic & Other...' },
      { key: 'eventDate', label: 'Date and time', placeholder: 'When is the event?' },
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'guests', label: 'Number of guests', placeholder: 'Guest count', keyboardType: 'numeric' },
      { key: 'menu', label: 'Menu or cuisine', placeholder: 'What would you like served?', multiline: true },
      { key: 'details', label: 'Other instructions', placeholder: 'Kitchen, ingredients, or serving needs', multiline: true }
    ]
  },
  eventOnly: {
    title: 'Event support request',
    fields: [
      { key: 'eventType', label: 'Event type', placeholder: 'Describe the event' },
      { key: 'eventDate', label: 'Date and time', placeholder: 'When is the event?' },
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'guests', label: 'Guests / people expected', placeholder: 'Approximate number', keyboardType: 'numeric' },
      { key: 'support', label: 'Support needed', type: 'choice', options: ['Serving staff', 'Setup and cleanup', 'Event helper', 'Other'] },
      { key: 'details', label: 'Instructions', placeholder: 'Add details', multiline: true }
    ]
  },
  driverOnly: {
    title: 'Driver-only rental request',
    driver: true,
    driverSurchargeMinPercent: 20,
    driverSurchargeMaxPercent: 50,
    notice: 'Choose immediate or advance booking. Immediate requests may have a 20–50% priority surcharge depending on time and situation; the provider will confirm the final price before you agree.',
    fields: [
      { key: 'requestType', label: 'Request timing', type: 'choice', options: ['Immediate request', 'Advance booking'], required: true },
      { key: 'plan', label: 'Rental plan', type: 'choice', options: ['Single trip', 'Hourly', 'Daily', 'Weekly', 'Monthly'] },
      { key: 'start', label: 'Pickup date and time', placeholder: 'When should the driver start?' },
      { key: 'duration', label: 'Duration', placeholder: 'Hours, days, or months' },
      { key: 'pickup', label: 'Pickup location', placeholder: 'Pickup address' },
      { key: 'route', label: 'Destination / route', placeholder: 'Destination or regular route' },
      { key: 'details', label: 'Other preferences', placeholder: 'Add any instructions', multiline: true }
    ]
  },
  carDriver: {
    title: 'Car + driver rental request',
    driver: true,
    driverSurchargeMinPercent: 20,
    driverSurchargeMaxPercent: 50,
    notice: 'Choose immediate or advance booking. Immediate requests may have a 20–50% priority surcharge depending on time and situation; the provider will confirm the final price before you agree.',
    fields: [
      { key: 'requestType', label: 'Request timing', type: 'choice', options: ['Immediate request', 'Advance booking'], required: true },
      { key: 'plan', label: 'Rental plan', type: 'choice', options: ['Single trip', 'Hourly', 'Daily', 'Weekly', 'Monthly'] },
      { key: 'vehicle', label: 'Vehicle preference', type: 'choice', options: ['Hatchback', 'Sedan', 'SUV', '7 seater', 'No preference'] },
      { key: 'start', label: 'Pickup date and time', placeholder: 'When should the rental start?' },
      { key: 'duration', label: 'Duration', placeholder: 'Hours, days, or months' },
      { key: 'pickup', label: 'Pickup location', placeholder: 'Pickup address' },
      { key: 'route', label: 'Destination / route', placeholder: 'Destination or regular route' },
      { key: 'details', label: 'Other preferences', placeholder: 'Add luggage or travel details', multiline: true }
    ]
  },
  ambulance: {
    title: 'Emergency Ambulance booking',
    notice: 'Emergency ambulance request. Available 24/7. No advance platform fee required. The driver or admin will call immediately.',
    fields: [
      { key: 'patientName', label: 'Patient name', placeholder: 'Enter patient full name', required: true },
      { key: 'emergencyType', label: 'Patient condition / Emergency type', type: 'choice', options: ['Cardiac / Chest pain', 'Accident / Trauma', 'Pregnancy / Delivery', 'Breathing problem / Oxygen needed', 'Critical / Transfer', 'General / Other'], required: true },
      { key: 'oxygenNeeded', label: 'Oxygen support needed?', type: 'choice', options: ['Yes - Oxygen required', 'No - Normal ambulance'], required: true },
      { key: 'pickupAddress', label: 'Exact pickup point / Landmark', placeholder: 'Home address, street, or nearby landmark', required: true },
      { key: 'destinationHospital', label: 'Destination hospital', placeholder: 'e.g. Jhargram Super Speciality, Midnapore Medical, or Kolkata', required: true },
      { key: 'schedule', label: 'Timing', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'], required: true },
      { key: 'altPhone', label: 'Alternative attendant contact number', placeholder: '10-digit mobile number', keyboardType: 'phone-pad' },
      { key: 'details', label: 'Patient details & critical notes', placeholder: 'Current status, stretcher requirement, stairs/floor details...', multiline: true }
    ]
  },
  hospitalAaya: {
    title: 'Hospital Aaya / Patient Care Attendant',
    notice: 'Verified male and female patient attendants for hospital and home care.',
    fields: [
      { key: 'shiftType', label: 'Shift / Duty period', type: 'choice', options: ['Night shift (12 hrs)', 'Day shift (12 hrs)', 'Full day (24 hrs Day + Night)', 'Custom hours'], required: true },
      { key: 'patientType', label: 'Patient gender / category', type: 'choice', options: ['Female patient', 'Male patient', 'Elderly care', 'Child care'], required: true },
      { key: 'hospitalDetails', label: 'Hospital name & Bed/Cabin number (or Home)', placeholder: 'e.g. Jhargram Hospital, Female Ward Bed 12, or Home address', required: true },
      { key: 'duration', label: 'Service duration', type: 'choice', options: ['1 to 3 days', '1 week', '15 days', '1 month', 'Custom days'], required: true },
      { key: 'schedule', label: 'When should duty start?', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'duties', label: 'Specific duties needed', placeholder: 'Feeding, hygiene/sponge, mobility, night monitoring...', multiline: true },
      { key: 'details', label: 'Additional instructions / patient condition', placeholder: 'Any medical condition, catheter, mobility restrictions...', multiline: true }
    ]
  },
  freshMarket: {
    title: 'Fresh produce delivery', market: true, photo: true,
    photoLabel: 'Upload handwritten item slip (হাতে লেখা ফর্দ / ছবি আপলোড)',
    fields: [
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'instructions', label: 'Runner instructions', placeholder: 'Preferred market, ripeness, substitutions, or note if handwritten list is uploaded...', multiline: true }
    ]
  },
  meatMarket: {
    title: 'Meat, fish and poultry delivery', market: true, photo: true,
    photoLabel: 'Upload handwritten item slip (হাতে লেখা ফর্দ / ছবি আপলোড)',
    fields: [
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'instructions', label: 'Cutting or cleaning instructions', placeholder: 'E.g., curry cut, skinless, descaled, or note if handwritten list is uploaded...', multiline: true }
    ]
  },
  medicineMarket: {
    title: 'Medicine delivery', market: true, photo: true,
    photoLabel: 'Upload prescription or medicine photo (প্রেসক্রিপশন / ওষুধের ছবি)',
    fields: [
      { key: 'schedule', label: 'When do you need it?', type: 'choice', options: ['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'] },
      { key: 'instructions', label: 'Requested brand or prescription details', placeholder: 'Add details the runner should use when shopping', multiline: true }
    ]
  },
  pujaMarket: {
    title: 'Puja items delivery', market: true, photo: true,
    photoLabel: 'Upload handwritten puja fard / item slip (হাতে লেখা পুজোর ফর্দ)',
    fields: [
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'instructions', label: 'Runner instructions', placeholder: 'Loose flowers, marigold, hibiscus, garlands, Laxmi Puja items, or shop name...', multiline: true }
    ]
  },
  restaurantOrder: {
    title: 'Nearby restaurant order',
    fields: [
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'restaurant', label: 'Nearby restaurant', placeholder: 'Restaurant name or choose a nearby place' },
      { key: 'order', label: 'Food order', placeholder: 'Add dishes and quantities', multiline: true },
      { key: 'instructions', label: 'Special instructions', placeholder: 'Spice level, timing, etc.', multiline: true }
    ]
  },
  customMarket: {
    title: 'Custom runner delivery', market: true, photo: true,
    photoLabel: 'Upload handwritten item slip (হাতে লেখা ফর্দ / ছবি আপলোড)',
    fields: [
      { key: 'schedule', label: 'Preferred date', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'instructions', label: 'Runner instructions', placeholder: 'Preferred shop, personal essentials, or note if handwritten list is uploaded...', multiline: true }
    ]
  }
};
