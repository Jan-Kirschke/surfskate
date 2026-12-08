import type { Bounds, Coordinate, RouteGeometry, Tour, TourFilters } from "./types.ts";

export function haversineMeters(a: Coordinate, b: Coordinate): number {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function validCoordinate(p: Coordinate): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}

export function formatDistance(m: number): string { return `${(m / 1000).toFixed(1)} KM`; }
export function formatTime(s: number): string {
  const n = Math.max(0, Math.floor(s));
  return `${Math.floor(n / 3600).toString().padStart(2, "0")}:${Math.floor(n % 3600 / 60).toString().padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;
}

export function routeInBounds(geometry: RouteGeometry, b: Bounds): boolean {
  const coords = geometry.coordinates.flat();
  if (!coords.length) return false;
  const xs = coords.map(p => p[0]), ys = coords.map(p => p[1]);
  const west = Math.min(...xs), east = Math.max(...xs);
  return Math.max(...ys) >= b.south && Math.min(...ys) <= b.north &&
    (b.west <= b.east ? east >= b.west && west <= b.east : east >= b.west || west <= b.east);
}

export function filterTours(tours: Tour[], f: TourFilters, bounds?: Bounds): Tour[] {
  const q = f.query.trim().toLocaleLowerCase();
  return tours.filter(t => (f.type === "all" || t.tour_type === f.type) &&
    (!f.smooth || t.surface >= 4) && (!f.covered || t.rain_safe === "yes") &&
    (!f.lit || t.lit_night) && (!q || `${t.title} ${t.region} ${t.note} ${t.tags.join(" ")}`.toLocaleLowerCase().includes(q)) &&
    (!bounds || routeInBounds(t.geometry, bounds)));
}
