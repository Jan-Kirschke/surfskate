"use client";

import { CloudRain, Lightbulb, Star, Store } from "lucide-react";
import { formatDistance, sortByDistance } from "@/lib/geo";
import { t } from "@/lib/i18n";
import type { Lang, Shop, Spot } from "@/lib/types";

interface Props {
  lang: Lang;
  spots: Spot[];
  shops: Shop[];
  showShops: boolean;
  origin: { lat: number; lng: number };
  onSelectSpot: (spot: Spot) => void;
  onSelectShop: (shop: Shop) => void;
}

export function SpotListDrawer({
  lang,
  spots,
  shops,
  showShops,
  origin,
  onSelectSpot,
  onSelectShop,
}: Props) {
  const copy = t(lang);
  const sortedSpots = sortByDistance(spots, origin);
  const sortedShops = showShops ? sortByDistance(shops, origin) : [];

  return (
    <section className="safe-bottom fixed inset-0 z-10 overflow-y-auto bg-slate-950 px-3 pb-10 pt-40 sm:pt-36">
      <div className="mx-auto max-w-xl space-y-5">
        <div>
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {copy.spotsHeading} ({sortedSpots.length})
          </h2>
          {sortedSpots.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-400">
              {copy.noMatchingSpots}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {sortedSpots.map(({ item: spot, distanceMeters }) => (
                <li key={spot.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSpot(spot)}
                    className="flex w-full items-start justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 text-left transition hover:border-slate-700 active:scale-[0.99]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                          <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                          {spot.surfaceAvg.toFixed(1)}
                        </span>
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                          {copy.spotTypes[spot.spotType]}
                        </span>
                        {spot.rainSafe && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-300">
                            <CloudRain className="h-3 w-3" />
                            {copy.rainSafe}
                          </span>
                        )}
                        {spot.litNight && (
                          <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                        )}
                      </div>
                      <h3 className="mt-1.5 truncate text-sm font-semibold text-white">
                        {spot.name}
                      </h3>
                      {spot.note && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                          {spot.note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">
                      {formatDistance(distanceMeters)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {showShops && sortedShops.length > 0 && (
          <div>
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-amber-300/90">
              {copy.shopsHeading} ({sortedShops.length})
            </h2>
            <ul className="mt-2 space-y-2">
              {sortedShops.map(({ item: shop, distanceMeters }) => (
                <li key={shop.id}>
                  <button
                    type="button"
                    onClick={() => onSelectShop(shop)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 text-left transition hover:border-amber-500/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Store className="h-3.5 w-3.5 text-amber-400" />
                        <span className="truncate text-sm font-semibold text-white">
                          {shop.name}
                        </span>
                        {shop.isPartner && (
                          <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                            {copy.partnerBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {shop.brands.join(", ")}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">
                      {formatDistance(distanceMeters)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
