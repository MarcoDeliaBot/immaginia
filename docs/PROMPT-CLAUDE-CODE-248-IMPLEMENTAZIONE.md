# INCARICO — VOCE 248: implementare la condivisione editabile (Claude Code)

> La voce più delicata dell'anno: apriamo la scrittura a chi ha un link, senza
> account. Il disegno è `docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md` — dentro
> c'è anche la sezione **«DECISO da Marco il 2/9»** (le cinque scelte) e la
> **regola dei contenuti Pro**. E tu hai già scritto l'audit che lo attaccava:
> `docs/AUDIT-248-*.md` — ogni cura qui sotto nasce da quel documento o dalle
> decisioni di Marco. Ramo: `claude/248-implementazione` da `origin/main`.
> Regola 23: commit pushati a ogni tranche. MAI fondere su main: fonde ZCode.

## PREREQUISITO — la macchina

La swap era al 100% e ha ucciso build e lint. Prima di partire:
```bash
free -h   # se swap è satura, serve Marco: swapoff -a && swapon -a (root)
```
E durante il lavoro: build e lint con `--max-old-space-size=8192` quando
servono, dichiarato in ricevuta (la cura della voce 195 insegna a decidere
sulla FIRMA dell'errore, non sul codice d'uscita).

## TRANCHE 0 — la fondazione: la corsa sui permessi si chiude in transazione

L'audit ha trovato la falla: il permesso si controlla, poi — diciotto righe
dopo — si scrive. In mezzo il mondo cambia (revoca, degrado del piano) e la
modifica entra lo stesso. È la stessa forma della voce 289 (doppia riscossione
dei premi), già riparata: **copia quell'idioma** (la cura della 289 è in main —
cerca come ha chiuso check e scrittura in un unico punto atomico).

- La rotta delle operazioni ospite controlla gettone, ruolo, piano e scrive
  **dentro la stessa transazione**: o tutto, o niente.
- La **prova in parallelo** che l'audit ha chiesto: richieste concorrenti con
  `Promise.all` — una revoca che corre INSIEME alla scrittura non deve mai
  lasciar passare la scrittura. Prima rossa, poi verde.
- Il cancello Pro alla **creazione** del link editabile
  (`pianoPagante(await pianoDiAffidabile(me))`) — oggi non esiste: zero
  occorrenze, misurato dall'audit.
- Il check del piano **a ogni scrittura dell'ospite**, sul piano di
  `link.userId`, con la cache di 60 s che il disegno già tollera.

## TRANCHE 1 — il link editabile e l'ospite

- `role = "editor"` in `project_share_link`: la colonna è `text`, la zod della
  rotta di creazione si allarga all'enum — **nessuna migrazione** (il disegno
  lo dichiara e l'audit l'ha verificato tavola per tavola).
- Rotte ospiti nuove `/review/:token/ops` (POST e GET): solo `link.role ===
  "editor"`; gettone rivalidato a OGNI richiesta (`activeLink` — il progetto
  demo resta bloccato, A8).
- Attribuzione: `ospite:<link id>:<sessione>` scritta **dal server**; la
  sessione nasce dal server su cookie httpOnly legato al percorso (M7: la
  STESSA stringa va anche come autore della versione automatica — un
  vocabolario solo).
- **Il link non scade** (decisione di Marco del 2/9): niente scadenza sul
  link editabile. La sicurezza diventa: il pannello del proprietario mostra la
  **lista dei link sempre visibile** (chi, quando, bottone «spegni»), e
  `activeLink` riverifica a ogni richiesta. C5b: la prova col curl a mano.
- **Nessun limite di persone** (decisione di Marco): niente tetto sessioni.
  I freni veri restano: rate-limit per link+IP, 200 op/batch, 50 KB/valore,
  versioni automatiche, revoca a caldo.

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
  file, e muoiono con il progetto. La quota che si consuma è quella del
  proprietario: è scritto nel disegno.

## TRANCHE 3 — la regola dei contenuti Pro

**«Gli elementi Pro restano Pro: un free non li modifica»** (Marco, 2/9).
- Quando un template Pro viene applicato, i suoi oggetti prendono la
  **bandierina Pro** (metadato sull'oggetto, scritto alla applicazione).
- Un utente free (proprietario free o ospite) la **vede**: non la può muovere,
  modificare, cancellare. La selezione la ignora o ne mostra solo la corona.
- ⚠️ RESTA APERTA (deciderà Marco quando si arriva lì): l'export di un free su
  un progetto con contenuti Pro — acquerello o esclusione. Per ora l'ospite
  usa l'export normale; la decisione è rimandata PER ISCRITTO nel registro.
- I contenuti creati da utenti Pro prima di questa cura non hanno la
  bandierina: la migrazione dei dati esistenti va scritta e provata
  (idempotente, come tutte le semine di casa).

## I cancelli a fine di OGNI tranche

```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit        # senza rossi nuovi
npm run test:e2e:smoke   # le prove restanti (244/277) NON sono tue: non toccarle
npm run test:roadmap-consistency
```
E le prove tue: la catena a due sessioni (`e2e/smoke-collab-due-sessioni.mjs`
è il punto di partenza — estendila, non duplicarla) + il curl a mano post-revoca.

## VIETATO e fuori perimetro

- Registri (ROADMAP, STATO, DOVE-SIAMO, lavori-testi, check-roadmap): li
  scrive ZCode alla fusione.
- La voce 258 (quota ZeroGPU): citi, non curi.
- Non costruire un secondo motore di collaborazione: `collaboration.ts` è
  l'unico (l'audit l'ha verificato).
- Niente AI per gli ospiti in questa voce: le rotte AI restano dietro login.
- Niente migrazioni non previste: il nucleo non le richiede (verificato
  tavola per tavola dall'audit).

## RICEVUTA (a Marco, verbatim)

Hash del ramo a ogni tranche · per ogni tranche: cosa entra, prove verdi col
numero, controprove · i gate finali · le dichiarazioni (heap, segnali,
 fermate). La fusione e la pubblicazione le fa ZCode: tu consegni il ramo.
