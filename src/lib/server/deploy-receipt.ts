// ─────────────────────────────────────────────────────────────────────────────
// LA RICEVUTA DI DEPLOY (voce 137, 16/8): che cosa è DAVVERO online.
//
// ── DA DOVE VENGONO I NUMERI ──
// Il deployment porta la ricevuta con sé: `next.config.mjs` cotte nel bundle,
// al momento del build, il commit costruito (VERCEL_GIT_COMMIT_SHA) e l'istante
// della costruzione. Chi legge la pagina — Admin o footer — non interroga il
// checkout Linux e non consulta il database: chiede alla build che sta
// servendo. Questo risponde alla regola della voce: «il commit locale non può
// mai essere presentato come online», perché qui il commit locale non entra
// affatto.
//
// ── PERCHÉ UN TENTATIVO FALLITO NON AVANZA LA RICEVUTA ──
// Per costruzione. La riga nasce durante il build: un build che fallisce non
// produce nessun deployment, e una ricevuta che non nasce non può né mentire
// né avanzare. Un rollback riporta in vita la build vecchia, che mostra la
// ricevuta vecchia — cioè la verità di ciò che di nuovo serve le richieste.
//
// ── L'ORA È QUELLA DELLA COSTRUZIONE, E LO DICE ──
// «Ultimo aggiornamento» è l'istante in cui questa build è stata prodotta, non
// il momento esatto in cui Vercel l'ha promossa: fra i due passano di norma
// pochi minuti. È la fonte più onesta disponibile senza chiamare le API di
// Vercel con un token, e la scelta è scritta qui perché nessuno la scopra
// leggendo il codice aspettandosi altro.
//
// ⚠️ FUORI DA VERCEL LA RICEVUTA NON ESISTE. Un build locale (staging, dev)
// non ha VERCEL_GIT_COMMIT_SHA né VERCEL_ENV=production: le stringhe restano
// vuote e `onlineReceipt()` torna null. Non è un caso limite da gestire, è la
// regola: una build che non viene distribuita non può sapere che cosa sia
// online, e inventarlo sarebbe esattamente il difetto che la voce 137 chiude.
// ─────────────────────────────────────────────────────────────────────────────

export interface OnlineReceipt {
  /** Commit completo (40 cifre esadecimali) della build distribuita. */
  commit: string;
  /** Le prime 8 cifre del commit, come le mostra il pannello. */
  commitBreve: string;
  /** Numero di versione CalVer della build, per esempio `v2026.08.16`. */
  versione: string;
  /** Istante della costruzione, ISO UTC. */
  distribuitoIl: string;
  /** Lo stesso istante in italiano, ora di Roma: «16/08/2026 alle 09:41». */
  aggiornataTesto: string;
}

const SHA40 = /^[0-9a-f]{40}$/;

const partiItaliane = (istante: Date, opzioni: Intl.DateTimeFormatOptions) => {
  const formato = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    ...opzioni,
  });
  const parti: Record<string, string> = {};
  for (const parte of formato.formatToParts(istante)) {
    parti[parte.type] = parte.value;
  }
  return parti;
};

/** L'anno-mese-giorno italiano di un istante, come `2026.08.16`. */
export const dataVersione = (istante: Date): string => {
  const parti = partiItaliane(istante, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return `${parti.year}.${parti.month}.${parti.day}`;
};

/** Un istante in italiano, ora di Roma: «16/08/2026 alle 09:41». */
export const istanteItaliano = (istante: Date): string => {
  const parti = partiItaliane(istante, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${parti.day}/${parti.month}/${parti.year} alle ${parti.hour}:${parti.minute}`;
};

/**
 * Costruisce la ricevuta dai tre valori cotti nel build. Torna `null` — mai
 * un'imitazione — se l'ambiente non è un build di produzione Vercel con un
 * commit valido e un istante leggibile.
 */
export const buildOnlineReceipt = (
  commit: string,
  ambiente: string,
  costruitoIl: string,
): OnlineReceipt | null => {
  if (ambiente !== "production") return null;
  if (!SHA40.test(commit)) return null;
  const istante = new Date(costruitoIl);
  if (Number.isNaN(istante.getTime())) return null;
  return {
    commit,
    commitBreve: commit.slice(0, 8),
    versione: `v${dataVersione(istante)}`,
    distribuitoIl: istante.toISOString(),
    aggiornataTesto: istanteItaliano(istante),
  };
};

/** La ricevuta della build che sta servendo le richieste, o `null`. */
export const onlineReceipt = (): OnlineReceipt | null =>
  buildOnlineReceipt(
    process.env.DEPLOY_COMMIT ?? "",
    process.env.DEPLOY_ENV ?? "",
    process.env.DEPLOY_BUILT_AT ?? "",
  );
