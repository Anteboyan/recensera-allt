-- Taggar: fria etiketter som stämning och sammanhang ("jobbigt", "mysigt").
-- sak_taggar: vilka taggar en sak har. Regler enligt specs/sakregister.md.

create table public.taggar (
  id uuid primary key default gen_random_uuid(),
  -- Svensk sortering, som saker.namn.
  namn text collate "sv-x-icu" not null,
  slug text not null,
  skapad timestamptz not null default now(),
  constraint taggar_slug_unik unique (slug),
  constraint taggar_namn_inte_tomt check (trim(namn) <> ''),
  constraint taggar_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- Samma uttryck som saker_namn_unik: utan hänsyn till skiftläge och kantmellanslag.
create unique index taggar_namn_unik on public.taggar ((lower(trim(namn)) collate "C"));

alter table public.taggar enable row level security;

-- Taggar är inte hemliga. Läsregeln anropar inte is_admin(), så den fungerar för besökare.
create policy "Alla ser taggar"
  on public.taggar for select
  to anon, authenticated
  using (true);

create policy "Admin lägger till taggar"
  on public.taggar for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin ändrar taggar"
  on public.taggar for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin tar bort taggar"
  on public.taggar for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on table public.taggar from anon, authenticated;
grant select on table public.taggar to anon, authenticated;
grant insert, update, delete on table public.taggar to authenticated;
grant all on table public.taggar to service_role;

create table public.sak_taggar (
  id uuid primary key default gen_random_uuid(),
  sak_id uuid not null references public.saker (id) on delete cascade,
  tagg_id uuid not null references public.taggar (id) on delete cascade,
  satt_av uuid default auth.uid() references auth.users (id) on delete set null,
  skapad timestamptz not null default now(),
  constraint sak_taggar_par_unik unique (sak_id, tagg_id)
);

-- Det unika paret täcker sökning på sak_id. Det här täcker "alla saker med taggen".
create index sak_taggar_tagg_id on public.sak_taggar (tagg_id);

alter table public.sak_taggar enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
create policy "Besökare ser taggkopplingar till synliga saker"
  on public.sak_taggar for select
  to anon
  using (exists (
    select 1 from public.saker s where s.id = sak_taggar.sak_id and s.status = 'synlig'
  ));

create policy "Inloggade ser taggkopplingar till synliga saker, admin ser alla"
  on public.sak_taggar for select
  to authenticated
  using (
    exists (
      select 1 from public.saker s where s.id = sak_taggar.sak_id and s.status = 'synlig'
    )
    or (select public.is_admin())
  );

create policy "Admin taggar saker"
  on public.sak_taggar for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin tar bort taggar från saker"
  on public.sak_taggar for delete
  to authenticated
  using ((select public.is_admin()));

-- Ingen update: en koppling tas bort och läggs till på nytt.
revoke all on table public.sak_taggar from anon, authenticated;
grant select on table public.sak_taggar to anon, authenticated;
grant insert, delete on table public.sak_taggar to authenticated;
grant all on table public.sak_taggar to service_role;
