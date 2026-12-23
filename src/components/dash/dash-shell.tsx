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
    i = (label: string, icon: string, href: string, badge?: number, exact?: boolean, group?: string): Item => ({
      label,
      icon,
      href,
      badge,
      exact,
      group,
    });
  const items = biz
    ? [
        i("Overview", "LayoutDashboard", "/dashboard/business/", 0, true),
        i("My Businesses", "Store", "/dashboard/business/list/"),
        i("Add Business", "Plus", "/add-business/"),
        i("Business Information", "FilePenLine", "/dashboard/business/information/", 0, false, "My listing"),
        i("Photos and Gallery", "Images", "/dashboard/business/photos/", 0, false, "My listing"),
        i("Products and Services", "Tags", "/dashboard/business/services/", 0, false, "My listing"),
        i("Opening Hours", "Clock", "/dashboard/business/hours/", 0, false, "My listing"),
        i("Reviews", "Star", "/dashboard/business/reviews/", 0, false, "Customers"),
        i("Events", "CalendarDays", "/dashboard/business/events/", 0, false, "Get noticed"),
        i("Special Offers", "BadgePercent", "/dashboard/business/offers/", 0, false, "Get noticed"),
        i("Customer Inquiries", "MessageSquare", "/dashboard/business/inquiries/", inquiries, false, "Customers"),
        i("Website Badges", "Award", "/badge/", 0, false, "Get noticed"),
        i("Advertise With Us", "Megaphone", "/advertise-with-us/", 0, false, "Get noticed"),
        i("Performance Analytics", "ChartColumn", "/dashboard/business/analytics/", 0, false, "Get noticed"),
        { ...i("Account Settings", "Settings", "/dashboard/profile/"), foot: true },
      ]
    : [
        i("Overview", "LayoutDashboard", "/dashboard/", 0, true),
        i("My Favorites", "Heart", "/dashboard/favorites/", 0, true, "Saved"),
        i("Saved Businesses", "Store", "/dashboard/favorites/business/", 0, false, "Saved"),
        i("Saved Restaurants", "UtensilsCrossed", "/dashboard/favorites/restaurant/", 0, false, "Saved"),
        i("Saved Attractions", "FerrisWheel", "/dashboard/favorites/attraction/", 0, false, "Saved"),
        i("Saved Events", "CalendarDays", "/dashboard/favorites/event/", 0, false, "Saved"),
        i("My Reviews", "Star", "/dashboard/reviews/", 0, false, "Activity"),
        i("Recently Viewed", "History", "/dashboard/history/", 0, false, "Saved"),
        i("My Submissions", "Inbox", "/dashboard/submissions/", 0, false, "Activity"),
        i("Notifications", "Bell", "/dashboard/notifications/", unread, false, "Activity"),
        { ...i("Profile Settings", "Settings", "/dashboard/profile/"), foot: true },
      ];
  return (
    <Shell
      title={biz ? "Business owner" : "My account"}
      items={items}
      name={name}
      avatar={avatar}
      unread={unread}
      search={{ action: "/search/", placeholder: "Search Katy" }}
      cta={biz ? { href: "/add-business/", label: "Add business" } : { href: "/things-to-do/", label: "Find places" }}
      assist={
        biz
          ? inquiries
            ? {
                title: "Customers wrote to you",
                text: `${inquiries} new ${inquiries === 1 ? "message" : "messages"}. A quick reply wins the job.`,
                href: "/dashboard/business/inquiries/",
                action: "Read messages",
              }
            : {
                title: "Get more calls",
                text: "Listings with photos and hours answer most questions.",
                href: "/dashboard/business/photos/",
                action: "Add photos",
              }
          : owner
            ? undefined
            : {
                title: "Own a business?",
                text: "Claim your free listing and reply to reviews.",
                href: "/claim-business/",
                action: "Claim it",
              }
      }
      switches={[
        { href: "/", label: "View website" },
        ...(biz
          ? [{ href: "/dashboard/", label: "Personal account" }]
          : owner
            ? [{ href: "/dashboard/business/", label: "My businesses" }]
            : []),
        ...(admin ? [{ href: "/admin/", label: "Admin" }] : []),
      ]}
    >
      {children}
    </Shell>
  );
}
