# Tasks

- [x] Inventory user-visible names and separate immutable/storage identities from branding; preserve existing uncommitted map/form fixes.
- [x] Rename source branding, iOS display/permission strings, exports, metadata, CI label and package identity.
- [x] Update the source S icon, native icon asset reference and deterministic launch-image generation.
- [x] Preserve legacy recording/auth identifiers and accept old/new fixed native export filenames.
- [x] Add static identity checks, GPX creator assertion, worker activation cleanup coverage and Chromium/WebKit branding scenarios.
- [x] Document the manual App Store Connect rename, unchanged key role and deferred URL/email configuration.
- [x] Regenerate and verify all icons/splash after the final generator fix. The first run exposed output alpha after compositing; flattening the rendered composite in a second pass now passes size/opacity assertions.
- [x] Complete local checks: 16/16 unit tests, typecheck, production build, 28/28 browser checks (Chromium/WebKit), iOS asset/plugin sync, strict validation of both changes and whitespace checks passed. Read back the generated iOS config/manifest: Surfskate display name, unchanged bundle ID.
- [ ] Jan changes the existing App Store Connect localized name to Surfskate and confirms Apple's availability/save result.
- [ ] Inspect live auth email sender/template branding with approved access; no mail is sent by source changes.
- [ ] Review/merge and perform a new manually approved TestFlight build, then verify the name, icons, recording recovery and exports on the iPhone.

Execution status: Jan approved each queued command separately; both commands completed successfully. Changes remain local and uncommitted on `fix/iphone-map-profile`; no push/PR, release, live metadata update, secret change or domain migration has been performed. Local asset synchronization is not a signed iOS build or real-device acceptance.
