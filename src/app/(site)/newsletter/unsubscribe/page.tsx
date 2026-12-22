import { PageHead } from "@/components/site/bits";
import { NewsletterStep } from "@/components/site/newsletter";
export const metadata = {
  title: "Unsubscribe from our newsletter",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function P({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  return (
    <>
      <PageHead
        crumbs={[{ label: "Newsletter", href: "/newsletter/" }]}
        h1="Unsubscribe from our newsletter"
        intro="Press the button and we will stop emailing you."
      />
      <div className="wrap py-10">
        <NewsletterStep kind="unsubscribe" t={t} />
      </div>
    </>
  );
}
