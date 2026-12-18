import nodemailer from "nodemailer";

/*
 * Invio delle email (serve solo per il recupero password). Due modi, il primo configurato vince:
 *  - SMTP (es. un account Gmail con "password per le app"): SMTP_USER, SMTP_PASS, facoltativi SMTP_HOST/SMTP_PORT
 *    (default Gmail) e MAIL_FROM (default: SMTP_USER);
 *  - Resend (serve un dominio verificato): RESEND_API_KEY e MAIL_FROM.
 * Senza nessuno dei due il recupero password è nascosto nell'interfaccia.
 */

type Mail = { to: string; subject: string; html: string; text: string };

function smtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}
function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export function mailConfigured(): boolean {
  return smtpConfigured() || resendConfigured();
}

let transport: ReturnType<typeof nodemailer.createTransport> | undefined;

async function sendSmtp(email: Mail) {
  const port = Number(process.env.SMTP_PORT ?? 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replace(/\s+/g, "") },
  });
  const from = process.env.MAIL_FROM ?? `Orecchie <${process.env.SMTP_USER}>`;
  await transport.sendMail({ from, to: email.to, subject: email.subject, html: email.html, text: email.text });
}

async function sendResend(email: Mail) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text().catch(() => "")}`);
}

export async function sendMail(email: Mail): Promise<void> {
  if (smtpConfigured()) return sendSmtp(email);
  if (resendConfigured()) return sendResend(email);
  console.log(`[email simulata] a ${email.to.replace(/(.).*@/, "$1…@")}: ${email.subject}`);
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
