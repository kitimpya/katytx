import { describe, expect, it } from "vitest";
import { makeLinker, ring, spread } from "@/lib/autolink";
import { readLinks } from "@/lib/read-links";
const L = makeLinker([
  { path: "/water/", phrases: ["water bill"] },
  { path: "/hood/", phrases: ["Cinco Ranch"], name: true },
  { path: "/pool/", phrases: ["Cinco Ranch Water Park"], name: true },
  { path: "/buc/", phrases: ["Buc-ee's"] },
  { path: "/zip/", phrases: ["77494"] },
  { path: "/health/", phrases: ["Doctors & Clinics"] },
]);
describe("automatic links", () => {
  const a = (p: string, t: string) => `<a href="${p}" data-auto="">${t}</a>`;
  it("links the first mention only, with the words as written", () =>
    expect(L("/x/", 5).html("<p>Pay your Water Bill. The water bill is due.</p>")).toBe(
      `<p>Pay your ${a("/water/", "Water Bill")}. The water bill is due.</p>`,
    ));
  it("leaves headings, links, tags and its own page alone", () => {
    const h = `<h2>Water bill</h2><a href="/y/">water bill</a><img alt="water bill">`;
    expect(L("/x/", 5).html(h)).toBe(h);
    expect(L("/water/", 5).html("water bill")).toBe("water bill");
    expect(L("/x/", 5).html(`water bill <a href="/water/">here</a>`)).toBe(`water bill <a href="/water/">here</a>`);
  });
  it("prefers the longest name and skips names inside other names", () => {
    expect(L("/x/", 5).html("Cinco Ranch Water Park")).toBe(a("/pool/", "Cinco Ranch Water Park"));
    expect(L("/x/", 5).html("Cinco Ranch High School")).toBe("Cinco Ranch High School");
    expect(L("/x/", 5).html("cinco ranch")).toBe("cinco ranch");
    expect(L("/x/", 5).html("Is it in Cinco Ranch?")).toContain(a("/hood/", "Cinco Ranch"));
  });
  it("handles apostrophes, ampersands and numbers", () => {
    expect(L("/x/", 5).html("Buc-ee’s")).toBe(a("/buc/", "Buc-ee’s"));
    expect(L("/x/", 5).text("Doctors & Clinics")).toBe(a("/health/", "Doctors &amp; Clinics"));
    expect(L("/x/", 5).html("$77494 and 77494-1234 and 177494")).toBe("$77494 and 77494-1234 and 177494");
  });
  it("shares the limit between texts and makes plain text safe", () => {
    const p = L("/x/", 1);
    expect(p.html("water bill")).toContain("<a");
    expect(p.html("77494")).toBe("77494");
    expect(L("/x/", 5).text("<script>alert(1)</script>")).not.toContain("<script");
  });
  it("respects blocked words", () =>
    expect(
      makeLinker([{ path: "/water/", phrases: ["water bill"] }], ["Water bill"])("/x/", 5).html("water bill"),
    ).toBe("water bill"));
});
describe("fair shares", () => {
  it("gives every item in a circle the same number of links", () => {
    const l = [..."abcdef"],
      n: Record<string, number> = {};
    l.forEach((x) => ring(l, (y) => y === x, 2).forEach((y) => (n[y] = (n[y] ?? 0) + 1)));
    expect(n).toEqual({ a: 2, b: 2, c: 2, d: 2, e: 2, f: 2 });
    expect(ring(l, () => false, 3)).toEqual(["a", "b", "c"]);
    expect(new Set(spread(l, "/x/", 4)).size).toBe(4);
    expect(spread(l, "/x/", 4)).toEqual(spread(l, "/x/", 4));
  });
});
it("reads the links of a page", () =>
  expect(
    readLinks(
      `<nav><a href="/menu/">Menu</a></nav><main><h1>A &amp; B</h1><a href="/a/">See all</a><a href="/me/">x</a></main>`,
      "/me/",
    ),
  ).toEqual({ title: "A & B", out: ["/a/"], auto: 0, vague: ["See all"] }));
