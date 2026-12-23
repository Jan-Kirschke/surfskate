# Tasks

- [x] Reproduce the zero-height map in the production export in Chromium and WebKit; verify a position-only override identifies the CSS cascade cause.
- [x] Reproduce horizontal quick-pin overflow and long-title/note overflow before editing the shared layout.
- [x] Fix map specificity, wrap quick pins and long content, and keep inputs shrinkable without hiding overflow. Reproduce attribution being covered by the map controls and move it above the controls/legend.
- [x] Add accessible icon choices, the asphalt slider and a suggested title; preserve publication visibility and saved enum values.
- [x] Add deterministic vector-pixel, phone-width, long-text and form persistence tests; add WebKit installation to CI.
- [x] Final local verification including the subsequent Surfskate rename: 16/16 unit tests, typecheck, production export, iOS asset/plugin sync, strict OpenSpec validation and whitespace checks passed; the earlier dependency audit reported zero findings. All 28/28 browser checks passed with two workers after the final code changes.
- [x] Check the real OpenFreeMap source in the production preview: six HTTP 200 responses, map and canvas both 664 pixels high; visually confirmed Cologne streets/river/label.
- [x] Record first successful TestFlight run `48176717510`, build 1, source `975bf83`; installation/use confirmed by Jan. Keep initial delivery separate from acceptance of this patch.
- [ ] Obtain Jan's board-storage decision (device-only or account synchronization) and implement private boards/mileage as a separate follow-up; no historical attribution has been invented.
- [x] Inspect the connected callers, CSS precedence and final source diff; confirm no semantic native-package changes from asset sync and no debug logging left in source.
- [x] Commit/push the implementation (`231e0f3`) and open PR #2.
- [ ] Complete green remote CI: initial web/database/Edge Functions passed; both iOS attempts acquired no hosted arm64 runner. Retry on standard `macos-26-intel`, without skipping tests or using paid larger runners.
- [ ] Merge after approval, create a new protected TestFlight run and have Jan confirm the map, menus, keyboard and selections on the actual iPhone.

The first broad local browser run exposed a fixture race (a test opened an empty IndexedDB before app initialization) and one WebKit timeout under five workers. The fixture now initializes the documented v1 stores when necessary; browser concurrency is capped at two. No retry-based masking was added. Native GPS/background reliability, authenticated cloud privacy checks and website/SMTP readiness are not established by these UI tests.
