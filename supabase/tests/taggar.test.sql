-- Tester för tabellerna taggar och sak_taggar. Allt heter "Pgtaptagg ..."
-- så att det inte krockar med det som klicktesterna lämnar kvar lokalt.
-- Allt rullas tillbaka efteråt.

begin;

create extension if not exists pgtap with schema extensions;

select plan(26);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'vanlig@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

insert into public.saker (id, namn, slug, status) values
  ('00000000-0000-0000-0000-0000000000d1', 'Pgtaptagg synlig', 'pgtaptagg-synlig', 'synlig'),
  ('00000000-0000-0000-0000-0000000000d2', 'Pgtaptagg dold', 'pgtaptagg-dold', 'dold');

insert into public.taggar (id, namn, slug) values
  ('00000000-0000-0000-0000-0000000000e1', 'Pgtaptagg jobbigt', 'pgtaptagg-jobbigt'),
  ('00000000-0000-0000-0000-0000000000e2', 'Pgtaptagg mysigt', 'pgtaptagg-mysigt');

insert into public.sak_taggar (sak_id, tagg_id) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000e2');

select has_table('public', 'taggar', 'Tabellen taggar finns');
select has_table('public', 'sak_taggar', 'Tabellen sak_taggar finns');

select is(
  (select bool_and(relrowsecurity) from pg_class
    where oid in ('public.taggar'::regclass, 'public.sak_taggar'::regclass)),
  true,
  'RLS är påslaget på taggar och sak_taggar'
);

-- Anonym besökare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$select namn collate "default" from public.taggar where namn like 'Pgtaptagg%' order by namn$$,
  array['Pgtaptagg jobbigt', 'Pgtaptagg mysigt'],
  'Anonym ser alla taggar'
);

select results_eq(
  $$select tagg_id from public.sak_taggar
    where sak_id in ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2')$$,
  array['00000000-0000-0000-0000-0000000000e1'::uuid],
  'Anonym ser bara taggkopplingar till synliga saker, utan fel'
);

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('Pgtaptagg anonym', 'pgtaptagg-anonym')$$,
  '42501',
  null,
  'Anonym kan inte lägga till taggar'
);

select throws_ok(
  $$insert into public.sak_taggar (sak_id, tagg_id) values
    ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e2')$$,
  '42501',
  null,
  'Anonym kan inte tagga saker'
);

reset role;

-- Inloggad som inte är admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select results_eq(
  $$select tagg_id from public.sak_taggar
    where sak_id in ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2')$$,
  array['00000000-0000-0000-0000-0000000000e1'::uuid],
  'Inloggad icke-admin ser bara taggkopplingar till synliga saker'
);

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('Pgtaptagg vanlig', 'pgtaptagg-vanlig')$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte lägga till taggar'
);

select throws_ok(
  $$insert into public.sak_taggar (sak_id, tagg_id) values
    ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e2')$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte tagga saker'
);

update public.taggar set namn = 'Pgtaptagg hackad' where slug = 'pgtaptagg-jobbigt';
delete from public.taggar where slug = 'pgtaptagg-jobbigt';
delete from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e1';

reset role;

select is(
  (select namn collate "default" from public.taggar where slug = 'pgtaptagg-jobbigt'),
  'Pgtaptagg jobbigt',
  'Inloggad icke-admin kan inte ändra eller ta bort taggar'
);

select is(
  (select count(*)::int from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e1'),
  1,
  'Inloggad icke-admin kan inte ta bort taggkopplingar'
);

-- Inloggad admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select results_eq(
  $$select tagg_id from public.sak_taggar
    where sak_id in ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2')
    order by tagg_id$$,
  array['00000000-0000-0000-0000-0000000000e1'::uuid, '00000000-0000-0000-0000-0000000000e2'::uuid],
  'Admin ser alla taggkopplingar'
);

select lives_ok(
  $$insert into public.taggar (id, namn, slug) values
    ('00000000-0000-0000-0000-0000000000e3', 'Pgtaptagg ny', 'pgtaptagg-ny')$$,
  'Admin kan lägga till taggar'
);

select lives_ok(
  $$update public.taggar set namn = 'Pgtaptagg ny ändrad' where slug = 'pgtaptagg-ny'$$,
  'Admin kan ändra taggar'
);

select lives_ok(
  $$insert into public.sak_taggar (sak_id, tagg_id) values
    ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e3')$$,
  'Admin kan tagga saker'
);

select is(
  (select satt_av from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e3'),
  '00000000-0000-0000-0000-00000000a001'::uuid,
  'satt_av blir den inloggade som standard'
);

select throws_ok(
  $$insert into public.sak_taggar (sak_id, tagg_id) values
    ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e3')$$,
  '23505',
  'duplicate key value violates unique constraint "sak_taggar_par_unik"',
  'En sak kan inte få samma tagg två gånger'
);

delete from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e3';

select is(
  (select count(*)::int from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e3'),
  0,
  'Admin kan ta bort en tagg från en sak'
);

-- Dubbletter och regler för taggar.
select throws_ok(
  $$insert into public.taggar (namn, slug) values ('  PGTAPTAGG JOBBIGT ', 'pgtaptagg-jobbigt-2')$$,
  '23505',
  'duplicate key value violates unique constraint "taggar_namn_unik"',
  'Taggnamn krockar oavsett skiftläge och kantmellanslag'
);

insert into public.taggar (namn, slug) values ('Pgtaptagg åäö', 'pgtaptagg-aao');

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('PGTAPTAGG ÅÄÖ', 'pgtaptagg-aao-2')$$,
  '23505',
  null,
  'Å, Ä och Ö krockar med å, ä och ö'
);

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('Pgtaptagg annan', 'pgtaptagg-jobbigt')$$,
  '23505',
  'duplicate key value violates unique constraint "taggar_slug_unik"',
  'Taggens slug är unik'
);

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('   ', 'pgtaptagg-tom')$$,
  '23514',
  null,
  'Taggens namn får inte vara tomt'
);

select throws_ok(
  $$insert into public.taggar (namn, slug) values ('Pgtaptagg fel', 'Fel slug')$$,
  '23514',
  null,
  'Taggens slug får bara innehålla a–z, 0–9 och bindestreck'
);

reset role;

-- Kopplingarna försvinner med saken och med taggen.
delete from public.saker where id = '00000000-0000-0000-0000-0000000000d2';

select is(
  (select count(*)::int from public.sak_taggar where sak_id = '00000000-0000-0000-0000-0000000000d2'),
  0,
  'Taggkopplingar försvinner när saken raderas'
);

delete from public.taggar where id = '00000000-0000-0000-0000-0000000000e1';

select is(
  (select count(*)::int from public.sak_taggar where tagg_id = '00000000-0000-0000-0000-0000000000e1'),
  0,
  'Taggkopplingar försvinner när taggen raderas'
);

select * from finish();

rollback;
