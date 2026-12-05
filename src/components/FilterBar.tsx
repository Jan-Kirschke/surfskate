"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CloudRain,
  HelpCircle,
  List,
  LocateFixed,
  LogOut,
  Map as MapIcon,
  Plus,
  Search,
  Store,
  User,
  X,
} from "lucide-react";
import { t } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { Lang, SpotFilters, SpotType, UserSession } from "@/lib/types";

interface Props {
  lang: Lang;
  filters: SpotFilters;
  user: UserSession | null;
  placingMode: boolean;
  viewMode: "map" | "list";
  onChangeViewMode: (mode: "map" | "list") => void;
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
  viewMode,
  onChangeViewMode,
  onChangeLang,
  onChangeFilters,
  onLocate,
  onStartAddSpot,
  onCancelPlacing,
  onOpenAuth,
  onSignOut,
}: Props) {
  const copy = t(lang);
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2">
      <div className="pointer-events-auto relative z-30 flex items-center justify-between gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-2 shadow-lg backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex items-center gap-1 whitespace-nowrap text-sm font-bold tracking-tight text-white">
            <span aria-hidden="true">🌊</span>
            <span>{copy.appName}</span>
          </span>
          <span className="hidden rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-sky-300 sm:inline">
            Köln
          </span>
          {!isSupabaseConfigured && (
            <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300 md:inline">
              Demo
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeLang(lang === "de" ? "en" : "de")}
            className="rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
          >
            {lang.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            title={copy.infoLabel}
            aria-label={copy.infoLabel}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onLocate}
            title={copy.locateMe}
            aria-label={copy.locateMe}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
          >
            <LocateFixed className="h-3.5 w-3.5" />
          </button>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={copy.signOut}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              <span className="max-w-[54px] truncate">{user.nickname}</span>
              <LogOut className="h-3 w-3 text-slate-400" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label={copy.signIn}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 sm:px-2 sm:py-1"
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copy.signIn}</span>
            </button>
          )}

          {placingMode ? (
            <button
              type="button"
              onClick={onCancelPlacing}
              className="whitespace-nowrap rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
            >
              {copy.cancel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartAddSpot}
              className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.addSpot.replace("+ ", "")}</span>
            </button>
          )}
        </div>

        {infoOpen && (
          <div className="absolute right-0 top-full z-30 mt-1.5 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs text-slate-300 shadow-xl backdrop-blur">
            <Link href="/impressum" className="hover:text-white hover:underline">
              {copy.legalImprint}
            </Link>
            <span className="text-slate-600">·</span>
            <Link href="/datenschutz" className="hover:text-white hover:underline">
              {copy.legalPrivacy}
            </Link>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              aria-label={copy.close}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Search + Map/List Toggle */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
            placeholder={copy.searchPlaceholder}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-1.5 pl-8 pr-7 text-xs text-white placeholder:text-slate-400 shadow backdrop-blur-md outline-none focus:border-sky-400"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, query: "" })}
              aria-label={copy.close}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onChangeViewMode(viewMode === "map" ? "list" : "map")}
          className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-100 shadow backdrop-blur-md hover:bg-slate-800"
        >
          {viewMode === "map" ? (
            <>
              <List className="h-3.5 w-3.5 text-sky-400" />
              <span>{copy.listView}</span>
            </>
          ) : (
            <>
              <MapIcon className="h-3.5 w-3.5 text-sky-400" />
              <span>{copy.mapView}</span>
            </>
          )}
        </button>
      </div>

      {/* 4-control Filter Bar */}
      <div className="pointer-events-auto no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <select
          aria-label={copy.spotType}
          value={filters.spotType}
          onChange={(e) =>
            onChangeFilters({
              ...filters,
              spotType: e.target.value as SpotFilters["spotType"],
            })
          }
          className="w-[100px] shrink-0 truncate rounded-xl border border-slate-700/80 bg-slate-900/90 px-2 py-1.5 text-[11px] font-medium text-slate-100 shadow backdrop-blur-md outline-none"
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
          className="shrink-0 rounded-xl border border-slate-700/80 bg-slate-900/90 px-1.5 py-1.5 text-[11px] font-medium text-slate-100 shadow backdrop-blur-md outline-none"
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
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium shadow backdrop-blur-md transition ${
            filters.rainSafeOnly
              ? "border-sky-400 bg-sky-950/95 text-sky-200"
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
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium shadow backdrop-blur-md transition ${
            filters.showShops
              ? "border-amber-400 bg-amber-950/95 text-amber-200"
              : "border-slate-700/80 bg-slate-900/90 text-slate-200"
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          <span>{copy.shops}</span>
        </button>
      </div>
    </header>
  );
}
