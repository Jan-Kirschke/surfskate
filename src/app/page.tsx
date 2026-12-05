"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AddSpotSheet } from "@/components/AddSpotSheet";
import { AuthModal } from "@/components/AuthModal";
import { FilterBar } from "@/components/FilterBar";
import { SpotSheet } from "@/components/SpotSheet";
import { SurfskateMap } from "@/components/SurfskateMap";
import { filterSpots } from "@/lib/geo";
import { detectBrowserLang, t } from "@/lib/i18n";
import { COLOGNE_CENTER, SEED_SHOPS, SEED_SPOTS } from "@/lib/seed-cologne";
import { fetchSpotsAndShops, getSession, signOut } from "@/lib/store";
import type { Lang, Shop, Spot, SpotFilters, UserSession } from "@/lib/types";

export default function HomePage() {
  const [lang, setLang] = useState<Lang>("de");
  const [spots, setSpots] = useState<Spot[]>(SEED_SPOTS);
  const [shops, setShops] = useState<Shop[]>(SEED_SHOPS);
  const [user, setUser] = useState<UserSession | null>(null);
  const [filters, setFilters] = useState<SpotFilters>({
    spotType: "all",
    minSurface: 1,
    rainSafeOnly: false,
    showShops: true,
  });

  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [placingMode, setPlacingMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [flyToCoords, setFlyToCoords] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    setLang(detectBrowserLang());
    getSession().then(setUser).catch(() => setUser(null));
    fetchSpotsAndShops()
      .then((res) => {
        setSpots(res.spots);
        setShops(res.shops);
      })
      .catch(() => {
        // fallback already populated with SEED_SPOTS / SEED_SHOPS
      });
  }, []);

  const visibleSpots = useMemo(() => filterSpots(spots, filters), [spots, filters]);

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

  function handleLocate() {
    if (!navigator.geolocation) {
      setFlyToCoords({ ...COLOGNE_CENTER });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setFlyToCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          zoom: 14,
        }),
      () => setFlyToCoords({ ...COLOGNE_CENTER })
    );
  }

  function handleStartAddSpot() {
    setSelectedSpot(null);
    setSelectedShop(null);
    setDraftCoords(null);
    setPlacingMode(true);
  }

  const copy = t(lang);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-950">
      <FilterBar
        lang={lang}
        filters={filters}
        user={user}
        placingMode={placingMode}
        onChangeLang={setLang}
        onChangeFilters={setFilters}
        onLocate={handleLocate}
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
        spots={visibleSpots}
        shops={shops}
        showShops={filters.showShops}
        placingMode={placingMode}
        draftCoords={draftCoords}
        flyToCoords={flyToCoords}
        onSelectSpot={handleSelectSpot}
        onSelectShop={handleSelectShop}
        onPickCoords={(coords) => {
          setPlacingMode(false);
          setDraftCoords(coords);
        }}
      />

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

      <footer className="fixed bottom-2 left-2.5 z-10 flex gap-2 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur">
        <Link href="/impressum" className="hover:text-white">
          {copy.legalImprint}
        </Link>
        <span>·</span>
        <Link href="/datenschutz" className="hover:text-white">
          {copy.legalPrivacy}
        </Link>
      </footer>
    </main>
  );
}
