-- Tester för trädet: tabellen sak_relationer och dess regler.
-- Allt heter "Pgtaptrad ..." så att det inte krockar med det som
-- klicktesterna lämnar kvar lokalt. Allt rullas tillbaka efteråt.

begin;

create extension if not exists pgtap with schema extensions;

select plan(37);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'vanlig@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

-- A > B > C, en dold sak D och en toppkategori T.
insert into public.saker (id, namn, slug, status, toppkategori) values
  ('00000000-0000-0000-0000-0000000000f1', 'Pgtaptrad A', 'pgtaptrad-a', 'synlig', false),
  ('00000000-0000-0000-0000-0000000000f2', 'Pgtaptrad B', 'pgtaptrad-b', 'synlig', false),
  ('00000000-0000-0000-0000-0000000000f3', 'Pgtaptrad C', 'pgtaptrad-c', 'synlig', false),
  ('00000000-0000-0000-0000-0000000000f4', 'Pgtaptrad D', 'pgtaptrad-d', 'dold', false),
  ('00000000-0000-0000-0000-0000000000f5', 'Pgtaptrad T', 'pgtaptrad-t', 'synlig', true),
  ('00000000-0000-0000-0000-0000000000f6', 'Pgtaptrad E', 'pgtaptrad-e', 'synlig', false);

-- "Minst en primär" kontrolleras annars först vid commit, som aldrig sker här.
set constraints public.sak_relationer_minst_en_primar immediate;

insert into public.sak_relationer (foralder_id, barn_id, typ, primar, status) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'underart', true, 'godkand'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3', 'underart', true, 'godkand'),
  ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000f6', 'variant', true, 'godkand');

select has_table('public', 'sak_relationer', 'Tabellen sak_relationer finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.sak_relationer'::regclass),
  true,
  'RLS är påslaget på sak_relationer'
);

-- Anonym besökare: relationen D > E syns inte, eftersom D är dold.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select is(
  (select count(*)::int from public.sak_relationer
    where barn_id in ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3',
                      '00000000-0000-0000-0000-0000000000f6')),
  2,
  'Anonym ser bara relationer där båda sakerna är synliga, utan fel'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f6', 'variant', false)$$,
  '42501',
  null,
  'Anonym kan inte lägga till relationer'
);

reset role;

-- Inloggad som inte är admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select is(
  (select count(*)::int from public.sak_relationer
    where barn_id in ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3',
                      '00000000-0000-0000-0000-0000000000f6')),
  2,
  'Inloggad icke-admin ser bara relationer mellan synliga saker'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f6', 'variant', false)$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte lägga till relationer'
);

delete from public.sak_relationer where barn_id = '00000000-0000-0000-0000-0000000000f3';

reset role;

select is(
  (select count(*)::int from public.sak_relationer where barn_id = '00000000-0000-0000-0000-0000000000f3'),
  1,
  'Inloggad icke-admin kan inte ta bort relationer'
);

-- Admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select is(
  (select count(*)::int from public.sak_relationer
    where barn_id in ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3',
                      '00000000-0000-0000-0000-0000000000f6')),
  3,
  'Admin ser alla relationer'
);

select lives_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f3', 'variant', false)$$,
  'Admin kan lägga till en andra förälder som inte är primär'
);

select is(
  (select status::text from public.sak_relationer
    where foralder_id = '00000000-0000-0000-0000-0000000000f1'
      and barn_id = '00000000-0000-0000-0000-0000000000f3'),
  'godkand',
  'En ny relation är godkänd som standard'
);

-- Reglerna.
select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f3', 'underart', false)$$,
  '23505',
  'duplicate key value violates unique constraint "sak_relationer_par_unik"',
  'Samma par kan inte kopplas två gånger'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f6', '00000000-0000-0000-0000-0000000000f6', 'variant', false)$$,
  '23514',
  null,
  'En sak kan inte vara sin egen förälder'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f1', 'variant', true)$$,
  '23514',
  'kopplingen skulle ge en cykel "sak_relationer_cykel"',
  'En cykel över tre led stoppas'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f1', 'variant', true)$$,
  '23514',
  null,
  'En cykel över två led stoppas'
);

select throws_ok(
  $$update public.sak_relationer set foralder_id = '00000000-0000-0000-0000-0000000000f3'
    where barn_id = '00000000-0000-0000-0000-0000000000f2'$$,
  '23514',
  null,
  'En cykel stoppas även när en relation ändras'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f6', '00000000-0000-0000-0000-0000000000f3', 'variant', true)$$,
  '23505',
  'duplicate key value violates unique constraint "sak_relationer_en_primar"',
  'En sak kan inte ha två primära föräldrar'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f5', 'variant', true)$$,
  '23514',
  'en toppkategori har ingen förälder "sak_relationer_toppkategori"',
  'En toppkategori kan inte få en förälder'
);

select throws_ok(
  $$update public.saker set toppkategori = true where id = '00000000-0000-0000-0000-0000000000f2'$$,
  '23514',
  null,
  'En sak som har en förälder kan inte bli toppkategori'
);

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f1', 'underart', false)$$,
  '23514',
  'en sak med föräldrar måste ha en primär förälder "sak_relationer_minst_en_primar"',
  'Den första föräldern kan inte vara icke-primär'
);

select throws_ok(
  $$delete from public.sak_relationer
    where foralder_id = '00000000-0000-0000-0000-0000000000f2'
      and barn_id = '00000000-0000-0000-0000-0000000000f3'$$,
  '23514',
  null,
  'Den primära föräldern kan inte tas bort så länge det finns andra föräldrar'
);

select lives_ok(
  $$delete from public.sak_relationer where barn_id = '00000000-0000-0000-0000-0000000000f6'$$,
  'Den enda föräldern går att ta bort, då har saken inga föräldrar'
);

-- Byte av primär: två ändringar i samma transaktion, kontrollerat i slutet.
set constraints public.sak_relationer_minst_en_primar deferred;

update public.sak_relationer set primar = false
  where foralder_id = '00000000-0000-0000-0000-0000000000f2'
    and barn_id = '00000000-0000-0000-0000-0000000000f3';
update public.sak_relationer set primar = true
  where foralder_id = '00000000-0000-0000-0000-0000000000f1'
    and barn_id = '00000000-0000-0000-0000-0000000000f3';

select lives_ok(
  $$set constraints public.sak_relationer_minst_en_primar immediate$$,
  'Primär förälder kan bytas inom en transaktion'
);

select is(
  (select foralder_id from public.sak_relationer
    where barn_id = '00000000-0000-0000-0000-0000000000f3' and primar),
  '00000000-0000-0000-0000-0000000000f1'::uuid,
  'Efter bytet är A primär förälder till C'
);

reset role;

select throws_ok(
  $$insert into public.sak_relationer (foralder_id, barn_id, typ, primar) values
    ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f6', 'kusin', true)$$,
  '22P02',
  null,
  'Typen kan bara vara variant eller underart'
);


-- Funktionerna för trädet (T32). Nya saker: Topp > Mitt > Botten, och Annan.
insert into public.saker (id, namn, slug, status, toppkategori) values
  ('00000000-0000-0000-0000-000000000101', 'Pgtaptrad Topp', 'pgtaptrad-topp', 'synlig', true),
  ('00000000-0000-0000-0000-000000000102', 'Pgtaptrad Mitt', 'pgtaptrad-mitt', 'synlig', false),
  ('00000000-0000-0000-0000-000000000103', 'Pgtaptrad Botten', 'pgtaptrad-botten', 'synlig', false),
  ('00000000-0000-0000-0000-000000000104', 'Pgtaptrad Annan', 'pgtaptrad-annan', 'synlig', false);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select lives_ok(
  $$select public.koppla_foralder('00000000-0000-0000-0000-000000000102',
    '00000000-0000-0000-0000-000000000101', 'underart', false)$$,
  'Admin kan koppla en förälder'
);

select is(
  (select primar from public.sak_relationer where barn_id = '00000000-0000-0000-0000-000000000102'),
  true,
  'Den första föräldern blir alltid primär'
);

select public.koppla_foralder('00000000-0000-0000-0000-000000000103',
  '00000000-0000-0000-0000-000000000102', 'underart', true);
select public.koppla_foralder('00000000-0000-0000-0000-000000000103',
  '00000000-0000-0000-0000-000000000104', 'variant', false);

select is(
  (select foralder_id from public.sak_relationer
    where barn_id = '00000000-0000-0000-0000-000000000103' and primar),
  '00000000-0000-0000-0000-000000000102'::uuid,
  'En andra förälder som inte är primär ändrar inte vilken som är primär'
);

select lives_ok(
  $$select public.byt_primar_foralder('00000000-0000-0000-0000-000000000103',
    '00000000-0000-0000-0000-000000000104')$$,
  'Admin kan byta primär förälder'
);

select is(
  (select foralder_id from public.sak_relationer
    where barn_id = '00000000-0000-0000-0000-000000000103' and primar),
  '00000000-0000-0000-0000-000000000104'::uuid,
  'Efter bytet är den nya föräldern primär, och bara den'
);

select throws_ok(
  $$select public.byt_primar_foralder('00000000-0000-0000-0000-000000000103',
    '00000000-0000-0000-0000-000000000101')$$,
  'P0002',
  null,
  'Byte till en sak som inte är förälder stoppas'
);

select lives_ok(
  $$select public.koppla_foralder('00000000-0000-0000-0000-000000000104',
    '00000000-0000-0000-0000-000000000101', 'variant', false)$$,
  'Annan får Topp som förälder'
);

-- Koppla med primar = true flyttar primärmärkningen tillbaka till Mitt via en ny väg:
-- först tas den gamla kopplingen bort, sedan kopplas Mitt som primär.
delete from public.sak_relationer
  where barn_id = '00000000-0000-0000-0000-000000000103'
    and foralder_id = '00000000-0000-0000-0000-000000000102';
select public.koppla_foralder('00000000-0000-0000-0000-000000000103',
  '00000000-0000-0000-0000-000000000102', 'underart', true);

select is(
  (select foralder_id from public.sak_relationer
    where barn_id = '00000000-0000-0000-0000-000000000103' and primar),
  '00000000-0000-0000-0000-000000000102'::uuid,
  'koppla_foralder med primär flyttar primärmärkningen'
);

set constraints public.sak_relationer_minst_en_primar immediate;
set constraints public.sak_relationer_minst_en_primar deferred;

select results_eq(
  $$select namn collate "default" from public.brodsmulor('00000000-0000-0000-0000-000000000103')$$,
  array['Pgtaptrad Topp', 'Pgtaptrad Mitt', 'Pgtaptrad Botten'],
  'Brödsmulorna går genom flera nivåer, uppifrån'
);

reset role;

-- Inloggad icke-admin och besökare får inte ändra trädet.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select throws_ok(
  $$select public.koppla_foralder('00000000-0000-0000-0000-000000000104',
    '00000000-0000-0000-0000-000000000102', 'variant', false)$$,
  '42501',
  null,
  'Inloggad icke-admin får inte koppla föräldrar'
);

select throws_ok(
  $$select public.byt_primar_foralder('00000000-0000-0000-0000-000000000103',
    '00000000-0000-0000-0000-000000000104')$$,
  '42501',
  null,
  'Inloggad icke-admin får inte byta primär förälder'
);

reset role;

update public.saker set status = 'dold' where id = '00000000-0000-0000-0000-000000000102';

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$select public.koppla_foralder('00000000-0000-0000-0000-000000000104',
    '00000000-0000-0000-0000-000000000102', 'variant', false)$$,
  '42501',
  null,
  'Besökare får inte köra koppla_foralder'
);

select results_eq(
  $$select namn collate "default" from public.brodsmulor('00000000-0000-0000-0000-000000000103')$$,
  array['Pgtaptrad Botten'],
  'För besökare slutar brödsmulorna vid en dold förälder'
);

reset role;

select * from finish();

rollback;
