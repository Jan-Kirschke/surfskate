# Design

## Context
See proposal.md. The repository is a small static Next.js application with MapLibre and optional direct Supabase access. The developer works on Windows; iOS compilation must run on GitHub macOS. The user approved Supabase Cloud, TestFlight, orange Concrete styling, shops-only migration and no new paid services without approval.

## Goals / Non-Goals
Goals: keep the existing web stack, retain recordings through network loss/relaunch, enforce visibility at the database and photo layers, and deliver a reproducible native build.
Non-goals: automatic routing, voice guidance, snapping recordings to roads, monetization, push, weather, full offline maps or guaranteed tracking after a user force-quits iOS.

## Decisions
1. Keep static export and query-based tour links. Native and web share the same HTTPS origin. Fragment-held link tokens avoid leaking secrets into web-server URLs and referrers. Deep-link initialization runs before URL synchronization.
2. Use a single recording interface with a browser implementation and a native iOS implementation. Native Core Location writes every accepted fix to a local append-only journal independently of the WebView. Browser recordings use IndexedDB. Persistence failures stop acquisition and surface an error rather than claim success.
3. Native Core Location is a small local Capacitor plugin, avoiding an extra paid tracking dependency and WebView-only persistence. The native source must compile in CI and be tested on the real device before reliability is claimed. Background updates run only during an explicitly started recording.
4. Store unsimplified timestamped fixes privately on-device, preserve pause/gap segments, and simplify each segment separately at publication. Reject stale, inaccurate, duplicate and implausible fixes. Compute distance without connecting paused sections. No fabricated route seed data.
5. Store published tour metadata, validated GeoJSON and waypoints in Postgres; private storage for images. Public RLS exposes only public tours; owners see their own. Link-only retrieval uses a narrowly scoped token-checking function. A Supabase Edge Function validates access and signs only referenced photo objects. Reports and blocks are protected per user; account deletion requires authenticated server-side authorization.
6. Existing shops are retained, but seed partner badges are removed unless a real partnership is confirmed. Legacy spot tables/device keys are not destructively deleted by deployment.
7. Static Caddy hosting on Hetzner; keep TLS automatic, immutable hashed assets and no-cache entry documents. Disable web service workers in the native wrapper and in development. No Node runtime is required on Hetzner.

## Risks / Trade-offs
- iOS may terminate recording after force-quit, permission changes or resource pressure -> preserve journal and show recoverable state, never promise uninterrupted tracking.
- Browser suspension prevents reliable locked-screen capture -> label web recordings foreground-only.
- Supabase Free has quotas/inactivity pauses -> expose backend errors, retain local recordings, do not auto-upgrade.
- A link-only URL can be forwarded -> describe this in the publish UI; do not treat it as confidential sharing.
- Credentials and full operator address are not yet supplied -> prepare workflows/config; leave live deployment and TestFlight acceptance unchecked until performed.

## Migration Plan
Apply the additive v2 migration to the new EU Supabase project. Preserve existing shops when tables already exist; do not run the legacy v1 seed. Configure auth redirects, SMTP, Edge Functions and secrets. Build and verify the website, unsigned simulator app and tests. Configure native signing, deploy to HTTPS, verify share-link/photo isolation and run an iPhone 13 outdoor/locked-screen test before public release. Rollback restores the previous web build without dropping user data.
