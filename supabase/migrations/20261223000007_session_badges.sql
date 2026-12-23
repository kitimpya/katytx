-- One trip to the database instead of four on every dashboard page.
-- Returns nothing when the session has been ended, for example with "sign out everywhere".
create function public.my_session() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.full_name, 'email', p.email, 'avatar', p.avatar_url, 'status', p.status, 'prefs', p.notification_prefs,
    'roles', (select coalesce(jsonb_agg(r.role), '[]') from public.user_roles r where r.user_id = p.id),
    'mfa', exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified'))
    || case when private.mfa_ok() then jsonb_build_object(
      'unread', (select count(*) from public.notifications n where n.user_id = p.id and n.read_at is null),
      'owns', (select count(*) from public.business_owners o where o.user_id = p.id),
      'inquiries', (select count(*) from public.inquiries i join public.business_owners o on o.business_id = i.business_id where o.user_id = p.id and i.status = 'new'))
      else '{}' end
  from public.profiles p
  where p.id = (select auth.uid())
    and exists (select 1 from auth.sessions s where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid and s.user_id = p.id) $$;
revoke all on function public.my_session() from public, anon;
grant execute on function public.my_session() to authenticated;

-- Badges that administrators give to businesses.
create table public.business_badges (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  badge text not null check (badge in ('verified','featured','top-rated','local-favorite','community-partner','new-in-katy','editors-pick')),
  note text check (char_length(note) <= 300),
  awarded_on date not null default (now() at time zone 'America/Chicago')::date,
  expires_on date check (expires_on is null or expires_on >= awarded_on),
  awarded_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id, badge));
create index on public.business_badges (awarded_by);
alter table public.business_badges enable row level security;
-- The private note and who gave the badge stay with administrators.
revoke all on public.business_badges from anon, authenticated;
grant select (id, business_id, badge, awarded_on, expires_on) on public.business_badges to anon, authenticated;
create policy public_read on public.business_badges for select to anon, authenticated using (private.business_visible(business_id));

create function public.admin_badges() returns table (id uuid, business_id uuid, badge text, note text, awarded_on date, expires_on date, name text, slug text, address text)
language plpgsql stable security definer set search_path = '' as $$ begin
  if not private.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return query select g.id, g.business_id, g.badge, g.note, g.awarded_on, g.expires_on, b.name, b.slug,
    (select l.address from public.business_locations l where l.business_id = b.id order by l.is_primary desc limit 1)
    from public.business_badges g join public.businesses b on b.id = g.business_id order by g.created_at desc; end $$;

create function public.give_badge(biz uuid, kind text, why text default null, until date default null) returns void
language plpgsql security definer set search_path = '' as $$ begin
  if not private.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  insert into public.business_badges (business_id, badge, note, expires_on, awarded_by)
    values (biz, kind, nullif(trim(why), ''), until, (select auth.uid()))
    on conflict (business_id, badge) do update set note = excluded.note, expires_on = excluded.expires_on,
      awarded_on = (now() at time zone 'America/Chicago')::date, awarded_by = excluded.awarded_by;
  -- These two badges also switch on the matching mark on the listing.
  if kind = 'verified' then update public.businesses set verified = true, last_verified = (now() at time zone 'America/Chicago')::date where id = biz;
  elsif kind = 'featured' then update public.businesses set featured = true where id = biz; end if;
end $$;

create function public.take_badge(award uuid) returns void language plpgsql security definer set search_path = '' as $$
declare g public.business_badges; begin
  if not private.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  delete from public.business_badges where id = award returning * into g;
  if g.badge = 'verified' then update public.businesses set verified = false where id = g.business_id;
  elsif g.badge = 'featured' then update public.businesses set featured = false where id = g.business_id; end if;
end $$;
revoke all on function public.admin_badges(), public.give_badge(uuid, text, text, date), public.take_badge(uuid) from public, anon;
grant execute on function public.admin_badges(), public.give_badge(uuid, text, text, date), public.take_badge(uuid) to authenticated;
