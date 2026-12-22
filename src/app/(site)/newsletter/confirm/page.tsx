import { PageHead } from "@/components/site/bits";
import { NewsletterStep } from "@/components/site/newsletter";
export const metadata = {
  title: "Confirm your subscription",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function P({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  return (
    <>
      <PageHead
        crumbs={[{ label: "Newsletter", href: "/newsletter/" }]}
        h1="Confirm your subscription"
        intro="One more step. Press the button to start getting our newsletter."
      />
      <div className="wrap py-10">
        <NewsletterStep kind="confirm" t={t} />
      </div>
    </>
  );
}
