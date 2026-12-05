"use client";

import { useEffect, useState } from "react";
import {
  CloudRain,
  ExternalLink,
  Flag,
  Lightbulb,
  Navigation,
  Share2,
  Star,
  Store,
  X,
} from "lucide-react";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { formatRelativeDate, t } from "@/lib/i18n";
import { buildMapsUrl, shareSpotOrCopy } from "@/lib/platform";
import { addSpotRating, fetchSpotRatings, reportSpot } from "@/lib/store";
import type { Lang, Shop, Spot, SpotRating, UserSession } from "@/lib/types";

interface Props {
  lang: Lang;
  spot: Spot | null;
  shop: Shop | null;
  user: UserSession | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onSpotUpdated: (spot: Spot) => void;
}

export function SpotSheet({
  lang,
  spot,
  shop,
  user,
  onClose,
  onRequireAuth,
  onSpotUpdated,
}: Props) {
  const copy = t(lang);
  const [ratings, setRatings] = useState<SpotRating[]>([]);
  const [score, setScore] = useState(5);
  const [statusNote, setStatusNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    setReported(false);
    setCopied(false);
    setStatusNote("");
    setLightboxIdx(null);
    if (!spot) {
      setRatings([]);
      return;
    }
    fetchSpotRatings(spot.id)
      .then(setRatings)
      .catch(() => setRatings([]));
  }, [spot?.id]);

  useEffect(() => {
    if (!spot && !shop) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && lightboxIdx === null) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spot, shop, lightboxIdx, onClose]);

  if (!spot && !shop) return null;

  if (shop) {
    const mapsUrl = buildMapsUrl(shop.lat, shop.lng, shop.name);
    return (
      <>
        <div
          onClick={onClose}
          className="fixed inset-0 z-20 bg-slate-950/35 sm:bg-transparent"
        />
        <aside className="safe-bottom animate-sheet-up fixed inset-x-0 bottom-0 z-30 max-h-[75dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-slate-700 bg-slate-900 p-4 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96 sm:rounded-2xl sm:border">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                  {copy.shops}
                </span>
                {shop.isPartner && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    {copy.partnerBadge}
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-lg font-bold text-white">{shop.name}</h2>
              <p className="text-xs text-slate-400">{shop.address}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5 text-sm">
            <div>
              <span className="text-xs text-slate-400">{copy.brandsCarried}: </span>
              <span className="font-medium text-slate-100">
                {shop.brands.join(", ") || "—"}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400">{copy.demoBoards}: </span>
              <span
                className={`font-semibold ${
                  shop.demoAvailable ? "text-emerald-400" : "text-slate-300"
                }`}
              >
                {shop.demoAvailable ? copy.yes : copy.no}
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-800 py-2.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>{copy.openInMaps}</span>
            </a>
            {shop.url && (
              <a
                href={shop.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{copy.visitShop}</span>
              </a>
            )}
          </div>
        </aside>
      </>
    );
  }

  if (!spot) return null;

  const mapsUrl = buildMapsUrl(spot.lat, spot.lng, spot.name);

  async function handleShare() {
    if (!spot) return;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?spot=${encodeURIComponent(spot.id)}`
        : "";
    const result = await shareSpotOrCopy({
      title: `${spot.name} — RollSpot`,
      text: `${spot.name} (${spot.surfaceAvg.toFixed(1)}★)`,
      url,
    });
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!spot) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const res = await addSpotRating({
        spot,
        surfaceScore: score,
        statusNote,
        user,
      });
      setRatings((prev) => [res.rating, ...prev]);
      setStatusNote("");
      onSpotUpdated({
        ...spot,
        surfaceAvg: res.updatedAvg,
        ratingCount: res.updatedCount,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleReport() {
    if (!spot) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    await reportSpot(spot.id, user);
    setReported(true);
  }

  const latestCheckIso = ratings[0]?.createdAt ?? spot.createdAt;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-20 bg-slate-950/35 sm:bg-transparent"
      />
      <aside className="safe-bottom animate-sheet-up fixed inset-x-0 bottom-0 z-30 max-h-[82dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-slate-700 bg-slate-900 p-4 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[400px] sm:rounded-2xl sm:border">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                {spot.surfaceAvg.toFixed(1)} / 5
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                {copy.spotTypes[spot.spotType]}
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                {copy.accessTypes[spot.accessType]}
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-white">{spot.name}</h2>
            <p className="text-[11px] text-slate-400">
              by {spot.authorNickname} · {spot.ratingCount}{" "}
              {spot.ratingCount === 1 ? copy.ratingsCountSingular : copy.ratingsCount} ·{" "}
              {formatRelativeDate(latestCheckIso, lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(spot.rainSafe || spot.litNight) && (
          <div className="mt-2.5 flex gap-2">
            {spot.rainSafe && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-1 text-xs text-sky-300">
                <CloudRain className="h-3.5 w-3.5" />
                {copy.rainSafe}
              </span>
            )}
            {spot.litNight && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 text-xs text-amber-300">
                <Lightbulb className="h-3.5 w-3.5" />
                {copy.litNight}
              </span>
            )}
          </div>
        )}

        {spot.photoUrls.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {spot.photoUrls.map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="overflow-hidden rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <img
                  src={url}
                  alt={spot.name}
                  className="h-20 w-full object-cover transition hover:scale-105"
                />
              </button>
            ))}
          </div>
        )}

        {spot.note && (
          <p className="mt-3 rounded-xl bg-slate-950/70 p-3 text-sm leading-relaxed text-slate-200">
            {spot.note}
          </p>
        )}

        <div className="mt-3 flex gap-2">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>{copy.openInMaps}</span>
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{copied ? copy.linkCopied : copy.shareSpot}</span>
          </button>
          <button
            type="button"
            onClick={handleReport}
            disabled={reported}
            className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 disabled:opacity-60"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{reported ? copy.reportedThanks : copy.reportSpot}</span>
          </button>
        </div>

        {/* Re-rate & status update */}
        <form
          onSubmit={handleSubmitRating}
          className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3"
        >
          <p className="text-xs font-semibold text-slate-200">{copy.addUpdateTitle}</p>
          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setScore(n)}
                className={`flex-1 rounded-lg py-1 text-xs font-bold transition ${
                  score === n
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {n}★
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={140}
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            placeholder={copy.statusPlaceholder}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={saving}
            className="mt-2 w-full rounded-lg bg-slate-800 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700 disabled:opacity-50"
          >
            {user ? copy.submitUpdate : `${copy.signIn} & ${copy.submitUpdate}`}
          </button>
        </form>

        {/* Community status list */}
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {copy.statusUpdates}
          </h3>
          {ratings.length === 0 ? (
            <p className="mt-1.5 text-xs text-slate-500">{copy.noUpdatesYet}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {ratings.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-semibold text-slate-200">
                      {r.authorNickname}{" "}
                      <span className="font-normal text-slate-500">
                        · {formatRelativeDate(r.createdAt, lang)}
                      </span>
                    </span>
                    <span className="font-bold text-emerald-400">
                      {r.surfaceScore}★
                    </span>
                  </div>
                  {r.statusNote && (
                    <p className="mt-1 text-slate-300">{r.statusNote}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {lightboxIdx !== null && (
        <PhotoLightbox
          photos={spot.photoUrls}
          index={lightboxIdx}
          title={spot.name}
          onChangeIndex={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </>
  );
}
