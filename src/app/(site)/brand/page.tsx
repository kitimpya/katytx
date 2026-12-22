import { Download } from "lucide-react";
import Link from "next/link";
import { PageHead } from "@/components/site/bits";
import { Swatch } from "@/components/site/brand-kit";
import { getCounts } from "@/lib/data";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({
  title: "Explore Katy TX Brand – Logo, Colors and Map Icons",
  description:
    "Download the Explore Katy TX logo as PNG or SVG, copy our colors, and see how to use the name, logo and map icons.",
  path: "/brand/",
});
const LOGOS = [
  { f: "logo", t: "Main logo", d: "For white and light backgrounds.", bg: "bg-white", w: "w-72" },
  { f: "logo-light", t: "Light logo", d: "For black and dark backgrounds.", bg: "bg-navy", w: "w-72" },
  { f: "wide", t: "Wide logo", d: "For website headers and other narrow spaces.", bg: "bg-white", w: "w-72" },
  { f: "mark", t: "Map mark", d: "For small spaces where the name is already clear.", bg: "bg-white", w: "w-36" },
  {
    f: "app-icon",
    t: "App icon",
    d: "For profile pictures. Apps round the corners for you.",
    bg: "bg-[#EFEBE2]",
    w: "w-36",
  },
  { f: "logo-black", t: "One-color logo", d: "For stamps, receipts and engraving.", bg: "bg-white", w: "w-72" },
  { f: "logo-white", t: "White logo", d: "For one-color print on a dark or red surface.", bg: "bg-primary", w: "w-72" },
];
export default async function P() {
  const cats = (await getCounts()).filter((c) => ["restaurants", "directory", "shopping"].includes(c.section));
  return (
    <>
      <PageHead
        crumbs={[{ label: "Brand", href: "/brand/" }]}
        h1="Our logo, colors and icons"
        intro="Use these when you write about Explore Katy TX, link to us or share your listing."
      >
        <a href="/brand/explore-katy-brand.zip" download className="btn btn-primary mt-6 !min-h-12 !px-6 !text-base">
          <Download className="size-5" aria-hidden />
          Download everything
        </a>
      </PageHead>
      <div className="wrap">
        <section className="py-12">
          <h2 className="text-3xl font-extrabold">Logo</h2>
          <p className="mt-2 max-w-2xl leading-7">
            Use PNG for documents, posts and messages. Use SVG for print and websites, because it stays sharp at any
            size.
          </p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LOGOS.map((x, i) => (
              <li key={x.f} className={`panel overflow-hidden ${i === 0 ? "sm:col-span-2 lg:col-span-3" : ""}`}>
                <div
                  className={`grid place-items-center border-b border-border p-8 ${x.bg} ${i === 0 ? "h-64 sm:h-[26rem]" : "h-52"}`}
                >
                  <img
                    src={`/brand/explore-katy-${x.f}.svg`}
                    alt={`Explore Katy, TX: ${x.t}`}
                    loading={i > 2 ? "lazy" : undefined}
                    className={`max-h-full ${i === 0 ? "w-full max-w-3xl" : x.w} object-contain ${x.f === "app-icon" ? "rounded-[22%]" : ""}`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <h3 className="font-bold">{x.t}</h3>
                    <p className="text-sm text-muted-foreground">{x.d}</p>
                  </div>
                  <p className="flex gap-2">
                    {["png", "svg"].map((e) => (
                      <a
                        key={e}
                        download
                        href={`/brand/explore-katy-${x.f}.${e}`}
                        className="btn btn-outline !px-3 uppercase"
                        aria-label={`${x.t}, ${e.toUpperCase()} file`}
                      >
                        <Download className="size-4" aria-hidden />
                        {e}
                      </a>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="border-t border-border py-12">
          <h2 className="text-3xl font-extrabold">Colors</h2>
          <p className="mt-2">Press a color to copy its code.</p>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Swatch name="Katy red" hex="#FA2C34" use="The logo and large shapes" />
            <Swatch name="Deep red" hex="#CF1820" use="Buttons, links and small text" dark />
            <Swatch name="Ink" hex="#17171A" use="Headings and dark panels" dark />
            <Swatch name="Cream" hex="#FFF9EC" use="Warm backgrounds" />
            <Swatch name="White" hex="#FFFFFF" use="Cards and pages" />
          </div>
        </section>
        <section className="grid gap-10 border-t border-border py-12 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">Name and type</h2>
            <p className="mt-3 leading-7">
              Write <strong translate="no">Explore Katy TX</strong> in a sentence. The comma in “Katy, TX” appears only
              in the logo. Our website is <strong translate="no">explorekatytx.com</strong>.
            </p>
            <p className="mt-3 leading-7">
              Our typeface is Plus Jakarta Sans. It is free on Google Fonts. The lettering in the logo is a drawing, so
              please do not retype it.
            </p>
            <p className="mt-6 text-6xl font-extrabold text-navy" translate="no" aria-hidden>
              Aa Bb 123
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-extrabold">Using the logo</h2>
            <ul className="mt-3 list-disc space-y-2.5 pl-5 leading-7">
              <li>Leave clear space around it, about as wide as the black pin.</li>
              <li>Keep the main logo at least 120 pixels or 30 mm wide. Use the map mark below that.</li>
              <li>Do not stretch, tilt, recolor or redraw it.</li>
              <li>Do not place the red logo on a red or busy background. Use the white logo.</li>
              <li>Do not use it as your own logo, or in a way that suggests we own or recommend your business.</li>
              <li>We are independent. Do not use it to represent the City of Katy.</li>
            </ul>
          </div>
        </section>
        <section className="border-t border-border py-12">
          <h2 className="text-3xl font-extrabold">Map icons</h2>
          <p className="mt-2 max-w-2xl leading-7">
            Every business category has its own icon on our maps. Restaurants are red, shops are purple and services are
            black.
          </p>
          <ul className="mt-6 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 lg:grid-cols-8">
            {cats.map((c) => (
              <li key={c.section + c.slug}>
                <Link
                  href={c.path}
                  className="flex flex-col items-center gap-2 text-center text-sm leading-tight hover:underline"
                >
                  <img src={`/map-icons/${c.section}-${c.slug}.svg`} alt="" width={42} height={51} loading="lazy" />
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="border-t border-border py-12">
          <h2 className="text-3xl font-extrabold">Need something else?</h2>
          <p className="mt-2 max-w-xl leading-7">Tell us what you are making and we will send the right file.</p>
          <Link href="/contact/" className="btn btn-primary mt-5">
            Contact us
          </Link>
        </section>
      </div>
    </>
  );
}
