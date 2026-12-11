-- Saksiffror: färdigräknade siffror per sak (antal, snitt, viktat, spridning).
-- Regler enligt specs/omdomen.md. Bara synliga omdömen räknas, även för saker
-- som är dolda. Tabellen skrivs bara av rakna_om_saksiffror(). Det viktade
-- betyget används för att sortera och visas aldrig som siffra.

create table public.saksiffror (
  sak_id uuid primary key references public.saker (id) on delete cascade,
  antal integer not null,
  snitt numeric not null,
  viktat numeric not null,
  -- Tom när antalet är under 2 (stddev_samp).
  spridning numeric,
  uppdaterad timestamptz not null default now(),
  skapad timestamptz not null default now()
);

-- Räknar om hela tabellen. Sajtens snitt m ändras med varje omdöme och
-- påverkar då alla sakers viktade betyg. security definer så att alla synliga
-- omdömen räknas, inte bara de som den som sparar får se. Talen avrundas inte.
create function public.rakna_om_saksiffror()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c constant numeric := 10;
  m numeric;
begin
  -- Två omräkningar i taget skulle kunna skriva över varandra med gamla
  -- siffror. Låset gör att den andra väntar och sedan ser båda omdömena.
  -- Läsning av tabellen stoppas inte.
  lock table public.saksiffror in exclusive mode;

  select avg(r.betyg) into m
  from public.recensioner r
  where r.status = 'synlig';

  delete from public.saksiffror s
  where not exists (
    select 1 from public.recensioner r
    where r.sak_id = s.sak_id and r.status = 'synlig'
  );

  insert into public.saksiffror as s (sak_id, antal, snitt, viktat, spridning)
  select
    r.sak_id,
    count(*)::integer,
    avg(r.betyg),
    (c * m + sum(r.betyg)) / (c + count(*)),
    stddev_samp(r.betyg)
  from public.recensioner r
  where r.status = 'synlig'
  group by r.sak_id
  on conflict (sak_id) do update set
    antal = excluded.antal,
    snitt = excluded.snitt,
    viktat = excluded.viktat,
    spridning = excluded.spridning,
    uppdaterad = now()
  -- Bara rader som faktiskt ändras skrivs, så uppdaterad visar senaste ändring.
  where (s.antal, s.snitt, s.viktat, s.spridning)
    is distinct from (excluded.antal, excluded.snitt, excluded.viktat, excluded.spridning);
end;
$$;

-- Triggern kan inte anropa en vanlig funktion direkt, och den som sparar ett
-- omdöme har inte rätt att köra omräkningen. Därför en egen triggerfunktion.
create function public.recensioner_rakna_om()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.rakna_om_saksiffror();
  return null;
end;
$$;

-- Ingen utom databasen själv får köra funktionerna (Supabase ger annars
-- execute till alla och gör dem nåbara via API:t).
revoke all on function public.rakna_om_saksiffror() from public, anon, authenticated;
revoke all on function public.recensioner_rakna_om() from public, anon, authenticated;

-- En gång per sats. Ändrad text eller rubrik påverkar inga siffror.
create trigger recensioner_rakna_om_saksiffror
  after insert or update of betyg, status or delete on public.recensioner
  for each statement execute function public.recensioner_rakna_om();

alter table public.saksiffror enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
create policy "Besökare ser siffror för synliga saker"
  on public.saksiffror for select
  to anon
  using (
    exists (
      select 1 from public.saker s where s.id = saksiffror.sak_id and s.status = 'synlig'
    )
  );

create policy "Inloggade ser siffror för synliga saker, admin för alla"
  on public.saksiffror for select
  to authenticated
  using (
    exists (
      select 1 from public.saker s where s.id = saksiffror.sak_id and s.status = 'synlig'
    )
    or (select public.is_admin())
  );

-- Bara läsning. Ingen regel och ingen rätt för insert, update eller delete.
-- Lokala Supabase ger full åtkomst som standard, så ta bort allt först.
revoke all on table public.saksiffror from anon, authenticated;
grant select on table public.saksiffror to anon, authenticated;
grant all on table public.saksiffror to service_role;

-- Siffrorna för omdömen som redan finns.
select public.rakna_om_saksiffror();
