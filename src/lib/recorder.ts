import { registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { isNative, newId } from "./platform";
import { localRead, localWrite } from "./local-db";
import { addWaypoint, appendFix, newRecording, transition } from "./tracking";
import type { Coordinate, Fix, Recording, WaypointKind } from "./types";

type Action = "start" | "pause" | "resume" | "stop" | "discard";
interface NativeRecorder {
  getState(): Promise<{ draft: Recording | null }>;
  control(options: { action: Action }): Promise<{ draft: Recording | null }>;
  waypoint(options: { kind: WaypointKind }): Promise<{ draft: Recording }>;
  photo(options: { id: string; photo: string }): Promise<{ draft: Recording }>;
  locate(): Promise<Coordinate>;
  addListener(event: "change", listener: (event: { draft?: Recording; fix?: Fix; replace?: boolean; error?: string }) => void): Promise<{ remove(): Promise<void> }>;
}
const native = registerPlugin<NativeRecorder>("RollSpotRecorder");
let draft: Recording | null = null;
let gps: number | undefined;
let serial: Promise<unknown> = Promise.resolve();
let initialized: Promise<void> | undefined;
const listeners = new Set<(r: Recording | null, error?: string) => void>();
function emit(error?: string) { for (const listener of listeners) listener(draft, error); }
function queue<T>(task: () => Promise<T>): Promise<T> {
  const run = serial.then(task, task); serial = run.catch(() => {}); return run;
}
function stopGps() { if (gps !== undefined) navigator.geolocation.clearWatch(gps); gps = undefined; }
async function save(next: Recording | null) {
  await localWrite("recordings", "active", next ?? undefined);
  draft = next; emit();
}
function watch() {
  if (gps !== undefined) return;
  gps = navigator.geolocation.watchPosition(pos => {
    void queue(async () => {
      if (!draft) return;
      const p = pos.coords;
      const next = appendFix(draft, { lat: p.latitude, lng: p.longitude, accuracy: p.accuracy, altitude: p.altitude, altitudeAccuracy: p.altitudeAccuracy, time: pos.timestamp });
      if (next === draft) return;
      try { await save(next); }
      catch { stopGps(); draft = transition(draft, "pause", Date.now()); emit("Local save failed. Recording paused; do not close this page. Free storage and try again."); }
    });
  }, error => {
    stopGps();
    void queue(async () => {
      if (draft?.status === "recording") {
        const paused = transition(draft, "pause", Date.now());
        try { await save(paused); } catch { draft = paused; }
      }
      emit(error.code === 1 ? "Location permission denied. Enable precise location in Settings." : "GPS unavailable. Recording paused; retry outdoors.");
    });
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
async function initialize() {
  if (!initialized) initialized = (async () => {
    if (isNative()) {
      draft = (await native.getState()).draft;
      await native.addListener("change", event => {
        if (event.draft) draft = event.draft;
        if (event.fix && draft && draft.fixes.at(-1)?.time !== event.fix.time) draft = { ...draft, fixes: [...(event.replace ? draft.fixes.slice(0, -1) : draft.fixes), event.fix], segment: event.fix.segment };
        emit(event.error);
      });
      await App.addListener("appStateChange", async ({ isActive }) => {
        if (isActive) { try { draft = (await native.getState()).draft; emit(); } catch { emit("Unable to recover the native recording"); } }
      });
    } else {
      draft = (await localRead<Recording>("recordings", "active")) ?? null;
      if (draft?.status === "recording") {
        // Browser suspension cannot distinguish movement from a closed tab: resume explicitly.
        const last = draft.fixes.at(-1)?.time ?? draft.started_at;
        await save(transition(draft, "pause", Math.max(last, draft.resumed_at ?? last)));
      }
    }
  })().catch(error => { initialized = undefined; throw error; });
  await initialized;
}
export function subscribeRecording(listener: (r: Recording | null, error?: string) => void) {
  listeners.add(listener);
  void initialize().then(() => listener(draft)).catch(error => listener(null, error.message));
  return () => { listeners.delete(listener); };
}
export async function controlRecording(action: Action): Promise<void> {
  await initialize();
  await queue(async () => {
    if (isNative()) { draft = (await native.control({ action })).draft; emit(); return; }
    if (action === "discard") { stopGps(); await save(null); return; }
    if (action === "start" || action === "resume") {
      if (!window.isSecureContext || !navigator.geolocation) throw new Error("GPS recording needs HTTPS or the native iPhone app");
      if (action === "start" && draft) throw new Error("Save or discard the current recording first");
      if (navigator.storage?.persist) await navigator.storage.persist();
      const next = action === "start" ? newRecording(newId(), Date.now()) : transition(draft!, "resume", Date.now());
      await save(next); watch();
    } else {
      if (!draft) throw new Error("No recording");
      stopGps();
      const next = transition(draft, action, Date.now());
      try { await save(next); } catch (error) { draft = next; emit("Local checkpoint failed. Keep this page open and retry saving."); throw error; }
    }
  });
}
export async function pinWaypoint(kind: WaypointKind): Promise<void> {
  await initialize();
  await queue(async () => {
    if (isNative()) { draft = (await native.waypoint({ kind })).draft; emit(); }
    else { if (!draft) throw new Error("No recording"); await save(addWaypoint(draft, newId(), kind, Date.now())); }
  });
}
export async function attachWaypointPhoto(id: string, photo: string): Promise<void> {
  await initialize();
  await queue(async () => {
    if (!draft || !photo.startsWith("data:image/webp;base64,") || photo.length > 2_800_000) throw new Error("Invalid waypoint photo");
    if (draft.waypoints.filter(p => p.photo).length >= 3 && !draft.waypoints.find(p => p.id === id)?.photo) throw new Error("Maximum 3 photos per tour");
    if (isNative()) { draft = (await native.photo({ id, photo })).draft; emit(); }
    else await save({ ...draft, waypoints: draft.waypoints.map(p => p.id === id ? { ...p, photo } : p) });
  });
}
export async function locate(): Promise<Coordinate> {
  if (isNative()) return native.locate();
  if (!window.isSecureContext || !navigator.geolocation) throw new Error("Location needs HTTPS or the native iPhone app");
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }));
}
export function followPosition(onPosition: (p: Coordinate) => void, onError: (message: string) => void): () => void {
  let stopped = false;
  if (isNative()) {
    const timer = setInterval(() => { void native.locate().then(p => { if (!stopped) onPosition(p); }).catch(e => { if (!stopped) onError(e.message); }); }, 3000);
    void native.locate().then(p => { if (!stopped) onPosition(p); }).catch(e => onError(e.message));
    return () => { stopped = true; clearInterval(timer); };
  }
  if (!isSecureContext || !navigator.geolocation) { onError("Location needs HTTPS"); return () => {}; }
  const id = navigator.geolocation.watchPosition(p => onPosition({ lat: p.coords.latitude, lng: p.coords.longitude }), e => onError(e.message), { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  return () => navigator.geolocation.clearWatch(id);
}
