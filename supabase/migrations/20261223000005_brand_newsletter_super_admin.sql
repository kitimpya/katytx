-- 1. Map points carry the icon of their category -------------------------------------------------
create or replace function public.map_points() returns jsonb language sql stable set search_path = 'public' as $$
  select coalesce(jsonb_agg(to_jsonb(pt)),'[]') from (
    select b.name n, '/business/'||b.slug||'/' u, c.name c, case when c.section='restaurants' then 'Restaurants' when c.section='shopping' then 'Shopping' else 'Services' end g, round(l.latitude::numeric,5) y, round(l.longitude::numeric,5) x, l.address a, c.icon i
      from businesses b join business_locations l on l.business_id=b.id left join categories c on c.id=b.primary_category_id where b.status='published' and b.opening_status <> 'closed' and l.latitude is not null
    union all select name, '/attractions/'||slug||'/', initcap(replace(coalesce(kinds[1],'attraction'),'-',' ')), case when kinds && array['parks','playgrounds'] then 'Parks' else 'Attractions' end, round(latitude::numeric,5), round(longitude::numeric,5), address, kinds[1] from attractions where status='published' and latitude is not null
    union all select name, '/schools/'||slug||'/', 'School', 'Schools', round(latitude::numeric,5), round(longitude::numeric,5), address, 'GraduationCap' from schools where status='published' and latitude is not null
    union all select name, '/neighborhoods/'||slug||'/', 'Neighborhood', 'Neighborhoods', round(latitude::numeric,5), round(longitude::numeric,5), null, 'House' from neighborhoods where status='published' and latitude is not null) pt $$;

-- 2. Super administrator --------------------------------------------------------------------------
-- Only a super administrator can add or remove administrators, and only the server can add a super administrator.
alter table public.user_roles drop constraint user_roles_role_check;
alter table public.user_roles add constraint user_roles_role_check check (role in ('super_admin','admin','business_owner','visitor'));
create function private.is_super() returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin() and private.has_role('super_admin') $$;
grant execute on function private.is_super() to authenticated;
create function private.guard_roles() returns trigger language plpgsql set search_path = '' as $$
declare r text := case when tg_op = 'DELETE' then old.role else new.role end;
begin
  if private.server_context() or pg_trigger_depth() > 1 then return coalesce(new, old); end if;
  if r = 'super_admin' or (tg_op = 'UPDATE' and old.role = 'super_admin') then
    raise exception 'The super administrator role can only be changed from the server.' using errcode = '42501'; end if;
  if (r = 'admin' or (tg_op = 'UPDATE' and old.role = 'admin')) and not private.is_super() then
    raise exception 'Only the super administrator can add or remove administrators.' using errcode = '42501'; end if;
  if tg_op = 'DELETE' and r = 'admin' and exists (select 1 from public.user_roles where user_id = old.user_id and role = 'super_admin') then
    raise exception 'The super administrator cannot lose administrator access.' using errcode = '42501'; end if;
  return coalesce(new, old);
end $$;
create trigger guard before insert or update or delete on public.user_roles for each row execute function private.guard_roles();
create function private.guard_super_profile() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not private.server_context() and exists (select 1 from public.user_roles where user_id = old.id and role in ('admin','super_admin')) and not private.is_super() then
    raise exception 'Only the super administrator can suspend an administrator.' using errcode = '42501'; end if;
  if new.status = 'suspended' and exists (select 1 from public.user_roles where user_id = old.id and role = 'super_admin') and not private.server_context() then
    raise exception 'The super administrator cannot be suspended.' using errcode = '42501'; end if;
  return new;
end $$;
create trigger guard_super before update on public.profiles for each row execute function private.guard_super_profile();

-- Addresses that become super administrator when they register and confirm their email. Filled by "npm run setup".
create table private.super_admin_emails (email text primary key check (email = lower(email)));
create function private.grant_super() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and exists (select 1 from private.super_admin_emails where email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id,'admin'),(new.id,'super_admin') on conflict do nothing; end if;
  return new;
end $$;
create trigger on_auth_user_super after insert or update of email_confirmed_at on auth.users for each row execute function private.grant_super();

-- 3. Newsletter ------------------------------------------------------------------------------------
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(), email text not null unique check (email = lower(email) and char_length(email) <= 254),
  lang text not null default 'en' check (lang in ('en','es')), status text not null default 'pending' check (status in ('pending','confirmed','unsubscribed')),
  token uuid not null unique default gen_random_uuid(), asked_at timestamptz, confirmed_at timestamptz, unsubscribed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.newsletter_subscribers (status, created_at desc);
create table public.newsletter_issues (
  id uuid primary key default gen_random_uuid(), subject text not null check (char_length(subject) between 3 and 150), body_html text not null,
  status text not null default 'draft' check (status in ('draft','sending','sent')), sent_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
-- One row per email sent, so that nobody gets an issue twice.
create table public.newsletter_sends (
  issue_id uuid not null references public.newsletter_issues on delete cascade, subscriber_id uuid not null references public.newsletter_subscribers on delete cascade,
  sent_at timestamptz not null default now(), primary key (issue_id, subscriber_id));
create index on public.newsletter_sends (subscriber_id);
create trigger touch before update on public.newsletter_subscribers for each row execute function private.touch();
create trigger touch before update on public.newsletter_issues for each row execute function private.touch();
do $$ declare t text; begin
  foreach t in array array['newsletter_subscribers','newsletter_issues','newsletter_sends'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy admin_all on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop; end $$;
create function public.newsletter_queue(issue uuid, lim int default 100) returns table (id uuid, email text, token uuid, lang text) language sql stable set search_path = '' as $$
  select s.id, s.email, s.token, s.lang from public.newsletter_subscribers s where s.status = 'confirmed'
    and not exists (select 1 from public.newsletter_sends n where n.issue_id = issue and n.subscriber_id = s.id) order by s.created_at, s.id limit lim $$;
revoke execute on function public.newsletter_queue from public, anon;
grant execute on function public.newsletter_queue to authenticated, service_role;
