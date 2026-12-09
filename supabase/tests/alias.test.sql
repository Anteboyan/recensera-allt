-- Tester för tabellen alias och namnkrocksregeln mellan saker och alias.
-- Allt heter "Pgtapalias ..." så att det inte krockar med det som
-- klicktesterna lämnar kvar lokalt. Allt rullas tillbaka efteråt.

begin;

create extension if not exists pgtap with schema extensions;

select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.test'),
  ('00000000-0000-0000-0000-00000000b002', 'vanlig@test.test');

insert into public.admins (user_id) values
  ('00000000-0000-0000-0000-00000000a001');

insert into public.saker (id, namn, slug, status) values
  ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias synlig', 'pgtapalias-synlig', 'synlig'),
  ('00000000-0000-0000-0000-0000000000c2', 'Pgtapalias dold', 'pgtapalias-dold', 'dold');

insert into public.alias (sak_id, namn) values
  ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias alias synlig'),
  ('00000000-0000-0000-0000-0000000000c2', 'Pgtapalias alias dold');

select has_table('public', 'alias', 'Tabellen alias finns');

select is(
  (select relrowsecurity from pg_class where oid = 'public.alias'::regclass),
  true,
  'RLS är påslaget på alias'
);

-- Anonym besökare.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$select namn collate "default" from public.alias where namn like 'Pgtapalias%'$$,
  array['Pgtapalias alias synlig'],
  'Anonym ser bara alias till synliga saker, utan fel'
);

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias anonym')$$,
  '42501',
  null,
  'Anonym kan inte lägga till alias'
);

reset role;

-- Inloggad som inte är admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000b002", "role": "authenticated"}';

select results_eq(
  $$select namn collate "default" from public.alias where namn like 'Pgtapalias%'$$,
  array['Pgtapalias alias synlig'],
  'Inloggad icke-admin ser bara alias till synliga saker'
);

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias vanlig')$$,
  '42501',
  null,
  'Inloggad icke-admin kan inte lägga till alias'
);

delete from public.alias where namn = 'Pgtapalias alias synlig';

reset role;

select is(
  (select count(*)::int from public.alias where namn = 'Pgtapalias alias synlig'),
  1,
  'Inloggad icke-admin kan inte ta bort alias'
);

-- Inloggad admin.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000a001", "role": "authenticated"}';

select results_eq(
  $$select namn collate "default" from public.alias where namn like 'Pgtapalias%' order by namn$$,
  array['Pgtapalias alias dold', 'Pgtapalias alias synlig'],
  'Admin ser alla alias'
);

select lives_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias admin')$$,
  'Admin kan lägga till alias'
);

select lives_ok(
  $$update public.alias set namn = 'Pgtapalias admin ändrad' where namn = 'Pgtapalias admin'$$,
  'Admin kan ändra alias'
);

delete from public.alias where namn = 'Pgtapalias admin ändrad';

select is(
  (select count(*)::int from public.alias where namn like 'Pgtapalias admin%'),
  0,
  'Admin kan ta bort alias'
);

-- Namnkrockar, prövade som admin.
select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c2', 'PGTAPALIAS ALIAS SYNLIG')$$,
  '23505',
  'duplicate key value violates unique constraint "alias_namn_unik"',
  'Alias krockar med alias oavsett skiftläge'
);

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c2', '  pgtapalias synlig ')$$,
  '23505',
  'namnet krockar med en sak "alias_namn_krockar_med_sak"',
  'Alias krockar med en saks namn, oavsett skiftläge och kantmellanslag'
);

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', 'Pgtapalias dold')$$,
  '23505',
  null,
  'Alias krockar även med en dold saks namn'
);

select throws_ok(
  $$insert into public.saker (namn, slug) values ('Pgtapalias Alias Synlig', 'pgtapalias-ny')$$,
  '23505',
  'namnet krockar med ett alias "sak_namn_krockar_med_alias"',
  'En ny sak krockar med ett alias oavsett skiftläge'
);

select throws_ok(
  $$update public.saker set namn = 'pgtapalias alias dold' where slug = 'pgtapalias-synlig'$$,
  '23505',
  null,
  'Att döpa om en sak till ett alias stoppas, även aliaset till en dold sak'
);

select throws_ok(
  $$update public.alias set namn = 'Pgtapalias synlig' where namn = 'Pgtapalias alias dold'$$,
  '23505',
  null,
  'Att döpa om ett alias till en saks namn stoppas'
);

select lives_ok(
  $$update public.saker set beskrivning = 'ny' where slug = 'pgtapalias-synlig'$$,
  'Att ändra något annat än namnet på en sak går bra'
);

insert into public.saker (namn, slug) values ('Pgtapalias åäö', 'pgtapalias-aao');

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', 'PGTAPALIAS ÅÄÖ')$$,
  '23505',
  null,
  'Å, Ä och Ö i ett alias krockar med å, ä och ö i en sak'
);

select throws_ok(
  $$insert into public.alias (sak_id, namn) values ('00000000-0000-0000-0000-0000000000c1', '   ')$$,
  '23514',
  null,
  'Ett alias får inte vara tomt'
);

reset role;

-- Svensk sortering på kolumnen.
select is(
  (select collation_name from information_schema.columns
    where table_schema = 'public' and table_name = 'alias' and column_name = 'namn'),
  'sv-x-icu',
  'Kolumnen namn har svensk sortering'
);

-- Alias försvinner med sin sak. Bara någon med full åtkomst kan radera saker.
delete from public.saker where id = '00000000-0000-0000-0000-0000000000c2';

select is(
  (select count(*)::int from public.alias where namn = 'Pgtapalias alias dold'),
  0,
  'Alias försvinner när saken raderas'
);

select * from finish();

rollback;
