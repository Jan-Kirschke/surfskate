# Spec Delta

## Purpose
Capture usable surfskate tours on an iPhone while protecting recordings against network loss, interrupted sessions and accidental publication.

## ADDED Requirements

### Requirement: Explicit recording lifecycle
Riders SHALL be able to start, pause, resume and stop a recording and add typed waypoints at a recent accurate GPS fix. Paused time and travel SHALL not count toward recorded ride statistics or connect separate recorded segments.

#### Scenario: Resume after travelling during a pause
- **WHEN** a rider pauses, changes location and resumes
- **THEN** a new segment starts without a false connecting line or added pause distance

### Requirement: Durable offline recording
Native iOS recording SHALL acquire and persist fixes independently of the WebView while the app is backgrounded or the screen is locked, subject to iOS lifecycle restrictions. Browser recording SHALL be clearly marked foreground-only. Storage and permission failures SHALL be visible and SHALL never be reported as a successful save.

#### Scenario: Recover without mobile reception
- **WHEN** the app reopens after interruption with a previously persisted recording
- **THEN** the recording and waypoints are offered for recovery without requiring network access

### Requirement: GPS quality and publication
The application SHALL reject stale, inaccurate, duplicate and implausible fixes, simplify each segment separately and preserve waypoint positions. Stopped recordings SHALL require an explicit title, surface rating, tags and visibility choice before publication. Failed uploads SHALL leave the local recording recoverable.

#### Scenario: Publish after a network failure
- **WHEN** publication fails and the rider retries later
- **THEN** the local track remains intact and retries do not create duplicate tours

### Requirement: Portable route export
Published tours SHALL offer GeoJSON and GPX exports that preserve segment breaks and waypoint locations.

#### Scenario: Export a paused recording
- **WHEN** a rider exports a tour containing multiple recorded segments
- **THEN** the export does not invent a ridden connection between those segments
