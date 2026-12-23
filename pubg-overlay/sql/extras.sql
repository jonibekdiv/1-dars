-- 1) Captain's form, 2) prediction game, 3) daily backups.
-- All three tables are closed (row level security without rules): they are reached only through the functions below.

create or replace function public.overlay_can_manage(r text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.is_overlay_owner() or public.is_room_admin(r), false);   -- owner or admin of the tournament, not a streamer
$$;
revoke all on function public.overlay_can_manage(text) from public, anon;
grant execute on function public.overlay_can_manage(text) to authenticated;

-- ---------- 1) the captain fills in the team on the phone; an admin accepts it ----------
create table if not exists public.overlay_team_forms (
  room text not null,
  team text not null check (length(team) between 1 and 40),
  token text not null unique,
  data jsonb,
  status text not null default 'open' check (status in ('open', 'sent', 'ok', 'no')),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (room, team)
);
alter table public.overlay_team_forms enable row level security;
revoke all on public.overlay_team_forms from anon, authenticated;

-- makes the missing links and returns every form of the tournament
create or replace function public.overlay_forms(r text, teams text[] default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.overlay_can_manage(r) then return null; end if;
  if cardinality(teams) > 200 then return null; end if;
  insert into public.overlay_team_forms (room, team, token)
    select r, x, replace(gen_random_uuid()::text, '-', '') from unnest(teams) x where length(x) between 1 and 40
    on conflict do nothing;
  return (select coalesce(jsonb_agg(jsonb_build_object('team', f.team, 'k', f.token, 'status', f.status, 'at', f.updated_at::text,
      'data', case when f.status = 'sent' then f.data end)), '[]') from public.overlay_team_forms f where f.room = r);
end;
$$;

create or replace function public.overlay_form_get(k text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('room', f.room, 'team', f.team, 'status', f.status, 'data', f.data)
  from public.overlay_team_forms f where f.token = k;
$$;

create or replace function public.overlay_form_send(k text, d jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare f public.overlay_team_forms; pl jsonb; lg text := coalesce(d->>'logo', '');
begin
  select * into f from public.overlay_team_forms where token = k for update;
  if not found then return 'Havola eskirgan. Admindan yangisini so''rang'; end if;
  if d is null or jsonb_typeof(d) <> 'object' or length(d::text) > 900000 then return 'Logo juda katta'; end if;
  if f.status = 'sent' and f.updated_at > clock_timestamp() - interval '2 seconds' then return 'Biroz kutib, qayta yuboring'; end if;
  if length(btrim(coalesce(d->>'name', ''))) not between 1 and 40 then return 'Jamoa nomini yozing (40 belgigacha)'; end if;
  if lg <> '' and lg !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' then return 'Logo rasmi noto''g''ri'; end if;
  if jsonb_typeof(d->'players') is distinct from 'array' then return 'O''yinchilar ro''yxati noto''g''ri'; end if;
  select coalesce(jsonb_agg(left(btrim(x), 24)), '[]') into pl
    from (select x from jsonb_array_elements_text(d->'players') with ordinality q(x, i) where btrim(x) <> '' order by i limit 6) s;
  if jsonb_array_length(pl) = 0 then return 'Kamida bitta o''yinchini yozing'; end if;
  update public.overlay_team_forms set status = 'sent', updated_at = clock_timestamp(), data = jsonb_build_object(
    'name', btrim(d->>'name'), 'tag', left(btrim(coalesce(d->>'tag', '')), 8),
    'flag', case when d->>'flag' ~ '^[a-z]{2}$' then d->>'flag' else '' end, 'logo', lg, 'players', pl)
    where token = k;
  return null;
end;
$$;

-- s = 'ok' | 'no'; ver = the version the admin looked at: a newer one is never marked unseen
create or replace function public.overlay_form_mark(r text, t text, s text, ver text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.overlay_can_manage(r) then return 'Ruxsat yo''q'; end if;
  if s not in ('ok', 'no') then return 'Holat noto''g''ri'; end if;
  update public.overlay_team_forms set status = s, updated_at = clock_timestamp()
    where room = r and team = t and status = 'sent' and updated_at::text = ver;
  if not found then return 'Sardor yangi ma''lumot yubordi, qayta ko''ring'; end if;
  return null;
end;
$$;

-- ---------- 2) viewers guess the winner of the next match ----------
create table if not exists public.overlay_predictions (
  room text not null,
  match text not null check (length(match) <= 80),     -- stage:number
  device text not null check (length(device) between 8 and 64),
  nick text not null check (length(nick) between 2 and 20),
  team text not null check (length(team) <= 40),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (room, match, device)
);
alter table public.overlay_predictions enable row level security;
revoke all on public.overlay_predictions from anon, authenticated;

-- the match that can be guessed right now, or null: not started, nobody has a kill yet, not finished before
create or replace function public.overlay_predict_open(r text) returns text
language sql stable security definer set search_path = '' as $$
  select (p.data->>'stageId') || ':' || (l.data->>'matchNo')
  from public.overlay_state l join public.overlay_state p on p.room = l.room and p.key = 'pub'
  where l.room = r and l.key = 'live' and coalesce(p.data->>'predict', 'true') = 'true'
    and coalesce(l.data->>'startedAt', '') = ''
    and not exists (select 1 from jsonb_each(case when jsonb_typeof(l.data->'players') = 'object' then l.data->'players' else '{}' end) x
      where x.value->>'st' = 'd' or coalesce(x.value->>'k', '0') <> '0')
    and not exists (select 1 from public.overlay_state h, jsonb_array_elements(case when jsonb_typeof(h.data->'matches') = 'array' then h.data->'matches' else '[]' end) m
      where h.room = r and h.key = 'history' and coalesce(m->>'sid', 'main') = p.data->>'stageId' and m->>'no' = l.data->>'matchNo');
$$;

create or replace function public.overlay_predict(r text, d text, n text, t text) returns text
language plpgsql security definer set search_path = '' as $$
declare m text := public.overlay_predict_open(r); nk text := btrim(regexp_replace(coalesce(n, ''), '[[:cntrl:][:space:]]+', ' ', 'g'));
begin
  if m is null then return 'Bu match uchun bashorat yopildi'; end if;
  if length(nk) not between 2 and 20 then return 'Ismingizni yozing (2–20 belgi)'; end if;
  if length(coalesce(d, '')) not between 8 and 64 then return 'Qurilma aniqlanmadi'; end if;
  if not exists (select 1 from public.overlay_state s, jsonb_array_elements(s.data->'teams') x
      where s.room = r and s.key = 'pub' and x->>'id' = t) then return 'Jamoa topilmadi'; end if;
  if (select count(*) from public.overlay_predictions p where p.room = r and p.match = m) >= 20000 then return 'Bashoratlar soni chegaraga yetdi'; end if;
  insert into public.overlay_predictions (room, match, device, nick, team) values (r, m, d, nk, t)
    on conflict (room, match, device) do update set nick = excluded.nick, team = excluded.team, updated_at = clock_timestamp();
  return null;
end;
$$;

-- 1st place = 10 points, 2nd and 3rd = 3. Device ids never leave the database.
create or replace function public.overlay_predict_board(r text, d text default '') returns jsonb
language sql stable security definer set search_path = '' as $$
  with res as (
    select coalesce(m->>'sid', 'main') || ':' || (m->>'no') as match, x.key as team, x.value->>'place' as place
    from public.overlay_state h, jsonb_array_elements(case when jsonb_typeof(h.data->'matches') = 'array' then h.data->'matches' else '[]' end) m,
      jsonb_each(case when jsonb_typeof(m->'teams') = 'object' then m->'teams' else '{}' end) x
    where h.room = r and h.key = 'history'
  ), sc as (
    select p.device, (array_agg(p.nick order by p.updated_at desc))[1] as nick, count(*) as n,
      count(*) filter (where s.place = '1') as hits,
      sum(case when s.place = '1' then 10 when s.place in ('2', '3') then 3 else 0 end) as pts
    from public.overlay_predictions p join res s on s.match = p.match and s.team = p.team
    where p.room = r group by p.device
  ), rk as (select *, rank() over (order by pts desc, hits desc, n asc) as pos from sc),
  op as (select public.overlay_predict_open(r) as match)
  select jsonb_build_object(
    'match', (select match from op),
    'count', (select count(*) from public.overlay_predictions p, op where p.room = r and p.match = op.match),
    'mine', (select p.team from public.overlay_predictions p, op where p.room = r and p.match = op.match and p.device = d),
    'me', (select jsonb_build_object('pos', pos, 'pts', pts, 'hits', hits, 'n', n) from rk where device = d),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('pos', pos, 'nick', nick, 'pts', pts, 'hits', hits, 'n', n, 'me', device = d) order by pos, nick), '[]')
      from (select * from rk where pts > 0 order by pos, nick limit 50) z));
$$;

-- ---------- 3) backups: every night, and before a restore ----------
create table if not exists public.overlay_backups (
  id bigint generated always as identity primary key,
  room text not null,
  kind text not null default 'auto' check (kind in ('auto', 'manual')),
  data jsonb not null,
  matches int not null default 0,
  teams int not null default 0,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists overlay_backups_room on public.overlay_backups (room, created_at desc);
alter table public.overlay_backups enable row level security;
revoke all on public.overlay_backups from anon, authenticated;

create or replace function public.overlay_backup_room(r text, kd text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare d jsonb;
begin
  -- nothing changed since the last copy: older copies are not pushed out by equal ones
  if not exists (select 1 from public.overlay_state s where s.room = r and s.key in ('config', 'live', 'history', 'maps')
      and s.updated_at > coalesce((select max(b.created_at) from public.overlay_backups b where b.room = r), '-infinity')) then return false; end if;
  select jsonb_object_agg(s.key, s.data) into d from public.overlay_state s where s.room = r and s.key in ('config', 'live', 'history', 'maps');
  if d is null or not d ? 'config' then return false; end if;
  insert into public.overlay_backups (room, kind, data, matches, teams) values (r, kd, d,
    case when jsonb_typeof(d->'history'->'matches') = 'array' then jsonb_array_length(d->'history'->'matches') else 0 end,
    case when jsonb_typeof(d->'config'->'teams') = 'array' then jsonb_array_length(d->'config'->'teams') else 0 end);
  -- the last 7 nightly and 5 manual copies stay
  delete from public.overlay_backups b where b.room = r and b.kind = kd and b.id not in
    (select x.id from public.overlay_backups x where x.room = r and x.kind = kd order by x.id desc limit case kd when 'auto' then 7 else 5 end);
  return true;
end;
$$;
create or replace function public.overlay_backup_all() returns int
language plpgsql security definer set search_path = '' as $$
declare x record; n int := 0;
begin
  for x in select room from public.overlay_rooms loop if public.overlay_backup_room(x.room, 'auto') then n := n + 1; end if; end loop;
  return n;
end;
$$;
revoke all on function public.overlay_backup_room(text, text) from public, anon, authenticated;
revoke all on function public.overlay_backup_all() from public, anon, authenticated;

create or replace function public.overlay_backup_now(r text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.overlay_can_manage(r) then return 'Ruxsat yo''q'; end if;
  perform public.overlay_backup_room(r, 'manual');
  return null;
end;
$$;
create or replace function public.overlay_backups_list(r text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public.overlay_can_manage(r) then (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'kind', b.kind, 'at', b.created_at, 'matches', b.matches, 'teams', b.teams) order by b.id desc), '[]')
    from public.overlay_backups b where b.room = r) end;
$$;
create or replace function public.overlay_backup_get(r text, i bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select b.data from public.overlay_backups b where b.id = i and b.room = r and public.overlay_can_manage(r);
$$;

-- who may call what
revoke all on function public.overlay_forms(text, text[]), public.overlay_form_mark(text, text, text, text), public.overlay_backup_now(text),
  public.overlay_backups_list(text), public.overlay_backup_get(text, bigint) from public, anon;
grant execute on function public.overlay_forms(text, text[]), public.overlay_form_mark(text, text, text, text), public.overlay_backup_now(text),
  public.overlay_backups_list(text), public.overlay_backup_get(text, bigint) to authenticated;
revoke all on function public.overlay_form_get(text), public.overlay_form_send(text, jsonb), public.overlay_predict_open(text),
  public.overlay_predict(text, text, text, text), public.overlay_predict_board(text, text) from public;
grant execute on function public.overlay_form_get(text), public.overlay_form_send(text, jsonb), public.overlay_predict_open(text),
  public.overlay_predict(text, text, text, text), public.overlay_predict_board(text, text) to anon, authenticated;
