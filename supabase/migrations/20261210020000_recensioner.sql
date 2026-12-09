-- Recensioner: omdömen om saker. Regler enligt specs/omdomen.md.
-- Ett omdöme är betyg och text; med rubrik blir det en hel recension.
-- Reglerna gäller alla inloggade. Inget raderas, omdömen döljs (status dold).
-- svar_till läggs till i en egen migrering (etapp 10).

create type public.recension_status as enum ('synlig', 'granskas', 'dold');

create table public.recensioner (
  id uuid primary key default gen_random_uuid(),
  sak_id uuid not null references public.saker (id),
  profil_id uuid not null default auth.uid() references public.profiler (id) on delete cascade,
  betyg smallint not null,
  rubrik text,
  text text not null,
  status public.recension_status not null default 'synlig',
  skapad timestamptz not null default now(),
  -- Tom tills betyg, rubrik eller text ändras (triggern satt_andrad).
  andrad timestamptz,
  constraint recensioner_betyg check (betyg between 1 and 5),
  constraint recensioner_text_langd check (char_length(trim(text)) between 140 and 10000),
  constraint recensioner_rubrik check (rubrik is null or char_length(trim(rubrik)) between 1 and 120),
  constraint recensioner_sak_profil_unik unique (sak_id, profil_id)
);

-- Det unika paret börjar på sak_id och fungerar som index för saken.
create index recensioner_profil_id on public.recensioner (profil_id);

-- andrad sätts när innehållet faktiskt ändras, inte vid statusbyte.
create function public.satt_andrad()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.betyg is distinct from old.betyg
    or new.rubrik is distinct from old.rubrik
    or new.text is distinct from old.text then
    new.andrad := now();
  end if;
  return new;
end;
$$;

-- Funktionen körs bara av triggern, aldrig direkt.
revoke all on function public.satt_andrad() from public, anon, authenticated;

create trigger recensioner_satt_andrad
  before update on public.recensioner
  for each row execute function public.satt_andrad();

alter table public.recensioner enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
create policy "Besökare ser synliga omdömen om synliga saker"
  on public.recensioner for select
  to anon
  using (
    status = 'synlig'
    and exists (
      select 1 from public.saker s where s.id = recensioner.sak_id and s.status = 'synlig'
    )
  );

create policy "Inloggade ser synliga omdömen och sina egna, admin ser alla"
  on public.recensioner for select
  to authenticated
  using (
    (
      status = 'synlig'
      and exists (
        select 1 from public.saker s where s.id = recensioner.sak_id and s.status = 'synlig'
      )
    )
    or profil_id = (select auth.uid())
    or (select public.is_admin())
  );

create policy "Inloggade skriver omdömen som sig själva"
  on public.recensioner for insert
  to authenticated
  with check (profil_id = (select auth.uid()));

create policy "Inloggade ändrar sina egna omdömen, admin alla"
  on public.recensioner for update
  to authenticated
  using (profil_id = (select auth.uid()) or (select public.is_admin()))
  with check (profil_id = (select auth.uid()) or (select public.is_admin()));

-- Ingen regel och ingen rätt för delete: ingen får radera omdömen.
-- Kolumnspärr: id, skapad och andrad sätts bara av databasen, och sak_id och
-- profil_id kan inte ändras efteråt (specs/omdomen.md).
-- Lokala Supabase ger full åtkomst som standard, så ta bort allt först.
revoke all on table public.recensioner from anon, authenticated;
grant select on table public.recensioner to anon, authenticated;
grant insert (sak_id, profil_id, betyg, rubrik, text, status) on table public.recensioner to authenticated;
grant update (betyg, rubrik, text, status) on table public.recensioner to authenticated;
grant all on table public.recensioner to service_role;
