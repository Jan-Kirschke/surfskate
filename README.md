# Surfskate

Tour-first surfskate discovery and GPS recording. Concrete UI, MapLibre/OpenFreeMap, static Next.js website, Supabase Cloud and a Capacitor iOS application. Only the curated Cologne shops are seeded; routes must be recorded, not invented from old spots.

## App name and upgrade compatibility

The product is **Surfskate** (previously RollSpot): web/PWA titles, native display names and permission text, the supplied surfskate illustration as app icon and launch-screen logo, share text, consent and legal text, and GPX/GeoJSON export names use the new brand.

The existing bundle ID `de.jankirschke.rollspot`, auth scheme `rollspot://auth`, configured `rollspot.jankirschke.de` URLs, IndexedDB `rollspot-v2`, language key, native `RollSpot` journal folder, bridge/Swift package names and signed provisioning files intentionally remain stable. This is an update of the same installed app, not a second app or a data migration. New shell caches use `surfskate-shell-v3` and clean up obsolete app-shell caches only. The App Store Connect display name requires the separate owner-side change documented in [deploy/README.md](deploy/README.md); changing DNS/hosting URLs is a separate coordinated rollout, not a blind text replacement.

## Local development

Node 22 or later:

```bash
npm ci
npm run dev -- --hostname 0.0.0.0
npm test
npm run typecheck
npm run build
npm run start
npx playwright install --with-deps chromium webkit
npm run test:e2e
```

The preview server binds to `127.0.0.1:3000`; `HOST=0.0.0.0` exposes it to the LAN. GPS, clipboard and service workers need HTTPS (localhost is the browser exception). LAN HTTP is not an end-to-end phone test.

Copy `.env.local.example` to `.env.local`. Set the public Supabase URL and publishable/anon key. **Never place a service-role key, Apple private key or SSH key in `NEXT_PUBLIC_*`, source control or chat.** Without backend configuration, routes can be recorded and saved on-device but cannot be shared online. Browser recording is foreground-only; use the native app for locked-screen capture.

## Responsive layout

The shared CSS adapts the map, toolbar, list, recording controls and dialogs to the available space. Narrow screens use bottom sheets; from 740 CSS pixels dialogs sit at the side. Safe-area insets protect controls from notches and the home indicator. Forms wrap and scroll instead of shrinking touch targets. Dialogs follow the visual viewport when the on-screen keyboard opens; a ResizeObserver keeps the map canvas aligned with its container.

`tests/browser/mobile.spec.ts` covers 280–1440 CSS pixels, portrait/landscape, window resizing and a simulated keyboard viewport in Chromium and WebKit. Desktop browser emulation does not replace checking a real iPhone keyboard, safe areas or native GPS. See [TEST-CHECKLIST.md](TEST-CHECKLIST.md).

## Implementation and verification status

See `openspec/changes/rollspot-v2/` for the approved contracts and the actual unchecked acceptance tasks. Source files and workflow definitions are not evidence of a successful cloud deployment or real iPhone test. The complete web build, browser suite, native compilation and live backend checks must pass before release.

The first TestFlight workflow succeeded on merged `main` (`975bf83`, build 1, [run 48176717510](https://github.com/Jan-Kirschke/surfskate/actions/runs/48176717510)); Jan confirmed installation and reported map/layout defects. Follow-up fixes and their test evidence are tracked in `openspec/changes/iphone-map-and-form-fixes/`. This is not a public launch or completed outdoor acceptance.

The obsolete v1 spot components have been removed. Legacy database tables and browser keys are deliberately not silently dropped. Browser tests exercise real IndexedDB and a controlled GPS hardware fixture; they do not prove physical GPS or iOS background reliability.

## Supabase setup

1. Create a new EU-region project and enter its public configuration locally.
2. Apply **only** `supabase/migrations/20261207000000_rollspot_v2.sql` (CLI migrations or SQL Editor). `supabase/schema.sql` is the historical v1 schema, not the v2 installation path.
3. Set Auth Site URL to `https://rollspot.jankirschke.de`. Allow redirects to that URL and `rollspot://auth`, plus localhost for development. Keep email confirmation enabled and anonymous sign-up disabled.
4. Configure your own SMTP provider for real users. Supabase's default email delivery has restrictive recipient/rate limits; creating a project does not configure production email.
5. Deploy `tour-access` and `account-actions`. They explicitly validate access/identity; public tour access is intentionally callable without an account. Their platform `SUPABASE_*` server secrets remain server-side.
6. Confirm `tour-photos` is **private**, WebP-only, maximum 2 MB. Link-only photos are available only after token verification through short-lived signed URLs.
7. Moderation is in Supabase Studio: `tour_reports`, tours and contributors. No shop is a paid partner unless actually agreed. Verify original shop addresses/brands before a public launch.

For local security tests with Docker and the Supabase CLI:

```bash
supabase start --exclude studio,imgproxy,analytics,vector,edge-runtime,supavisor
supabase test db
```

The SQL tests use distinct owner, anonymous and other-user identities. They are separate from live Storage/Edge Function end-to-end checks.

## Recording durability

Web: IndexedDB before updating UI; storage failures stop/pause capture with an error. Reopened browser sessions require explicit resume. iOS: `ios/TrackingCore` writes an append-only, synchronized local journal under Application Support, protected for access after first device unlock and excluded from backup. Only then is a WebView notification sent. Tests cover filter quality, pause boundaries, recovery and an interrupted final append.

Do not promise recording after force-quit, revoked permissions or iOS termination. A recovered interrupted recording is paused. Raw GPS data stays local; explicit publication uploads simplified segments. Long GPS gaps and pauses never become false connecting lines. Live maps themselves are not offline packages.

## iOS build

```bash
npm run ios:sync
# On macOS:
swift test --package-path ios/TrackingCore
xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

Bundle ID: `de.jankirschke.rollspot`. The local Core Location plugin is registered by `RollSpotViewController`. Keep the native source, local Swift package and Xcode package reference committed. `cap sync` may regenerate `CapApp-SPM`, not the app's custom package reference. Background location is enabled only during an explicitly started recording; Always permission is not requested indiscriminately.

`Verify Surfskate` runs web/browser checks, database security tests and an unsigned simulator build on GitHub Actions. Standard public-repository runners require no new paid service. A failed CI build is a blocker, not a TestFlight release.

## TestFlight and live website

Follow [deploy/README.md](deploy/README.md). Workflows run manually from `main`, after green CI and an approved merge. They do not automatically buy services or install/replace the server's reverse proxy. Complete operator details and Apple Team ID are required by `npm run release:check` before either public release.

## Manual iPhone 13 acceptance

- Install the processed TestFlight build and grant precise location while using the app.
- Record at least 10 minutes outdoors; lock the screen for several minutes and switch apps.
- Pause, travel elsewhere, resume: no connecting line or pause distance.
- Drop highlights and attach photos while stopped; stop/publish after losing/recovering internet.
- Relaunch after interruption and recover; test denied/revoked location and storage failures.
- Open public and link-only links on another device/account; invalid/missing tokens must not expose route or photos.
- Verify GPX segments, account/tour deletion, report/block flows and local data retention.
- Check notch/home indicator, keyboard, VoiceOver and map attribution. Record actual test results in OpenSpec tasks before marking delivery done.

No routing engine, spoken directions, monetization, weather, push or full offline tile downloads are included.
