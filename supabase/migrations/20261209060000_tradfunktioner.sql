-- Funktioner för trädet. Regler enligt specs/sakregister.md.
-- koppla_foralder och byt_primar_foralder körs med anroparens rättigheter
-- (security invoker), så RLS gäller som vanligt. De kontrollerar dessutom
-- uttryckligen att anroparen är admin, för ett tydligt fel.

create function public.koppla_foralder(
  barn uuid,
  foralder uuid,
  typ public.sak_relation_typ,
  primar boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  ny_id uuid;
  gor_primar boolean := primar;
begin
  if not (select public.is_admin()) then
    raise exception using errcode = 'insufficient_privilege', message = 'bara admin får ändra trädet';
  end if;

  -- Regeln "minst en primär" kontrolleras i slutet av transaktionen, även om
  -- anroparen har satt den till omedelbar.
  set constraints public.sak_relationer_minst_en_primar deferred;

  -- Den första föräldern blir alltid primär.
  if not exists (select 1 from public.sak_relationer r where r.barn_id = barn) then
    gor_primar := true;
  end if;

  if gor_primar then
    update public.sak_relationer r set primar = false where r.barn_id = barn and r.primar;
  end if;

  insert into public.sak_relationer (foralder_id, barn_id, typ, primar)
  values (foralder, barn, koppla_foralder.typ, gor_primar)
  returning id into ny_id;

  return ny_id;
end;
$$;

create function public.byt_primar_foralder(barn uuid, foralder uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception using errcode = 'insufficient_privilege', message = 'bara admin får ändra trädet';
  end if;

  if not exists (
    select 1 from public.sak_relationer r where r.barn_id = barn and r.foralder_id = foralder
  ) then
    raise exception using
      errcode = 'no_data_found',
      message = 'saken är inte förälder "sak_relationer_finns_inte"';
  end if;

  set constraints public.sak_relationer_minst_en_primar deferred;

  -- Två steg: det unika delindexet tillåter aldrig två primära samtidigt.
  update public.sak_relationer r set primar = false where r.barn_id = barn and r.primar;
  update public.sak_relationer r set primar = true where r.barn_id = barn and r.foralder_id = foralder;
end;
$$;

-- Kedjan av primära föräldrar upp till toppkategorin, uppifrån och ned, med saken
-- själv sist. Security invoker: dolda saker och relationer som anroparen inte får
-- se bryter kedjan i stället för att läcka.
create function public.brodsmulor(sak uuid)
returns table (id uuid, namn text, slug text, niva integer)
language sql
stable
security invoker
set search_path = ''
as $$
  with recursive kedja (id, niva) as (
    select s.id, 0 from public.saker s where s.id = sak
    union
    select r.foralder_id, k.niva + 1
    from kedja k
    join public.sak_relationer r on r.barn_id = k.id and r.primar
    -- Säkerhetsspärr om trädet ändå skulle vara trasigt.
    where k.niva < 50
  )
  select s.id, s.namn, s.slug, k.niva
  from kedja k
  join public.saker s on s.id = k.id
  order by k.niva desc;
$$;

revoke all on function public.koppla_foralder(uuid, uuid, public.sak_relation_typ, boolean)
  from public, anon;
revoke all on function public.byt_primar_foralder(uuid, uuid) from public, anon;
grant execute on function public.koppla_foralder(uuid, uuid, public.sak_relation_typ, boolean)
  to authenticated;
grant execute on function public.byt_primar_foralder(uuid, uuid) to authenticated;

revoke all on function public.brodsmulor(uuid) from public;
grant execute on function public.brodsmulor(uuid) to anon, authenticated;
