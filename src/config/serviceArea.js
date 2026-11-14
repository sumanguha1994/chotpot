// Service-area center is Jhargram town. Update these values to move the base point.
export const SERVICE_AREA = {
  name: 'Jhargram',
  latitude: 22.4539,
  longitude: 86.9949,
  radiusKm: 20
};

export function distanceFromServiceCenter(latitude, longitude) {
  const radians = value => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latDelta = radians(latitude - SERVICE_AREA.latitude);
  const lonDelta = radians(longitude - SERVICE_AREA.longitude);
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(SERVICE_AREA.latitude)) *
      Math.cos(radians(latitude)) *
      Math.sin(lonDelta / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function isInsideServiceArea(distanceKm) {
  return distanceKm <= SERVICE_AREA.radiusKm;
}
