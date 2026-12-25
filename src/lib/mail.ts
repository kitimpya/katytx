import "server-only";
import { SITE } from "@/lib/env";
/** All email goes out through Resend. Without a key, everything is still saved and nothing is sent. */
const KEY = process.env.RESEND_API_KEY ?? "",
  FROM = process.env.MAIL_FROM || process.env.NEWSLETTER_FROM || "Explore Katy TX <notifications@explorekatytx.com>";
export const MAIL_READY = Boolean(KEY);
export type Mail = { to: string; subject: string; html: string; text?: string; unsubscribe?: string; replyTo?: string };
export async function sendMail(list: Mail[], once?: string): Promise<string | null> {
  if (!MAIL_READY) return "Email is not connected yet.";
  const r = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}/emails/batch`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      ...(once ? { "Idempotency-Key": once } : {}),
    },
    body: JSON.stringify(
      list.map((m) => ({
        from: FROM,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        ...(m.text ? { text: m.text } : {}),
        ...(m.replyTo ? { reply_to: m.replyTo } : {}),
        ...(m.unsubscribe
          ? {
              headers: {
                "List-Unsubscribe": `<${m.unsubscribe}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }
          : {}),
      })),
    ),
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);
  if (!r) return "The email service did not answer.";
  if (r.ok) return null;
  const e = (await r.json().catch(() => ({}))) as { message?: string };
  return e.message ?? `The email service answered with error ${r.status}.`;
}
export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function layout(body: string, foot: string, lang = "en") {
  return `<!doctype html><html lang="${lang}"><body style="margin:0;background:#FFF9EC;font-family:Arial,Helvetica,sans-serif;color:#1D1D20"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-top:6px solid #FA2C34"><tr><td style="padding:26px 30px 6px"><a href="${SITE}/"><img src="${SITE}/brand/explore-katy-wide.png" width="190" alt="Explore Katy, TX" style="display:block;border:0;height:auto"></a></td></tr><tr><td style="padding:14px 30px 30px;font-size:16px;line-height:1.6">${body}</td></tr></table><p style="max-width:560px;margin:18px auto 0;font-size:12px;line-height:1.6;color:#5C5A57">${foot}</p></td></tr></table></body></html>`;
}
export const confirmMail = (s: { email: string; token: string; lang: string }): Mail => {
  const u = `${SITE}/newsletter/confirm/?t=${s.token}${s.lang === "es" ? "&lang=es" : ""}`,
    es = s.lang === "es",
    b = (l: string) =>
      `<p style="margin:26px 0"><a href="${u}" style="background:#CF1820;color:#ffffff;padding:13px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${l}</a></p>`;
  return {
    to: s.email,
    subject: es ? "Confirma tu suscripción a Explore Katy" : "Confirm your Explore Katy newsletter",
    html: es
      ? layout(
          `<p>Pediste recibir nuestro boletín sobre Katy, Texas.</p>${b("Confirmar suscripción")}`,
          "Si no lo pediste, ignora este correo y no te escribiremos.",
          "es",
        )
      : layout(
          `<p>You asked for our newsletter about Katy, Texas.</p>${b("Confirm subscription")}`,
          "If you did not ask for it, ignore this email and we will not write to you.",
        ),
    text: es ? `Confirma tu suscripción: ${u}` : `Confirm your subscription: ${u}`,
  };
};
