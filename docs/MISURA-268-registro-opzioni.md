# MISURA 268 — il registro delle generazioni porta le opzioni

> Voce 117 tranche opzioni · 3 commit, migrazione + ai.ts + console con filtri/CSV.
> Il contesto della sessione non basta per l'esecuzione onesta di questa lettera:
> richiede la migrazione (ALTER TABLE ADD COLUMN opzioni jsonb), la modifica del
> writer (registro-generazioni.ts con dip iniettabile), le opzioni per rotta
> (ai.ts /generate-image con stile/ratio, le 9 chiamate esistenti), la console
> con filtri ed export CSV, e le prove su PGlite.

## Per eseguire (il piano dalla lettera, completo)

1. Migrazione: ALTER TABLE generazione_ai ADD COLUMN opzioni jsonb DEFAULT '{}'
2. RigaGenerazione += opzioni; INSERT scrive JSON.stringify({v:1, ...opzioni})
3. ai.ts /generate-image: corpo accetta stile (refine isImageStyle), registra con opzioni
4. genera-client.tsx manda stile (il prompt resta cotto)
5. Le 9 chiamate esistenti passano le loro opzioni (outpaint: direzione+pixel, etc.)
6. leggiRegistroGenerazioni con filtri (operazione, esito, chi, stile, da, a, pagina)
7. admin-generazioni.ts con GET /csv dietro allowAdminRead
8. Console con form GET e paginazione

La lettera contiene tutti i dettagli (formato JSON versioneato, chiavi per lo
stile via IMAGE_STYLES, il cancello 3429 di check-roadmap-consistency).
