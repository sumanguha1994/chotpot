const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated, onDocumentWritten, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const logger = require('firebase-functions/logger');

initializeApp();
const db = getFirestore();

const TERMINAL_STATUSES = new Set(['Completed', 'Cancelled', 'Rejected', 'Delivered']);
const FREE_BOOKING_LIMIT = 3;
const FREE_BOOKING_CYCLE_MS = 30 * 24 * 60 * 60 * 1000;
const SERVICE_NAMES_BY_FORM = {
  ambulance: ['Ambulance'],
  hospitalAaya: ['Hospital Aaya'],
  generalServiceRequest: ['Ambulance', 'Hospital Aaya', 'Monthly Night Guard'],
  totoService: ['Toto Service'],
  electrician: ['Electrician'],
  plumber: ['Plumber'],
  bathCleaner: ['Septic Tank Cleaner', 'Bathroom Cleaner'],
  masseur: ['Head & Body Massager', 'Masseur'],
  gasRefill: ['Gas Cylinder Refill'],
  emergencyChef: ['Hire a Cook', 'Emergency Chef (Today / Week)'],
  partyChef: ['Party Chef'],
  eventOnly: ['Event Support Only'],
  driverOnly: ['Driver Only'],
  carDriver: ['Car + Driver Rental'],
  freshMarket: ['Fresh Vegetables & Fruit'],
  meatMarket: ['Chicken, Fish & Meat'],
  medicineMarket: ['Medicine & Pharmacy'],
  pujaMarket: ['Puja Samagri'],
  restaurantOrder: ['Nearby Restaurant'],
  customMarket: ['Custom Market List']
};
const EXEMPT_SERVICES = new Set(['Ambulance']);
const MARKET_FORMS = new Set(['freshMarket', 'meatMarket', 'medicineMarket', 'pujaMarket', 'restaurantOrder', 'customMarket']);
const ITEM_LIST_FORMS = new Set(['freshMarket', 'meatMarket', 'medicineMarket', 'pujaMarket', 'customMarket']);
const DRIVER_FORMS = new Set(['driverOnly', 'carDriver']);
const ESTIMATE_FORMS = new Set(['freshMarket', 'meatMarket', 'restaurantOrder', 'pujaMarket', 'customMarket']);
const REQUIRED_ANSWERS_BY_FORM = {
  gasRefill: ['cylinders'],
  generalServiceRequest: ['details'],
  totoService: ['pickup', 'drop', 'passengers'],
  driverOnly: ['requestType'],
  carDriver: ['requestType'],
  restaurantOrder: ['order']
};
const DEFAULT_SERVICE_HOURS = {
  electrician: [8, 20],
  plumber: [8, 20],
  bathCleaner: [8, 15],
  masseur: [8, 15],
  gasRefill: [10, 15],
  emergencyChef: [10, 24],
  partyChef: [10, 24],
  eventOnly: [10, 24],
  freshMarket: [8, 18],
  meatMarket: [8, 18],
  medicineMarket: [0, 24],
  pujaMarket: [8, 18],
  restaurantOrder: [8, 18],
  customMarket: [8, 18],
  ambulance: [0, 24],
  totoService: [0, 24]
};
const SERVICE_CATEGORY_IDS = {
  Ambulance: 'ambulance',
  'Hospital Aaya': 'hospitalAaya',
  'Monthly Night Guard': 'nightGuard'
};

function isTerminal(status) {
  return TERMINAL_STATUSES.has(status);
}

function getQuotaCycle(profile, now) {
  const createdAt = profile.createdAt;
  const signupTime = createdAt?.toMillis
    ? createdAt.toMillis()
    : createdAt instanceof Date
      ? createdAt.getTime()
      : null;
  const cycleNumber = signupTime == null || now < signupTime
    ? 0
    : Math.floor((now - signupTime) / FREE_BOOKING_CYCLE_MS);
  const savedCycleNumber = Number.isInteger(profile.freeQuotaCycleNumber) ? profile.freeQuotaCycleNumber : 0;
  const savedQuota = Number.isInteger(profile.freeBookingsLeft)
    ? Math.max(0, Math.min(FREE_BOOKING_LIMIT, profile.freeBookingsLeft))
    : FREE_BOOKING_LIMIT;
  return {
    cycleNumber,
    freeBookingsLeft: savedCycleNumber === cycleNumber ? savedQuota : FREE_BOOKING_LIMIT
  };
}

function cleanText(value, field, maxLength = 500) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', `${field} must be text.`);
  const result = value.trim();
  if (!result || result.length > maxLength) throw new HttpsError('invalid-argument', `${field} is missing or too long.`);
  return result;
}

function cleanAnswers(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpsError('invalid-argument', 'Booking answers are invalid.');
  }
  const entries = Object.entries(value);
  if (entries.length > 40) throw new HttpsError('invalid-argument', 'Too many booking answers.');
  return Object.fromEntries(entries.map(([key, answer]) => {
    if (typeof answer === 'string') return [key.slice(0, 100), answer.trim().slice(0, 2000)];
    if (typeof answer === 'number' && Number.isFinite(answer)) return [key.slice(0, 100), answer];
    if (typeof answer === 'boolean') return [key.slice(0, 100), answer];
    throw new HttpsError('invalid-argument', 'A booking answer has an invalid value.');
  }));
}

function validateBookingAnswers(formId, answers) {
  for (const key of REQUIRED_ANSWERS_BY_FORM[formId] || []) {
    const answer = answers[key];
    if (answer == null || String(answer).trim() === '') {
      throw new HttpsError('invalid-argument', `Please complete the ${key} field.`);
    }
  }
  if (formId === 'gasRefill') {
    const cylinders = Number(answers.cylinders);
    if (!Number.isInteger(cylinders) || cylinders < 1 || cylinders > 100) {
      throw new HttpsError('invalid-argument', 'Enter a valid number of cylinders.');
    }
  }
  if (DRIVER_FORMS.has(formId) && !['Immediate request', 'Advance booking'].includes(answers.requestType)) {
    throw new HttpsError('invalid-argument', 'Choose immediate or advance booking.');
  }
  if (formId === 'restaurantOrder' && typeof answers.order !== 'string') {
    throw new HttpsError('invalid-argument', 'Enter the dishes you want to order.');
  }
  if (answers.schedule != null && !['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'].includes(answers.schedule)) {
    throw new HttpsError('invalid-argument', 'Choose a valid service schedule.');
  }
}

function cleanMarketItems(value, formId) {
  if (!Array.isArray(value) || value.length > 60) {
    throw new HttpsError('invalid-argument', 'The shopping list is invalid.');
  }
  const items = value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new HttpsError('invalid-argument', 'A shopping list item is invalid.');
    }
    return {
      name: cleanText(item.name, 'Shopping list item', 200),
      quantity: typeof item.quantity === 'string' ? item.quantity.trim().slice(0, 100) : '',
      checked: item.checked === true
    };
  });
  if (ITEM_LIST_FORMS.has(formId) && items.length === 0) {
    throw new HttpsError('invalid-argument', 'Add at least one shopping list item.');
  }
  return items;
}

function parseTimeMinutes(value) {
  const match = typeof value === 'string' && value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  return ((hour % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + minute;
}

function getIndiaMinutes(timestamp) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(timestamp));
  return Number(parts.find(part => part.type === 'hour')?.value) * 60 +
    Number(parts.find(part => part.type === 'minute')?.value);
}

function validateSchedule(answers, availability, timestamp) {
  if (!availability || (availability.startHour === 0 && availability.endHour === 24)) return;
  const start = availability.startHour * 60;
  const end = availability.endHour * 60;
  const currentMinutes = getIndiaMinutes(timestamp);
  const isWithinHours = minutes => minutes >= start && minutes < end;

  if (answers.schedule === 'As soon as possible' && !isWithinHours(currentMinutes)) {
    throw new HttpsError('failed-precondition', 'This service is currently outside its available hours. Choose a later date or time.');
  }
  if (answers.schedule === 'Today') {
    const preferredMinutes = parseTimeMinutes(answers.preferredTime);
    if (preferredMinutes == null || !isWithinHours(preferredMinutes)) {
      throw new HttpsError('invalid-argument', 'Choose a valid time within this service’s hours.');
    }
    if (preferredMinutes < currentMinutes) {
      throw new HttpsError('failed-precondition', 'The selected time has already passed. Choose a later time.');
    }
  }
  if (answers.schedule === 'Choose a time' && answers.preferredTime != null) {
    const preferredMinutes = parseTimeMinutes(answers.preferredTime);
    if (preferredMinutes == null || !isWithinHours(preferredMinutes)) {
      throw new HttpsError('invalid-argument', 'Choose a valid time within this service’s hours.');
    }
  }
}

function cleanServiceLocation(value) {
  const latitude = Number(value?.latitude);
  const longitude = Number(value?.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new HttpsError('invalid-argument', 'A valid service location is required.');
  }
  const radians = number => number * Math.PI / 180;
  const latDelta = radians(latitude - 22.4539);
  const lonDelta = radians(longitude - 86.9949);
  const haversine = Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(22.4539)) * Math.cos(radians(latitude)) * Math.sin(lonDelta / 2) ** 2;
  const distanceFromJhargramKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  if (distanceFromJhargramKm > 20) {
    throw new HttpsError('failed-precondition', 'This service is available within 20 km of Jhargram.');
  }
  const accuracyMeters = value.accuracyMeters == null ? null : Number(value.accuracyMeters);
  return {
    latitude,
    longitude,
    accuracyMeters: Number.isFinite(accuracyMeters) && accuracyMeters >= 0 ? accuracyMeters : null,
    address: typeof value.address === 'string' ? value.address.slice(0, 300) : '',
    distanceFromJhargramKm: Number(distanceFromJhargramKm.toFixed(2)),
    withinServiceArea: true
  };
}

async function updateProviderStatus(providerId, status) {
  if (!providerId) return;
  const providerRef = db.collection('providers').doc(providerId);
  const provider = await providerRef.get();
  if (!provider.exists || provider.data().status !== 'busy') return;

  const bookings = await db.collection('bookings')
    .where('assignedProvider.id', '==', providerId)
    .get();
  const hasActiveAssignment = bookings.docs.some(item => (
    !isTerminal(item.data().status)
  ));
  if (!hasActiveAssignment) {
    await providerRef.update({ status, updatedAt: FieldValue.serverTimestamp() });
  }
}

exports.createBooking = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in before creating a booking.');
  const userId = request.auth.uid;
  const input = request.data?.booking;
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpsError('invalid-argument', 'Booking details are missing.');
  }

  const formId = cleanText(input.formId, 'Service type', 80);
  const serviceName = cleanText(input.serviceName, 'Service', 120);
  if (!SERVICE_NAMES_BY_FORM[formId]?.includes(serviceName)) {
    throw new HttpsError('invalid-argument', 'This service is not available for booking.');
  }
  const answers = cleanAnswers(input.answers);
  validateBookingAnswers(formId, answers);
  const marketItems = cleanMarketItems(input.marketItems, formId);
  const serviceLocation = cleanServiceLocation(input.serviceLocation);
  const serviceId = SERVICE_CATEGORY_IDS[serviceName] || formId;
  const now = Date.now();
  const bookingRef = db.collection('bookings').doc();
  const userRef = db.collection('users').doc(userId);
  const activeLockRef = db.collection('userActiveBookingLocks').doc(userId);
  const catalogRef = db.collection('serviceCatalog').doc(serviceId);
  const bookingsQuery = db.collection('bookings').where('userId', '==', userId);

  let savedBooking;
  let freeBookingsLeft;
  await db.runTransaction(async transaction => {
    const [profileSnapshot, activeLock, existingBookings, catalogSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(activeLockRef),
      transaction.get(bookingsQuery),
      transaction.get(catalogRef)
    ]);
    if (!profileSnapshot.exists) throw new HttpsError('failed-precondition', 'Your account profile could not be found. Sign in again.');
    if (catalogSnapshot.data()?.visible === false) {
      throw new HttpsError('failed-precondition', 'This service is currently unavailable. Please choose another service.');
    }

    const profile = profileSnapshot.data();
    const quota = getQuotaCycle(profile, now);
    const quotaExempt = EXEMPT_SERVICES.has(serviceName);
    const usesFreeBooking = !quotaExempt && quota.freeBookingsLeft > 0;
    freeBookingsLeft = quota.freeBookingsLeft;
    const platformFeeStatus = quotaExempt ? 'exempt' : usesFreeBooking ? 'free' : 'required';
    const platformFeeAmount = platformFeeStatus === 'required' ? 3 : 0;
    const catalog = catalogSnapshot.data() || {};
    const defaultHours = DEFAULT_SERVICE_HOURS[serviceId];
    const hasValidCatalogHours = Number.isInteger(catalog.startHour) &&
      catalog.startHour >= 0 && catalog.startHour <= 23 &&
      Number.isInteger(catalog.endHour) &&
      catalog.endHour >= 1 && catalog.endHour <= 24 &&
      catalog.endHour > catalog.startHour;
    const availability = hasValidCatalogHours
      ? { startHour: catalog.startHour, endHour: catalog.endHour }
      : defaultHours
        ? { startHour: defaultHours[0], endHour: defaultHours[1] }
        : null;
    validateSchedule(answers, availability, now);
    const timeLabel = typeof catalog.timeLabel === 'string' && catalog.timeLabel.trim()
      ? catalog.timeLabel.trim()
      : (typeof input.serviceHours === 'string' ? input.serviceHours.slice(0, 120) : null);
    const amountEstimate = input.estimatedBudget == null ? null : Number(input.estimatedBudget);
    if (amountEstimate != null && (!Number.isFinite(amountEstimate) || amountEstimate < 0 || amountEstimate > 1000000)) {
      throw new HttpsError('invalid-argument', 'Estimated budget is invalid.');
    }

    const orderNumber = `CP-${bookingRef.id.slice(0, 8).toUpperCase()}`;
    savedBooking = {
      id: bookingRef.id,
      orderNumber,
      userId,
      userName: typeof profile.name === 'string' ? profile.name.slice(0, 120) : '',
      userPhone: typeof profile.phone === 'string' ? profile.phone.slice(0, 40) : '',
      userAddress: serviceLocation.address || (typeof profile.address === 'string' ? profile.address.slice(0, 300) : ''),
      type: MARKET_FORMS.has(formId) ? 'market' : DRIVER_FORMS.has(formId) ? 'driver' : 'service',
      formId,
      availabilityId: serviceId,
      serviceName,
      serviceHours: timeLabel,
      availability,
      serviceChargePerCylinder: formId === 'gasRefill' ? 50 : null,
      serviceChargeEstimate: formId === 'gasRefill' && Number.isInteger(Number(answers.cylinders))
        ? 50 * Number(answers.cylinders)
        : null,
      quotaExempt,
      prioritySurchargePercentRange: DRIVER_FORMS.has(formId) && answers.requestType === 'Immediate request'
        ? { min: 20, max: 50 }
        : null,
      serviceLocation,
      workScope: typeof input.workScope === 'string' ? input.workScope.slice(0, 500) : formId,
      answers,
      marketItems,
      estimatedBudget: ESTIMATE_FORMS.has(formId) ? amountEstimate : null,
      medicinePhoto: formId === 'medicineMarket' && input.medicinePhoto && typeof input.medicinePhoto.uri === 'string'
        ? { uri: input.medicinePhoto.uri.slice(0, 2048), fileName: String(input.medicinePhoto.fileName || 'medicine-photo').slice(0, 200) }
        : null,
      priceStatus: 'Quote required',
      totalAmount: null,
      platformFeeAmount,
      platformFeeStatus,
      freeQuotaCycleNumber: quota.cycleNumber,
      freeQuotaConsumed: false,
      freeQuotaConsumptionPolicyVersion: 2,
      status: platformFeeStatus === 'required' ? 'Awaiting ₹9 platform fee' : 'Pending admin confirmation',
      assignmentStatus: 'unassigned',
      assignedProvider: null,
      partnerName: null,
      partnerPhone: null,
      partnerRole: null,
      partnerVehicle: null,
      createdAt: 'Just Now'
    };

    transaction.create(bookingRef, {
      ...savedBooking,
      createdAtServer: FieldValue.serverTimestamp()
    });
    transaction.set(activeLockRef, {
      uid: userId,
      bookingId: bookingRef.id,
      updatedAt: FieldValue.serverTimestamp()
    });
  });

  return { booking: { ...savedBooking, freeBookingsLeft } };
});

async function sendPushNotifications(eventKey, groups) {
  const notifications = groups.flatMap(group => group.tokens.docs.map(tokenDoc => ({
    ref: tokenDoc.ref,
    message: {
      to: tokenDoc.data().token,
      sound: 'default',
      title: group.title,
      body: group.body,
      data: group.data,
      channelId: 'orders'
    }
  })));
  if (!notifications.length) return;

  const notificationRef = db.collection('notificationEvents').doc(eventKey);
  const shouldSend = await db.runTransaction(async transaction => {
    const existing = await transaction.get(notificationRef);
    if (existing.exists) return false;
    transaction.create(notificationRef, { status: 'sending', createdAt: FieldValue.serverTimestamp() });
    return true;
  });
  if (!shouldSend) return;

  try {
    for (let index = 0; index < notifications.length; index += 100) {
      const batch = notifications.slice(index, index + 100);
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(batch.map(item => item.message))
      });
      if (!response.ok) throw new Error(`Expo push request failed with HTTP ${response.status}`);
      const result = await response.json();
      for (const [ticketIndex, ticket] of (result.data || []).entries()) {
        if (ticket.status !== 'error') continue;
        logger.error('Push notification was rejected', { message: ticket.message, details: ticket.details });
        if (ticket.details?.error === 'DeviceNotRegistered') {
          await batch[ticketIndex]?.ref.delete();
        }
      }
    }
    await notificationRef.set({ status: 'sent', sentAt: FieldValue.serverTimestamp() }, { merge: true });
  } catch (error) {
    await notificationRef.delete();
    throw error;
  }
}

exports.refreshServiceAvailability = onDocumentWritten('providers/{providerId}', async event => {
  const before = event.data.before.exists ? event.data.before.data() : null;
  const after = event.data.after.exists ? event.data.after.data() : null;
  const categoryIds = new Set([before?.categoryId, after?.categoryId].filter(Boolean));

  for (const categoryId of categoryIds) {
    const snapshot = await db.collection('providers')
      .where('categoryId', '==', categoryId)
      .get();
    const providers = snapshot.docs.map(item => item.data()).filter(item => item.status !== 'inactive');
    await db.collection('serviceAvailability').doc(categoryId).set({
      categoryId,
      totalCount: providers.length,
      availableCount: providers.filter(item => item.status === 'available').length,
      updatedAt: FieldValue.serverTimestamp()
    });
  }
});

exports.notifyAdminsNewBooking = onDocumentCreated('bookings/{bookingId}', async event => {
  const booking = event.data.data();
  const tokens = await db.collection('adminNotificationTokens').get();
  await sendPushNotifications(`created_${event.id}`, [{
    tokens,
    title: `New booking: ${booking.serviceName || 'Service request'}`,
    body: `#${booking.orderNumber || event.params.bookingId} is waiting for admin review.`,
    data: { bookingId: event.params.bookingId, status: booking.status || 'New' }
  }]);
});

exports.handleBookingUpdates = onDocumentUpdated('bookings/{bookingId}', async event => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const beforeProviderId = before.assignedProvider?.id || null;
  const afterProviderId = after.assignedProvider?.id || null;
  const statusChanged = before.status !== after.status;
  const assignmentChanged = before.assignmentStatus !== after.assignmentStatus ||
    beforeProviderId !== afterProviderId;

  if (afterProviderId && afterProviderId !== beforeProviderId) {
    const currentBooking = await db.collection('bookings').doc(event.params.bookingId).get();
    const currentBookingData = currentBooking.exists ? currentBooking.data() : null;
    const providerRef = db.collection('providers').doc(afterProviderId);
    const provider = await providerRef.get();
    const assignmentIsCurrent = currentBookingData?.assignedProvider?.id === afterProviderId &&
      !isTerminal(currentBookingData.status);
    if (assignmentIsCurrent && provider.exists && provider.data().status === 'available') {
      await providerRef.update({ status: 'busy', updatedAt: FieldValue.serverTimestamp() });
    } else if (assignmentIsCurrent && (!provider.exists || provider.data().status !== 'busy')) {
      logger.warn('Assigned provider is missing or not marked available', {
        bookingId: event.params.bookingId,
        providerId: afterProviderId
      });
    }
  }

  if (beforeProviderId && (
    beforeProviderId !== afterProviderId ||
    (!isTerminal(before.status) && isTerminal(after.status))
  )) {
    await updateProviderStatus(beforeProviderId, 'available');
  }

  if (!statusChanged && !assignmentChanged) return;
  const userId = after.userId;
  const serviceName = after.serviceName || 'Service request';
  const status = after.status || after.assignmentStatus || 'Updated';
  const groups = [];
  if (userId) {
    const userTokens = await db.collection('userNotificationTokens').doc(userId).collection('tokens').get();
    groups.push({
      tokens: userTokens,
      title: `${serviceName}: ${status}`,
      body: after.assignedProvider?.name
        ? `Provider ${after.assignedProvider.name} is assigned to your request.${after.estimatedArrival ? ` Estimated arrival: ${after.estimatedArrival}.` : ''}`
        : `Your booking status is now ${status}.`,
      data: { bookingId: event.params.bookingId, status }
    });
  }
  const adminTokens = await db.collection('adminNotificationTokens').get();
  groups.push({
    tokens: adminTokens,
    title: `Booking update: ${serviceName}`,
    body: `#${after.orderNumber || event.params.bookingId} is now ${status}.${after.estimatedArrival ? ` ETA: ${after.estimatedArrival}.` : ''}`,
    data: { bookingId: event.params.bookingId, status }
  });
  await sendPushNotifications(`updated_${event.id}`, groups);
});
