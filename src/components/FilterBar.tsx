"use client";

import { CloudRain, LocateFixed, LogOut, Plus, Store, User } from "lucide-react";
import { t } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { Lang, SpotFilters, SpotType, UserSession } from "@/lib/types";

interface Props {
  lang: Lang;
  filters: SpotFilters;
  user: UserSession | null;
  placingMode: boolean;
  onChangeLang: (lang: Lang) => void;
  onChangeFilters: (next: SpotFilters) => void;
  onLocate: () => void;
  onStartAddSpot: () => void;
  onCancelPlacing: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

const SPOT_TYPES: SpotType[] = ["flatground", "bank", "pumptrack", "skatepark"];

export function FilterBar({
  lang,
  filters,
  user,
  placingMode,
  onChangeLang,
  onChangeFilters,
  onLocate,
  onStartAddSpot,
  onCancelPlacing,
  onOpenAuth,
  onSignOut,
}: Props) {
  const copy = t(lang);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-3">
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-white">
            🌊 {copy.appName}
          </span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-sky-300">
            Köln
          </span>
          {!isSupabaseConfigured && (
            <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300 md:inline">
              Demo
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeLang(lang === "de" ? "en" : "de")}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {lang.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onLocate}
            title={copy.locateMe}
            aria-label={copy.locateMe}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
          >
            <LocateFixed className="h-4 w-4" />
          </button>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={copy.signOut}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              <span className="max-w-[80px] truncate">{user.nickname}</span>
              <LogOut className="h-3.5 w-3.5 text-slate-400" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <User className="h-3.5 w-3.5" />
              <span>{copy.signIn}</span>
            </button>
          )}

          {placingMode ? (
            <button
              type="button"
              onClick={onCancelPlacing}
              className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
            >
              {copy.cancel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartAddSpot}
              className="flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.addSpot.replace("+ ", "")}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-control Filter Bar */}
      <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <select
          aria-label={copy.spotType}
          value={filters.spotType}
          onChange={(e) =>
            onChangeFilters({
              ...filters,
              spotType: e.target.value as SpotFilters["spotType"],
            })
          }
          className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-100 shadow backdrop-blur-md outline-none"
        >
          <option value="all">{copy.allTypes}</option>
          {SPOT_TYPES.map((type) => (
            <option key={type} value={type}>
              {copy.spotTypes[type]}
            </option>
          ))}
        </select>

        <select
          aria-label={copy.minSurface}
          value={filters.minSurface}
          onChange={(e) =>
            onChangeFilters({ ...filters, minSurface: Number(e.target.value) })
          }
          className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-100 shadow backdrop-blur-md outline-none"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {copy.minSurface} {n}★
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() =>
            onChangeFilters({ ...filters, rainSafeOnly: !filters.rainSafeOnly })
          }
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium shadow backdrop-blur-md transition ${
            filters.rainSafeOnly
              ? "border-sky-400 bg-sky-500/20 text-sky-200"
              : "border-slate-700/80 bg-slate-900/90 text-slate-200"
          }`}
        >
          <CloudRain className="h-3.5 w-3.5" />
          <span>{copy.rainSafe}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeFilters({ ...filters, showShops: !filters.showShops })
          }
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium shadow backdrop-blur-md transition ${
            filters.showShops
              ? "border-amber-400 bg-amber-500/20 text-amber-200"
              : "border-slate-700/80 bg-slate-900/90 text-slate-200"
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          <span>{copy.shops}</span>
        </button>
      </div>

      {placingMode && (
        <div className="pointer-events-auto mx-auto rounded-xl border border-sky-400/50 bg-slate-900/95 px-3 py-1.5 text-xs font-medium text-sky-200 shadow-lg">
          {copy.tapMapToPlace}
        </div>
      )}
    </header>
  );
}
