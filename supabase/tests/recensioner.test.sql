-- Tester för tabellen recensioner (omdömen): läsning per roll, skrivning bara
-- som sig själv, reglerna för betyg, text och rubrik, ett omdöme per person och
-- sak, kolumnspärren, andrad, svarsreglerna och att ingen kan radera. Allt
-- rullas tillbaka.
-- Testsakerna heter "Pgtaprec ..." och prövas med två påhittade användare.

begin;

create extension if not exists pgtap with schema extensions;

select plan(48);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'en@test.test'),
  ('00000000-0000-0000-0000-00000000b003', 'tva@test.test'),
  ('00000000-0000-0000-0000-00000000b004', 'utan-profil@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

insert into public.profiler (id, smeknamn) values
  ('00000000-0000-0000-0000-00000000a001', 'Pgtaprec admin'),
  ('00000000-0000-0000-0000-00000000b002', 'Pgtaprec en'),
  ('00000000-0000-0000-0000-00000000b003', 'Pgtaprec två');

insert into public.saker (id, namn, slug, status) values
  ('00000000-0000-0000-0000-0000000000c1', 'Pgtaprec synlig', 'pgtaprec-synlig', 'synlig'),
  ('00000000-0000-0000-0000-0000000000c2', 'Pgtaprec dold', 'pgtaprec-dold', 'dold'),
  ('00000000-0000-0000-0000-0000000000c3', 'Pgtaprec tredje', 'pgtaprec-tredje', 'synlig');

select has_table('public', 'recensioner', 'Tabellen recensioner finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.recensioner'::regclass),
  true,
  'RLS är påslaget på recensioner'
);

-- Första användaren.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c1', 2, repeat('a', 140))$$,
  'Inloggad kan skriva ett omdöme, profil_id sätts av databasen'
);

select is(
  (select profil_id from public.recensioner where sak_id = '00000000-0000-0000-0000-0000000000c1'),
  '00000000-0000-0000-0000-00000000b002'::uuid,
  'profil_id blir den inloggades id'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, profil_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000b003', 4, repeat('a', 140))$$,
  '42501',
  null,
  'Inloggad kan inte skriva ett omdöme åt någon annan'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text, andrad)
    values ('00000000-0000-0000-0000-0000000000c3', 4, repeat('a', 140), now())$$,
  '42501',
  null,
  'Ingen kan sätta andrad själv'
);

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c2', 1, repeat('a', 140))$$,
  'Inloggad kan skriva ett omdöme om en dold sak'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c1', 5, repeat('b', 140))$$,
  '23505',
  'duplicate key value violates unique constraint "recensioner_sak_profil_unik"',
  'Ett andra omdöme om samma sak stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', 0, repeat('a', 140))$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_betyg"',
  'Betyg 0 stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', 6, repeat('a', 140))$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_betyg"',
  'Betyg 6 stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', 3, '   ' || repeat('å', 139) || '   ')$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_text_langd"',
  'Text på 139 tecken efter trim stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', 3, repeat('å', 10001))$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_text_langd"',
  'Text på 10 001 tecken stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, rubrik, text)
    values ('00000000-0000-0000-0000-0000000000c3', 3, '   ', repeat('a', 140))$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_rubrik"',
  'Tom rubrik stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, rubrik, text)
    values ('00000000-0000-0000-0000-0000000000c3', 3, repeat('r', 121), repeat('a', 140))$$,
  '23514',
  'new row for relation "recensioner" violates check constraint "recensioner_rubrik"',
  'Rubrik på 121 tecken stoppas'
);

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c3', 3, '   ' || repeat('å', 140) || '   ')$$,
  'Text på 140 tecken efter trim går igenom'
);

reset role;

-- Andra användaren.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b003", "role": "authenticated"}';

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, rubrik, text)
    values ('00000000-0000-0000-0000-0000000000c1', 5, repeat('r', 120), repeat('ö', 10000))$$,
  'Rubrik på 120 och text på 10 000 tecken går igenom'
);

select lives_ok(
  $$update public.recensioner set status = 'dold'
    where profil_id = '00000000-0000-0000-0000-00000000b003'$$,
  'Inloggad kan dölja sitt eget omdöme'
);

-- Ser: första användarens synliga omdömen om synliga saker (c1, c3) och sitt eget dolda.
select is((select count(*)::int from public.recensioner where sak_id in (
    '00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000c2',
    '00000000-0000-0000-0000-0000000000c3')), 3, 'Annan inloggad ser synliga omdömen om synliga saker och sina egna');

-- Försöker ändra någon annans omdöme: regeln släpper inte igenom raden.
update public.recensioner set betyg = 1
  where profil_id = '00000000-0000-0000-0000-00000000b002';

reset role;

select is(
  (select betyg::int from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c1'),
  2,
  'Inloggad kan inte ändra någon annans omdöme'
);

-- Första användaren igen: läsning, kolumnspärr, radering och andrad.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

-- Ser sina tre (även om den dolda saken), inte den andras dolda.
select is((select count(*)::int from public.recensioner where sak_id in (
    '00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000c2',
    '00000000-0000-0000-0000-0000000000c3')), 3, 'Ägaren ser sina egna omdömen, även om en dold sak');

select throws_ok(
  $$update public.recensioner set sak_id = '00000000-0000-0000-0000-0000000000c2'
    where sak_id = '00000000-0000-0000-0000-0000000000c3'$$,
  '42501',
  null,
  'Ingen kan flytta ett omdöme till en annan sak'
);

select throws_ok(
  $$update public.recensioner set profil_id = '00000000-0000-0000-0000-00000000b003'
    where sak_id = '00000000-0000-0000-0000-0000000000c3'$$,
  '42501',
  null,
  'Ingen kan flytta ett omdöme till en annan person'
);

select throws_ok(
  $$delete from public.recensioner where sak_id = '00000000-0000-0000-0000-0000000000c3'$$,
  '42501',
  null,
  'Inloggad kan inte radera sitt omdöme'
);

reset role;

select is(
  (select andrad from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c3'),
  null,
  'andrad är tom när omdömet skapas'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

update public.recensioner set status = 'granskas', betyg = 3
  where sak_id = '00000000-0000-0000-0000-0000000000c3';

reset role;

select is(
  (select andrad from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c3'),
  null,
  'andrad är orörd när bara status ändras (och betyget sätts till samma värde)'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

update public.recensioner set text = repeat('ny', 70)
  where sak_id = '00000000-0000-0000-0000-0000000000c3';
update public.recensioner set rubrik = 'Pgtaprec rubrik'
  where sak_id = '00000000-0000-0000-0000-0000000000c2';
update public.recensioner set betyg = 3
  where sak_id = '00000000-0000-0000-0000-0000000000c1';

reset role;

select is(
  (select count(*)::int from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002' and andrad is not null),
  3,
  'andrad sätts när text, rubrik eller betyg ändras'
);

select is(
  (select betyg::int from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c1'),
  3,
  'Inloggad kan ändra betyget på sitt eget omdöme'
);

-- Utan profil går det inte att skriva omdömen.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b004", "role": "authenticated"}';

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c1', 4, repeat('a', 140))$$,
  '23503',
  null,
  'Den som saknar profil kan inte skriva omdömen'
);

reset role;

-- Anonym besökare. Synligt nu: bara första användarens omdöme om c1.
-- Den dolda saken, det dolda omdömet och omdömet som granskas syns inte.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select is((select count(*)::int from public.recensioner where sak_id in (
    '00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000c2',
    '00000000-0000-0000-0000-0000000000c3')), 1, 'Anonym ser bara synliga omdömen om synliga saker');

select is(
  (select count(*)::int from public.recensioner where sak_id = '00000000-0000-0000-0000-0000000000c2'),
  0,
  'Anonym ser inget omdöme om en dold sak'
);

select is(
  (select count(*)::int from public.recensioner where profil_id = '00000000-0000-0000-0000-00000000b003'),
  0,
  'Anonym ser inte ett dolt omdöme'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, profil_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000a001', 4, repeat('a', 140))$$,
  '42501',
  null,
  'Anonym kan inte skriva omdömen'
);

select throws_ok(
  $$update public.recensioner set betyg = 1$$,
  '42501',
  null,
  'Anonym kan inte ändra omdömen'
);

reset role;

-- Admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select is((select count(*)::int from public.recensioner where sak_id in (
    '00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000c2',
    '00000000-0000-0000-0000-0000000000c3')), 4, 'Admin ser alla omdömen');

select lives_ok(
  $$update public.recensioner set status = 'dold'
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c1'$$,
  'Admin kan dölja någon annans omdöme'
);

select throws_ok(
  $$delete from public.recensioner where profil_id = '00000000-0000-0000-0000-00000000b002'$$,
  '42501',
  null,
  'Admin kan inte radera omdömen'
);

select throws_ok(
  $$update public.recensioner set sak_id = '00000000-0000-0000-0000-0000000000c3'
    where profil_id = '00000000-0000-0000-0000-00000000b003'$$,
  '42501',
  null,
  'Admin kan inte heller flytta ett omdöme'
);

reset role;

select is(
  (select status::text from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b002'
      and sak_id = '00000000-0000-0000-0000-0000000000c1'),
  'dold',
  'Omdömet är dolt efter admins ändring'
);

select is(
  (select count(*)::int from public.recensioner
    where sak_id in (
      '00000000-0000-0000-0000-0000000000c1',
      '00000000-0000-0000-0000-0000000000c2',
      '00000000-0000-0000-0000-0000000000c3'
    )),
  4,
  'Inget omdöme har raderats'
);

-- Svar (svar_till): samma sak, inte på sig själv, bara på synliga omdömen.
-- Omdömena som det svaras på läggs in med fasta id, så att testet kan peka på
-- dem även när säkerhetsreglerna döljer dem för den som svarar.
select has_column('public', 'recensioner', 'svar_till', 'Kolumnen svar_till finns');

insert into public.saker (id, namn, slug, status) values
  ('00000000-0000-0000-0000-0000000000c4', 'Pgtaprec svar ett', 'pgtaprec-svar-ett', 'synlig'),
  ('00000000-0000-0000-0000-0000000000c5', 'Pgtaprec svar två', 'pgtaprec-svar-tva', 'synlig'),
  ('00000000-0000-0000-0000-0000000000c6', 'Pgtaprec svar tre', 'pgtaprec-svar-tre', 'synlig');

insert into public.recensioner (id, sak_id, profil_id, betyg, text, status) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c4',
    '00000000-0000-0000-0000-00000000b002', 4, repeat('a', 140), 'synlig'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c5',
    '00000000-0000-0000-0000-00000000b002', 4, repeat('a', 140), 'dold'),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c6',
    '00000000-0000-0000-0000-00000000b002', 4, repeat('a', 140), 'granskas');

-- Andra användaren svarar på första användarens omdömen.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b003", "role": "authenticated"}';

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, text, svar_till)
    values ('00000000-0000-0000-0000-0000000000c4', 2, repeat('s', 140), '00000000-0000-0000-0000-0000000000d1')$$,
  'Ett svar på någon annans synliga omdöme om samma sak går igenom'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text, svar_till)
    values ('00000000-0000-0000-0000-0000000000c5', 2, repeat('s', 140), '00000000-0000-0000-0000-0000000000d1')$$,
  '23514',
  'svaret gäller en annan sak "recensioner_svar_annan_sak"',
  'Ett svar på ett omdöme om en annan sak stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text, svar_till)
    values ('00000000-0000-0000-0000-0000000000c5', 2, repeat('s', 140), '00000000-0000-0000-0000-0000000000d2')$$,
  '23514',
  'omdömet är inte synligt "recensioner_svar_ej_synligt"',
  'Ett svar på ett dolt omdöme stoppas'
);

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text, svar_till)
    values ('00000000-0000-0000-0000-0000000000c6', 2, repeat('s', 140), '00000000-0000-0000-0000-0000000000d3')$$,
  '23514',
  'omdömet är inte synligt "recensioner_svar_ej_synligt"',
  'Ett svar på ett omdöme som granskas stoppas'
);

select throws_ok(
  $$update public.recensioner set svar_till = null
    where sak_id = '00000000-0000-0000-0000-0000000000c4'$$,
  '42501',
  null,
  'svar_till går inte att ändra efteråt'
);

reset role;

select is(
  (select svar_till from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b003'
      and sak_id = '00000000-0000-0000-0000-0000000000c4'),
  '00000000-0000-0000-0000-0000000000d1'::uuid,
  'Svaret pekar på omdömet det svarar på'
);

-- Första användaren försöker svara på sitt eget omdöme.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select throws_ok(
  $$insert into public.recensioner (sak_id, betyg, text, svar_till)
    values ('00000000-0000-0000-0000-0000000000c4', 2, repeat('s', 140), '00000000-0000-0000-0000-0000000000d1')$$,
  '23514',
  'man kan inte svara på sitt eget omdöme "recensioner_svar_sig_sjalv"',
  'Ett svar på sitt eget omdöme stoppas'
);

reset role;

-- Om omdömet som det svaras på försvinner (konto raderat) blir svaret ett
-- vanligt omdöme. Radering görs här som databasägare.
delete from public.recensioner where id = '00000000-0000-0000-0000-0000000000d1';

select is(
  (select svar_till from public.recensioner
    where profil_id = '00000000-0000-0000-0000-00000000b003'
      and sak_id = '00000000-0000-0000-0000-0000000000c4'),
  null,
  'Svaret blir tomt när omdömet det svarar på försvinner'
);

select * from finish();

rollback;
