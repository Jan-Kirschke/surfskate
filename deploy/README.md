# Live setup checklist

No additional server or paid plan is required without Jan's separate approval. First inspect available RAM/disk, current reverse proxy and services on the existing Hetzner host. Do not overwrite another site's Caddy/Nginx/Traefik configuration or occupy its ports blindly.

## Required from Jan

1. Supabase EU project created; public URL and publishable key entered in `.env.local` for local checks. Production values go into GitHub repository variables below.
2. Apple membership activated, Team ID copied from Membership details. Create the explicit Bundle ID `de.jankirschke.rollspot`, enable Associated Domains, then create the RollSpot app in App Store Connect using that identifier.
3. Full public operator postal address. Correct email: `mail@jankirschke.de`. Address must be confirmed before a public launch, not replaced with dummy data.
4. Hetzner host access via a restricted deployment user and a pinned SSH host key. Confirm who manages DNS for `jankirschke.de`. Never send private credentials through chat.
5. Configure a production SMTP provider in Supabase Auth; default Supabase email is not enough for unrestricted community sign-in.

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
- `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_PRIVATE_KEY_BASE64` (App Store Connect API key with sufficient app-management rights)

Create protected `production` and `testflight` environments and review required approvers. Private key material belongs only in encrypted GitHub Secrets or a local ignored signing directory. Do not use a public repository for certificate storage.

## Signing from Windows

A Mac is not required locally. Generate a private key and CSR locally using OpenSSL, keep the private key outside source control, upload only the CSR to Apple Developer Certificates, and download the resulting Apple Distribution certificate. Export it with that same private key as password-protected PKCS#12. Then create/download the App Store provisioning profile for the explicit app identifier. We can do these steps together after account access is ready; never share your Apple ID password or 2FA code with the agent.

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

The workflows are preparation, not proof of deployment. Keep live migration, SMTP delivery, signing/upload, TestFlight installation and locked-screen outdoor tests unchecked until actually executed. Review App Store privacy answers, the privacy statement, processing agreements and real operator address together before a public launch.
