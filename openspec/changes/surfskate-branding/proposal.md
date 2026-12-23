# Change: Rename the product to Surfskate

## Why
Jan explicitly requested the app name Surfskate and matching branding throughout the application.

## What Changes
- Rename web/PWA/native display names, menus, legal/consent/permission text, share text, exports and development/CI labels.
- Replace the R app icon and default Capacitor splash with an S mark in the existing concrete/black/orange design.
- Update generated image assets and bump the shell cache while retaining legacy app and recording identities.
- Document the owner-side App Store Connect name change and the separately coordinated URL migration.

## Impact
No new app record, bundle ID, signing secret, database schema, recording journal path or auth callback. Existing recordings, language preference, logins and share URLs must survive. Historical specifications/migrations and original signing filenames are retained. The source change is not a claim that Apple metadata, live email templates, DNS or an installed TestFlight build have already changed.
