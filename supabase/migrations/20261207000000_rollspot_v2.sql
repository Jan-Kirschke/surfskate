begin;
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
set search_path = public, extensions;

-- Additive migration: legacy spot tables and device data are not destroyed.
create table if not exists public.shops (
  id text primary key, name text not null, lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180), address text not null,
  url text not null default '', brands text[] not null default '{}', demo_available boolean not null default false,
  is_partner boolean not null default false, created_at timestamptz not null default now()
);
alter table public.shops enable row level security;
drop policy if exists "v2 shops readable" on public.shops;
create policy "v2 shops readable" on public.shops for select using (true);
grant select on public.shops to anon, authenticated;

create table public.tours (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  region text not null default '' check (length(region) <= 80),
  tour_type text not null check (tour_type in ('cruise','carve','bank-run','pumptrack')),
  surface integer not null check (surface between 1 and 5),
  rain_safe text not null check (rain_safe in ('no','partial','yes')),
  lit_night boolean not null default false,
  traffic text not null check (traffic in ('low','medium','high')),
  note text not null default '' check (length(note) <= 500),
  tags text[] not null default '{}' check (tags <@ array['Flat','Carve','Bank','Pumptrack','Rain-safe']::text[] and cardinality(tags) <= 5),
  geometry jsonb not null,
  route geometry(MultiLineString,4326) generated always as (st_geomfromgeojson(geometry)) stored,
  distance_m double precision generated always as (st_length(st_geomfromgeojson(geometry)::geography)) stored,
  duration_s integer not null check (duration_s between 1 and 604800),
  elevation jsonb not null default '[]' check (jsonb_typeof(elevation) = 'array' and jsonb_array_length(elevation) <= 80),
  visibility text not null check (visibility in ('public','link-only')),
  author_nickname text not null default 'Rider' check (length(author_nickname) between 1 and 24),
  created_at timestamptz not null default now(),
  check (st_isvalid(route) and distance_m >= 5 and distance_m <= 2000000)
);
create index tours_route_idx on public.tours using gist(route);
create index tours_owner_idx on public.tours(owner_id);
create index tours_created_idx on public.tours(created_at desc);

create table public.tour_waypoints (
  id uuid primary key, tour_id uuid not null references public.tours(id) on delete cascade,
  kind text not null check (kind in ('bank','transition','smooth','hazard','covered')),
  lat double precision not null check (lat between -90 and 90), lng double precision not null check (lng between -180 and 180),
  time double precision not null check (time >= 0 and time < 4102444800000),
  photo_path text, position integer not null
);
create index waypoints_tour_idx on public.tour_waypoints(tour_id);
create table public.tour_share_links (
  tour_id uuid primary key references public.tours(id) on delete cascade,
  token uuid not null unique default gen_random_uuid()
);
create table public.tour_reports (
  tour_id uuid not null references public.tours(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (length(reason) between 1 and 500), created_at timestamptz not null default now(),
  primary key(tour_id,reporter_id)
);
create table public.blocked_contributors (
  user_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  primary key(user_id,blocked_id), check(user_id <> blocked_id)
);

alter table public.tours enable row level security;
alter table public.tour_waypoints enable row level security;
alter table public.tour_share_links enable row level security;
alter table public.tour_reports enable row level security;
alter table public.blocked_contributors enable row level security;
revoke all on public.tours,public.tour_waypoints,public.tour_share_links,public.tour_reports,public.blocked_contributors from anon,authenticated;
grant all on public.tours,public.tour_waypoints,public.tour_share_links,public.tour_reports,public.blocked_contributors to service_role;
grant select on public.tours,public.tour_waypoints to anon,authenticated;
grant select on public.tour_share_links to authenticated;
grant select,insert,update on public.tour_reports to authenticated;
grant select,insert,delete on public.blocked_contributors to authenticated;
-- Public tour policies consult this table; its RLS still hides every anonymous row.
grant select on public.blocked_contributors to anon;
create policy "read own blocks" on public.blocked_contributors for select to authenticated using(user_id=auth.uid());
create policy "add own blocks" on public.blocked_contributors for insert to authenticated with check(user_id=auth.uid());
create policy "remove own blocks" on public.blocked_contributors for delete to authenticated using(user_id=auth.uid());
create policy "public tours excluding blocked contributors" on public.tours for select using(
  visibility='public' and not exists(select 1 from public.blocked_contributors b where b.user_id=auth.uid() and b.blocked_id=owner_id)
);
create policy "owners read own tours" on public.tours for select to authenticated using(owner_id=auth.uid());
create policy "waypoints inherit tour visibility" on public.tour_waypoints for select using(exists(select 1 from public.tours t where t.id=tour_id));
create policy "only owners read share tokens" on public.tour_share_links for select to authenticated using(exists(select 1 from public.tours t where t.id=tour_id and t.owner_id=auth.uid()));
create policy "read own reports" on public.tour_reports for select to authenticated using(reporter_id=auth.uid());
create policy "submit report" on public.tour_reports for insert to authenticated with check(reporter_id=auth.uid() and exists(select 1 from public.tours t where t.id=tour_id));
create policy "update own report" on public.tour_reports for update to authenticated using(reporter_id=auth.uid()) with check(reporter_id=auth.uid());

create or replace function public.tours_in_view(p_west double precision,p_south double precision,p_east double precision,p_north double precision,p_query text default '')
returns setof jsonb language sql stable security invoker set search_path=public,extensions as $$
  select (to_jsonb(t)-'route') || jsonb_build_object('waypoints',coalesce((select jsonb_agg(to_jsonb(w)-'tour_id'-'position' order by w.position) from public.tour_waypoints w where w.tour_id=t.id),'[]'::jsonb))
  from public.tours t
  where (case when length(trim(p_query))>0 then
    lower(t.title||' '||t.region||' '||t.note||' '||array_to_string(t.tags,' ')) like '%'||lower(left(p_query,100))||'%'
    else (p_south between -90 and 90 and p_north between -90 and 90 and p_south<=p_north and p_west between -180 and 180 and p_east between -180 and 180 and
      case when p_west<=p_east then st_intersects(t.route,st_makeenvelope(p_west,p_south,p_east,p_north,4326))
      else st_intersects(t.route,st_makeenvelope(p_west,p_south,180,p_north,4326)) or st_intersects(t.route,st_makeenvelope(-180,p_south,p_east,p_north,4326)) end) end)
  order by t.created_at desc limit 300;
$$;
revoke all on function public.tours_in_view(double precision,double precision,double precision,double precision,text) from public;
grant execute on function public.tours_in_view(double precision,double precision,double precision,double precision,text) to anon,authenticated;

create or replace function public.read_shared_tour(p_id uuid,p_token uuid default null)
returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
declare t public.tours;
begin
  select * into t from public.tours where id=p_id;
  if not found then return null; end if;
  if exists(select 1 from public.blocked_contributors b where b.user_id=auth.uid() and b.blocked_id=t.owner_id) then return null; end if;
  if t.owner_id is distinct from auth.uid() and t.visibility<>'public' and not exists(select 1 from public.tour_share_links s where s.tour_id=t.id and s.token=p_token) then return null; end if;
  return (to_jsonb(t)-'route') || jsonb_build_object('waypoints',coalesce((select jsonb_agg(to_jsonb(w)-'tour_id'-'position' order by w.position) from public.tour_waypoints w where w.tour_id=t.id),'[]'::jsonb));
end;
$$;
revoke all on function public.read_shared_tour(uuid,uuid) from public;
grant execute on function public.read_shared_tour(uuid,uuid) to anon,authenticated;

create or replace function public.publish_tour(p_tour jsonb)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  uid uuid:=auth.uid(); tid uuid:=(p_tour->>'id')::uuid; t public.tours; point jsonb; segment jsonb; wp jsonb; item jsonb; idx integer:=0; wid uuid; photo text; nickname text;
begin
  if uid is null then raise exception 'Sign in to publish' using errcode='42501'; end if;
  if exists(select 1 from public.tours where id=tid and owner_id<>uid) then raise exception 'Not your tour' using errcode='42501'; end if;
  if not exists(select 1 from public.tours where id=tid) and (select count(*) from public.tours where owner_id=uid and created_at>now()-interval '1 day')>=20 then raise exception 'Daily publishing limit reached'; end if;
  if coalesce(p_tour#>>'{geometry,type}','')<>'MultiLineString' or jsonb_typeof(p_tour#>'{geometry,coordinates}') is distinct from 'array' or jsonb_array_length(p_tour#>'{geometry,coordinates}')<1 then raise exception 'Invalid route geometry'; end if;
  for segment in select value from jsonb_array_elements(p_tour#>'{geometry,coordinates}') loop
    if jsonb_typeof(segment)<>'array' or jsonb_array_length(segment)<2 then raise exception 'Each recorded segment needs two points'; end if;
    for point in select value from jsonb_array_elements(segment) loop
      idx:=idx+1;
      if idx>100000 or jsonb_typeof(point)<>'array' or jsonb_array_length(point)<>2 or jsonb_typeof(point->0)<>'number' or jsonb_typeof(point->1)<>'number' or (point->>0)::numeric not between -180 and 180 or (point->>1)::numeric not between -90 and 90 then raise exception 'Invalid route coordinates'; end if;
    end loop;
  end loop;
  if jsonb_typeof(p_tour->'waypoints') is distinct from 'array' or jsonb_array_length(p_tour->'waypoints')>100 or (select count(*) from jsonb_array_elements(p_tour->'waypoints') w where w->>'photo_path' is not null)>3 then raise exception 'Invalid waypoints or too many photos'; end if;
  if jsonb_typeof(p_tour->'elevation') is distinct from 'array' or jsonb_array_length(p_tour->'elevation')>80 then raise exception 'Invalid elevation profile'; end if;
  for item in select value from jsonb_array_elements(p_tour->'elevation') loop
    if jsonb_typeof(item)<>'number' or item::text::numeric not between -500 and 10000 then raise exception 'Invalid elevation'; end if;
  end loop;
  select left(coalesce(nullif(raw_user_meta_data->>'nickname',''),'Rider'),24) into nickname from auth.users where id=uid;
  insert into public.tours(id,owner_id,title,region,tour_type,surface,rain_safe,lit_night,traffic,note,tags,geometry,duration_s,elevation,visibility,author_nickname)
  values(tid,uid,trim(p_tour->>'title'),coalesce(p_tour->>'region',''),p_tour->>'tour_type',(p_tour->>'surface')::integer,p_tour->>'rain_safe',(p_tour->>'lit_night')::boolean,p_tour->>'traffic',coalesce(p_tour->>'note',''),array(select jsonb_array_elements_text(p_tour->'tags')),p_tour->'geometry',(p_tour->>'duration_s')::integer,p_tour->'elevation',p_tour->>'visibility',nickname)
  on conflict(id) do update set title=excluded.title,region=excluded.region,tour_type=excluded.tour_type,surface=excluded.surface,rain_safe=excluded.rain_safe,lit_night=excluded.lit_night,traffic=excluded.traffic,note=excluded.note,tags=excluded.tags,geometry=excluded.geometry,duration_s=excluded.duration_s,elevation=excluded.elevation,visibility=excluded.visibility,author_nickname=excluded.author_nickname where tours.owner_id=uid;
  if not found then raise exception 'Not your tour' using errcode='42501'; end if;
  delete from public.tour_waypoints where tour_id=tid;
  idx:=0;
  for wp in select value from jsonb_array_elements(p_tour->'waypoints') loop
    wid:=(wp->>'id')::uuid; photo:=wp->>'photo_path';
    if photo is not null and photo<>uid::text||'/'||tid::text||'/'||wid::text||'.webp' then raise exception 'Photo path does not belong to this tour'; end if;
    insert into public.tour_waypoints(id,tour_id,kind,lat,lng,time,photo_path,position) values(wid,tid,wp->>'kind',(wp->>'lat')::double precision,(wp->>'lng')::double precision,(wp->>'time')::double precision,photo,idx);
    idx:=idx+1;
  end loop;
  insert into public.tour_share_links(tour_id) values(tid) on conflict do nothing;
  select * into t from public.tours where id=tid;
  return (to_jsonb(t)-'route') || jsonb_build_object('waypoints',coalesce((select jsonb_agg(to_jsonb(w)-'tour_id'-'position' order by w.position) from public.tour_waypoints w where w.tour_id=tid),'[]'::jsonb),'share_token',(select token from public.tour_share_links where tour_id=tid));
end;
$$;
revoke all on function public.publish_tour(jsonb) from public;
grant execute on function public.publish_tour(jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('tour-photos','tour-photos',false,2097152,array['image/webp'])
on conflict(id) do update set public=false,file_size_limit=2097152,allowed_mime_types=array['image/webp'];
create policy "v2 upload own photo paths" on storage.objects for insert to authenticated with check(bucket_id='tour-photos' and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
create policy "v2 update own photos" on storage.objects for update to authenticated using(bucket_id='tour-photos' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='tour-photos' and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
create policy "v2 owner or public photo read" on storage.objects for select using(bucket_id='tour-photos' and ((storage.foldername(name))[1]=auth.uid()::text or exists(select 1 from public.tour_waypoints w join public.tours t on t.id=w.tour_id where w.photo_path=name and t.visibility='public')));
create policy "v2 delete own photos" on storage.objects for delete to authenticated using(bucket_id='tour-photos' and (storage.foldername(name))[1]=auth.uid()::text);

insert into public.shops(id,name,lat,lng,address,url,brands,demo_available,is_partner) values
('shop-concretewave','Concretewave Skateshop',50.95114,6.92693,'Subbelrather Str. 140, 50823 Köln','https://concretewave.de',array['Carver','YOW','Loaded','Slide'],true,false),
('shop-frittboards','Frittboards Surfshop',50.95554,6.90726,'Venloer Str. 510, 50825 Köln','https://frittboards.de',array['YOW','Long Island','Norden'],false,false),
('shop-titus-cgn','TITUS Köln',50.93561,6.95181,'Cäcilienstraße 30, 50667 Köln','https://www.titus.de',array['YOW','Long Island','TITUS'],false,false),
('shop-bluetomato-cgn','Blue Tomato Shop Köln',50.93847,6.94162,'Ehrenstraße 74, 50672 Köln','https://www.blue-tomato.com',array['Carver','YOW'],false,false),
('shop-pivot','Pivot Skateshop',50.93892,6.93328,'Brüsseler Platz 22, 50674 Köln','https://pivot-skateshop.de',array['YOW'],false,false)
on conflict(id) do nothing;
commit;
