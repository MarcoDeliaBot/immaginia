// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DI PAGINA, COLLEGATI AL DATABASE VERO (25/7, rivisto voce 90).
//
// Qui c'è solo il **cablaggio**: quale database, quale cache. Le regole stanno
// in `page-content-core.ts`, che non importa né Next né il driver e quindi si
// può esercitare da una prova iniettandogli un esecutore finto.
//
// Regola non negoziabile, e vive nel cuore: **la pagina pubblica non deve mai
// dipendere da questa tabella per esistere**. Database muto, migrazione non
// passata, JSON illeggibile → testi predefiniti, come prima.
//
// ── PERCHÉ LA LETTURA È IN CACHE CON UN'ETICHETTA ──
// Le pagine modificabili sono passate da una a undici, e sono tutte rese a
// richiesta: una lettura non in cache sarebbe una query in più **a ogni visita
// di ogni landing**, cioè proprio ciò che `db-egress-audit` sorveglia.
// `revalidateTag` alla pubblicazione tiene insieme le due cose che altrimenti
// si escludono: poche query, e il contenuto che compare subito.
// ─────────────────────────────────────────────────────────────────────────────
import { revalidateTag } from "next/cache";

import { db } from "@/db/drizzle";
import { cachedPublicRead } from "@/lib/server/cached-read";
import { creaStorePagine } from "@/lib/server/page-content-core";

export type {
  PageContentVersion,
  StatoVersione,
} from "@/lib/server/page-content-core";

/** L'etichetta che invalida ogni lettura pubblica di contenuto di pagina. */
export const TAG_CONTENUTO_PAGINE = "contenuto-pagine";

const store = creaStorePagine({
  esegui: (query) => db.execute(query),
  invalida: () => revalidateTag(TAG_CONTENUTO_PAGINE),
});

/**
 * Contenuto pubblicato di una pagina, oppure `null` se non ne esiste uno.
 * `null` significa "usa i testi predefiniti", mai "mostra una pagina vuota".
 */
export const getPublishedPageContent = cachedPublicRead(
  "contenuto-pagina",
  store.leggiPubblicato,
  { tags: [TAG_CONTENUTO_PAGINE] },
);

/**
 * La bozza corrente: quello che il pannello sta preparando e che **nessun
 * visitatore vede**. Se non c'è una bozza più recente dell'ultima
 * pubblicazione, torna il pubblicato — così l'anteprima mostra sempre qualcosa
 * di sensato invece di una pagina che non corrisponde a niente.
 *
 * ⚠️ **Non è in cache, ed è voluto.** La legge solo il pannello, che deve
 * vedere quello che ha appena scritto: una lettura in cache mostrerebbe la
 * versione di prima proprio a chi sta lavorando.
 */
export const getDraftPageContent = store.leggiBozza;

/** Le ultime versioni di una pagina. */
export const getPageContentHistory = store.cronologia;

/** Una versione precisa, per ripristinarla. */
export const getPageContentVersion = store.leggiVersione;

/** Salva una nuova versione e fa comparire il contenuto sul sito. */
export const savePageContent = store.salva;

/**
 * Ripristina una versione precedente **pubblicandone una copia**.
 *
 * Non si cancella niente e non si riscrive niente: la storia è in sola
 * aggiunta, quindi anche un ripristino sbagliato si annulla ripristinando la
 * versione di prima. Costa qualche kilobyte e vale un ripensamento.
 */
export const restorePageContent = store.ripristina;
