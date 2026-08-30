// ─────────────────────────────────────────────────────────────────────────────
// GLI ARTICOLI SCRITTI DAL PANNELLO (30/7).
//
// ── NESSUNA TABELLA NUOVA, E QUINDI NESSUN PULSANTE DA PREMERE ──
// Un articolo è una riga di **`page_content`** con chiave `blog:<slug>`, la
// tabella versionata dell'editor delle pagine (migrazione del 25/7). È la
// scoperta che ha reso questa voce un pomeriggio invece di una giornata:
// niente migrazione significa niente «Esegui la migrazione» in produzione, che
// è la cosa che di solito blocca una consegna.
//
// In regalo arriva anche il **versionamento**: ogni salvataggio inserisce una
// riga nuova invece di sovrascrivere, quindi un articolo modificato conserva le
// versioni precedenti senza che noi si scriva una riga.
//
// ── CHI VINCE FRA PANNELLO E MODULO DATI ──
// **Il pannello.** `src/lib/blog.ts` resta come **seme**: così le pagine
// funzionano anche a database muto, che è la stessa regola di resilienza già
// applicata alla roadmap pubblica e ad `/attestato`. Un articolo scritto dal
// pannello con lo stesso slug di uno del modulo lo sostituisce.
//
// ── LA LETTURA È IN CACHE, E NON È UN DETTAGLIO ──
// `/blog` è una pagina pubblica: una lettura del database per visitatore,
// moltiplicata per ogni crawler, è **esattamente** il modo in cui il 26/7 è
// finita la quota di Neon. Qui c'è `unstable_cache` con la sua etichetta, e il
// salvataggio la invalida — quindi un articolo pubblicato si vede subito senza
// che la pagina legga il database a ogni apertura.
// ─────────────────────────────────────────────────────────────────────────────
import { revalidateTag, unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { ARTICOLI, type Articolo } from "@/lib/blog";
import {
  chiaveArticolo,
  eArchiviato,
  MARCATORE_ARCHIVIATO,
  sanificaArticolo,
  slugDaChiave,
  slugValido,
} from "@/lib/blog-sanitize";

/** L'etichetta della cache: il salvataggio la invalida, e basta quella. */
export const TAG_BLOG = "blog-articoli";

/** Quanti articoli si leggono. Un blog non ne ha mille, e un tetto serve. */
const MAX_ARTICOLI = 200;

/**
 * Gli articoli salvati dal pannello. Mai lancia: a database muto torna vuoto,
 * e chi chiama resta col solo seme — cioè col blog di ieri, non con una pagina
 * di errore.
 */
const leggiSalvati = async (): Promise<Articolo[]> => {
  try {
    // Una riga per slug, la PIÙ RECENTE: la tabella è versionata, quindi senza
    // `DISTINCT ON` si otterrebbero anche le versioni vecchie — cioè lo stesso
    // articolo più volte, con testi diversi.
    const risultato = await db.execute(sql`
      SELECT DISTINCT ON ("page") "page", "content"
      FROM "page_content"
      WHERE "page" LIKE 'blog:%'
      ORDER BY "page", "createdAt" DESC
      LIMIT ${MAX_ARTICOLI}
    `);
    const fuori: Articolo[] = [];
    for (const riga of rowsOf(risultato) as Record<string, unknown>[]) {
      const slug = slugDaChiave(riga.page);
      if (!slug) continue;
      let grezzo: unknown = riga.content;
      if (typeof grezzo === "string") {
        try {
          grezzo = JSON.parse(grezzo);
        } catch {
          continue;
        }
      }
      // La lapide di un articolo archiviato: la riga più recente per questo
      // indirizzo dice «non c'è più», quindi non si aggiunge. E siccome è la
      // più recente, ripubblicare lo stesso slug lo riporta in vita da sé.
      if (eArchiviato(grezzo)) continue;
      // Si risanifica in LETTURA e non solo in scrittura: una riga scritta da
      // una versione precedente del codice, o toccata a mano nel database, non
      // deve poter arrivare alla pagina pubblica.
      const articolo = sanificaArticolo({ ...(grezzo as object), slug });
      if (articolo) fuori.push(articolo);
    }
    return fuori;
  } catch {
    return [];
  }
};

const leggiSalvatiInCache = unstable_cache(leggiSalvati, ["blog-articoli-v1"], {
  revalidate: 300,
  tags: [TAG_BLOG],
});

/**
 * Tutti gli articoli: il seme del modulo dati più quelli del pannello, che
 * vincono a parità di slug. Ordinati dal più recente.
 */
export const tuttiGliArticoli = async (): Promise<Articolo[]> => {
  const salvati = await leggiSalvatiInCache();
  const perSlug = new Map<string, Articolo>();
  for (const a of ARTICOLI) perSlug.set(a.slug, a);
  for (const a of salvati) perSlug.set(a.slug, a);
  return [...perSlug.values()].sort((a, b) => (a.data < b.data ? 1 : -1));
};

/** Un articolo per slug, con la stessa precedenza. */
export const articoloPubblico = async (slug: string): Promise<Articolo | undefined> =>
  (await tuttiGliArticoli()).find((a) => a.slug === slug);

/**
 * Salva un articolo. Torna `false` se la tabella non c'è: il pannello lo dice
 * invece di far credere di aver pubblicato.
 */
export const salvaArticolo = async (
  articolo: Articolo,
  autore: string | null,
): Promise<boolean> => scriviRiga(articolo.slug, JSON.stringify(articolo), autore);

/**
 * Toglie un articolo dal sito senza cancellare niente: vedi la nota su
 * `MARCATORE_ARCHIVIATO`. Ripubblicare lo stesso slug lo riporta in vita.
 */
export const archiviaArticolo = async (
  slug: string,
  autore: string | null,
): Promise<boolean> => scriviRiga(slug, JSON.stringify(MARCATORE_ARCHIVIATO), autore);

// ── LE BOZZE (voce 265, 31/8) ───────────────────────────────────────────────
// L'AI NON pubblica mai: il risultato della generazione atterra sotto una
// chiave SUA, `blog-bozza:<slug>`, e le rotte pubbliche del blog non la
// guardano mai. È la stessa tabella — niente migrazioni — e la sicurezza è
// nella chiave: `leggiSalvati` legge `LIKE 'blog:%'` e poi passa ogni chiave
// da `slugDaChiave` → `slugValido`, che rifiuta i due punti: `bozza:qualcosa`
// non è mai uno slug valido, quindi una bozza NON PUÒ trapelare sul sito
// nemmeno per il bug più stupido. Pubblicare è un gesto a parte di Marco.
//
// La struttura è un `Articolo` identico: «Modifica» nel pannello lo carica
// nello stesso form di sempre, e «Pubblica» lo riscrive sotto `blog:<slug>` e
// archivia la bozza.

/** La chiave della bozza di uno slug. */
export const chiaveBozza = (slug: string): string => `blog-bozza:${slug}`;

const scriviBozza = async (
  slug: string,
  contenuto: string,
  autore: string | null,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "page_content" ("id", "page", "content", "authorId")
      VALUES (
        ${crypto.randomUUID()},
        ${chiaveBozza(slug)},
        ${contenuto},
        ${autore}
      )
    `);
    return true;
  } catch {
    return false;
  }
};

/** La bozza atterra qui. Nessuna invalidazione della cache pubblica: il sito
 * non cambia, perché il sito non la vede. */
export const salvaBozza = async (
  articolo: Articolo,
  autore: string | null,
): Promise<boolean> => scriviBozza(articolo.slug, JSON.stringify(articolo), autore);

/** Le bozze in attesa di una persona che decida. Le più recenti per slug. */
export const tutteLeBozze = async (): Promise<Articolo[]> => {
  try {
    const risultato = await db.execute(sql`
      SELECT DISTINCT ON ("page") "page", "content"
      FROM "page_content"
      WHERE "page" LIKE 'blog-bozza:%'
      ORDER BY "page", "createdAt" DESC
      LIMIT ${MAX_ARTICOLI}
    `);
    const fuori: Articolo[] = [];
    for (const riga of rowsOf(risultato) as Record<string, unknown>[]) {
      let grezzo: unknown = riga.content;
      if (typeof grezzo === "string") {
        try {
          grezzo = JSON.parse(grezzo);
        } catch {
          continue;
        }
      }
      if (eArchiviato(grezzo)) continue;
      const bozza = grezzo as Record<string, unknown>;
      const slug = slugValido(bozza.slug);
      if (!slug) continue;
      const articolo = sanificaArticolo({ ...bozza, slug });
      if (articolo) fuori.push(articolo);
    }
    return fuori.sort((a, b) => (a.data < b.data ? 1 : -1));
  } catch {
    return [];
  }
};

/** Pubblicata a mano: la riga pubblica entra e la bozza esce dall'elenco. */
export const pubblicaBozza = async (
  articolo: Articolo,
  autore: string | null,
): Promise<boolean> => {
  const pubblicato = await salvaArticolo(articolo, autore);
  if (!pubblicato) return false;
  // La lapide sulla bozza: come per gli articoli, «non c'è più» senza
  // cancellare lo storico.
  await scriviBozza(articolo.slug, JSON.stringify(MARCATORE_ARCHIVIATO), autore);
  return true;
};

/** Scartata: la lapide basta, lo storico resta. */
export const archiviaBozza = async (
  slug: string,
  autore: string | null,
): Promise<boolean> => scriviBozza(slug, JSON.stringify(MARCATORE_ARCHIVIATO), autore);

/** L'unico punto che scrive in `page_content` per il blog, e che invalida. */
const scriviRiga = async (
  slug: string,
  contenuto: string,
  autore: string | null,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "page_content" ("id", "page", "content", "authorId")
      VALUES (
        ${crypto.randomUUID()},
        ${chiaveArticolo(slug)},
        ${contenuto},
        ${autore}
      )
    `);
    // Senza questa riga l'articolo esisterebbe nel database e non comparirebbe
    // sul sito per cinque minuti: chi ha premuto «pubblica» penserebbe che non
    // ha funzionato, e premerebbe di nuovo.
    revalidateTag(TAG_BLOG);
    return true;
  } catch {
    return false;
  }
};
