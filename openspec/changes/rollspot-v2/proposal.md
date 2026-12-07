# RollSpot v2

## Why
The approved v1 audit found a static spot-map prototype, no working backend configuration, no continuous GPS capture and no native iOS build. RollSpot needs tour-first discovery and durable iPhone recording before it can be used outdoors or offered to local shop partners.

## What Changes
- **BREAKING** Replace single-spot discovery/submission with recorded tours; retain only curated shops. Do not silently erase legacy device or database data.
- Introduce monochrome Concrete UI, one orange accent, one search bar, filter drawer, accessible bottom-sheet navigation and selectable route lines.
- Record, pause, resume, recover and publish GPS tours with inline waypoints and optional photos; share public or link-only tours.
- Add Supabase Cloud migrations, private photo storage, moderation, ownership and account deletion.
- Package the static website with Capacitor for iPhone; add macOS GitHub Actions verification and manually triggered TestFlight delivery.
- Deploy the HTTPS website to the existing Hetzner server only after access and operator address are supplied. No new paid services without approval.

## Capabilities
### New Capabilities
- `tour-discovery`: Concrete map, route reports, search, filters, sharing and retained shops.
- `tour-recording`: Accurate, recoverable foreground/web and native background recording and publication.
- `ios-delivery`: Signed native distribution, privacy controls and secure deployment.
### Modified Capabilities
None. The previous mobile-polish change has not been archived into main specs.

## Impact
Next.js UI, domain types, storage/auth, old spot fixtures/tests, SQL migrations and storage policies, static hosting config, Capacitor/iOS source and GitHub workflows. Next.js and build-time dependencies are updated to patched releases. Monetization, route planning, push, weather and offline tile downloads are not included.
