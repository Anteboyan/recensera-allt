-- Svar: ett omdöme kan svara på någon annans omdöme om samma sak.
-- Regler enligt specs/omdomen.md. Ett svar är personens enda omdöme av saken,
-- så att man bara kan svara en gång följer av recensioner_sak_profil_unik.
-- Bara tillägg: en ny kolumn, en trigger och en ny rätt vid insert.

alter table public.recensioner
  add column svar_till uuid references public.recensioner (id) on delete set null;

create index recensioner_svar_till on public.recensioner (svar_till);

-- Kontrollerar svaret mot omdömet det svarar på. security definer så att den
-- ser omdömet även när säkerhetsreglerna döljer det för den som svarar.
-- Felnamnen i meddelandet läses av src/lib/omdomen/fel.ts.
create function public.kontrollera_svar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  mal record;
begin
  if new.svar_till is null then
    return new;
  end if;

  select r.sak_id, r.profil_id, r.status
    into mal
    from public.recensioner r
    where r.id = new.svar_till;

  -- Finns inte omdömet stoppar främmande nyckeln det efter triggern.
  if not found then
    return new;
  end if;

  if mal.sak_id <> new.sak_id then
    raise exception using
      errcode = 'check_violation',
      message = 'svaret gäller en annan sak "recensioner_svar_annan_sak"',
      constraint = 'recensioner_svar_annan_sak';
  end if;

  if mal.profil_id = new.profil_id then
    raise exception using
      errcode = 'check_violation',
      message = 'man kan inte svara på sitt eget omdöme "recensioner_svar_sig_sjalv"',
      constraint = 'recensioner_svar_sig_sjalv';
  end if;

  if mal.status <> 'synlig' then
    raise exception using
      errcode = 'check_violation',
      message = 'omdömet är inte synligt "recensioner_svar_ej_synligt"',
      constraint = 'recensioner_svar_ej_synligt';
  end if;

  return new;
end;
$$;

-- Funktionen körs bara av triggern, aldrig direkt.
revoke all on function public.kontrollera_svar() from public, anon, authenticated;

-- Update täcker service_role. När omdömet det svaras på försvinner sätts
-- svar_till till null, och då hoppar funktionen över kontrollen.
create trigger recensioner_kontrollera_svar
  before insert or update of svar_till on public.recensioner
  for each row execute function public.kontrollera_svar();

-- svar_till sätts bara när omdömet skrivs. Den ingår inte i rätten att ändra
-- (betyg, rubrik, text, status), så ett omdöme kan inte bli ett svar efteråt.
grant insert (svar_till) on table public.recensioner to authenticated;
