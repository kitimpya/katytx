import { resetPassword } from "@/app/actions/auth";
import { AuthForm } from "@/components/dash/auth-form";
export const metadata = { title: "Choose a New Password" };
export default function P() {
  return (
    <>
      <h1 className="text-3xl font-extrabold">Choose a new password</h1>
      <AuthForm
        action={resetPassword}
        submit="Save password"
        fields={[
          {
            name: "password",
            label: "New password",
            type: "password",
            auto: "new-password",
            hint: "At least 10 characters.",
          },
        ]}
      />
    </>
  );
}
