-- Profiler for innloggede brukere. Kjørt i Supabase-prosjektet enk-hjelpen (eu-north-1).
create table public.profiler (
  id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  innstillinger jsonb not null default '{"form":"ENK","mva":"2mnd","ansatte":false,"varsel":7}'::jsonb,
  kalender_token uuid not null default gen_random_uuid() unique,
  oppdatert timestamptz not null default now(),
  opprettet timestamptz not null default now()
);
alter table public.profiler enable row level security;
create policy "Les egen profil" on public.profiler for select to authenticated using ((select auth.uid()) = id);
create policy "Lag egen profil" on public.profiler for insert to authenticated with check ((select auth.uid()) = id);
create policy "Endre egen profil" on public.profiler for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Slett egen profil" on public.profiler for delete to authenticated using ((select auth.uid()) = id);
revoke update (kalender_token, id, opprettet) on public.profiler from authenticated, anon;

create or replace function public.ny_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiler (id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.ny_profil() from public, anon, authenticated;
create trigger ved_ny_bruker after insert on auth.users for each row execute function public.ny_profil();

create or replace function public.ny_kalenderlenke() returns uuid
language sql security definer set search_path = '' as $$
  update public.profiler set kalender_token = gen_random_uuid() where id = (select auth.uid()) returning kalender_token;
$$;
revoke execute on function public.ny_kalenderlenke() from public, anon;
grant execute on function public.ny_kalenderlenke() to authenticated;

create or replace function public.slett_min_konto() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = (select auth.uid());
end $$;
revoke execute on function public.slett_min_konto() from public, anon;
grant execute on function public.slett_min_konto() to authenticated;
