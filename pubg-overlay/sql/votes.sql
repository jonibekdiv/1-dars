-- Tomoshabinlar ovozi. Bir qurilma bitta so'rovda bitta ovoz; jadvalga to'g'ridan-to'g'ri kirish yo'q.
create table if not exists public.overlay_votes (
  room text not null,
  poll text not null check (length(poll) between 4 and 40),
  device text not null check (length(device) between 8 and 64),
  team text not null check (length(team) <= 40),
  created_at timestamptz not null default now(),
  primary key (room, poll, device)
);
alter table public.overlay_votes enable row level security;   -- qoida yo'q: faqat quyidagi funksiyalar orqali
revoke all on public.overlay_votes from anon, authenticated;

-- null = ovoz qabul qilindi, aks holda sababi
create or replace function public.overlay_vote(r text, p text, d text, t text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.overlay_state s where s.room = r and s.key = 'live'
      and s.data->'show'->'poll'->>'id' = p and s.data->'show'->'poll'->>'open' = 'true') then
    return 'Ovoz berish yopilgan';
  end if;
  if not exists (select 1 from public.overlay_state s, jsonb_array_elements(s.data->'teams') x
      where s.room = r and s.key = 'pub' and x->>'id' = t) then
    return 'Jamoa topilmadi';
  end if;
  if (select count(*) from public.overlay_votes v where v.room = r and v.poll = p) >= 20000 then
    return 'Ovozlar soni chegaraga yetdi';
  end if;
  insert into public.overlay_votes (room, poll, device, team) values (r, p, d, t) on conflict do nothing;
  if not found then return 'Siz allaqachon ovoz bergansiz'; end if;
  return null;
end;
$$;

create or replace function public.overlay_poll_results(r text, p text) returns table (team text, votes bigint)
language sql stable security definer set search_path = '' as $$
  select v.team, count(*) from public.overlay_votes v where v.room = r and v.poll = p group by v.team;
$$;

revoke execute on function public.overlay_vote(text, text, text, text) from public;
revoke execute on function public.overlay_poll_results(text, text) from public;
grant execute on function public.overlay_vote(text, text, text, text) to anon, authenticated;
grant execute on function public.overlay_poll_results(text, text) to anon, authenticated;
