export const FREE_BOOKING_LIMIT = 3;
export const FREE_BOOKING_CYCLE_MS = 30 * 24 * 60 * 60 * 1000;

const timestampToMillis = value => {
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  return Number.isFinite(value) ? value : null;
};

export function getFreeBookingState(profile, now = Date.now()) {
  const signupTime = timestampToMillis(profile?.createdAt);
  const cycleNumber = signupTime == null || now < signupTime
    ? 0
    : Math.floor((now - signupTime) / FREE_BOOKING_CYCLE_MS);
  const savedCycleNumber = Number.isInteger(profile?.freeQuotaCycleNumber)
    ? profile.freeQuotaCycleNumber
    : 0;
  const savedQuota = Number.isInteger(profile?.freeBookingsLeft)
    ? profile.freeBookingsLeft
    : FREE_BOOKING_LIMIT;

  return {
    cycleNumber,
    freeBookingsLeft: savedCycleNumber === cycleNumber
      ? Math.max(0, Math.min(FREE_BOOKING_LIMIT, savedQuota))
      : FREE_BOOKING_LIMIT
  };
}
