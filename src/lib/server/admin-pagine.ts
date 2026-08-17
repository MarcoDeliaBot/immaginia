// ─────────────────────────────────────────────────────────────────────────────
// LE PAGINE DEL SITO, LATO SERVER (estratto da `api/admin.ts` il 13/8).
//
// Qui sta **che cosa** risponde il pannello quando chiede una pagina o una
// lingua; nella rotta resta **chi può chiederlo**. È lo stesso taglio già fatto
// per i ticket (`ticket-bozze.ts`, `admin-ticket-letture.ts`) e per i conteggi
// (`admin-conteggi.ts`): il controllo d'accesso non si mescola con la
// composizione dei dati, perché sono due cose che cambiano per ragioni diverse.
//
// ⚠️ E c'è una ragione concreta oltre all'ordine: `api/admin.ts` ha un tetto di
// 1040 righe in `check-quality-budgets.mjs`. Le due rotte nuove della voce 44 lo
// avrebbero sforato di sessanta. Il tetto non si alza: si paga il posto.
// ─────────────────────────────────────────────────────────────────────────────

import {
  getDraftPageContent,
  getPageContentHistory,
  getPublishedPageContent,
  restorePageContent,
  savePageContent,
  type StatoVersione,
} from "@/lib/server/page-content-store";
import {
  EDITABLE_PAGES,
  SEZIONI_PER_PAGINA,
  paginaUsaTema,
  sanitizePageContent,
  type EditablePage,
} from "@/lib/page-content";
import { logActivity } from "@/lib/activity";
import { SEZIONI_HOME } from "@/lib/home-sezioni";
import { LANDING_LOCALE_CODES, LANDING_LOCALES } from "@/lib/landing-locales";
import { catalogoImmagini } from "@/lib/server/home-asset";

/**
 * Tutto ciò che serve al pannello per aprire una pagina: il contenuto
 * pubblicato, la bozza in lavorazione, la storia, e — solo per la homepage —
 * il registro delle sezioni storiche con le lingue e il catalogo immagini.
 */
export const quadroPagina = async (page: EditablePage) => {
  const [content, bozza, history] = await Promise.all([
    getPublishedPageContent(page),
    getDraftPageContent(page),
    getPageContentHistory(page),
  ]);

  return {
    ok: true as const,
    page,
    label: EDITABLE_PAGES[page].label,
    path: EDITABLE_PAGES[page].path,
    pages: Object.entries(EDITABLE_PAGES).map(([key, value]) => ({
      key,
      ...value,
    })),
    // Le sezioni riscrivibili sono quelle di QUESTA pagina (voce 90). Il
    // pannello non deve offrire campi che il server poi scarta: prima mostrava
    // le cinque della home su ogni pagina, e su /prezzi quattro riscritture su
    // cinque si salvavano per poi non applicarsi da nessuna parte.
    sezioni: SEZIONI_PER_PAGINA[page] ?? [],
    // Se questa pagina il tema non lo applica, il pannello non deve nemmeno
    // mostrarne i comandi: un colore che si cambia e non si vede è una
    // promessa falsa, e il server lo scarta comunque.
    tema: paginaUsaTema(page),
    // `null` = la pagina usa i suoi testi predefiniti: il pannello lo dice.
    content,
    // La bozza in lavorazione. Uguale a `content` se non ce n'è una: il
    // pannello riparte da ciò che è pubblicato invece che da un foglio bianco.
    bozza,
    // ⚠️ `bozzaViva` NON si deduce confrontando i due oggetti: due contenuti
    // possono essere uguali e provenire da due righe diverse. Lo dice la
    // storia, che è l'unica a sapere qual è l'ultima riga e com'è nata.
    bozzaViva: history[0]?.stato === "bozza",
    // Il registro delle sezioni storiche (voce 44) e le lingue delle home. Il
    // pannello non li scrive a mano: una copia invecchierebbe al primo campo
    // aggiunto, e il pannello mostrerebbe un modulo che non corrisponde più
    // alla pagina.
    sezioniHome: page === "home" ? SEZIONI_HOME : [],
    lingue:
      page === "home"
        ? LANDING_LOCALE_CODES.map((codice) => ({
            codice,
            etichetta: `${LANDING_LOCALES[codice].market} · ${LANDING_LOCALES[codice].language}`,
          }))
        : [],
    immagini: page === "home" ? catalogoImmagini() : [],
    history: history.map((version) => ({
      id: version.id,
      createdAt: version.createdAt,
      blocks: version.content.blocks.length,
      stato: version.stato,
    })),
  };
};

/** L'esito di una scrittura, già pronto per la risposta della rotta. */
export interface EsitoScrittura {
  corpo: Record<string, unknown>;
  stato: 200 | 404 | 503;
}

/**
 * Salva una versione — bozza o pubblicata — e scrive nel registro attività.
 *
 * Restituisce il contenuto **ripulito**: il pannello vede subito che cosa è
 * stato davvero salvato invece di credere di aver salvato altro. Se una
 * destinazione è stata scartata perché esterna, si deve vedere in quel momento,
 * non alla visita successiva.
 */
export const salvaPagina = async (
  page: EditablePage,
  contenuto: unknown,
  stato: StatoVersione,
  autore: string | null,
): Promise<EsitoScrittura> => {
  const esito = await savePageContent({ page, content: contenuto, authorId: autore, stato });
  if (!esito.ok) return { corpo: { ok: false, error: esito.error }, stato: 503 };
  await logActivity(
    autore ?? "admin",
    stato === "bozza" ? "page_content_draft" : "page_content_publish",
    page,
  );
  return {
    // Ripulito **per questa pagina** (voce 90): la risposta mostra ciò che è
    // stato davvero conservato, riscritture scartate comprese.
    corpo: { ok: true, stato, content: esito.content ?? sanitizePageContent(contenuto, page) },
    stato: 200,
  };
};

/**
 * Ripristina una versione **pubblicandone una copia**: non cancella e non
 * riscrive niente, quindi anche un ripristino sbagliato si annulla
 * ripristinando la versione di prima, che è ancora lì.
 */
export const ripristinaPagina = async (
  page: EditablePage,
  versionId: string,
  autore: string | null,
): Promise<EsitoScrittura> => {
  const esito = await restorePageContent({ page, versionId, authorId: autore });
  if (!esito.ok) {
    return {
      corpo: { ok: false, error: esito.error },
      stato: esito.error === "versione non trovata" ? 404 : 503,
    };
  }
  await logActivity(autore ?? "admin", "page_content_restore", page);
  return { corpo: { ok: true, content: esito.content }, stato: 200 };
};
