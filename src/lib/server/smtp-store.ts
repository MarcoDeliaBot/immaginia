// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURAZIONE SMTP: dal database, con le variabili d'ambiente di riserva.
//
// Ordine di precedenza voluto: **prima il database**, poi l'ambiente. Se
// Marco cambia la porta dal pannello, quella è la volontà più recente e deve
// vincere su ciò che è rimasto scritto su Vercel mesi prima.
//
// L'ambiente resta la via di **bootstrap**: a database vuoto (o tabella non
// ancora migrata) l'invio email deve funzionare lo stesso, altrimenti il
// recupero password smetterebbe di funzionare al primo deploy su un database
// nuovo.
// ─────────────────────────────────────────────────────────────────────────────
import {
  decryptSecret,
  encryptSecret,
  readSettings,
  writeSettings,
} from "@/lib/server/app-settings";
import { EMPTY_SMTP, type SmtpConfig } from "@/lib/smtp-config";

const KEYS = {
  host: "smtp.host",
  port: "smtp.port",
  user: "smtp.user",
  pass: "smtp.pass",
  from: "smtp.from",
} as const;

export const loadSmtpConfig = async (): Promise<SmtpConfig> => {
  const stored = await readSettings(Object.values(KEYS));

  const host = stored[KEYS.host] || process.env.SMTP_HOST || "";
  const portRaw = stored[KEYS.port] || process.env.SMTP_PORT || "465";
  const port = Number.parseInt(portRaw, 10);
  const user = stored[KEYS.user] ?? process.env.SMTP_USER ?? "";
  // La password dal database è cifrata; quella dall'ambiente è in chiaro
  // perché è Vercel a custodirla.
  const pass = stored[KEYS.pass]
    ? decryptSecret(stored[KEYS.pass])
    : (process.env.SMTP_PASS ?? "");
  const from =
    stored[KEYS.from] ||
    process.env.EMAIL_FROM ||
    "Immaginia <info@immaginia.com>";

  const safePort = Number.isInteger(port) && port > 0 ? port : 465;
  return {
    ...EMPTY_SMTP,
    host,
    port: safePort,
    user,
    pass,
    from,
    secure: safePort === 465,
  };
};

export const saveSmtpConfig = async (
  config: SmtpConfig,
  updatedBy: string | null,
): Promise<boolean> =>
  writeSettings(
    {
      [KEYS.host]: config.host,
      [KEYS.port]: String(config.port),
      [KEYS.user]: config.user,
      [KEYS.pass]: config.pass ? encryptSecret(config.pass) : "",
      [KEYS.from]: config.from,
    },
    updatedBy,
  );

/** Da dove arriva la configurazione: serve a dirlo nel pannello. */
export const smtpSource = async (): Promise<"database" | "ambiente" | "nessuna"> => {
  const stored = await readSettings([KEYS.host]);
  if (stored[KEYS.host]) return "database";
  if (process.env.SMTP_HOST) return "ambiente";
  return "nessuna";
};
