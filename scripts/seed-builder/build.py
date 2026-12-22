"""Builds supabase/seed/*.sql from official and open data. Usage: python3 build.py <data-dir> <out-dir>"""
import json,re,sys,uuid,datetime,os
from shapely.geometry import shape,Point
from categories import CATS,SHOP,CUIS
from pages import PAGES,HOODS,EMPLOYERS,EVENTS,ARTICLES,CATTEXT,ATTR_TEXT,SETTINGS
D,O=sys.argv[1],sys.argv[2]; TODAY='2026-12-23'; J=lambda f:json.load(open(f'{D}/{f}.json'))
NS=uuid.UUID('6f1c0d2e-7a51-4c55-9f0e-5a7e3c1b2d00'); uid=lambda *a:str(uuid.uuid5(NS,'|'.join(a)))
def slug(s): 
    import unicodedata; s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower().replace("'",'').replace('&',' and '); return re.sub(r'[^a-z0-9]+','-',s).strip('-')[:80].strip('-')
out={}
def put(t,rows): out.setdefault(t,[]).extend(rows)
# boundaries
Z={f['properties']['ZCTA5']:f for f in J('zcta')['features']}; ZS={k:shape(v['geometry']) for k,v in Z.items()}
CO={f['properties']['NAME']:shape(f['geometry']) for f in J('counties')['features']}; city=shape(J('city')['features'][0]['geometry'])
def zip_of(x,y): p=Point(x,y); return next((k for k,g in ZS.items() if g.contains(p)),None)
def county_of(x,y): p=Point(x,y); return next((k for k,g in CO.items() if g.contains(p)),None)
TU='https://tigerweb.geo.census.gov/'
bd=[('zip',k,'ZIP Code '+k,v['geometry']) for k,v in Z.items()]+[('county',slug(f['properties']['NAME']),f['properties']['NAME'],f['geometry']) for f in J('counties')['features']]+[('city','katy','City of Katy',J('city')['features'][0]['geometry'])]
acs=J('acs')['data']
def est(g,t): return acs[g][t]['estimate'][t+'001']
zr=[]
def join_and(n):
    n=[x.replace(' County','') for x in n]; return (', '.join(n[:-1])+' and '+n[-1]+' counties') if len(n)>1 else n[0]+' County'
for k,f in Z.items():
    p=f['properties'];g='86000US'+k;c=ZS[k].representative_point()
    cs=[n for n,s in CO.items() if s.intersection(ZS[k]).area/ZS[k].area>.005]
    zr.append(dict(id=uid('zip',k),slug=k,name=f'Katy, TX {k}',counties=cs,land_sq_mi=round(p['AREALAND']/2589988.11,1),population=int(est(g,'B01003')),population_year='2020–2024',population_source='U.S. Census Bureau, American Community Survey 5-year estimates',population_url=f'https://censusreporter.org/profiles/86000US{k}-{k}/',
      census_2020=p['POP100'],median_income=int(est(g,'B19013')),median_home_value=int(est(g,'B25077')),median_age=est(g,'B01002'),latitude=round(c.y,5),longitude=round(c.x,5),status='published',last_verified=TODAY,
      summary=f"ZIP code {k} covers about {p['AREALAND']/2589988.11:.0f} square miles in {join_and(cs)}, on the {dict([('77449','north side of I-10, east of Katy'),('77450','south side of I-10, east of Katy'),('77493','north and west side, including Old Katy'),('77494','south and west side, including much of Cinco Ranch')])[k]}."))
put('zip_codes',zr)
# neighborhoods
hr=[]
for h in HOODS:
    x,y=h.pop('lon'),h.pop('lat'); hr.append(dict(id=uid('hood',h['slug']),zip_code=zip_of(x,y),county=county_of(x,y),in_city_limits=bool(city.contains(Point(x,y))),latitude=y,longitude=x,status='published',last_verified=TODAY,**h))
put('neighborhoods',hr)
# categories
cid={}
rows=[]
for i,c in enumerate(CATS):
    s,n,sec,ic=c[:4]; cid[s]=uid('cat',sec,s); t=CATTEXT.get(s,{})
    rows.append(dict(id=cid[s],slug=s,name=n,section=sec,icon=ic,path=c[4] if len(c)>4 else f'/{sec}/{s}/',sort=(i+1)*10,featured=s in('dentists','auto-repair','hair-salons','gyms','hospitals','apartments','churches','grocery-stores','mexican','coffee-shops','pizza','bbq'),status='published',**t))
put('categories',rows)
SEC={c[0]:c[2] for c in CATS}
# hours
DN=['Su','Mo','Tu','We','Th','Fr','Sa']
def hours(s):
    if s.strip()=='24/7': return [(d,'00:00','00:00',False) for d in range(7)]
    res={}
    for part in s.split(';'):
        part=part.strip()
        if not part or part.startswith('PH'): continue
        m=re.fullmatch(r'(?:((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:[-,](?:Mo|Tu|We|Th|Fr|Sa|Su))*)\s+)?((?:\d\d:\d\d-\d\d:\d\d)(?:,\d\d:\d\d-\d\d:\d\d)*|off|closed)',part)
        if not m: return None
        days=[]
        if m[1]:
            for seg in m[1].split(','):
                if '-' in seg:
                    a,b=map(DN.index,seg.split('-')); d=a
                    while True:
                        days.append(d)
                        if d==b: break
                        d=(d+1)%7
                else: days.append(DN.index(seg))
        else: days=list(range(7))
        for d in days:
            if m[2] in('off','closed'): res[d]=[(d,None,None,True)]
            else:
                v=[]
                for r in m[2].split(','):
                    a,b=r.split('-'); f=lambda t:'%02d:%s'%(int(t[:2])%24,t[3:]); v.append((d,f(a),f(b),False))
                res[d]=v
    return [x for v in res.values() for x in v] or None
def phone(s):
    if not s: return None
    d=re.sub(r'\D','',re.split('[;,]',s)[0]); d=d[1:] if len(d)==11 and d[0]=='1' else d
    return f'({d[:3]}) {d[3:6]}-{d[6:]}' if len(d)==10 else None
def url(s):
    if not s: return None
    s=s.split(';')[0].strip(); s=s if s.startswith('http') else 'https://'+s
    return re.sub(r'[?&](utm_[^&]*|y_source[^&]*)','',s) if re.match(r'https?://[^\s]+\.[^\s]+',s) else None
def cats_for(t):
    a=t.get('amenity');s=t.get('shop');h=t.get('healthcare');o=t.get('office');n=t['name'].lower();r=[]
    if a in('restaurant','fast_food','cafe','bar','pub','ice_cream'):
        for c in re.split('[;,]',t.get('cuisine','')): 
            c=c.strip().lower()
            if c in CUIS and CUIS[c] not in r: r.append(CUIS[c])
        if a=='cafe' and not r: r=['coffee-shops']
        if a in('bar','pub'): r.append('bars')
        if a=='ice_cream' and 'desserts' not in r: r=['desserts']+r
        if t.get('diet:halal') in('yes','only') or 'halal' in n: r.append('halal')
        if a=='fast_food': r.append('fast-food')
        for w,c in(('crawfish','seafood'),('seafood','seafood'),('bbq','bbq'),('barbecue','bbq'),('taqueria','mexican'),('mexican','mexican'),('pizza','pizza'),('sushi','sushi'),('pho ','vietnamese'),('donut','bakeries'),('buffet','buffets'),('steak','steakhouses')):
            if w in n+' ' and c not in r: r.insert(0,c)
        return r or ['other-restaurants']
    if h=='hospital' or a=='hospital': return ['hospitals']
    if 'urgent care' in n: return ['urgent-care']
    if 'emergency' in n and (a or h): return ['hospitals']
    if 'dermatolog' in n: return ['dermatologists','doctors']
    if 'orthodon' in n: return ['orthodontists','dentists']
    if a=='dentist' or h=='dentist': return ['dentists']
    if h=='optometrist': return ['opticians']
    if a in('clinic','doctors') or h in('clinic','doctor','physiotherapist','alternative','mental_health_clinic','psychotherapist','yes','centre','laboratory','podiatrist'): return ['doctors']
    if a=='pharmacy': return ['pharmacies']
    if a=='place_of_worship': return [{'christian':'churches','muslim':'mosques'}.get(t.get('religion'),'temples')] if t.get('religion') else (['churches'] if 'church' in n else None)
    if a=='bank': return ['banks']
    if a=='veterinary': return ['veterinarians']
    if a=='car_wash': return ['car-washes']
    if a=='fuel': return ['gas-stations']
    if a=='car_rental': return ['car-rentals']
    if a=='post_office': return ['post-offices']
    if a in('music_school','dancing_school','prep_school','language_school') or t.get('leisure')=='dance': return ['lessons']
    if t.get('leisure')=='fitness_centre': return ['gyms']
    if t.get('tourism') in('hotel','motel'): return ['hotels']
    if t.get('building')=='apartments' or t.get('landuse')=='residential' and re.search(r'\bapartment|\blofts\b|broadstone',n): return ['apartments']
    if o: return {'insurance':['insurance'],'lawyer':['lawyers'],'estate_agent':['real-estate-agents'],'financial':['financial-services'],'tax_advisor':['financial-services'],'accountant':['financial-services'],'moving_company':['movers']}.get(o)
    if t.get('craft'): return {'plumber':['plumbers'],'electrician':['electricians'],'hvac':['hvac'],'roofer':['roofers'],'electronics_repair':['phone-repair'],'photographer':['photographers'],'gardener':['landscaping'],'cleaning':['cleaning']}.get(t['craft'])
    if s:
        if s in('tobacco','e-cigarette','weapons','firearms','erotic','cannabis','vacant','pawnbroker','money_lender'): return None
        if s=='hairdresser' and re.search('barber',n): return ['barbers','hair-salons']
        if s=='beauty' and re.search(r'spa\b|massage|facial',n): return ['spas','nail-salons']
        if s=='mobile_phone' and re.search('repair|fix',n): return ['phone-repair','electronics']
        return [SHOP.get(s,'other-stores')]
    return None
B=[];L=[];BC=[];H=[];AT=[];used=set();seen={};E=J('osm')['elements']
def uniq(s,extra):
    b=s
    if b in used and extra: b=f'{s}-{slug(extra)}'
    k=2;c=b
    while c in used: c=f'{b}-{k}';k+=1
    used.add(c);return c
KIND={'cinema':'movie-theaters'}
for x in E:
    t=x['tags'];c=x if 'lat' in x else x['center'];y,X=round(c['lat'],6),round(c['lon'],6);z=zip_of(X,y)
    if not z: continue
    n=t['name'].strip();src=f"https://www.openstreetmap.org/{x['type']}/{x['id']}"
    if len(n)<3 or n.lower() in('kids park','mud park','pocket park','dog park'): continue
    addr=' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street'),('Suite '+t['addr:unit']) if t.get('addr:unit','').isalnum() else None])) if t.get('addr:street') and t.get('addr:housenumber') else None
    pc=(t.get('addr:postcode') or '')[:5]; pc=pc if pc in ZS else z
    acc=['Wheelchair accessible'] if t.get('wheelchair')=='yes' else ['Limited wheelchair access'] if t.get('wheelchair')=='limited' else []
    le,am,to=t.get('leisure'),t.get('amenity'),t.get('tourism');low=n.lower();k=[]
    if le=='park': k=['parks']
    elif le in('playground','dog_park','nature_reserve'): k=[{'playground':'playgrounds'}.get(le,'parks')]
    elif le=='water_park': k=['water-parks'] if n=='Typhoon Texas' else ['splash-pads']
    elif le=='bowling_alley' : k=['bowling']
    elif le in('miniature_golf','amusement_arcade','trampoline_park','ice_rink') or to=='theme_park': k=['family-fun']
    elif le=='escape_game': k=['escape-rooms']
    elif le=='golf_course': k=['golf']
    elif am=='cinema': k=['movie-theaters']
    elif to=='museum': k=['museums']
    elif am=='marketplace' and 'farmers' in low: k=['farmers-markets']
    if 'splash pad' in low: k=['splash-pads']
    if 'main event' in low or 'times square' in low: k=['bowling','family-fun']
    if k:
        key=(slug(n),round(y,3),round(X,3))
        if key in seen or any(a['slug'].startswith(slug(n)) and abs(a['latitude']-y)<.006 and abs(a['longitude']-X)<.006 for a in AT): continue
        seen[key]=1
        indoor=k[0] in('bowling','escape-rooms','movie-theaters','museums') or bool(re.search('main event|chuck|trampoline|cosmic|monkey joe|times square|andretti|einstein',low)); free=k[0] in('parks','playgrounds')
        if k[0]!='golf' : k+=['kids'] if k[0] in('parks','playgrounds','splash-pads','water-parks','family-fun') else []
        if free: k.append('free')
        if indoor: k.append('indoor')
        if re.search('main event|chuck|trampoline|cosmic|monkey joe|times square|typhoon|andretti|popstroke|dig world',low): k.append('birthday-parties')
        if k[0] in('movie-theaters','escape-rooms','bowling') or re.search('andretti|popstroke',low): k.append('date-night')
        a=dict(id=uid('attr',x['type'],str(x['id'])),slug=uniq('a-'+slug(n),z)[2:],name=n,kinds=k,address=addr,city='Katy',zip_code=pc,county=county_of(X,y),latitude=y,longitude=X,phone=phone(t.get('phone') or t.get('contact:phone')),website=url(t.get('website') or t.get('contact:website')),is_free=free,is_indoor=indoor,kid_friendly='kids' in k or k[0]=='bowling',accessibility=acc,price_info='Free to enter' if free else None,
          hours_text=t.get('opening_hours') if t.get('opening_hours') and re.fullmatch(r'(sunrise-sunset|dawn-dusk)',t['opening_hours']) else None,source_url=src,sources=[{'title':'OpenStreetMap','url':src}],last_verified=TODAY,status='published',featured=False)
        if a['hours_text']: a['hours_text']='Sunrise to sunset'
        a.update(ATTR_TEXT.get(a['slug'],{})); AT.append(a); continue
    if to=='attraction' or le in('stadium','sports_centre','garden','events_venue') : continue
    cs=cats_for(t)
    if not cs: continue
    if cs==['apartments'] and low in('apartments',): continue
    cs=list(dict.fromkeys(cs))
    # duplicates: same name within ~120 m
    key=(slug(n),);dup=False
    for (yy,xx) in seen.get(key,[]):
        if abs(yy-y)<.0011 and abs(xx-X)<.0012: dup=True
    if dup: continue
    seen.setdefault(key,[]).append((y,X))
    hh=hours(t.get('opening_hours','')) if t.get('opening_hours') else None
    if hh and SEC[cs[0]]=='restaurants' and any(not q[3] and (q[2]<=q[1] or q[2]>='23:00') for q in hh): cs.append('open-late')
    bid=uid('biz',x['type'],str(x['id']));lid=uid('loc',x['type'],str(x['id']))
    ament=[l for kk,vals,l in(('outdoor_seating',('yes',),'Outdoor seating'),('takeaway',('yes','only'),'Takeout'),('delivery',('yes',),'Delivery'),('drive_through',('yes',),'Drive-through'),('internet_access',('wlan','yes'),'Wi-Fi'),('air_conditioning',('yes',),'Air conditioning'),('reservation',('yes','recommended'),'Takes reservations')) if t.get(kk) in vals]
    pay=[l for kk,l in(('payment:cash','Cash'),('payment:credit_cards','Credit cards'),('payment:debit_cards','Debit cards'),('payment:contactless','Contactless'),('payment:apple_pay','Apple Pay')) if t.get(kk)=='yes']
    fb=t.get('contact:facebook');ig=t.get('contact:instagram')
    B.append(dict(id=bid,slug=uniq(slug(n),(t.get('addr:street') or z)),name=n[:160],primary_category_id=cid[cs[0]],phone=phone(t.get('phone') or t.get('contact:phone')),website=url(t.get('website') or t.get('contact:website')),facebook=fb if fb and fb.startswith('http') else None,instagram=ig if ig and ig.startswith('http') else None,payment_methods=pay,accessibility=acc,amenities=ament,opening_status='open',source='OpenStreetMap contributors',source_url=src,last_verified=None,status='published'))
    L.append(dict(id=lid,business_id=bid,address=addr,city='Katy' if t.get('addr:city','Katy').strip() not in('Houston','Fulshear','Richmond') else t['addr:city'].strip(),state='TX',zip_code=pc,county=county_of(X,y),latitude=y,longitude=X,is_primary=True))
    for q in cs: BC.append(dict(business_id=bid,category_id=cid[q]))
    for i,q in enumerate(hh or []): H.append(dict(id=uid('hr',lid,str(i)),location_id=lid,day=q[0],opens=q[1],closes=q[2],is_closed=q[3]))
for a in AT: 
    if a['slug'] in('typhoon-texas','central-green','mary-jo-peckham-park-for-all-children','katy-boardwalk-nature-preserve','george-bush-park','johnny-nelson-katy-heritage-museum','paul-d-rushing-park-and-chain-of-lakes','andretti'): a['featured']=True
put('businesses',B);put('business_locations',L);put('business_categories',BC);put('business_hours',H);put('attractions',AT)
# schools
SC=[];su=set()
T=lambda s:re.sub(r"\b(Isd|H S|El|J H|Ii|Iii|Ymca|Gt|Llc|Dba)\b",lambda m:{'Isd':'ISD','H S':'High School','El':'Elementary','J H':'Junior High','Llc':'LLC','Dba':'DBA'}.get(m[0],m[0].upper()),' '.join(w.capitalize() for w in s.lower().split()))
def ss(n):
    b=slug(n);c=b;i=2
    while c in su or c in('elementary','middle','high-schools','private','daycare','calendar'): c=f'{b}-{i}';i+=1
    su.add(c);return c
for f in J('pub_1')['features']:
    a=f['attributes'];z=zip_of(a['LONCOD'],a['LATCOD'])
    if not z or a['SY_STATUS_TEXT'] not in('Open','New','Reopened','Changed Boundary/Agency') : continue
    lv={'Elementary':'elementary','Middle':'middle','High':'high','Prekindergarten':'other','Secondary':'high'}.get(a['SCHOOL_LEVEL'],'other');n=re.sub(r'\bEL\b','Elementary',a['SCH_NAME'])
    nm=T(n).replace('Mcdonald','McDonald').replace('Mcmeans','McMeans').replace('Mcelwain','McElwain').replace('Mcroberts','McRoberts').replace("Mcneill","McNeill")
    if a['MEMBER'] is None or a['MEMBER']<=0: continue
    g=lambda q:{'PK':'Pre-K','KG':'K'}.get(q,q.lstrip('0'))
    SC.append(dict(id=uid('sch',a['NCESSCH']),slug=ss(nm),name=nm,level=lv,grades=f"{g(a['GSLO'])}–{g(a['GSHI'])}",district=T(a['LEA_NAME']),address=T(a['LSTREET1']),city=T(a['LCITY']),zip_code=a['LZIP'].strip(),county=a['NMCNTY'],latitude=a['LATCOD'],longitude=a['LONCOD'],phone=phone(a['PHONE']),nces_id=a['NCESSCH'],website='https://www.katyisd.org/' if 'KATY ISD' in a['LEA_NAME'] else None,
      summary=f"{nm} is a {'charter' if a['CHARTER_TEXT']=='Yes' else 'public'} school serving grades {g(a['GSLO'])}–{g(a['GSHI'])} with {a['MEMBER']:,} students enrolled in the 2024–2025 school year.",sources=[{'title':'National Center for Education Statistics, 2024–25','url':'https://nces.ed.gov/ccd/schoolsearch/school_detail.asp?ID='+a['NCESSCH']}],source_url='https://nces.ed.gov/ccd/schoolsearch/school_detail.asp?ID='+a['NCESSCH'],last_verified=TODAY,status='published'))
for f in J('priv')['features']:
    a=f['attributes'];z=zip_of(a['LON'],a['LAT'])
    if not z: continue
    nm=T(a['NAME']).replace('Xxiii','XXIII').replace('Prreparatory','Preparatory').replace('Monessori','Montessori').replace('Alem LLC DBA ','').replace('/ihouston Quran Academy','').replace('Childrens','Children’s')
    dc=bool(re.search('lighthouse|kids r kids|goddard|primrose|kiddie|learning center|preschool',nm.lower()))
    SC.append(dict(id=uid('prv',a['PPIN']),slug=ss(nm),name=nm,level='daycare' if dc else 'private',address=T(a['STREET']),city=T(a['CITY']),zip_code=a['ZIP'][:5],county=a['NMCNTY'],latitude=a['LAT'],longitude=a['LON'],summary=f"{nm} is a private {'preschool and childcare center' if dc else 'school'} in the Katy area.",sources=[{'title':'NCES Private School Survey, 2023–24','url':'https://nces.ed.gov/surveys/pss/privateschoolsearch/'}],source_url='https://nces.ed.gov/surveys/pss/privateschoolsearch/',last_verified=TODAY,status='published'))
have={slug(s['name'])[:14] for s in SC}
for x in E:
    t=x['tags']
    if t.get('amenity') in('childcare','kindergarten'):
        c=x if 'lat' in x else x['center'];z=zip_of(c['lon'],c['lat'])
        if not z or any(abs(s['latitude']-c['lat'])<.002 and abs(s['longitude']-c['lon'])<.002 for s in SC): continue
        n=t['name'];src=f"https://www.openstreetmap.org/{x['type']}/{x['id']}"
        SC.append(dict(id=uid('day',str(x['id'])),slug=ss(n),name=n,level='daycare',address=' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street')])) or None,city='Katy',zip_code=z,county=county_of(c['lon'],c['lat']),latitude=c['lat'],longitude=c['lon'],phone=phone(t.get('phone')),website=url(t.get('website')),sources=[{'title':'OpenStreetMap','url':src}],source_url=src,last_verified=TODAY,status='published'))
put('schools',SC)
put('employers',[dict(id=uid('emp',slug(n)),slug=slug(n),name=n,sector=s,careers_url=u,note=nt,sort=i*10,status='published',last_verified=TODAY) for i,(n,s,u,nt) in enumerate(EMPLOYERS)])
R={k:json.load(open(f'{D}/r_{k}.json'))['routes'][0] for k in('houston','dallas','austin','sanantonio','iah','hobby','westhouston')}
pr=[]
for p in PAGES:
    r=p.get('config',{}).get('route')
    if r: q=R[r];p['config'].update(miles=round(q['distance']/1609.344,1),minutes=round(q['duration']/60),line=[[round(a,4),round(b,4)] for a,b in q['geometry']['coordinates']])
    if p['template']=='airports': p['config']={'airports':[dict(name=n,code=c,lat=la,lng=lo,url=u,miles=round(R[k]['distance']/1609.344,1),minutes=round(R[k]['duration']/60),note=nt) for k,n,c,la,lo,u,nt in p['config']['list']]}
    pr.append(dict(id=uid('page',p['path']),status='published',last_verified=TODAY,**p))
put('pages',pr)
ev=[];oc=[]
for e in EVENTS:
    occ=e.pop('occ');i=uid('ev',e['slug']);ev.append(dict(id=i,status='published',last_verified=TODAY,**e))
    for a,b in occ: oc.append(dict(id=uid('oc',i,a),event_id=i,starts_at=a,ends_at=b))
put('events',ev);put('event_occurrences',oc)
put('articles',[dict(id=uid('art',a['slug']),status='published',published_at='2026-12-22T12:00:00Z',last_verified=TODAY,**a) for a in ARTICLES])
put('website_settings',[dict(key=k,value=v,is_public=True) for k,v in SETTINGS.items()])
def lit(o):
    s=json.dumps(o,ensure_ascii=False,separators=(',',':')); assert '$j$' not in s; return '$j$'+s+'$j$'
with open(f'{O}/reference.sql','w') as f:
    f.write('-- Generated by scripts/seed-builder. Sources: U.S. Census Bureau, NCES, OpenStreetMap contributors (ODbL).\nbegin;\n')
    for k,r,n,g in bd: f.write(f"insert into public.geographic_boundaries (kind,ref,name,geom,source,source_url,source_year) values ('{k}','{r}','{n}',extensions.st_multi(extensions.st_makevalid(extensions.st_setsrid(extensions.st_geomfromgeojson({lit(g)}),4326))),'U.S. Census Bureau TIGERweb','{TU}',2025) on conflict (kind,ref) do update set geom=excluded.geom;\n")
    for t in('zip_codes','neighborhoods','categories','businesses','business_locations','business_categories','business_hours','attractions','schools','employers','pages','events','event_occurrences','articles','website_settings'):
        rows=out[t];cols=sorted({k for r in rows for k in r},key=lambda c:c!='id')
        for i in range(0,len(rows),400):
            f.write(f"insert into public.{t} ({','.join(cols)}) select {','.join('coalesce(r.'+c+",'[]')" if c in('faqs','sources') else 'coalesce(r.'+c+",'{}')" if c=='config' else 'coalesce(r.'+c+',false)' if c in('featured','is_free','noindex') else 'r.'+c for c in cols)} from jsonb_populate_recordset(null::public.{t},{lit(rows[i:i+400])}) r on conflict do nothing;\n")
    f.write('commit;\n')
print({k:len(v) for k,v in out.items()})
from collections import Counter
rev={v:k for k,v in cid.items()};c=Counter(rev[r['category_id']] for r in BC);print(c,'EMPTY',[k for k in cid if k not in c])
print(Counter(k for a in AT for k in a['kinds']));print(Counter(s['level'] for s in SC));print(sorted(a['slug'] for a in AT))
