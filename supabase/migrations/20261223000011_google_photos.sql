-- Google place IDs may be kept. Photos, photo links and names from Google may not, so there is no column for them.
create table public.business_places (
  business_id uuid primary key references public.businesses on delete cascade,
  place_id text, checked_at timestamptz not null default now());
alter table public.business_places enable row level security;
revoke all on public.business_places from anon, authenticated;
-- Counts requests to Google per month, so the free amount is never passed.
create table public.google_usage (month text not null, kind text not null, hits int not null default 0, primary key (month, kind));
alter table public.google_usage enable row level security;
revoke all on public.google_usage from anon, authenticated;
create function public.google_use(k text, cap int) returns boolean language plpgsql security definer set search_path = '' as $$
declare h int; m text := to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM');
begin
  insert into public.google_usage as g (month, kind, hits) values (m, k, 1)
    on conflict (month, kind) do update set hits = g.hits + 1 where g.hits < cap returning hits into h;
  return h is not null and h <= cap;
end $$;
revoke all on function public.google_use(text, int) from public, anon, authenticated;
grant execute on function public.google_use(text, int) to service_role;
grant all on public.business_places, public.google_usage to service_role;
-- Google asks websites that show its content to say so in both documents.
update public.pages set body_html = body_html || '<h2>Google Maps content</h2><p>Some business pages show a photo or map from Google Maps. Your use of it is covered by the <a href="https://maps.google.com/help/terms_maps/">Google Maps Additional Terms of Service</a> and the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>'
  where path = '/terms-of-service/' and body_html not like '%terms_maps%';
update public.pages set body_html = body_html || '<h2>Google Maps content</h2><p>When a business page shows a photo or map from Google Maps, your browser loads it from Google. Google then receives your internet address and browser details, as described in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>'
  where path = '/privacy-policy/' and body_html not like '%Google Maps content%';
