"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { submitEvent, submitMessage } from "@/app/actions/public";
import { CATS } from "@/components/tools/events-calendar";
import { useSignedIn } from "@/lib/session-hint";
import { track } from "@/lib/track";
import { Form, type FieldDef } from "./form-kit";
const EVENT: FieldDef[] = [
  { name: "title", label: "Event name", required: true },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    half: true,
    options: Object.entries(CATS).map(([value, label]) => ({ value, label })),
  },
  { name: "organizer", label: "Organizer", half: true },
  { name: "starts", label: "Starts (Katy time)", type: "datetime-local", required: true, half: true },
  { name: "ends", label: "Ends (Katy time)", type: "datetime-local", half: true },
  { name: "venue", label: "Place", required: true, half: true, hint: "For example, Central Green Park" },
  { name: "address", label: "Street address", required: true, half: true },
  { name: "zip_code", label: "ZIP code", half: true },
  { name: "price_info", label: "Price", half: true, hint: "For example, $10 adults, kids free" },
  { name: "is_free", label: "This event is free", type: "checkbox" },
  { name: "website", label: "Event page or tickets", type: "url" },
  { name: "summary", label: "Description", type: "textarea", required: true },
];
export const eventFields = EVENT;
export function PublicForm({ kind }: { kind: string }) {
  const [start] = useState(() => Date.now()),
    signed = useSignedIn(),
    path = usePathname(),
    log =
      (f: (v: Record<string, unknown>) => ReturnType<typeof submitMessage>) => async (v: Record<string, unknown>) => {
        const r = await f(v);
        if (r.ok) track("contact_submit", { label: kind });
        return r;
      };
  if (kind === "report")
    return (
      <div className="max-w-2xl">
        <Form
          start={start}
          submit="Send report"
          action={log((v) => submitMessage("report", v))}
          defaults={{
            page_url:
              typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("page") ?? ""),
          }}
          done={<p className="font-semibold text-navy">Thank you. We will check this and fix it if it is wrong.</p>}
          fields={[
            { name: "page_url", label: "Which page or business?" },
            { name: "message", label: "What is wrong, and what is right?", type: "textarea", required: true },
            { name: "email", label: "Email, if we may write back", type: "email", auto: "email" },
          ]}
        />
      </div>
    );
  if (!signed)
    return (
      <div className="panel max-w-2xl p-7">
        <h2 className="text-xl font-bold">Sign in to continue</h2>
        <p className="mt-2">A free account lets you follow your submission and make changes later.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link className="btn btn-primary" href={`/login/?next=${path}`}>
            Sign in
          </Link>
          <Link className="btn btn-outline" href={`/register/?next=${path}`}>
            Create an account
          </Link>
        </div>
      </div>
    );
  return (
    <div className="max-w-3xl">
      <Form
        start={start}
        submit="Submit for review"
        action={log((v) => submitEvent(v))}
        done={
          <>
            <p className="font-semibold text-navy">Thank you. Your event is waiting for review.</p>
            <p className="mt-2">
              Follow it in <Link href="/dashboard/submissions/">My Submissions</Link>.
            </p>
          </>
        }
        fields={EVENT}
      />
    </div>
  );
}
