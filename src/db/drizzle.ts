import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

// ─────────────────────────────────────────────────────────────────────────────
// LA CONNESSIONE AL DATABASE, E I TRE CASI CHE NON SONO DUE (2/8).
//
// ── PERCHÉ ESISTE UN RIPIEGO ──
// Neon valida la stringa già all'import. Durante `next build` le route vengono
// caricate anche senza eseguire query — la CI, per esempio, non passa nessuna
// `DATABASE_URL` — e una URL locale non raggiungibile evita il crash di
// compilazione, mentre ogni uso reale continua a richiedere la connessione
// dell'ambiente. Non contiene credenziali né servizi reali.
//
// ── ⚠️ IL DIFETTO CHE QUESTO BLOCCO CHIUDE ──
// Il ripiego era scritto così:
//
//     process.env.DATABASE_URL?.trim() ?? "postgresql://build:build@…"
//
// `??` guarda soltanto `null` e `undefined`: una stringa **vuota** gli passa
// davanti e arriva intatta a `neon()`. E `.trim()` allarga il buco, perché
// riduce a `""` anche un valore fatto di soli spazi. Così una variabile
// PRESENTE MA VUOTA finisce a `neon()`, che risponde:
//
//     No database connection string was provided to `neon()`.
//     Perhaps an environment variable has not been set?
//
// Cioè manda a cercare una variabile che **c'è**. È successo davvero il 2/8 sul
// primo deployment del sito di prova: un incolla che non aveva attecchito nel
// pannello Vercel aveva lasciato il campo vuoto, e quel messaggio ha fatto
// sospettare cinque cause diverse — tutte sbagliate — prima che qualcuno
// misurasse. Assente e vuota **non sono lo stesso caso**, e un errore che le
// confonde costa più di uno che tace.
//
// ── ⚠️ PERCHÉ NON BASTA CAMBIARE `??` IN `||` ──
// Sarebbe una riga sola e sarebbe sbagliato: farebbe scattare il ripiego anche
// sul vuoto, la build **passerebbe**, e verrebbe pubblicato un sito che non
// raggiunge nessun database. Un verde che nasconde una configurazione rotta è
// peggio di un rosso che la nomina. Qui il rosso c'era già: gli mancava solo di
// dire la verità.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * La URL di ripiego per il build. Non è raggiungibile e non contiene niente:
 * serve solo a far caricare i moduli quando la connessione vera non c'è.
 */
const RIPIEGO_BUILD = "postgresql://build:build@127.0.0.1:5432/immaginia";

/**
 * ⚠️ PURA, ED È IL PUNTO: distinguere «assente» da «vuota» è la parte che si
 * sbaglia, e si verifica contando invece di aspettare un deployment.
 *
 * - `undefined` (variabile **assente**) → ripiego, com'è sempre stato;
 * - `""` o soli spazi (**presente e vuota**) → si ferma, dicendo cos'è;
 * - una stringa vera → quella, ripulita dagli spazi ai bordi.
 */
export const risolviConnessione = (grezza: string | undefined): string => {
  const connessione = grezza?.trim();
  if (grezza !== undefined && !connessione) {
    throw new Error(
      "DATABASE_URL è impostata ma VUOTA. Non è «non impostata»: la variabile " +
        "esiste e non contiene un valore. Nessuno la imposta a vuoto apposta — " +
        "di solito è un incolla che non ha attecchito nel pannello. Controlla il " +
        "valore per l'ambiente di QUESTO deployment (Production o Preview): il " +
        "campo salvato deve mostrare un valore mascherato, non essere vuoto.",
    );
  }
  return connessione ?? RIPIEGO_BUILD;
};

const sql = neon(risolviConnessione(process.env.DATABASE_URL));
export const db = drizzle(sql);
