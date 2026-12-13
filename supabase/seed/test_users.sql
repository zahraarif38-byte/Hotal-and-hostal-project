-- Test accounts for the demo and the viva (also listed in README.md).
-- Run in Supabase: SQL Editor -> paste -> Run. Safe to run twice.
-- They are created already confirmed, so no confirmation email is needed.

create or replace function pg_temp.make_test_user(p_email text, p_password text, p_name text, p_role text)
returns void
language plpgsql
as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where email = p_email;

  if v_id is null then
    v_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      p_email, extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider": "email", "providers": ["email"]}',
      jsonb_build_object('full_name', p_name, 'role', p_role),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_id::text, v_id,
      jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;

  -- The sign-up trigger only allows guest or owner, so set the role here.
  update public.profiles set full_name = p_name, role = p_role where id = v_id;
end;
$$;

select pg_temp.make_test_user('admin@example.com', 'AdminDemo#2026', 'Demo Admin', 'admin');
select pg_temp.make_test_user('owner@example.com', 'OwnerDemo#2026', 'Demo Owner', 'owner');
select pg_temp.make_test_user('guest@example.com', 'GuestDemo#2026', 'Demo Guest', 'guest');

select p.full_name, p.role, u.email
  from public.profiles p join auth.users u on u.id = p.id
 where u.email like '%@example.com'
 order by p.role;
