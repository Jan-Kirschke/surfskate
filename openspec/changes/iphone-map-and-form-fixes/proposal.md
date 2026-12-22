# Change: iPhone map and form fixes

## Why
Jan installed the first TestFlight build and reported a gray map, horizontally scrolling controls, and excessive form entry. Existing tests checked map DOM/markers but not whether map features were visible.

## What Changes
- Keep the map full-height after MapLibre adds its own class, independently of stylesheet order.
- Wrap recording quick pins and long user content rather than requiring sideways menu scrolling.
- Use an asphalt slider and labeled icon radio choices for tour type, rain protection and traffic. Suggest a date-based tour title without forcing the keyboard open.
- Add pixel-based vector-map regression coverage and narrow-phone layout/form checks in Chromium and WebKit.
- Correct delivery documentation using the successful first TestFlight run and Jan's installation report.

## Impact
Frontend/CSS, browser tests, CI browser installation and documentation only. No database, recording journal, export format, authentication, signing secret or publication-visibility changes. Photos/waypoint galleries may still scroll horizontally; forms and recording actions must not require it.

## Separate follow-up
Personal boards and per-board distance remain requested. Account synchronization versus device-only storage is awaiting Jan's answer; this patch does not invent an attribution model or assign old tours to boards. No public launch, paid service or automatic TestFlight upload is included.
