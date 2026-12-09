-- Trädet: vilka saker som är föräldrar och barn. Regler enligt specs/sakregister.md.
-- Felnamnen i meddelandena läses av src/lib/saker/fel.ts.

create type public.sak_relation_typ as enum ('variant', 'underart');
create type public.sak_relation_status as enum ('godkand', 'foreslagen');

create table public.sak_relationer (
  id uuid primary key default gen_random_uuid(),
  foralder_id uuid not null references public.saker (id) on delete cascade,
  barn_id uuid not null references public.saker (id) on delete cascade,
  typ public.sak_relation_typ not null,
  primar boolean not null default false,
  status public.sak_relation_status not null default 'godkand',
  skapad timestamptz not null default now(),
  constraint sak_relationer_par_unik unique (foralder_id, barn_id),
  constraint sak_relationer_inte_egen_foralder check (foralder_id <> barn_id)
);

-- Högst en primär förälder per sak.
create unique index sak_relationer_en_primar on public.sak_relationer (barn_id) where primar;
-- Det unika paret täcker sökning på foralder_id. Det här täcker "sakens föräldrar".
create index sak_relationer_barn_id on public.sak_relationer (barn_id);

-- Toppkategori och cykel, kontrollerat för varje ny eller ändrad relation.
-- Security definer så att alla rader syns, även dolda saker. Ett lås för hela
-- trädet hindrar att två samtidiga kopplingar tillsammans bildar en cykel.
create function public.kontrollera_relation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('tradet'));

  if exists (select 1 from public.saker s where s.id = new.barn_id and s.toppkategori) then
    raise exception using
      errcode = 'check_violation',
      message = 'en toppkategori har ingen förälder "sak_relationer_toppkategori"',
      constraint = 'sak_relationer_toppkategori';
  end if;

  -- Leta uppåt från den nya föräldern. Hittas barnet där blir det en cykel.
  if exists (
    with recursive uppat (id) as (
      select new.foralder_id
      union
      select r.foralder_id
      from public.sak_relationer r
      join uppat u on r.barn_id = u.id
      where r.id <> new.id
    )
    select 1 from uppat where id = new.barn_id
  ) then
    raise exception using
      errcode = 'check_violation',
      message = 'kopplingen skulle ge en cykel "sak_relationer_cykel"',
      constraint = 'sak_relationer_cykel';
  end if;

  return new;
end;
$$;

create trigger sak_relationer_kontrollera
  before insert or update of foralder_id, barn_id on public.sak_relationer
  for each row execute function public.kontrollera_relation();

-- Minst en primär förälder för varje sak som har föräldrar. Kontrolleras först i
-- slutet av transaktionen, så att primärmärkningen kan flyttas i två steg.
create function public.kontrollera_minst_en_primar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  barn uuid;
begin
  foreach barn in array array[
    case when tg_op <> 'DELETE' then new.barn_id end,
    case when tg_op <> 'INSERT' then old.barn_id end
  ] loop
    if barn is not null
      and exists (select 1 from public.sak_relationer r where r.barn_id = barn)
      and not exists (select 1 from public.sak_relationer r where r.barn_id = barn and r.primar)
    then
      raise exception using
        errcode = 'check_violation',
        message = 'en sak med föräldrar måste ha en primär förälder "sak_relationer_minst_en_primar"',
        constraint = 'sak_relationer_minst_en_primar';
    end if;
  end loop;
  return null;
end;
$$;

create constraint trigger sak_relationer_minst_en_primar
  after insert or update or delete on public.sak_relationer
  deferrable initially deferred
  for each row execute function public.kontrollera_minst_en_primar();

-- En sak som redan har föräldrar kan inte göras till toppkategori.
create function public.kontrollera_toppkategori()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.toppkategori and exists (
    select 1 from public.sak_relationer r where r.barn_id = new.id
  ) then
    raise exception using
      errcode = 'check_violation',
      message = 'en toppkategori har ingen förälder "sak_relationer_toppkategori"',
      constraint = 'sak_relationer_toppkategori';
  end if;
  return new;
end;
$$;

create trigger saker_kontrollera_toppkategori
  before update of toppkategori on public.saker
  for each row execute function public.kontrollera_toppkategori();

-- Funktionerna körs bara av triggrarna, aldrig direkt.
revoke all on function public.kontrollera_relation() from public, anon, authenticated;
revoke all on function public.kontrollera_minst_en_primar() from public, anon, authenticated;
revoke all on function public.kontrollera_toppkategori() from public, anon, authenticated;

alter table public.sak_relationer enable row level security;

-- Besökare kan inte köra is_admin(), så de får en egen regel utan den.
-- En dold förälder gör att relationen inte syns, barnet syns ändå.
create policy "Besökare ser godkända relationer mellan synliga saker"
  on public.sak_relationer for select
  to anon
  using (
    status = 'godkand'
    and exists (select 1 from public.saker s where s.id = foralder_id and s.status = 'synlig')
    and exists (select 1 from public.saker s where s.id = barn_id and s.status = 'synlig')
  );

create policy "Inloggade ser godkända relationer mellan synliga saker, admin ser alla"
  on public.sak_relationer for select
  to authenticated
  using (
    (
      status = 'godkand'
      and exists (select 1 from public.saker s where s.id = foralder_id and s.status = 'synlig')
      and exists (select 1 from public.saker s where s.id = barn_id and s.status = 'synlig')
    )
    or (select public.is_admin())
  );

create policy "Admin lägger till relationer"
  on public.sak_relationer for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin ändrar relationer"
  on public.sak_relationer for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin tar bort relationer"
  on public.sak_relationer for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on table public.sak_relationer from anon, authenticated;
grant select on table public.sak_relationer to anon, authenticated;
grant insert, update, delete on table public.sak_relationer to authenticated;
grant all on table public.sak_relationer to service_role;
