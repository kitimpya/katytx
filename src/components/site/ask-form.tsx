"use client";
import { useState } from "react";
import { submitMessage } from "@/app/actions/public";
import { track } from "@/lib/track";
import { Form } from "./form-kit";
/** A short request about a plan or a badge. It arrives in Admin > Submissions as a message. */
export function AskForm({
  topic,
  label,
  options,
  submit,
}: {
  topic: string;
  label: string;
  options: { value: string; label: string }[];
  submit: string;
}) {
  const [start] = useState(() => Date.now());
  return (
    <Form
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
