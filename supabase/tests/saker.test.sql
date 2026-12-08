-- Tester för tabellen saker: läsning och skrivning per roll, namnkrockar
-- och reglerna för namn och slug. Allt rullas tillbaka efteråt.
-- Testsakerna heter "Testsak ..." så att de inte blandas ihop med
-- toppkategorierna som migreringarna lägger in.

begin;

create extension if not exists pgtap with schema extensions;

select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'vanlig@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

insert into public.saker (namn, slug, status) values
  ('Testsak synlig', 'testsak-synlig', 'synlig'),
  ('Testsak dold', 'testsak-dold', 'dold'),
  ('Testsak granskas', 'testsak-granskas', 'granskas');

-- Tabellen och reglerna finns.
select has_table('public', 'saker', 'Tabellen saker finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.saker'::regclass),
  true,
  'RLS är påslaget på saker'
);

-- Anonym besökare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$select namn collate "default" from public.saker where namn like 'Testsak%'$$,
  array['Testsak synlig'],
  'Anonym ser bara synliga saker, utan fel'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak anonym', 'testsak-anonym')$$,
  '42501',
  null,
  'Anonym kan inte lägga till saker'
);

select throws_ok(
  $$update public.saker set beskrivning = 'x' where slug = 'testsak-synlig'$$,
  '42501',
  null,
  'Anonym kan inte ändra saker'
);

reset role;

-- Inloggad som inte är admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select results_eq(
  $$select namn collate "default" from public.saker where namn like 'Testsak%'$$,
  array['Testsak synlig'],
  'Inloggad icke-admin ser bara synliga saker'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak vanlig', 'testsak-vanlig')$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte lägga till saker'
);

update public.saker set beskrivning = 'ändrad av vanlig' where slug = 'testsak-synlig';

reset role;

select is(
  (select beskrivning from public.saker where slug = 'testsak-synlig'),
  null,
  'Inloggad icke-admin kan inte ändra saker'
);

-- Inloggad admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select results_eq(
  $$select namn collate "default" from public.saker where namn like 'Testsak%' order by namn$$,
  array['Testsak dold', 'Testsak granskas', 'Testsak synlig'],
  'Admin ser alla saker, även dolda och de som granskas'
);

select lives_ok(
  $$insert into public.saker (namn, slug) values ('Testsak admin', 'testsak-admin')$$,
  'Admin kan lägga till saker'
);

select is(
  (select skapad_av from public.saker where slug = 'testsak-admin'),
  '00000000-0000-0000-0000-00000000a001'::uuid,
  'skapad_av blir den inloggade som standard'
);

select is(
  (select status::text from public.saker where slug = 'testsak-admin'),
  'synlig',
  'En ny sak är synlig som standard'
);

update public.saker set status = 'dold' where slug = 'testsak-admin';

select is(
  (select status::text from public.saker where slug = 'testsak-admin'),
  'dold',
  'Admin kan dölja en sak'
);

select throws_ok(
  $$delete from public.saker where slug = 'testsak-admin'$$,
  '42501',
  null,
  'Inte ens admin kan radera saker'
);

reset role;

-- Namnkrockar. Indexets namn används av gränssnittet för att ge rätt felmeddelande.
select throws_ok(
  $$insert into public.saker (namn, slug) values ('TESTSAK SYNLIG', 'testsak-synlig-2')$$,
  '23505',
  'duplicate key value violates unique constraint "saker_namn_unik"',
  'Namn krockar oavsett stora och små bokstäver'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('  testsak synlig ', 'testsak-synlig-3')$$,
  '23505',
  null,
  'Namn krockar trots mellanslag i kanterna'
);

insert into public.saker (namn, slug) values ('Testsak åäö', 'testsak-aao');

select throws_ok(
  $$insert into public.saker (namn, slug) values ('TESTSAK ÅÄÖ', 'testsak-aao-2')$$,
  '23505',
  null,
  'Å, Ä och Ö krockar med å, ä och ö'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak dold', 'testsak-dold-2')$$,
  '23505',
  null,
  'En dold sak räknas vid namnkrock'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak annan', 'testsak-synlig')$$,
  '23505',
  'duplicate key value violates unique constraint "saker_slug_unik"',
  'Slug är unik'
);

-- Regler för namn och slug.
select throws_ok(
  $$insert into public.saker (namn, slug) values ('   ', 'testsak-tom')$$,
  '23514',
  null,
  'Namnet får inte vara tomt'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak fel slug', 'Fel slug')$$,
  '23514',
  null,
  'Slug får bara innehålla a–z, 0–9 och bindestreck'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Testsak streck', '-testsak-')$$,
  '23514',
  null,
  'Slug får inte börja eller sluta med bindestreck'
);

-- De elva toppkategorierna (T26).
select results_eq(
  $$select namn collate "default", slug from public.saker
    where toppkategori and status = 'synlig' and skapad_av is null
    order by slug collate "C"$$,
  $$values
    ('Göranden och vanor', 'goranden-och-vanor'),
    ('Händelser och ögonblick', 'handelser-och-ogonblick'),
    ('Känslor och tillstånd', 'kanslor-och-tillstand'),
    ('Kultur', 'kultur'),
    ('Människor och roller', 'manniskor-och-roller'),
    ('Mat och dryck', 'mat-och-dryck'),
    ('Natur', 'natur'),
    ('Platser', 'platser'),
    ('Sinnesintryck', 'sinnesintryck'),
    ('Tider', 'tider'),
    ('Ting', 'ting')$$,
  'De elva toppkategorierna finns, synliga och med rätt slug'
);

select is(
  (select count(*)::int from public.saker where toppkategori),
  11,
  'Det finns exakt elva toppkategorier'
);

select * from finish();

rollback;
