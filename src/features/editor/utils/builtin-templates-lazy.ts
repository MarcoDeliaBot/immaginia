import type { BuiltinTemplate } from "@/features/editor/data/builtin-templates";

// ---------------------------------------------------------------------------
// CARICAMENTO DIFFERITO DEL CATALOGO BUILT-IN (budget di peso dell editor).
//
// builtin-templates.ts porta con se il payload serializzato di TUTTI i design
// versionati nel repo (builtin-mega-sale, builtin-summer-fest, builtin-coffee
// -menu, builtin-menu-rilievo, ...): decine di KB di fabric JSON. Non serve
// all apertura dell editor. Serve solo quando la persona apre il pannello
// "templates". Prima l import statico dentro template-sidebar finiva comunque
// in un chunk condiviso attribuito all insieme "editor-open", perche il
// bundler lo issava fuori dal boundary lazy del pannello.
//
// Qui il catalogo diventa un import() annidato, avviato al montaggio del
// pannello (gesto utente: il pannello e montato solo quando activeTool ===
// "templates"). Cosi il payload vive nel proprio chunk, caricato dopo l
// apertura, e non pesa piu sul budget editor-open. La stessa tecnica ha gia
// funzionato per shape-text (chunk 8622) e per la libreria creativa (chunk
// 8357).
//
// Contratti preservati:
//  - i dati sono IDENTICI a BUILTIN_TEMPLATES (stesso modulo, stessi id): non
//    duplichiamo ne omettiamo template.
//  - solo il TIPO e importato staticamente (import type, cancellato a compile
//    time): non riporta il valore nel grafo iniziale.
//  - nessuna rejection inghiottita: se l import fallisce la promise resta
//    rejected e il chiamante mostra un errore esplicito, non un pannello vuoto.
//  - cache di modulo: la prima apertura avvia l import(), le successive
//    riusano la stessa promise (import() e comunque idempotente lato bundler).
// ---------------------------------------------------------------------------

let cataloguePromise: Promise<BuiltinTemplate[]> | null = null;

export const loadBuiltinTemplates = (): Promise<BuiltinTemplate[]> => {
  if (!cataloguePromise) {
    cataloguePromise = import(
      "@/features/editor/data/builtin-templates"
    ).then((m) => m.BUILTIN_TEMPLATES);
  }
  return cataloguePromise;
};
