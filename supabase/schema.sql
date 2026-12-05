-- RollSpot MVP v1 Schema (Supabase Postgres + PostGIS)
create extension if not exists postgis;

-- 1. Profiles (public nickname only, never expose email)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'Rider',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public can read nicknames"
  on public.profiles for select using (true);

create policy "Users update own nickname"
  on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and is_admin = false);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(new.raw_user_meta_data->>'nickname', 'Rider'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Spots
create table if not exists public.spots (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  spot_type text not null check (spot_type in ('flatground', 'bank', 'pumptrack', 'skatepark')),
  access_type text not null check (access_type in ('public', 'parking_tolerance', 'skatepark')),
  surface_avg numeric(3,2) not null default 4.0 check (surface_avg >= 1 and surface_avg <= 5),
  rating_count int not null default 1,
  rain_safe boolean not null default false,
  lit_night boolean not null default false,
  note text not null default '',
  photo_urls text[] not null default '{}',
  created_by uuid references public.profiles(id) on delete set null,
  author_nickname text not null default 'Rider',
  created_at timestamptz not null default now()
);

create index if not exists spots_geo_idx
  on public.spots using gist ((st_setsrid(st_makepoint(lng, lat), 4326)::geography));

alter table public.spots enable row level security;

create policy "Public can read spots"
  on public.spots for select using (true);

create policy "Authenticated can insert spots"
  on public.spots for insert to authenticated
  with check (auth.uid() = created_by);

create policy "Admins can update or delete spots"
  on public.spots for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 3. Spot Ratings / Status Checks
create table if not exists public.spot_ratings (
  id uuid primary key default gen_random_uuid(),
  spot_id text not null references public.spots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_nickname text not null default 'Rider',
  surface_score int not null check (surface_score between 1 and 5),
  status_note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.spot_ratings enable row level security;

create policy "Public can read ratings"
  on public.spot_ratings for select using (true);

create policy "Authenticated can add rating"
  on public.spot_ratings for insert to authenticated
  with check (auth.uid() = user_id);

-- Recalculate spot average score when a rating is added
create or replace function public.recalc_spot_surface()
returns trigger language plpgsql security definer as $$
begin
  update public.spots
  set
    surface_avg = round(((surface_avg * rating_count) + new.surface_score)::numeric / (rating_count + 1), 2),
    rating_count = rating_count + 1
  where id = new.spot_id;
  return new;
end;
$$;

drop trigger if exists on_spot_rating_added on public.spot_ratings;
create trigger on_spot_rating_added
  after insert on public.spot_ratings
  for each row execute function public.recalc_spot_surface();

-- 4. Spot Reports (moderated in Supabase Studio)
create table if not exists public.spot_reports (
  id uuid primary key default gen_random_uuid(),
  spot_id text not null references public.spots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default 'reported_gone_or_invalid',
  created_at timestamptz not null default now()
);

alter table public.spot_reports enable row level security;

create policy "Authenticated can report spots"
  on public.spot_reports for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Admins manage reports"
  on public.spot_reports for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 5. Curated Surfskate Shops (managed manually via Supabase Studio)
create table if not exists public.shops (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  address text not null,
  url text not null default '',
  brands text[] not null default '{}',
  demo_available boolean not null default false,
  is_partner boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.shops enable row level security;

create policy "Public can read shops"
  on public.shops for select using (true);

create policy "Admins manage shops"
  on public.shops for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 6. Storage bucket for compressed spot photos
insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', true)
on conflict (id) do nothing;

create policy "Public read spot photos"
  on storage.objects for select using (bucket_id = 'spot-photos');

create policy "Authenticated upload spot photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'spot-photos');

-- 7. Cologne Seed Data
insert into public.spots (id, name, lat, lng, spot_type, access_type, surface_avg, rating_count, rain_safe, lit_night, note, author_nickname)
values
  ('cgn-zoobruecke', 'Unter der Zoobrücke (Rheinpark)', 50.95286, 6.98081, 'skatepark', 'public', 4.5, 3, true, false, 'Überdacht durch die Brücke — bester Regen-Spot in Köln mit Wellen, Wobbles und Curbs. Morgens sehr entspannt.', 'Caro_CGN'),
  ('cgn-salatschuessel', 'Salatschüssel Ehrenfeld (Takufeld)', 50.95910, 6.90807, 'skatepark', 'skatepark', 4.8, 4, false, false, 'Feiner Yamato-Beton mit runden Wellen, Banks und Quarterpipes. Perfekt für Cutbacks und Pump-Lines.', 'Jan_S'),
  ('cgn-the-wave', 'The Wave Höhenberg', 50.94383, 7.03084, 'skatepark', 'skatepark', 4.7, 2, false, false, 'Moderner Beton-Flowpark mit Speed-Bumps, Banks und Mini-Bowl. Sehr glatter Belag, am Wochenende oft voll.', 'Matti_K'),
  ('cgn-north-brigade', 'North Brigade (Owl Bowl)', 50.98480, 6.95983, 'skatepark', 'skatepark', 4.9, 2, false, true, '2.800 m² Beton inkl. Snakerun & Owl Bowl. Nur bei trockenem Wetter, 3 € Eintritt, keine Scooter.', 'Jan_S'),
  ('cgn-mediapark', 'Mediapark Asphalt-Welle', 50.94806, 6.94303, 'bank', 'public', 4.2, 2, false, true, 'Leichtes Gefälle und geschwungener Asphalt am Mediapark — ideal für flache Carving- und Cutback-Drills.', 'Lena_R'),
  ('cgn-kap686', 'KAP686 Rheinauhafen', 50.91894, 6.96891, 'flatground', 'public', 4.3, 2, false, true, 'Große Steinplatten-Plaza direkt am Rhein. Keine Transitions, aber viel Platz für Flatground-Pumping und Snap-Drills.', 'Timo_506'),
  ('cgn-porz-pumptrack', 'Asphalt Pumptrack Glashüttenpark (Porz)', 50.88820, 7.06043, 'pumptrack', 'public', 4.8, 1, false, false, 'Neuer permanenter Asphalt-Pumptrack nahe Bahnlinie 7 Porz-Markt. Super rollender Asphalt.', 'Matti_K'),
  ('cgn-ehrenfeld-pumptrack', 'Pumptrack BSA Ehrenfeld', 50.94897, 6.93098, 'pumptrack', 'public', 4.0, 1, false, true, 'Modularer Pumptrack mit Wellenelementen auf Asphaltfläche. Helmpflicht (7–22 Uhr).', 'Caro_CGN'),
  ('cgn-keupstrasse', 'Skatepark Keupstraße', 50.96699, 7.00520, 'skatepark', 'skatepark', 4.6, 1, false, false, 'Kompakter Betonpark von Yamato Living Ramps (450 m²) mit flachen, verspielten Transitions.', 'Timo_506'),
  ('cgn-lentpark', 'Lentpark Skatepark', 50.95863, 6.96440, 'skatepark', 'skatepark', 4.4, 1, false, false, 'Schattiger Betonpark (Skateboard-only, keine Scooter/BMX). Schöne Banks und Quarterpipes.', 'Lena_R')
on conflict (id) do nothing;

insert into public.shops (id, name, lat, lng, address, url, brands, demo_available, is_partner)
values
  ('shop-concretewave', 'Concretewave Skateshop', 50.95114, 6.92693, 'Subbelrather Str. 140, 50823 Köln', 'https://concretewave.de', array['Carver', 'YOW', 'Loaded', 'Slide'], true, true),
  ('shop-frittboards', 'Frittboards Surfshop', 50.95554, 6.90726, 'Venloer Str. 510, 50825 Köln', 'https://frittboards.de', array['YOW', 'Long Island', 'Norden'], false, false),
  ('shop-titus-cgn', 'TITUS Köln', 50.93561, 6.95181, 'Cäcilienstraße 30, 50667 Köln', 'https://www.titus.de', array['YOW', 'Long Island', 'TITUS'], false, false),
  ('shop-bluetomato-cgn', 'Blue Tomato Shop Köln', 50.93847, 6.94162, 'Ehrenstraße 74, 50672 Köln', 'https://www.blue-tomato.com', array['Carver', 'YOW'], false, false),
  ('shop-pivot', 'Pivot Skateshop', 50.93892, 6.93328, 'Brüsseler Platz 22, 50674 Köln', 'https://pivot-skateshop.de', array['Street Skate', 'YOW (Promo)'], false, false)
on conflict (id) do nothing;
