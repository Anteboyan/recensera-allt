-- Saker: allt som går att recensera. Regler enligt specs/sakregister.md.
-- Saker raderas aldrig, de döljs (status dold).

create type public.sak_status as enum ('synlig', 'granskas', 'dold');

create table public.saker (
  id uuid primary key default gen_random_uuid(),
  -- Svensk sortering: order by namn ger å, ä, ö sist och v före w.
  -- Kontrollerat att sv-x-icu finns i staging och skarpt 9 december 2026.
  namn text collate "sv-x-icu" not null,
  slug text not null,
  beskrivning text,
  toppkategori boolean not null default false,
  status public.sak_status not null default 'synlig',
  skapad_av uuid default auth.uid() references auth.users (id) on delete set null,
  skapad timestamptz not null default now(),
  constraint saker_slug_unik unique (slug),
  constraint saker_namn_inte_tomt check (trim(namn) <> ''),
  constraint saker_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- Unikt namn utan hänsyn till skiftläge och kantmellanslag. Dolda saker räknas.
-- lower() körs med kolumnens svenska sortering, så att Å blir å. Indexet ordnas
-- sedan byte för byte ("C"), så att det inte påverkas om ICU-versionen ändras.
create unique index saker_namn_unik on public.saker ((lower(trim(namn)) collate "C"));

alter table public.saker enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
create policy "Besökare ser synliga saker"
  on public.saker for select
  to anon
  using (status = 'synlig');

create policy "Inloggade ser synliga saker, admin ser alla"
  on public.saker for select
  to authenticated
  using (status = 'synlig' or (select public.is_admin()));

create policy "Admin lägger till saker"
  on public.saker for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin ändrar saker"
  on public.saker for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Ingen regel och ingen rätt för delete: ingen får radera saker.
-- Lokala Supabase ger full åtkomst som standard, så ta bort allt först.
revoke all on table public.saker from anon, authenticated;
grant select on table public.saker to anon, authenticated;
grant insert, update on table public.saker to authenticated;
grant all on table public.saker to service_role;
