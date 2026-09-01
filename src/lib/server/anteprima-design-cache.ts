// ─────────────────────────────────────────────────────────────────────────────
// I TAG DELLE CACHE D'ANTEPRIMA DI /d/<id>, IN UN POSTO SOLO (voce 272 — M3).
//
// Quando l'autore RITIRA un design la riga sparisce subito e la pagina
// risponde 404 — ma le anteprime già in cache restavano: titolo e autore in
// `design-meta` per cinque minuti, la miniatura in `design-og` per un'ora
// (e la voce 263 ha messo l'id dello snapshot in mano a chi pubblica: quel
// link sopravviveva al ritiro). Chi ritira si aspetta che sparisca.
//
// Le stringhe stanno scritte QUI e da nessun'altra parte: chi le copia a mano
// in due posti le vede divergere in silenzio, e una cache invalidata col tag
// sbagliato non protesta — semplicemente non si svuota. Stesso patto di
// `TAG_MINIATURE_TEMPLATE` in `miniatura-cache.ts` (voce 232), di
// `TAG_CONTENUTO_PAGINE` in `page-content-store.ts` e di `invalidaShortLink`
// in `short-link.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import { revalidateTag } from "next/cache";

/** L'etichetta sotto cui `/d/[id]` registra titolo e autore (metadata OG). */
export const TAG_META_DESIGN = "design-meta";

/** L'etichetta sotto cui `/d/[id]/og-image` registra la miniatura. */
export const TAG_OG_DESIGN = "design-og";

/** Invalida le anteprime di /d/<id>: chi ritira una pubblicazione la chiama,
    così il ritiro si VEDE subito invece che fra cinque minuti (o un'ora).
    ⚠️ Fuori da una richiesta Next può lanciare («Invariant: static generation
    store missing», la lezione di `page-content-core.ts`): il chiamante la
    avvolge, perché il suo guasto non deve mai negare una scrittura riuscita. */
export const invalidaAnteprimeDesign = () => {
  revalidateTag(TAG_META_DESIGN);
  revalidateTag(TAG_OG_DESIGN);
};
