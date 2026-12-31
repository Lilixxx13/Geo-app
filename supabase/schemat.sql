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

-- 2. Limit ocen AI: 40 dziennie na osobę i 300 dziennie razem (każda ocena kosztuje, więc zmień według uznania)
create table if not exists public.oceny_ai (
  user_id uuid not null references auth.users (id) on delete cascade,
  dzien date not null default current_date,
  ile int not null default 0,
  primary key (user_id, dzien)
);
alter table public.oceny_ai enable row level security;
revoke all on public.oceny_ai from anon, authenticated;

create or replace function public.wolno_ocenic() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  kto uuid := auth.uid();
  razem int;
  nowe int;
begin
  if kto is null then raise exception 'zaloguj sie' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(727274);
  delete from public.oceny_ai where dzien < current_date - 7;
  select coalesce(sum(o.ile), 0) into razem from public.oceny_ai o where o.dzien = current_date;
  if razem >= 300 then return false; end if;
  insert into public.oceny_ai as o (user_id, dzien, ile) values (kto, current_date, 1)
    on conflict (user_id, dzien) do update set ile = o.ile + 1 where o.ile < 40
    returning o.ile into nowe;
  return nowe is not null;
end $$;

-- 3. Usunięcie konta przez jego właściciela (razem z postępem)
create or replace function public.usun_konto() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'zaloguj sie' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.wolno_ocenic(), public.usun_konto() from public, anon;
grant execute on function public.wolno_ocenic(), public.usun_konto() to authenticated;
