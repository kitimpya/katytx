import { forgot } from "@/app/actions/auth";
import { AuthForm } from "@/components/dash/auth-form";
export const metadata = { title: "Forgot Password" };
export default function P() {
  return (
    <>
      <h1 className="text-3xl font-extrabold">Reset your password</h1>
      <p className="mt-2">We will email you a link to choose a new one.</p>
      <AuthForm
        action={forgot}
        submit="Send link"
        fields={[{ name: "email", label: "Email", type: "email", auto: "email" }]}
      />
    </>
  );
}
