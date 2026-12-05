import type { Shop, Spot, SpotFilters } from "./types";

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
  const q = filters.query.trim().toLowerCase();
  return spots.filter((spot) => {
    if (filters.spotType !== "all" && spot.spotType !== filters.spotType) return false;
    if (spot.surfaceAvg < filters.minSurface) return false;
    if (filters.rainSafeOnly && !spot.rainSafe) return false;
    if (q) {
      const haystack = `${spot.name} ${spot.note} ${spot.spotType}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterShops(shops: Shop[], query: string): Shop[] {
  const q = query.trim().toLowerCase();
  if (!q) return shops;
  return shops.filter((shop) => {
    const haystack = `${shop.name} ${shop.address} ${shop.brands.join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function sortByDistance<T extends { lat: number; lng: number }>(
  items: T[],
  origin: { lat: number; lng: number }
): Array<{ item: T; distanceMeters: number }> {
  return items
    .map((item) => ({
      item,
      distanceMeters: Math.round(haversineMeters(origin, { lat: item.lat, lng: item.lng })),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1)} km`;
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
