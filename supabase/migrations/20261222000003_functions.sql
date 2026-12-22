create function private.open_now(loc uuid) returns boolean language sql stable set search_path = '' as $$
  with n as (select (now() at time zone 'America/Chicago') t), d as (select t::time tm, t::date dt, extract(dow from t)::int dw, (t - interval '1 day')::date pd, extract(dow from t - interval '1 day')::int pw from n),
  today as (select h.* from public.business_hours h, d where h.location_id = loc and (h.date = d.dt or (h.day = d.dw and not exists (select 1 from public.business_hours x where x.location_id = loc and x.date = d.dt)))),
  yday as (select h.* from public.business_hours h, d where h.location_id = loc and (h.date = d.pd or (h.day = d.pw and not exists (select 1 from public.business_hours x where x.location_id = loc and x.date = d.pd))))
  select coalesce((select bool_or(not is_closed and ((closes > opens and tm >= opens and tm < closes) or (closes <= opens and tm >= opens))) from today, d), false)
      or coalesce((select bool_or(not is_closed and closes < opens and tm < closes) from yday, d), false) $$;

create function public.search_listings(q text default null, cat text default null, sect text default null, zip text default null, hood text default null,
  lat double precision default null, lng double precision default null, radius_mi double precision default null, open_now boolean default false,
  price int[] default null, min_rating numeric default null, access text[] default null, opening text[] default null, sort text default 'best', lim int default 24, off int default 0)
returns jsonb language sql stable set search_path = 'public','extensions' as $$
  with base as (
    select b.id, b.slug, b.name, b.summary, b.phone, b.website, b.price_range, b.logo_url, b.cover_url, b.cover_alt, b.verified, b.featured, b.rating_avg, b.rating_count, b.opening_status, b.opened_on, b.last_verified, b.source, b.created_at,
      c.name category, c.icon category_icon, c.slug category_slug, c.path category_path, c.section, l.id location_id, l.address, l.city, l.zip_code, l.latitude, l.longitude, nb.name neighborhood,
      exists (select 1 from business_hours h where h.location_id = l.id) has_hours,
      case when lat is not null and lng is not null and l.geog is not null then st_distance(l.geog, st_setsrid(st_makepoint(lng, lat),4326)::geography)/1609.344 end miles,
      case when nullif(trim(q),'') is null then 1 else greatest(similarity(b.name, q), word_similarity(q, b.name), case when b.name ilike '%'||q||'%' then 1 else 0 end, case when c.name ilike '%'||q||'%' then 0.75 else word_similarity(q, coalesce(c.name,''))*0.8 end,
        case when exists (select 1 from business_services s where s.business_id = b.id and s.name ilike '%'||q||'%') then 0.8 else 0 end,
        case when exists (select 1 from business_categories bc join categories cc on cc.id = bc.category_id where bc.business_id = b.id and cc.name ilike '%'||q||'%') then 0.7 else 0 end) end score
    from businesses b left join categories c on c.id = b.primary_category_id
    left join business_locations l on l.business_id = b.id and l.is_primary left join neighborhoods nb on nb.id = l.neighborhood_id
    where b.status = 'published' and b.opening_status <> 'closed'
      and (cat is null or exists (select 1 from business_categories bc join categories cc on cc.id = bc.category_id left join categories pc on pc.id = cc.parent_id where bc.business_id = b.id and (cc.slug = cat or pc.slug = cat) and (sect is null or cc.section = sect)))
      and (cat is not null or sect is null or exists (select 1 from business_categories bc join categories cc on cc.id = bc.category_id where bc.business_id = b.id and cc.section = sect))
      and (search_listings.zip is null or exists (select 1 from business_locations z where z.business_id = b.id and z.zip_code = search_listings.zip))
      and (hood is null or nb.slug = hood) and (price is null or b.price_range = any(price)) and (min_rating is null or b.rating_avg >= min_rating)
      and (access is null or b.accessibility @> access) and (opening is null or b.opening_status = any(opening))),
  f as (select * from base where score > 0.35 and (radius_mi is null or miles is null and lat is null or miles <= radius_mi) and (not search_listings.open_now or private.open_now(location_id))),
  p as (select *, row_number() over (order by
      case when sort = 'distance' then miles end asc nulls last, case when sort = 'rating' then rating_avg end desc nulls last, case when sort = 'name' then name end asc, case when sort = 'newest' then coalesce(opened_on, created_at::date) end desc,
      case when nullif(trim(q),'') is not null then score end desc, featured desc, verified desc, rating_count desc, (cover_url is not null) desc, has_hours desc, (website is not null) desc, name) rn from f)
  select jsonb_build_object('total', (select count(*) from f), 'rows', coalesce((select jsonb_agg(to_jsonb(p) - 'score' || jsonb_build_object('open_now', case when has_hours then private.open_now(location_id) end) order by rn) from p where rn > off and rn <= off + least(lim,100)), '[]')) $$;

create function public.suggest(q text, lim int default 10) returns table (type text, label text, sublabel text, href text, score real) language sql stable set search_path = 'public','extensions' as $$
  select * from (
    select 'zip' t, 'ZIP code '||z.slug l, z.name s, '/zip-codes/'||z.slug||'/' h, (case when z.slug like q||'%' then 1.5 else 0 end)::real sc from zip_codes z where status='published' and z.slug like q||'%'
    union all select 'category', c.name, initcap(c.section), c.path, (greatest(word_similarity(q,c.name), case when c.name ilike q||'%' then 1 else 0 end)+0.15)::real from categories c where c.status='published' and (c.name ilike '%'||q||'%' or word_similarity(q,c.name) > 0.45)
    union all select 'neighborhood', n.name, 'Neighborhood', '/neighborhoods/'||n.slug||'/', (greatest(word_similarity(q,n.name), case when n.name ilike q||'%' then 1 else 0 end)+0.12)::real from neighborhoods n where n.status='published' and (n.name ilike '%'||q||'%' or word_similarity(q,n.name) > 0.45)
    union all select 'attraction', a.name, 'Things to do', '/attractions/'||a.slug||'/', (greatest(word_similarity(q,a.name), case when a.name ilike q||'%' then 1 else 0 end)+0.1)::real from attractions a where a.status='published' and (a.name ilike '%'||q||'%' or word_similarity(q,a.name) > 0.45)
    union all select 'school', s.name, 'School', '/schools/'||s.slug||'/', word_similarity(q,s.name)::real from schools s where s.status='published' and (s.name ilike '%'||q||'%' or word_similarity(q,s.name) > 0.5)
    union all select 'event', e.title, 'Event', '/events/'||e.slug||'/', (word_similarity(q,e.title)+0.1)::real from events e where e.status='published' and exists (select 1 from event_occurrences o where o.event_id=e.id and o.starts_at > now()-interval '1 day') and (e.title ilike '%'||q||'%' or word_similarity(q,e.title) > 0.45)
    union all select 'guide', p.h1, 'Page', p.path, (word_similarity(q,p.h1)+0.05)::real from pages p where p.status='published' and p.template not in ('category','legal') and (p.h1 ilike '%'||q||'%' or word_similarity(q,p.h1) > 0.5)
    union all (select 'business', b.name, coalesce(c.name,'Business'), '/business/'||b.slug||'/', greatest(similarity(b.name,q), word_similarity(q,b.name), case when b.name ilike q||'%' then 1 else 0 end)::real from businesses b left join categories c on c.id=b.primary_category_id where b.status='published' and (b.name ilike '%'||q||'%' or b.name % q or word_similarity(q,b.name) > 0.45) order by 5 desc limit 8)
  ) u order by sc desc, l limit least(lim,20) $$;

create function public.map_points() returns jsonb language sql stable set search_path = 'public' as $$
  select coalesce(jsonb_agg(to_jsonb(pt)),'[]') from (
    select b.name n, '/business/'||b.slug||'/' u, c.name c, case when c.section='restaurants' then 'Restaurants' when c.section='shopping' then 'Shopping' else 'Services' end g, round(l.latitude::numeric,5) y, round(l.longitude::numeric,5) x, l.address a
      from businesses b join business_locations l on l.business_id=b.id left join categories c on c.id=b.primary_category_id where b.status='published' and b.opening_status <> 'closed' and l.latitude is not null
    union all select name, '/attractions/'||slug||'/', initcap(replace(coalesce(kinds[1],'attraction'),'-',' ')), case when kinds && array['parks','playgrounds'] then 'Parks' else 'Attractions' end, round(latitude::numeric,5), round(longitude::numeric,5), address from attractions where status='published' and latitude is not null
    union all select name, '/schools/'||slug||'/', 'School', 'Schools', round(latitude::numeric,5), round(longitude::numeric,5), address from schools where status='published' and latitude is not null
    union all select name, '/neighborhoods/'||slug||'/', 'Neighborhood', 'Neighborhoods', round(latitude::numeric,5), round(longitude::numeric,5), null from neighborhoods where status='published' and latitude is not null) pt $$;
create function public.boundaries(k text, r text default null) returns jsonb language sql stable set search_path = 'public','extensions' as $$
  select jsonb_build_object('type','FeatureCollection','features', coalesce(jsonb_agg(jsonb_build_object('type','Feature','properties', jsonb_build_object('ref',ref,'name',name,'kind',kind,'source',source,'year',source_year),'geometry', st_asgeojson(geom,5)::jsonb)),'[]')) from geographic_boundaries where kind = k and (r is null or ref = r) $$;
create function public.locate(lat double precision, lng double precision) returns jsonb language sql stable set search_path = 'public','extensions' as $$
  with p as (select st_setsrid(st_makepoint(lng,lat),4326) g)
  select jsonb_build_object('zip',(select ref from geographic_boundaries,p where kind='zip' and st_contains(geom,g) limit 1),'county',(select name from geographic_boundaries,p where kind='county' and st_contains(geom,g) limit 1),'in_city',exists(select 1 from geographic_boundaries,p where kind='city' and st_contains(geom,g)),
   'neighborhood',(select jsonb_build_object('name',name,'slug',slug) from neighborhoods,p where status='published' and latitude is not null and st_dwithin(st_setsrid(st_makepoint(longitude,latitude),4326)::geography,g::geography,2500) order by st_setsrid(st_makepoint(longitude,latitude),4326) <-> g limit 1)) $$;
create function public.category_counts() returns table (id uuid, parent_id uuid, section text, slug text, path text, name text, icon text, featured boolean, n bigint) language sql stable set search_path = 'public' as $$
  select c.id, c.parent_id, c.section, c.slug, c.path, c.name, c.icon, c.featured, count(b.id) from categories c left join business_categories bc on bc.category_id=c.id left join businesses b on b.id=bc.business_id and b.status='published' and b.opening_status<>'closed' where c.status='published' group by c.id order by c.sort, c.name $$;
create function public.nearby_businesses(biz uuid, lim int default 6) returns jsonb language sql stable set search_path = 'public','extensions' as $$
  select coalesce(jsonb_agg(x),'[]') from (select b.id,b.slug,b.name,c.name category,c.section,l.address,round((st_distance(l.geog,o.geog)/1609.344)::numeric,1) miles from business_locations o join business_locations l on l.business_id<>o.business_id and st_dwithin(l.geog,o.geog,5000) join businesses b on b.id=l.business_id left join categories c on c.id=b.primary_category_id where o.business_id=biz and o.is_primary and b.status='published' order by l.geog <-> o.geog limit lim) x $$;

-- Assign ZIP, county and neighborhood from coordinates when they are missing.
create function private.fill_location() returns trigger language plpgsql security definer set search_path = 'public','extensions' as $$
declare g geometry;
begin
  if new.latitude is not null and new.longitude is not null then g := st_setsrid(st_makepoint(new.longitude,new.latitude),4326);
    if new.county is null then select name into new.county from geographic_boundaries where kind='county' and st_contains(geom,g) limit 1; end if;
    if new.zip_code is null then select ref into new.zip_code from geographic_boundaries where kind='zip' and st_contains(geom,g) limit 1; end if;
    if new.neighborhood_id is null then select id into new.neighborhood_id from neighborhoods where status='published' and latitude is not null and st_dwithin(st_setsrid(st_makepoint(longitude,latitude),4326)::geography,g::geography,2000) order by st_setsrid(st_makepoint(longitude,latitude),4326) <-> g limit 1; end if;
  end if; return new;
end $$;
create trigger fill before insert or update on public.business_locations for each row execute function private.fill_location();
create trigger fill before insert or update on public.attractions for each row execute function private.fill_location();

-- Administration ---------------------------------------------------------------------------------
create function private.require_admin() returns void language plpgsql stable set search_path = '' as $$ begin if not private.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if; end $$;
create function private.notify(u uuid, t text, b text, h text, pref text default null) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id,title,body,href) select u,t,b,h from public.profiles where id=u and (pref is null or coalesce((notification_prefs->>pref)::boolean,true)) $$;
create function public.decide_claim(claim uuid, decision text, note text default null) returns void language plpgsql security definer set search_path = '' as $$
declare c public.business_claims; n text;
begin
  perform private.require_admin(); if decision not in ('approved','rejected','more_info') then raise exception 'Unknown decision'; end if;
  update public.business_claims set status=decision, admin_note=note, decided_by=auth.uid(), decided_at=now() where id=claim returning * into c; if c.id is null then raise exception 'Claim not found'; end if;
  select name into n from public.businesses where id=c.business_id;
  if decision='approved' then
    insert into public.business_owners values (c.business_id,c.user_id) on conflict do nothing;
    insert into public.user_roles (user_id,role) values (c.user_id,'business_owner') on conflict do nothing;
  end if;
  perform private.notify(c.user_id, case decision when 'approved' then 'Your claim was approved' when 'rejected' then 'Your claim was not approved' else 'More information needed for your claim' end, n||coalesce(': '||note,''), case decision when 'approved' then '/dashboard/business/' else '/dashboard/submissions/' end,'claims');
end $$;
create function public.set_owner(biz uuid, usr uuid, assign boolean) returns void language plpgsql security definer set search_path = '' as $$
begin perform private.require_admin();
  if assign then insert into public.business_owners values (biz,usr) on conflict do nothing; insert into public.user_roles (user_id,role) values (usr,'business_owner') on conflict do nothing;
  else delete from public.business_owners where business_id=biz and user_id=usr; end if; end $$;
create function public.apply_change_request(sub uuid, approve boolean, note text default null) returns void language plpgsql security definer set search_path = '' as $$
declare s public.submissions; p jsonb;
begin
  perform private.require_admin(); select * into s from public.submissions where id=sub and status='pending'; if s.id is null then raise exception 'Request not found or already decided'; end if; p := s.payload;
  if approve and s.kind='business_change' then
    update public.businesses set name=coalesce(p->>'name',name), phone=case when p ? 'phone' then nullif(p->>'phone','') else phone end, website=case when p ? 'website' then nullif(p->>'website','') else website end,
      primary_category_id=coalesce((p->>'primary_category_id')::uuid,primary_category_id), opening_status=coalesce(p->>'opening_status',opening_status), last_verified=current_date where id=s.business_id;
    if p ? 'primary_category_id' then insert into public.business_categories values (s.business_id,(p->>'primary_category_id')::uuid) on conflict do nothing; end if;
    if p ?| array['address','city','zip_code'] then
      update public.business_locations set address=coalesce(p->>'address',address), city=coalesce(p->>'city',city), zip_code=coalesce(p->>'zip_code',zip_code), county=null, neighborhood_id=null, latitude=(p->>'latitude')::float8, longitude=(p->>'longitude')::float8 where business_id=s.business_id and is_primary;
      if not found then insert into public.business_locations (business_id,address,city,zip_code,latitude,longitude,is_primary) values (s.business_id,p->>'address',coalesce(p->>'city','Katy'),p->>'zip_code',(p->>'latitude')::float8,(p->>'longitude')::float8,true); end if; end if;
  elsif approve and s.kind='listing_removal' then update public.businesses set status='archived' where id=s.business_id; end if;
  update public.submissions set status=case when approve then 'approved' else 'rejected' end, admin_note=note where id=sub;
  if s.user_id is not null then perform private.notify(s.user_id, case when approve then 'Your request was approved' else 'Your request was not approved' end, note, '/dashboard/submissions/','submissions'); end if;
end $$;
create function public.merge_businesses(keep uuid, dup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare a text; b text;
begin
  perform private.require_admin(); if keep = dup then raise exception 'Choose two different listings'; end if;
  select slug into a from public.businesses where id=keep; select slug into b from public.businesses where id=dup; if a is null or b is null then raise exception 'Listing not found'; end if;
  update public.businesses k set phone=coalesce(k.phone,d.phone), email=coalesce(k.email,d.email), website=coalesce(k.website,d.website), description=coalesce(k.description,d.description), summary=coalesce(k.summary,d.summary), logo_url=coalesce(k.logo_url,d.logo_url), cover_url=coalesce(k.cover_url,d.cover_url), price_range=coalesce(k.price_range,d.price_range) from public.businesses d where k.id=keep and d.id=dup;
  insert into public.business_categories (business_id,category_id) select keep,category_id from public.business_categories where business_id=dup on conflict do nothing;
  insert into public.business_owners (business_id,user_id) select keep,user_id from public.business_owners where business_id=dup on conflict do nothing;
  -- keep only locations with a different street address
  update public.business_locations l set business_id=keep, is_primary=false where business_id=dup and not exists (select 1 from public.business_locations x where x.business_id=keep and lower(coalesce(x.address,''))=lower(coalesce(l.address,'')));
  update public.reviews r set business_id=keep where business_id=dup and not exists (select 1 from public.reviews x where x.business_id=keep and x.user_id=r.user_id);
  update public.business_images set business_id=keep where business_id=dup; update public.business_services set business_id=keep where business_id=dup;
  update public.inquiries set business_id=keep where business_id=dup; update public.deals set business_id=keep where business_id=dup; update public.events set business_id=keep where business_id=dup; update public.jobs set business_id=keep where business_id=dup;
  update public.favorites f set item_id=keep where item_id=dup and not exists (select 1 from public.favorites x where x.user_id=f.user_id and x.item_type=f.item_type and x.item_id=keep);
  delete from public.favorites where item_id=dup; update public.analytics_events set entity_id=keep where entity_id=dup;
  delete from public.businesses where id=dup;
  insert into public.redirects values ('/business/'||b||'/','/business/'||a||'/') on conflict (from_path) do update set to_path=excluded.to_path;
end $$;
create function public.rollback_import(imp uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.import_history; tbl text; i record; cols text; removed int := 0; restored int := 0;
begin
  perform private.require_admin(); select * into h from public.import_history where id=imp and status<>'rolled_back'; if h.id is null then raise exception 'Import not found or already rolled back'; end if;
  tbl := case h.entity when 'restaurants' then 'businesses' when 'parks' then 'attractions' else h.entity end;
  if tbl not in ('businesses','schools','attractions','events','neighborhoods','zip_codes','categories') then raise exception 'Unknown import type'; end if;
  for i in select * from public.import_items where import_id=imp order by id desc loop
    if i.action='insert' then execute format('delete from public.%I where id=$1',tbl) using i.record_id; removed := removed+1;
    else
      select string_agg(format('%I = r.%I',column_name,column_name),', ') into cols from information_schema.columns where table_schema='public' and table_name=tbl and column_name not in ('id','created_at','updated_at') and is_generated='NEVER';
      execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I,$1) r where t.id=$2',tbl,cols,tbl) using i.previous->'record', i.record_id;
      if tbl='businesses' and i.previous ? 'location' and i.previous->'location' <> 'null' then
        update public.business_locations l set address=r.address, city=r.city, state=r.state, zip_code=r.zip_code, county=r.county, neighborhood_id=r.neighborhood_id, latitude=r.latitude, longitude=r.longitude from jsonb_populate_record(null::public.business_locations, i.previous->'location') r where l.id=r.id; end if;
      restored := restored+1; end if;
  end loop;
  update public.import_history set status='rolled_back' where id=imp;
  return jsonb_build_object('removed',removed,'restored',restored);
end $$;
create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
begin perform private.require_admin(); return (select jsonb_build_object(
  'total_businesses',(select count(*) from businesses),'published_businesses',(select count(*) from businesses where status='published'),'pending_businesses',(select count(*) from businesses where status='pending'),
  'verified_businesses',(select count(*) from businesses where verified),'claimed_businesses',(select count(distinct business_id) from business_owners),'featured_businesses',(select count(*) from businesses where featured),
  'registered_users',(select count(*) from profiles),'business_owners',(select count(*) from user_roles where role='business_owner'),'total_reviews',(select count(*) from reviews),'pending_reviews',(select count(*) from reviews where status='pending'),
  'upcoming_events',(select count(distinct event_id) from event_occurrences o join events e on e.id=o.event_id where e.status='published' and starts_at>now()),'published_articles',(select count(*) from articles where status='published'),
  'pending_submissions',(select count(*) from submissions where status='pending')+(select count(*) from events where status='pending')+(select count(*) from deals where status='pending')+(select count(*) from jobs where status='pending'),'pending_claims',(select count(*) from business_claims where status in ('pending','more_info')),'pending_replies',(select count(*) from review_replies where status='pending'))); end $$;

-- Analytics --------------------------------------------------------------------------------------
create function public.track(s jsonb, evs jsonb) returns void language plpgsql security definer set search_path = 'public' as $$
declare e jsonb; sid uuid := (s->>'session')::uuid; vid uuid := (s->>'visitor')::uuid; views int;
begin
  views := (select count(*) from jsonb_array_elements(evs) x where x->>'type'='page_view');
  insert into analytics_sessions (id,visitor_id,is_new,pageviews,channel,referrer_host,landing_path,exit_path,country,region,city,device,browser,os,screen)
  values (sid,vid,coalesce((s->>'is_new')::boolean,true),views,coalesce(s->>'channel','Direct'),s->>'referrer_host',s->>'path',s->>'path',s->>'country',s->>'region',s->>'city',s->>'device',s->>'browser',s->>'os',s->>'screen')
  on conflict (id) do update set last_seen_at=now(), pageviews=analytics_sessions.pageviews+excluded.pageviews, exit_path=coalesce(excluded.exit_path,analytics_sessions.exit_path);
  for e in select * from jsonb_array_elements(evs) loop
    if e->>'type' <> 'ping' then insert into analytics_events (session_id,visitor_id,type,path,entity_type,entity_id,label) values (sid,vid,left(e->>'type',40),left(e->>'path',300),e->>'entity_type',(e->>'entity_id')::uuid,left(e->>'label',200)); end if;
    if e->>'type'='page_view' and e->>'entity_type' in ('business','restaurant') then update search_logs set led_to_profile=true where session_id=sid and id=(select max(id) from search_logs where session_id=sid) and created_at>now()-interval '10 minutes'; end if;
  end loop;
end $$;
create function public.log_search(sid uuid, q text, n int, z text, c text, h text) returns void language sql security definer set search_path = 'public' as $$ insert into search_logs (session_id,term,results,zip_code,category,neighborhood) values (sid,left(lower(trim(q)),120),n,z,c,h) $$;
create function public.hit_limit(k text, max_hits int, secs int) returns boolean language plpgsql security definer set search_path = '' as $$
declare h int; begin
  insert into private.rate_limits as r (key) values (k) on conflict (key) do update set hits=case when r.window_start<now()-make_interval(secs=>secs) then 1 else r.hits+1 end, window_start=case when r.window_start<now()-make_interval(secs=>secs) then now() else r.window_start end returning hits into h;
  if random()<0.01 then delete from private.rate_limits where window_start<now()-interval '1 day'; end if; return h<=max_hits; end $$;

create function public.analytics_report(d_from date, d_to date, cat text default null, biz uuid default null) returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
declare a timestamptz := d_from::timestamp at time zone 'America/Chicago'; z timestamptz := (d_to+1)::timestamp at time zone 'America/Chicago';
begin
  perform private.require_admin();
  return (with s as materialized (select * from analytics_sessions where started_at>=a and started_at<z), e as materialized (select * from analytics_events where created_at>=a and created_at<z),
    pv as (select * from e where type='page_view'),
    bids as (select b.id,b.name,b.slug,b.rating_avg,b.rating_count,c.name cat from businesses b left join categories c on c.id=b.primary_category_id where (cat is null or c.slug=cat) and (biz is null or b.id=biz)),
    sl as materialized (select * from search_logs where created_at>=a and created_at<z),
    be as (select e.*, b.name bname, b.slug bslug, b.cat bcat from e join bids b on b.id=e.entity_id)
  select jsonb_build_object(
   'traffic', jsonb_build_object('page_views',(select count(*) from pv),'visitors',(select count(distinct visitor_id) from s),'sessions',(select count(*) from s),
      'avg_seconds',(select coalesce(round(avg(extract(epoch from last_seen_at-started_at))),0) from s),'pages_per_session',(select coalesce(round(avg(pageviews),2),0) from s),
      'engagement_rate',(select coalesce(round(100.0*count(*) filter (where pageviews>=2 or last_seen_at-started_at>=interval '10 seconds')/nullif(count(*),0),1),0) from s),
      'new_visitors',(select count(distinct visitor_id) from s where is_new),'returning_visitors',(select count(distinct visitor_id) from s where not is_new),'active_now',(select count(*) from analytics_sessions where last_seen_at>now()-interval '5 minutes')),
   'daily',(select coalesce(jsonb_agg(x order by x.d),'[]') from (select d::date d,(select count(*) from pv where (created_at at time zone 'America/Chicago')::date=d) views,(select count(distinct visitor_id) from s where (started_at at time zone 'America/Chicago')::date=d) visitors,(select count(*) from s where (started_at at time zone 'America/Chicago')::date=d) sessions from generate_series(d_from,least(d_to,d_from+800),interval '1 day') d) x),
   'channels',(select coalesce(jsonb_agg(x),'[]') from (select channel label,count(*) n from s group by 1 order by 2 desc) x),
   'referrers',(select coalesce(jsonb_agg(x),'[]') from (select referrer_host label,count(*) n from s where referrer_host is not null group by 1 order by 2 desc limit 20) x),
   'countries',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(country,'Unknown') label,count(*) n from s group by 1 order by 2 desc limit 30) x),
   'states',(select coalesce(jsonb_agg(x),'[]') from (select region label,count(*) n from s where country='US' and region is not null group by 1 order by 2 desc limit 60) x),
   'cities',(select coalesce(jsonb_agg(x),'[]') from (select city||coalesce(', '||region,'') label,count(*) n from s where city is not null group by 1 order by 2 desc limit 20) x),
   'geo_share',(select jsonb_build_object('known',count(*) filter (where country is not null),'us',count(*) filter (where country='US'),'texas',count(*) filter (where country='US' and region='TX'),'katy',count(*) filter (where country='US' and region='TX' and city in ('Katy','Cinco Ranch','Fulshear'))) from s),
   'devices',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(device,'Unknown') label,count(*) n from s group by 1 order by 2 desc) x),
   'browsers',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(browser,'Unknown') label,count(*) n from s group by 1 order by 2 desc) x),
   'systems',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(os,'Unknown') label,count(*) n from s group by 1 order by 2 desc) x),
   'screens',(select coalesce(jsonb_agg(x),'[]') from (select screen label,count(*) n from s where screen is not null group by 1 order by 2 desc limit 12) x),
   'pages',(select coalesce(jsonb_agg(x),'[]') from (select path label,count(*) n from pv group by 1 order by 2 desc limit 25) x),
   'landing',(select coalesce(jsonb_agg(x),'[]') from (select landing_path label,count(*) n from s group by 1 order by 2 desc limit 15) x),
   'exits',(select coalesce(jsonb_agg(x),'[]') from (select exit_path label,count(*) n from s group by 1 order by 2 desc limit 15) x),
   'content',(select coalesce(jsonb_object_agg(k,v),'{}') from (select k,jsonb_agg(jsonb_build_object('label',path,'n',n) order by n desc) v from (select case when path like '/guides/_%' then 'articles' when path in (select c.path from categories c) then 'categories' when path like '/zip-codes/_%' then 'zips' when path like '/neighborhoods/_%' then 'neighborhoods' when path like '/attractions/_%' then 'attractions' when entity_type='restaurant' then 'restaurants' when path like '/events/_%' then 'events' end k,path,count(*) n,row_number() over (partition by case when path like '/guides/_%' then 'articles' when path in (select c.path from categories c) then 'categories' when path like '/zip-codes/_%' then 'zips' when path like '/neighborhoods/_%' then 'neighborhoods' when path like '/attractions/_%' then 'attractions' when entity_type='restaurant' then 'restaurants' when path like '/events/_%' then 'events' end order by count(*) desc) r from pv group by 1,2) q where k is not null and r<=10 group by k) w),
   'business',jsonb_build_object(
      'viewed',(select coalesce(jsonb_agg(x),'[]') from (select bname label,bslug slug,count(*) n from be where type='page_view' group by 1,2 order by 3 desc limit 15) x),
      'contacted',(select coalesce(jsonb_agg(x),'[]') from (select bname label,bslug slug,count(*) n from be where type in ('phone_click','website_click','directions_click','booking_click','inquiry') group by 1,2 order by 3 desc limit 15) x),
      'directions',(select coalesce(jsonb_agg(x),'[]') from (select bname label,bslug slug,count(*) n from be where type='directions_click' group by 1,2 order by 3 desc limit 15) x),
      'website',(select coalesce(jsonb_agg(x),'[]') from (select bname label,bslug slug,count(*) n from be where type='website_click' group by 1,2 order by 3 desc limit 15) x),
      'categories',(select coalesce(jsonb_agg(x),'[]') from (select bcat label,count(*) n from be where type='page_view' and bcat is not null group by 1 order by 2 desc limit 15) x),
      'saved',(select coalesce(jsonb_agg(x),'[]') from (select b.name label,b.slug,count(*) n from favorites f join bids b on b.id=f.item_id where f.created_at>=a and f.created_at<z group by 1,2 order by 3 desc limit 15) x),
      'reviewed',(select coalesce(jsonb_agg(x),'[]') from (select b.name label,b.slug,count(*) n from reviews r join bids b on b.id=r.business_id where r.status='approved' and r.created_at>=a and r.created_at<z group by 1,2 order by 3 desc limit 15) x),
      'top_rated',(select coalesce(jsonb_agg(x),'[]') from (select name label,slug,rating_avg n,rating_count from bids where rating_count>=5 order by rating_avg desc,rating_count desc limit 15) x)),
   'search',(select jsonb_build_object('total',(select count(*) from sl),'to_profile',(select count(*) from sl where led_to_profile),
      'terms',(select coalesce(jsonb_agg(x),'[]') from (select term label,count(*) n from sl where term<>'' group by 1 order by 2 desc limit 25) x),'zero',(select coalesce(jsonb_agg(x),'[]') from (select term label,count(*) n from sl where results=0 and term<>'' group by 1 order by 2 desc limit 25) x),
      'zips',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(zip_code,substring(term from '7\d{4}')) label,count(*) n from sl where zip_code is not null or term ~ '7\d{4}' group by 1 order by 2 desc limit 10) x),'categories',(select coalesce(jsonb_agg(x),'[]') from (select category label,count(*) n from sl where category is not null group by 1 order by 2 desc limit 15) x),
      'neighborhoods',(select coalesce(jsonb_agg(x),'[]') from (select neighborhood label,count(*) n from sl where neighborhood is not null group by 1 order by 2 desc limit 15) x),
      'daily',(select coalesce(jsonb_agg(x order by d),'[]') from (select (created_at at time zone 'America/Chicago')::date d,count(*) n from sl group by 1) x))),
   'users',jsonb_build_object('total',(select count(*) from profiles),'new',(select count(*) from profiles where created_at>=a and created_at<z),'active',(select count(*) from auth.users where last_sign_in_at>=a and last_sign_in_at<z),'owners',(select count(*) from user_roles where role='business_owner' and created_at>=a and created_at<z),
      'business_submissions',(select count(*) from businesses where submitted_by is not null and created_at>=a and created_at<z),'claims_approved',(select count(*) from business_claims where status='approved' and decided_at>=a and decided_at<z),'reviews',(select count(*) from reviews where created_at>=a and created_at<z),'events',(select count(*) from events where submitted_by is not null and created_at>=a and created_at<z),'favorites',(select count(*) from favorites where created_at>=a and created_at<z)),
   'interactions',(select coalesce(jsonb_object_agg(type,n),'{}') from (select type,count(*) n from e where type<>'page_view' and (biz is null or entity_id=biz) group by 1) x)));
end $$;
create function public.owner_report(biz uuid, d_from date, d_to date) returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
declare a timestamptz := d_from::timestamp at time zone 'America/Chicago'; z timestamptz := (d_to+1)::timestamp at time zone 'America/Chicago';
begin
  if not (private.owns(biz) or private.is_admin()) then raise exception 'You do not manage this listing' using errcode='42501'; end if;
  return (with e as materialized (select *, (created_at at time zone 'America/Chicago')::date d from analytics_events where entity_id=biz and created_at>=a and created_at<z)
   select jsonb_build_object('views',(select count(*) from e where type='page_view'),'visitors',(select count(distinct visitor_id) from e where type='page_view'),'website',(select count(*) from e where type='website_click'),'phone',(select count(*) from e where type='phone_click'),'directions',(select count(*) from e where type='directions_click'),'booking',(select count(*) from e where type='booking_click'),
    'saves',(select count(*) from favorites where item_id=biz and created_at>=a and created_at<z),'inquiries',(select count(*) from inquiries where business_id=biz and created_at>=a and created_at<z),'reviews',(select rating_count from businesses where id=biz),'rating',(select rating_avg from businesses where id=biz),
    'daily',(select coalesce(jsonb_agg(x order by x.d),'[]') from (select g::date d,(select count(*) from e where e.d=g::date and type='page_view') views,(select count(*) from e where e.d=g::date and type in ('website_click','phone_click','directions_click','booking_click')) actions from generate_series(d_from,least(d_to,d_from+400),interval '1 day') g) x),
    'locations',(select coalesce(jsonb_agg(x),'[]') from (select label,count(*) n from e where type='directions_click' and label is not null group by 1 order by 2 desc) x)));
end $$;
create function public.owner_inquiry_count(biz uuid) returns int language sql stable set search_path='public' as $$ select count(*)::int from inquiries where business_id=biz and status='new' $$;

-- Notifications when content is moderated
create function private.notify_status() returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid; t text; h text := '/dashboard/submissions/';
begin
  if new.status is not distinct from old.status or new.status not in ('published','rejected','approved') then return null; end if;
  if tg_table_name='reviews' then u := (to_jsonb(new)->>'user_id')::uuid; t := 'Your review'; h := '/dashboard/reviews/'; else u := (to_jsonb(new)->>'submitted_by')::uuid; t := coalesce(to_jsonb(new)->>'name',to_jsonb(new)->>'title'); end if;
  if u is not null then perform private.notify(u, t||case when new.status='rejected' then ' was not approved' else ' is now live' end, null, h, case when tg_table_name='reviews' then 'reviews' else 'submissions' end); end if; return null;
end $$;
do $$ declare t text; begin foreach t in array array['businesses','events','deals','jobs','reviews'] loop execute format('create trigger notify after update of status on public.%I for each row execute function private.notify_status()',t); end loop; end $$;
create function private.notify_owner() returns trigger language plpgsql security definer set search_path = '' as $$
declare o record; begin for o in select user_id from public.business_owners where business_id=new.business_id loop
  perform private.notify(o.user_id, case tg_table_name when 'inquiries' then 'New customer inquiry' else 'New review' end, null, case tg_table_name when 'inquiries' then '/dashboard/business/inquiries/' else '/dashboard/business/reviews/' end, case tg_table_name when 'inquiries' then null else 'reviews' end); end loop; return null; end $$;
create trigger notify_owner after insert on public.inquiries for each row execute function private.notify_owner();
create trigger notify_owner after update of status on public.reviews for each row when (new.status='approved' and old.status<>'approved') execute function private.notify_owner();

-- Function permissions: nothing runs unless granted
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated, service_role;
revoke execute on function private.notify(uuid,text,text,text,text) from anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.search_listings, public.suggest, public.map_points, public.boundaries, public.locate, public.category_counts, public.nearby_businesses to anon, authenticated;
grant execute on function public.decide_claim, public.set_owner, public.apply_change_request, public.merge_businesses, public.rollback_import, public.admin_overview, public.analytics_report, public.owner_report, public.owner_inquiry_count to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
