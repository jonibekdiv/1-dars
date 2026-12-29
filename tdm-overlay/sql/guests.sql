-- Players who sign up by the link / QR ('j') and votes of the viewers ('v'). Closed table (RLS, no policies);
-- reachable only through the functions below. The room decides (its public state) whether sign-up / voting is open.
create table if not exists public.tdm_guests (
  id bigint generated always as identity primary key,
  room text not null references public.tdm_rooms (room) on delete cascade,
  kind text not null check (kind in ('j', 'v')),
  duel text not null default '',
  dev text not null check (dev ~ '^[a-z0-9]{16,40}$'),
  d jsonb not null,
  at timestamptz not null default now(),
  unique (room, kind, duel, dev)
);
alter table public.tdm_guests enable row level security;
revoke all on public.tdm_guests from anon, authenticated;

-- 'ok' | 'closed' | 'full' | 'bad'; one open request per device, a second one replaces it
create or replace function public.tdm_join(r text, dv text, nm text, fl text, g text) returns text
language plpgsql security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(nm, ''), '[[:cntrl:]]', '', 'g')); k text := btrim(regexp_replace(coalesce(g, ''), '[[:cntrl:]]', '', 'g'));
begin
  if coalesce(dv, '') !~ '^[a-z0-9]{16,40}$' or length(n) not between 1 and 18 or length(k) not between 1 and 24 or coalesce(fl, '') !~ '^([a-z]{2})?$' then return 'bad'; end if;
  perform 1 from public.tdm_rooms where room = r and data ->> 'join' = 'true' for share;
  if not found then return 'closed'; end if;
  if (select count(*) from public.tdm_guests where room = r and kind = 'j' and dev <> dv) >= 100 then return 'full'; end if;
  insert into public.tdm_guests (room, kind, dev, d) values (r, 'j', dv, jsonb_build_object('name', n, 'flag', coalesce(fl, ''), 'g', k))
    on conflict (room, kind, duel, dev) do update set d = excluded.d, at = now();
  return 'ok';
end $$;

-- the requests, for the holder of the control-panel key only; null = wrong key
create or replace function public.tdm_joins(r text, k text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select (select coalesce(jsonb_agg(g.d || jsonb_build_object('id', g.id) order by g.id), '[]'::jsonb) from public.tdm_guests g where g.room = r and g.kind = 'j')
  from public.tdm_rooms t where t.room = r and t.key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex');
$$;

-- takes one request off the list; true only for the first who does it
create or replace function public.tdm_join_done(r text, k text, i bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.tdm_rooms t where t.room = r and t.key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex');
  if not found then return false; end if;
  delete from public.tdm_guests where id = i and room = r and kind = 'j';
  return found;
end $$;

-- one vote per device and duel (it can be changed while voting is open: until the first map ends or 10 kills)
create or replace function public.tdm_vote(r text, dl text, dv text, x text) returns text
language plpgsql security definer set search_path = '' as $$
declare s jsonb;
begin
  if coalesce(dv, '') !~ '^[a-z0-9]{16,40}$' or coalesce(x, '') not in ('a', 'b') then return 'bad'; end if;
  select data into s from public.tdm_rooms where room = r;
  if s is null or s ->> 'vote' is distinct from 'true' or s ->> 'did' is distinct from dl or jsonb_array_length(s -> 'res') > 0
     or (s ->> 'sa')::int + (s ->> 'sb')::int >= 10 then return 'closed'; end if;
  delete from public.tdm_guests where room = r and kind = 'v' and duel <> dl;
  if (select count(*) from public.tdm_guests where room = r and kind = 'v' and dev <> dv) >= 20000 then return 'full'; end if;
  insert into public.tdm_guests (room, kind, duel, dev, d) values (r, 'v', dl, dv, to_jsonb(x))
    on conflict (room, kind, duel, dev) do update set d = excluded.d;
  return 'ok';
end $$;

create or replace function public.tdm_votes(r text, dl text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('a', count(*) filter (where d = '"a"'::jsonb), 'b', count(*) filter (where d = '"b"'::jsonb)) from public.tdm_guests where room = r and kind = 'v' and duel = dl;
$$;

revoke execute on function public.tdm_join(text, text, text, text, text), public.tdm_joins(text, text), public.tdm_join_done(text, text, bigint), public.tdm_vote(text, text, text, text), public.tdm_votes(text, text) from public;
grant execute on function public.tdm_join(text, text, text, text, text), public.tdm_joins(text, text), public.tdm_join_done(text, text, bigint), public.tdm_vote(text, text, text, text), public.tdm_votes(text, text) to anon, authenticated;
