# Spec Delta

## Purpose
Make adding a new spot effortless with one hand on mobile phones and prevent broken photo previews or accidental uploads.

## ADDED Requirements

### Requirement: Center-Crosshair Pin Placement
Entering "+ Spot" mode SHALL display a fixed center crosshair pin on the map so the user can pan/zoom the map with one thumb and tap "Set pin here" (or "Use GPS") to lock coordinates before opening the form.

#### Scenario: Rider places a spot pin with one hand on iOS or Android
- **WHEN** the rider taps "+ Spot", pans the map so the crosshair sits over the concrete lot, and taps "Confirm location"
- **THEN** the Add Spot sheet opens pre-filled with the exact crosshair coordinates and runs the 100m duplicate check

### Requirement: Removable Upload Photo Previews
In the Add Spot sheet, each selected photo preview SHALL include a delete (`×`) button so the rider can remove an unintended photo before publishing.

#### Scenario: Rider removes an accidental photo before submitting
- **WHEN** the rider selects 2 photos and taps the `×` button on the first thumbnail
- **THEN** only the remaining photo is kept and uploaded on submit

### Requirement: Persistent Demo-Mode Photo Storage
When running in local demo mode (without Supabase), compressed photos SHALL be stored as base64 WebP data URLs rather than ephemeral `blob:` URLs so uploaded spot photos remain visible after refreshing the browser or reopening the PWA.

#### Scenario: Rider adds a spot with a photo in demo mode and reloads
- **WHEN** the rider publishes a spot with a compressed photo in demo mode and reloads the app
- **THEN** the photo still renders properly in the Spot Detail sheet
