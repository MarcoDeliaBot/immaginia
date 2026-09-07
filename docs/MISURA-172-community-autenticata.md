# MISURA 172 — Community autenticata e test lunghi: cosa c'è, cosa manca

> Incarico 172 · voce **122** del registro («chiudere test lunghi e Community
> autenticata» — Marco, 12/8) · misurato su `origin/main`@`a86506fe` del 5/9.
> **Verdetto: arresto alla misura, senza prova nuova.** Il buco residuo è
> unico, non è piccolo, e la sua chiave non è mia: è la decisione di Marco sul
> ramo Neon, già a suo nome nella tavola delle prese di `ROADMAP.md`.
> Le due metà del collaudo esistono già; scriverne una terza oggi sarebbe un
> doppione o una finta.

## 1 · Cosa c'è (sei livelli, tutti vivi su main)

### 1.1 Le rotte, con sessione — `tests/planner-community-125.test.ts` (941 righe)
Hono vero + `pg-proxy` come banco + sessioni firmate con `@auth/core/jwt`.
Prova: piega della ricerca e cursore (267–532), scheda autore con campi onesti
(540–601), **preferiti con sessione** — senza sessione 401 e il database non
viene toccato, l'identità di CHI PREME viaggia (614–668), **segnalazioni con
sessione** (669–747), **moderazione** con ruolo admin/superuser e chiave
d'avvio (773–920), `POST /gallery/:id/copy` è la rotta della copia (920).

### 1.2 Il client — `tests/planner-community-client-125.test.ts` (334 righe)
L'avvolgente `planner-style-api`: cosa viaggia nelle richieste (ricerca,
cursore, motivo+dettagli della pubblicazione), come tornano i codici
(`rate-limit`, `not-found`, `unauthorized`), il parsing onesto dei campi
(preferito booleano vero, licenza sconosciuta che non diventa permesso).

### 1.3 Le parole — `tests/planner-community-i18n-125.test.ts` (290 righe)
Il frammento `enCommunity`: 48 chiavi, `as const`, nell'unione
`TranslationKey`, caricate pigro (niente frammento dalla pagina dell'editor,
controllo positivo dal cockpit), 35 dizionari + inglese con tutte le 48.

### 1.4 L'interfaccia — `tests/planner-community-ui-125.test.ts` (1556 righe)
Componenti renderizzati (pubblicazione con errori per campo, collegamento
autore, pulsante preferito con `aria-pressed` e ottimismo con ripensamento,
elenco/cursore/ricerca) **più** decine di controlli statici che inchiodano il
driver e2e: router fail-closed (708), sessione firmata davvero — `encode` di
`@auth/core/jwt` + `AUTH_SECRET`, niente contrassegni scritti a mano (941–973),
`test:e2e:community` in esattamente un gruppo di suite (979), telemetria con
tetto (785–847), copia provata sul valore del campo (1182–1198).

### 1.5 Il browser autenticato — `e2e/test-community-125.mjs` (1375 righe,
`npm run test:e2e:community`)
Browser vero, gesti veri: cockpit → crea → dialogo dello studio (836–849).
La sessione è **firmata col prodotto**: `encode` + `AUTH_SECRET`, utente
`e2e-community-125` (461–472). **⚠️ Limite dichiarato: tutte le API sono
mockate** — `ctx.route("**/api/planner-styles/**")`, `"**/api/planner-styles"`,
`"**/api/**"`, sessione e utenti (492–683).

### 1.6 Il database vero — `e2e/test-planner-community-db.ts` (420 righe,
`npm run test:community-db`) + `e2e/banco-community-125.ts`
Postgres vero con il driver di produzione e lo schema copia del DDL: le tre
domande che una finta non risponde — atomicità con guasto iniettato,
idempotenza del secondo tentativo, la ricerca trova la riga che l'utente vede.
Semina più utenti (il preferito di «terzo», 355–369). **⚠️ Limite dichiarato:
il banco parla AL GATEWAY, non alle rotte HTTP** — niente sessioni, niente
autorizzazioni.

## 2 · I «test automatici lunghi»

Sono gli e2e che costano minuti: girano nei gruppi `test:e2e:*` di
`package.json` (`core`, `social`, `mobile`, `community`, …) tramite
`e2e/run.mjs`. La passata notturna `e2e/planner-notte.mjs` (23/8) è il modulo
che riapre lo Studio **in tema notte** per l'audit axe `color-contrast`,
riusato da `test-planner-studio`, `test-planner-mobile-extremes` e
`test-planner-calendar-sources`; i suoi punti ciechi sono dichiarati in
testa al file (gli stati avanzati dello Studio non sono auditati di notte).
La voce 122 stessa registra questa metà come chiusa: «91/456, export server,
Unicode, KDP, mobile, build e budget sono gate ripetibili».

## 3 · Il buco (uno, e non è piccolo)

**Un e2e con DUE account autenticati veri contro il DATABASE reale**: l'autore
pubblica, il visitatore vede la scheda in galleria, mette il preferito, copia
il tema nel SUO planner — con le rotte HTTP vere e i permessi veri. Oggi:

- il browser autenticato c'è (1.5) ma le API sono finte → non prova permessi,
  cursore su righe vere, né la parte dell'ALTRO account;
- il database vero c'è (1.6) ma senza HTTP e senza sessioni → non prova
  l'autenticazione;
- i pezzi con sessione ci sono (1.1) ma sul banco finto, una rotta per volta.

È il resto che la voce 122 dichiara da sé: «mancano raster permanente e
**due account/database reali** dopo le migrazioni», e la tavola delle prese:
«Resta l'e2e con database e due account: **vuole un ramo Neon, decisione di
Marco**». Serve infrastruttura (un ramo Neon di collaudo + le migrazioni
applicate + due sessioni vere), non una riga di prova: scrivere oggi
l'alternativa significherebbe o un doppione dei mock (1.5) o un finto che
chiama il gateway saltando le rotte (1.6).

## 4 · Cosa sblocca il resto della voce

La decisione di Marco sul **ramo Neon di collaudo** (già richiesta a lui nella
tavola). Da quella: il banco di `banco-community-125.ts` diventa il database
di un e2e con due sessioni firmate vere, e la metà mancante si scrive in una
lettera sola. L'altra metà restante della voce («raster permanente») sta nella
voce 250, ferma su due gesti di Marco registrati in tavola.

---
*Misura consegnata da Gemello 1 (incarico 172). Nessun file di produzione o
di prova toccato: questa lettera misura. I quattro file `125-*` sono citati,
non modificati.*
