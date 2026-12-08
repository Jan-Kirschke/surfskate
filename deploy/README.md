# Live setup checklist

No additional server or paid plan is required without Jan's separate approval. First inspect available RAM/disk, current reverse proxy and services on the existing Hetzner host. Do not overwrite another site's Caddy/Nginx/Traefik configuration or occupy its ports blindly.

## Required from Jan

1. Supabase EU project created; public URL and publishable key entered in `.env.local` for local checks. Production values go into GitHub repository variables below.
2. Apple membership activated, Team ID copied from Membership details. Create the explicit Bundle ID `de.jankirschke.rollspot`, enable Associated Domains, then create the RollSpot app in App Store Connect using that identifier.
3. Full public operator postal address. Correct email: `mail@jankirschke.de`. Address must be confirmed before a public launch, not replaced with dummy data.
4. Hetzner host access via a restricted deployment user and a pinned SSH host key. Confirm who manages DNS for `jankirschke.de`. Never send private credentials through chat.
5. Configure a production SMTP provider in Supabase Auth; default Supabase email is not enough for unrestricted community sign-in.

## Supabase setup status

The additive migration `20261207000000_rollspot_v2.sql` has been applied to the connected cloud project and registered in migration history. Both `tour-access` and `account-actions` are deployed and active. Verified directly in the database: five shops, no invented tours, and a private `tour-photos` bucket restricted to 2 MB WebP files. Legacy spot data is not deleted. This backend setup does not deploy the website or publish an iOS build.

Auth URLs were configured manually in **Supabase Dashboard → Authentication → URL Configuration** and verified through the Management API. The earlier write request returned HTTP 403; token permissions were not broadened. The production URL matches after normalizing its optional trailing slash, and both local callbacks and the native iOS callback are present:

**Site URL:** `https://rollspot.jankirschke.de`

**Redirect URLs** (one entry each):

```text
https://rollspot.jankirschke.de/
http://localhost:3000/
http://127.0.0.1:3000/
rollspot://auth
```

Web magic links return to the browser's current origin, where its PKCE verifier is stored; iOS uses the registered native callback. Do not replace the exact allowlist with a wildcard. The production URL will only work after the HTTPS website is actually deployed.

The local static preview and connected login form were checked at `http://localhost:3000/` without the agent sending email. Jan subsequently confirmed successful Magic Link sign-in in the browser after the requested manual test. This is user-confirmed inbox delivery/browser authentication, not an independently inspected session or a native iOS login test.

Custom SMTP is not configured. Supabase's default email service only accepts project-team addresses and has strict rate limits; do not treat it as community-ready delivery. Configure an existing approved SMTP provider, or obtain approval before adding any paid service. See the [Supabase SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp).

Five anonymous live API smoke checks passed: shops return HTTP 200 with five rows; the empty catalogue returns 200; an unknown tour returns 404; an invalid tour ID returns 400; account deletion without authentication returns 401. These checks do not establish authenticated publication, valid bearer-link access, signed photos, cross-account isolation or successful authorized deletion. Keep those as separate acceptance checks; browser Magic Link delivery/sign-in has been confirmed by Jan, while production SMTP and native sign-in remain open. Revoke the temporary local management token after setup/tests if it is no longer needed; never move it to a `NEXT_PUBLIC_*` variable.

## GitHub variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or use the legacy public anon key as this value)
- `SUPABASE_PROJECT_REF`
- `APPLE_TEAM_ID`

## GitHub secrets

Production environment:
- `OPERATOR_ADDRESS` (public on the generated legal page, but not stored in repository source)
- `SUPABASE_ACCESS_TOKEN` (CLI token), `SUPABASE_DB_PASSWORD`
- `HETZNER_SSH_HOST`, `HETZNER_SSH_USER`, `HETZNER_SSH_KEY` (private deployment key)
- `HETZNER_SSH_HOST_KEY` (trusted full known_hosts line, obtained via the provider console/a previously verified connection, not blindly accepted during deployment)

TestFlight environment:
- `OPERATOR_ADDRESS`
- `APPLE_CERTIFICATE_P12_BASE64`, `APPLE_CERTIFICATE_PASSWORD`
- `APPLE_PROVISIONING_PROFILE_BASE64` (App Store distribution, matching bundle ID, Team ID and associated-domains entitlement)
- `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_PRIVATE_KEY_BASE64` (App Store Connect team API key; Developer is sufficient for the upload-only workflow)

The `testflight` environment is configured and read back: only the `main` branch is allowed, and `Jan-Kirschke` is the required reviewer. Own-run review is allowed for this single-maintainer setup; this is a manual gate, not independent four-eyes review. Jan set the seven secrets himself; all seven names and update timestamps were verified. Secret values cannot be read back and are not claimed verified. Keep subsequent secret changes manual unless Jan explicitly authorizes otherwise; the agent must not overwrite or rotate them.

The `production` environment and hosting access are still pending. Private key material belongs only in encrypted GitHub Secrets or a local ignored signing directory. Do not use a public repository for certificate storage.

Local release checks can read the ignored configuration explicitly with `node --env-file=.env.local scripts/prepare-release.mjs`; GitHub workflows inject their environment directly. Both configured public Supabase key variables are checked, including an unused fallback: publishable keys and legacy anon JWTs are allowed, server/management credentials are rejected. `APPLE_TEAM_ID` is now present with the expected format; the local release preflight passed and generated the Git-ignored association file. This does not independently verify Apple membership or deploy the association file. The four public build variables listed above have also been configured and read back in GitHub. All seven required secret names are now present in the protected `testflight` environment after Jan's manual setup; actual macOS import/signing and upload remain untested.

## Signing from Windows

A Mac is not required locally. A new RSA-2048 signing key and CSR have been prepared and verified locally:

- `.signing/rollspot-distribution.key`: encrypted private key; never upload or share it.
- `.signing/signing-password.txt`: local password; confidential and needed to unlock the key.
- `.signing/rollspot-distribution.csr`: public certificate request; its self-signature and match to the local key were checked.
- `.signing/distribution.cer`: issued Apple Distribution certificate, saved under Apple's default download name.
- `.signing/rollspot-distribution.p12`: password-protected signing bundle with the matching key, leaf certificate and WWDR intermediate; AES-256/SHA-256, 200,000 iterations. Certificate and private-key readback were verified without printing either secret.
- `.signing/RollSpot_App_Store.mobileprovision`: original Apple download name retained; App Store/TestFlight profile matching the team, exact bundle ID, distribution certificate and Associated Domains allowlist, valid through 2027-12-08.
- `.signing/AuthKey_<KEY_ID>.p8`: private App Store Connect team API key; ES256/P-256 format and signing self-check passed, and authentication was verified by a read-only app lookup.

All signing files are Git-ignored. Existing key material was not overwritten. Keep the key and password together securely; do not delete or regenerate them after requesting a certificate.

Local certificate checks passed for Distribution type/code-signing usage, configured Team ID, key match, validity through 2027-12-08, and chain signatures/dates against Apple WWDR G3 and Apple Root CA downloaded from Apple's official HTTPS PKI endpoints. The expected Apple distribution marker OIDs are present. Generic OpenSSL policy verification reports error 34 for Apple's proprietary critical extensions; that check is not marked passed, and no blanket critical-extension or TLS-verification bypass was applied. macOS Keychain import, Apple trust/revocation checks and actual code signing remain unverified.

For Windows/OpenSSL exports, keep password input and output sources distinct (input file and child-process environment); using the same single-line password file twice makes OpenSSL try to read a nonexistent second line. Never put the password itself in command-line arguments.

The signed profile confirms the exact **`de.jankirschke.rollspot`** App ID, team and distribution certificate. Its property-list checks passed for current validity, non-debug App Store/TestFlight type, no device restrictions and an Associated Domains allowlist compatible with the configured app entitlement. Apple's `Platform` list includes iOS/xrOS/visionOS, and Associated Domains is the string `*`; neither requires a new profile. Twelve invalid-content checks and tampered-signature controls were rejected.

Both CMS layers were cryptographically checked with their distinct Apple trust chains: the outer profile uses Apple Root CA and `Apple iPhone OS Provisioning Profile Signing`; the nested DER profile uses Apple Root CA - G3, Apple System Integration CA 4 and `WWDR Provisioning Profile Signing`. The G3 root was matched byte-for-byte to Apple's official HTTPS PKI download, not trusted merely because it was embedded. Native Apple DER-policy validation and revocation checking still require the macOS/device gates.

The App Store Connect record and team key were verified with HTTP 200 on a read-only lookup: bundle ID `de.jankirschke.rollspot`, name `RollSpot`, primary locale `de-DE`, SKU `rollspot-ios`. For scoped diagnostic JWTs, include the request's filter/fields query in `scope`; using only `GET /v1/apps` produced 403 and was fixed without changing the key's role. No API credentials, JWTs or private key contents were printed.

Next, review the feature branch through a pull request before merging to `main`. Start the manual TestFlight workflow only after Jan authorizes the release attempt, then let him approve the protected environment himself. Keep the first installation/internal acceptance separate from inviting outside testers or a public launch. No signed archive or TestFlight upload has been made. Do not revoke existing certificates without checking their users. Apple login and license acceptance stay with Jan; never share an Apple password or 2FA code.

The release workflow verifies the profile's application identifier and imports the certificate into an ephemeral macOS keychain. Its App Store Connect API key is used only for upload. Start a new workflow run to obtain a new build number; rerunning a job after a successful upload can reuse a rejected duplicate number.

## Hetzner website

- Point `rollspot.jankirschke.de` to the inspected server. Add an AAAA record only if IPv6 actually works there.
- Make `/srv/rollspot/releases` writable by the restricted deployment user; the reverse proxy needs read-only access to the release files and `current` symlink.
- Integrate `deploy/Caddyfile` with the existing reverse proxy, or translate the same static routing/security headers to its current software. No Node server or local Supabase stack is needed.
- Open only the required web ports and the existing restricted SSH access. Automatic HTTPS must succeed.
- `Deploy HTTPS website and backend` applies the additive migration, deploys the two Edge Functions, uploads an immutable web release and atomically switches `current`.
- Retain the previous release for rollback: repoint `current` to that directory. Never roll back by dropping the tours database.

Verify HTTPS, auth emails, both tour visibility modes and private photos before inviting testers. Confirm backup/export and moderation procedures before opening registration publicly. Free-plan limits are not an automatic upgrade authorization.

## Outstanding release checks

The workflows are preparation, not proof of a release. The live backend migration and function deployment are complete as recorded above; Auth URL verification and user-confirmed browser Magic Link delivery/sign-in are complete; production SMTP, native login and authenticated tour/photo end-to-end access checks remain open. Keep production SMTP delivery, website deployment, signing/upload, TestFlight installation and locked-screen outdoor tests unchecked until actually executed. Review App Store privacy answers, the privacy statement, processing agreements and real operator address together before a public launch.
