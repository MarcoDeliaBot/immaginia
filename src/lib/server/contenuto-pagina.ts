// ─────────────────────────────────────────────────────────────────────────────
// IL CONTENUTO CHE UNA PAGINA PUBBLICA DEVE MOSTRARE (voce 90).
//
// Un solo posto da cui le pagine leggono, così la regola del fallback è scritta
// una volta invece di undici: se non c'è contenuto, o il database tace, →
// `null`, e la pagina usa i suoi testi.
//
// ── CHI LA CHIAMA, E L'ECCEZIONE CHE VA DETTA ──
// La chiamano le dieci landing aggiunte dalla voce 90. **La home no**: legge
// `getPublishedPageContent("home")` per conto suo dentro
// `app/(marketing)/localized-landing.tsx`, dove il contenuto va fuso con
// l'HTML della landing e con le traduzioni. Quel percorso esiste da luglio,
// funziona, ed è materia della voce 44: farlo convergere qui vorrebbe dire
// entrare in quel lavoro, non chiudere questo.
//
// Quindi la regola della voce 90 non è «tutte chiamano questa funzione», ma:
// **ogni slug di `EDITABLE_PAGES` ha un consumer pubblico che legge il
// contenuto pubblicato** — per dieci è questa funzione, per la home è la
// lettura diretta nello store. `tests/pagine-collegate.test.ts` verifica la
// corrispondenza in questa forma, accettando entrambe le strade.
// ─────────────────────────────────────────────────────────────────────────────
import type { EditablePage, PageContent } from "@/lib/page-content";
import { getPublishedPageContent } from "@/lib/server/page-content-store";

/**
 * Il contenuto pubblicato per questa pagina, o `null`.
 *
 * Non lancia mai. Una landing che esplode perché il database è in manutenzione
 * sarebbe un guasto molto peggiore di una landing senza la sezione nuova: il
 * `catch` qui è la seconda rete sotto quella già presente nello store.
 */
export const contenutoPubblicatoDiPagina = async (
  page: EditablePage,
): Promise<PageContent | null> =>
  getPublishedPageContent(page).catch(() => null);
