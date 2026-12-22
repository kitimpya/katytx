import { notFound } from "next/navigation";
import {
  ArticlePage,
  AttractionPage,
  EventPage,
  HoodPage,
  JobPage,
  SchoolPage,
  ZipPage,
} from "@/components/pages/entities";
import { Html, PageHead, Faqs, Sources } from "@/components/site/bits";
import { Template } from "@/components/pages/templates";
import { RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export default async function P({ params }: { params: Promise<{ resource: string; id: string }> }) {
  await requireAdmin();
  const { resource, id } = await params,
    r = Object.hasOwn(RESOURCES, resource) ? RESOURCES[resource] : null;
  if (!r || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await (
    await userDb()
  )
    .from(r.table)
    .select(r.key === "events" ? "*,event_occurrences(*)" : "*")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const d = data as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const body =
    r.key === "articles" ? (
      <ArticlePage a={d} />
    ) : r.key === "attractions" ? (
      <AttractionPage a={d} />
    ) : r.key === "events" ? (
      <EventPage e={d} />
    ) : r.key === "neighborhoods" ? (
      <HoodPage h={d} />
    ) : r.key === "jobs" ? (
      <JobPage j={d} />
    ) : r.key === "schools" ? (
      <SchoolPage s={d} />
    ) : r.key === "zip-codes" ? (
      <ZipPage z={d} />
    ) : r.key === "pages" ? (
      <>
        <PageHead crumbs={[{ label: d.h1, href: d.path }]} h1={d.h1} intro={d.intro} />
        <div className="wrap pt-8">
          <Template p={d} />
          <Html html={d.body_html} />
          <Faqs items={d.faqs} />
          <Sources items={d.sources} />
        </div>
      </>
    ) : (
      <>
        <PageHead crumbs={[{ label: d.name, href: "/" }]} h1={d.name} intro={d.summary} />
        <div className="wrap pt-8">
          <p className="whitespace-pre-line">{d.description}</p>
          <Html html={d.body_html} />
          <Faqs items={d.faqs} />
        </div>
      </>
    );
  return (
    <div className="-mx-4 -my-7 pb-16 sm:-mx-7">
      <p className="bg-[#FFF1D0] px-7 py-2 text-sm font-semibold text-[#6B4700]">
        Preview. Visitors cannot see this until it is published.
      </p>
      {body}
    </div>
  );
}
