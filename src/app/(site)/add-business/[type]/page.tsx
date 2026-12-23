import { notFound } from "next/navigation";
import { Crumbs, Empty } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { ListingForm } from "@/components/site/listing-form";
import { getCounts, getSettings } from "@/lib/data";
import { TYPES, inType } from "@/lib/listing-types";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => TYPES.map((t) => ({ type: t.k }));
type Props = { params: Promise<{ type: string }> };
export async function generateMetadata({ params }: Props) {
  const k = (await params).type,
    t = TYPES.find((x) => x.k === k);
  return meta({
    title: `${t?.h1 ?? "Add your business"} for Free in Katy, TX`,
    description: `${t?.h1 ?? "Add your business"} on Explore Katy TX for free. ${t?.text ?? ""}`,
    path: `/add-business/${k}/`,
    noindex: true,
  });
}
export default async function P({ params }: Props) {
  const k = (await params).type,
    t = TYPES.find((x) => x.k === k);
  if (!t) notFound();
  const [cats, s] = await Promise.all([getCounts(), getSettings()]);
  return (
    <div className="wrap py-6 sm:py-8">
      <Crumbs
        items={[
          { label: "Add your business", href: "/add-business/" },
          { label: t.name, href: `/add-business/${k}/` },
        ]}
      />
      <div className="mt-5 flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#FDECEA] text-primary">
          <Icon name={t.icon} className="size-7" />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t.h1}</h1>
          <p className="mt-1 text-muted-foreground">About four minutes. Your draft saves on this device.</p>
        </div>
      </div>
      {s.rules.business_submissions_open ? (
        <ListingForm
          type={t}
          cats={cats
            .filter((c) => inType(t, c))
            .map((c) => ({ id: c.id, name: c.name.replace(" in Katy, Texas", "") }))
            .sort((a, b) => a.name.localeCompare(b.name))}
        />
      ) : (
        <div className="mt-8">
          <Empty title="Submissions are closed for now">Please check back later.</Empty>
        </div>
      )}
    </div>
  );
}
