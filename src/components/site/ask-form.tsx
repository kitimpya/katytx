"use client";
import { useEffect, useState } from "react";
import { submitMessage } from "@/app/actions/public";
import { track } from "@/lib/track";
import { Form } from "./form-kit";
/** A short request about a plan or a badge. It arrives in Admin > Submissions as a message. */
export function AskForm({
  topic,
  label,
  options,
  submit,
  listen,
}: {
  topic: string;
  label: string;
  options: { value: string; label: string }[];
  submit: string;
  /** Name of a page event that chooses an option, such as a click on a plan. */
  listen?: string;
}) {
  const [start] = useState(() => Date.now()),
    [choice, setChoice] = useState("");
  useEffect(() => {
    if (!listen) return;
    const f = (e: Event) => setChoice(String((e as CustomEvent).detail));
    window.addEventListener(listen, f);
    return () => window.removeEventListener(listen, f);
  }, [listen]);
  return (
    <Form
      key={choice}
      defaults={{ choice }}
      start={start}
      submit={submit}
      action={async (v) => {
        const errors: Record<string, string> = {};
        if (String(v.business ?? "").trim().length < 2) errors.business = "Write the name of your business.";
        if (!v.choice) errors.choice = "Choose one.";
        if (Object.keys(errors).length) return { ok: false, message: "Check the highlighted fields.", errors };
        const { business, choice, note, ...rest } = v,
          r = await submitMessage("contact", {
            ...rest,
            message: `${topic}: ${choice}\nBusiness: ${business}${String(note ?? "").trim() ? `\n\n${note}` : ""}`,
          });
        if (r.ok) track("contact_submit", { label: topic });
        return r;
      }}
      done={<p className="font-semibold text-navy">Thank you. We have your request and will reply by email.</p>}
      fields={[
        { name: "name", label: "Your name", required: true, half: true, auto: "name" },
        { name: "email", label: "Email", type: "email", required: true, half: true, auto: "email" },
        { name: "business", label: "Business name", required: true, half: true, auto: "organization" },
        { name: "choice", label, type: "select", required: true, half: true, options },
        { name: "note", label: "Anything we should know?", type: "textarea" },
      ]}
    />
  );
}
