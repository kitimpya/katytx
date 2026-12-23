import { AskForm } from "@/components/site/ask-form";
import { BadgeKit } from "@/components/site/badge-kit";
import { PageHead } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { AWARDS, OPEN, COLORS } from "@/lib/badges";
import { SITE } from "@/lib/env";
import { meta } from "@/lib/seo";
export const metadata = meta({
  title: "Free Website Badges for Katy, TX Businesses | Explore Katy TX",
  description:
    "Free badges for your website that link to your Explore Katy TX listing. Pick a design and color, copy the code and paste it into your site.",
  path: "/badge/",
});
const STEPS = [
  ["Find your business", "The badge then opens your own listing."],
  ["Copy the code", "Pick the color that suits your site."],
  ["Paste it in", "Footers, contact pages and about pages work well."],
];
export default function P() {
  return (
    <>
      <PageHead
        crumbs={[{ label: "Website badges", href: "/badge/" }]}
        h1="Website badges for Katy businesses"
        intro={`Show customers where to find your hours, map and reviews. ${OPEN.length} free designs in ${COLORS.length} colors.`}
      />
      <div className="wrap">
        <ol className="grid gap-4 py-8 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">
                {i + 1}
              </span>
              <span>
                <strong className="block text-navy">{t}</strong>
                <span className="text-sm leading-6">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <section aria-labelledby="choose">
          <h2 id="choose" className="mb-4 text-3xl font-extrabold">
            Choose your badge
          </h2>
          <BadgeKit site={SITE} />
        </section>
        <section className="mt-14 border-t border-border pt-12" aria-labelledby="awards">
          <h2 id="awards" className="text-3xl font-extrabold">
            Badges we award
          </h2>
          <p className="mt-2 max-w-2xl leading-7">
            We check each one before giving it. An awarded badge also shows on your listing, and its code appears above
            when you find your business.
          </p>
          <ul className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2">
            {AWARDS.map((a) => (
              <li key={a.k} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white">
                  <Icon name={a.icon} className="size-6" />
                </span>
                <span>
                  <strong className="block text-lg text-navy">{a.l}</strong>
                  <span className="leading-7">{a.rule}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-14 grid gap-10 border-t border-border pt-12 lg:grid-cols-[1fr_1.4fr]" id="request">
          <div>
            <h2 className="text-3xl font-extrabold">Ask for a badge</h2>
            <p className="mt-3 leading-7">Think your business qualifies? Tell us which badge and why.</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-7">
              <li>Asking is free, and so is using a badge.</li>
              <li>Adding a badge to your site does not change your place in our lists or your rating.</li>
              <li>A badge is not a license, a guarantee or an endorsement by the City of Katy.</li>
              <li>We remove a badge when the business no longer meets the rule.</li>
            </ul>
          </div>
          <AskForm
            topic="Badge request"
            label="Which badge?"
            submit="Send request"
            options={AWARDS.filter((a) => a.k !== "featured").map((a) => ({ value: a.l, label: a.l }))}
          />
        </section>
      </div>
    </>
  );
}
