import { Head } from "@/components/dash/kit";
import { LinkCheck, LinkSettings } from "@/components/dash/links-admin";
import { requireAdmin } from "@/lib/auth";
import { LINK_DEFAULTS } from "@/lib/autolink";
import { getSettings } from "@/lib/data";
export const metadata = { title: "Internal links" };
export default async function P() {
  await requireAdmin();
  return (
    <>
      <Head
        title="Internal links"
        sub="The website links its own pages by itself. New businesses, guides, schools and pages join without any work."
      />
      <div className="max-w-5xl space-y-5">
        <LinkCheck />
        <LinkSettings s={{ ...LINK_DEFAULTS, ...(await getSettings()).links }} />
      </div>
    </>
  );
}
