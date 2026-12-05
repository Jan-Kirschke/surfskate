"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { COLOGNE_CENTER } from "@/lib/seed-cologne";
import type { Shop, Spot } from "@/lib/types";

interface Props {
  spots: Spot[];
  shops: Shop[];
  showShops: boolean;
  placingMode: boolean;
  draftCoords: { lat: number; lng: number } | null;
  flyToCoords: { lat: number; lng: number; zoom?: number } | null;
  onSelectSpot: (spot: Spot) => void;
  onSelectShop: (shop: Shop) => void;
  onPickCoords: (coords: { lat: number; lng: number }) => void;
}

function surfaceColor(avg: number): string {
  if (avg >= 4.5) return "#10b981"; // emerald
  if (avg >= 3.5) return "#38bdf8"; // sky
  return "#f59e0b"; // amber
}

export function SurfskateMap({
  spots,
  shops,
  showShops,
  placingMode,
  draftCoords,
  flyToCoords,
  onSelectSpot,
  onSelectShop,
  onPickCoords,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const draftMarkerRef = useRef<maplibregl.Marker | null>(null);
  const placingRef = useRef(placingMode);
  const onPickRef = useRef(onPickCoords);

  placingRef.current = placingMode;
  onPickRef.current = onPickCoords;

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

    map.on("click", (e) => {
      if (!placingRef.current) return;
      onPickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = placingMode ? "crosshair" : "";
  }, [placingMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToCoords) return;
    map.flyTo({
      center: [flyToCoords.lng, flyToCoords.lat],
      zoom: flyToCoords.zoom ?? 14,
      duration: 800,
    });
  }, [flyToCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    for (const spot of spots) {
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", spot.name);
      el.style.cssText = `
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        background: ${surfaceColor(spot.surfaceAvg)};
        border: 2.5px solid #0f172a;
        color: #0f172a;
        font-size: 11px;
        font-weight: 800;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 3px 10px rgba(0,0,0,0.45);
        cursor: pointer;
      `;
      el.textContent = spot.surfaceAvg.toFixed(1);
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
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", shop.name);
        el.style.cssText = `
          padding: 3px 7px;
          border-radius: 8px;
          background: ${shop.isPartner ? "#fbbf24" : "#1e293b"};
          border: 2px solid ${shop.isPartner ? "#0f172a" : "#fbbf24"};
          color: ${shop.isPartner ? "#0f172a" : "#fde68a"};
          font-size: 11px;
          font-weight: 700;
          box-shadow: 0 3px 10px rgba(0,0,0,0.45);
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
  }, [spots, shops, showShops, onSelectSpot, onSelectShop]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    draftMarkerRef.current?.remove();
    draftMarkerRef.current = null;

    if (draftCoords) {
      const marker = new maplibregl.Marker({ color: "#f43f5e", draggable: true })
        .setLngLat([draftCoords.lng, draftCoords.lat])
        .addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLngLat();
        onPickRef.current({ lat: pos.lat, lng: pos.lng });
      });
      draftMarkerRef.current = marker;
    }
  }, [draftCoords]);

  return <div ref={containerRef} className="h-[100dvh] w-full" />;
}
