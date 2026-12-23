import { z } from "zod";
const t = (n: number) => z.string().trim().max(n),
  opt = (n: number) =>
    t(n)
      .optional()
      .transform((v) => v || null);
export const phoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((v, c) => {
    if (!v) return null;
    const d = v.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    if (d.length !== 10) {
      c.addIssue({ code: "custom", message: "Enter a 10-digit US phone number." });
      return z.NEVER;
    }
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  });
export const urlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v, c) => {
    if (!v) return null;
    const u = /^https?:\/\//i.test(v) ? v : "https://" + v;
    try {
      const x = new URL(u);
      if (!/^https?:$/.test(x.protocol) || !x.hostname.includes(".")) throw 0;
      return x.href;
    } catch {
      c.addIssue({ code: "custom", message: "Enter a web address such as https://example.com." });
      return z.NEVER;
    }
  });
export const emailOpt = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v, c) => {
    if (!v) return null;
    if (!z.email().safeParse(v).success) {
      c.addIssue({ code: "custom", message: "Enter a valid email address." });
      return z.NEVER;
    }
    return v.toLowerCase();
  });
export const zipSchema = z
  .string()
  .trim()
  .optional()
  .transform((v, c) => {
    if (!v) return null;
    if (!/^\d{5}$/.test(v)) {
      c.addIssue({ code: "custom", message: "Enter a 5-digit ZIP code." });
      return z.NEVER;
    }
    return v;
  });
const need = (l: string, n = 160) => t(n).min(2, `Enter ${l}.`);
export const contactSchema = z.object({
  name: need("your name", 120),
  email: z.email("Enter a valid email address."),
  message: t(4000).min(10, "Write at least 10 characters."),
});
export const reportSchema = z.object({
  page_url: t(300).optional(),
  email: emailOpt,
  message: t(4000).min(10, "Tell us what is wrong and what is right."),
});
export const businessSchema = z.object({
  name: need("the business name"),
  category: z.uuid("Choose a category."),
  summary: opt(400),
  address: need("the street address", 200),
  city: t(80).min(2, "Enter a city."),
  zip_code: zipSchema.refine((v) => v, "Enter a ZIP code."),
  phone: phoneSchema,
  email: emailOpt,
  website: urlSchema,
  opening_status: z.enum(["open", "newly_opened", "coming_soon"]),
  description: opt(3000),
  facebook: urlSchema,
  instagram: urlSchema,
  more: z.array(z.uuid()).max(4).optional(),
  services: z.array(t(80).min(1)).max(24).optional(),
  hours: z
    .array(
      z.object({
        day: z.number().int().min(0).max(6),
        opens: z.string().regex(/^\d\d:\d\d$/),
        closes: z.string().regex(/^\d\d:\d\d$/),
        is_closed: z.boolean(),
      }),
    )
    .max(7)
    .optional(),
  role: opt(60),
  person: opt(120),
});
export const eventSchema = z
  .object({
    title: need("the event name"),
    category: z.string(),
    summary: t(400).min(20, "Describe the event in at least 20 characters."),
    venue: need("the place"),
    address: need("the street address", 200),
    zip_code: zipSchema,
    starts: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d/, "Choose a start date and time."),
    ends: z.string().optional(),
    is_free: z.coerce.boolean().optional(),
    price_info: opt(120),
    organizer: opt(160),
    website: urlSchema,
  })
  .refine((v) => !v.ends || v.ends >= v.starts, { path: ["ends"], message: "The end must be after the start." });
export const inquirySchema = z.object({
  name: need("your name", 120),
  email: z.email("Enter a valid email address."),
  phone: phoneSchema,
  message: t(4000).min(10, "Write at least 10 characters."),
});
export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5),
  title: opt(120),
  body: t(4000).min(20, "Write at least 20 characters about your visit."),
});
export const passwordSchema = z.string().min(10, "Use at least 10 characters.").max(200);
export type Result = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  matches?: { name: string; slug: string; address: string | null }[];
  id?: string;
};
export const issues = (e: z.ZodError): Result => ({
  ok: false,
  message: "Check the highlighted fields.",
  errors: Object.fromEntries(e.issues.map((i) => [i.path.join("."), i.message]).reverse()),
});
