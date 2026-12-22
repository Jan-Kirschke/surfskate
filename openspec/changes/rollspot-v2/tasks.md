# Tasks

## 1. Approved baseline
- [x] 1.1 Complete preflight and obtain explicit user approval; verify conversation and audit findings.
- [x] 1.2 Record scope, architecture and capability contracts; verify strict OpenSpec validation.

## Verification status
The web implementation passes 14 unit tests (including web/native auth redirect regressions), typecheck and production export. The latest mobile browser run passed 6/6 scenarios with simulated GPS; earlier repeated runs passed 18/18. GitHub CI passed web, database, Edge Functions and the unsigned iOS simulator build, including the native short-write recovery regression. A later SwiftPM fetch failure passed on an unchanged rerun; no app-code or CI workaround was added.

The connected Supabase cloud project now has migration `20261207000000` applied and registered, both Edge Functions active, five retained shops, no tours, and the verified private WebP/2 MB photo bucket. The user configured Auth URLs in the Dashboard; the production default, local callbacks and native iOS callback were verified through the Management API without broadening the token's permissions. The local preview and connected login form were checked without sending email. Jan confirmed successful Magic Link sign-in after the same-browser test: browser mail delivery/authentication is user-confirmed, not independently session-inspected or verified on native iOS. Custom SMTP is absent. Five anonymous live API smoke checks passed: five shops (200), empty catalogue (200), unknown tour (404), invalid tour ID (400), and unauthenticated account deletion refused (401). Authenticated publication, valid bearer links, signed photos, cross-account isolation and authorized deletion remain unverified live. The first signed TestFlight workflow later succeeded on merged `main` (`975bf83`, build 1, run `48176717510`), and Jan confirmed installation/use. His gray-map/layout reports are addressed separately in `../iphone-map-and-form-fixes/`. Website deployment and full real-device acceptance remain open.

Apple signing preparation: the local Team ID format and release preflight passed; the association file was generated locally but is not deployed. Four public GitHub build variables are configured and read back. An encrypted local RSA-2048 private key/password and public CSR are Git-ignored; the CSR self-signature and matching public key were verified. The issued Apple Distribution certificate (`.signing/distribution.cer`) now matches the Team ID and private key; code-signing usage, validity, expected Apple distribution markers and Apple CA chain signatures/dates were checked. A local AES-256/SHA-256 PKCS#12 bundle was exported and its certificate/key readback verified. Generic OpenSSL policy verification does not understand Apple's critical purpose markers; independent Apple trust/revocation checks remain open; macOS import/signing subsequently succeeded in the first TestFlight workflow. The downloaded `.signing/RollSpot_App_Store.mobileprovision` confirms team, exact App ID, certificate, current validity through 2027-12-08, App Store/TestFlight type and a compatible Associated Domains allowlist; twelve negative content checks and tamper controls passed. Outer and nested DER CMS signatures were verified against their distinct Apple Root CA / Apple Root CA - G3 chains and expected profile-signer identities; the G3 anchor matches Apple's official HTTPS PKI download. Native DER-policy validation and revocation checks remain open. The App Store Connect record/key were verified with a read-only HTTP 200 lookup (RollSpot, exact bundle ID, de-DE, rollspot-ios); JWT query scoping was corrected without a key-role change. Jan manually populated all seven secrets in the protected `testflight` environment; only names/timestamps were read back, not values. Deployment is restricted to branch `main` with Jan as required manual reviewer; own-run review is enabled for the sole maintainer. The branch was subsequently merged by Jan via PR #1. The first manual TestFlight workflow completed successfully and Jan confirmed installation; secret values were not read back. Device acceptance, including fixes for the reported map/layout defects, remains pending.

## 2. Domain and persistence
- [x] 2.1 Implement tested GPS lifecycle, quality filters, segment simplification and GPX/GeoJSON export; run unit tests (14/14 passed).
- [ ] 2.2 Implement durable browser recording and recoverable publication; verify storage failure and retry tests.
- [ ] 2.3 Add ownership/visibility SQL, private photos, moderation and account deletion; run database/security checks.

## 3. Concrete web application
- [x] 3.1 Replace spot UI with route layers, report, search/filter, retained shops and bottom sheet; verify mobile browser checks (6 scenarios, 18/18 repeated runs passed).
- [ ] 3.2 Implement recording, quick pins, photos, publication and sharing; verify recording/publication smoke tests.
- [ ] 3.3 Fix build/type/runtime issues, auth callbacks and offline shell; run tests, typecheck, audit and export.

## 4. Native iOS and delivery
- [x] 4.1 Add Capacitor shell, native durable tracking, permissions, safe areas and deep links; verify unsigned simulator CI build (GitHub CI passed; signing and physical-device behavior are separate gates).
- [ ] 4.2 Add secure CI/TestFlight and static Hetzner deployment configuration; validate workflows and release checks.
- [ ] 4.3 Configure live Supabase project, redirects, email delivery and private storage; verify owner/public/link-only access end to end.
- [ ] 4.4 Obtain full operator address and configure HTTPS/domain; verify legal pages and web deployment.
- [x] 4.5 Configure signing, upload to TestFlight and install on iPhone 13; workflow `48176717510` succeeded, build 1; installation/use confirmed by Jan. Full device acceptance remains separate (4.6).
- [ ] 4.6 Complete outdoor, pause/resume, locked-screen, offline/recovery and share-link tests on the iPhone; record results.

## Workflow follow-up
- Archive the change only when actual release checks are completed; never mark credential-dependent checks done from source inspection alone.
