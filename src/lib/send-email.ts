// ─────────────────────────────────────────────────────────────────────────────
// Invio email transazionali — SMTP DI CASA come prima scelta (Marco 18/7:
// "il mail server lo abbiamo in casa" → RESEND non serve più).
// Config su Vercel: SMTP_HOST · SMTP_PORT (465 = SSL, 587 = STARTTLS) ·
// SMTP_USER · SMTP_PASS · EMAIL_FROM (es. "Immaginia <info@immaginia.com>").
// Consiglio deliverability: record SPF e DKIM sul dominio immaginia.com.
// Fallback: se SMTP non è configurato e c'è RESEND_API_KEY, passa da Resend.
// ─────────────────────────────────────────────────────────────────────────────

async function sendViaSmtp(
  to: string,
  from: string,
  subject: string,
  html: string,
): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  if (!host) return false;
  try {
    const nodemailer = await import("nodemailer");
    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
    await transporter.sendMail({ from, to, subject, html });
    return true;
  } catch {
    return false;
  }
}

async function sendViaResend(
  to: string,
  from: string,
  subject: string,
  html: string,
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Invio generico (feedback & co.): SMTP di casa prima, Resend di riserva
export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const html = `<pre style="font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;color:#1A1533;white-space:pre-wrap">${opts.text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")}</pre>`;
  return (
    (await sendViaSmtp(opts.to, from, opts.subject, html)) ||
    (await sendViaResend(opts.to, from, opts.subject, html))
  );
}

export async function sendResetEmail(
  to: string,
  link: string,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">Reimposta la tua password</h2>
    <p style="font-size:14px;line-height:1.6;color:#453F5C">
      Abbiamo ricevuto una richiesta di reimpostazione della password per questo
      indirizzo. Clicca il pulsante qui sotto entro <b>30 minuti</b>:
    </p>
    <p style="margin:26px 0">
      <a href="${link}"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        Scegli una nuova password
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">
      Se non hai richiesto tu il cambio, ignora questa email: la tua password
      resterà quella di sempre. Il link funziona una volta sola.
    </p>
  </div>`;

  const subject = "Reimposta la tua password — Immaginia";
  // SMTP di casa prima; Resend solo come rete di sicurezza
  return (
    (await sendViaSmtp(to, from, subject, html)) ||
    (await sendViaResend(to, from, subject, html))
  );
}

export async function sendVerifyEmail(
  to: string,
  link: string,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">Conferma il tuo indirizzo email</h2>
    <p style="font-size:14px;line-height:1.6;color:#453F5C">
      Ci siamo quasi! Clicca il pulsante qui sotto per confermare che questa email
      è tua. Il link vale <b>48 ore</b>.
    </p>
    <p style="margin:26px 0">
      <a href="${link}"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        Conferma la mia email
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">
      Se non hai creato tu un account su Immaginia, ignora pure questa email.
    </p>
  </div>`;

  const subject = "Conferma la tua email — Immaginia";
  return (
    (await sendViaSmtp(to, from, subject, html)) ||
    (await sendViaResend(to, from, subject, html))
  );
}
