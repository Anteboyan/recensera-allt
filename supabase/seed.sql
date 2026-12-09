-- Lokal testdata. Körs av `pnpm db:reset`, aldrig mot den skarpa databasen.
-- Adressen är påhittad: riktiga e-postadresser hör inte hemma i repot.

-- En lokal admin som kan logga in med e-postlänk (etapp 3).
-- Tokenkolumnerna sätts till tom text: Supabase Auth klarar inte null där.
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated',
  'authenticated',
  'anton@lokal.test',
  '',
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

-- Identiteten behövs för att inloggning med e-post ska hitta användaren.
insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '{"sub": "11111111-1111-1111-1111-111111111111", "email": "anton@lokal.test", "email_verified": true}',
  'email',
  now(),
  now(),
  now()
);

insert into public.admins (user_id) values
  ('11111111-1111-1111-1111-111111111111');

-- En lokal användare som kan logga in men inte är admin (etapp 3).
-- Används i klicktesten för att visa att bara admin släpps in i kontrollrummet.
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-2222-2222-222222222222',
  'authenticated',
  'authenticated',
  'gast@lokal.test',
  '',
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '22222222-2222-2222-2222-222222222222',
  '22222222-2222-2222-2222-222222222222',
  '{"sub": "22222222-2222-2222-2222-222222222222", "email": "gast@lokal.test", "email_verified": true}',
  'email',
  now(),
  now(),
  now()
);

-- En lokal admin utan profil (etapp 9). Används i klicktesten för att visa
-- att "Ditt omdöme" länkar till "Min profil" när profil saknas.
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '33333333-3333-3333-3333-333333333333',
  'authenticated',
  'authenticated',
  'ny@lokal.test',
  '',
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '33333333-3333-3333-3333-333333333333',
  '33333333-3333-3333-3333-333333333333',
  '{"sub": "33333333-3333-3333-3333-333333333333", "email": "ny@lokal.test", "email_verified": true}',
  'email',
  now(),
  now(),
  now()
);

insert into public.admins (user_id) values
  ('33333333-3333-3333-3333-333333333333');

-- Profiler (etapp 9). Den lokala admin har en profil, och gästens smeknamn
-- används i klicktesten för att visa att ett taget smeknamn stoppas.
insert into public.profiler (id, smeknamn) values
  ('11111111-1111-1111-1111-111111111111', 'Anton lokalt'),
  ('22222222-2222-2222-2222-222222222222', 'Gästen');
