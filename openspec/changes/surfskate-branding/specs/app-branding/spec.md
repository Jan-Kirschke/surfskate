## ADDED Requirements

### Requirement: Consistent Surfskate display branding
The app SHALL display the name Surfskate in web/PWA/native identity, profile branding, consent and permission explanations, legal pages, share text and export metadata. Install/launch images SHALL use the matching S mark rather than the old R or default Capacitor logo.

#### Scenario: A user opens or installs the renamed app
- **WHEN** the current app build or PWA is opened or installed
- **THEN** the displayed name is Surfskate and its icon/launch assets match the new branding

#### Scenario: A user exports a tour
- **WHEN** a user exports GPX or GeoJSON
- **THEN** the filename starts with `surfskate` and GPX identifies its creator as Surfskate

### Requirement: Preserve installed identity and private data
The rename SHALL preserve the existing bundle ID, callback scheme, configured URLs, browser storage keys, native recording journal path and plugin bridge identity. Native export validation SHALL accept both new and legacy fixed filenames without permitting arbitrary paths.

#### Scenario: An existing installation updates
- **GIVEN** existing language settings, locally saved tours or an interrupted native journal
- **WHEN** the renamed app updates
- **THEN** the same storage and app identities are used without deleting or reassigning user data

### Requirement: Safe shell cache refresh
The renamed web app SHALL refresh its shell cache and remove only obsolete app-shell caches in its legacy or current namespace.

#### Scenario: A worker activates after an older version
- **GIVEN** legacy/current app-shell caches and unrelated cache data
- **WHEN** the new worker activates
- **THEN** obsolete app shells are removed, the active shell and unrelated caches are retained, and clients are claimed
