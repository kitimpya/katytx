"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmMfa, enrollMfa, removeMfa } from "@/app/actions/auth";
import { changePassword, deleteAccount, saveProfile } from "@/app/actions/member";
import { Act } from "./action";
import { ImageInput } from "./image-input";
import { Card } from "./kit";
export function ProfileForms({
  me,
  mfaOn,
}: {
  me: { name: string; email: string; avatar: string | null; prefs: Record<string, boolean>; admin: boolean };
  mfaOn: boolean;
}) {
  const [n, setN] = useState(me.name),
    [a, setA] = useState(me.avatar),
    [p, setP] = useState({ reviews: true, claims: true, submissions: true, ...me.prefs }),
    [pw, setPw] = useState(""),
    [m, setM] = useState<{ id: string; qr: string; secret: string } | null>(null),
    [code, setCode] = useState(""),
    r = useRouter();
  return (
    <div className="max-w-2xl space-y-5">
      <Card title="Profile">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-navy">Photo</p>
            <ImageInput label="profile photo" value={a} onChange={setA} />
          </div>
          <label className="block text-sm font-semibold text-navy">
            Name shown on your reviews
            <input className="field mt-1" value={n} onChange={(e) => setN(e.target.value)} />
          </label>
          <p className="text-sm">
            Email: <strong>{me.email}</strong>
          </p>
          <fieldset>
            <legend className="text-sm font-semibold text-navy">Notify me here about</legend>
            {(
              [
                ["reviews", "My reviews, and new reviews of my businesses"],
                ["claims", "My business claims"],
                ["submissions", "Things I submitted"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex min-h-10 items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-[#1565C0]"
                  checked={p[k]}
                  onChange={(e) => setP({ ...p, [k]: e.target.checked })}
                />
                {l}
              </label>
            ))}
          </fieldset>
          <Act primary done="Profile saved" run={() => saveProfile({ full_name: n, avatar_url: a, prefs: p })}>
            Save profile
          </Act>
        </div>
      </Card>
      <Card title="Password">
        <label className="block text-sm font-semibold text-navy">
          New password
          <input
            type="password"
            autoComplete="new-password"
            className="field mt-1"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </label>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">At least 10 characters.</p>
        <Act
          done="Password changed"
          run={async () => {
            const x = await changePassword(pw);
            if (x.ok) setPw("");
            return x;
          }}
        >
          Change password
        </Act>
      </Card>
      <Card title="Two-step sign-in">
        <p className="mb-3 text-sm">
          {mfaOn
            ? "On. You enter a code from your phone when you sign in."
            : `Off. Add a code from an authenticator app to protect your account.${me.admin ? " We strongly recommend this for administrators." : ""}`}
        </p>
        {mfaOn ? (
          <Act
            danger
            confirm="Turn off two-step sign-in? Your account will be easier to break into."
            done="Turned off"
            run={removeMfa}
          >
            Turn off
          </Act>
        ) : m ? (
          <div className="space-y-3">
            <p className="text-sm">1. Scan this with Google Authenticator, Authy or a similar app.</p>
            <img
              src={m.qr}
              alt="QR code for your authenticator app"
              className="size-44 rounded-lg border border-border bg-white p-2"
            />
            <p className="text-sm break-all">
              Cannot scan? Enter this key: <code>{m.secret}</code>
            </p>
            <label className="block text-sm">
              2. Enter the 6-digit code it shows.
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                className="field mt-1 !w-40"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <Act
              primary
              done="Two-step sign-in is on"
              run={async () => {
                const x = await confirmMfa(m.id, code);
                if (x.ok) setM(null);
                return x;
              }}
            >
              Turn on
            </Act>
          </div>
        ) : (
          <Act
            done="Scan the code to continue"
            run={async () => {
              const x = await enrollMfa();
              if ("error" in x) return { ok: false, message: x.error };
              setM(x);
            }}
          >
            Set up
          </Act>
        )}
      </Card>
      <Card title="Delete account">
        <p className="mb-3 text-sm">This deletes your profile, saved places and reviews for good.</p>
        <Act
          danger
          note={`Type ${me.email} to confirm`}
          confirm="Your account and everything in it will be deleted. This cannot be undone."
          run={async (t) => {
            const x = await deleteAccount(t.trim());
            r.refresh();
            return x;
          }}
        >
          Delete my account
        </Act>
      </Card>
    </div>
  );
}
