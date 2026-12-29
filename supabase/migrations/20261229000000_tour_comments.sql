begin;
set search_path = public, extensions;

create table public.tour_comments (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references public.tours(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_nickname text not null default 'Rider' check (length(author_nickname) between 1 and 24),
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index tour_comments_tour_created_idx on public.tour_comments(tour_id, created_at asc);
create index tour_comments_author_created_idx on public.tour_comments(author_id, created_at desc);

alter table public.tour_comments enable row level security;
revoke all on public.tour_comments from anon, authenticated;
grant all on public.tour_comments to service_role;
grant select on public.tour_comments to anon, authenticated;
grant delete on public.tour_comments to authenticated;

create policy "read visible tour comments" on public.tour_comments for select using (
  author_id = auth.uid()
  or (
    exists (select 1 from public.tours t where t.id = tour_id)
    and not exists (select 1 from public.blocked_contributors b where b.user_id = auth.uid() and b.blocked_id = author_id)
  )
);
create policy "delete own comment or on own tour" on public.tour_comments for delete to authenticated using (
  author_id = auth.uid()
  or exists (select 1 from public.tours t where t.id = tour_id and t.owner_id = auth.uid())
);

-- Read comments for any tour the caller can access (public, own, or valid share token).
create or replace function public.read_tour_comments(p_tour_id uuid, p_token uuid default null)
returns setof jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare t public.tours;
begin
  select * into t from public.tours where id = p_tour_id;
  if not found then return; end if;
  if exists (select 1 from public.blocked_contributors b where b.user_id = auth.uid() and b.blocked_id = t.owner_id) then return; end if;
  if t.owner_id is distinct from auth.uid() and t.visibility <> 'public' and not exists (select 1 from public.tour_share_links s where s.tour_id = t.id and s.token = p_token) then return; end if;
  return query
    select to_jsonb(c)
    from public.tour_comments c
    where c.tour_id = t.id
      and not exists (select 1 from public.blocked_contributors b where b.user_id = auth.uid() and b.blocked_id = c.author_id)
    order by c.created_at asc
    limit 200;
end;
$$;
revoke all on function public.read_tour_comments(uuid, uuid) from public;
grant execute on function public.read_tour_comments(uuid, uuid) to anon, authenticated;

-- Add a comment to any tour the authenticated caller can access (public, own, or valid share token).
create or replace function public.add_tour_comment(p_tour_id uuid, p_body text, p_token uuid default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  t public.tours;
  clean text := trim(coalesce(p_body, ''));
  nickname text;
  inserted public.tour_comments;
begin
  if uid is null then raise exception 'Sign in to comment' using errcode = '42501'; end if;
  if length(clean) < 1 or length(clean) > 500 then raise exception 'Comment must be 1 to 500 characters'; end if;
  select * into t from public.tours where id = p_tour_id;
  if not found then raise exception 'Tour unavailable' using errcode = '42501'; end if;
  if exists (select 1 from public.blocked_contributors b where b.user_id = uid and b.blocked_id = t.owner_id) then raise exception 'Tour unavailable' using errcode = '42501'; end if;
  if t.owner_id is distinct from uid and t.visibility <> 'public' and not exists (select 1 from public.tour_share_links s where s.tour_id = t.id and s.token = p_token) then raise exception 'Tour unavailable' using errcode = '42501'; end if;
  if (select count(*) from public.tour_comments where author_id = uid and created_at > now() - interval '1 day') >= 50 then raise exception 'Daily comment limit reached'; end if;
  select left(coalesce(nullif(raw_user_meta_data->>'nickname', ''), 'Rider'), 24) into nickname from auth.users where id = uid;
  insert into public.tour_comments(tour_id, author_id, author_nickname, body)
  values (t.id, uid, nickname, clean)
  returning * into inserted;
  return to_jsonb(inserted);
end;
$$;
revoke all on function public.add_tour_comment(uuid, text, uuid) from public;
grant execute on function public.add_tour_comment(uuid, text, uuid) to authenticated;

commit;
