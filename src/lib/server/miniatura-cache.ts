// ─────────────────────────────────────────────────────────────────────────────
// IL TAG DELLA CACHE DELLE MINIATURE, IN UN POSTO SOLO (26/8).
//
// La rotta `/api/img/template/[id]` legge la miniatura attraverso
// `cachedPublicRead` con TTL di un'ora, e chi scrive le miniature
// (`templates-semina.ts`) deve buttare QUESTA cache — altrimenti chi ripara
// guarda /modelli, non vede niente cambiare, e non sa se ha sbagliato lui o
// il programma (misurato il 26/8: 23 righe riparate, 8 schede ancora rotte
// a schermo, di cui 3 già a posto nel database).
//
// La stringa sta scritta QUI e da nessun'altra parte: chi la copia a mano in
// due posti la vede divergere in silenzio, e una cache invalidata col tag
// sbagliato non protesta — semplicemente non si svuota. Stesso patto di
// `TAG_CONTENUTO_PAGINE` in `page-content-store.ts` e di `invalidaShortLink`
// in `short-link.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import { revalidateTag } from "next/cache";

/** L'etichetta sotto cui la rotta delle miniature registra le sue letture. */
export const TAG_MINIATURE_TEMPLATE = "template-thumb";

/** Invalida ogni miniatura in cache: chi scrive miniature la chiama, così la
    riparazione si VEDE subito invece che fra un'ora.
    ⚠️ Fuori da una richiesta Next può lanciare («Invariant: static generation
    store missing», la lezione di `page-content-core.ts`): il chiamante la
    avvolge, perché il suo guasto non deve mai negare una scrittura riuscita. */
export const invalidaMiniatureTemplate = () =>
  revalidateTag(TAG_MINIATURE_TEMPLATE);
