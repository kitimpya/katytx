import { PageHead } from "@/components/site/bits";
import { NewsletterForm } from "@/components/site/newsletter";
import { meta } from "@/lib/seo";
export const metadata = meta({
  title: "Explore Katy Newsletter – Events and New Places in Katy, TX",
  description:
    "Get Katy, Texas events, new restaurants and local guides by email. Free, and you can unsubscribe any time.",
  path: "/newsletter/",
});
export default function P() {
  return (
    <>
      <PageHead
        crumbs={[{ label: "Newsletter", href: "/newsletter/" }]}
        h1="The Explore Katy newsletter"
        intro="Events, new restaurants and local guides, sent to your email."
      />
      <div className="wrap py-10">
        <div className="max-w-xl">
          <NewsletterForm />
        </div>
      </div>
    </>
  );
}
