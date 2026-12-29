# Spec Delta

## Purpose
Make finding the right surfskate spot fast and visually scannable on small screens via search, distance-sorted lists, category-coded pins, and clear map state feedback.

## ADDED Requirements

### Requirement: Quick Search and Distance-Sorted List View
The application SHALL provide a compact search bar (filtering spots and shops by name, district/note, or shop brand) and a 1-tap Map/List toggle that shows matching spots sorted by distance from the user's location (or active map center).

#### Scenario: Rider searches for a covered spot or browses nearest spots
- **WHEN** a rider types "Zoo" or switches to List view
- **THEN** matching spots appear in a clean mobile card list showing spot type icon, surface score, rain-safe badge, and approximate distance in meters/kilometers

### Requirement: Category-Coded Map Markers and Active Pin State
Spot markers on the map SHALL visually distinguish spot types (Flatground, Bank, Pumptrack, Skatepark) and rain-safe status at a glance, highlight the currently selected pin, and smoothly pan the map so the selected pin stays visible above the bottom sheet.

#### Scenario: Rider taps a pumptrack pin on the map
- **WHEN** the user taps a pin on the map
- **THEN** the selected pin scales/highlights distinctly and the map pans upward enough that the pin is not hidden behind the detail sheet

### Requirement: User Location Indicator
When the user grants geolocation via "Locate me", the map SHALL render a distinct pulsing user-location dot on the map canvas in addition to centering the viewport.

#### Scenario: User taps Locate me
- **WHEN** geolocation succeeds
- **THEN** the map centers on the user and displays a live position dot

### Requirement: Empty Filter Recovery
When active filters or search yield zero visible spots, the application SHALL display a floating pill indicating zero matches with a 1-tap "Reset filters" action.

#### Scenario: Restrictive filters match no spots
- **WHEN** the user selects `Rain-safe` plus `Min 5★` and zero spots match
- **THEN** a clear banner appears on top of the map allowing all filters to be reset in one tap
