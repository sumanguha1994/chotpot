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
    title: 'Bath cleaner booking form',
    fields: [
      { key: 'bathrooms', label: 'Number of bathrooms', placeholder: 'Number', keyboardType: 'numeric' },
      { key: 'schedule', label: 'Preferred time', type: 'choice', options: ['Today', 'Tomorrow', 'Choose a time'] },
      { key: 'details', label: 'Cleaning preferences', placeholder: 'Add cleaning or access instructions', multiline: true }
    ]
  },
  masseur: {
    title: 'Home spa booking form',
    fields: [
      { key: 'session', label: 'Session length', type: 'choice', options: ['30 minutes', '60 minutes', '90 minutes'] },
      { key: 'schedule', label: 'Preferred time', placeholder: 'Date and time' },
      { key: 'details', label: 'Preferences', placeholder: 'Add any preferences', multiline: true }
    ]
  },
  emergencyChef: {
    title: 'Emergency chef request',
    fields: [
      { key: 'duration', label: 'Booking duration', type: 'choice', options: ['Today', 'One week'] },
      { key: 'mealType', label: 'Meals needed', placeholder: 'Breakfast, lunch, dinner...' },
      { key: 'people', label: 'How many people?', placeholder: 'Number of people', keyboardType: 'numeric' },
      { key: 'schedule', label: 'Start date and time', placeholder: 'e.g. Today at 6 PM' },
      { key: 'details', label: 'Dietary needs or instructions', placeholder: 'Add any preferences', multiline: true }
    ]
  },
  partyChef: {
    title: 'Party chef request',
    fields: [
      { key: 'eventType', label: 'Type of party', placeholder: 'Birthday, family gathering...' },
      { key: 'eventDate', label: 'Date and time', placeholder: 'When is the event?' },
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
      { key: 'guests', label: 'Guests / people expected', placeholder: 'Approximate number', keyboardType: 'numeric' },
      { key: 'support', label: 'Support needed', type: 'choice', options: ['Serving staff', 'Setup and cleanup', 'Event helper', 'Other'] },
      { key: 'details', label: 'Instructions', placeholder: 'Add details', multiline: true }
    ]
  },
  driverOnly: {
    title: 'Driver-only rental request',
    fields: [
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
    fields: [
      { key: 'plan', label: 'Rental plan', type: 'choice', options: ['Single trip', 'Hourly', 'Daily', 'Weekly', 'Monthly'] },
      { key: 'vehicle', label: 'Vehicle preference', type: 'choice', options: ['Hatchback', 'Sedan', 'SUV', '7 seater', 'No preference'] },
      { key: 'start', label: 'Pickup date and time', placeholder: 'When should the rental start?' },
      { key: 'duration', label: 'Duration', placeholder: 'Hours, days, or months' },
      { key: 'pickup', label: 'Pickup location', placeholder: 'Pickup address' },
      { key: 'route', label: 'Destination / route', placeholder: 'Destination or regular route' },
      { key: 'details', label: 'Other preferences', placeholder: 'Add luggage or travel details', multiline: true }
    ]
  },
  freshMarket: {
    title: 'Fresh produce delivery', market: true,
    fields: [{ key: 'instructions', label: 'Runner instructions', placeholder: 'Preferred market, ripeness, substitutions...', multiline: true }]
  },
  meatMarket: {
    title: 'Meat, fish and poultry delivery', market: true,
    fields: [{ key: 'instructions', label: 'Cutting or cleaning instructions', placeholder: 'Add preparation preferences', multiline: true }]
  },
  medicineMarket: {
    title: 'Medicine delivery', market: true, photo: true,
    fields: [{ key: 'instructions', label: 'Requested brand or prescription details', placeholder: 'Add details the runner should use when shopping', multiline: true }]
  },
  pujaMarket: {
    title: 'Puja items delivery', market: true,
    fields: [{ key: 'instructions', label: 'Runner instructions', placeholder: 'Flower type, puja, or preferred shop...', multiline: true }]
  },
  restaurantOrder: {
    title: 'Nearby restaurant order',
    fields: [
      { key: 'restaurant', label: 'Nearby restaurant', placeholder: 'Restaurant name or choose a nearby place' },
      { key: 'order', label: 'Food order', placeholder: 'Add dishes and quantities', multiline: true },
      { key: 'instructions', label: 'Special instructions', placeholder: 'Spice level, timing, etc.', multiline: true }
    ]
  },
  customMarket: {
    title: 'Custom runner delivery', market: true,
    fields: [{ key: 'instructions', label: 'Runner instructions', placeholder: 'Preferred nearby shop or substitutions...', multiline: true }]
  }
};

