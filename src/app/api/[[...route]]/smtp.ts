// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI SMTP — rotte (26/7, richiesta di Marco).
//
// Solo superuser: chi può cambiare il server di posta può far partire email a
// nome del dominio, ed è un potere che non si condivide con gli admin.
//
// La password **non esce mai** da qui: in lettura si dice soltanto se c'è.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";

import {
  allowAdminSuper,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import { zValidator } from "@hono/zod-validator";
import {
  SMTP_PORTS,
  describeSmtp,
  extractEmail,
  mergeSmtp,
  smtpWarnings,
  validateSmtp,
} from "@/lib/smtp-config";
import {
  loadSmtpConfig,
  saveSmtpConfig,
  smtpSource,
} from "@/lib/server/smtp-store";

const app = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const config = await loadSmtpConfig();
    return c.json({
      ok: true,
      settings: describeSmtp(config),
      warnings: config.host ? smtpWarnings(config) : [],
      source: await smtpSource(),
      ports: SMTP_PORTS,
    });
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        host: z.string().max(200),
        port: z.number(),
        user: z.string().max(200),
        // Vuota = «non cambiarla». Il pannello non la rimanda mai indietro.
        pass: z.string().max(400).optional(),
        from: z.string().max(200),
      }),
    ),
    async (c) => {
      if (!(await allowAdminSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const current = await loadSmtpConfig();
      const merged = mergeSmtp(current, c.req.valid("json"));
      const check = validateSmtp(merged);
      if (!check.ok) return c.json({ ok: false, errors: check.errors }, 400);

      const saved = await saveSmtpConfig(
        check.config,
        (c.get("authUser") as { token?: { id?: string } } | null)?.token?.id ?? null,
      );
      if (!saved) {
        return c.json(
          {
            ok: false,
            errors: [
              "Tabella non ancora migrata: esegui «Esegui la migrazione» qui sopra e riprova.",
            ],
          },
          503,
        );
      }
      return c.json({
        ok: true,
        settings: describeSmtp(check.config),
        warnings: smtpWarnings(check.config),
        source: "database",
      });
    },
  )
  // Prova vera: si manda un'email e si riferisce che cosa ha risposto il
  // server. Una configurazione «salvata» non è una configurazione «che
  // funziona», e la differenza si scopre solo provando.
  .post(
    "/test",
    zValidator("json", z.object({ to: z.string().email().max(200) })),
    async (c) => {
      if (!(await allowAdminSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const config = await loadSmtpConfig();
      if (!config.host) {
        return c.json(
          { ok: false, error: "Nessun server di posta configurato: salva prima le impostazioni." },
          400,
        );
      }
      const to = c.req.valid("json").to;
      try {
        const nodemailer = await import("nodemailer");
        const transporter = nodemailer.createTransport({
          host: config.host,
          port: config.port,
          secure: config.secure,
          auth: config.user ? { user: config.user, pass: config.pass } : undefined,
        });
        await transporter.sendMail({
          from: config.from,
          to,
          subject: "Prova di invio — Immaginia",
          html:
            '<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1A1533">' +
            "<p>Se stai leggendo questa email, il server di posta di Immaginia funziona.</p>" +
            `<p style="color:#6B6580;font-size:13px">Inviata da ${config.host}:${config.port} come ${extractEmail(config.from) ?? config.from}.</p>` +
            "</div>",
        });
        return c.json({
          ok: true,
          message: `Email inviata a ${to}. Se non arriva entro qualche minuto controlla lo spam: è il sintomo tipico di SPF o DKIM mancanti.`,
        });
      } catch (error) {
        // Il messaggio del server di posta è la cosa più utile che abbiamo:
        // si riporta com'è, troncato, invece di un generico «non riuscito».
        return c.json({
          ok: false,
          error: `Il server ha rifiutato l'invio: ${String(
            error instanceof Error ? error.message : error,
          ).slice(0, 240)}`,
        });
      }
    },
  );

export default app;
