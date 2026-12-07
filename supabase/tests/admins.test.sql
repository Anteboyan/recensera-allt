-- Tester för admins och is_admin().
-- Allt körs i en transaktion som rullas tillbaka, så testanvändarna försvinner.

begin;

create extension if not exists pgtap with schema extensions;

select plan(9);

-- Två testanvändare: en admin och en vanlig.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'vanlig@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

-- Tabellen och reglerna finns.
select has_table('public', 'admins', 'Tabellen admins finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.admins'::regclass),
  true,
  'RLS är påslaget på admins'
);

-- Anonym användare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  'select * from public.admins',
  '42501',
  null,
  'Anonym kan inte läsa admins'
);

select throws_ok(
  'select public.is_admin()',
  '42501',
  null,
  'Anonym får inte köra is_admin()'
);

reset role;

-- Inloggad användare som inte är admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select throws_ok(
  'select * from public.admins',
  '42501',
  null,
  'Inloggad icke-admin kan inte läsa admins'
);

select throws_ok(
  $$insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000b002')$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte göra sig själv till admin'
);

select is(public.is_admin(), false, 'is_admin() är falskt för icke-admin');

reset role;

-- Inloggad admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select is(public.is_admin(), true, 'is_admin() är sant för admin');

select throws_ok(
  'select * from public.admins',
  '42501',
  null,
  'Även admin når tabellen bara via is_admin(), inte direkt'
);

reset role;

select * from finish();

rollback;
