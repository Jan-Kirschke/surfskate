## ADDED Requirements

### Requirement: Visible full-viewport map
The application SHALL retain a full-viewport map container after MapLibre initialization, regardless of library stylesheet precedence. With available tiles it SHALL render actual geographic features, not only a canvas element or gray background.

#### Scenario: Production map loads vector data
- **GIVEN** the production static export and reachable vector tiles
- **WHEN** MapLibre initializes on a phone viewport
- **THEN** the map and canvas match the viewport height and vector features are visibly rendered

#### Scenario: The rider needs the map attribution
- **WHEN** map controls and the legend are shown
- **THEN** the attribution and its toggle remain above those overlays and can be activated

### Requirement: Phone-sized controls and text
Menu, login, filter, publication and recording controls SHALL fit phone widths from 320 pixels without requiring horizontal scrolling. Long valid user text SHALL wrap in tour sheets and lists rather than widen their content. This does not prohibit horizontal media galleries.

#### Scenario: Narrow phone opens a publication form
- **WHEN** a rider opens menus or stops a recording on a 320, 375 or 390 pixel phone viewport
- **THEN** dialogs and recording controls stay inside the viewport and quick pins are accessible without horizontal scrolling

#### Scenario: A tour contains long unbroken text
- **GIVEN** a valid 80-character title and 500-character note without spaces
- **WHEN** its report and list entry are displayed on a narrow phone
- **THEN** the text wraps without widening either container

### Requirement: Accessible tap-first tour metadata
Tour type, rain protection and traffic SHALL use labeled icon choices with native keyboard/radio behavior and visible selection/focus. Asphalt SHALL use a labeled 1–5 slider. New recordings SHALL offer a date-based editable title without opening the keyboard automatically. Optional region and note text and explicit publication visibility SHALL remain available.

#### Scenario: A rider saves and reopens metadata
- **WHEN** a rider changes the asphalt slider and chooses tour type, rain protection and traffic
- **THEN** saving and reopening retains the same numeric and enum values with their controls selected
