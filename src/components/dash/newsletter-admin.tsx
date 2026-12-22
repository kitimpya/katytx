"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSetting } from "@/app/actions/admin";
import { askPending, deleteIssue, removeSubscriber, saveIssue, sendIssue, testIssue } from "@/app/actions/newsletter";
import { fmtDate } from "@/lib/format";
import { Act } from "./action";
import { Card, None } from "./kit";
import { RichText } from "./rich-text";
type Issue = {
  id: string;
  subject: string;
  body_html: string;
  status: string;
  sent_at: string | null;
  created_at: string;
  sent: number;
};
type Sub = { id: string; email: string; lang: string; status: string; created_at: string };
const STATE: Record<string, string> = {
  confirmed: "Subscribed",
  pending: "Waiting to confirm",
  unsubscribed: "Unsubscribed",
};
function Editor({ issue, close }: { issue: Issue | null; close: () => void }) {
  const [subject, setSubject] = useState(issue?.subject ?? ""),
    [html, setHtml] = useState(issue?.body_html ?? "");
  return (
    <Card title={issue ? "Edit newsletter" : "Write a newsletter"}>
      <label className="mb-4 block text-sm font-semibold text-navy">
        Subject
        <input className="field mt-1" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </label>
      <RichText label="Newsletter" value={html} onChange={setHtml} />
      <div className="mt-4 flex gap-2">
        <Act
          primary
          done="Newsletter saved"
          run={async () => {
            const r = await saveIssue(issue?.id ?? null, subject, html);
            if (r.ok) close();
            return r;
          }}
        >
          Save newsletter
        </Act>
        <button type="button" className="btn btn-outline" onClick={close}>
          Close
        </button>
      </div>
    </Card>
  );
}
export function NewsletterAdmin({ address, subs, issues }: { address: string; subs: Sub[]; issues: Issue[] }) {
  const [edit, setEdit] = useState<Issue | "new" | null>(null),
    [post, setPost] = useState(address),
    [progress, setProgress] = useState(""),
    router = useRouter();
  const send = async (id: string) => {
    let total = 0;
    for (;;) {
      const r = await sendIssue(id);
      if (!r.ok) {
        setProgress("");
        router.refresh();
        return r;
      }
      total += r.sent ?? 0;
      setProgress(`${total} sent. Keep this page open.`);
      if (!r.left) break;
    }
    setProgress("");
    return { ok: true, message: `Newsletter sent to ${total} people` };
  };
  return (
    <div className="space-y-5">
      {edit ? (
        <Editor
          key={edit === "new" ? "new" : edit.id}
          issue={edit === "new" ? null : edit}
          close={() => setEdit(null)}
        />
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setEdit("new")}>
          Write a newsletter
        </button>
      )}
      {progress && (
        <p role="status" className="font-semibold">
          {progress}
        </p>
      )}
      {issues.length ? (
        <ul className="panel divide-y divide-border">
          {issues.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="font-bold text-navy">{i.subject}</p>
                <p className="text-sm text-muted-foreground">
                  {i.status === "sent"
                    ? `Sent to ${i.sent} people on ${fmtDate(i.sent_at!)}`
                    : i.status === "sending"
                      ? `Stopped after ${i.sent}. Press Continue to finish.`
                      : `Draft from ${fmtDate(i.created_at)}`}
                </p>
              </div>
              {i.status !== "sent" && (
                <div className="flex flex-wrap gap-2">
                  {i.status === "draft" && (
                    <>
                      <button type="button" className="btn btn-outline !min-h-9 !px-3" onClick={() => setEdit(i)}>
                        Edit
                      </button>
                      <Act small run={testIssue.bind(null, i.id)}>
                        Send me a test
                      </Act>
                      <Act
                        small
                        danger
                        confirm={`Delete “${i.subject}”?`}
                        done="Deleted"
                        run={deleteIssue.bind(null, i.id)}
                      >
                        Delete
                      </Act>
                    </>
                  )}
                  <Act
                    small
                    primary
                    confirm={`Send “${i.subject}” to everyone who confirmed? You cannot take it back.`}
                    run={() => send(i.id)}
                  >
                    {i.status === "draft" ? "Send" : "Continue"}
                  </Act>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !edit && <None>No newsletters yet.</None>
      )}
      <Card title="Postal address">
        <p className="mb-3 text-sm">
          U.S. law requires a postal address in every newsletter. A post office box is fine. Readers can see it.
        </p>
        <textarea
          aria-label="Postal address"
          className="field mb-3"
          rows={2}
          value={post}
          onChange={(e) => setPost(e.target.value)}
        />
        <Act primary done="Address saved" run={() => saveSetting("newsletter", { address: post.trim() })}>
          Save address
        </Act>
      </Card>
      <Card title="Newest subscribers">
        <div className="mb-3">
          <Act small run={askPending}>
            Email a confirmation link to people waiting
          </Act>
        </div>
        {subs.length ? (
          <ul className="divide-y divide-border">
            {subs.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                <span>
                  <strong className="break-all text-navy">{s.email}</strong>
                  <br />
                  {STATE[s.status]}. {s.lang === "es" ? "Spanish" : "English"}. Joined {fmtDate(s.created_at)}.
                </span>
                <Act
                  small
                  danger
                  confirm={`Remove ${s.email} for good?`}
                  done="Removed"
                  run={removeSubscriber.bind(null, s.id)}
                >
                  Remove
                </Act>
              </li>
            ))}
          </ul>
        ) : (
          <None>No subscribers yet.</None>
        )}
      </Card>
    </div>
  );
}
