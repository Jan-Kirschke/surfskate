# Design

Use Surfskate consistently in all user-visible branding. Keep the existing iOS bundle ID, URL scheme and associated domains so this remains an update of the same TestFlight app. Retain IndexedDB, localStorage and native journal identifiers so no migration or silent data loss is introduced. Bridge/Swift names and issued signing files are implementation identities, not display branding.

GPX metadata uses creator Surfskate; new download names are `surfskate.gpx` and `surfskate.geojson`. The native export allowlist accepts these plus the two legacy names, retaining the existing bounded-content and fixed-name checks.

Generate all opaque PNG icons and the three launch-image variants from the same S SVG using the installed Sharp dependency and assert dimensions/opacity. The launch screen keeps its current storyboard and asset slots; only image content changes.

The web worker installs a new `surfskate-shell-v3` shell cache and removes only obsolete caches in the old/new app-shell namespaces. It does not touch IndexedDB or unrelated caches. A VM test exercises activation and both cleanup prefixes.

Apple's App Store Connect name is account-side metadata. The existing upload key is Developer-only; do not escalate its role. Jan can change the name in the existing app record with an eligible account role, subject to availability. Keep existing URLs until DNS/HTTPS, Supabase redirects and universal-link hosting can move together while preserving old links.
