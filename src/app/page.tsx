"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCcw, WifiOff } from "lucide-react";
import { AddSpotSheet } from "@/components/AddSpotSheet";
import { AuthModal } from "@/components/AuthModal";
import { FilterBar } from "@/components/FilterBar";
import { SpotListDrawer } from "@/components/SpotListDrawer";
import { SpotSheet } from "@/components/SpotSheet";
import { SurfskateMap } from "@/components/SurfskateMap";
import { filterShops, filterSpots } from "@/lib/geo";
import { detectBrowserLang, t } from "@/lib/i18n";
import { COLOGNE_CENTER, SEED_SHOPS, SEED_SPOTS } from "@/lib/seed-cologne";
import { fetchSpotsAndShops, getSession, signOut } from "@/lib/store";
import type { Lang, Shop, Spot, SpotFilters, UserSession } from "@/lib/types";

const DEFAULT_FILTERS: SpotFilters = {
  spotType: "all",
  minSurface: 1,
  rainSafeOnly: false,
  showShops: true,
  query: "",
};

export default function HomePage() {
  const [lang, setLang] = useState<Lang>("de");
  const [spots, setSpots] = useState<Spot[]>(SEED_SPOTS);
  const [shops, setShops] = useState<Shop[]>(SEED_SHOPS);
  const [fromCache, setFromCache] = useState(false);
  const [user, setUser] = useState<UserSession | null>(null);
  const [filters, setFilters] = useState<SpotFilters>(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");

  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [placingMode, setPlacingMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [flyToCoords, setFlyToCoords] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    setLang(detectBrowserLang());

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    getSession().then(setUser).catch(() => setUser(null));
    fetchSpotsAndShops()
      .then((res) => {
        setSpots(res.spots);
        setShops(res.shops);
        setFromCache(res.fromCache);

        const spotParam = new URLSearchParams(window.location.search).get("spot");
        if (spotParam) {
          const found = res.spots.find((s) => s.id === spotParam);
          if (found) setSelectedSpot(found);
        }
      })
      .catch(() => {
        setFromCache(true);
      });
  }, []);

  // Sync ?spot=<id> in URL for sharing without full navigation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (selectedSpot) {
      url.searchParams.set("spot", selectedSpot.id);
    } else {
      url.searchParams.delete("spot");
    }
    window.history.replaceState(null, "", url.toString());
  }, [selectedSpot]);

  const visibleSpots = useMemo(() => filterSpots(spots, filters), [spots, filters]);
  const visibleShops = useMemo(
    () => filterShops(shops, filters.query),
    [shops, filters.query]
  );

  const handleSelectSpot = useCallback((spot: Spot) => {
    setSelectedShop(null);
    setPlacingMode(false);
    setDraftCoords(null);
    setSelectedSpot(spot);
  }, []);

  const handleSelectShop = useCallback((shop: Shop) => {
    setSelectedSpot(null);
    setPlacingMode(false);
    setDraftCoords(null);
    setSelectedShop(shop);
  }, []);

  function handleLocate(forDraft = false) {
    if (!navigator.geolocation) {
      setFlyToCoords({ ...COLOGNE_CENTER });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setFlyToCoords({ ...coords, zoom: 14 });
        if (forDraft) {
          setPlacingMode(false);
          setDraftCoords(coords);
        }
      },
      () => setFlyToCoords({ ...COLOGNE_CENTER }),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function handleStartAddSpot() {
    setViewMode("map");
    setSelectedSpot(null);
    setSelectedShop(null);
    setDraftCoords(null);
    setPlacingMode(true);
  }

  const copy = t(lang);
  const origin = userLocation ?? { lat: COLOGNE_CENTER.lat, lng: COLOGNE_CENTER.lng };

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-950">
      <FilterBar
        lang={lang}
        filters={filters}
        user={user}
        placingMode={placingMode}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        onChangeLang={setLang}
        onChangeFilters={setFilters}
        onLocate={() => handleLocate(false)}
        onStartAddSpot={handleStartAddSpot}
        onCancelPlacing={() => {
          setPlacingMode(false);
          setDraftCoords(null);
        }}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={async () => {
          await signOut();
          setUser(null);
        }}
      />

      <SurfskateMap
        lang={lang}
        spots={visibleSpots}
        shops={visibleShops}
        showShops={filters.showShops}
        selectedSpotId={selectedSpot?.id ?? null}
        selectedShopId={selectedShop?.id ?? null}
        userLocation={userLocation}
        placingMode={placingMode}
        flyToCoords={flyToCoords}
        onSelectSpot={handleSelectSpot}
        onSelectShop={handleSelectShop}
        onConfirmCrosshair={(coords) => {
          setPlacingMode(false);
          setDraftCoords(coords);
        }}
        onUseGpsForPin={() => handleLocate(true)}
      />

      {viewMode === "list" && (
        <SpotListDrawer
          lang={lang}
          spots={visibleSpots}
          shops={visibleShops}
          showShops={filters.showShops}
          origin={origin}
          onSelectSpot={(spot) => {
            setViewMode("map");
            handleSelectSpot(spot);
          }}
          onSelectShop={(shop) => {
            setViewMode("map");
            handleSelectShop(shop);
          }}
        />
      )}

      {fromCache && (
        <div className="pointer-events-none fixed inset-x-0 top-36 z-20 flex justify-center px-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-slate-900/95 px-3 py-1 text-[11px] text-amber-200 shadow">
            <WifiOff className="h-3 w-3" />
            {copy.offlineBanner}
          </span>
        </div>
      )}

      {viewMode === "map" && !placingMode && visibleSpots.length === 0 && (
        <div className="fixed inset-x-0 bottom-12 z-20 flex justify-center px-4">
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/95 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur hover:bg-slate-800"
          >
            <span>{copy.noMatchingSpots}</span>
            <span className="inline-flex items-center gap-1 text-sky-400">
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.resetFilters}
            </span>
          </button>
        </div>
      )}

      <SpotSheet
        lang={lang}
        spot={selectedSpot}
        shop={selectedShop}
        user={user}
        onClose={() => {
          setSelectedSpot(null);
          setSelectedShop(null);
        }}
        onRequireAuth={() => setAuthOpen(true)}
        onSpotUpdated={(updated) => {
          setSpots((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
          setSelectedSpot(updated);
        }}
      />

      {draftCoords && (
        <AddSpotSheet
          lang={lang}
          coords={draftCoords}
          existingSpots={spots}
          user={user}
          onClose={() => setDraftCoords(null)}
          onRequireAuth={() => setAuthOpen(true)}
          onUpdateCoords={setDraftCoords}
          onSelectExisting={(spot) => {
            setDraftCoords(null);
            setSelectedSpot(spot);
            setFlyToCoords({ lat: spot.lat, lng: spot.lng, zoom: 15 });
          }}
          onCreated={(created) => {
            setSpots((prev) => [created, ...prev]);
            setDraftCoords(null);
            setSelectedSpot(created);
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          lang={lang}
          onClose={() => setAuthOpen(false)}
          onSignedIn={setUser}
        />
      )}
    </main>
  );
}
