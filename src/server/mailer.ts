/*
 * Invio delle email con Resend (API HTTP, niente SDK). Serve solo per il recupero password.
 * Senza RESEND_API_KEY e MAIL_FROM il recupero password è nascosto nell'interfaccia.
 */

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendMail(email: { to: string; subject: string; html: string; text: string }): Promise<void> {
  if (!mailConfigured()) {
    console.log(`[email simulata] a ${email.to.replace(/(.).*@/, "$1…@")}: ${email.subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text().catch(() => "")}`);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Email di recupero password nella lingua dell'utente. */
export function resetPasswordEmail(url: string, t: { subject: string; intro: string; button: string; ignore: string }) {
  return {
    subject: t.subject,
    text: `${t.intro}\n\n${url}\n\n${t.ignore}`,
    html: `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;color:#1F1A17">
<p style="font-size:22px;font-weight:600">Orecchie</p>
<p>${esc(t.intro)}</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#1F1A17;color:#F6F1E7;padding:12px 20px;border-radius:999px;text-decoration:none">${esc(t.button)}</a></p>
<p style="color:#6B6159;font-size:13px">${esc(t.ignore)}</p></div>`,
  };
}
