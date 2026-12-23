-- The person who suggests a business can add its hours and services while it waits for review.
create policy submitter_add on public.business_services for insert to authenticated with check (private.my_pending(business_id));
create policy submitter_add on public.business_hours for insert to authenticated
  with check (exists (select 1 from public.business_locations l where l.id = location_id and private.my_pending(l.business_id)));
