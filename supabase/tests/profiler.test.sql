-- Tester för tabellen profiler: alla läser, man skriver bara sin egen rad,
-- id går inte att ändra, smeknamnet är unikt oavsett skiftläge och 2–30 tecken.
-- Smeknamnen heter "Pgtap..." så att de inte krockar med seed.sql eller med
-- det som klicktesterna lämnar kvar lokalt. Allt rullas tillbaka efteråt.

begin;

create extension if not exists pgtap with schema extensions;

select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'en@test.test'),
  ('00000000-0000-0000-0000-00000000b003', 'tva@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

select has_table('public', 'profiler', 'Tabellen profiler finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.profiler'::regclass),
  true,
  'RLS är påslaget på profiler'
);

-- Första användaren skapar sin profil.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select lives_ok(
  $$insert into public.profiler (id, smeknamn) values ('00000000-0000-0000-0000-00000000b002', 'Pgtapett')$$,
  'Inloggad kan skapa sin egen profil'
);

select throws_ok(
  $$insert into public.profiler (id, smeknamn) values ('00000000-0000-0000-0000-00000000b003', 'Pgtapfalsk')$$,
  '42501',
  null,
  'Inloggad kan inte skapa en profil åt någon annan'
);

reset role;

-- Andra användaren skapar sin profil.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b003", "role": "authenticated"}';

select lives_ok(
  $$insert into public.profiler (id, smeknamn) values ('00000000-0000-0000-0000-00000000b003', 'Pgtaptva')$$,
  'En annan inloggad kan skapa sin egen profil'
);

select results_eq(
  $$select smeknamn collate "default" from public.profiler where smeknamn like 'Pgtap%' order by smeknamn$$,
  array['Pgtapett', 'Pgtaptva'],
  'Inloggad ser alla profiler'
);

-- Försöker ändra den första användarens smeknamn: regeln släpper inte igenom raden.
update public.profiler set smeknamn = 'Pgtapkapad'
  where id = '00000000-0000-0000-0000-00000000b002';

select lives_ok(
  $$update public.profiler set smeknamn = 'Pgtaptvaa' where id = '00000000-0000-0000-0000-00000000b003'$$,
  'Inloggad kan ändra sitt eget smeknamn'
);

select throws_ok(
  $$update public.profiler set id = '00000000-0000-0000-0000-00000000a001' where id = '00000000-0000-0000-0000-00000000b003'$$,
  '42501',
  null,
  'Ingen kan ändra profilens id'
);

select throws_ok(
  $$delete from public.profiler where id = '00000000-0000-0000-0000-00000000b003'$$,
  '42501',
  null,
  'Inloggad kan inte radera sin profil'
);

-- Smeknamnskrockar och längd.
select throws_ok(
  $$update public.profiler set smeknamn = '  PGTAPETT ' where id = '00000000-0000-0000-0000-00000000b003'$$,
  '23505',
  'duplicate key value violates unique constraint "profiler_smeknamn_unik"',
  'Smeknamnet krockar oavsett skiftläge och kantmellanslag'
);

select throws_ok(
  $$update public.profiler set smeknamn = ' P ' where id = '00000000-0000-0000-0000-00000000b003'$$,
  '23514',
  'new row for relation "profiler" violates check constraint "profiler_smeknamn_langd"',
  'Smeknamn på 1 tecken efter trim stoppas'
);

select throws_ok(
  $$update public.profiler set smeknamn = repeat('ö', 31) where id = '00000000-0000-0000-0000-00000000b003'$$,
  '23514',
  'new row for relation "profiler" violates check constraint "profiler_smeknamn_langd"',
  'Smeknamn på 31 tecken stoppas'
);

select lives_ok(
  $$update public.profiler set smeknamn = ' Pö ' where id = '00000000-0000-0000-0000-00000000b003'$$,
  'Smeknamn på 2 tecken efter trim går igenom'
);

select lives_ok(
  $$update public.profiler set smeknamn = repeat('ö', 30) where id = '00000000-0000-0000-0000-00000000b003'$$,
  'Smeknamn på 30 tecken går igenom'
);

reset role;

select is(
  (select smeknamn collate "default" from public.profiler where id = '00000000-0000-0000-0000-00000000b002'),
  'Pgtapett',
  'Inloggad kan inte ändra någon annans smeknamn'
);

select is(
  (select count(*)::int from public.profiler where id = '00000000-0000-0000-0000-00000000b003'),
  1,
  'Profilen finns kvar efter försöket att radera'
);

-- Anonym besökare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$select smeknamn collate "default" from public.profiler where smeknamn like 'Pgtap%'$$,
  array['Pgtapett'],
  'Anonym ser profilerna'
);

select throws_ok(
  $$insert into public.profiler (id, smeknamn) values ('00000000-0000-0000-0000-00000000a001', 'Pgtapanonym')$$,
  '42501',
  null,
  'Anonym kan inte skapa profiler'
);

select throws_ok(
  $$update public.profiler set smeknamn = 'Pgtapanonym' where id = '00000000-0000-0000-0000-00000000b002'$$,
  '42501',
  null,
  'Anonym kan inte ändra profiler'
);

reset role;

-- Admin har inga extra rättigheter i profiler.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

update public.profiler set smeknamn = 'Pgtapadmin'
  where id = '00000000-0000-0000-0000-00000000b002';

select throws_ok(
  $$delete from public.profiler where id = '00000000-0000-0000-0000-00000000b002'$$,
  '42501',
  null,
  'Admin kan inte radera profiler'
);

reset role;

select is(
  (select smeknamn collate "default" from public.profiler where id = '00000000-0000-0000-0000-00000000b002'),
  'Pgtapett',
  'Admin kan inte ändra någon annans smeknamn'
);

-- Profilen försvinner med kontot.
delete from auth.users where id = '00000000-0000-0000-0000-00000000b003';

select is(
  (select count(*)::int from public.profiler where id = '00000000-0000-0000-0000-00000000b003'),
  0,
  'Profilen tas bort när kontot tas bort'
);

select * from finish();

rollback;
