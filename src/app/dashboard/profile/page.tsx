import { Head } from "@/components/dash/kit";
import { ProfileForms } from "@/components/dash/profile-forms";
import { requireUser } from "@/lib/auth";
export const metadata = { title: "Profile Settings" };
export default async function P() {
  const me = await requireUser();
  return (
    <>
      <Head title="Profile Settings" />
      <ProfileForms
        me={{ name: me.name, email: me.email, avatar: me.avatar, prefs: me.prefs, admin: me.roles.includes("admin") }}
        mfaOn={me.mfa}
      />
    </>
  );
}
