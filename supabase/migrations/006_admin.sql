-- Admin tools.
-- Emails live in Supabase's private auth.users table and roles can't be
-- changed from the website directly, so these two functions do it safely:
-- they refuse to run for anyone who isn't an admin.

-- All users with their email, for the admin dashboard.
create function public.admin_list_users()
returns table (id uuid, email text, full_name text, role text, created_at timestamptz)
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can list users';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.created_at
      from public.profiles p
      join auth.users u on u.id = p.id
     order by p.created_at desc;
end;
$$;

-- Change a user's role. An admin can't remove their own admin role,
-- so the site is never left without an admin by accident.
create function public.admin_set_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  if p_role not in ('guest', 'owner', 'admin') then
    raise exception 'Unknown role %', p_role;
  end if;
  if p_user_id = auth.uid() and p_role <> 'admin' then
    raise exception 'You can''t remove your own admin role';
  end if;
  update public.profiles set role = p_role where id = p_user_id;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
