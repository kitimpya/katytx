"use client";
import { usePathname } from "next/navigation";
import { Shell, type Item } from "./shell";
export function DashShell({
  name,
  avatar,
  unread,
  admin,
  owner,
  inquiries,
  children,
}: {
  name: string;
  avatar: string | null;
  unread: number;
  admin: boolean;
  owner: boolean;
  inquiries: number;
  children: React.ReactNode;
}) {
  const biz = usePathname().startsWith("/dashboard/business"),
    i = (label: string, icon: string, href: string, badge?: number, exact?: boolean): Item => ({
      label,
      icon,
      href,
      badge,
      exact,
    });
  const items = biz
    ? [
        i("Overview", "LayoutDashboard", "/dashboard/business/", 0, true),
        i("My Businesses", "Store", "/dashboard/business/list/"),
        i("Add Business", "Plus", "/add-business/"),
        i("Business Information", "FilePenLine", "/dashboard/business/information/"),
        i("Photos and Gallery", "Images", "/dashboard/business/photos/"),
        i("Products and Services", "Tags", "/dashboard/business/services/"),
        i("Opening Hours", "Clock", "/dashboard/business/hours/"),
        i("Reviews", "Star", "/dashboard/business/reviews/"),
        i("Events", "CalendarDays", "/dashboard/business/events/"),
        i("Special Offers", "BadgePercent", "/dashboard/business/offers/"),
        i("Customer Inquiries", "MessageSquare", "/dashboard/business/inquiries/", inquiries),
        i("Performance Analytics", "ChartColumn", "/dashboard/business/analytics/"),
        i("Account Settings", "Settings", "/dashboard/profile/"),
      ]
    : [
        i("Overview", "LayoutDashboard", "/dashboard/", 0, true),
        i("My Favorites", "Heart", "/dashboard/favorites/", 0, true),
        i("Saved Businesses", "Store", "/dashboard/favorites/business/"),
        i("Saved Restaurants", "UtensilsCrossed", "/dashboard/favorites/restaurant/"),
        i("Saved Attractions", "FerrisWheel", "/dashboard/favorites/attraction/"),
        i("Saved Events", "CalendarDays", "/dashboard/favorites/event/"),
        i("My Reviews", "Star", "/dashboard/reviews/"),
        i("Recently Viewed", "History", "/dashboard/history/"),
        i("My Submissions", "Inbox", "/dashboard/submissions/"),
        i("Notifications", "Bell", "/dashboard/notifications/", unread),
        i("Profile Settings", "Settings", "/dashboard/profile/"),
      ];
  return (
    <Shell
      title={biz ? "Business owner" : "My account"}
      items={items}
      name={name}
      avatar={avatar}
      unread={unread}
      switches={[
        { href: "/", label: "View website" },
        ...(biz
          ? [{ href: "/dashboard/", label: "Personal account" }]
          : owner
            ? [{ href: "/dashboard/business/", label: "My businesses" }]
            : [{ href: "/claim-business/", label: "Claim a business" }]),
        ...(admin ? [{ href: "/admin/", label: "Admin" }] : []),
      ]}
    >
      {children}
    </Shell>
  );
}
