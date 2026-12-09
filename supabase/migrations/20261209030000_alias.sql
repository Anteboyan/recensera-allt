-- Alias: andra namn på samma sak. Regler enligt specs/sakregister.md.
-- Ett alias får inte krocka med ett annat alias eller med en saks namn.

create table public.alias (
  id uuid primary key default gen_random_uuid(),
  sak_id uuid not null references public.saker (id) on delete cascade,
  -- Svensk sortering, som saker.namn.
  namn text collate "sv-x-icu" not null,
  skapad timestamptz not null default now(),
  constraint alias_namn_inte_tomt check (trim(namn) <> '')
);

-- Samma uttryck som saker_namn_unik, så att "samma namn" betyder samma sak i båda.
create unique index alias_namn_unik on public.alias ((lower(trim(namn)) collate "C"));
create index alias_sak_id on public.alias (sak_id);

-- Namnkrock mellan tabellerna. Ett unikt index kan inte spänna över två tabeller,
-- så det här är en trigger på båda. Den ser alla rader (security definer), även
-- dolda saker, och tar ett lås per namn så att två samtidiga sparningar i olika
-- tabeller inte båda kommer igenom. Felnamnen i meddelandet läses av
-- src/lib/saker/fel.ts.
create function public.stoppa_namnkrock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nyckel text := lower(trim(new.namn) collate "sv-x-icu") collate "C";
begin
  perform pg_advisory_xact_lock(hashtext('namnkrock:' || nyckel));

  if tg_table_name = 'saker' then
    if exists (
      select 1 from public.alias a
      where (lower(trim(a.namn)) collate "C") = nyckel
    ) then
      raise exception using
        errcode = 'unique_violation',
        message = 'namnet krockar med ett alias "sak_namn_krockar_med_alias"',
        constraint = 'sak_namn_krockar_med_alias';
    end if;
  else
    if exists (
      select 1 from public.saker s
      where (lower(trim(s.namn)) collate "C") = nyckel
    ) then
      raise exception using
        errcode = 'unique_violation',
        message = 'namnet krockar med en sak "alias_namn_krockar_med_sak"',
        constraint = 'alias_namn_krockar_med_sak';
    end if;
  end if;

  return new;
end;
$$;

-- Funktionen körs bara av triggrarna, aldrig direkt.
revoke all on function public.stoppa_namnkrock() from public, anon, authenticated;

create trigger saker_stoppa_namnkrock
  before insert or update of namn on public.saker
  for each row execute function public.stoppa_namnkrock();

create trigger alias_stoppa_namnkrock
  before insert or update of namn on public.alias
  for each row execute function public.stoppa_namnkrock();

alter table public.alias enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
create policy "Besökare ser alias till synliga saker"
  on public.alias for select
  to anon
  using (exists (
    select 1 from public.saker s where s.id = alias.sak_id and s.status = 'synlig'
  ));

create policy "Inloggade ser alias till synliga saker, admin ser alla"
  on public.alias for select
  to authenticated
  using (
    exists (
      select 1 from public.saker s where s.id = alias.sak_id and s.status = 'synlig'
    )
    or (select public.is_admin())
  );

create policy "Admin lägger till alias"
  on public.alias for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin ändrar alias"
  on public.alias for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin tar bort alias"
  on public.alias for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on table public.alias from anon, authenticated;
grant select on table public.alias to anon, authenticated;
grant insert, update, delete on table public.alias to authenticated;
grant all on table public.alias to service_role;
