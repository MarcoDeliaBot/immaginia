// ─────────────────────────────────────────────────────────────────────────────
// DOVE STO GIRANDO, E A QUALE DATABASE SONO ATTACCATO (2/8 — sito di prova
// gemello).
//
// ── IL PERICOLO CHE QUESTO FILE ESISTE PER TOGLIERE ──
// Un sito di prova identico a quello vero è peggio di non averlo. Chi lo apre
// non ha **nessun modo** di sapere dove si trova: modifica un progetto
// convinto di provare, e se le variabili d'ambiente non sono separate sta
// scrivendo sui dati veri. Il difetto non dà nessun errore — è la definizione
// del guasto silenzioso.
//
// Su Vercel il `DATABASE_URL` si può impostare per **ambiente**; se lo si
// lascia su «tutti», l'anteprima parla al database di produzione. Non è un
// caso raro: è il comportamento **predefinito** di chi imposta una variabile
// senza pensarci.
//
// ── ⚠️ PERCHÉ UN'IMPRONTA E NON L'INDIRIZZO ──
// La domanda «è lo stesso database della produzione?» si risponde
// confrontando, non leggendo. Quindi esce un'**impronta**: otto caratteri di
// SHA-256 del solo `host`. Bastano a dire «uguale» o «diverso» e non servono a
// nessun altro — utente, password e nome del database non entrano nemmeno nel
// calcolo. Un indirizzo di database su una rotta pubblica sarebbe una cortesia
// a chi cerca superfici, e questa rotta la legge chiunque.
// ─────────────────────────────────────────────────────────────────────────────

import { createHash } from "node:crypto";

export type Ambiente = "produzione" | "prova" | "sviluppo";

/**
 * `VERCEL_ENV` la mette Vercel da sola: `production` per il dominio vero,
 * `preview` per ogni ramo diverso da quello di produzione. Non serve
 * configurare niente — ed è il motivo per cui il riconoscimento del gemello
 * non dipende da una variabile che qualcuno deve ricordarsi di impostare.
 */
export const ambienteEsecuzione = (
  env: Record<string, string | undefined> = process.env,
): Ambiente => {
  const vercel = env.VERCEL_ENV?.trim();
  if (vercel === "production") return "produzione";
  if (vercel === "preview") return "prova";
  if (vercel === "development") return "sviluppo";
  // Fuori da Vercel: se non è una build di produzione, è sviluppo.
  return env.NODE_ENV === "production" ? "produzione" : "sviluppo";
};

/**
 * Otto caratteri che identificano il database **senza descriverlo**.
 *
 * Torna `null` se non c'è una connessione o se non è leggibile: un'impronta
 * inventata sarebbe peggio di nessuna impronta, perché due `null` si
 * riconoscono e due valori sbagliati si confrontano.
 */
export const improntaDatabase = (
  connessione: string | undefined = process.env.DATABASE_URL,
): string | null => {
  const grezza = connessione?.trim();
  if (!grezza) return null;
  let host: string;
  try {
    // Solo il `host`: utente, password, nome del database e parametri restano
    // fuori dal calcolo, non solo fuori dall'output.
    host = new URL(grezza).host;
  } catch {
    return null;
  }
  if (!host) return null;
  return createHash("sha256").update(host).digest("hex").slice(0, 8);
};

export interface QuadroEsecuzione {
  ambiente: Ambiente;
  /** `true` solo sul dominio vero: è la condizione che nasconde l'avviso. */
  eProduzione: boolean;
  improntaDatabase: string | null;
}

export const quadroEsecuzione = (
  env: Record<string, string | undefined> = process.env,
): QuadroEsecuzione => {
  const ambiente = ambienteEsecuzione(env);
  return {
    ambiente,
    eProduzione: ambiente === "produzione",
    improntaDatabase: improntaDatabase(env.DATABASE_URL),
  };
};
