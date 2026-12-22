-- Explore Katy TX: core schema
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, full_name text check (char_length(full_name) <= 120), avatar_url text,
  status text not null default 'active' check (status in ('active','suspended')),
  notification_prefs jsonb not null default '{"reviews":true,"claims":true,"submissions":true}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.user_roles (
  user_id uuid not null references public.profiles on delete cascade,
  role text not null check (role in ('admin','business_owner','visitor')),
  created_at timestamptz not null default now(), primary key (user_id, role));

create table public.geographic_boundaries (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('zip','county','city')),
  ref text not null, name text not null, geom extensions.geometry(MultiPolygon,4326) not null,
  source text not null, source_url text, source_year int,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (kind, ref));
create index on public.geographic_boundaries using gist (geom);

create table public.zip_codes (
  id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^\d{5}$'), name text not null,
  summary text, body_html text, counties text[] not null default '{}', land_sq_mi numeric,
  population int, population_year text, population_source text, population_url text,
  median_income int, median_home_value int, median_age numeric, census_2020 int,
  latitude double precision, longitude double precision, seo_title text, meta_description text,
  faqs jsonb not null default '[]', sources jsonb not null default '[]', image_url text, image_alt text, image_credit text,
  status text not null default 'draft' check (status in ('draft','published','archived')), last_verified date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.neighborhoods (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  summary text, body_html text, zip_code text, county text, in_city_limits boolean not null default false,
  latitude double precision, longitude double precision, website text,
  facts jsonb not null default '[]', faqs jsonb not null default '[]', sources jsonb not null default '[]',
  image_url text, image_alt text, image_credit text, seo_title text, meta_description text, featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived')), last_verified date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.categories (
  id uuid primary key default gen_random_uuid(), slug text not null, name text not null,
  section text not null check (section in ('directory','restaurants','shopping')), path text not null unique check (path ~ '^/([a-z0-9-]+/)+$'), parent_id uuid references public.categories on delete set null,
  icon text, summary text, body_html text, seo_title text, meta_description text,
  faqs jsonb not null default '[]', sources jsonb not null default '[]', sort int not null default 100, featured boolean not null default false,
  status text not null default 'published' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (section, slug));

create table public.import_history (
  id uuid primary key default gen_random_uuid(), entity text not null, filename text not null, user_id uuid references public.profiles on delete set null,
  total int not null default 0, inserted int not null default 0, updated int not null default 0, skipped int not null default 0, failed int not null default 0,
  status text not null default 'running' check (status in ('running','completed','rolled_back')), options jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.import_items (
  id bigint generated always as identity primary key, import_id uuid not null references public.import_history on delete cascade,
  record_id uuid not null, action text not null check (action in ('insert','update')), previous jsonb, created_at timestamptz not null default now());
create index on public.import_items (import_id);
create table public.import_errors (
  id bigint generated always as identity primary key, import_id uuid not null references public.import_history on delete cascade,
  row_number int not null, row_data jsonb not null, error text not null, created_at timestamptz not null default now());
create index on public.import_errors (import_id);

create table public.businesses (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null check (char_length(name) between 2 and 160),
  summary text check (char_length(summary) <= 400), description text, primary_category_id uuid references public.categories on delete set null,
  phone text, email text, website text, booking_url text, facebook text, instagram text, x_url text, youtube text,
  price_range smallint check (price_range between 1 and 4), payment_methods text[] not null default '{}', parking text,
  accessibility text[] not null default '{}', amenities text[] not null default '{}', faqs jsonb not null default '[]',
  logo_url text, cover_url text, cover_alt text, image_credit text,
  opening_status text not null default 'open' check (opening_status in ('open','newly_opened','coming_soon','temporarily_closed','closed')), opened_on date,
  verified boolean not null default false, claimed boolean not null default false, featured boolean not null default false,
  source text, source_url text, last_verified date, seo_title text, meta_description text,
  rating_avg numeric(3,2), rating_count int not null default 0,
  status text not null default 'pending' check (status in ('draft','pending','published','rejected','archived')),
  submitted_by uuid references public.profiles on delete set null, import_id uuid references public.import_history on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.businesses (status, featured); create index on public.businesses (primary_category_id);
create index on public.businesses using gin (name extensions.gin_trgm_ops);
create index on public.businesses (import_id); create index on public.businesses (submitted_by);

create table public.business_locations (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade,
  label text, address text, city text default 'Katy', state text default 'TX', zip_code text, county text,
  neighborhood_id uuid references public.neighborhoods on delete set null, latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  geog extensions.geography(Point,4326) generated always as (case when latitude is null or longitude is null then null else extensions.st_setsrid(extensions.st_makepoint(longitude, latitude),4326)::extensions.geography end) stored,
  phone text, is_primary boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.business_locations (business_id); create index on public.business_locations (zip_code);
create index on public.business_locations (neighborhood_id); create index on public.business_locations using gist (geog);
create unique index one_primary_location on public.business_locations (business_id) where is_primary;

create table public.business_categories (business_id uuid references public.businesses on delete cascade, category_id uuid references public.categories on delete cascade, created_at timestamptz not null default now(), primary key (business_id, category_id));
create index on public.business_categories (category_id);
create table public.business_hours (
  id uuid primary key default gen_random_uuid(), location_id uuid not null references public.business_locations on delete cascade,
  day smallint check (day between 0 and 6), date date, opens time, closes time, is_closed boolean not null default false, note text,
  created_at timestamptz not null default now(), check ((day is null) <> (date is null)), check (is_closed or (opens is not null and closes is not null)));
create index on public.business_hours (location_id);
create table public.business_images (id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade, url text not null, alt text, credit text, sort int not null default 0, created_at timestamptz not null default now());
create index on public.business_images (business_id);
create table public.business_services (id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade, name text not null, description text, price text, sort int not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.business_services (business_id);
create table public.business_owners (business_id uuid references public.businesses on delete cascade, user_id uuid references public.profiles on delete cascade, created_at timestamptz not null default now(), primary key (business_id, user_id));
create index on public.business_owners (user_id);
create table public.business_claims (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade, user_id uuid not null references public.profiles on delete cascade,
  contact_name text not null, job_title text, phone text, email text, message text, evidence_paths text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','more_info','approved','rejected')), admin_note text,
  decided_by uuid references public.profiles on delete set null, decided_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index one_open_claim on public.business_claims (business_id, user_id) where status in ('pending','more_info');
create index on public.business_claims (user_id);

create table public.attractions (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, summary text, body_html text,
  kinds text[] not null default '{}', address text, city text default 'Katy', zip_code text, county text, neighborhood_id uuid references public.neighborhoods on delete set null,
  latitude double precision, longitude double precision, phone text, website text, price_info text, is_free boolean not null default false,
  is_indoor boolean not null default false, kid_friendly boolean not null default false, accessibility text[] not null default '{}', hours_text text,
  image_url text, image_alt text, image_credit text, faqs jsonb not null default '[]', sources jsonb not null default '[]', featured boolean not null default false,
  seo_title text, meta_description text, source_url text, last_verified date, import_id uuid references public.import_history on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.attractions using gin (kinds); create index on public.attractions (neighborhood_id); create index on public.attractions (import_id);

create table public.schools (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, level text not null check (level in ('elementary','middle','high','private','daycare','other')),
  grades text, district text, summary text, body_html text, address text, city text, zip_code text, county text, latitude double precision, longitude double precision,
  phone text, website text, nces_id text unique, image_url text, image_alt text, image_credit text, faqs jsonb not null default '[]', sources jsonb not null default '[]',
  seo_title text, meta_description text, source_url text, last_verified date, import_id uuid references public.import_history on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.schools (level, status); create index on public.schools (zip_code); create index on public.schools (import_id);

create table public.events (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, summary text, body_html text,
  category text not null default 'community' check (category in ('festivals','christmas','halloween','july-4th','easter','music','sports','family','markets','community','business','arts')),
  venue text, address text, city text default 'Katy', zip_code text, latitude double precision, longitude double precision, organizer text,
  price_info text, is_free boolean not null default false, ticket_url text, website text, image_url text, image_alt text, image_credit text,
  faqs jsonb not null default '[]', sources jsonb not null default '[]', featured boolean not null default false, seo_title text, meta_description text,
  source_url text, last_verified date, business_id uuid references public.businesses on delete set null, submitted_by uuid references public.profiles on delete set null,
  import_id uuid references public.import_history on delete set null,
  status text not null default 'pending' check (status in ('draft','pending','published','rejected','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.events (status, category); create index on public.events (business_id); create index on public.events (submitted_by); create index on public.events (import_id);
create table public.event_occurrences (id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events on delete cascade, starts_at timestamptz not null, ends_at timestamptz, all_day boolean not null default false, cancelled boolean not null default false, created_at timestamptz not null default now(), check (ends_at is null or ends_at >= starts_at));
create index on public.event_occurrences (event_id); create index on public.event_occurrences (starts_at);

create table public.employers (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, sector text not null check (sector in ('education','government','medical','corporate','retail')),
  careers_url text not null, note text, sort int not null default 100, last_verified date, status text not null default 'published' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.jobs (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, employer_name text not null, business_id uuid references public.businesses on delete set null,
  description_html text not null, employment_type text not null default 'FULL_TIME' check (employment_type in ('FULL_TIME','PART_TIME','CONTRACTOR','TEMPORARY','INTERN')),
  salary_min numeric, salary_max numeric, salary_unit text check (salary_unit in ('HOUR','WEEK','MONTH','YEAR')), address text, city text default 'Katy', zip_code text,
  is_city_job boolean not null default false, apply_url text, apply_email text, posted_at date not null default current_date, expires_at date not null,
  seo_title text, meta_description text, submitted_by uuid references public.profiles on delete set null, status text not null default 'pending' check (status in ('draft','pending','published','rejected','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (expires_at >= posted_at));
create index on public.jobs (status, expires_at); create index on public.jobs (business_id); create index on public.jobs (submitted_by);
create table public.deals (
  id uuid primary key default gen_random_uuid(), slug text not null unique, business_id uuid not null references public.businesses on delete cascade, title text not null, description text,
  kind text not null default 'deal' check (kind in ('deal','kids-eat-free','happy-hour')), days smallint[] not null default '{}', time_text text, terms text, starts_on date, ends_on date,
  source_url text, last_verified date, submitted_by uuid references public.profiles on delete set null,
  status text not null default 'pending' check (status in ('draft','pending','published','rejected','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.deals (business_id); create index on public.deals (submitted_by);

create table public.articles (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, excerpt text, body_html text, category text, author_name text not null default 'Explore Katy TX',
  image_url text, image_alt text, image_credit text, faqs jsonb not null default '[]', sources jsonb not null default '[]', seo_title text, meta_description text, featured boolean not null default false,
  published_at timestamptz, last_verified date, status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.articles (status, published_at desc);
create table public.pages (
  id uuid primary key default gen_random_uuid(), path text not null unique check (path ~ '^/([a-z0-9-]+/)*$'), h1 text not null, seo_title text not null, meta_description text,
  template text not null default 'article', config jsonb not null default '{}', intro text, body_html text, faqs jsonb not null default '[]', sources jsonb not null default '[]',
  image_url text, image_alt text, image_credit text, noindex boolean not null default false, status text not null default 'draft' check (status in ('draft','published','archived')), last_verified date,
  published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.reviews (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade, user_id uuid not null references public.profiles on delete cascade,
  author_name text not null, rating smallint not null check (rating between 1 and 5), title text check (char_length(title) <= 120), body text not null check (char_length(body) between 20 and 4000),
  status text not null default 'pending' check (status in ('pending','approved','rejected','spam')), report_count int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (business_id, user_id));
create index on public.reviews (status); create index on public.reviews (user_id);
create table public.review_history (id bigint generated always as identity primary key, review_id uuid not null references public.reviews on delete cascade, changed_by uuid references public.profiles on delete set null, from_status text, to_status text, previous_body text, previous_rating smallint, created_at timestamptz not null default now());
create index on public.review_history (review_id);
create table public.review_replies (
  id uuid primary key default gen_random_uuid(), review_id uuid not null unique references public.reviews on delete cascade, user_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 2 and 2000), status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.review_replies (user_id);

create table public.favorite_collections (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, name text not null check (char_length(name) between 1 and 80), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (user_id, name));
create table public.favorites (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, item_type text not null check (item_type in ('business','restaurant','attraction','event')), item_id uuid not null, collection_id uuid references public.favorite_collections on delete set null, created_at timestamptz not null default now(), unique (user_id, item_type, item_id));
create index on public.favorites (item_id); create index on public.favorites (collection_id);
create table public.visitor_history (user_id uuid references public.profiles on delete cascade, item_type text check (item_type in ('business','restaurant','attraction','event')), item_id uuid, viewed_at timestamptz not null default now(), primary key (user_id, item_type, item_id));
create table public.inquiries (id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses on delete cascade, name text not null, email text not null, phone text, message text not null check (char_length(message) <= 4000), status text not null default 'new' check (status in ('new','read','replied','archived')), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.inquiries (business_id, created_at desc);
create table public.submissions (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('contact','problem_report','business_change','listing_removal','review_report')),
  user_id uuid references public.profiles on delete set null, business_id uuid references public.businesses on delete cascade, review_id uuid references public.reviews on delete cascade,
  name text, email text, page_url text, message text check (char_length(message) <= 5000), payload jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected','resolved')), admin_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.submissions (status, created_at desc); create index on public.submissions (user_id); create index on public.submissions (business_id); create index on public.submissions (review_id);
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, title text not null, body text, href text, read_at timestamptz, created_at timestamptz not null default now());
create index on public.notifications (user_id, created_at desc);
create table public.media (id uuid primary key default gen_random_uuid(), path text not null unique, url text not null, alt text, credit text, mime text, bytes int, uploaded_by uuid references public.profiles on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.media (uploaded_by);

create table public.analytics_sessions (
  id uuid primary key, visitor_id uuid not null, is_new boolean not null default true, started_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
  pageviews int not null default 0, channel text not null default 'Direct', referrer_host text, landing_path text, exit_path text, country text, region text, city text,
  device text, browser text, os text, screen text);
create index on public.analytics_sessions (started_at); create index on public.analytics_sessions (last_seen_at); create index on public.analytics_sessions (visitor_id);
create table public.analytics_events (
  id bigint generated always as identity primary key, session_id uuid references public.analytics_sessions on delete cascade, visitor_id uuid not null, type text not null,
  path text, entity_type text, entity_id uuid, label text, created_at timestamptz not null default now());
create index on public.analytics_events (created_at, type); create index on public.analytics_events (entity_id, type, created_at); create index on public.analytics_events (session_id);
create table public.search_logs (id bigint generated always as identity primary key, session_id uuid, term text not null, results int not null default 0, zip_code text, category text, neighborhood text, led_to_profile boolean not null default false, created_at timestamptz not null default now());
create index on public.search_logs (created_at); create index on public.search_logs (session_id);

create table public.activity_logs (id bigint generated always as identity primary key, user_id uuid references public.profiles on delete set null, action text not null, entity text not null, entity_id text, summary text, created_at timestamptz not null default now());
create index on public.activity_logs (created_at desc); create index on public.activity_logs (user_id);
create table public.website_settings (key text primary key, value jsonb not null, is_public boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.redirects (from_path text primary key, to_path text not null, created_at timestamptz not null default now());
create table private.rate_limits (key text primary key, window_start timestamptz not null default now(), hits int not null default 1);
