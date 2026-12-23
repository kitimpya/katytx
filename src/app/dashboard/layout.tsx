import type { Metadata } from "next";
import { DashShell } from "@/components/dash/dash-shell";
import { requireUser } from "@/lib/auth";
export const metadata: Metadata = {
  title: { default: "My Account", template: "%s | My Account" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  return (
    <DashShell
      name={me.name}
      avatar={me.avatar}
      unread={me.unread}
      admin={me.roles.includes("admin")}
      owner={me.owns > 0}
      inquiries={me.inquiries}
    >
      {children}
    </DashShell>
  );
}
