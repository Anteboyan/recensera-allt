-- Admins: vilka användare som får sköta sajten från kontrollrummet.
-- Ingen kan läsa eller skriva tabellen via API:t. Servern når den med
-- servicenyckeln, och alla andra regler frågar via is_admin().

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  skapad timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Lokala Supabase ger anon och authenticated full åtkomst till nya tabeller
-- som standard, det skarpa projektet gör det inte. Ta bort uttryckligen så
-- att lokalt och skarpt beter sig likadant. Inga policies: RLS stänger allt.
revoke all on table public.admins from anon, authenticated;
grant all on table public.admins to service_role;

-- Sant om den inloggade användaren finns i admins.
-- security definer: funktionen läser admins med ägarens rättigheter,
-- så att anroparen inte själv behöver läsrätt på tabellen.
-- Tom search_path och fullt kvalificerade namn hindrar att någon
-- smyger in egna objekt med samma namn.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admins
    where user_id = (select auth.uid())
  );
$$;

-- Postgres låter alla (public) köra nya funktioner, och lokala Supabase
-- ger dessutom anon rätt som standard. Stäng och öppna bara för inloggade.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
