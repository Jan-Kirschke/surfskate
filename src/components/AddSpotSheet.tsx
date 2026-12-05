"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Camera, LocateFixed, X } from "lucide-react";
import { findNearbySpots } from "@/lib/geo";
import { t } from "@/lib/i18n";
import { compressImage } from "@/lib/image";
import { createSpot } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { AccessType, Lang, Spot, SpotType, UserSession } from "@/lib/types";

interface Props {
  lang: Lang;
  coords: { lat: number; lng: number };
  existingSpots: Spot[];
  user: UserSession | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCreated: (spot: Spot) => void;
  onSelectExisting: (spot: Spot) => void;
  onUpdateCoords: (coords: { lat: number; lng: number }) => void;
}

export function AddSpotSheet({
  lang,
  coords,
  existingSpots,
  user,
  onClose,
  onRequireAuth,
  onCreated,
  onSelectExisting,
  onUpdateCoords,
}: Props) {
  const copy = t(lang);
  const [name, setName] = useState("");
  const [spotType, setSpotType] = useState<SpotType>("flatground");
  const [accessType, setAccessType] = useState<AccessType>("public");
  const [surfaceScore, setSurfaceScore] = useState(4);
  const [rainSafe, setRainSafe] = useState(false);
  const [litNight, setLitNight] = useState(false);
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<Array<{ blob: Blob; previewUrl: string }>>([]);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const nearby = useMemo(
    () => findNearbySpots(existingSpots, coords, 100),
    [existingSpots, coords]
  );

  function handleUseGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      onUpdateCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  }

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 3 - photos.length);
    if (files.length === 0) return;
    setCompressing(true);
    try {
      const maxDim = isSupabaseConfigured ? 1200 : 800;
      const quality = isSupabaseConfigured ? 0.8 : 0.7;
      const compressed = await Promise.all(
        files.map((f) => compressImage(f, maxDim, quality))
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    } finally {
      setCompressing(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!name.trim()) return;
    setSaving(true);
    try {
      const created = await createSpot({
        name,
        lat: coords.lat,
        lng: coords.lng,
        spotType,
        accessType,
        surfaceScore,
        rainSafe,
        litNight,
        note,
        photos,
        user,
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-20 bg-slate-950/35 sm:bg-transparent"
      />
      <aside className="safe-bottom animate-sheet-up fixed inset-x-0 bottom-0 z-30 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-slate-700 bg-slate-900 p-4 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[400px] sm:rounded-2xl sm:border">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{copy.newSpotTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 px-3 py-2 text-xs text-slate-300">
          <span>
            {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </span>
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 font-medium text-sky-300 hover:bg-slate-700"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>{copy.useMyGps}</span>
          </button>
        </div>

        {nearby.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{copy.nearbyWarningTitle}</span>
            </div>
            <p className="mt-1 text-amber-200/80">{copy.nearbyWarningHint}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {nearby.map(({ spot, distanceMeters }) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => onSelectExisting(spot)}
                  className="rounded-lg bg-amber-400/20 px-2 py-1 font-medium text-amber-100 underline"
                >
                  {spot.name} ({distanceMeters}m)
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {copy.spotName}
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy.spotNamePlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {copy.spotType}
              </label>
              <select
                value={spotType}
                onChange={(e) => setSpotType(e.target.value as SpotType)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white outline-none"
              >
                {(["flatground", "bank", "pumptrack", "skatepark"] as SpotType[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {copy.spotTypes[st]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {copy.accessType}
              </label>
              <select
                value={accessType}
                onChange={(e) => setAccessType(e.target.value as AccessType)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white outline-none"
              >
                {(["public", "parking_tolerance", "skatepark"] as AccessType[]).map(
                  (at) => (
                    <option key={at} value={at}>
                      {copy.accessTypes[at]}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">{copy.surfaceLabel}</span>
              <span className="text-[11px] text-slate-400">{copy.surfaceScaleHint}</span>
            </div>
            <div className="mt-1.5 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSurfaceScore(n)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                    surfaceScore === n
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {n}★
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRainSafe(!rainSafe)}
              className={`flex-1 rounded-xl border py-2 text-xs font-medium ${
                rainSafe
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-slate-700 bg-slate-950 text-slate-300"
              }`}
            >
              {copy.rainSafe}
            </button>
            <button
              type="button"
              onClick={() => setLitNight(!litNight)}
              className={`flex-1 rounded-xl border py-2 text-xs font-medium ${
                litNight
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-950 text-slate-300"
              }`}
            >
              {copy.litNight}
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {copy.noteLabel}
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={copy.notePlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 py-2.5 text-xs text-slate-300 hover:border-sky-400">
              <Camera className="h-4 w-4" />
              <span>{compressing ? copy.compressingPhotos : copy.photosLabel}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={photos.length >= 3 || compressing}
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
            {photos.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {photos.map((p, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={p.previewUrl}
                      alt="Preview"
                      className="h-16 w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={copy.removePhoto}
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-1 text-white shadow ring-1 ring-slate-700 hover:bg-rose-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={saving || compressing}
            className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {saving
              ? copy.publishing
              : user
                ? copy.publishSpot
                : `${copy.signIn} & ${copy.publishSpot}`}
          </button>
        </form>
      </aside>
    </>
  );
}
