-- Role helpers. If an account has a verified second factor, admin rights require a session that used it.
create function private.has_role(r text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles ur join public.profiles p on p.id = ur.user_id where ur.user_id = (select auth.uid()) and ur.role = r and p.status = 'active') $$;
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role('admin') and (coalesce((select auth.jwt()) ->> 'aal','aal1') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified')) $$;
create function private.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'active') $$;
create function private.owns(b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active() and exists (select 1 from public.business_owners where business_id = b and user_id = (select auth.uid())) $$;
create function private.owns_location(l uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.business_locations where id = l and private.owns(business_id)) $$;
create function private.business_visible(b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.businesses where id = b and status = 'published') or private.is_admin() or private.owns(b) $$;
create function private.server_context() returns boolean language sql stable set search_path = '' as $$
  select (select auth.uid()) is null and coalesce((select auth.role()),'postgres') <> 'anon' $$;

-- Triggers ---------------------------------------------------------------------------------------
create function private.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name',''),120));
  insert into public.user_roles (user_id, role) values (new.id, 'visitor');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();
create function private.sync_email() returns trigger language plpgsql security definer set search_path = '' as $$ begin update public.profiles set email = new.email where id = new.id; return new; end $$;
create trigger on_auth_user_email after update of email on auth.users for each row execute function private.sync_email();

create function private.guard_profile() returns trigger language plpgsql set search_path = '' as $$
begin if not (private.is_admin() or private.server_context() or pg_trigger_depth() > 1) then new.status = old.status; new.email = old.email; end if; return new; end $$;
create trigger guard before update on public.profiles for each row execute function private.guard_profile();

-- Owners can edit descriptive fields directly; identity fields go through an approval request.
create function private.guard_business() returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_admin() or private.server_context() or pg_trigger_depth() > 1 then return new; end if;
  if tg_op = 'INSERT' then
    new.status = 'pending'; new.verified = false; new.claimed = false; new.featured = false; new.rating_avg = null; new.rating_count = 0; new.submitted_by = auth.uid(); new.import_id = null; new.last_verified = null; new.source = 'Submitted by a visitor';
  else
    if (new.name, new.slug, new.phone, new.website, new.primary_category_id, new.status, new.verified, new.claimed, new.featured, new.rating_avg, new.rating_count, new.submitted_by, new.import_id, new.source, new.last_verified, new.opening_status)
      is distinct from (old.name, old.slug, old.phone, old.website, old.primary_category_id, old.status, old.verified, old.claimed, old.featured, old.rating_avg, old.rating_count, old.submitted_by, old.import_id, old.source, old.last_verified, old.opening_status)
    then raise exception 'These details need administrator approval. Send a change request instead.' using errcode = '42501'; end if;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.businesses for each row execute function private.guard_business();

create function private.force_pending() returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_admin() or private.server_context() then return new; end if;
  new.status = 'pending'; if tg_op = 'INSERT' then new.submitted_by = auth.uid(); else new.submitted_by = old.submitted_by; end if; return new;
end $$;
create trigger guard before insert or update on public.events for each row execute function private.force_pending();
create trigger guard before insert or update on public.deals for each row execute function private.force_pending();
create trigger guard before insert or update on public.jobs for each row execute function private.force_pending();

create function private.guard_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_admin() or private.server_context() or pg_trigger_depth() > 1 then return new; end if;
  if tg_op = 'UPDATE' then new.user_id = old.user_id; new.business_id = old.business_id; new.report_count = old.report_count; else new.report_count = 0; end if;
  new.status = 'pending'; return new;
end $$;
create function private.review_history() returns trigger language plpgsql security definer set search_path = '' as $$
begin if (new.status, new.body, new.rating) is distinct from (old.status, old.body, old.rating) then
  insert into public.review_history (review_id, changed_by, from_status, to_status, previous_body, previous_rating) values (new.id, auth.uid(), old.status, new.status, case when new.body <> old.body then old.body end, case when new.rating <> old.rating then old.rating end); end if; return null; end $$;
create trigger history after update on public.reviews for each row execute function private.review_history();
create trigger guard before insert or update on public.reviews for each row execute function private.guard_review();
create function private.guard_reply() returns trigger language plpgsql set search_path = '' as $$
begin if not (private.is_admin() or private.server_context()) then new.status = 'pending'; end if; return new; end $$;
create trigger guard before insert or update on public.review_replies for each row execute function private.guard_reply();

create function private.refresh_rating() returns trigger language plpgsql security definer set search_path = '' as $$
declare b uuid := coalesce(new.business_id, old.business_id);
begin
  update public.businesses set rating_count = s.c, rating_avg = s.a from (select count(*)::int c, round(avg(rating),2) a from public.reviews where business_id = b and status = 'approved') s where id = b;
  return null;
end $$;
create trigger rating after insert or update or delete on public.reviews for each row execute function private.refresh_rating();
create function private.sync_claimed() returns trigger language plpgsql security definer set search_path = '' as $$
declare b uuid := coalesce(new.business_id, old.business_id); begin update public.businesses set claimed = exists (select 1 from public.business_owners where business_id = b) where id = b; return null; end $$;
create trigger claimed after insert or delete on public.business_owners for each row execute function private.sync_claimed();
create function private.count_report() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.kind = 'review_report' and new.review_id is not null then update public.reviews set report_count = report_count + 1 where id = new.review_id; end if; return null; end $$;
create trigger report after insert on public.submissions for each row execute function private.count_report();

create function private.slug_redirect() returns trigger language plpgsql security definer set search_path = '' as $$
declare base text := tg_argv[0];
begin
  if new.slug is distinct from old.slug then
    delete from public.redirects where from_path = base || new.slug || '/';
    update public.redirects set to_path = base || new.slug || '/' where to_path = base || old.slug || '/';
    insert into public.redirects values (base || old.slug || '/', base || new.slug || '/') on conflict (from_path) do update set to_path = excluded.to_path;
  end if; return null;
end $$;
do $$ declare r record; begin
  for r in select * from (values ('businesses','/business/'),('attractions','/attractions/'),('events','/events/'),('articles','/guides/'),('schools','/schools/'),('neighborhoods','/neighborhoods/'),('jobs','/jobs/')) v(t,b) loop
    execute format('create trigger slug_redirect after update of slug on public.%I for each row execute function private.slug_redirect(%L)', r.t, r.b); end loop;
end $$;
create function private.category_path() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.path is null or new.path = '' or (tg_op='UPDATE' and new.slug is distinct from old.slug and new.path = old.path) then new.path = '/'||new.section||'/'||new.slug||'/'; end if; return new; end $$;
create trigger category_path before insert or update on public.categories for each row execute function private.category_path();
create function private.path_redirect() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.path is distinct from old.path then delete from public.redirects where from_path = new.path; insert into public.redirects values (old.path, new.path) on conflict (from_path) do update set to_path = excluded.to_path; end if; return null; end $$;
create trigger path_redirect after update on public.categories for each row execute function private.path_redirect();
create trigger path_redirect after update on public.pages for each row execute function private.path_redirect();
create function private.log_activity() returns trigger language plpgsql security definer set search_path = '' as $$
declare j jsonb := to_jsonb(coalesce(new, old));
begin
  if auth.uid() is not null and private.is_admin() then
    insert into public.activity_logs (user_id, action, entity, entity_id, summary) values (auth.uid(), lower(tg_op), tg_table_name, coalesce(j->>'id', j->>'user_id', j->>'key'), left(coalesce(j->>'name', j->>'title', j->>'path', j->>'role', j->>'key', j->>'status', ''),200));
  end if; return null;
end $$;

do $$ declare t text; begin
  for t in select c.table_name from information_schema.columns c where c.table_schema='public' and c.column_name='updated_at' and c.table_name in (select tablename from pg_tables where schemaname='public') loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t); end loop;
  foreach t in array array['businesses','categories','neighborhoods','zip_codes','attractions','schools','events','jobs','employers','deals','articles','pages','reviews','review_replies','business_claims','user_roles','profiles','submissions','website_settings','media','import_history','business_owners'] loop
    execute format('create trigger activity after insert or update or delete on public.%I for each row execute function private.log_activity()', t); end loop;
end $$;

-- Row Level Security -----------------------------------------------------------------------------
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('grant select on public.%I to anon', t);
    if t not in ('analytics_sessions','analytics_events','search_logs','activity_logs','review_history') then
      execute format('create policy admin_all on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    else execute format('create policy admin_read on public.%I for select to authenticated using ((select private.is_admin()))', t); end if;
  end loop;
  foreach t in array array['neighborhoods','zip_codes','categories','attractions','schools','employers','businesses','events','deals'] loop
    execute format('create policy public_read on public.%I for select to anon, authenticated using (status = ''published'')', t); end loop;
end $$;
grant usage, select on all sequences in schema public to service_role, authenticated;
create policy public_read on public.articles for select to anon, authenticated using (status = 'published' and coalesce(published_at, now()) <= now());
create policy public_read on public.pages for select to anon, authenticated using (status = 'published' and coalesce(published_at, now()) <= now());
create policy public_read on public.jobs for select to anon, authenticated using (status = 'published');
create policy public_read on public.geographic_boundaries for select to anon, authenticated using (true);
create policy public_read on public.redirects for select to anon, authenticated using (true);
create policy public_read on public.website_settings for select to anon, authenticated using (is_public);
do $$ declare t text; begin
  foreach t in array array['business_locations','business_categories','business_images','business_services'] loop
    execute format('create policy public_read on public.%I for select to anon, authenticated using (private.business_visible(business_id))', t); end loop;
end $$;
create policy public_read on public.business_hours for select to anon, authenticated using (exists (select 1 from public.business_locations l where l.id = location_id));
create policy public_read on public.event_occurrences for select to anon, authenticated using (exists (select 1 from public.events e where e.id = event_id));
create policy public_read on public.reviews for select to anon, authenticated using (status = 'approved');
create policy public_read on public.review_replies for select to anon, authenticated using (status = 'approved' and exists (select 1 from public.reviews r where r.id = review_id));

create policy self_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy self_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy self_read on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create policy owner_read on public.businesses for select to authenticated using (private.owns(id) or submitted_by = (select auth.uid()));
create policy submit on public.businesses for insert to authenticated with check ((select private.is_active()) and submitted_by = (select auth.uid()));
create policy owner_update on public.businesses for update to authenticated using (private.owns(id)) with check (private.owns(id));
create policy owner_read on public.business_owners for select to authenticated using (user_id = (select auth.uid()));
do $$ declare t text; begin
  foreach t in array array['business_images','business_services'] loop
    execute format('create policy owner_write on public.%I for all to authenticated using (private.owns(business_id)) with check (private.owns(business_id))', t); end loop;
end $$;
create policy owner_write on public.business_hours for all to authenticated using (private.owns_location(location_id)) with check (private.owns_location(location_id));
-- A visitor may add the first address and categories to a listing they just suggested, while it is pending.
create function private.my_pending(b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active() and exists (select 1 from public.businesses where id = b and submitted_by = (select auth.uid()) and status = 'pending') $$;
create policy submitter_add on public.business_locations for insert to authenticated with check (private.my_pending(business_id));
create policy submitter_read on public.business_locations for select to authenticated using (private.my_pending(business_id));
create policy submitter_add on public.business_categories for insert to authenticated with check (private.my_pending(business_id));

create policy own_read on public.business_claims for select to authenticated using (user_id = (select auth.uid()));
create policy own_insert on public.business_claims for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and status = 'pending' and decided_by is null and admin_note is null);
create function private.guard_claim() returns trigger language plpgsql set search_path = '' as $$
begin if private.is_admin() or private.server_context() then return new; end if;
  if (new.user_id, new.business_id, new.admin_note, new.decided_by) is distinct from (old.user_id, old.business_id, old.admin_note, old.decided_by) then raise exception 'Not allowed' using errcode='42501'; end if;
  new.status = 'pending'; return new; end $$;
create trigger guard before update on public.business_claims for each row execute function private.guard_claim();
create policy own_update on public.business_claims for update to authenticated using (user_id = (select auth.uid()) and status in ('pending','more_info')) with check (user_id = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['events','deals','jobs'] loop
    execute format('create policy own_read on public.%I for select to authenticated using (submitted_by = (select auth.uid()) or private.owns(business_id))', t); end loop;
end $$;
create policy own_insert on public.events for insert to authenticated with check ((select private.is_active()) and submitted_by = (select auth.uid()) and (business_id is null or private.owns(business_id)));
create policy own_insert on public.jobs for insert to authenticated with check ((select private.is_active()) and submitted_by = (select auth.uid()) and (business_id is null or private.owns(business_id)));
create policy own_insert on public.deals for insert to authenticated with check (private.owns(business_id));
create policy own_update on public.deals for update to authenticated using (private.owns(business_id)) with check (private.owns(business_id));
create policy own_update on public.events for update to authenticated using (business_id is not null and private.owns(business_id)) with check (private.owns(business_id));
create policy own_delete on public.deals for delete to authenticated using (private.owns(business_id));
create policy own_delete on public.events for delete to authenticated using (submitted_by = (select auth.uid()) and status = 'pending' or private.owns(business_id));
create function private.my_event(e uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active() and exists (select 1 from public.events where id = e and status = 'pending' and submitted_by = (select auth.uid()) or id = e and private.owns(business_id)) $$;
create policy own_write on public.event_occurrences for all to authenticated using (private.my_event(event_id)) with check (private.my_event(event_id));

create policy own_read on public.reviews for select to authenticated using (user_id = (select auth.uid()) or private.owns(business_id));
create policy own_insert on public.reviews for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and not private.owns(business_id));
create policy own_update on public.reviews for update to authenticated using (user_id = (select auth.uid()) and (select private.is_active())) with check (user_id = (select auth.uid()));
create policy own_delete on public.reviews for delete to authenticated using (user_id = (select auth.uid()));
create function private.owns_review(r uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.reviews where id = r and status = 'approved' and private.owns(business_id)) $$;
create policy owner_write on public.review_replies for all to authenticated using (user_id = (select auth.uid()) and private.owns_review(review_id)) with check (user_id = (select auth.uid()) and private.owns_review(review_id));

do $$ declare t text; begin
  foreach t in array array['favorites','favorite_collections','visitor_history'] loop
    execute format('create policy own_all on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_active()))', t); end loop;
end $$;
create policy own_read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy own_update on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_delete on public.notifications for delete to authenticated using (user_id = (select auth.uid()));
create policy owner_read on public.inquiries for select to authenticated using (private.owns(business_id));
create policy owner_update on public.inquiries for update to authenticated using (private.owns(business_id)) with check (private.owns(business_id));
create policy own_read on public.submissions for select to authenticated using (user_id = (select auth.uid()));
create policy own_insert on public.submissions for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and status = 'pending' and admin_note is null
  and (kind not in ('business_change','listing_removal') or private.owns(business_id)));

-- Storage: public media, private ownership documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('media','media',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']),
 ('claims','claims',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy media_admin on storage.objects for all to authenticated using (bucket_id in ('media','claims') and (select private.is_admin())) with check (bucket_id in ('media','claims') and (select private.is_admin()));
create policy own_upload on storage.objects for insert to authenticated with check (bucket_id in ('media','claims') and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_active()));
create policy own_files on storage.objects for select to authenticated using (bucket_id in ('media','claims') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy own_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
