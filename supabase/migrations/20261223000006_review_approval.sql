-- Reviews wait for approval unless an administrator turns that off in Website Settings.
-- Even then, a review with a link in it, or one that was rejected before, still waits.
create or replace function private.guard_review() returns trigger language plpgsql set search_path = '' as $$
declare wait boolean := coalesce((select (value ->> 'review_approval')::boolean from public.website_settings where key = 'rules'), true);
begin
  if private.is_admin() or private.server_context() or pg_trigger_depth() > 1 then return new; end if;
  if tg_op = 'UPDATE' then new.user_id = old.user_id; new.business_id = old.business_id; new.report_count = old.report_count; else new.report_count = 0; end if;
  if wait or (coalesce(new.title,'') || ' ' || new.body) ~* '(https?://|www\.|\.(com|net|org|ru|info)\y)' or (tg_op = 'UPDATE' and old.status <> 'approved' and old.status <> 'pending')
    then new.status = 'pending'; else new.status = 'approved'; end if;
  return new;
end $$;
-- How complete the published listings are, for the dashboard.
create function public.directory_progress() returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
begin perform private.require_admin(); return (select jsonb_build_object('listings',count(*),
  'address',count(*) filter (where exists (select 1 from business_locations l where l.business_id=b.id and l.address is not null)),
  'phone',count(*) filter (where phone is not null),'website',count(*) filter (where website is not null),
  'hours',count(*) filter (where exists (select 1 from business_locations l join business_hours h on h.location_id=l.id where l.business_id=b.id)),
  'photos',count(*) filter (where cover_url is not null or exists (select 1 from business_images i where i.business_id=b.id)),
  'verified',count(*) filter (where verified)) from businesses b where status='published'); end $$;
revoke execute on function public.directory_progress from public, anon;
grant execute on function public.directory_progress to authenticated;
