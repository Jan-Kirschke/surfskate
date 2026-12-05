# Spec Delta

## Purpose
Ensure RollSpot installs cleanly, respects screen cutouts/notches, works offline in low-signal spots, and integrates natively with Maps and sharing on Android and iOS devices.

## ADDED Requirements

### Requirement: Installable Android and iOS App Manifest and Icons
The application SHALL provide PNG app icons (`192x192`, `512x512` maskable, and `180x180` Apple touch icon) alongside Apple standalone web-app metadata and `viewport-fit=cover` so iOS Safari and Android Chrome install it with crisp native home-screen icons and full-bleed status bar styling.

#### Scenario: iOS or Android user adds RollSpot to home screen
- **WHEN** a user opens RollSpot in iOS Safari or Android Chrome and selects "Add to Home Screen" / "Install app"
- **THEN** the OS displays the RollSpot PNG icon and launches the app in standalone mode without browser chrome

### Requirement: Safe-Area Inset Layout
All fixed overlays (top filter bar, bottom sheets, floating action buttons) SHALL respect `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, and `env(safe-area-inset-right)` so controls never overlap the iOS Dynamic Island/notch, Android camera cutout, or bottom gesture bar.

#### Scenario: App runs in standalone mode on notched iPhone or Android gesture navigation
- **WHEN** the user opens the map or a bottom sheet in standalone mode
- **THEN** interactive controls stay clear of system status bars and bottom home-indicator areas

### Requirement: Offline Spot Cache and Static Capacitor Compatibility
The application SHALL cache the last fetched spots and shops locally and register a lightweight Service Worker for the app shell, and SHALL build cleanly with `output: "export"` so the web bundle can be wrapped with Capacitor for Play Store and App Store distribution.

#### Scenario: User opens app inside an underground parking deck without cellular reception
- **WHEN** network requests fail or are offline
- **THEN** the app displays the cached spots and shops in the list/map view with a subtle offline indicator instead of an empty or broken screen

### Requirement: Platform-Aware Maps and Native Sharing
The application SHALL generate platform-appropriate navigation links (`https://maps.apple.com/?ll=...` on iOS, Google Maps / `geo:` on Android and desktop) and offer a 1-tap Share button using `navigator.share` with clipboard fallback.

#### Scenario: Rider shares a spot to a WhatsApp group on iOS or Android
- **WHEN** the rider taps the Share button on a spot detail sheet
- **THEN** the native OS share sheet opens with the spot name, surface rating, and direct deep-link URL (or copies the link if Web Share is unavailable)
