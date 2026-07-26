// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURAZIONE SMTP — modulo puro (26/7, richiesta di Marco).
//
// Finora l'invio email si configurava solo con le variabili d'ambiente su
// Vercel: per cambiare una porta bisognava passare da lì e rilanciare il
// deploy. Peggio: `SMTP_PASS` è «Sensitive» e non è più rileggibile, quindi
// nemmeno il proprietario poteva verificare che cosa ci fosse scritto.
//
// Qui c'è solo la validazione, ed è pura: entra un modulo compilato a mano,
// esce «va bene» oppure l'elenco dei perché. Ogni messaggio è una frase in
// italiano che va dritta sotto il campo giusto.
// ─────────────────────────────────────────────────────────────────────────────

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  /** Vuota significa «non cambiarla», non «cancellala»: vedi `mergeSmtp`. */
  pass: string;
  from: string;
  /** 465 implica TLS diretto; su 587 si parte in chiaro e si sale con STARTTLS. */
  secure: boolean;
  /**
   * Accetta un certificato TLS che non si riesce a verificare (autofirmato, o
   * intestato a un nome diverso).
   *
   * **Default `false`, e deve restare così.** Con `true` la connessione resta
   * cifrata ma non più *autenticata*: nessuno garantisce che dall'altra parte
   * ci sia davvero il tuo server, e su quella connessione viaggia la password
   * della casella. Esiste perché i pannelli tipo Plesk installano un
   * certificato predefinito valido per nessun nome, e chi ospita in casa
   * propria non deve restare senza email per questo — ma è una deroga
   * consapevole, non una comodità: l'interfaccia lo dice e la prova di invio
   * lo ripete a ogni esito.
   */
  allowSelfSigned: boolean;
}

export const EMPTY_SMTP: SmtpConfig = {
  host: "",
  port: 465,
  user: "",
  pass: "",
  from: "",
  secure: true,
  allowSelfSigned: false,
};

/** Porte che hanno senso per la posta in uscita, con il perché di ciascuna. */
export const SMTP_PORTS = [
  { port: 465, label: "465 · SSL diretto (consigliata)" },
  { port: 587, label: "587 · STARTTLS" },
  { port: 25, label: "25 · senza cifratura (sconsigliata)" },
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * L'indirizzo mittente accetta due forme: `info@dominio.it` oppure
 * `Nome <info@dominio.it>`. La seconda è quella che i client mostrano meglio,
 * ed è la ragione per cui non pretendiamo solo l'indirizzo nudo.
 */
export const extractEmail = (from: string): string | null => {
  const clean = from.trim();
  const angled = clean.match(/<([^>]+)>\s*$/);
  const candidate = (angled ? angled[1] : clean).trim();
  return EMAIL_RE.test(candidate) ? candidate : null;
};

export type SmtpCheck =
  | { ok: true; config: SmtpConfig }
  | { ok: false; errors: string[] };

export const validateSmtp = (input: Partial<SmtpConfig>): SmtpCheck => {
  const errors: string[] = [];
  const host = (input.host ?? "").trim();
  const user = (input.user ?? "").trim();
  const pass = input.pass ?? "";
  const from = (input.from ?? "").trim();
  const port = Number(input.port);

  if (!host) {
    errors.push("Indica il server di posta in uscita (per esempio smtp.tuodominio.it).");
  } else if (/\s/.test(host) || host.includes("@") || host.includes("/")) {
    errors.push("Il server è solo il nome della macchina: niente spazi, chiocciole o barre.");
  }

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    errors.push("La porta è un numero fra 1 e 65535: di solito 465 o 587.");
  }

  if (!from) {
    errors.push("Indica il mittente: è l'indirizzo che vedrà chi riceve l'email.");
  } else if (!extractEmail(from)) {
    errors.push(
      'Il mittente non è un indirizzo valido. Scrivi info@tuodominio.it oppure Nome <info@tuodominio.it>.',
    );
  }

  // Utente senza password (o viceversa) è quasi sempre una dimenticanza, non
  // una scelta: un server che accetta l'utente senza password è raro.
  if (user && !pass) {
    errors.push("Hai indicato l'utente ma non la password.");
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    config: {
      host,
      port,
      user,
      pass,
      from,
      // La cifratura la decide la porta, non una spunta: 465 è TLS diretto,
      // tutto il resto parte in chiaro e sale con STARTTLS.
      secure: port === 465,
      // Solo un `true` esplicito abbassa la verifica: qualunque altro valore
      // — mancante, stringa, null — vale «no».
      allowSelfSigned: input.allowSelfSigned === true,
    },
  };
};

/**
 * Unisce ciò che arriva dal modulo con ciò che è già salvato.
 *
 * La regola che conta: **una password vuota significa «lascia quella che c'è»**.
 * Il pannello non rimanda mai indietro la password (non la mostra nemmeno),
 * quindi senza questa regola ogni salvataggio la cancellerebbe.
 */
export const mergeSmtp = (
  current: SmtpConfig,
  incoming: Partial<SmtpConfig>,
): Partial<SmtpConfig> => ({
  ...incoming,
  pass: incoming.pass && incoming.pass.length ? incoming.pass : current.pass,
});

/** Che cosa mostrare senza rivelare segreti: la password diventa un sì/no. */
export const describeSmtp = (config: SmtpConfig) => ({
  host: config.host,
  port: config.port,
  user: config.user,
  from: config.from,
  secure: config.secure,
  allowSelfSigned: config.allowSelfSigned,
  hasPassword: config.pass.length > 0,
  configured: Boolean(config.host && config.from),
});

/**
 * Avvisi che non bloccano il salvataggio ma vanno detti.
 * Un elenco vuoto significa «niente da segnalare», non «tutto perfetto».
 */
export const smtpWarnings = (config: SmtpConfig): string[] => {
  const notes: string[] = [];
  if (config.allowSelfSigned) {
    notes.push(
      "Stai accettando un certificato non verificato: la connessione resta cifrata, ma nessuno garantisce che dall'altra parte ci sia il tuo server. Va bene come ponte; la soluzione definitiva è un certificato valido sul server di posta.",
    );
  }
  if (config.port === 25) {
    notes.push(
      "La porta 25 non è cifrata e molti provider la bloccano: usa 465 o 587 se puoi.",
    );
  }
  if (!config.user) {
    notes.push(
      "Nessun utente: il server accetterà l'invio solo se riconosce questo indirizzo IP.",
    );
  }
  const address = extractEmail(config.from);
  const domain = address?.split("@")[1];
  if (domain && config.host && !config.host.includes(domain.split(".").slice(-2).join("."))) {
    notes.push(
      `Il mittente è su «${domain}» ma il server è «${config.host}»: se non sono dello stesso dominio servono SPF e DKIM, altrimenti le email finiscono nello spam.`,
    );
  }
  return notes;
};
