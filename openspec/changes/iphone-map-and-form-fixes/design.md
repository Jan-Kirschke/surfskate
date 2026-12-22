# Design

## Findings and scope
- After MapLibre initialization, its `.maplibregl-map { position: relative }` overrides the equally specific `.map` rule. The map becomes zero-height and clips its canvas. A runtime position-only override changes the container from 0 to 664 pixels, confirming the cascade cause.
- Quick pins require 70–140 pixels of sideways scrolling at tested phone widths. Legitimate long tour titles/notes also overflow the shared sheet; a fixture reproduced 5,827 pixels of excess width.
- Fix the shared CSS rather than add native network exceptions, change map providers, replace workers, or modify GPS tracking.

## Decisions
Use `.app > .map` to keep the existing absolute/inset layout more specific than MapLibre's class before and after initialization. Let quick pins wrap into three columns. Allow long content to break inside sheets, lists, recording panels and status messages; allow inputs to shrink without clipping their parents. Position attribution above the recording controls and map legend so its toggle and credits remain reachable.

The publication form uses native radio inputs with legends and labeled Lucide icons. Selection also has a check mark, and keyboard focus remains visible. The 1–5 asphalt range preserves the stored numeric value. Existing enum values and the explicit link-only/public selector stay unchanged. Titles default to the recording's local date; region and notes remain optional text. Editing a tour preserves its saved values.

## Test boundary
A small authored vector tile contains a water polygon and a road. Tests wait for MapLibre initialization, assert viewport height, and sample an unobstructed rendered area for the water color. A canvas element or foreground toolbar pixels alone cannot satisfy the test. The tests use real IndexedDB and the existing controlled GPS fixture.

Run the mobile layout/map and icon-form checks in Chromium and WebKit, limiting concurrent browser workers to two. The existing offline, quota, recovery, photo, share-initialization and segmented-export checks remain in Chromium. Real iOS WKWebView and physical GPS acceptance remain distinct from desktop WebKit emulation.

## Data/release safety
No local or server data migration, board history backfill, credential change or release dispatch. Deliver the urgent map/layout patch independently of the unanswered board-storage decision. A new approved main-branch TestFlight run is required before Jan can check these fixes on his iPhone.
