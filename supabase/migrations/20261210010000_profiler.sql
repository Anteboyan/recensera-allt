-- Profiler: den publika delen av ett konto. Regler enligt specs/omdomen.md.
-- I steg 1 bara smeknamnet. Reglerna gäller alla inloggade och deras egen rad.
-- Profilen skapas av personen själv (ingen trigger på auth.users) och raderas
-- bara när kontot raderas.

create table public.profiler (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Svensk sortering, som saker.namn.
  smeknamn text collate "sv-x-icu" not null,
  skapad timestamptz not null default now(),
  constraint profiler_smeknamn_langd check (char_length(trim(smeknamn)) between 2 and 30)
);

-- Unikt smeknamn utan hänsyn till skiftläge och kantmellanslag. Samma uttryck
-- som saker_namn_unik: lower() med svensk sortering, indexet byte för byte.
create unique index profiler_smeknamn_unik on public.profiler ((lower(trim(smeknamn)) collate "C"));

alter table public.profiler enable row level security;

-- Smeknamnet är publikt (docs/datamodell.md). E-posten ligger kvar i auth.users.
create policy "Alla ser profiler"
  on public.profiler for select
  to anon, authenticated
  using (true);

create policy "Inloggade skapar sin egen profil"
  on public.profiler for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Inloggade ändrar sin egen profil"
  on public.profiler for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Ingen regel och ingen rätt för delete: ingen får radera profiler.
-- Update bara på smeknamnet, så att id aldrig kan bytas (kolumnspärr i specen).
-- Lokala Supabase ger full åtkomst som standard, så ta bort allt först.
revoke all on table public.profiler from anon, authenticated;
grant select on table public.profiler to anon, authenticated;
grant insert on table public.profiler to authenticated;
grant update (smeknamn) on table public.profiler to authenticated;
grant all on table public.profiler to service_role;
