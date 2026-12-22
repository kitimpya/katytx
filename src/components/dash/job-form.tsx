"use client";
import { useState } from "react";
import { submitJob } from "@/app/actions/member";
import { Form } from "@/components/site/form-kit";
const o = (x: [string, string][]) => x.map(([value, label]) => ({ value, label }));
export function JobForm() {
  const [s] = useState(() => Date.now());
  return (
    <div className="max-w-3xl">
      <Form
        start={s}
        submit="Submit for review"
        action={submitJob}
        done={
          <p className="font-semibold text-navy">Thank you. Your job is waiting for review. It will run for 30 days.</p>
        }
        fields={[
          { name: "title", label: "Job title", required: true },
          { name: "employer_name", label: "Employer", required: true, half: true },
          {
            name: "employment_type",
            label: "Type",
            type: "select",
            required: true,
            half: true,
            options: o([
              ["FULL_TIME", "Full-time"],
              ["PART_TIME", "Part-time"],
              ["CONTRACTOR", "Contract"],
              ["TEMPORARY", "Temporary"],
              ["INTERN", "Internship"],
            ]),
          },
          { name: "salary_min", label: "Pay from", type: "number", half: true },
          { name: "salary_max", label: "Pay to", type: "number", half: true },
          {
            name: "salary_unit",
            label: "Pay per",
            type: "select",
            half: true,
            options: o([
              ["HOUR", "Hour"],
              ["WEEK", "Week"],
              ["MONTH", "Month"],
              ["YEAR", "Year"],
            ]),
          },
          { name: "address", label: "Work address", half: true },
          { name: "zip_code", label: "ZIP code", half: true },
          {
            name: "description",
            label: "Description",
            type: "textarea",
            rows: 10,
            required: true,
            hint: "Duties, schedule, requirements and benefits.",
          },
          { name: "apply_url", label: "Apply link", type: "url", half: true },
          { name: "apply_email", label: "Or apply by email", type: "email", half: true },
        ]}
      />
    </div>
  );
}
