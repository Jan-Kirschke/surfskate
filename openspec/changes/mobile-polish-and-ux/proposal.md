# Proposal

## Why

The current RollSpot MVP proves the core Cologne map, filtering, and spot submission loop, but feels like a raw web prototype on phones: it lacks iOS/Android home-screen icons and safe-area handling, offers no spot search or distance-sorted list view, uses plain indistinguishable circle pins, and leaves out high-value mobile flows like native sharing, photo zoom, and one-handed pin placement. Closing these gaps makes the app fast, visually polished, and genuinely effortless on both Android and iOS (as an installable PWA and optional Capacitor native wrapper).

## What Changes

- **Android & iOS App Shell**: Add `180x180` Apple touch icon and `192x192`/`512x512` maskable PNG icons, `viewport-fit=cover` + `appleWebApp` standalone metadata, `env(safe-area-inset-*)` spacing across floating bars and sheets, offline spot/shop caching via Service Worker / `localStorage`, and static-export (`output: "export"`) compatibility for Capacitor iOS/Android builds.
- **Discovery, Search & Visual Map Hierarchy**: Add a quick search input (spot/district/brand), a toggleable distance-sorted spot list drawer (critical when underground in parking decks or exploring a city), distinct category icons + active pin highlight on map markers, a pulsing user-location marker, and an empty-filter reset banner.
- **Mobile Bottom-Sheet & Spot Detail Polish**: Add smooth sheet transitions with drag-handle/backdrop dismiss, full-screen photo lightbox, relative freshness timestamps (`"checked 2d ago"`), platform-smart `"Open in Maps"` (`maps.apple.com` on iOS, `geo:`/Google Maps on Android/Desktop), native Web Share (`navigator.share`), and relocate legal links (`Impressum` / `Datenschutz`) into a compact info popover so they never collide with sheets.
- **One-Handed Spot Submission**: Replace tiny tap-to-place with a mobile-friendly center crosshair pan-to-place mode + GPS snap, allow removing selected upload photos before publishing, and persist demo-mode compressed photos as data URLs across reloads.

## Capabilities

### New Capabilities
- `mobile-shell`: Installable iOS/Android PWA & Capacitor-ready shell with safe-area insets, PNG icons, offline spot cache, and platform-native Maps/Share links.
- `spot-discovery`: Spot/shop search, distance-sorted list drawer, category-coded map markers with active selection and user-location indicator, and empty-state recovery.
- `spot-detail-ux`: Animated mobile bottom sheet, full-screen photo lightbox, relative freshness indicators, and unobstructed legal info access.
- `spot-submission-ux`: One-handed crosshair pin placement, removable photo previews, and persistent demo-mode image storage.

### Modified Capabilities

## Impact

- **App config & assets**: `next.config.ts`, `public/manifest.webmanifest`, `public/sw.js`, PNG icons in `public/`, `src/app/layout.tsx`, `src/app/globals.css`.
- **UI components**: `src/app/page.tsx`, `src/components/FilterBar.tsx`, `src/components/SurfskateMap.tsx`, `src/components/SpotSheet.tsx`, `src/components/AddSpotSheet.tsx`, plus lightweight `SpotListDrawer` and `PhotoLightbox` components.
- **Libraries & tests**: `src/lib/geo.ts` (distance sorting, search matching), `src/lib/i18n.ts` (new DE/EN strings, relative dates), `src/lib/image.ts` (data-URL option for demo persistence), `src/lib/platform.ts` (iOS/Android Maps URL + Web Share helpers), `tests/geo.test.ts`.
