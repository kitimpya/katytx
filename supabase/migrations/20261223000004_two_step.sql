-- Accounts with two-step sign-in get no private data and can save nothing until the code has been entered.
-- Applies to every account, not only administrators.
create function private.mfa_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal','aal1') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified') $$;
grant execute on function private.mfa_ok() to authenticated;

-- owns(), my_pending() and my_event() build on this one.
create or replace function private.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select private.mfa_ok() and exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'active') $$;

-- Restrictive policies are required in addition to the existing ones.
do $$ declare t text; begin
  for t in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and c.relrowsecurity loop
    execute format('create policy two_step_insert on public.%I as restrictive for insert to authenticated with check ((select private.mfa_ok()))', t);
    execute format('create policy two_step_update on public.%I as restrictive for update to authenticated using ((select private.mfa_ok()))', t);
    execute format('create policy two_step_delete on public.%I as restrictive for delete to authenticated using ((select private.mfa_ok()))', t);
    -- Tables the public cannot read hold private data. The sign-in page itself needs profiles and user_roles.
    if t not in ('profiles','user_roles') and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t and 'anon' = any(p.roles)) then
      execute format('create policy two_step_read on public.%I as restrictive for select to authenticated using ((select private.mfa_ok()))', t);
    end if;
  end loop;
end $$;
create policy two_step on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('media','claims') or (select private.mfa_ok()))
  with check (bucket_id not in ('media','claims') or (select private.mfa_ok()));
