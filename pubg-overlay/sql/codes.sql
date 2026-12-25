-- Room ID and password of each match. Only the captains (by their secret link) and the tournament admins see them.
-- Run after sql/extras.sql. The table is closed (row level security without rules): reached only through the functions.
create table if not exists public.overlay_room_codes (
  room text not null,
  no int not null check (no between 1 and 30),
  room_id text not null default '',
  pw text not null default '',
  updated_at timestamptz not null default clock_timestamp(),
  primary key (room, no)
);
alter table public.overlay_room_codes enable row level security;
revoke all on public.overlay_room_codes from anon, authenticated;

-- admin: save (or remove, when both are empty) the code of a match
create or replace function public.overlay_code_set(r text, n int, rid text, pass text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.overlay_can_manage(r) then return 'Ruxsat yo''q'; end if;
  if n is null or n not between 1 and 30 then return 'Match raqami noto''g''ri'; end if;
  if btrim(coalesce(rid, '')) = '' and btrim(coalesce(pass, '')) = '' then
    delete from public.overlay_room_codes where room = r and no = n;
  else
    insert into public.overlay_room_codes (room, no, room_id, pw) values (r, n, left(btrim(coalesce(rid, '')), 40), left(btrim(coalesce(pass, '')), 40))
    on conflict (room, no) do update set room_id = excluded.room_id, pw = excluded.pw, updated_at = clock_timestamp();
  end if;
  return null;
end;
$$;

-- a code lives 12 hours: yesterday's never shows up in today's tournament
create or replace function public.overlay_codes(r text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public.overlay_can_manage(r) then (select coalesce(jsonb_agg(jsonb_build_object('no', c.no, 'id', c.room_id, 'pw', c.pw) order by c.no), '[]')
    from public.overlay_room_codes c where c.room = r and c.updated_at > now() - interval '12 hours') end;
$$;
create or replace function public.overlay_codes_get(k text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('no', c.no, 'id', c.room_id, 'pw', c.pw) order by c.no), '[]')
  from public.overlay_team_forms f join public.overlay_room_codes c on c.room = f.room
  where f.token = k and c.updated_at > now() - interval '12 hours';
$$;

revoke all on function public.overlay_code_set(text, int, text, text), public.overlay_codes(text) from public, anon;
grant execute on function public.overlay_code_set(text, int, text, text), public.overlay_codes(text) to authenticated;
revoke all on function public.overlay_codes_get(text) from public;
grant execute on function public.overlay_codes_get(text) to anon, authenticated;
