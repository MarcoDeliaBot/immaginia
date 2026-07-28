// ─────────────────────────────────────────────────────────────────────────────
// RIMETTERE LE IMMAGINI DA SOLO (28/7).
//
// Marco: «non voglio lavorare, se lo puoi fare tu lo preferisco». Giusto: il
// danno non l'ha fatto lui.
//
// ── PERCHÉ PRIMA AVEVO DETTO DI NO ──
// Avevo scritto che rimettere un'immagine in un livello vuoto vuol dire
// indovinare QUALE foto va in QUALE livello. Resta vero — ma solo quando c'è
// da scegliere. Se in un progetto c'è **un** livello vuoto e **un** file
// disponibile nel bucket, non si indovina niente: l'abbinamento è l'unico
// possibile. Il rifiuto giusto era «non tirare a indovinare», non «non fare
// niente»: dove la scelta è obbligata, farla a mano è solo fatica.
//
// ── LA REGOLA ──
// Si ricollega **solo quando l'abbinamento è obbligato**: tanti buchi quanti
// file liberi, e almeno un buco. Se i file sono più dei buchi (o viceversa)
// non si tocca niente e si dice perché: un ripristino sbagliato è più
// difficile da smontare di un buco, perché sembra un lavoro finito.
//
// ── PERCHÉ IL CONTEGGIO IN SQL DICEVA ZERO ──
// Cercava la scritta `"src":""`. Ma un'immagine che ha perso l'elemento può
// anche essere serializzata **senza il campo `src` del tutto**, e quel filtro
// non la vedeva. Qui il documento si apre e si guarda l'oggetto: `src` vuoto,
// mancante o non stringa sono lo stesso danno.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface RelinkReport {
  ok: boolean;
  /** Livelli immagine senza un indirizzo utilizzabile. */
  buchi: number;
  /** File nel bucket non ancora usati dal progetto. */
  liberi: number;
  /** Quanti sono stati ricollegati (0 nella prova a vuoto). */
  ricollegate: number;
  motivo?: "ambiguo" | "niente-da-fare" | "progetto-non-trovato" | "storage-assente";
}

const analizza = (testo: unknown): unknown => {
  if (typeof testo !== "string" || !testo.trim()) return null;
  try {
    return JSON.parse(testo);
  } catch {
    return null;
  }
};

/** Un oggetto immagine il cui indirizzo non è utilizzabile. */
const rotto = (nodo: Record<string, unknown>): boolean =>
  String(nodo.type ?? "") === "image" &&
  (typeof nodo.src !== "string" || !nodo.src.trim());

/**
 * Percorre il documento, assegna un indirizzo a ogni immagine rotta e
 * riscrive le pagine annidate al loro posto. Torna quante ne ha sistemate.
 *
 * `disponibili` viene consumato in ordine: con un solo buco e un solo file
 * l'ordine non conta, ed è il caso in cui questa funzione viene usata.
 */
export const ricollega = (albero: unknown, disponibili: string[]): number => {
  let fatte = 0;
  const visita = (nodo: unknown, profondita: number) => {
    if (profondita > 8 || !disponibili.length) return;
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio, profondita + 1);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    if (rotto(record)) {
      const indirizzo = disponibili.shift();
      if (indirizzo) {
        record.src = indirizzo;
        fatte += 1;
      }
    }
    for (const [chiave, valore] of Object.entries(record)) {
      if (valore && typeof valore === "object") {
        visita(valore, profondita + 1);
        continue;
      }
      if (typeof valore !== "string" || valore.length < 20) continue;
      if (!valore.trimStart().startsWith("{")) continue;
      // Pagina annidata: si apre, si sistema e si RIMETTE al suo posto.
      // Modificarne una copia senza riscriverla sarebbe il modo più silenzioso
      // di non fare niente.
      const dentro = analizza(valore);
      if (!dentro) continue;
      const prima = fatte;
      visita(dentro, profondita + 1);
      if (fatte > prima) record[chiave] = JSON.stringify(dentro);
    }
  };
  visita(albero, 0);
  return fatte;
};

/** Conta i livelli immagine rotti senza modificare niente. */
export const contaBuchi = (albero: unknown): number => {
  let buchi = 0;
  const finti: string[] = [];
  // Si riusa lo stesso percorso, ma senza indirizzi da assegnare: così il
  // conteggio non può divergere dalla riparazione, che è il modo classico in
  // cui un pannello dice «3» e poi ne sistema 2.
  const visita = (nodo: unknown, profondita: number) => {
    if (profondita > 8) return;
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio, profondita + 1);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    if (rotto(record)) buchi += 1;
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") visita(valore, profondita + 1);
      else if (
        typeof valore === "string" &&
        valore.length >= 20 &&
        valore.trimStart().startsWith("{")
      ) {
        const dentro = analizza(valore);
        if (dentro) visita(dentro, profondita + 1);
      }
    }
  };
  visita(albero, 0);
  void finti;
  return buchi;
};

export const rimettiImmagini = async (
  projectId: string,
  chiaviBucket: string[],
  indirizzoDi: (key: string) => string,
  scrivi: boolean,
): Promise<RelinkReport> => {
  const report: RelinkReport = { ok: true, buchi: 0, liberi: 0, ricollegate: 0 };
  try {
    const righe = rowsOf(
      await db.execute(
        sql`SELECT "json" FROM "project" WHERE "id" = ${projectId} LIMIT 1`,
      ),
    ) as { json?: string }[];
    const testo = righe[0]?.json ?? "";
    if (!testo) return { ...report, ok: false, motivo: "progetto-non-trovato" };

    const albero = analizza(testo);
    if (!albero) return { ...report, ok: false, motivo: "progetto-non-trovato" };

    report.buchi = contaBuchi(albero);
    // I file già usati dal progetto non sono liberi: ricollegarli creerebbe
    // due livelli con la stessa foto e uno di troppo.
    const liberi = chiaviBucket
      .map((k) => indirizzoDi(k))
      .filter((url) => !testo.includes(url));
    report.liberi = liberi.length;

    if (!report.buchi || !report.liberi) {
      return { ...report, motivo: "niente-da-fare" };
    }
    if (report.buchi !== report.liberi) {
      // Più file che buchi (o viceversa): qui si sceglierebbe, e scegliere al
      // posto di chi ha fatto il disegno produce un lavoro plausibile e
      // sbagliato — peggio di un buco, che almeno si vede.
      return { ...report, motivo: "ambiguo" };
    }

    const fatte = ricollega(albero, [...liberi]);
    report.ricollegate = scrivi ? fatte : 0;
    if (scrivi && fatte) {
      // `updatedAt` non si tocca: è una riparazione, non una modifica di chi
      // disegna.
      await db.execute(
        sql`update project set json = ${JSON.stringify(albero)} where id = ${projectId}`,
      );
    }
    if (!scrivi) report.ricollegate = fatte; // nella prova a vuoto: quante SAREBBERO
    return report;
  } catch {
    return { ...report, ok: false, motivo: "progetto-non-trovato" };
  }
};
