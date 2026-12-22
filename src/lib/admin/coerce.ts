import sanitize from "sanitize-html";
import { katyToIso, slugify } from "@/lib/format";
import { emailOpt, phoneSchema, urlSchema } from "@/lib/validate";
import type { Resource } from "./resources";
export const cleanHtml = (h: string) =>
  sanitize(h, {
    allowedTags: [
      "h2",
      "h3",
      "h4",
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "a",
      "ul",
      "ol",
      "li",
      "blockquote",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "img",
      "hr",
      "code",
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
      img: ["src", "alt", "width", "height"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      h1: "h2",
      a: (t, a) => ({ tagName: t, attribs: { ...a, ...(a.target ? { rel: "noopener" } : {}) } }),
    },
  });
/** Turns submitted form values into safe database values and lists every problem. */
export function coerce(r: Resource, v: Record<string, unknown>) {
  const out: Record<string, unknown> = {},
    errors: Record<string, string> = {},
    bad = (k: string, m: string) => {
      errors[k] = m;
    };
  for (const f of r.fields) {
    if (!(f.name in v) || f.name === "dates") continue;
    const x = v[f.name],
      s = typeof x === "string" ? x.trim() : x;
    let y: unknown = s === "" || s == null ? null : s;
    if (f.type === "bool") y = x === true || x === "true";
    else if (f.type === "tags" || f.type === "multi") {
      y = (Array.isArray(x) ? x : String(x ?? "").split(",")).map((q) => String(q).trim()).filter(Boolean);
      if (f.name === "days") y = (y as string[]).map(Number);
    } else if (f.type === "faqs")
      y = (Array.isArray(x) ? x : [])
        .map((q) => ({
          q: String(q.q ?? "")
            .trim()
            .slice(0, 300),
          a: String(q.a ?? "")
            .trim()
            .slice(0, 3000),
        }))
        .filter((q) => q.q && q.a);
    else if (f.type === "sources") {
      y = (Array.isArray(x) ? x : [])
        .filter((q) => q.title || q.url)
        .map((q) => ({
          title: String(q.title ?? "")
            .trim()
            .slice(0, 200),
          url: String(q.url ?? "").trim(),
        }));
      if ((y as { url: string; title: string }[]).some((q) => !/^https?:\/\/\S+\.\S+/.test(q.url) || !q.title))
        bad(f.name, "Every source needs a title and a web address.");
    } else if (f.type === "json") {
      try {
        y = typeof x === "string" ? JSON.parse(x || "{}") : (x ?? {});
      } catch {
        bad(f.name, "This is not valid JSON.");
      }
    } else if (y != null) {
      if (f.type === "number" || f.name === "price_range") {
        y = Number(String(s).replace(/,/g, ""));
        if (!Number.isFinite(y)) bad(f.name, "Enter a number.");
        else if (f.min != null && ((y as number) < f.min || (y as number) > f.max!))
          bad(f.name, `Enter a number from ${f.min} to ${f.max}.`);
      } else if (f.type === "url") {
        const p = urlSchema.safeParse(s);
        if (p.success) y = p.data;
        else bad(f.name, p.error.issues[0].message);
      } else if (f.type === "phone") {
        const p = phoneSchema.safeParse(s);
        if (p.success) y = p.data;
        else bad(f.name, p.error.issues[0].message);
      } else if (/email/.test(f.name)) {
        const p = emailOpt.safeParse(s);
        if (p.success) y = p.data;
        else bad(f.name, p.error.issues[0].message);
      } else if (f.type === "zip" && !/^\d{5}$/.test(String(s))) bad(f.name, "Enter a 5-digit ZIP code.");
      else if (f.type === "html") y = cleanHtml(String(x));
      else if (f.type === "slug") y = slugify(String(s));
      else if (f.type === "datetime")
        y = /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(String(s))
          ? katyToIso(String(s).slice(0, 16))
          : (bad(f.name, "Enter a date and time."), null);
      else if (f.type === "date" && !/^\d{4}-\d\d-\d\d$/.test(String(s))) bad(f.name, "Enter a date.");
      else if (f.type === "select" && f.options && !f.options.some(([k]) => k === String(s)))
        bad(f.name, "Choose an option from the list.");
      else if (f.type === "image" && !/^(https?:\/\/|\/)/.test(String(s)))
        bad(f.name, "Upload an image or enter its address.");
      if (f.name === "path" && !/^\/([a-z0-9-]+\/)*$/.test(String(s)))
        bad("path", "Use lowercase letters, numbers and hyphens, with a slash at both ends.");
    }
    if (f.required && (y == null || (Array.isArray(y) && !y.length))) bad(f.name, `${f.label} is required.`);
    out[f.name] = y;
  }
  return { out, errors };
}
