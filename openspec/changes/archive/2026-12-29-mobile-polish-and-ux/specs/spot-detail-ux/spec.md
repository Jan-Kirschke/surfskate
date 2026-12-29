# Spec Delta

## Purpose
Provide polished mobile bottom-sheet ergonomics, photo inspection, surface-check recency, and unobstructed legal links on Spot and Shop detail views.

## ADDED Requirements

### Requirement: Mobile Sheet Ergonomics and Dismissal
Spot, Shop, and Add-Spot sheets SHALL animate smoothly into view, include a top drag handle, support tapping a dimmed backdrop or pressing Escape to dismiss, and avoid overlapping floating footer elements.

#### Scenario: Rider dismisses a spot detail sheet on a phone
- **WHEN** the rider taps outside the bottom sheet on the map backdrop or taps Close
- **THEN** the sheet closes smoothly and clears the active pin highlight

### Requirement: Full-Screen Photo Lightbox
Tapping any spot photo thumbnail SHALL open a full-screen dismissible photo viewer supporting swipe/next navigation across the spot's photos.

#### Scenario: Rider inspects concrete texture in a spot photo
- **WHEN** a rider taps one of the spot's photo thumbnails
- **THEN** a full-screen dark lightbox opens showing the photo at full width/height with close and next/previous controls

### Requirement: Relative Freshness Timestamps
Spot detail sheets and community rating cards SHALL display human-readable relative dates (e.g., `vor 2 Tagen` / `2d ago`) in the active UI language (`DE`/`EN`) so riders can judge whether a surface condition is current.

#### Scenario: Rider checks if a spot report is recent
- **WHEN** a rider opens a spot with community checks
- **THEN** each check displays its relative age in German or English matching the selected UI language

### Requirement: Unobstructed Legal Info Access
The `Impressum` and `Datenschutz` links SHALL live inside a compact `?` info button/popover in the top bar (or inside the list footer) instead of a fixed bottom-left bar that collides with MapLibre attribution and mobile bottom sheets.

#### Scenario: Rider looks for legal pages on mobile
- **WHEN** the map is open on a 375px screen
- **THEN** no bottom-left legal bar overlaps the MapLibre controls or bottom sheets, and tapping the info icon provides direct links to `/impressum` and `/datenschutz`
