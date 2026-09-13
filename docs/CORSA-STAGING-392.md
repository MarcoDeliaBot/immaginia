# CORSA IN STAGING DELLE SMOKE CABLATE — lettera 392 (14/9/2026)

## Che corsa è

Le smoke cablate nei cancelli (famiglia 272→375 più le numerate precedenti)
erano state sviluppate e fatte girare sul server di sviluppo con le rotte
mockate: non avevano mai visto un **build di produzione** servito dal server
di staging. Questa corsa le ha girate **una per una** contro
`NEXT_PUBLIC_E2E=true npm run build` + `next start` (porta 3200, ramo
`claude/392-corsa-staging` da `origin/main` 9e1cfa19), invocazione diretta
`node e2e/<file>.mjs` (nessun retry del runner): la prima corsa in staging,
così com'è.

## ⚠️ La parte «col banco» è ARRESTATA (regola 2)

L'unico `DATABASE_URL` presente su questa macchina (`C:\immaginia\.env.local`,
del 10/8) viene **rifiutato da Neon**: `password authentication failed for
user 'neondb_owner'` (credenziali ruotate; i valori veri stanno sulla macchina
Linux, come scrive CLAUDE.md). Senza banco la parte «col banco» non parte:
**serve l'indirizzo del branch di sviluppo Neon** per completarla. Le smoke
che in corsa hanno mostrato di dipendere dal database sono segnate
**BANCO** nella tabella: non sono difetti del prodotto, sono la lista di
cosa si deve rigirare appena il banco c'è.

## L'elenco con esito (22 smoke: 17 di lettera + 5 numerate)

| # | smoke | esito in staging |
|---|---|---|
| 1 | test-diamante-272 | ✅ VERDE 10/10 |
| 2 | test-magic-punto-274 | ✅ VERDE 6/6 |
| 3 | test-sc-menu-274 | ✅ VERDE |
| 4 | test-template-avanzata-275 | ❌ ROSSA — **BANCO**: il clone non ricompare (lettura post-clona dal database) |
| 5 | smoke-foto-forma-276 | ✅ VERDE 6/0 |
| 6 | test-psd-pro-276 | ✅ VERDE |
| 7 | test-cestino-audio-277 | ✅ VERDE 8/8 |
| 8 | smoke-composizioni-277-browser | ✅ VERDE 19/0 |
| 9 | test-hero-livelli-280 | ✅ VERDE 5/5 |
| 10 | test-libro-due-sessioni-285 | ⚠️ FLAKY: rossa alla prima corsa (timeout sulla convergenza), **VERDE 11/11** alle corse successive |
| 11 | smoke-segnala-292 | ❌ ROSSA — **BANCO**: il thread di moderazione è vuoto senza database |
| 12 | test-pannello-scarica-297 | ✅ VERDE 12/12 |
| 13 | test-reel-automatico-339 | ✅ VERDE 8/0 |
| 14 | smoke-nuovo-cm-372 | ✅ VERDE 4/0 |
| 15 | smoke-resize-dpi-373 | ❌ ROSSA — **CURE-1** (sotto) |
| 16 | test-pdf-carta-374 | ❌ ROSSA — **CURE-2** (sotto) |
| 17 | test-elementi-vista-375 | ❌ ROSSA 10/15 — **CURE-3** (sotto) |
| 18 | test-guide-foglio-210 | ✅ VERDE 10/10 |
| 19 | test-forme-188 | ❌ ROSSA — **CURE-3** (stessa causa) |
| 20 | test-sottotitoli-256 | ❌ ROSSA — **CURE-4** (sotto) |
| 21 | test-foto-template-258 | ✅ VERDE |
| 22 | test-griglia-261 | ❌ ROSSA — **BANCO**: «la semina governa −1 template» senza database |

**Verde 13 · Rosse deterministiche 8 · Flaky 1.**

## Le cure aperte (difetti che la corsa ha scoperto)

- **CURE-1 — smoke-resize-dpi-373**: la smoke firma il token di sessione con
  `AUTH_SECRET` suo («segreto-373») che il runner di staging non usa →
  `POST /api/projects` risponde 401 e la smoke muore su `JSON.parse("Unauthorized")`
  (in più l'uscita è un crash libuv, exit 127, su Windows). Cure: leggere il
  segreto dall'ambiente del runner, o dichiarare il segreto per-smoke.
- **CURE-2 — test-pdf-carta-374**: la verifica della pagina PDF chiama
  `pdfinfo` (poppler), che su questa macchina non c'è (`spawnSync pdfinfo
  ENOENT`). Cure: prerequisito dichiarato (poppler) o check condizionale.
- **CURE-3 — test-elementi-vista-375 + test-forme-188**: le due smoke
  aspettano il default «lista semplice», ma la decisione di Marco del 14/9
  (9e1cfa19) ha rimesso **canva** come vista di default: 5 asserzioni della
  375 («prima apertura: lista semplice», «niente usati di recente», «niente
  card di categoria», «raggruppa per categoria», «l'ordine è quello del dato»)
  e la ricerca di `frames-section` della 188 non arrivano mai. I test unit
  erano stati allineati, le e2e no. Cure: allineare le due e2e (selezionare la
  vista lista prima delle asserzioni, o asserire il default nuovo).
- **CURE-4 — test-sottotitoli-256**: la fase «quota esaurita» non arriva in
  staging (timeout su `subs-transcribe-status`, deterministico qui, 5 check
  prima verdi). Da indagare: possibile dipendenza dal banco o dal mock del
  servizio di trascrizione.
- **FLAKY-285 — test-libro-due-sessioni-285**: rossa solo alla primissima
  corsa (pagina fredda), verde alle successive. Da tenere d'occhio, non è
  un difetto del prodotto.

## Le smoke BANCO (da rigirare appena il banco è raggiungibile)

`275` (clone), `261` (semina), `292` (thread moderazione) — più la riconferma
delle 22 con il banco dietro, che è la parte della lettera che resta aperta.
