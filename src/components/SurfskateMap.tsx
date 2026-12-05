"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { Check, Crosshair, LocateFixed } from "lucide-react";
import { t } from "@/lib/i18n";
import { COLOGNE_CENTER } from "@/lib/seed-cologne";
import type { Lang, Shop, Spot, SpotType } from "@/lib/types";

interface Props {
  lang: Lang;
  spots: Spot[];
  shops: Shop[];
  showShops: boolean;
  selectedSpotId: string | null;
  selectedShopId: string | null;
  userLocation: { lat: number; lng: number } | null;
  placingMode: boolean;
  flyToCoords: { lat: number; lng: number; zoom?: number } | null;
  onSelectSpot: (spot: Spot) => void;
  onSelectShop: (shop: Shop) => void;
  onConfirmCrosshair: (coords: { lat: number; lng: number }) => void;
  onUseGpsForPin: () => void;
}

function surfaceColor(avg: number): string {
  if (avg >= 4.5) return "#10b981"; // emerald
  if (avg >= 3.5) return "#38bdf8"; // sky
  return "#f59e0b"; // amber
}

function spotGlyph(type: SpotType): string {
  switch (type) {
    case "pumptrack":
      return "〰";
    case "skatepark":
      return "◡";
    case "bank":
      return "◢";
    case "flatground":
      return "▬";
  }
}

export function SurfskateMap({
  lang,
  spots,
  shops,
  showShops,
  selectedSpotId,
  selectedShopId,
  userLocation,
  placingMode,
  flyToCoords,
  onSelectSpot,
  onSelectShop,
  onConfirmCrosshair,
  onUseGpsForPin,
}: Props) {
  const copy = t(lang);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [COLOGNE_CENTER.lng, COLOGNE_CENTER.lat],
      zoom: COLOGNE_CENTER.zoom,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToCoords) return;
    map.flyTo({
      center: [flyToCoords.lng, flyToCoords.lat],
      zoom: flyToCoords.zoom ?? 14,
      duration: 750,
    });
  }, [flyToCoords]);

  // Smoothly pan selected pin above bottom sheet on mobile
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const target =
      spots.find((s) => s.id === selectedSpotId) ??
      shops.find((s) => s.id === selectedShopId);
    if (!target) return;

    map.easeTo({
      center: [target.lng, target.lat],
      offset: [0, -110],
      duration: 450,
    });
  }, [selectedSpotId, selectedShopId, spots, shops]);

  // Pulsing live user-location dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userLocation) return;
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;width:20px;height:20px;";
    wrap.innerHTML = `
      <span style="position:absolute;inset:0;border-radius:9999px;background:#38bdf8;animation:pulse-ring 1.8s infinite ease-out;"></span>
      <span style="position:absolute;inset:3px;border-radius:9999px;background:#0ea5e9;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></span>
    `;
    userMarkerRef.current = new maplibregl.Marker({ element: wrap })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map);
  }, [userLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    for (const spot of spots) {
      const isSelected = spot.id === selectedSpotId;
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", spot.name);
      el.style.cssText = `
        height: ${isSelected ? "34px" : "28px"};
        padding: 0 7px;
        border-radius: 9999px;
        background: ${surfaceColor(spot.surfaceAvg)};
        border: ${isSelected ? "3px solid #ffffff" : spot.rainSafe ? "2.5px solid #0284c7" : "2px solid #0f172a"};
        color: #0f172a;
        font-size: 11px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 3px;
        box-shadow: ${isSelected ? "0 0 0 4px rgba(56,189,248,0.45), 0 6px 14px rgba(0,0,0,0.5)" : "0 3px 10px rgba(0,0,0,0.45)"};
        cursor: pointer;
        z-index: ${isSelected ? 10 : 1};
        white-space: nowrap;
      `;
      el.textContent = `${spot.rainSafe ? "☂" : spotGlyph(spot.spotType)} ${spot.surfaceAvg.toFixed(1)}`;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectSpot(spot);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([spot.lng, spot.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }

    if (showShops) {
      for (const shop of shops) {
        const isSelected = shop.id === selectedShopId;
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", shop.name);
        el.style.cssText = `
          padding: 4px 8px;
          border-radius: 10px;
          background: ${shop.isPartner ? "#fbbf24" : "#1e293b"};
          border: 2px solid ${isSelected ? "#ffffff" : shop.isPartner ? "#0f172a" : "#fbbf24"};
          color: ${shop.isPartner ? "#0f172a" : "#fde68a"};
          font-size: 11px;
          font-weight: 700;
          box-shadow: ${isSelected ? "0 0 0 4px rgba(251,191,36,0.45)" : "0 3px 10px rgba(0,0,0,0.45)"};
          cursor: pointer;
          white-space: nowrap;
        `;
        el.textContent = shop.isPartner ? "★ Shop" : "Shop";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectShop(shop);
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([shop.lng, shop.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }
  }, [spots, shops, showShops, selectedSpotId, selectedShopId, onSelectSpot, onSelectShop]);

  function handleConfirmCenter() {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    onConfirmCrosshair({ lat: center.lat, lng: center.lng });
  }

  return (
    <div className="relative h-[100dvh] w-full">
      <div ref={containerRef} className="h-full w-full" />

      {placingMode && (
        <>
          <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="rounded-full bg-rose-500 p-2 text-white shadow-xl ring-4 ring-rose-500/30">
                <Crosshair className="h-6 w-6" />
              </div>
              <span className="mt-2 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-medium text-slate-100 shadow">
                {copy.moveMapCrosshair}
              </span>
            </div>
          </div>

          <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 flex justify-center px-3">
            <div className="flex w-full max-w-sm gap-2 rounded-2xl border border-slate-700 bg-slate-900/95 p-2.5 shadow-2xl backdrop-blur">
              <button
                type="button"
                onClick={onUseGpsForPin}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-sky-300 hover:bg-slate-700"
              >
                <LocateFixed className="h-4 w-4" />
                <span>{copy.useMyGps}</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmCenter}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
              >
                <Check className="h-4 w-4" />
                <span>{copy.confirmLocation}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
