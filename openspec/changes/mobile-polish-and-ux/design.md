# Design

## Context

RollSpot currently runs as a Next.js 15 App Router client-heavy PWA centered on Cologne (`src/app/page.tsx`) backed by MapLibre GL (`SurfskateMap.tsx`) and either Supabase (PostGIS + Storage) or local demo state (`src/lib/store.ts`). To make it feel great on Android and iOS—both as an installable PWA and as a future Capacitor native app—we need mobile ergonomics, visual hierarchy, and native shell polish without adding backend complexity or bloating the UI.

## Goals / Non-Goals

**Goals:**
- First-class iOS Safari & Android Chrome PWA install experience (PNG icons, safe-area insets, standalone viewport).
- Static-export readiness (`output: "export"`) so `npx cap add ios && npx cap add android` works out of the box if Play Store / App Store wrapping is desired.
- Fast one-handed spot discovery (search, distance-sorted list view, clear pin iconography, active pin panning, empty-filter reset).
- Effortless spot submission (pan-under-crosshair placement, photo removal, persistent demo photos) and native Share / Maps links.

**Non-Goals:**
- No native Capacitor Xcode/Android Studio project folders committed yet (keep the Next.js repo clean and export-ready; Capacitor CLI can wrap `out/` when needed).
- No map marker clustering library unless marker count exceeds ~100 in a single viewport; keep MapLibre DOM markers fast and crisp for the current scale.
- No push notifications or background GPS tracking.

## Decisions

1. **Static Export (`output: "export"`) + Client Data Fetching**:
   - *Choice*: Enable `output: "export"` in `next.config.ts` (since `images.unoptimized: true` is already set and all routes `/`, `/impressum`, `/datenschutz` are static).
   - *Rationale*: Works identically on Vercel/Netlify static hosting, as a PWA, and inside Capacitor WebViews on iOS/Android with zero Node server required.
2. **Pan-Under-Crosshair Pin Placement**:
   - *Choice*: Clicking `+ Spot` renders a fixed center crosshair overlay + bottom floating `"Confirm location"` / `"Use GPS"` bar instead of requiring a tiny single-tap on moving map tiles.
   - *Rationale*: Far easier with one thumb on phones and avoids accidental clicks on existing spot markers.
3. **Lightweight Service Worker (`public/sw.js`)**:
   - *Choice*: Hand-written minimal network-first shell cache (`~35 lines`) rather than adding `next-pwa` / Workbox webpack plugins that frequently conflict with Next 15 Turbopack/App Router.
   - *Rationale*: Zero new build dependencies, predictable cache invalidation, and fulfills PWA installability + offline shell criteria.
4. **URL Deep-Linking (`?spot=<id>`)**:
   - *Choice*: Read/sync selected spot ID via `URLSearchParams` so the native Share button sends a real link that opens straight to that spot on another rider's phone.
   - *Rationale*: Essential for sharing spots in WhatsApp surfskate groups without adding dynamic Next.js server routes.
5. **PNG Icon Generation**:
   - *Choice*: Generate `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, and `apple-touch-icon.png` directly from `public/icon.svg` during implementation so every OS receives real PNG assets.

## Risks / Trade-offs

- **Service Worker + Static Map Tiles**: Caching external OpenFreeMap vector tiles aggressively can hit browser storage quotas on iOS (~50MB Safari limit). *Mitigation*: Cache only app shell assets in `sw.js` and rely on `localStorage` for spots/shops JSON so the list view always works offline even if map tiles don't load.
- **Data URLs in Demo Mode `localStorage`**: Storing full-res images in `localStorage` would exceed the 5MB limit. *Mitigation*: Downscale demo-mode images more compactly (e.g., max `800px`, `0.7` WebP quality) while keeping `1200px` `Blob` uploads for Supabase Storage.
- **Map Keyboard Avoidance on iOS Safari**: Fixed `100dvh` layouts can jump when the iOS virtual keyboard opens inside `AddSpotSheet` or `SpotSheet`. *Mitigation*: Use `max-h-[85dvh] overflow-y-auto` inside sheets and `overscroll-behavior: contain` so sheet scrolling stays isolated from the map canvas.
