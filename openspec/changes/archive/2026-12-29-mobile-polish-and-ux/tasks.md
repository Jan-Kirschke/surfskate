# Tasks

## 1. Android & iOS PWA / Capacitor Shell (`mobile-shell`)

- [x] 1.1 Generate PNG icons (`public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `public/apple-touch-icon.png`) from `public/icon.svg` and update `public/manifest.webmanifest`
- [x] 1.2 Add `appleWebApp` metadata, `apple-touch-icon`, `viewportFit: "cover"`, and `output: "export"` in `src/app/layout.tsx` and `next.config.ts`
- [x] 1.3 Add `env(safe-area-inset-*)` utility spacing in `src/app/globals.css` and apply to `FilterBar`, `SpotSheet`, `AddSpotSheet`, and `SpotListDrawer`
- [x] 1.4 Add minimal `public/sw.js` + client registration and offline spot/shop fallback indicator in `src/lib/store.ts`
- [x] 1.5 Add `src/lib/platform.ts` for iOS/Android-aware Maps deep links (`maps.apple.com` vs Google Maps) and `navigator.share` + clipboard fallback, plus `?spot=<id>` URL sync in `src/app/page.tsx`

## 2. Discovery, Search & Visual Map Polish (`spot-discovery`)

- [x] 2.1 Add search matching and distance-sorting helpers in `src/lib/geo.ts` and unit tests in `tests/geo.test.ts`
- [x] 2.2 Upgrade `SurfskateMap.tsx` pins with category icons/badges, active pin highlight ring, upward pan offset when selecting a pin, and a pulsing user-location dot
- [x] 2.3 Add compact search input + Map/List toggle to `FilterBar.tsx` and create `SpotListDrawer.tsx` sorted by distance from user/map center
- [x] 2.4 Add empty-filter pill (`0 spots — Reset filters`) in `src/app/page.tsx`

## 3. Spot Detail, Photos & Legal Menu (`spot-detail-ux`)

- [x] 3.1 Add relative timestamp formatting (`DE`/`EN`) in `src/lib/i18n.ts` and render freshness dates on `SpotSheet.tsx`
- [x] 3.2 Upgrade `SpotSheet.tsx` with drag-handle visual, backdrop dismiss, Escape key handling, Share button, and `PhotoLightbox.tsx` full-screen viewer
- [x] 3.3 Move `/impressum` and `/datenschutz` links from fixed bottom-left overlay into a clean `?` info popover in `FilterBar.tsx`

## 4. One-Handed Spot Submission (`spot-submission-ux`)

- [x] 4.1 Replace tap-to-place with a fixed center crosshair overlay + `"Confirm location"` / `"Use GPS"` floating bar in `src/app/page.tsx` and `SurfskateMap.tsx`
- [x] 4.2 Add `×` remove buttons on photo upload previews in `AddSpotSheet.tsx`
- [x] 4.3 Persist demo-mode compressed photos as compact data URLs in `src/lib/image.ts` and `src/lib/store.ts`

## 5. Verification

- [x] 5.1 Run `npm test` and `npm run build` (verifying static export `out/` succeeds cleanly)
- [x] 5.2 Manually verify responsive layout on narrow mobile viewport (`375×812` iOS & `360×800` Android) and test offline/demo photo reload
