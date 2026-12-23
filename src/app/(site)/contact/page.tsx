import Link from "next/link";
import { Band } from "@/components/site/band";
import { ContactForm } from "@/components/site/contact-form";
import { Icon } from "@/components/site/icon";
import { getPage, getSettings } from "@/lib/data";
import { JsonLd, meta, webPage } from "@/lib/seo";
export const revalidate = 3600;
export async function generateMetadata() {
  const p = await getPage("/contact/");
  return meta({
    title: p?.seo_title ?? "Contact Explore Katy TX",
    description: p?.meta_description ?? "Contact Explore Katy TX with a question, correction or suggestion.",
    path: "/contact/",
  });
}
const WAYS = [
  [
    "Pencil",
    "Something is wrong on a page",
    "Tell us which page and what is right.",
    "/report-a-problem/",
    "Report a mistake",
  ],
  [
    "Store",
    "You run a business in Katy",
    "Add it free, or claim the listing we already have.",
    "/add-business/",
    "Add your business",
  ],
  ["Megaphone", "You want to advertise", "See the plans and prices.", "/advertise-with-us/", "Advertise with us"],
  ["CalendarDays", "You are holding an event", "Put it on the Katy calendar.", "/submit-event/", "Submit an event"],
];
const FAQ = [
  [
    "How do I add my business?",
    "Use the Add your business form. It takes about four minutes, and we review each listing before it goes live.",
  ],
  ["Is the site free to use?", "Yes. You can look things up without an account, and a basic listing costs nothing."],
  [
    "Can you pass a message to a business?",
    "No. Call the business, or use the message button on its page if the owner has claimed it.",
  ],
  [
    "Are you the City of Katy?",
    "No. We are independent. For water bills, permits or city records, contact the city directly.",
  ],
];
export default async function P() {
  const [p, s] = await Promise.all([getPage("/contact/"), getSettings()]),
    { contact_email: email, phone } = s.site;
  return (
    <>
      <JsonLd data={webPage({ type: "ContactPage", name: "Contact Explore Katy TX", path: "/contact/" })} />
      <Band crumbs={[{ label: "Contact", href: "/contact/" }]}>
        <h1 className="mt-5 text-4xl font-extrabold !text-white sm:text-5xl">{p?.h1 ?? "Contact Us"}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-8">
          {p?.intro ?? "Send us a question or suggestion. To contact a business, use the button on its page."}
        </p>
      </Band>
      <div className="wrap">
        <div className="grid gap-12 py-14 lg:grid-cols-[1fr_1.15fr]">
          <section aria-labelledby="ways">
            <h2 id="ways" className="text-2xl font-extrabold sm:text-3xl">
              Ways to reach us
            </h2>
            <ul className="mt-6 space-y-4">
              {email && (
                <li className="panel flex gap-4 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-white">
                    <Icon name="Mail" className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold">Email us</h3>
                    <a
                      href={`mailto:${email}`}
                      className="inline-block py-1 font-semibold break-all text-primary underline underline-offset-2"
                    >
                      {email}
                    </a>
                  </div>
                </li>
              )}
              {phone && (
                <li className="panel flex gap-4 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-white">
                    <Icon name="Phone" className="size-6" />
                  </span>
                  <div>
                    <h3 className="font-bold">Call us</h3>
                    <a
                      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                      className="inline-block py-1 font-semibold text-primary underline underline-offset-2"
                    >
                      {phone}
                    </a>
                  </div>
                </li>
              )}
              {WAYS.map(([icon, t, d, href, l]) => (
                <li key={href} className="flex gap-4 px-5 py-2">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#FDECEA] text-primary">
                    <Icon name={icon} className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-bold">{t}</h3>
                    <p className="leading-6">{d}</p>
                    <Link
                      href={href}
                      className="inline-block py-1 font-semibold text-primary underline underline-offset-2"
                    >
                      {l}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="form">
            <h2 id="form" className="mb-6 text-2xl font-extrabold sm:text-3xl">
              Send a message
            </h2>
            <ContactForm />
          </section>
        </div>
        <section className="border-t border-border py-14" aria-labelledby="faq">
          <h2 id="faq" className="text-center text-2xl font-extrabold sm:text-3xl">
            Common questions
          </h2>
          <dl className="mt-8 grid gap-5 md:grid-cols-2">
            {FAQ.map(([q, a]) => (
              <div key={q} className="panel p-6">
                <dt className="text-lg font-bold text-navy">{q}</dt>
                <dd className="mt-2 leading-7">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-2xl bg-primary px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-extrabold !text-white sm:text-3xl">Know a place we are missing?</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg leading-7">
            Help your neighbors find it. Anyone can suggest a business.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/add-business/" className="btn !min-h-12 bg-white !px-6 text-navy hover:bg-[#FFEFD2]">
              Suggest a business
            </Link>
            <Link href="/directory/" className="btn !min-h-12 border border-white !px-6 text-white hover:bg-[#A81019]">
              Browse the directory
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
