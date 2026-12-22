import { haversineMeters, validCoordinate } from "./geo.ts";
import type { Fix, Recording, RouteGeometry, Tour, WaypointKind } from "./types.ts";

export const MAX_ACCURACY = 35;
export const MAX_SPEED = 15;
export const MAX_GAP_MS = 60_000;

export function newRecording(id: string, now: number): Recording {
  return { id, status: "recording", started_at: now, elapsed_ms: 0, resumed_at: now, segment: 0, fixes: [], waypoints: [] };
}

export function recordingSeconds(r: Recording, now = Date.now()): number {
  return Math.max(0, (r.elapsed_ms + (r.status === "recording" && r.resumed_at !== null ? now - r.resumed_at : 0)) / 1000);
}

export function transition(r: Recording, action: "pause" | "resume" | "stop", now: number): Recording {
  if (action === "resume") {
    if (r.status !== "paused") throw new Error("Only a paused recording can resume");
    return { ...r, status: "recording", resumed_at: now, segment: r.segment + 1 };
  }
  if (r.status === "stopped") throw new Error("Recording is already stopped");
  return { ...r, status: action === "stop" ? "stopped" : "paused", elapsed_ms: recordingSeconds(r, now) * 1000, resumed_at: null };
}

export function appendFix(r: Recording, input: Omit<Fix, "segment">, now = Date.now()): Recording {
  if (r.status !== "recording" || !validCoordinate(input) || !Number.isFinite(input.time) ||
    input.time < (r.resumed_at ?? r.started_at) || input.time > now + 5000 || now - input.time > 15_000 ||
    !Number.isFinite(input.accuracy) || input.accuracy < 0 || input.accuracy > MAX_ACCURACY) return r;
  const last = r.fixes.at(-1);
  if (last && input.time <= last.time) return r;
  const gap = last ? input.time - last.time : 0;
  let segment = r.segment;
  if (last?.segment === segment) {
    const distance = haversineMeters(last, input);
    if (gap > MAX_GAP_MS) segment++;
    else if (distance / (gap / 1000) > MAX_SPEED) return r;
    else if (distance < Math.max(3, Math.min(last.accuracy, input.accuracy) * 0.3)) return { ...r, fixes: [...r.fixes.slice(0, -1), { ...last, time: input.time, accuracy: input.accuracy }] };
  }
  return { ...r, segment, fixes: [...r.fixes, { ...input, segment }] };
}

export function recordingDistance(r: Pick<Recording, "fixes">): number {
  return r.fixes.reduce((sum, p, i, all) => sum + (i && p.segment === all[i - 1].segment ? haversineMeters(all[i - 1], p) : 0), 0);
}

export function addWaypoint(r: Recording, id: string, kind: WaypointKind, now: number): Recording {
  const p = r.fixes.at(-1);
  if (r.status !== "recording" || !p || p.segment !== r.segment || now - p.time > 30_000) throw new Error("Wait for a recent GPS fix before adding a waypoint");
  if (r.waypoints.length >= 100) throw new Error("Maximum 100 waypoints per tour");
  return { ...r, waypoints: [...r.waypoints, { id, kind, lat: p.lat, lng: p.lng, time: now }] };
}

function pointDistance(p: Fix, a: Fix, b: Fix): number {
  const scale = Math.cos(a.lat * Math.PI / 180);
  const x = (p.lng - a.lng) * scale, y = p.lat - a.lat;
  const dx = (b.lng - a.lng) * scale, dy = b.lat - a.lat;
  const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - t * dx, y - t * dy) * 111_195;
}

export function simplify(points: Fix[], tolerance = 4): Fix[] {
  if (points.length <= 2) return points;
  const keep = new Set([0, points.length - 1]);
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let max = tolerance, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = pointDistance(points[i], points[a], points[b]);
      if (d > max) { max = d; at = i; }
    }
    if (at !== -1) { keep.add(at); stack.push([a, at], [at, b]); }
  }
  return [...keep].sort((a, b) => a - b).map(i => points[i]);
}

export function recordingGeometry(r: Recording, tolerance = 4): RouteGeometry {
  const segments: Fix[][] = [];
  for (const p of r.fixes) {
    if (!segments.length || segments.at(-1)!.at(-1)!.segment !== p.segment) segments.push([]);
    segments.at(-1)!.push(p);
  }
  return { type: "MultiLineString", coordinates: segments.filter(s => s.length > 1).map(s => simplify(s, tolerance).map(p => [p.lng, p.lat])) };
}

export function elevationProfile(r: Recording): number[] {
  const usable = r.fixes.filter(p => p.altitude !== null && Number.isFinite(p.altitude) && p.altitudeAccuracy !== null && p.altitudeAccuracy >= 0 && p.altitudeAccuracy <= 15);
  if (usable.length < 5) return [];
  const step = Math.max(1, Math.ceil(usable.length / 80));
  return usable.filter((_, i) => i % step === 0).map(p => Math.round(p.altitude!));
}

export function validateTour(t: Tour): void {
  if (!/^[0-9a-f-]{36}$/i.test(t.id) || !t.title.trim() || t.title.length > 80 || t.region.length > 80 || t.note.length > 500) throw new Error("Invalid tour title or note");
  if (!Number.isInteger(t.surface) || t.surface < 1 || t.surface > 5 || !["cruise", "carve", "bank-run", "pumptrack"].includes(t.tour_type) || !["public", "link-only"].includes(t.visibility) || !["yes", "no", "partial"].includes(t.rain_safe) || !["low", "medium", "high"].includes(t.traffic)) throw new Error("Invalid tour specifications");
  if (t.geometry.type !== "MultiLineString" || !t.geometry.coordinates.length || t.geometry.coordinates.flat().length > 100_000 || t.geometry.coordinates.some(s => s.length < 2 || s.some(p => p.length !== 2 || !validCoordinate({ lng: p[0], lat: p[1] })))) throw new Error("Record at least two valid GPS points");
  if (!Array.isArray(t.tags) || t.tags.length > 5 || t.tags.some(tag => !["Flat", "Carve", "Bank", "Pumptrack", "Rain-safe"].includes(tag)) || !Array.isArray(t.elevation) || t.elevation.length > 80 || t.elevation.some(v => !Number.isFinite(v) || v < -500 || v > 10000)) throw new Error("Invalid tour tags or elevation");
  if (!Number.isFinite(t.distance_m) || t.distance_m < 5 || !Number.isFinite(t.duration_s) || t.duration_s < 1 || t.duration_s > 604800 || t.waypoints.length > 100 || t.waypoints.some(p => !validCoordinate(p) || !["bank", "transition", "smooth", "hazard", "covered"].includes(p.kind))) throw new Error("Invalid recording or waypoints");
}

const escapeXml = (s: string) => s.replace(/[<>&'\"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
export function tourGpx(t: Tour): string {
  return `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Surfskate" xmlns="http://www.topografix.com/GPX/1/1">${t.waypoints.map(p => `<wpt lat="${p.lat}" lon="${p.lng}"><name>${escapeXml(p.kind)}</name></wpt>`).join("")}<trk><name>${escapeXml(t.title)}</name>${t.geometry.coordinates.map(s => `<trkseg>${s.map(p => `<trkpt lat="${p[1]}" lon="${p[0]}"/>`).join("")}</trkseg>`).join("")}</trk></gpx>`;
}

export function tourGeoJson(t: Tour): string {
  return JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", geometry: t.geometry, properties: { title: t.title, surface: t.surface } }, ...t.waypoints.map(p => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lng, p.lat] }, properties: { kind: p.kind } }))] }, null, 2);
}
