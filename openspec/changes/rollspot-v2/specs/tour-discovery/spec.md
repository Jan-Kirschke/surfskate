# Spec Delta

## Purpose
Let surfskaters discover, inspect and share rideable tours without overlapping spot markers or misleading paid recommendations.

## ADDED Requirements

### Requirement: Tour-first Concrete discovery
The application SHALL present monochrome route lines, one orange accent, one search bar, a filter drawer and an expandable bottom list. Shops SHALL be separate optional markers, hidden by default. Map attribution SHALL remain accessible; zoom buttons SHALL be absent.

#### Scenario: Browse the launch area
- **WHEN** a rider opens the application
- **THEN** public tours in view are selectable and shops do not obscure them
- **AND** an empty database displays an honest empty state rather than invented routes

### Requirement: Reports and filters
The application SHALL show tour distance, duration, available elevation, surface score, type, rain cover, lighting, traffic, waypoints and photos. Search and filters SHALL affect both map and list consistently.

#### Scenario: Inspect a smooth route
- **WHEN** a rider selects a route after enabling smooth-only
- **THEN** its line is highlighted and its report appears above the bottom safe area

### Requirement: Durable share links
Public and link-only tours SHALL have HTTPS links that open the intended tour directly. Link-only tours SHALL not appear in public listings; a missing or incorrect access token SHALL not expose the tour or its photos. Local-only tours SHALL not claim to be shareable online.

#### Scenario: Open a shared tour without an account
- **WHEN** a recipient opens a valid tour link
- **THEN** the correct report and authorized photos are available without signing in

#### Scenario: Attempt to enumerate link-only tours
- **WHEN** another visitor queries the public tour list or guesses a tour ID without its token
- **THEN** the link-only tour and its photos remain inaccessible
