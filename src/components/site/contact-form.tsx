"use client";
import { useState } from "react";
import { submitMessage } from "@/app/actions/public";
import { track } from "@/lib/track";
import { Form } from "./form-kit";
const TOPICS = [
  "General question",
  "My business listing",
  "Advertising",
  "Wrong information",
  "Website feedback",
  "Something else",
];
export function ContactForm() {
  const [start] = useState(() => Date.now());
  return (
    <Form
      start={start}
      submit="Send message"
      action={async ({ subject, ...v }) => {
        const r = await submitMessage("contact", { ...v, message: subject ? `${subject}\n\n${v.message}` : v.message });
        if (r.ok) track("contact_submit", { label: "contact" });
        return r;
      }}
      done={<p className="font-semibold text-navy">Thank you. We have your message and will reply by email.</p>}
      fields={[
        { name: "name", label: "Your name", required: true, half: true, auto: "name" },
        { name: "email", label: "Email", type: "email", required: true, half: true, auto: "email" },
        { name: "subject", label: "Topic", type: "select", options: TOPICS.map((x) => ({ value: x, label: x })) },
        {
          name: "message",
          label: "Message",
          type: "textarea",
          rows: 7,
          required: true,
          opts: { minLength: { value: 10, message: "Write at least 10 characters." } },
        },
      ]}
    />
  );
}
