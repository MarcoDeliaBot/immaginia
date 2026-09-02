# INCARICO — VOCE 248: implementare la condivisione editabile (Claude Code) — v2

> La voce più delicata dell'anno: apriamo la scrittura a chi ha un link, senza
> account. Il disegno è `docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md` — dentro
> c'è la sezione **«DECISO da Marco il 2/9»** (le cinque scelte) e la **regola
> dei contenuti Pro**. Tu hai scritto l'audit che attaccava questo disegno:
> ogni cura qui sotto nasce da quel documento o dalle decisioni di Marco.
> Ramo: `claude/248-implementazione` da `origin/main`. Regola 23: commit
> pushati a ogni tranche. MAI fondere su main: fonde ZCode.

## PRIMA DI TUTTO: misura la base e dichiarala in ricevuta

```
git rev-parse --short=8 HEAD
git rev-parse --short=8 origin/main
git status --porcelain
```
Main si muove più volte al giorno: quello che conta è dove SEI tu, non dove
dice la lettera. Se non combacia con questa lettera, procedi lo stesso sulla
base misurata e dichiarala.

## PREREQUISITO — la macchina

Build e lint col profilo di casa (heap default). **Se un cancello muore per
memoria: ti fermi e lo dichiari** — l'alzata dell'heap la decide Marco, caso
per caso. Non scrivere permessi di memoria nella lettera: su una macchina con
la swap al 93% un permesso è il modo in cui le build muoiono dicendo di essere
verdi.

## TRANCHE 0 — la fondazione: la corsa sui permessi si chiude in transazione

L'audit ha trovato la falla: il permesso si controlla, poi — diciotto righe
dopo — si scrive. In mezzo il mondo cambia (revoca, degrado del piano) e la
modifica entra lo stesso. È la stessa forma della voce 289, che è **ancora
aperta**: la sua cura NON è in main (verificato: zero occorrenze di
transazioni in `subscriptions.ts`).

- L'idioma da copiare è **`scriviSottoIlTetto`** in
  `src/lib/server/contatti-store.ts:301` (con il perché scritto nel commento a
  `:492`: `pg_advisory_xact_lock`). Check e scrittura dentro la stessa
  transazione: o tutto, o niente.
- La **prova in parallelo** che l'audit ha chiesto: richieste concorrenti con
  `Promise.all` — una revoca che corre INSIEME alla scrittura non deve mai
  lasciar passare la scrittura. Prima rossa, poi verde.
- Il cancello Pro alla **creazione** del link editabile — oggi non esiste
  (zero occorrenze, misurato dall'audit). ⚠️ Attenzione a `pianoPagante`: è
  **sincrona** e restituisce un `Piano`, non un booleano (`piani.ts:236`) —
  dentro un `if` così com'è è sempre veritiero: leggi cosa confronti.
- Il check del piano **a ogni scrittura dell'ospite**, sul piano di
  `link.userId`, con la cache di 60 s che il disegno già tollera.

## TRANCHE 1 — il link editabile e l'ospite

- `role = "editor"` in `project_share_link`: la colonna è `text`, la zod della
  rotta di creazione si allarga all'enum — **nessuna migrazione** (verificato
  tavola per tavola dall'audit).
- Rotte ospiti nuove `/review/:token/ops` (POST e GET): solo `link.role ===
  "editor"`; gettone rivalidato a OGNI richiesta (`activeLink` — il progetto
  demo resta bloccato, A8).
- Attribuzione: `ospite:<link id>:<sessione>` scritta **dal server**; la
  sessione nasce dal server su cookie httpOnly legato al percorso (M7: la
  STESSA stringa va anche come autore della versione automatica — un
  vocabolario solo). Prima di decidere: verifica che quella colonna non abbia
  legami con la tabella utenti che resterebbero a pendere per le righe ospite.
- **Il link non scade** (decisione di Marco del 2/9): niente scadenza sul
  link editabile. La sicurezza diventa la **lista dei link del proprietario,
  sempre visibile**: chi, quando, e il bottone «spegni». Per farla parlare
  aggiungi la colonna additiva **`lastUsedAt`** (default, migrazione banale,
  zero backfill): senza, il proprietario apre la lista e non sa cosa spegnere.
- **Nessun limite di persone** (decisione di Marco, consapevole): niente tetto
  sessioni. ⚠️ Dichiara nel codice cosa implica: il rate-limit per link+IP
  limita le RETI, non le persone — dieci sconosciuti su dieci reti sono dieci
  secchielli separati. È una conseguenza accettata, non un freno.

## TRANCHE 2 — la sicurezza che si vede

- **Versione automatica di sicurezza** alla prima scrittura di ogni sessione
  ospite: usa `projectVersions` e la rotta di ripristino che esiste (A4-bis).
  L'ospite ostile costa al massimo la distanza fra la versione e la revoca.
- Presenza con il **nome scelto dall'ospite** (2-80 caratteri) SOLO nella
  presenza effimera; nel registro permanente resta l'id tecnico (M4 deciso:
  il nome vive dal vivo).
- ⚠️ M9 — la rotta presenze NON deve svelare a un ospite gli id interni e i
  nomi veri degli utenti: agli ospiti solo i nomi visibili. È un difetto
  trovato dall'audit: si cura qui.
- **L'ospite carica file nella sessione** (decisione di Marco, che abroga
  l'A5): i file vanno nello **spazio del proprietario**, limite di peso per
  file, e muoiono con il progetto. ⚠️ Il COSTO era coperto, il CONTENUTO no:
  **lista bianca immagini-only, verificata SUL SERVER dal contenuto vero**
  (magic number, non dall'estensione del nome). Uno sconosciuto che carica
  roba illegale nel progetto del tuo cliente sul tuo dominio non si risolve
  con un tetto di megabyte.

## TRANCHE 3 — STACCATA: voce sua, ramo suo, dopo

La regola «gli elementi Pro restano Pro» (bandierina Pro per oggetto alla
applicazione del template + migrazione dei dati esistenti) **non sta in questo
ramo**, per tre misure:
1. la migrazione dei dati esistenti brucia l'assicurazione «nessuna
   migrazione → torni indietro senza cicatrici» che è il valore principale
   delle tranche 0-2;
2. la bandierina tocca l'editor di TUTTI i clienti paganti: un difetto lì non
   rompe la condivisione, rompe l'editor;
3. finché la tranche 3 non è verde, le tranche 0-2 restano ferme ad aspettare.

Quindi: **voce sua** (la registrerà ZCode), ramo suo
(`claude/248-pro-flag`), lavori SOLO dopo che le tranche 0-2 sono fuse. La
scelta fra «l'ospite modifica tutto» e «i progetti con contenuti Pro si
condividono in sola vista» è di Marco e la deciderà in trenta secondi quando
la vedrai esporre.

## I cancelli a fine di OGNI tranche

```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit        # senza rossi nuovi
npm run test:budgets     # la tranche 2 aggiunge UI: il peso si misura
npm run test:e2e-orphans # le tue prove devono essere citate
npm run test:roadmap-consistency
```
E le prove tue: la catena a due sessioni (`e2e/smoke-collab-due-sessioni.mjs`
è il punto di partenza — estendila, non duplicarla) + il curl a mano post-revoca.

## LE CONDIZIONI DI ARRESTO (fermati e consegna)

1. Scopri che serve una **migrazione su dati esistenti** per le tranche 0-2 →
   fermati: cambia la categoria dell'incarico, decide Marco.
2. Un **cancello resta rosso dopo un reset pulito** → non lo aggiri: lo
   dichiari e consegni.
3. La **swap sale** o la macchina non risponde → fermi e dici.
4. Un pezzo dipende da un altro che non c'è → dichiaralo, non inventarlo.

## VIETATO e fuori perimetro

- Registri (ROADMAP, STATO, DOVE-SIAMO, lavori-testi, check-roadmap): li
  scrive ZCode alla fusione.
- La voce 258 (quota ZeroGPU): citi, non curi.
- Un secondo motore di collaborazione: `collaboration.ts` è l'unico.
- Niente AI per gli ospiti in questa voce: le rotte AI restano dietro login.
- Le migrazioni fuori dalle due dichiarate (`lastUsedAt`, e nient'altro).

## RICEVUTA (a Marco, verbatim)

Hash del ramo a ogni tranche · la base misurata e dichiarata · per ogni
tranche: cosa entra, prove verdi col numero, controprove · i gate finali coi
numeri · le dichiarazioni (heap, segnali, fermate). La fusione e la
pubblicazione le fa ZCode: tu consegni il ramo.
