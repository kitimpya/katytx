-- Beauty categories, and the listings that belong in them.
create temp table q as select $q${
 "cats": [
  {
   "slug": "brows-lashes-waxing",
   "name": "Brows, Lashes & Waxing",
   "icon": "Eye",
   "sort": 242,
   "summary": "Eyebrow threading, lash extensions, waxing and permanent makeup in Katy.",
   "faqs": [
    {
     "q": "Do lash and waxing studios need a license in Texas?",
     "a": "Yes. The Texas Department of Licensing and Regulation licenses the people and the shops. The license should be on the wall where you can see it."
    }
   ]
  },
  {
   "slug": "skin-care-med-spas",
   "name": "Skin Care & Med Spas",
   "icon": "Sparkles",
   "sort": 244,
   "summary": "Facials, skin care, laser hair removal and medical spas in Katy.",
   "faqs": [
    {
     "q": "What should I ask a med spa before a treatment?",
     "a": "Ask which doctor supervises the medical spa, who will do the treatment, what license that person holds, and what happens if something goes wrong."
    }
   ]
  },
  {
   "slug": "hair-braiding",
   "name": "Hair Braiding & Natural Hair",
   "icon": "Hairdryer",
   "sort": 232,
   "summary": "Braids, locs, weaves, extensions and natural hair salons in Katy.",
   "faqs": []
  },
  {
   "slug": "tanning-salons",
   "name": "Tanning Salons",
   "icon": "Sparkles",
   "sort": 246,
   "summary": "Tanning beds and spray tan studios in Katy.",
   "faqs": [
    {
     "q": "Can a teenager use a tanning bed in Texas?",
     "a": "No. Texas does not allow anyone under 18 to use a tanning bed. Spray tans are different, so ask the salon."
    }
   ]
  },
  {
   "slug": "tattoos",
   "name": "Tattoo & Piercing",
   "icon": "Pencil",
   "sort": 248,
   "summary": "Tattoo and body piercing studios in Katy.",
   "faqs": [
    {
     "q": "How do I check a tattoo studio in Texas?",
     "a": "The Texas Department of State Health Services licenses tattoo and piercing studios. Ask to see the license, and check that needles come out of a new sealed pack."
    }
   ]
  }
 ],
 "move": {
  "bliss-braids": "directory/hair-braiding",
  "mouna-beauty-hair-weaving-and-braiding": "directory/hair-braiding",
  "natural-hair-of-katy": "directory/hair-braiding",
  "medcomplete-clinic-and-medspa": "directory/skin-care-med-spas",
  "kumi-laser-hair-removal-and-medspa": "directory/skin-care-med-spas",
  "dlg-cosmetics-beauty-studio": "directory/skin-care-med-spas",
  "laser-clinic-medical-spa": "directory/skin-care-med-spas",
  "zenskinsation-by-nelson": "directory/skin-care-med-spas",
  "le-chloe-med-spa": "directory/skin-care-med-spas",
  "zero-age-medspa-katy": "directory/skin-care-med-spas",
  "allay-med-spa": "directory/skin-care-med-spas",
  "ls-hair-and-lash-studio": "directory/brows-lashes-waxing",
  "european-wax-center": "directory/brows-lashes-waxing",
  "waxing-the-city": "directory/brows-lashes-waxing",
  "wonderlash-studio": "directory/brows-lashes-waxing",
  "anayahs-threading-salon-and-spa": "directory/brows-lashes-waxing",
  "emlash": "directory/brows-lashes-waxing",
  "di-beleza-brazilian-wax-hair-and-spa": "directory/brows-lashes-waxing",
  "unique-lash-and-nails-katy": "directory/brows-lashes-waxing"
 }
}$q$::jsonb d;
insert into public.categories (section, slug, name, path, icon, sort, summary, faqs)
  select 'directory', c->>'slug', c->>'name', '/directory/' || (c->>'slug') || '/', c->>'icon', (c->>'sort')::int, c->>'summary', c->'faqs' from q, jsonb_array_elements(d->'cats') c on conflict (path) do nothing;
update public.businesses b set primary_category_id = c.id from q, jsonb_each_text(d->'move') m join public.categories c on c.path = '/' || m.value || '/' where b.slug = m.key and not b.claimed;
insert into public.business_categories (business_id, category_id) select b.id, b.primary_category_id from q, jsonb_each_text(d->'move') m join public.businesses b on b.slug = m.key on conflict do nothing;
update public.attractions set hours_text = 'Mon 10 a.m. to 1 a.m., Tue and Wed 10 a.m. to midnight, Thu 11 a.m. to midnight, Fri 11 a.m. to 2 a.m., Sat 9 a.m. to 2 a.m., Sun 11 a.m. to midnight' where slug = 'main-event' and hours_text is null;
drop table q;
