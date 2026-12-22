import type { Metadata } from "next";
import { Shell } from "@/components/dash/shell";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin(),
    db = await userDb(),
    [{ data: o }, { count: unread }] = await Promise.all([
      db.rpc("admin_overview"),
      db.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", me.id).is("read_at", null),
    ]);
  const n = (o ?? {}) as Record<string, number>,
    i = (label: string, icon: string, key: string, badge?: number) => ({ href: `/admin/${key}/`, label, icon, badge });
  const parts: [string, number][] = [
      ["/admin/businesses/?status=pending", n.pending_businesses ?? 0],
      ["/admin/reviews/", (n.pending_reviews ?? 0) + (n.pending_replies ?? 0)],
      ["/admin/claims/", n.pending_claims ?? 0],
      ["/admin/submissions/", n.pending_submissions ?? 0],
    ],
    waiting = parts.reduce((a, [, x]) => a + x, 0),
    todo = parts.find(([, x]) => x)?.[0] ?? "/admin/submissions/";
  return (
    <Shell
      title={me.roles.includes("super_admin") ? "Super administrator" : "Administrator"}
      name={me.name}
      avatar={me.avatar}
      unread={unread ?? 0}
      search={{ action: "/admin/businesses/", placeholder: "Search businesses" }}
      cta={{ href: "/admin/businesses/new/", label: "Add business" }}
      assist={
        waiting
          ? {
              title: "Waiting for you",
              text: `${waiting} ${waiting === 1 ? "item needs" : "items need"} your decision.`,
              href: todo,
              action: "Review now",
            }
          : {
              title: "All caught up",
              text: "Nothing is waiting for approval. Good time to add photos.",
              href: "/admin/businesses/",
              action: "Open listings",
            }
      }
      switches={[
        { href: "/", label: "View website" },
        ...(me.roles.includes("business_owner") ? [{ href: "/dashboard/business/", label: "My businesses" }] : []),
      ]}
      items={[
        { href: "/admin/", label: "Dashboard", icon: "LayoutDashboard", exact: true },
        i("Analytics", "ChartColumn", "analytics"),
        i("Businesses", "Store", "businesses", n.pending_businesses),
        i("Categories", "Tags", "categories"),
        i("Neighborhoods", "House", "neighborhoods"),
        i("ZIP Codes", "MapPin", "zip-codes"),
        i("Attractions", "FerrisWheel", "attractions"),
        i("Restaurants", "UtensilsCrossed", "restaurants"),
        i("Schools", "GraduationCap", "schools"),
        i("Events", "CalendarDays", "events"),
        i("Jobs", "Briefcase", "jobs"),
        i("Employers", "Building2", "employers"),
        i("Deals", "BadgePercent", "deals"),
        i("New Businesses", "Sparkles", "new-businesses"),
        i("Articles and Guides", "Newspaper", "articles"),
        i("Pages", "FileText", "pages"),
        i("Media Library", "Images", "media"),
        i("Reviews", "Star", "reviews", (n.pending_reviews ?? 0) + (n.pending_replies ?? 0)),
        i("Business Claims", "BadgeCheck", "claims", n.pending_claims),
        i("Users", "Users", "users"),
        i("Newsletter", "Mail", "newsletter"),
        i("Submissions", "Inbox", "submissions", n.pending_submissions),
        i("Import and Export", "FileSpreadsheet", "import"),
        { ...i("Website Settings", "Settings", "settings"), foot: true },
        i("Activity Logs", "History", "logs"),
      ]}
    >
      {children}
    </Shell>
  );
}
