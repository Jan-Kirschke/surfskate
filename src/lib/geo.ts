import type { Spot, SpotFilters } from "./types";

const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function findNearbySpots(
  spots: Spot[],
  point: { lat: number; lng: number },
  radiusMeters = 100
): Array<{ spot: Spot; distanceMeters: number }> {
  return spots
    .map((spot) => ({
      spot,
      distanceMeters: Math.round(haversineMeters(point, { lat: spot.lat, lng: spot.lng })),
    }))
    .filter((item) => item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export function filterSpots(spots: Spot[], filters: SpotFilters): Spot[] {
  return spots.filter((spot) => {
    if (filters.spotType !== "all" && spot.spotType !== filters.spotType) return false;
    if (spot.surfaceAvg < filters.minSurface) return false;
    if (filters.rainSafeOnly && !spot.rainSafe) return false;
    return true;
  });
}

export function computeAverageSurface(
  currentAvg: number,
  currentCount: number,
  newScore: number
): { avg: number; count: number } {
  const clamped = Math.max(1, Math.min(5, Math.round(newScore)));
  const count = Math.max(0, currentCount) + 1;
  const avg = Number(((currentAvg * Math.max(0, currentCount) + clamped) / count).toFixed(2));
  return { avg, count };
}
