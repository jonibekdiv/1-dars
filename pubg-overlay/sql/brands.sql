-- A streamer's own badge (logo + name), tied to the login: entered once, shown in every tournament.
-- The table is closed; it is reached only through the two functions below.
create table if not exists public.overlay_brands (
  login text primary key,
  data jsonb not null,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.overlay_brands enable row level security;
revoke all on public.overlay_brands from anon, authenticated;

-- same rule as brandKey() in js/admin.js
create or replace function public.overlay_brand_login(em text) returns text
language sql immutable set search_path to '' as $$
  select regexp_replace(regexp_replace(lower(coalesce(em, '')), '@pgo\.login$', ''), '[^a-z0-9._-]+', '-', 'g');
$$;

-- anyone may read one badge by its login (the overlay in OBS is not signed in).
-- `since` = the version the caller already has: then only {"at"} comes back, without the picture
create or replace function public.overlay_brand(l text, since text default null) returns jsonb
language sql stable security definer set search_path to '' as $$
  select case when b.updated_at::text = since then jsonb_build_object('at', b.updated_at::text)
              else jsonb_build_object('at', b.updated_at::text, 'data', b.data) end
  from public.overlay_brands b where b.login = l;
$$;

-- a signed-in user writes only the badge of their own login; the login comes from the session, never from the page
create or replace function public.overlay_brand_set(d jsonb) returns text
language plpgsql security definer set search_path to '' as $$
declare l text := public.overlay_brand_login(auth.jwt() ->> 'email');
begin
  if l = '' then return 'Avval kiring'; end if;
  if d is null or jsonb_typeof(d) <> 'object' or length(d::text) > 1500000 then return 'Logo juda katta'; end if;
  insert into public.overlay_brands (login, data) values (l, jsonb_build_object(
    'name', left(coalesce(d->>'name', ''), 40), 'logo', coalesce(d->>'logo', ''), 'pos', coalesce(d->>'pos', 'tl'),
    'size', coalesce(d->>'size', 'm'), 'on', coalesce(d->>'on', 'true') <> 'false'))
  on conflict (login) do update set data = excluded.data, updated_at = clock_timestamp();
  return null;
end;
$$;
revoke all on function public.overlay_brand_set(jsonb) from public, anon;
grant execute on function public.overlay_brand_set(jsonb) to authenticated;
revoke all on function public.overlay_brand(text, text) from public;
grant execute on function public.overlay_brand(text, text) to anon, authenticated;

-- badges entered per tournament so far: the newest one of each login
insert into public.overlay_brands (login, data, updated_at)
select distinct on (key) substr(key, 7), data, updated_at from public.overlay_state
where key like 'brand:%' and data ? 'name' order by key, updated_at desc
on conflict (login) do nothing;
