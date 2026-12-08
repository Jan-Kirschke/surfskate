# Spec Delta

## Purpose
Deliver an independently installable iPhone application and HTTPS website without exposing credentials, publishing incomplete operator details or overstating device verification.

## ADDED Requirements

### Requirement: Reproducible native delivery
The repository SHALL build the static website and unsigned iOS application in CI. Signed TestFlight delivery SHALL require explicitly configured Apple credentials and a manual release action. Signing material SHALL not be committed or printed in logs.

#### Scenario: Build without release credentials
- **WHEN** a pull request is verified without Apple signing secrets
- **THEN** tests, web build and an unsigned simulator build can run without attempting a paid service or release

### Requirement: Account and community safety
Users SHALL be able to sign in by email, delete their account, report tours and block contributors. Only owners SHALL modify their tours. Location capture SHALL require informed permission and run only during an active recording. Uploaded photos SHALL be size/type constrained and access-controlled.

#### Scenario: Delete an authenticated account
- **WHEN** a signed-in rider confirms account deletion
- **THEN** the server verifies that identity and removes the account and its owned content without granting administrative credentials to the client

### Requirement: Honest release verification
The release checklist SHALL distinguish code/build checks from live backend, signed installation and real locked-screen outdoor tests. Public deployment SHALL require complete operator information and HTTPS.

#### Scenario: Credentials are not configured
- **WHEN** implementation finishes without access to the live services or iPhone
- **THEN** those acceptance checks remain explicitly incomplete and the user receives concrete setup instructions
