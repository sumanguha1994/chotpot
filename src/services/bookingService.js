import {
  collection, doc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where
} from 'firebase/firestore';
import { getFreeBookingState } from './freeQuota';
import { distanceFromServiceCenter, isInsideServiceArea } from '../config/serviceArea';
import { db } from '../config/firebase';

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
const SERVICE_CATEGORY_IDS = {
  Ambulance: 'ambulance',
  'Hospital Aaya': 'hospitalAaya',
  'Monthly Night Guard': 'nightGuard'
};

function cleanAnswers(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length > 40) {
    throw new Error('Booking answers are invalid.');
  }
  return Object.fromEntries(Object.entries(value).map(([key, answer]) => {
    if (typeof answer === 'string') return [key.slice(0, 100), answer.trim().slice(0, 2000)];
    if (typeof answer === 'number' && Number.isFinite(answer)) return [key.slice(0, 100), answer];
    if (typeof answer === 'boolean') return [key.slice(0, 100), answer];
    throw new Error('A booking answer has an invalid value.');
  }));
}

function cleanMarketItems(value, formId, hasPhoto = false) {
  if (!Array.isArray(value) || value.length > 60) throw new Error('The shopping list is invalid.');
  const items = value.map(item => {
    if (!item || typeof item !== 'object' || typeof item.name !== 'string' || !item.name.trim()) {
      throw new Error('A shopping list item is invalid.');
    }
    return {
      name: item.name.trim().slice(0, 200),
      quantity: typeof item.quantity === 'string' ? item.quantity.trim().slice(0, 100) : '',
      checked: item.checked === true
    };
  });
  if (ITEM_LIST_FORMS.has(formId) && items.length === 0 && !hasPhoto) {
    throw new Error('Add at least one shopping list item or upload a photo of your handwritten slip.');
  }
  return items;
}

function validateAnswers(formId, answers) {
  const requiredByForm = {
    gasRefill: ['cylinders'],
    generalServiceRequest: ['details'],
    ambulance: ['patientName', 'emergencyType', 'oxygenNeeded', 'pickupAddress', 'destinationHospital'],
    hospitalAaya: ['shiftType', 'patientType', 'hospitalDetails', 'duration'],
    totoService: ['pickup', 'drop', 'passengers'],
    driverOnly: ['requestType'],
    carDriver: ['requestType'],
    restaurantOrder: ['order']
  };
  for (const key of requiredByForm[formId] || []) {
    if (answers[key] == null || String(answers[key]).trim() === '') {
      throw new Error(`Please complete the ${key} field.`);
    }
  }
  if (formId === 'totoService') {
    const passengers = Number(answers.passengers);
    if (!Number.isInteger(passengers) || passengers < 1 || passengers > 6) {
      throw new Error('Enter passengers between 1 and 6.');
    }
  }
  if (formId === 'gasRefill') {
    const cylinders = Number(answers.cylinders);
    if (!Number.isInteger(cylinders) || cylinders < 1 || cylinders > 100) {
      throw new Error('Enter a valid number of cylinders.');
    }
  }
  if (DRIVER_FORMS.has(formId) && !['Immediate request', 'Advance booking'].includes(answers.requestType)) {
    throw new Error('Choose immediate or advance booking.');
  }
  if (answers.schedule != null && !['As soon as possible', 'Today', 'Tomorrow', 'Choose a time'].includes(answers.schedule)) {
    throw new Error('Choose a valid service schedule.');
  }
  if (answers.schedule === 'Choose a time') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(answers.preferredDate || ''));
    if (!match) throw new Error('Choose a date for your booking.');
    const picked = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const daysAhead = Math.round((picked - startOfToday) / 86400000);
    if (daysAhead < 1 || daysAhead > 7) throw new Error('Choose a date within the next 7 days.');
  }
}

function cleanLocation(value) {
  const latitude = Number(value?.latitude);
  const longitude = Number(value?.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('A valid service location is required.');
  }
  const distanceFromServiceKm = distanceFromServiceCenter(latitude, longitude);
  if (!isInsideServiceArea(distanceFromServiceKm)) {
    throw new Error('This service is available within 20 km of Jhargram.');
  }
  const accuracyMeters = Number(value.accuracyMeters);
  return {
    latitude,
    longitude,
    accuracyMeters: Number.isFinite(accuracyMeters) && accuracyMeters >= 0 ? accuracyMeters : null,
    address: typeof value.address === 'string' ? value.address.slice(0, 300) : '',
    distanceFromJhargramKm: Number(distanceFromServiceKm.toFixed(2)),
    withinServiceArea: true
  };
}

function getServiceHours(catalog, inputAvailability) {
  if (Number.isInteger(catalog?.startHour) && catalog.startHour >= 0 && catalog.startHour <= 23 &&
      Number.isInteger(catalog?.endHour) && catalog.endHour >= 1 && catalog.endHour <= 24 &&
      catalog.endHour > catalog.startHour) {
    return { startHour: catalog.startHour, endHour: catalog.endHour };
  }
  if (Number.isInteger(inputAvailability?.startHour) && Number.isInteger(inputAvailability?.endHour)) {
    return inputAvailability;
  }
  return null;
}

function validateSchedule(answers, availability) {
  if (!availability || (availability.startHour === 0 && availability.endHour === 24)) return;
  const isWithinHours = minutes => minutes >= availability.startHour * 60 && minutes < availability.endHour * 60;
  const nowParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const nowMinutes = Number(nowParts.find(part => part.type === 'hour')?.value) * 60 +
    Number(nowParts.find(part => part.type === 'minute')?.value);
  const parseTime = value => {
    const match = typeof value === 'string' && value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
    if (!match) return null;
    const hour = Number(match[1]);
    const minute = Number(match[2] || 0);
    if (hour < 1 || hour > 12 || minute > 59) return null;
    return ((hour % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + minute;
  };
  if (answers.schedule === 'As soon as possible' && !isWithinHours(nowMinutes)) {
    throw new Error('This service is currently outside its available hours. Choose a later date or time.');
  }
  if (answers.schedule === 'Today') {
    const preferredMinutes = parseTime(answers.preferredTime);
    if (preferredMinutes == null || !isWithinHours(preferredMinutes)) {
      throw new Error('Choose a valid time within this service’s hours.');
    }
    if (preferredMinutes < nowMinutes) throw new Error('The selected time has already passed. Choose a later time.');
  }
  if (answers.schedule === 'Choose a time' && answers.preferredTime != null) {
    const preferredMinutes = parseTime(answers.preferredTime);
    if (preferredMinutes == null || !isWithinHours(preferredMinutes)) {
      throw new Error('Choose a valid time within this service’s hours.');
    }
  }
}

export async function createBookingDirectly({ uid, payload }) {
  if (!uid) throw new Error('Sign in before creating a booking.');
  const formId = payload?.formId;
  const serviceName = payload?.serviceName;
  if (!SERVICE_NAMES_BY_FORM[formId]?.includes(serviceName)) {
    throw new Error('This service is not available for booking.');
  }
  const hasPhoto = Boolean(payload?.medicinePhoto?.uri || payload?.slipPhoto?.uri || payload?.photo?.uri);
  const answers = cleanAnswers(payload.answers);
  validateAnswers(formId, answers);
  const marketItems = cleanMarketItems(payload.marketItems, formId, hasPhoto);
  const serviceLocation = cleanLocation(payload.serviceLocation);
  const serviceId = SERVICE_CATEGORY_IDS[serviceName] || formId;
  const userRef = doc(db, 'users', uid);
  const activeLockRef = doc(db, 'userActiveBookingLocks', uid);
  const catalogRef = doc(db, 'serviceCatalog', serviceId);
  const bookingRef = doc(collection(db, 'bookings'));
  let savedBooking;
  let freeBookingsLeft;

  await runTransaction(db, async transaction => {
    const [profileSnapshot, catalogSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(catalogRef)
    ]);
    if (!profileSnapshot.exists()) throw new Error('Your account profile could not be found. Sign in again.');
    const catalog = catalogSnapshot.exists() ? catalogSnapshot.data() : {};
    if (catalog.visible === false) throw new Error('This service is currently unavailable. Please choose another service.');

    const profile = profileSnapshot.data();
    const quota = getFreeBookingState(profile);
    const quotaExempt = EXEMPT_SERVICES.has(serviceName);
    freeBookingsLeft = quota.freeBookingsLeft;
    const activePlan = profile.activeBookingPlan;
    const now = Date.now();
    const planExpiry = activePlan?.expiresAt?.toMillis
      ? activePlan.expiresAt.toMillis()
      : (activePlan?.expiresAt instanceof Date ? activePlan.expiresAt.getTime() : 0);
    const planActive = ['daily', 'monthly'].includes(activePlan?.type) && planExpiry > now;
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const planUsageCount = activePlan?.usageDayKey === todayKey ? Number(activePlan.usageCount || 0) : 0;
    const useSubscription = !quotaExempt && freeBookingsLeft === 0 && planActive && planUsageCount < 4;
    const platformFeeStatus = quotaExempt ? 'exempt' : freeBookingsLeft > 0 ? 'free' : useSubscription ? 'subscription' : 'required';
    const availability = getServiceHours(catalog, payload.availability);
    validateSchedule(answers, availability);
    const estimatedBudget = payload.estimatedBudget == null ? null : Number(payload.estimatedBudget);
    if (estimatedBudget != null && (!Number.isFinite(estimatedBudget) || estimatedBudget < 0 || estimatedBudget > 1000000)) {
      throw new Error('Estimated budget is invalid.');
    }
    const address = serviceLocation.address || (typeof profile.address === 'string' ? profile.address.slice(0, 300) : '');
    const prioritySurchargePercentRange = DRIVER_FORMS.has(formId) && answers.requestType === 'Immediate request'
      ? { min: 20, max: 50 }
      : null;

    const photoObj = payload.slipPhoto || payload.medicinePhoto || payload.photo;
    const savedSlipPhoto = photoObj && typeof photoObj.uri === 'string'
      ? { uri: photoObj.uri.slice(0, 2048), fileName: String(photoObj.fileName || 'slip-photo').slice(0, 200) }
      : null;

    savedBooking = {
      id: bookingRef.id,
      orderNumber: `CP-${bookingRef.id.slice(0, 8).toUpperCase()}`,
      userId: uid,
      userName: typeof profile.name === 'string' ? profile.name.slice(0, 120) : '',
      userPhone: typeof profile.phone === 'string' ? profile.phone.slice(0, 40) : '',
      userAddress: address,
      type: MARKET_FORMS.has(formId) ? 'market' : DRIVER_FORMS.has(formId) ? 'driver' : 'service',
      formId,
      availabilityId: serviceId,
      serviceName,
      serviceHours: typeof catalog.timeLabel === 'string' && catalog.timeLabel.trim()
        ? catalog.timeLabel.trim()
        : typeof payload.serviceHours === 'string' ? payload.serviceHours.slice(0, 120) : null,
      availability,
      serviceChargePerCylinder: formId === 'gasRefill' ? 50 : null,
      serviceChargeEstimate: formId === 'gasRefill' ? 50 * Math.max(0, Number(answers.cylinders) || 0) : null,
      quotaExempt,
      prioritySurchargePercentRange,
      serviceLocation,
      workScope: typeof payload.workScope === 'string' ? payload.workScope.slice(0, 500) : formId,
      answers,
      marketItems,
      estimatedBudget: ESTIMATE_FORMS.has(formId) ? estimatedBudget : null,
      medicinePhoto: (formId === 'medicineMarket' || !savedSlipPhoto) && typeof payload.medicinePhoto?.uri === 'string'
        ? { uri: payload.medicinePhoto.uri.slice(0, 2048), fileName: String(payload.medicinePhoto.fileName || 'medicine-photo').slice(0, 200) }
        : null,
      slipPhoto: savedSlipPhoto,
      priceStatus: 'Quote required',
      totalAmount: null,
      platformFeeAmount: platformFeeStatus === 'required' ? 3 : 0,
      platformFeeStatus,
      freeQuotaCycleNumber: quota.cycleNumber,
      freeQuotaConsumed: platformFeeStatus === 'free',
      freeQuotaConsumedCycleNumber: platformFeeStatus === 'free' ? quota.cycleNumber : null,
      freeQuotaConsumedAt: platformFeeStatus === 'free' ? serverTimestamp() : null,
      freeQuotaConsumptionPolicyVersion: 2,
      bookingPlanType: useSubscription ? activePlan.type : 'none',
      planUsageDayKey: useSubscription ? todayKey : null,
      planQuotaConsumed: useSubscription,
      status: platformFeeStatus === 'required' ? 'Awaiting platform payment' : 'Pending admin confirmation',
      assignmentStatus: 'unassigned',
      assignedProvider: null,
      partnerName: null,
      partnerPhone: null,
      partnerRole: null,
      partnerVehicle: null,
      createdAt: 'Just Now',
      createdAtServer: serverTimestamp(),
      statusHistory: [{
        status: platformFeeStatus === 'required' ? 'Awaiting platform payment' : 'Pending admin confirmation',
        changedAt: Timestamp.now(),
        changedBy: 'Customer booking'
      }]
    };

    transaction.set(bookingRef, savedBooking);
    if (platformFeeStatus === 'free') {
      freeBookingsLeft = Math.max(0, freeBookingsLeft - 1);
      transaction.update(userRef, {
        freeBookingsLeft,
        freeQuotaCycleNumber: quota.cycleNumber,
        freeQuotaLastBookingId: bookingRef.id,
        updatedAt: serverTimestamp()
      });
    }
    if (useSubscription) {
      transaction.update(userRef, {
        activeBookingPlan: {
          ...activePlan,
          usageDayKey: todayKey,
          usageCount: planUsageCount + 1,
          usageWindowStartedAt: activePlan?.usageDayKey === todayKey && activePlan?.usageWindowStartedAt
            ? activePlan.usageWindowStartedAt
            : serverTimestamp(),
          lastBookingId: bookingRef.id
        },
        updatedAt: serverTimestamp()
      });
    }
    transaction.set(activeLockRef, {
      uid,
      bookingId: bookingRef.id,
      updatedAt: serverTimestamp()
    });
  });

  return { booking: { ...savedBooking, freeBookingsLeft } };
}

