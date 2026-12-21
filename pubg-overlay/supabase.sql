-- Supabase SQL Editor'da bir marta ishga tushiring.

create table if not exists public.overlay_state (
  room text not null,
  key text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (room, key)
);

-- Kimlar o'zgartira oladi: shu jadvaldagi email egalari
create table if not exists public.overlay_admins (email text primary key);

alter table public.overlay_state enable row level security;
alter table public.overlay_admins enable row level security; -- API orqali hech kim o'qiy/yoza olmaydi

create or replace function public.is_overlay_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.overlay_admins a
    where lower(a.email) = lower(auth.jwt() ->> 'email')
  );
$$;

drop policy if exists "overlay read" on public.overlay_state;
drop policy if exists "overlay insert" on public.overlay_state;
drop policy if exists "overlay update" on public.overlay_state;

-- Overlay (OBS) hammaga ochiq o'qiydi
create policy "overlay read" on public.overlay_state for select using (true);
-- Faqat adminlar yozadi
create policy "overlay insert" on public.overlay_state for insert to authenticated
  with check (public.is_overlay_admin());
create policy "overlay update" on public.overlay_state for update to authenticated
  using (public.is_overlay_admin()) with check (public.is_overlay_admin());

-- Real vaqt
alter publication supabase_realtime add table public.overlay_state;

-- Birinchi ro'yxatdan o'tgan hisob avtomatik admin bo'ladi va darhol tasdiqlanadi.
create or replace function public.overlay_first_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is not null and not exists (select 1 from public.overlay_admins) then
    insert into public.overlay_admins (email) values (lower(new.email));
    new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  end if;
  return new;
end;
$$;
revoke execute on function public.overlay_first_admin() from public, anon, authenticated;

create trigger overlay_first_admin before insert on auth.users
  for each row execute function public.overlay_first_admin();

-- Adminlar admin paneldan boshqa adminlarni ko'rishi, qo'shishi va olib tashlashi mumkin
create policy "admins read" on public.overlay_admins for select to authenticated using (public.is_overlay_admin());
create policy "admins add" on public.overlay_admins for insert to authenticated with check (public.is_overlay_admin());
create policy "admins remove" on public.overlay_admins for delete to authenticated using (public.is_overlay_admin());
revoke execute on function public.is_overlay_admin() from anon, public;
grant execute on function public.is_overlay_admin() to authenticated;

-- =====================================================================
-- Bir nechta turnir: egasi (asosiy admin) va har bir turnirning o'z adminlari
-- =====================================================================
create table if not exists public.overlay_owners (email text primary key check (email = lower(email)));
insert into public.overlay_owners (email) select lower(email) from public.overlay_admins on conflict do nothing;
create table if not exists public.overlay_rooms (
  room text primary key check (room ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.overlay_room_admins (
  room text not null references public.overlay_rooms(room) on delete cascade,
  email text not null check (email = lower(email)),
  added_at timestamptz not null default now(),
  primary key (room, email)
);
insert into public.overlay_rooms (room, name)
  select 'main', coalesce((select data->>'title' from public.overlay_state where room = 'main' and key = 'config'), 'MAIN')
  on conflict do nothing;

create or replace function public.is_overlay_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.overlay_owners o where o.email = lower(auth.jwt() ->> 'email'));
$$;
create or replace function public.can_edit_room(r text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_overlay_owner() or exists (
    select 1 from public.overlay_room_admins m
    where m.room = r and m.email = lower(auth.jwt() ->> 'email'));
$$;
revoke execute on function public.is_overlay_owner() from public, anon;
revoke execute on function public.can_edit_room(text) from public, anon;
grant execute on function public.is_overlay_owner() to authenticated;
grant execute on function public.can_edit_room(text) to authenticated;

alter policy "overlay insert" on public.overlay_state with check (public.can_edit_room(room));
alter policy "overlay update" on public.overlay_state using (public.can_edit_room(room)) with check (public.can_edit_room(room));
create policy "overlay delete" on public.overlay_state for delete to authenticated using (public.is_overlay_owner());
alter policy "admins read" on public.overlay_admins using (public.is_overlay_owner());
alter policy "admins add" on public.overlay_admins with check (public.is_overlay_owner());
alter policy "admins remove" on public.overlay_admins using (public.is_overlay_owner());

alter table public.overlay_owners enable row level security;
create policy "owners read" on public.overlay_owners for select to authenticated using (email = lower(auth.jwt() ->> 'email') or public.is_overlay_owner());
create policy "owners add" on public.overlay_owners for insert to authenticated with check (public.is_overlay_owner());
create policy "owners remove" on public.overlay_owners for delete to authenticated using (public.is_overlay_owner() and email <> lower(auth.jwt() ->> 'email'));
alter table public.overlay_rooms enable row level security;
create policy "rooms read" on public.overlay_rooms for select to authenticated using (public.can_edit_room(room));
create policy "rooms add" on public.overlay_rooms for insert to authenticated with check (public.is_overlay_owner());
create policy "rooms rename" on public.overlay_rooms for update to authenticated using (public.is_overlay_owner()) with check (public.is_overlay_owner());
create policy "rooms remove" on public.overlay_rooms for delete to authenticated using (public.is_overlay_owner());
alter table public.overlay_room_admins enable row level security;
create policy "members read" on public.overlay_room_admins for select to authenticated using (public.can_edit_room(room));
create policy "members add" on public.overlay_room_admins for insert to authenticated with check (public.is_overlay_owner());
create policy "members remove" on public.overlay_room_admins for delete to authenticated using (public.is_overlay_owner());

-- ro'yxatdan o'tish: birinchi hisob egasi bo'ladi, turnirga qo'shilgan emaillar darhol tasdiqlanadi
create or replace function public.overlay_first_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null then return new; end if;
  if not exists (select 1 from public.overlay_owners) then
    insert into public.overlay_owners (email) values (lower(new.email));
    new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  elsif exists (select 1 from public.overlay_room_admins where email = lower(new.email))
     or exists (select 1 from public.overlay_owners where email = lower(new.email)) then
    new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  end if;
  return new;
end;
$$;
revoke execute on function public.overlay_first_admin() from public, anon, authenticated;

-- Musiqa fayllari: OBS hammaga ochiq o'qiydi, yuklash/o'chirish — egasi va o'sha turnir adminlari
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('overlay-media', 'overlay-media', true, 31457280,
        array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/ogg','audio/aac','audio/mp4','audio/x-m4a','audio/m4a','audio/webm','audio/flac'])
on conflict (id) do nothing;
create policy "overlay media read" on storage.objects for select to authenticated
  using (bucket_id = 'overlay-media' and public.can_edit_room((storage.foldername(name))[1]));
create policy "overlay media upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'overlay-media' and public.can_edit_room((storage.foldername(name))[1]));
create policy "overlay media remove" on storage.objects for delete to authenticated
  using (bucket_id = 'overlay-media' and public.can_edit_room((storage.foldername(name))[1]));

-- =====================================================================
-- Rollar: turnir a'zosi "admin" yoki "streamer" (strimer faqat pult + OBS havolasini ko'radi).
-- Turnir adminlari o'z turniriga strimer qo'sha oladi; adminlarni faqat egasi qo'shadi.
-- =====================================================================
alter table public.overlay_room_admins add column if not exists role text not null default 'admin';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'overlay_room_admins_role_chk') then
    alter table public.overlay_room_admins add constraint overlay_room_admins_role_chk check (role in ('admin','streamer'));
  end if;
end $$;
create or replace function public.is_room_admin(r text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_overlay_owner() or exists (
    select 1 from public.overlay_room_admins m
    where m.room = r and m.role = 'admin' and m.email = lower(auth.jwt() ->> 'email'));
$$;
revoke execute on function public.is_room_admin(text) from public, anon;
grant execute on function public.is_room_admin(text) to authenticated;
alter policy "members add" on public.overlay_room_admins
  with check (public.is_overlay_owner() or (role = 'streamer' and public.is_room_admin(room)));
alter policy "members remove" on public.overlay_room_admins
  using (public.is_overlay_owner() or (role = 'streamer' and public.is_room_admin(room)));

-- =====================================================================
-- Hisoblarni admin yaratadi (har kimga o'z paroli). O'zi ro'yxatdan o'tish yopiq.
-- =====================================================================
alter policy "members add" on public.overlay_room_admins with check (false);   -- faqat overlay_member_add orqali
create or replace function public.overlay_may_set_pw(r text, e text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_overlay_owner() or (
    public.is_room_admin(r)
    and not exists (select 1 from public.overlay_owners o where o.email = e)
    and not exists (select 1 from public.overlay_room_admins m
                    where m.email = e and (m.role <> 'streamer' or not public.is_room_admin(m.room))));
$$;
revoke execute on function public.overlay_may_set_pw(text, text) from public, anon;
create or replace function public.overlay_set_account(e text, pw text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = e;
  if uid is null then
    uid := gen_random_uuid();
    perform set_config('overlay.creating', '1', true);
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', e,
      extensions.crypt(pw, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', e, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = uid;
  end if;
end;
$$;
revoke execute on function public.overlay_set_account(text, text) from public, anon, authenticated;
create or replace function public.overlay_member_add(r text, em text, pw text, rl text) returns text
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(em));
begin
  if rl not in ('admin', 'streamer') then return 'Rol noto''g''ri'; end if;
  if not (public.is_overlay_owner() or (rl = 'streamer' and public.is_room_admin(r))) then return 'Ruxsat yo''q: adminni faqat turnir egasi qo''shadi'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return 'Email noto''g''ri'; end if;
  if length(coalesce(pw, '')) < 6 then return 'Parol kamida 6 belgi bo''lsin'; end if;
  if exists (select 1 from public.overlay_room_admins where room = r and email = e) then return 'Bu email bu turnirga allaqachon qo''shilgan'; end if;
  if exists (select 1 from auth.users where lower(email) = e) and not public.overlay_may_set_pw(r, e) then
    return 'Bu email boshqa joyda ishlatilgan — uning parolini faqat turnir egasi o''zgartira oladi';
  end if;
  insert into public.overlay_room_admins (room, email, role) values (r, e, rl);
  perform public.overlay_set_account(e, pw);
  return null;
end;
$$;
revoke execute on function public.overlay_member_add(text, text, text, text) from public, anon;
grant execute on function public.overlay_member_add(text, text, text, text) to authenticated;
create or replace function public.overlay_member_password(r text, em text, pw text) returns text
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(em));
begin
  if not exists (select 1 from public.overlay_room_admins where room = r and email = e) then return 'Bu email bu turnirda yo''q'; end if;
  if not public.overlay_may_set_pw(r, e) then return 'Ruxsat yo''q: bu foydalanuvchi parolini faqat turnir egasi o''zgartira oladi'; end if;
  if length(coalesce(pw, '')) < 6 then return 'Parol kamida 6 belgi bo''lsin'; end if;
  perform public.overlay_set_account(e, pw);
  return null;
end;
$$;
revoke execute on function public.overlay_member_password(text, text, text) from public, anon;
grant execute on function public.overlay_member_password(text, text, text) to authenticated;
create or replace function public.overlay_first_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null then return new; end if;
  if not exists (select 1 from public.overlay_owners) then
    insert into public.overlay_owners (email) values (lower(new.email));
    new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
    return new;
  end if;
  if coalesce(current_setting('overlay.creating', true), '') <> '1' then
    raise exception 'Ro''yxatdan o''tish yopiq — login va parolni admin beradi';
  end if;
  return new;
end;
$$;
revoke execute on function public.overlay_first_admin() from public, anon, authenticated;

-- Login (email emas): "Jonibek Benayev" -> jonibek.benayev@pgo.login (foydalanuvchi faqat loginni ko'radi)
create or replace function public.overlay_login_email(em text) returns text
language sql immutable set search_path = '' as $$
  select case when position('@' in l) > 0 then l else regexp_replace(l, '\s+', '.', 'g') || '@pgo.login' end
  from (select lower(trim(coalesce(em, ''))) as l) x;
$$;
grant execute on function public.overlay_login_email(text) to authenticated;
-- overlay_member_add / overlay_member_password: e := public.overlay_login_email(em); login 3–32 belgi [a-z0-9._-]
-- (to'liq matni bazada: migration "username_logins")
