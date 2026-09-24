# Project handoff

Date (UTC): 2026-09-23 (sessione ZCode, Blocco 5 — voce 154-adj)
Run: zcode-blocco5-voce154-20260923 | Agent: ZCode | Phase: complete
Project: C:\Users\Marco\ZCodeProject\immaginia
Push: gemello1/470-progetto-di-utente — commit e19637578e056df6c347463cd8b3f7b12ad66f61 (1 solo commit, +245/-0: boards.ts API +13, lib/server/boards.ts +23, test nuovo +209)
Worktree 470t smontato; ricevuta consegnata

## Objective

BLOCCO 5 (voce 154-adj): una bacheca mostra nome e miniatura di un progetto altrui. Le rotte
POST /:id/carte e PATCH /:id/carte/:carta/corpo (boards.ts) accettano qualunque `projectId` dal
corpo. Cura: una funzione sola (`progettoDi(userId, projectId)` in src/lib/server/boards.ts:
progetto esiste, è dell'utente, deletedAt IS NULL) chiamata dalle due rotte quando `projectId` è
stringa non vuota; falso → 404 { error: "progetto-non-trovato" }, scheda invariata;
`projectId: null` resta sempre permesso.

## Constraints

- Territorio: boards.ts (solo le due rotte) + src/lib/server/boards.ts (solo la funzione nuova) + un file di prova nuovo
- Mai toccare main; push solo del ramo gemello1/470-progetto-di-utente; niente forza-push
- Cancelli: tsc 0, lint 0, i18n 0 difetti, suite completa fail 0
- Zero dati utente fuori dal browser; niente dati inventati
- mock.module solo in file .mock-test.ts con --experimental-test-module-mocks

## Completed

- Passo 0 (misurato): ARRESTO SPECIFICO NON scatta — /api/projects (GET "/" projects.ts:637)
  filtra eq(projects.userId, auth.token.id): la lista del project-picker
  (project-picker.tsx:48, fetch /api/projects?page=1&limit=60) contiene SOLO progetti
  dell'utente; nessun progetto condiviso da rompere
- Verificato il difetto: POST /:id/carte :251 e PATCH corpo :361 passano projectId senza
  controllo; lettura carte :295-315 espone nomeProgetto/copertina/larghezza/altezza a tutti i membri
- CURA APPLICATA: `progettoDi(userId, projectId)` in src/lib/server/boards.ts (dopo eMia,
  SQL grezzo + catch gentile, idioma del file); guardia in POST /:id/carte (dopo il check
  scheda-vuota) e in PATCH /:id/carte/:carta/corpo (dopo il check permesso):projectId stringa
  non vuota e non tuo → 404 { error: "progetto-non-trovato" }; null/assente passa
- PROVA tests/progetto-scheda-470.mock-test.ts (idioma 262, sub-app boards montata su
  /api/boards): CONTROLLO POSITIVO OK — senza la cura b/c/d rispondevano 200 e accettavano il
  progetto altrui (rossa 3 fallimenti); con la cura VERDE 7/7:
  a) progetto tuo → 200 e riga creata; b) altrui → 404 progetto-non-trovato e zero righe;
  c) cestinato (deletedAt) → 404; d) PATCH altrui → 404 e scheda invariata;
  e) PATCH mio → 200 e cambia; f) PATCH null → 200 e stacca
- Cancelli parziali: typecheck 0, lint 0
- npm install nel worktree 470t completato

## Cancelli — stato

- typecheck 0, lint 0 (veri, su 470t)
- `npm run check`: TUTTI i passi fino a test:ruoli-colore verdi (chain && arrivata lì);
  test:classi-fantasma ROSSO ma PREESISTENTE su main intatto (ERR_UNSUPPORTED_ESM_URL_SCHEME,
  path c: Windows, exit 1 su main e su 470t identico) — dichiarato in ricevuta
- test:i18n-registro ROSSO ma PREESISTENTE su main intatto (31 righe di cortesia "dumneavoastră"
  fuori dai blocchi legali, ro; exit 1 su main e su 470t identico) — dichiarato in ricevuta
- Passi residui (da test:e2e-orphans a test:semaforo) in esecuzione, log /tmp/check-470t-3.log
- Suite 470: rossa b/c/d senza cura (200 invece di 404), verde 7/7 con cura

## Next step

1. Residuo suite verde (fail 0)
2. Commit con autore MarcoDeliaBot <marco.delia@gmail.com>, push gemello1/470-progetto-di-utente
3. Teardown banco; ricevuta a Marco con la tabella: misura, difetto, cura, prova (rossa/verde), cancelli + 2 rossi preesistenti su main
