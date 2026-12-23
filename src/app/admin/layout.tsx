import type { Metadata } from "next";
import { Shell } from "@/components/dash/shell";
import { adminOverview, requireAdmin } from "@/lib/auth";
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin(),
    n = await adminOverview(),
    i = (label: string, icon: string, key: string, group?: string, badge?: number) => ({
      href: `/admin/${key}/`,
      label,
      icon,
      group,
      badge,
    });
  return (
    <Shell
      title={me.roles.includes("super_admin") ? "Super administrator" : "Administrator"}
      name={me.name}
      avatar={me.avatar}
      unread={me.unread}
      search={{ action: "/admin/businesses/", placeholder: "Search businesses" }}
      cta={{ href: "/admin/businesses/new/", label: "Add business" }}
      switches={[
        { href: "/", label: "View website" },
        ...(me.roles.includes("business_owner") ? [{ href: "/dashboard/business/", label: "My businesses" }] : []),
      ]}
      items={[
        { href: "/admin/", label: "Dashboard", icon: "LayoutDashboard", exact: true },
        i("Analytics", "ChartColumn", "analytics"),
        i("Submissions", "Inbox", "submissions", "To review", n.pending_submissions),
        i("Reviews", "Star", "reviews", "To review", (n.pending_reviews ?? 0) + (n.pending_replies ?? 0)),
        i("Business Claims", "BadgeCheck", "claims", "To review", n.pending_claims),
        i("Businesses", "Store", "businesses", "Directory", n.pending_businesses),
        i("Restaurants", "UtensilsCrossed", "restaurants", "Directory"),
        i("New Businesses", "Sparkles", "new-businesses", "Directory"),
        i("Categories", "Tags", "categories", "Directory"),
        i("Cover Photos", "ImageUp", "photos", "Directory"),
        i("Badges", "Award", "badges", "Directory"),
        i("Deals", "BadgePercent", "deals", "Directory"),
        i("Events", "CalendarDays", "events", "Katy guide"),
        i("Attractions", "FerrisWheel", "attractions", "Katy guide"),
        i("Schools", "GraduationCap", "schools", "Katy guide"),
        i("Neighborhoods", "House", "neighborhoods", "Katy guide"),
        i("ZIP Codes", "MapPin", "zip-codes", "Katy guide"),
        i("Jobs", "Briefcase", "jobs", "Katy guide"),
        i("Employers", "Building2", "employers", "Katy guide"),
        i("Articles and Guides", "Newspaper", "articles", "Content"),
        i("Pages", "FileText", "pages", "Content"),
        i("Media Library", "Images", "media", "Content"),
        i("Internal Links", "Link", "links", "Content"),
        i("Newsletter", "Mail", "newsletter", "Content"),
        i("Users", "Users", "users", "Tools"),
        i("Import and Export", "FileSpreadsheet", "import", "Tools"),
        i("Download Businesses", "Download", "download", "Tools"),
        i("Activity Logs", "History", "logs", "Tools"),
        { ...i("Website Settings", "Settings", "settings"), foot: true },
      ]}
    >
      {children}
    </Shell>
  );
}
