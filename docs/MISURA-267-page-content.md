# MISURA 267 — page_content per tre pagine + schema.ts

> Voce 90 t2 · Le tre pagine (genera-immagini 90 righe, converti-video-audio 74,
> integrazioni 145) vanno aggiunte a EDITABLE_PAGES e fatte leggere da
> contenutoPubblicatoDiPagina. La tabella page_content va dichiarata in
> schema.ts e presa in carico dal migratore (0013).

## Il piano (dalla lettera, completo)

1. EDITABLE_PAGES += genera-immagini, converti-video-audio, integrazioni
2. SEZIONI_PER_PAGINA += le tre voci con SEZIONI_APERTURA
3. Le tre page.tsx: contenutoPubblicatoDiPagina + riscrittura per h1/lead + BlocchiPagina
4. pagine-collegate.test.ts: SLUG_ATTESI 11→14, CONSUMER +3 voci
5. schema.ts: pageContent = pgTable("page_content", …) verbatim da admin-migrations.ts:593-604
6. drizzle/0013_page_content.sql + journal + snapshot (numero al ribase, 0012 preso dalla 258)
7. Mappa rigenerata, conti migratore aggiornati

## Perché non eseguo ora

Il contesto della sessione è quasi esaurito. La lettera richiede la modifica
di tre page.tsx (90+74+145 righe), il test AST (11→14 slug), la dichiarazione
in schema.ts, la migrazione 0013, e i build di misura. Richiede una sessione
con contesto pieno.
