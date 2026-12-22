import { verifyMfa } from "@/app/actions/auth";
import { AuthForm } from "@/components/dash/auth-form";
export const metadata = { title: "Enter Your Code" };
export default async function P({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-extrabold">Enter your code</h1>
      <p className="mt-2">Open your authenticator app and enter the 6-digit code.</p>
      <AuthForm
        action={verifyMfa}
        submit="Verify"
        next={next}
        fields={[{ name: "code", label: "6-digit code", type: "text", auto: "one-time-code", numeric: true }]}
      />
    </>
  );
}
