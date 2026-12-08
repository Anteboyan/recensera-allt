-- De elva huvudfacken ur kravspecen, som toppkategorier.
-- Slug enligt slugify() i src/lib/slug.ts (testat i tests/unit/slug.test.ts).
-- skapad_av sätts uttryckligen till tom: ingen användare har skapat dem.

insert into public.saker (namn, slug, toppkategori, status, skapad_av) values
  ('Platser', 'platser', true, 'synlig', null),
  ('Natur', 'natur', true, 'synlig', null),
  ('Tider', 'tider', true, 'synlig', null),
  ('Händelser och ögonblick', 'handelser-och-ogonblick', true, 'synlig', null),
  ('Göranden och vanor', 'goranden-och-vanor', true, 'synlig', null),
  ('Känslor och tillstånd', 'kanslor-och-tillstand', true, 'synlig', null),
  ('Sinnesintryck', 'sinnesintryck', true, 'synlig', null),
  ('Mat och dryck', 'mat-och-dryck', true, 'synlig', null),
  ('Ting', 'ting', true, 'synlig', null),
  ('Människor och roller', 'manniskor-och-roller', true, 'synlig', null),
  ('Kultur', 'kultur', true, 'synlig', null);
