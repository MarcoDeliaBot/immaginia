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
//
// ⚠️ LA CACHE È DELLA PAGINA PUBBLICA, E RESTA SOLO LÌ. Il pannello legge da
// `getPageContentPerPannello`, che non passa dalla cache: vedere il titolo di
// ieri su un sito visitato da fuori costa cinque minuti di ritardo, vederlo nel
// pannello costa il lavoro di un collega. Non sono lo stesso compromesso.
// ─────────────────────────────────────────────────────────────────────────────
import { revalidateTag } from "next/cache";

import { db } from "@/db/drizzle";
import { cachedPublicRead } from "@/lib/server/cached-read";
import { creaStorePagine } from "@/lib/server/page-content-core";

export type { PageContentVersion } from "@/lib/server/page-content-core";

/** L'etichetta che invalida ogni lettura pubblica di contenuto di pagina. */
export const TAG_CONTENUTO_PAGINE = "contenuto-pagine";

const store = creaStorePagine({
  esegui: (query) => db.execute(query),
  // ⚠️ `db` è `neon-http`: ogni query è una chiamata HTTP a sé, e il driver
  // rifiuta esplicitamente le transazioni («No transactions support in
  // neon-http driver»). Un lock preso di lì si scioglierebbe subito. La
  // connessione che sa tenere un lock è `getDbTx`, ed è quella che il tetto
  // dello storage e i planner già usano.
  //
  // ⚠️ IMPORTATA A RICHIESTA, e non in cima al file: questo modulo lo importa
  // anche `localized-landing.tsx`, cioè ogni pagina pubblica. Il pool con
  // WebSocket serve solo a chi PUBBLICA — una manciata di richieste dal
  // pannello — e non deve entrare nel percorso di chi legge.
  inTransazione: async (corpo) => {
    const { getDbTx } = await import("@/db/drizzle-tx");
    const connessione = await getDbTx();
    return connessione.transaction((tx) => corpo((query) => tx.execute(query)));
  },
  invalida: () => revalidateTag(TAG_CONTENUTO_PAGINE),
});

/**
 * Contenuto pubblicato di una pagina, oppure `null` se non ne esiste uno.
 * `null` significa "usa i testi predefiniti", mai "mostra una pagina vuota".
 *
 * ⚠️ PER LE PAGINE PUBBLICHE. Chi deve poi **riscrivere** quel contenuto non
 * può usarla: passa da qui una risposta calcolata prima, e accoppiata a una
 * revisione fresca diventa il permesso di seppellire il lavoro di un altro.
 */
export const getPublishedPageContent = cachedPublicRead(
  "contenuto-pagina",
  store.leggiPubblicato,
  { tags: [TAG_CONTENUTO_PAGINE] },
);

/**
 * L'id dell'ultima versione pubblicata. **Non** passa dalla cache: serve a
 * decidere se un salvataggio è ancora buono, e una risposta vecchia di un
 * minuto direbbe di sì quando ormai è no.
 */
export const getPageContentRevision = store.revisione;

/**
 * Contenuto e revisione **della stessa riga**, per il pannello. Non passa dalla
 * cache e non può discordare: è una lettura sola.
 */
export const getPageContentPerPannello = store.leggiPerPannello;

/** Le ultime versioni di una pagina. */
export const getPageContentHistory = store.cronologia;

/** Salva una nuova versione e fa comparire il contenuto sul sito. */
export const savePageContent = store.salva;
