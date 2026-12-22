import Link from "next/link";
import { signIn } from "@/app/actions/auth";
import { AuthForm } from "@/components/dash/auth-form";
export const metadata = { title: "Sign In" };
export default async function P({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-extrabold">Sign in</h1>
      <p className="mt-2">
        New here?{" "}
        <Link
          className="font-semibold text-primary underline"
          href={`/register/${next ? `?next=${encodeURIComponent(next)}` : ""}`}
        >
          Create an account
        </Link>
      </p>
      <AuthForm
        action={signIn}
        submit="Sign in"
        next={next}
        notice={
          error === "link"
            ? "That link has expired or was already used. Sign in, or ask for a new link."
            : error === "suspended"
              ? "This account is suspended. Contact us for help."
              : undefined
        }
        fields={[
          { name: "email", label: "Email", type: "email", auto: "email" },
          { name: "password", label: "Password", type: "password", auto: "current-password" },
        ]}
      />
      <p className="mt-5 text-sm">
        <Link className="text-primary underline" href="/forgot-password/">
          Forgot your password?
        </Link>
      </p>
    </>
  );
}
