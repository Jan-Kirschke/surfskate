# Tasks

## 1. Approved baseline
- [x] 1.1 Complete preflight and obtain explicit user approval; verify conversation and audit findings.
- [x] 1.2 Record scope, architecture and capability contracts; verify strict OpenSpec validation.

## Verification status
Shell permission was restored and obsolete spot components were removed. The current web implementation passes unit tests, typecheck, production export and mobile browser tests with simulated GPS. Supabase live credentials are not configured. Nothing has been deployed; cloud/native and real-device checks remain separate gates.

## 2. Domain and persistence
- [x] 2.1 Implement tested GPS lifecycle, quality filters, segment simplification and GPX/GeoJSON export; run unit tests (12/12 passed).
- [ ] 2.2 Implement durable browser recording and recoverable publication; verify storage failure and retry tests.
- [ ] 2.3 Add ownership/visibility SQL, private photos, moderation and account deletion; run database/security checks.

## 3. Concrete web application
- [x] 3.1 Replace spot UI with route layers, report, search/filter, retained shops and bottom sheet; verify mobile browser checks (6 scenarios, 18/18 repeated runs passed).
- [ ] 3.2 Implement recording, quick pins, photos, publication and sharing; verify recording/publication smoke tests.
- [ ] 3.3 Fix build/type/runtime issues, auth callbacks and offline shell; run tests, typecheck, audit and export.

## 4. Native iOS and delivery
- [ ] 4.1 Add Capacitor shell, native durable tracking, permissions, safe areas and deep links; verify unsigned simulator CI build.
- [ ] 4.2 Add secure CI/TestFlight and static Hetzner deployment configuration; validate workflows and release checks.
- [ ] 4.3 Configure live Supabase project, redirects, email delivery and private storage; verify owner/public/link-only access end to end.
- [ ] 4.4 Obtain full operator address and configure HTTPS/domain; verify legal pages and web deployment.
- [ ] 4.5 Configure signing, upload to TestFlight and install on iPhone 13; verify actual installation.
- [ ] 4.6 Complete outdoor, pause/resume, locked-screen, offline/recovery and share-link tests on the iPhone; record results.

## Workflow follow-up
- Archive the change only when actual release checks are completed; never mark credential-dependent checks done from source inspection alone.
