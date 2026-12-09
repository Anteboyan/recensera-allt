-- Tester för saksiffror: omräkning efter insert, update och dölj, viktat betyg
-- enligt datamodellen, att raden försvinner när sista omdömet döljs, att ingen
-- kan skriva direkt eller köra omräkningen och vem som ser siffrorna.
-- Allt rullas tillbaka. Testsakerna heter "Pgtapsiff ..." och prövas med
-- påhittade användare som inte är admin.

begin;

create extension if not exists pgtap with schema extensions;

select plan(30);

-- Döljer omdömen som redan finns lokalt, så att sajtens snitt m bara räknas
-- på testets omdömen.
update public.recensioner set status = 'dold' where status <> 'dold';

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a101', 'siff-admin@test.test'),
  ('00000000-0000-0000-0000-00000000b101', 'siff1@test.test'),
  ('00000000-0000-0000-0000-00000000b102', 'siff2@test.test'),
  ('00000000-0000-0000-0000-00000000b103', 'siff3@test.test'),
  ('00000000-0000-0000-0000-00000000b104', 'siff4@test.test'),
  ('00000000-0000-0000-0000-00000000b105', 'siff5@test.test'),
  ('00000000-0000-0000-0000-00000000b106', 'siff6@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a101');

insert into public.profiler (id, smeknamn) values
  ('00000000-0000-0000-0000-00000000a101', 'Pgtapsiff admin'),
  ('00000000-0000-0000-0000-00000000b101', 'Pgtapsiff 1'),
  ('00000000-0000-0000-0000-00000000b102', 'Pgtapsiff 2'),
  ('00000000-0000-0000-0000-00000000b103', 'Pgtapsiff 3'),
  ('00000000-0000-0000-0000-00000000b104', 'Pgtapsiff 4'),
  ('00000000-0000-0000-0000-00000000b105', 'Pgtapsiff 5'),
  ('00000000-0000-0000-0000-00000000b106', 'Pgtapsiff 6');

insert into public.saker (id, namn, slug, status) values
  ('00000000-0000-0000-0000-0000000000e1', 'Pgtapsiff femmor', 'pgtapsiff-femmor', 'synlig'),
  ('00000000-0000-0000-0000-0000000000e2', 'Pgtapsiff ettor', 'pgtapsiff-ettor', 'synlig'),
  ('00000000-0000-0000-0000-0000000000e3', 'Pgtapsiff dold', 'pgtapsiff-dold', 'dold'),
  ('00000000-0000-0000-0000-0000000000e4', 'Pgtapsiff andras', 'pgtapsiff-andras', 'synlig');

select has_table('public', 'saksiffror', 'Tabellen saksiffror finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.saksiffror'::regclass),
  true,
  'RLS är påslaget på saksiffror'
);

-- Exemplet i datamodellen: sex femmor när sajtens snitt är 3. Sex ettor på en
-- annan sak gör att m blir exakt 3 (36 / 12).
insert into public.recensioner (sak_id, profil_id, betyg, text)
select s.sak_id, p.id, s.betyg, repeat('a', 140)
from (values
    ('00000000-0000-0000-0000-0000000000e1'::uuid, 5::smallint),
    ('00000000-0000-0000-0000-0000000000e2'::uuid, 1::smallint)
  ) as s (sak_id, betyg)
cross join (values
    ('00000000-0000-0000-0000-00000000b101'::uuid),
    ('00000000-0000-0000-0000-00000000b102'::uuid),
    ('00000000-0000-0000-0000-00000000b103'::uuid),
    ('00000000-0000-0000-0000-00000000b104'::uuid),
    ('00000000-0000-0000-0000-00000000b105'::uuid),
    ('00000000-0000-0000-0000-00000000b106'::uuid)
  ) as p (id);

select is(
  (select antal from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  6,
  'Antal räknas efter insert'
);

select is(
  (select snitt from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  5::numeric,
  'Snitt räknas efter insert'
);

select is(
  (select viktat from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  3.75::numeric,
  'Sex femmor med m = 3 ger viktat 3,75'
);

select is(
  (select viktat from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e2'),
  2.25::numeric,
  'Sex ettor med m = 3 ger viktat 2,25'
);

select is(
  (select spridning from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  0::numeric,
  'Spridningen är 0 när alla betyg är lika'
);

-- Vanliga inloggade (inte admin) skriver, ändrar och döljer.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b101", "role": "authenticated"}';

select lives_ok(
  $$insert into public.recensioner (sak_id, betyg, text)
    values ('00000000-0000-0000-0000-0000000000e4', 2, repeat('a', 140))$$,
  'Inloggad kan skriva ett omdöme och siffrorna räknas om'
);

-- Omdöme om en dold sak: räknas, men syns inte publikt.
insert into public.recensioner (sak_id, betyg, text)
  values ('00000000-0000-0000-0000-0000000000e3', 4, repeat('a', 140));

reset role;

select is(
  (select antal from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  1,
  'Antal blir 1 efter första omdömet'
);

select is(
  (select spridning from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  null,
  'Spridningen är tom när det bara finns ett omdöme'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b101", "role": "authenticated"}';

update public.recensioner set betyg = 3
  where sak_id = '00000000-0000-0000-0000-0000000000e4';

reset role;

select is(
  (select snitt from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  3::numeric,
  'Snitt räknas om när betyget ändras'
);

-- Andra användaren skriver om samma sak. Omräkningen ser första användarens
-- omdöme även om den körs av någon annan.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b102", "role": "authenticated"}';

insert into public.recensioner (sak_id, betyg, text)
  values ('00000000-0000-0000-0000-0000000000e4', 5, repeat('a', 140));

reset role;

select is(
  (select antal from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  2,
  'Antal räknas med allas omdömen'
);

select is(
  (select round(spridning, 4) from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  1.4142::numeric,
  'Spridningen är urvalets standardavvikelse (3 och 5 ger 1,4142)'
);

select is(
  (select antal from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e3'),
  1,
  'Ett synligt omdöme om en dold sak räknas, även när någon annan räknar om'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b102", "role": "authenticated"}';

update public.recensioner set status = 'dold'
  where sak_id = '00000000-0000-0000-0000-0000000000e4'
    and profil_id = '00000000-0000-0000-0000-00000000b102';

reset role;

select is(
  (select antal from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  1,
  'Ett dolt omdöme räknas inte'
);

select is(
  (select snitt from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  3::numeric,
  'Snitt räknas om när ett omdöme döljs'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b101", "role": "authenticated"}';

update public.recensioner set status = 'dold'
  where sak_id = '00000000-0000-0000-0000-0000000000e4';

-- Ingen kan skriva direkt i saksiffror eller köra omräkningen.
select throws_ok(
  $$insert into public.saksiffror (sak_id, antal, snitt, viktat)
    values ('00000000-0000-0000-0000-0000000000e4', 1, 5, 5)$$,
  '42501',
  null,
  'Inloggad kan inte skriva i saksiffror'
);

select throws_ok(
  $$update public.saksiffror set snitt = 5$$,
  '42501',
  null,
  'Inloggad kan inte ändra saksiffror'
);

select throws_ok(
  $$delete from public.saksiffror$$,
  '42501',
  null,
  'Inloggad kan inte radera saksiffror'
);

select throws_ok(
  $$select public.rakna_om_saksiffror()$$,
  '42501',
  null,
  'Inloggad kan inte köra omräkningen'
);

-- Som inloggad (inte admin) syns siffrorna för synliga saker men inte för den dolda.
select is(
  (select count(*)::int from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e3'),
  0,
  'Inloggad ser inte siffror för en dold sak'
);

reset role;

select is(
  (select count(*)::int from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e4'),
  0,
  'Raden försvinner när sista omdömet döljs'
);

select is(
  has_function_privilege('anon', 'public.rakna_om_saksiffror()', 'execute')
    or has_function_privilege('authenticated', 'public.rakna_om_saksiffror()', 'execute'),
  false,
  'Varken besökare eller inloggade har rätt att köra omräkningen'
);

select is(
  has_function_privilege('anon', 'public.recensioner_rakna_om()', 'execute')
    or has_function_privilege('authenticated', 'public.recensioner_rakna_om()', 'execute'),
  false,
  'Varken besökare eller inloggade har rätt att köra triggerfunktionen'
);

-- Anonym besökare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select is(
  (select count(*)::int from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  1,
  'Anonym ser siffrorna för en synlig sak'
);

select is(
  (select count(*)::int from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e3'),
  0,
  'Anonym ser inte siffrorna för en dold sak'
);

select throws_ok(
  $$insert into public.saksiffror (sak_id, antal, snitt, viktat)
    values ('00000000-0000-0000-0000-0000000000e4', 1, 5, 5)$$,
  '42501',
  null,
  'Anonym kan inte skriva i saksiffror'
);

select throws_ok(
  $$select public.rakna_om_saksiffror()$$,
  '42501',
  null,
  'Anonym kan inte köra omräkningen'
);

reset role;

-- Admin ser allt.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a101", "role": "authenticated"}';

select is(
  (select count(*)::int from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e3'),
  1,
  'Admin ser siffrorna för en dold sak'
);

reset role;

-- Synliga omdömen nu: sex femmor, sex ettor och en fyra (om den dolda saken),
-- så m = 40 / 13. Viktat för femmorna ska ha räknats om med det nya m.
select is(
  (select round(viktat, 6) from public.saksiffror where sak_id = '00000000-0000-0000-0000-0000000000e1'),
  round((10 * 40 / 13.0 + 30) / 16, 6),
  'Viktat räknas om för alla saker när sajtens snitt ändras'
);

select * from finish();

rollback;
