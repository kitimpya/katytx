import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { AuthForm } from "@/components/dash/auth-form";
export const metadata = { title: "Create an Account" };
export default async function P({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-extrabold">Create your account</h1>
      <p className="mt-2">
        Already have one?{" "}
        <Link className="font-semibold text-primary underline" href="/login/">
          Sign in
        </Link>
      </p>
      <AuthForm
        action={signUp}
        submit="Create account"
        next={next}
        fields={[
          { name: "name", label: "Name", type: "text", auto: "name", hint: "Shown on your reviews." },
          { name: "email", label: "Email", type: "email", auto: "email" },
          {
            name: "password",
            label: "Password",
            type: "password",
            auto: "new-password",
            hint: "At least 10 characters.",
          },
        ]}
      />
      <p className="mt-5 text-sm text-muted-foreground">
        By creating an account you agree to our{" "}
        <Link className="underline" href="/terms-of-service/">
          Terms
        </Link>{" "}
        and{" "}
        <Link className="underline" href="/privacy-policy/">
          Privacy Policy
        </Link>
        .
      </p>
    </>
  );
}
