# MISURA 176 — Calendario internazionale e fonti Pro (voce 123)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37`, esecutore Gemello 2 (glm 5.3).

**Verdetto in una riga**: la voce è MOLTO più costruita di «parziale» — tre
fonti vere (Google OAuth, ICS file, ICS feed) con il cancello Pro già lato
server su ogni rotta di scrittura; il residuo per «completa» NON è un cancello
né una fonte nuova, ma copertura linguistica (etichette PDF 12/36 lingue,
pannelli a ternari it/en) più tre passi operativi che una lettera di codice non
può fare. **Nessun file di produzione toccato: arresto al documento**
(«Cosa NON toccare» azionato — il possibile cancello piccolo NON esiste, come
dichiarato qui e non in ricevuta).

## (a) Quante e quali fonti sono supportate oggi

Tre tipi, tutti con ingesto server (`src/features/planner/planner-calendar-sources.ts:5`):
`"google" | "ics-upload" | "ics-feed"`.

- **Google Calendar**: OAuth in sola lettura con consenso separato, offline,
  PKCE e i due scope minimi (`planner-calendar-google.ts`, 308 righe; prove in
  `tests/planner-calendar-sources-server.test.ts:110,135`), callback con state
  consumato e allowlist rivalutata al ritorno
  (`src/app/api/[[...route]]/planner-calendar-sources.ts:209-236`).
- **ICS**: file caricato o feed URL — il feed è scaricato SOLO dal server con
  guardie SSRF (`feed-blocked`: rete privata, credenziali, HTTP, porte —
  `planner-calendar-fetch.ts` + prova a `...-server.test.ts:162`); il parsing
  ical.js conserva fuso, RRULE, EXDATE, RECURRENCE-ID e giornate intere
  (`planner-calendar-ics.ts`, prove 179-274).
- **Festività internazionali** ( Gratis, fuori dalle fonti Pro ): OpenHolidays
  con paese, DURATA e **suddivisioni regionali già collegate** — la rotta
  `/subdivisions` esiste (`planner-calendar.ts:43`, proxy verso OpenHolidays
  con 400 dedicato se il paese non le supporta) e la selezione è nel
  pannello impostazioni (`planner-calendar-settings.tsx:24-44`,
  `subdivisionCode` nello spec). **DOVE-SIAMO §64 è stantio** quando dice
  «aggiungere la selezione delle suddivisioni regionali»: è costruita.

## (b) La distinzione Pro/free esiste già, lato server

`src/lib/server/planner-calendar-access.ts` (76 righe) è il canone:

- limiti per piano: fonti **gratis 0 / pro 5 / ultra 20**, connessioni Google
  **0 / 2 / 5** (`PLANNER_CALENDAR_SOURCE_LIMITS` e `_CONNECTION_LIMITS`,
  righe 3-12);
- `assertPlannerCalendarPaidAccess` su OGNI rotta di scrittura: creazione
  connessione e fonti (route righe 234, 306, 366), sincronizzazione (493),
  PATCH (439) con la sfumatura corretta — un piano decaduto può SOLO
  `{enabled: false}` (`plannerCalendarPatchNeedsPaidAccess`, access.ts:69-73,
  applicata a route:436);
- il browser non decide mai: snapshot con fonti/eventi respinto al salvataggio,
  alla copia e all'export server (`assertPlannerCalendarSnapshotAccess` a
  `planners.ts:228,281,361` e `planner-export.ts:82`);
- privacy «solo occupato» redatta PRIMA della risposta (`redactPlannerCalendarEvents`,
  access.ts:52-57, prova server:69).

La UI è già Pro-aware: badge «PRO», schermata «Gratis conserva il Planner
semplice» con upsell, contatore `fonti/limite`, messaggio dedicato se Google
non è configurato (`planner-calendar-sources-panel.tsx:356-405`).

**Nessun cancello mancante**: le due DELETE senza assert (route:449,465) sono
volontarie — la rimozione non dà nulla e un decaduto può solo spegnere. Le
rotte di lettura mostrano la capability senza aprirla.

## (c) Cosa manca esattamente per «completa»

1. **Etichette PDF in tutte le lingue — 24 lingue in fallback inglese.**
   `src/features/planner/planner-theme.ts`: `LABELS` copre 12 lingue
   (en, it, es, fr, de, pt, nl, pl, ar, zh, ja, ko, righe 34-49) su
   `CODICI_LINGUA` = 36 (`src/lib/i18n/lingue.ts:22-29`); il fallback è
   esplicito (`getPlannerLabels` riga 57, `plannerUsesEnglishLabelFallback`
   riga 55). Manca: etichette tipo `addCalendar` per le altre 24 (be, bg, ca,
   cs, da, el, et, eu, fi, ga, hr, hu, is, lt, lv, mt, no, ro, ru, sk, sl, sq,
   sv, uk). L'etichetta finisce DENTRO il PDF (usata a `planner-pdf.ts:972`).
2. **I due pannelli calendario non parlano il dizionario i18n.**
   `planner-calendar-settings.tsx:33` (26 ternari `it ? … : …`) e
   `planner-calendar-sources-panel.tsx:115` (44 ternari): 70 punti a due
   lingue, **zero import da `@/lib/i18n`** (misurato). Il buco è già nel
   TABELLONE per settings; questa misura lo estende al pannello fonti (peggio:
   44 ternari).
3. **v58 — il CODICE c'è, resta l'applicazione reale.** Definita e chiamata
   (`admin-migrations.ts:2281` e `:850`; schema `db/schema.ts:1054`): farla
   girare sul database vero è passo operativo del Cantiere, non codice.
4. **OAuth Google + due account reali.** Serve l'ambiente:
   `GOOGLE_CALENDAR_CLIENT_ID` / `_SECRET` / `_REDIRECT_URI`
   (`planner-calendar-google.ts:36-39`) e una prova con due account veri —
   credenziali e consensi dell'owner, fuori portata di una lettera di codice.

## Perché mi fermo qui (condizione d'arresto)

Il residuo è (1) 24 dizionari di etichette + (2) 70 ternari in due pannelli +
(3)-(4) lavoro di ambiente e owner. Non è «un solo cancello Pro su una fonte»
(quel cancello non esiste perché è tutto già chiuso) e non è una fonte nuova:
l'unica parte codice ammessa dalla lettera non ha oggetto. Fermata al
documento, zero file toccati.
