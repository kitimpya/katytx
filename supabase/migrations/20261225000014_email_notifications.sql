-- Every notification also goes out by email, and administrators hear about new work.
alter table public.notifications add column emailed_at timestamptz, add column reply_to text;
update public.notifications set emailed_at = now();
create index notifications_to_email on public.notifications (created_at) where emailed_at is null;
-- People may only mark their notifications as read. The text and the email state belong to the site.
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;
create function private.notify_admins() returns trigger language plpgsql security definer set search_path = '' as $$
declare j jsonb := to_jsonb(new); t text; b text; h text; r text; biz text;
begin
  if tg_table_name in ('businesses','events','jobs','deals') and (j->>'submitted_by' is null or j->>'status' <> 'pending') then return null; end if;
  if tg_table_name = 'reviews' and j->>'status' <> 'pending' then return null; end if;
  if j->>'business_id' is not null then select name into biz from public.businesses where id = (j->>'business_id')::uuid; end if;
  case tg_table_name
    when 'submissions' then
      t := case j->>'kind' when 'contact' then 'New contact message' when 'problem_report' then 'New problem report' when 'review_report' then 'A review was reported'
        when 'business_change' then 'A business asked for a change' when 'listing_removal' then 'A business asked to be removed' else 'New submission' end;
      b := concat_ws(E'\n', nullif(concat_ws(', ', j->>'name', j->>'email'), ''), biz, j->>'page_url', j->>'message'); h := '/admin/submissions/'; r := j->>'email';
    when 'business_claims' then
      t := 'New ownership claim'; b := concat_ws(E'\n', biz, concat_ws(', ', j->>'contact_name', j->>'job_title', j->>'email'), j->>'message'); h := '/admin/claims/'; r := j->>'email';
    when 'reviews' then t := 'A review is waiting for approval'; b := concat_ws(E'\n', biz, j->>'body'); h := '/admin/reviews/';
    when 'businesses' then t := 'New business to approve'; b := concat_ws(E'\n', j->>'name', j->>'summary'); h := '/admin/businesses/';
    when 'events' then t := 'New event to approve'; b := j->>'title'; h := '/admin/events/';
    when 'jobs' then t := 'New job to approve'; b := j->>'title'; h := '/admin/jobs/';
    else t := 'New offer to approve'; b := concat_ws(E'\n', biz, j->>'title'); h := '/admin/deals/';
  end case;
  insert into public.notifications (user_id, title, body, href, reply_to)
    select distinct p.id, t, left(b, 4000), h, r from public.user_roles u join public.profiles p on p.id = u.user_id
    where u.role = 'admin' and p.status = 'active';
  return null;
end $$;
revoke execute on function private.notify_admins() from public, anon, authenticated;
do $$ declare t text; begin foreach t in array array['submissions','business_claims','reviews','businesses','events','jobs','deals'] loop
  execute format('create trigger notify_admins after insert on public.%I for each row execute function private.notify_admins()', t); end loop; end $$;
-- The owner's email shows the customer's message, and a reply goes straight to the customer.
create function private.notify_inquiry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, title, body, href, reply_to)
    select o.user_id, 'New customer inquiry', concat_ws(E'\n', b.name, concat_ws(', ', new.name, new.email, new.phone), new.message), '/dashboard/business/inquiries/', new.email
    from public.business_owners o join public.businesses b on b.id = o.business_id
    where o.business_id = new.business_id;
  return null;
end $$;
revoke execute on function private.notify_inquiry() from public, anon, authenticated;
drop trigger notify_owner on public.inquiries;
create trigger notify_owner after insert on public.inquiries for each row execute function private.notify_inquiry();
