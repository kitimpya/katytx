import { readFileSync } from "node:fs";
import { translate } from "@/lib/translate";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { coverRows } from "@/lib/cover-rows";
import { fetchImage, isPublic } from "@/lib/fetch-image";
import { sameName } from "@/lib/google-places";
import { autoMap, cleanRow, csvCell, ENTITIES, parseHours } from "@/lib/admin/import";
import { cleanHtml } from "@/lib/admin/coerce";
import { fuelCost, straightLine } from "@/lib/calc";
import { dst } from "@/lib/dst";
import { katyToIso, isoToKaty, safeUrl, slugify } from "@/lib/format";
import { slots } from "@/lib/hours";
import { prayerClock, prayerTimes } from "@/lib/prayer";
import { previous, span } from "@/lib/ranges";
import { channelOf, parseUa } from "@/lib/visit";
import { range } from "@/components/tools/events-calendar";
import { phoneSchema, urlSchema } from "@/lib/validate";

describe("Katy time", () => {
  it("handles winter, summer and clock-change days", () => {
    expect(katyToIso("2027-01-15T12:00")).toBe("2027-01-15T18:00:00.000Z");
    expect(katyToIso("2027-07-15T12:00")).toBe("2027-07-15T17:00:00.000Z");
    expect(katyToIso("2027-03-14T12:00")).toBe("2027-03-14T17:00:00.000Z");
    expect(isoToKaty("2027-03-20T17:00:00Z")).toBe("2027-03-20T12:00");
  });
  it("finds the next clock change", () => {
    expect(dst(new Date("2026-12-23T12:00:00Z"))).toEqual({ on: false, next: "2027-03-14" });
    expect(dst(new Date("2027-07-01T12:00:00Z"))).toEqual({ on: true, next: "2027-11-07" });
  });
});
describe("prayer times", () => {
  it("are in the right order and near known solar times for Katy", () => {
    const t = prayerTimes("2026-12-23"),
      l = Object.values(t).map(Number);
    expect(l).toEqual([...l].sort((a, b) => a - b));
    expect(prayerClock(t.dhuhr)).toMatch(/^12:2\d PM$/);
    expect(prayerClock(t.sunrise)).toMatch(/^7:1\d AM$/);
    expect(+prayerTimes("2026-12-23", "NorthAmerica", true).asr).toBeGreaterThan(+t.asr);
  });
});
describe("calculators", () => {
  it("fuel", () => {
    expect(fuelCost(100, 3, 25, false)?.cost).toBe(12);
    expect(fuelCost(100, 3, 25, true)?.cost).toBe(24);
    expect(fuelCost(0, 3, 25, true)).toBeNull();
  });
  it("straight line Katy to Houston is about 27 miles", () =>
    expect(straightLine({ lat: 29.7858, lng: -95.8245 }, { lat: 29.7604, lng: -95.3698 })).toBeCloseTo(27.3, 0));
});
describe("event filters", () => {
  it("weekend runs Friday to Sunday", () => {
    expect(range("This weekend", "2026-12-23")).toEqual(["2026-12-25", "2026-12-27"]);
    expect(range("This weekend", "2026-12-26")).toEqual(["2026-12-26", "2026-12-27"]);
    expect(range("This weekend", "2026-12-27")).toEqual(["2026-12-27", "2026-12-27"]);
  });
});
describe("report periods", () => {
  it("last month and the period before it", () => {
    const s = span("last-month", undefined, undefined, "2027-03-05");
    expect(s).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(previous(s)).toEqual({ from: "2027-01-04", to: "2027-01-31" });
  });
});
describe("CSV import", () => {
  it("reads common hours formats and rejects nonsense", () => {
    expect(parseHours("Mo-Fr 08:00-17:00; Sa closed")).toHaveLength(6);
    expect(parseHours("Mon-Fri 9am-5:30pm")?.[0]).toMatchObject({ day: 1, opens: "09:00", closes: "17:30" });
    expect(parseHours("24/7")).toHaveLength(7);
    expect(parseHours("whenever")).toBeNull();
  });
  it("matches headings", () =>
    expect(autoMap(["Company", "Zip Code", "Phone Number", "Junk"], ENTITIES.businesses.cols)).toEqual({
      Company: "business_name",
      "Zip Code": "zip_code",
      "Phone Number": "phone",
    }));
  it("validates rows and keeps them as drafts unless told otherwise", () => {
    const r = {
      business_name: "Test Co",
      category: "Plumbers",
      phone: "281.555.0142",
      zip_code: "77494-1234",
      status: "published",
    };
    expect(cleanRow("businesses", r, false).rec).toMatchObject({ status: "draft", phone: "(281) 555-0142" });
    expect(cleanRow("businesses", r, true).rec.status).toBe("published");
    expect(() => cleanRow("businesses", { ...r, phone: "123" }, false)).toThrow(/phone/);
    expect(() => cleanRow("businesses", { ...r, latitude: "40", longitude: "-74" }, false)).toThrow(/latitude/);
    expect(() => cleanRow("businesses", { ...r, website: "javascript:alert(1)" }, false)).toThrow(/website/);
    expect(() => cleanRow("businesses", { category: "x" }, false)).toThrow(/business_name/);
  });
  it("never exports a live formula", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("-95.82")).toBe("-95.82");
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
  });
});
describe("safety", () => {
  it("cleans HTML", () =>
    expect(cleanHtml('<h1>A</h1><script>x</script><a href="javascript:x" onclick="y">b</a>')).toBe(
      "<h2>A</h2><a>b</a>",
    ));
  it("rejects unsafe links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(urlSchema.safeParse("example.com").data).toBe("https://example.com/");
  });
  it("formats phones", () => {
    expect(phoneSchema.parse("+1 (281) 391-4800")).toBe("(281) 391-4800");
    expect(phoneSchema.safeParse("911").success).toBe(false);
  });
  it("makes slugs", () => expect(slugify("Basa’s Café & Grill")).toBe("basas-cafe-and-grill"));
});
describe("traffic sources", () => {
  it("sorts channels", () => {
    expect(channelOf("https://www.google.com/", "", "explorekatytx.com").channel).toBe("Organic search");
    expect(channelOf("https://l.facebook.com/x", "", "explorekatytx.com").channel).toBe("Social");
    expect(channelOf("https://explorekatytx.com/map/", "", "explorekatytx.com").channel).toBe("Direct");
    expect(channelOf("", "?utm_medium=email", "explorekatytx.com").channel).toBe("Email");
  });
  it("ignores bots", () => {
    expect(parseUa("Googlebot/2.1").bot).toBe(true);
    expect(
      parseUa("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile Safari/604.1"),
    ).toMatchObject({ bot: false, device: "Mobile", os: "iOS", browser: "Safari" });
  });
});
describe("hours", () => {
  it("a holiday replaces the weekly hours", () => {
    const base = { location_id: "", note: null };
    expect(
      slots(
        [
          { ...base, day: 5, date: null, opens: "09:00", closes: "17:00", is_closed: false },
          { ...base, day: null, date: "2026-12-25", opens: null, closes: null, is_closed: true },
        ],
        "2026-12-25",
        "2026-12-24",
      ),
    ).toEqual([]);
  });
});
describe("Spanish", () => {
  const w = JSON.parse(readFileSync("public/i18n/es.json", "utf8"));
  it("fills numbers, dates and repeated shapes", () => {
    expect(translate("24 places", w)).toBe("24 lugares");
    expect(translate(" Home ", w)).toBe(" Inicio ");
    expect(translate("July 4th", w)).toBe("4 de julio");
    expect(translate("Sat, Mar 20, 2027", w)).toBe("sáb, 20 de mar de 2027");
    expect(translate("Dentists in Katy, Texas", w)).toBe("Dentistas en Katy, Texas");
    expect(translate("Save Central Green Park", w)).toBe("Guardar Central Green Park");
  });
  it("leaves names and addresses alone", () => {
    for (const s of ["Basa's Mexican Grill", "901 Avenue C, Katy, TX 77493", "77494", ""])
      expect(translate(s, w)).toBeNull();
  });
  it("does not translate its own output again", () => {
    for (const v of Object.values(w) as string[]) {
      const again = translate(v, w);
      expect(again === null || again === v || translate(again, w) === null || translate(again, w) === again).toBe(true);
    }
  });
});
describe("cover photos", () => {
  it("keeps real pictures, leaves out Google and social links, and groups branches", () => {
    const row = (slug: string, image: string, source = "") => ({
      Name: slug,
      Page: `https://explorekatytx.com/business/${slug}/`,
      "Image URL": image,
      "Image source": source,
    });
    const { groups, out } = coverRows([
      row("a", "https://mt1.google.com/vt/lyrs=s&x=1&y=2&z=18"),
      row("b", "https://lh3.googleusercontent.com/p/x"),
      row("c", "https://scontent-sea5-2.cdninstagram.com/v/x.jpg"),
      row("d", "https://cdn.example.com/x.jpg", "https://www.shop.com/katy"),
      row("e", "https://cdn.example.com/x.jpg", "https://www.shop.com/katy-2"),
      row("f", "http://plain.example.com/x.jpg"),
      row("g", ""),
    ]);
    expect(out).toEqual({ google: 2, social: 1, none: 2 });
    expect(groups).toHaveLength(1);
    expect(groups[0].host).toBe("shop.com");
    expect(groups[0].items.map((x) => x.slug)).toEqual(["d", "e"]);
  });
  it("never downloads from inside addresses", async () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.1.1", "172.20.0.1", "100.64.1.1", "::1"])
      expect(isPublic(ip)).toBe(false);
    expect(isPublic("8.8.8.8")).toBe(true);
    for (const u of [
      "https://localhost/x",
      "https://127.0.0.1/x",
      "http://example.com/x",
      "https://a.b:8443/x",
      "https://[::1]/",
    ])
      await expect(fetchImage(u)).rejects.toThrow();
  });
});
describe("Google place names", () => {
  it("accepts the same business and refuses its neighbors", () => {
    for (const [a, b] of [
      ["1463 Auto Repair LLC", "1463 Auto Repair"],
      ["Abuelo's Mexican Restaurant", "Abuelo\u2019s Mexican Restaurant"],
      ["Buc-ee's", "Buc-ee's"],
      ["Starbucks", "Starbucks Coffee Company"],
    ])
      expect(sameName(a, b), a).toBe(true);
    for (const [a, b] of [
      ["1463 Auto Repair LLC", "Katy Auto Repair"],
      ["Katy Dental", "Katy Nails"],
      ["Subway", "Starbucks"],
      ["Walmart", "Walmart Vision Center Eye Doctor"],
      ["Katy", "Katy"],
    ])
      expect(sameName(a, b), a).toBe(false);
  });
});
