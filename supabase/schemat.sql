-- Baza aplikacji. Wklej całość w Supabase: SQL Editor -> New query -> Run.
-- Można uruchomić drugi raz: nic nie kasuje.

-- 1. Postęp: jeden wiersz na osobę
create table if not exists public.postep (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  dane jsonb not null,
  zmieniono timestamptz not null default now(),
  constraint postep_rozmiar check (pg_column_size(dane) < 500000)
);
alter table public.postep enable row level security;
revoke all on public.postep from anon, authenticated;
grant select, insert, update, delete on public.postep to authenticated;
drop policy if exists "tylko swoj postep" on public.postep;
create policy "tylko swoj postep" on public.postep for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 2. Ocena AI: włącznik i dzienne limity. Każda ocena kosztuje, dlatego na początku jest wyłączona.
create table if not exists public.ustawienia (
  jeden boolean primary key default true check (jeden),
  ai_wlaczona boolean not null default false,
  ai_na_osobe int not null default 40,
  ai_razem int not null default 300,
  wlasciciel uuid references auth.users (id) on delete set null
);
insert into public.ustawienia default values on conflict do nothing;
alter table public.ustawienia enable row level security;
revoke all on public.ustawienia from anon, authenticated;

create table if not exists public.oceny_ai (
  user_id uuid not null references auth.users (id) on delete cascade,
  dzien date not null default current_date,
  ile int not null default 0,
  primary key (user_id, dzien)
);
alter table public.oceny_ai enable row level security;
revoke all on public.oceny_ai from anon, authenticated;

-- Kto może włączać i wyłączać AI. Do uruchomienia tylko tutaj, w SQL Editor, po pierwszym zalogowaniu w aplikacji:
--   select public.ustaw_wlasciciela();
-- Bez adresu wybiera najstarsze konto i pokazuje jego e-mail, żeby można było sprawdzić, czy to właściwe.
create or replace function public.ustaw_wlasciciela(mail text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  kto uuid;
  adres text;
begin
  select u.id, u.email into kto, adres from auth.users u
    where mail is null or lower(u.email) = lower(mail) order by u.created_at limit 1;
  if kto is null then raise exception 'Nie ma takiego konta. Najpierw zaloguj się w aplikacji.'; end if;
  update public.ustawienia set wlasciciel = kto where jeden;
  return adres;
end $$;

-- Stan AI dla zalogowanej osoby; liczby widzi tylko właściciel
create or replace function public.stan_ai() returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  u public.ustawienia;
  moje boolean;
begin
  if auth.uid() is null then raise exception 'zaloguj sie' using errcode = '42501'; end if;
  select * into u from public.ustawienia where jeden;
  moje := coalesce(u.wlasciciel = auth.uid(), false);
  return json_build_object(
    'wlaczona', coalesce(u.ai_wlaczona and u.wlasciciel is not null, false),
    'wlasciciel', moje,
    'dzis', case when moje then (select coalesce(sum(o.ile), 0) from public.oceny_ai o where o.dzien = current_date) end,
    'limit', case when moje then u.ai_razem end
  );
end $$;

create or replace function public.ustaw_ai(wlacz boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ustawienia set ai_wlaczona = coalesce(wlacz, false) where jeden and wlasciciel = auth.uid();
  if not found then raise exception 'tylko wlasciciel' using errcode = '42501'; end if;
end $$;

-- Wywołuje ją serwer przed każdą oceną i od razu liczy ocenę: 'tak', 'limit' albo 'wylaczone'
drop function if exists public.wolno_ocenic();
create function public.wolno_ocenic() returns text
language plpgsql security definer set search_path = '' as $$
declare
  kto uuid := auth.uid();
  u public.ustawienia;
  razem int;
  nowe int;
begin
  if kto is null then raise exception 'zaloguj sie' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(727274);
  select * into u from public.ustawienia where jeden;
  if u.wlasciciel is null or not u.ai_wlaczona then return 'wylaczone'; end if;
  delete from public.oceny_ai where dzien < current_date - 7;
  select coalesce(sum(o.ile), 0) into razem from public.oceny_ai o where o.dzien = current_date;
  if razem >= u.ai_razem or u.ai_na_osobe < 1 then return 'limit'; end if;
  insert into public.oceny_ai as o (user_id, dzien, ile) values (kto, current_date, 1)
    on conflict (user_id, dzien) do update set ile = o.ile + 1 where o.ile < u.ai_na_osobe
    returning o.ile into nowe;
  return case when nowe is null then 'limit' else 'tak' end;
end $$;

-- 3. Usunięcie konta przez jego właściciela (razem z postępem)
create or replace function public.usun_konto() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'zaloguj sie' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.ustaw_wlasciciela(text), public.stan_ai(), public.ustaw_ai(boolean), public.wolno_ocenic(), public.usun_konto() from public, anon, authenticated;
grant execute on function public.stan_ai(), public.ustaw_ai(boolean), public.wolno_ocenic(), public.usun_konto() to authenticated;
