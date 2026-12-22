import { slugify } from "@/lib/format";
import { emailOpt, phoneSchema, urlSchema } from "@/lib/validate";
export const ENTITIES: Record<
  string,
  { label: string; table: string; cols: string[]; required: string[]; sample: string[] }
> = {
  businesses: {
    label: "Businesses",
    table: "businesses",
    required: ["business_name", "category"],
    cols: [
      "business_name",
      "slug",
      "description",
      "category",
      "subcategory",
      "address",
      "city",
      "state",
      "zip_code",
      "county",
      "neighborhood",
      "latitude",
      "longitude",
      "phone",
      "email",
      "website",
      "opening_hours",
      "price_range",
      "services",
      "amenities",
      "logo_url",
      "image_url",
      "facebook",
      "instagram",
      "source_url",
      "last_verified",
      "status",
    ],
    sample: [
      "Example Plumbing (replace me)",
      "",
      "What the business does",
      "Plumbers",
      "",
      "123 Example St",
      "Katy",
      "TX",
      "77493",
      "",
      "",
      "",
      "",
      "281-555-0100",
      "",
      "https://example.com",
      "Mo-Fr 08:00-17:00; Sa 09:00-12:00",
      "$$",
      "Drain cleaning|Water heaters",
      "Free estimates",
      "",
      "",
      "",
      "",
      "",
      "2026-12-01",
      "draft",
    ],
  },
  restaurants: {
    label: "Restaurants",
    table: "businesses",
    required: ["business_name", "category"],
    cols: [],
    sample: [],
  },
  schools: {
    label: "Schools",
    table: "schools",
    required: ["name", "level"],
    cols: [
      "name",
      "slug",
      "level",
      "grades",
      "district",
      "summary",
      "address",
      "city",
      "zip_code",
      "county",
      "latitude",
      "longitude",
      "phone",
      "website",
      "image_url",
      "source_url",
      "last_verified",
      "status",
    ],
    sample: [
      "Example Elementary (replace me)",
      "",
      "elementary",
      "K–5",
      "Katy ISD",
      "",
      "123 Example St",
      "Katy",
      "77494",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "draft",
    ],
  },
  parks: {
    label: "Parks",
    table: "attractions",
    required: ["name"],
    cols: [
      "name",
      "slug",
      "types",
      "summary",
      "address",
      "city",
      "zip_code",
      "county",
      "latitude",
      "longitude",
      "phone",
      "website",
      "price_info",
      "is_free",
      "is_indoor",
      "kid_friendly",
      "hours_text",
      "image_url",
      "source_url",
      "last_verified",
      "status",
    ],
    sample: [
      "Example Park (replace me)",
      "",
      "parks|kids|free",
      "",
      "123 Example St",
      "Katy",
      "77494",
      "",
      "",
      "",
      "",
      "",
      "Free to enter",
      "yes",
      "no",
      "yes",
      "Sunrise to sunset",
      "",
      "",
      "",
      "draft",
    ],
  },
  attractions: { label: "Attractions", table: "attractions", required: ["name", "types"], cols: [], sample: [] },
  events: {
    label: "Events",
    table: "events",
    required: ["title", "starts_at"],
    cols: [
      "title",
      "slug",
      "category",
      "starts_at",
      "ends_at",
      "summary",
      "venue",
      "address",
      "city",
      "zip_code",
      "latitude",
      "longitude",
      "organizer",
      "price_info",
      "is_free",
      "ticket_url",
      "website",
      "image_url",
      "source_url",
      "last_verified",
      "status",
    ],
    sample: [
      "Example Festival (replace me)",
      "",
      "festivals",
      "2027-04-10 10:00",
      "2027-04-10 16:00",
      "",
      "Example Park",
      "123 Example St",
      "Katy",
      "77494",
      "",
      "",
      "",
      "Free",
      "yes",
      "",
      "",
      "",
      "",
      "",
      "draft",
    ],
  },
  neighborhoods: {
    label: "Neighborhoods",
    table: "neighborhoods",
    required: ["name"],
    cols: [
      "name",
      "slug",
      "summary",
      "zip_code",
      "county",
      "in_city_limits",
      "latitude",
      "longitude",
      "website",
      "image_url",
      "last_verified",
      "status",
    ],
    sample: ["Example Ranch (replace me)", "", "", "77494", "Fort Bend County", "no", "", "", "", "", "", "draft"],
  },
  zip_codes: {
    label: "ZIP codes",
    table: "zip_codes",
    required: ["zip_code"],
    cols: [
      "zip_code",
      "name",
      "summary",
      "counties",
      "population",
      "population_year",
      "population_source",
      "population_url",
      "latitude",
      "longitude",
      "last_verified",
      "status",
    ],
    sample: ["77494", "Katy, TX 77494", "", "Fort Bend County|Harris County", "", "", "", "", "", "", "", "draft"],
  },
  categories: {
    label: "Categories",
    table: "categories",
    required: ["name", "section"],
    cols: ["name", "slug", "section", "parent", "icon", "summary", "sort", "status"],
    sample: ["Example Category (replace me)", "", "directory", "", "Store", "", "500", "draft"],
  },
};
ENTITIES.restaurants = { ...ENTITIES.businesses, label: "Restaurants" };
ENTITIES.attractions = { ...ENTITIES.parks, label: "Attractions", required: ["name", "types"] };
const ALIAS: Record<string, string> = {
  name: "business_name",
  business: "business_name",
  company: "business_name",
  title: "business_name",
  zip: "zip_code",
  zipcode: "zip_code",
  postal_code: "zip_code",
  postcode: "zip_code",
  lat: "latitude",
  lng: "longitude",
  lon: "longitude",
  long: "longitude",
  phone_number: "phone",
  telephone: "phone",
  tel: "phone",
  url: "website",
  web: "website",
  site: "website",
  street: "address",
  street_address: "address",
  full_address: "address",
  hours: "opening_hours",
  type: "category",
  categories: "category",
  photo: "image_url",
  image: "image_url",
  logo: "logo_url",
  price: "price_range",
  about: "description",
  mail: "email",
  start: "starts_at",
  start_date: "starts_at",
  end: "ends_at",
  end_date: "ends_at",
  fb: "facebook",
};
/** Matches file headings to our columns. */
export function autoMap(headers: string[], cols: string[]) {
  const used = new Set<string>(),
    out: Record<string, string> = {};
  for (const h of headers) {
    const k = h
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    let c = cols.includes(k) ? k : ALIAS[k];
    if (c === "business_name" && !cols.includes(c)) c = cols.includes("name") ? "name" : "title";
    if (c && cols.includes(c) && !used.has(c)) {
      out[h] = c;
      used.add(c);
    }
  }
  return out;
}
const D = ["su", "mo", "tu", "we", "th", "fr", "sa"],
  tm = (t: string) => {
    const m = t
      .trim()
      .toLowerCase()
      .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/);
    if (!m) return null;
    let h = +m[1];
    if (m[3]?.startsWith("p") && h < 12) h += 12;
    if (m[3]?.startsWith("a") && h === 12) h = 0;
    h %= 24;
    return +(m[2] ?? 0) > 59 ? null : `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
  };
/** Reads hours such as "Mo-Fr 08:00-17:00; Sa 9am-1pm; Su closed" or "24/7". Returns null when unreadable. */
export function parseHours(s: string) {
  const t = s.trim();
  if (!t) return [];
  if (/^(24\/7|open 24 hours)$/i.test(t))
    return [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, opens: "00:00", closes: "00:00", is_closed: false }));
  const out: { day: number; opens: string | null; closes: string | null; is_closed: boolean }[] = [];
  for (const part of t.split(/[;\n|]/)) {
    if (!part.trim()) continue;
    const m = part
      .trim()
      .match(
        /^((?:mon?|tue?s?|wed?|thu?r?s?|fri?|sat?|sun?)[a-z]*(?:\s*[-–,&]\s*(?:mon?|tue?s?|wed?|thu?r?s?|fri?|sat?|sun?)[a-z]*)*)\s*:?\s+(.+)$/i,
      );
    if (!m) return null;
    const days: number[] = [];
    for (const seg of m[1].toLowerCase().split(/[,&]/)) {
      const [a, b] = seg.split(/[-–]/).map((x) => D.indexOf(x.trim().slice(0, 2)));
      if (a < 0 || (b !== undefined && b < 0)) return null;
      for (let d = a; ; d = (d + 1) % 7) {
        days.push(d);
        if (b === undefined || d === b) break;
      }
    }
    if (/^(closed|off)$/i.test(m[2].trim())) {
      days.forEach((day) => out.push({ day, opens: null, closes: null, is_closed: true }));
      continue;
    }
    for (const r of m[2].split(",")) {
      const [a, b] = r.split(/\s*(?:-|–|to)\s*/).map(tm);
      if (!a || !b) return null;
      days.forEach((day) => out.push({ day, opens: a, closes: b, is_closed: false }));
    }
  }
  return out;
}
export type Clean = {
  rec: Record<string, unknown>;
  loc?: Record<string, unknown>;
  hours?: ReturnType<typeof parseHours>;
  services?: string[];
  image?: string | null;
  cat?: string;
  sub?: string;
  hood?: string;
  parent?: string;
  dates?: { starts: string; ends: string | null };
};
const list = (s: string) =>
    s
      .split(/[|;]/)
      .map((x) => x.trim())
      .filter(Boolean),
  yes = (s: string) => /^(y|yes|true|1)$/i.test(s.trim());
/** Validates one row. Throws a readable message on the first problem. */
export function cleanRow(entity: string, r: Record<string, string>, publish: boolean): Clean {
  const e = ENTITIES[entity],
    g = (k: string) => (r[k] ?? "").trim(),
    fail = (m: string): never => {
      throw new Error(m);
    },
    take = <T>(p: { success: boolean; data?: T; error?: { issues: { message: string }[] } }, f: string) =>
      p.success ? (p.data as T) : fail(`${f}: ${p.error!.issues[0].message}`);
  for (const k of e.required) if (!g(k)) fail(`${k} is empty.`);
  if (/replace me/i.test(Object.values(r).join(" "))) fail("This is the example row from the template. Remove it.");
  const n = (k: string, lo: number, hi: number) => {
      if (!g(k)) return null;
      const v = Number(g(k).replace(/[$,]/g, ""));
      return Number.isFinite(v) && v >= lo && v <= hi ? v : fail(`${k}: “${g(k)}” is not a valid number.`);
    },
    d = (k: string) =>
      !g(k)
        ? null
        : /^\d{4}-\d\d-\d\d$/.test(g(k)) && !Number.isNaN(Date.parse(g(k)))
          ? g(k)
          : fail(`${k}: use the format 2026-12-31.`),
    u = (k: string) => take(urlSchema.safeParse(g(k)), k),
    zip = (() => {
      const z = g("zip_code").match(/^(\d{4,5})(-\d{4})?$/);
      return !g("zip_code")
        ? null
        : z && z[1].length === 5
          ? z[1]
          : fail(`zip_code: “${g("zip_code")}” is not a 5-digit ZIP code.`);
    })();
  const lat = n("latitude", 28.5, 31),
    lng = n("longitude", -97, -94.5);
  if ((lat == null) !== (lng == null)) fail("latitude and longitude must both be filled in.");
  const st = g("status").toLowerCase(),
    status = publish ? (["draft", "archived"].includes(st) ? st : "published") : "draft",
    nm = g("business_name") || g("name") || g("title"),
    slug = slugify(g("slug") || nm);
  if (entity === "businesses" || entity === "restaurants") {
    if (g("state") && !/^(tx|texas)$/i.test(g("state"))) fail(`state: “${g("state")}” is not Texas.`);
    if (g("address") && !/\d/.test(g("address"))) fail("address: include the street number.");
    const h = parseHours(g("opening_hours"));
    if (h === null)
      fail(`opening_hours: “${g("opening_hours").slice(0, 40)}” could not be read. Use Mo-Fr 08:00-17:00; Sa closed.`);
    const pr = g("price_range"),
      price = !pr ? null : /^\$+$/.test(pr) ? Math.min(pr.length, 4) : n("price_range", 1, 4),
      desc = g("description");
    return {
      rec: {
        name: nm.slice(0, 160),
        slug,
        description: desc || null,
        phone: take(phoneSchema.safeParse(g("phone")), "phone"),
        email: take(emailOpt.safeParse(g("email")), "email"),
        website: u("website"),
        facebook: u("facebook"),
        instagram: u("instagram"),
        logo_url: u("logo_url"),
        price_range: price,
        amenities: list(g("amenities")),
        source_url: u("source_url"),
        last_verified: d("last_verified"),
        status,
      },
      loc: {
        address: g("address") || null,
        city: g("city") || "Katy",
        state: "TX",
        zip_code: zip,
        county: g("county") || null,
        latitude: lat,
        longitude: lng,
      },
      hours: h,
      services: list(g("services")),
      image: u("image_url"),
      cat: g("category"),
      sub: g("subcategory"),
      hood: g("neighborhood"),
    };
  }
  const base = { slug, image_url: u("image_url"), last_verified: d("last_verified"), status },
    where = {
      address: g("address") || null,
      city: g("city") || "Katy",
      zip_code: zip,
      county: g("county") || null,
      latitude: lat,
      longitude: lng,
    };
  switch (entity) {
    case "schools": {
      const l = g("level").toLowerCase().replace("junior high", "middle");
      if (!["elementary", "middle", "high", "private", "daycare", "other"].includes(l))
        fail("level: use elementary, middle, high, private, daycare or other.");
      return {
        rec: {
          ...base,
          ...where,
          name: nm,
          level: l,
          grades: g("grades") || null,
          district: g("district") || null,
          summary: g("summary") || null,
          phone: take(phoneSchema.safeParse(g("phone")), "phone"),
          website: u("website"),
          source_url: u("source_url"),
        },
      };
    }
    case "parks":
    case "attractions": {
      const k = list(g("types").toLowerCase()).map((x) => x.replace(/\s+/g, "-"));
      if (entity === "parks" && !k.includes("parks")) k.unshift("parks");
      return {
        rec: {
          ...base,
          ...where,
          name: nm,
          kinds: k,
          summary: g("summary") || null,
          phone: take(phoneSchema.safeParse(g("phone")), "phone"),
          website: u("website"),
          price_info: g("price_info") || null,
          is_free: yes(g("is_free")),
          is_indoor: yes(g("is_indoor")),
          kid_friendly: yes(g("kid_friendly")),
          hours_text: g("hours_text") || null,
          source_url: u("source_url"),
        },
      };
    }
    case "events": {
      const t = (k: string) => {
          const m = g(k).match(/^(\d{4}-\d\d-\d\d)[ T](\d{1,2}):(\d\d)/);
          return !g(k)
            ? null
            : m
              ? `${m[1]}T${m[2].padStart(2, "0")}:${m[3]}`
              : fail(`${k}: use the format 2027-04-10 10:00 (Katy time).`);
        },
        a = t("starts_at")!,
        z = t("ends_at");
      if (z && z < a) fail("ends_at is before starts_at.");
      const c = g("category").toLowerCase().replace(/\s+/g, "-") || "community";
      if (
        ![
          "festivals",
          "christmas",
          "halloween",
          "july-4th",
          "easter",
          "music",
          "sports",
          "family",
          "markets",
          "community",
          "business",
          "arts",
        ].includes(c)
      )
        fail(`category: “${g("category")}” is not an event category.`);
      const { county: _c, ...w } = where;
      void _c;
      return {
        rec: {
          ...base,
          ...w,
          title: nm,
          category: c,
          summary: g("summary") || null,
          venue: g("venue") || null,
          organizer: g("organizer") || null,
          price_info: g("price_info") || null,
          is_free: yes(g("is_free")),
          ticket_url: u("ticket_url"),
          website: u("website"),
          source_url: u("source_url"),
        },
        dates: { starts: a, ends: z },
      };
    }
    case "neighborhoods":
      return {
        rec: {
          ...base,
          name: nm,
          summary: g("summary") || null,
          zip_code: zip,
          county: g("county") || null,
          in_city_limits: yes(g("in_city_limits")),
          latitude: lat,
          longitude: lng,
          website: u("website"),
        },
      };
    case "zip_codes": {
      if (!zip) fail("zip_code is empty.");
      return {
        rec: {
          slug: zip,
          name: g("name") || `Katy, TX ${zip}`,
          summary: g("summary") || null,
          counties: list(g("counties")),
          population: n("population", 0, 1e7),
          population_year: g("population_year") || null,
          population_source: g("population_source") || null,
          population_url: u("population_url"),
          latitude: lat,
          longitude: lng,
          last_verified: d("last_verified"),
          status,
        },
      };
    }
    default: {
      const s = g("section").toLowerCase();
      if (!["directory", "restaurants", "shopping"].includes(s))
        fail("section: use directory, restaurants or shopping.");
      return {
        rec: {
          name: nm,
          slug,
          section: s,
          icon: g("icon") || null,
          summary: g("summary") || null,
          sort: n("sort", 0, 100000) ?? 500,
          status,
        },
        parent: g("parent"),
      };
    }
  }
}
/** Stops spreadsheet programs from running a value as a formula. */
export const csvCell = (v: unknown) => {
  let s = v == null ? "" : Array.isArray(v) ? v.join("|") : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (cols: string[], rows: unknown[][]) =>
  "\ufeff" + [cols, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
