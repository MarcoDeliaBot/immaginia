# MISURA 408 — PhotoBook: lo stadio che manca

**Tranche 0 · solo misura · nessun codice.** Scritta il 17/9/2026 su
`origin/main` @ `2deb813c`.

## ⚠️ CONDIZIONE DI ARRESTO SCATTATA

**Tre file su quattro non sono importati da nessuna superficie viva.**
`photobook.ts`, `photobook-sovrascritti.ts` e `photobook-vista.tsx` formano una
catena orfana: la vista importa gli altri due, ma **nessun file in `src/`
importa la vista** (grep di `PhotobookVista` in tutto `src/`: una sola
occorrenza — la sua definizione). È la stessa malattia delle lettere 401 e
402, qui in forma più grave: non un pezzo smontato, ma l'intera famiglia. Solo
`modello-raccolte.ts` è vivo (lo usa `/memories`). La priorità cambia: prima
si monta, poi si costruisce lo stadio successivo.

---

## 1. Cosa fa ognuno dei quattro file (oggi)

**`src/features/video/photobook.ts` (142 righe)** — il nucleo puro della
paginazione: prende l'elenco delle foto e il formato della pagina, le riparte
in gruppi (fino a FOTO_PER_PAGINA_MAX), sceglie per ogni gruppo il layout di
collage più piccolo che le accoglie e calcola i riquadri in pixel.
Deterministico per costruzione: stessi dati, stesso libro, sempre.
Funzioni: `FotoUtente` (:30), `PaginaPhotobook` (:38), `creaPhotobook` (:68),
`costruisciPagina` (:98), `libroDeterministico` (:135).

**`src/features/video/photobook-sovrascritti.ts` (116 righe)** — il dato delle
manine dell'utente: un «gesto» (cambiare layout a una pagina, spostare una
foto) vale come sovrascrittura che sopravvive alle rigenerazioni del libro, e
`annullaUltimo` toglie l'ultima in fila. Riusa il nucleo, non lo riscrive.
Funzioni: `GestoPhotobook` (:29), `SovrascrittiPhotobook` (:34),
`NESSUNA_MODIFICA` (:39), `libroConSovrascritti` (:63), `annullaUltimo` (:112).

**`src/features/video/photobook-vista.tsx` (164 righe)** — l'interfaccia React
del libro: mostra le pagine con i loro collage, i bottoni dei gesti («Sposta»,
«Cambia layout», «Annulla ultima») e i testi i18n già in dizionario
(`photobook.titolo`, `photobook.pagina`, … in `en-video.ts:184-188`).
Funzioni: `PhotobookVista` (:35).

**`src/features/memories/modello-raccolte.ts` (170 righe)** — il modello delle
raccolte di ricordi: creazione, aggiunta/toglio ricordo, ordinamento, ricerca,
condivisione con token (nasce privata per costruzione), controllo d'accesso
(proprietario/ospite/negato) e misurazione d'uso. Puro, senza database.
Funzioni: `Ricordo` (:14), `Condivisione` (:20), `Raccolta` (:25), `Ordinamento`
(:34), `nuovaRaccolta` (:46), `aggiungiRicordo` (:60), `togliRicordo` (:66),
`ordina` (:79), `cerca` (:105), `apriCondivisione` (:121),
`revocaCondivisione` (:134), `EsitoAccesso` (:139), `accesso` (:141),
`MisuraAnalytics` (:149), `misura` (:159).

## 2. Gli import (misurati con grep su tutto `src/`)

| file | importato da | viva? |
|---|---|---|
| `photobook.ts` | `photobook-vista.tsx:23`, `photobook-sovrascritti.ts:26` | NO — solo dentro la famiglia orfana |
| `photobook-sovrascritti.ts` | `photobook-vista.tsx:22` | NO — idem |
| `photobook-vista.tsx` | **nessuno** | NO |
| `modello-raccolte.ts` | `src/app/memories/page.tsx:30-33` | SÌ — `/memories` è una rotta viva |

Le uniche altre occorrenze di «photobook» in `src/` sono le chiavi i18n
(`en-video.ts:184-188` + le 36 traduzioni): i testi dell'interfaccia esistono,
l'interfaccia no.

## 3. Il percorso dell'utente oggi, passo per passo

1. L'utente apre `/memories` (pagina viva, ma **non linkata da nessuna nav**:
   `grep href.*memories` in tutto `src/` non trova nessun collegamento — si
   arriva solo scrivendo l'indirizzo).
2. Crea una raccolta (`nuovaRaccolta`), le dà un titolo; lo stato vive in
   `localStorage` (`immaginia.memories.v1`) — privata per costruzione, non
   lascia il dispositivo.
3. Aggiunge RICORDI — ma un ricordo è **solo testo**: `{ id, titolo,
   creatoIl }`. Nessuna foto, da nessuna parte.
4. Può ordinare, cercare, aprire la condivisione con token, revocarla.
5. **Fine.** Non esiste nessun bottone, pannello o voce di menu che dica
   «photobook», in `/memories` come nello Studio Video.

## 4. Dove si interrompe (lo stadio 3)

> L'utente ha la raccolta piena di ricordi, vuole «il mio libro» — e non c'è
> nessun posto da cui partire: `PhotobookVista` non è montata da nessuno, e
> anche se lo fosse, le raccolte non hanno FOTO da darle (`Ricordo` è solo
> testo, mentre `FotoUtente` esige `rapporto` dell'immagine).

Due rotture in fila, non una: manca il **punto d'ingresso** (nessuna superficie
monta la vista) e manca il **dato** (le foto non stanno nelle raccolte).

## 5. La proposta: il pezzo più piccolo che sblocca

Montare il photobook DOVE i ricordi già stanno, e dare alle raccolte le foto:

1. `src/features/memories/modello-raccolte.ts` — `Ricordo` guadagna i campi
   foto (o `Raccolta` guadagna `foto: FotoUtente[]`; `rapporto` si calcola
   dall'immagine scelta) + una funzione pura che da una raccolta costruisce
   l'elenco di `FotoUtente` per il nucleo.
2. `src/app/memories/page.tsx` — sotto l'elenco delle raccolte, il bottone
   «Fai il photo book» che monta `PhotobookVista` con le foto della raccolta
   e i gesti già pronti (`libroConSovrascritti` + `annullaUltimo`); le scelte
   dell'utente restano nel deposito locale, come il resto della pagina.
3. Niente tocca il nucleo (`photobook.ts`, `sovrascritti.ts`) né la vista: è
   già tutto, e le chiavi i18n sono già nei dizionari.

File che la proposta toccherebbe: `modello-raccolte.ts`, `page.tsx` di
`/memories`, la relativa prova unitaria. (Collegare `/memories` alla
navigazione è la seconda metà del blocco, dichiarata ma separata.)

---

*Missura chiusa. Lo stadio 3 non è «costruire il photobook»: il photobook c'è
già tutto — è «portare le foto all'ultima pagina che non è stata scritta».*
