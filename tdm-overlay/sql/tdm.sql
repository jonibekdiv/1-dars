-- TDM overlay: its own table, nothing shared with the classic overlay.
-- Closed table (RLS, no policies); reachable only through the two functions below.
-- Whoever first saves a room owns it: the secret key from the control-panel link.
create table if not exists public.tdm_rooms (
  room text primary key check (room ~ '^[a-z0-9]{6,32}$'),
  key_hash text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.tdm_rooms enable row level security;
revoke all on public.tdm_rooms from anon, authenticated;

create or replace function public.tdm_get(r text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select data from public.tdm_rooms where room = r;
$$;

-- returns 'ok', 'stale' (someone saved a newer version), 'denied' (wrong key), 'bad' or 'full'
create or replace function public.tdm_save(r text, k text, d jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare h text; cur public.tdm_rooms%rowtype;
begin
  if r !~ '^[a-z0-9]{6,32}$' or length(coalesce(k, '')) < 16 or jsonb_typeof(d) <> 'object'
     or octet_length(d::text) > 90000 or coalesce(jsonb_typeof(d -> 'v'), '') <> 'number' then return 'bad'; end if;
  h := encode(sha256(convert_to(k, 'UTF8')), 'hex');
  select * into cur from public.tdm_rooms where room = r for update;
  if not found then
    delete from public.tdm_rooms where updated_at < now() - interval '90 days';
    if (select count(*) from public.tdm_rooms) >= 2000 then return 'full'; end if;
    insert into public.tdm_rooms (room, key_hash, data) values (r, h, d - 'base') on conflict (room) do nothing;
    if found then return 'ok'; end if;
    return 'stale';
  end if;
  if cur.key_hash <> h then return 'denied'; end if;
  if (d ->> 'v')::numeric = (cur.data ->> 'v')::numeric then return 'ok'; end if;      -- the same save sent again
  -- base = the version the change was made on: somebody else saved meanwhile -> read again first
  if jsonb_typeof(d -> 'base') = 'number' and (d ->> 'base')::numeric <> (cur.data ->> 'v')::numeric then return 'stale'; end if;
  if (d ->> 'v')::numeric < (cur.data ->> 'v')::numeric then return 'stale'; end if;
  update public.tdm_rooms set data = d - 'base', updated_at = now() where room = r;
  return 'ok';
end $$;

revoke execute on function public.tdm_get(text), public.tdm_save(text, text, jsonb) from public;
grant execute on function public.tdm_get(text), public.tdm_save(text, text, jsonb) to anon, authenticated;
