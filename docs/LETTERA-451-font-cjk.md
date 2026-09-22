# LETTERA 451 — VOCE 121: I TRE ALFABETI CHIUDONO I QUADRATINI
**Font · ramo `gemello1/451-font-cjk` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La misura 448 (fusa) ha arrestato con i numeri: chiudere i quadratini di ja/ko/zh richiede tre dipendenze nuove. **Marco ha deciso il 21/9: SÌ.** La proposta era già pronta in tre gesti — eseguila così.

## COSA DEVI FARE (i tre gesti della misura)
1. **`package.json`**: +3 devDependencies `@fontsource/noto-sans-jp`, `@fontsource/noto-sans-kr`, `@fontsource/noto-sans-sc` (5.3.0, peso 400 come misurato). Il vero costo, dichiarato: ~197 MB di node_modules per install (CI e Vercel comprese) — accettato da Marco.
2. **Le tre famiglie nel catalogo** con la regola `SUBSET_FAMIGLIA` estesa, **variante a fette del dizionario** (quella raccomandata: 137+69+242 = 448 KB nel repo invece di 18,8 MB di famiglie intere): la strada a richiesta della voce 37 già esiste (catalogo fonts.ts → prepara-font-public.mjs → carica-font.ts con unicode-range) — il pacchetto iniziale NON cresce di un byte, misuralo prima/dopo e mettilo in ricevuta.
3. **`tests/font-unicode-419.test.ts`**: SOLO `SCOPERTI_ATTESI` da `['ja','ko','zh']` a `[]` — la logica della prova non cambia di una riga. La misura ha già verificato che i glifi delle frasi del test sarebbero coperti tutti: ri-verificalo sul vero e dillo.

## TERRITORIO — puoi toccare SOLO
`package.json` (solo le tre devDependencies) · il catalogo font e lo script prepara-font · `tests/font-unicode-419.test.ts` (solo la costante) · le prove nuove se servono.

## DIVIETI SPECIFICI
- **Nessun file di font committato a mano**: passano solo i file generati da `prepara-font-public.mjs` (le fette referenziate).
- Il pacchetto iniziale non cresce: se cresce, è l'arresto.
- Le emoji restano a carico del sistema (chiudiamo gli alfabeti, non le faccine — dichiarato dalla misura).

## CONDIZIONI DI ARRESTO
- Se una delle tre famiglie non entra nella strada a richiesta esistente senza riscriverla → fermati col numero in mano.

## RICEVUTA
I byte prima/dopo di public/fonts e del pacchetto iniziale, l'esito del test 419 (da 3 scoperti a 0), la lista dei file generati, il conteggio node_modules.
