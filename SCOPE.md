# Surfskate Spot & Shop Map — MVP Scope (v1)

A mobile-first PWA for finding **smooth concrete & surfskate-friendly spots** plus **surfskate shops** in Germany (DACH). Opens straight onto the map with zero login required to browse.

---

## 1. Core Decisions (Locked)

- **Platform:** Mobile-first Next.js PWA (`DE / EN` UI, browser-detected + 1-tap toggle; user-written notes stay in original language).
- **Stack:** Next.js + MapLibre GL (OpenStreetMap vector tiles) + Supabase (Postgres + PostGIS, Magic-Link Auth, Storage).
- **Launch Strategy:** Seeded before public sharing with **~30 spots and ~5–10 shops** across your home city + 2 German hubs (e.g. Berlin, Munich, or Cologne/Hamburg).
- **Legal / DSGVO:** Nickname-only public attribution (never expose emails), `Access` tag on every spot, minimal `/impressum` and `/datenschutz` pages.

---

## 2. In Scope (v1)

### Map & Filtering (Anonymous)
- Opens directly onto full-screen interactive map centered on user location (fallback: seeded city).
- Loads spots and shops in the current map viewport (PostGIS bounding box).
- **Filter bar (4 controls):**
  1. **Spot Type:** `Flatground` | `Bank / Slope` | `Pumptrack` | `Skatepark / Bowl`
  2. **Min Surface Quality:** `1–5`
  3. **Rain-safe / Covered only** (toggle)
  4. **Show Shops** (toggle)

### Spot Detail
- Photos (0–3), average/latest **Surface Quality (`1–5`)**, **Spot Type**, **Access** (`Public` | `Parking / Evening-Sunday` | `Skatepark`).
- Quick badges: `Rain-safe / Covered`, `Lit at night`.
- Short creator note + recent community status notes & ratings (nickname + date).
- Direct **"Open in Maps"** link (Apple/Google/geo URI) + 1-tap **"Report / Gone"** button.

### Add Spot & Community Freshness (Magic-Link Login)
- Lightweight email magic-link login (or OAuth) only required when **adding a spot**, **rating/updating status**, or **reporting**.
- **<30s Spot Submission:**
  - Location (tap map or GPS) → **nearby-duplicate check** (shows existing spots within ~100m before submit).
  - Name, Spot Type, Surface Quality (`1–5`), Access tag, `Rain-safe` & `Lit at night` toggles, optional short note.
  - **0–3 optional photos**, compressed client-side (e.g. max 1200px WebP/JPEG) before upload.
  - Publishes immediately.
- **Re-rate / Status Update:** Any signed-in user can submit a new `1–5` surface rating + short status note (e.g. *"Construction right now"* / *"Freshly paved"*), updating the spot's current score.

### Curated Shops (Manual in v1)
- Distinct pin icon/color from spots.
- Card shows: **Shop Name**, **Address / Directions link**, **Website / Instagram link**, **Brands carried** (e.g. `YOW`, `Carver`, `Smoothstar`, `Slide`), **Demo boards available (`Yes/No`)**, and optional **`Partner` highlight badge**.

### Admin & Moderation
- Managed directly in **Supabase Studio** (plus RLS `is_admin` policy): add/edit/remove shops, toggle `is_partner`, review/delete reported spots.

---

## 3. Explicitly Out of Scope (v1)

- No session/GPS/trick tracking or smartwatch sync
- No rider chat, DMs, or activity feed
- No weather / surf / tide forecasts
- No in-app `/admin` dashboard UI
- No self-serve shop portal, ad billing, or payment integration
- No auto-translation of user notes
- No mandatory photo or login wall to browse

---

## 4. Minimal Data Model (Supabase + PostGIS)

- **`profiles`**: `id` (uuid, FK `auth.users`), `nickname` (text), `is_admin` (bool, default false)
- **`spots`**: `id`, `name`, `location` (`geography(Point, 4326)`), `spot_type`, `access_type`, `surface_avg` (numeric), `rain_safe` (bool), `lit_night` (bool), `note` (text), `photo_urls` (text[]), `created_by` (FK `profiles`), `created_at`
- **`spot_ratings`**: `id`, `spot_id` (FK `spots`), `user_id` (FK `profiles`), `surface_score` (int 1–5), `status_note` (text), `created_at`
- **`spot_reports`**: `id`, `spot_id` (FK `spots`), `user_id` (FK `profiles`), `reason` (text), `created_at`
- **`shops`**: `id`, `name`, `location` (`geography(Point, 4326)`), `address`, `url`, `brands` (text[]), `demo_available` (bool), `is_partner` (bool), `created_at`

---

## 5. Next Step

Scaffold the Next.js + MapLibre + Supabase app in this folder and implement the core map, spot detail, and submission vertical slice first, then seed the initial spots & shops.
