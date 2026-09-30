# LETTERA 464: i segnaposto delle cornici a richiesta
**Gemello 1 · ramo nuovo `gemello1/464-segnaposto-a-richiesta` · base: il `main` che contiene la fusione della 463 e della 463-bis · scritta il 27/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. I numeri di riga sono quelli di `e75dbb3b`. La fusione non tocca `src/`, quindi valgono anche sulla base.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base, prima di tutto.** Fai questi tre controlli su `origin/main`. Se uno solo non torna, **fermati** e scrivilo in ricevuta:
1. `git merge-base --is-ancestor e75dbb3b origin/main` deve riuscire. Vuol dire che main contiene la 463 e la 463-bis.
2. In `scripts/check-quality-budgets.mjs` il tetto `moduli client dichiarati dalla rotta editor (gzip)` deve essere `141_902`. È la correzione che ZCode fa nella fusione.
3. `npm run test:unit` sulla base deve dare **0 falliti**. ZCode sistema nella fusione il rosso di `tetti-regola`.

Scrivi in ricevuta lo sha di `origin/main` che hai usato come base.

**Il ramo.** Crea il ramo nuovo `gemello1/464-segnaposto-a-richiesta` partendo da `origin/main`.

**Push e main**
- Il push del TUO ramo è **OBBLIGATORIO**: è così che consegni.
- È **VIETATO** fare `push`, `merge` o `commit` diretto su `main`.

**Divieti permanenti.** Non aprire, non modificare e non creare file dentro:
`criteri/` · `scripts/tabellone-criteri.mjs` · `docs/TABELLONE.md` · `ROADMAP.md` · `docs/STATO.html` · `docs/DOVE-SIAMO.md` · `scripts/check-roadmap-consistency.mjs` · `scripts/genera-lista.mjs` · `package.json`.
Il registro lo scrive il Cervello dopo la fusione. Tu **segnali**, non scrivi.

**Altre regole**
- **Schema del database**: nessuna migrazione.
- **Regola di Marco del 3/9**: le pagine di marketing restano **sempre chiare**.
- **Commit**: solo i file del tuo territorio, nominati uno per uno. **Mai `git add -A`**, mai `git add .`.
- **Messaggio di commit**: `Segnaposto a richiesta (lettera 464, passo K): <cosa cambia>`.

**FORMA DELLA RICEVUTA.** Senza questi sette punti la consegna viene respinta:
1. Nome **esatto** del ramo e **sha** del commit finale.
2. `git diff --stat <base>..HEAD` completo.
3. Test: comandi e numeri esatti. Il giro ufficiale gira **sullo sha finale, dopo l'ultimo commit**, e la ricevuta dice su quale sha è girato. Nella 463 le prove erano girate prima dell'ultimo commit, e un rosso è passato inosservato.
4. **Cosa NON hai fatto e perché.**
5. **Una cosa che hai scoperto e che nessuno ti aveva detto.**
6. **Il cancello per intero**: `grep -c '^PASS'`, `grep -c '^FAIL'` e **tutte** le righe `FAIL`, copiate parola per parola.
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/464/`. Nella 463-bis le schermate citate in ricevuta non esistevano: una schermata che non è nel ramo non conta.

Più **la tabella dei numeri, dentro la ricevuta stessa**. E ogni conto dei tetti scritto per intero e verificato con `node -e`: nella 463-bis «141.894 + 8» era diventato 142.202 invece di 141.902.

---

## PERCHÉ ESISTE QUESTA LETTERA

La 463 ha tolto il motore delle cornici dal pacchetto principale dell'editor. Resta il **peso totale raw** sopra il tetto: **1.702.780** su **1.701.500**, cioè **+1.280 B**. **Marco ha deciso il 25/9: dieta, non rialzo.**

Il Cervello ha misurato cosa resta nel conto, sulla build di `e75dbb3b` (box, Node 22):

**`frame-placeholder.ts` è ancora nel pacchetto principale.** 20 dei suoi 21 letterali stanno in `1413.*.js`, che è nel conto. Si porta dietro anche **`frame-fit.ts`**. Due file lo importano dal pacchetto principale:
- `editor-shape-factories.ts:33-36`, per `SEGNAPOSTO_SFONDO` e `mettiSegnapostoFoto`. Li usano `addPictureFrame` (`:587`, disegno a `:611`) e `addCollage` (`:625`, disegno a `:683`);
- `editor-exporters.ts:9`, per il solo `haSegnaposto`, usato a `:203`.

Lo importano anche `segnaposto-svg.tsx:34` (sono pannelli, fuori dal conto; prende solo i colori) ed `editor-frames.ts:55-57`, che è già il modulo pesante.

**Il disegno del segnaposto serve solo a un gesto**: si inserisce una cornice o un collage. Il segnaposto già disegnato si salva nel progetto: `framePlaceholder` è in `serialization-keys.ts:94`, e il disegno viaggia come immagine dentro il riempimento. All'apertura del progetto quindi non serve il modulo pesante.

**La stima, fatta con esbuild** (codice minificato, senza dipendenze). Sulla 463 la stima diceva −7.250 e la misura vera è stata −7.366.

| Pezzo | raw | gzip |
| --- | --- | --- |
| `frame-placeholder.ts` (esce dal conto) | −4.185 | −1.775 |
| `frame-fit.ts` (esce dal conto) | −1.195 | −547 |
| La parte leggera che resta (10 colori + `haSegnaposto`) | +431 | +255 |
| **Totale atteso** | **circa −4.950** | **circa −2.070** |

Il conto: 1.702.780 − 4.950 ≈ **1.697.830**. Il raw torna sotto il tetto di circa **3,7 KB**, e il tetto **scende** (regola 1).

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. `git fetch -q origin && git checkout -q -B gemello1/464-segnaposto-a-richiesta origin/main`. Dopo ogni push riallinea la copia al ramo.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/`.
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## COSA C'È OGGI (misurato su `e75dbb3b`, build fresca; il codice di main dopo la fusione è lo stesso)

| Controllo | Cervello (box) | Tu (box) | Windows | Tetto |
| --- | --- | --- | --- | --- |
| Peso totale editor (raw) | 1.702.780 | 1.702.780 | 1.702.830 | 1.701.500 (**rosso, +1.280**) |
| Peso totale editor (gzip) | 522.619 | 522.619 | 522.654 | 522.722 |
| Moduli client editor (gzip) | 141.897 | 141.894 | 141.893 | 141.902 (dopo la fusione) |
| Moduli client editor (raw) | 397.251 | 397.249 | 397.249 | 397.764 |
| JavaScript iniziale VERO editor (raw) | 394.323 | 394.323 | 394.373 | 394.814 |
| JavaScript iniziale dashboard (raw) | 691.148 | 691.150 | 691.198 | 691.638 |

**Le oscillazioni misurate**, cioè la stessa cura su tre build:
- totale raw: **50 B** (da 1.702.780 a 1.702.830);
- totale gzip: **35 B** (da 522.619 a 522.654);
- moduli gzip: **4 B**.

---

## COSA DEVI FARE

**0. La misura della base.** Build fresca sul box, poi i budget. Il peso totale raw deve essere **1.702.780 ± 60 B**. Se non lo è, **fermati**: qualcuno ha cambiato il codice dopo questa lettera.

**1. La parte leggera va in `cornici-leggero.ts`.**
- Sposta qui da `frame-placeholder.ts:31-56` i dieci colori `SEGNAPOSTO_*`, il tipo `CorniceConSegnaposto` e `haSegnaposto`.
- `frame-placeholder.ts` li **ri-esporta al loro indirizzo storico**, come ha fatto `forma-in-cornice.ts` nella 463: `editor-frames.ts` e chiunque li legge da lì non cambiano.
- `cornici-leggero.ts` **non importa mai** `frame-placeholder.ts`: sarebbe come rimetterlo nel conto.

**2. Chi ha bisogno solo del leggero lo prende dal leggero.**
- `editor-exporters.ts:9`: `haSegnaposto` da `cornici-leggero`.
- `segnaposto-svg.tsx:34`: i colori da `cornici-leggero`.

**3. Il disegno arriva col modulo pesante che c'è già.**
- In `editor-frames.ts` aggiungi la sola riga `export { mettiSegnapostoFoto } from "./frame-placeholder";`. Così `caricaCornici()` lo porta con sé, senza un caricatore nuovo e senza un chunk nuovo.
- In `editor-shape-factories.ts` togli l'import di `frame-placeholder` e prendi `SEGNAPOSTO_SFONDO` da `cornici-leggero`.
- `addPictureFrame` e `addCollage` diventano `async`. La **prima** riga è `const m = await caricaCornici();`. **Poi** viene lo stesso codice di oggi, nello stesso ordine: crea, aggiungi alla tela, `m.mettiSegnapostoFoto(...)` subito dopo, selezione e ridisegno.

  Si aspetta **prima** di toccare la tela, e non dopo. Così il gesto resta un gesto solo, con lo stesso ordine di salvataggi di oggi. Il primo inserimento in una sessione senza cornici aspetta il download del modulo: è l'**unica** differenza visibile ammessa. Il modulo lo scarica comunque, alla prima cornice, anche `cablaCornici.suAggiunto` della 463-bis.
- Per le prove, il caricatore può entrare come dipendenza facoltativa delle fabbriche. Di default è `caricaCornici`, e `use-editor.ts` non cambia.

**4. Le firme in `types.ts`**, e solo queste due: `addCollage` (`:762-766`) e `addPictureFrame` (`:786`) tornano `Promise<void>`. Oggi i chiamanti sono solo `frame-sidebar.tsx:375, 578, 598, 623`, dentro `onClick`, e nessuno usa il valore di ritorno.

**5. Il caricatore non deve ricordare un fallimento.**

Oggi `caricaCornici` memorizza anche una promessa **rifiutata**, per sempre. Il download può fallire: una rete che cade, oppure una pubblicazione che ha cambiato il chunk mentre la pagina era aperta. In quel caso, con la 464, il clic su «aggiungi cornice» fallirebbe in silenzio fino al ricaricamento della pagina.
- **Cura**: se l'import fallisce, il caricatore dimentica la promessa e rilancia l'errore. Il gesto dopo riprova.
- Se serve per le prove, scrivilo come fabbrica, `creaCaricatore(importa)`. Poi `caricaCornici = creaCaricatore(() => import("./editor-frames"))`.

**6. La prova nuova: `tests/segnaposto-a-richiesta-464.test.ts`.** Usa `node:test` e `assert/strict`, con un caricatore finto e una tela finta. I casi obbligatori:
- **(a)** `addPictureFrame`: 1 aggiunta alla tela e 1 disegno del segnaposto, **sullo stesso oggetto e in quest'ordine**, dopo che il caricatore risponde;
- **(b)** `addCollage` 2×2: 4 celle aggiunte e 4 disegni;
- **(c)** il caricatore fallisce: **0** aggiunte, perché non esiste un gesto a metà. La chiamata dopo **richiede di nuovo** l'import;
- **(d)** il caricatore riesce: N chiamate, **1** solo import;
- **(e)** `haSegnaposto` risponde come prima, e i colori hanno gli **stessi valori** ai due indirizzi, `cornici-leggero` e `frame-placeholder`.

Poi le **prove di mutazione**, temporanee e **non committate**, dichiarate in ricevuta:
- togli l'oblio del fallimento → il caso (c) diventa **rosso**;
- metti il disegno **prima** dell'aggiunta → il caso (a) diventa **rosso**.

**7. Le prove dal vivo, sulla build del box. Le schermate vanno COMMITTATE in `docs/prove/464/`.**

Usa `window.__ed`, come fanno gli script in `e2e/`. Misura le cose sulle **proprietà degli oggetti**, non sui pixel dello schermo: lo zoom del pan cambia l'inquadratura, le proprietà no.
- **Progetto senza cornici**: all'apertura il chunk pesante **non** si scarica, come dice la scheda di rete. Al primo «aggiungi cornice» si scarica, e la cornice appare **col segnaposto disegnato**. Una schermata.
- **Collage 2×2**: 4 celle, tutte col segnaposto. Una schermata.
- **Esportazione PNG** di una pagina con una cornice vuota: il segnaposto non compare, come oggi. Una schermata.
- **Le prove della 463-bis che mancano**:
  - progetto con **2 cornici con foto**: pan su una. Leggi `framePlacement` prima e dopo un trascinamento di circa 100 px. Lo spostamento deve corrispondere a **una** volta il trascinamento, non a due;
  - clic fuori: `lockMovementX` e `lockMovementY` tornano al valore di prima, e la cornice si trascina;
  - sposta una cornice, poi Ctrl+Z: `left` e `top` tornano quelli di prima.
- **Script e2e**: fai girare `e2e/smoke-collage-foto-vive.mjs`, `e2e/test-collage-drop.mjs` e `e2e/test-cornice-inchiostro.mjs`, più `e2e/smoke-cella-accesa.mjs` e `e2e/smoke-elaborazione.mjs` se il banco li regge. Dove chiamano `addCollage` o `addPictureFrame`, aggiungi `await`, e niente altro. Riporta l'esito di ognuno.

**8. I tetti, dopo la cura (regole 1, 3 e 4 di `check-quality-budgets.mjs`).**

Misura la build finale sul box e sul Windows. Poi:
- **Peso totale raw**: se scende sotto 1.701.500 di più del margine, il tetto scende a **la più alta delle due misure + 100 B** (il doppio dei 50 B).
- **Peso totale gzip**: il tetto scende a **la più alta delle due misure + 70 B** (il doppio dei 35 B).
- **Le righe `tetto:`.** Raw e gzip si muovono nello **stesso commit**. La **prima** riga `tetto:` del messaggio nomina **entrambi**: `tests/tetti-regola.test.ts` legge la prima. Esempio di forma: `tetto: peso totale editor raw 1.701.500 → <nuovo> e gzip 522.722 → <nuovo> — perché: i segnaposto delle cornici escono dal pacchetto principale (lettera 464, regola 1), deciso da Marco il 25/9`.
- **Ogni somma** scritta per intero nel commento accanto al numero, e verificata con `node -e`. L'uscita va in ricevuta.
- **I moduli client** non devono muoversi di più di pochi byte. Se il gzip dei moduli supera 141.902, **fermati**.

**9. `docs/MISURA-464-segnaposto.md`** (nuovo). Contiene:
- la base misurata;
- la verifica sui file della build, prima e dopo: i letterali di `frame-placeholder.ts` nel chunk contato, poi fuori;
- i numeri prima e dopo;
- i tetti nuovi, con i conti.

**10. Il giro ufficiale sul box, sullo sha finale**:
- build, `npm run test:budgets`, `npm run test:unit`, `npm run typecheck`, `npm run lint`;
- **atteso**: **0 FAIL** nel cancello, **0 falliti** nelle prove unitarie.

---

## TERRITORIO: puoi toccare SOLO

| File | Cosa |
| --- | --- |
| `src/features/editor/utils/cornici-leggero.ts` | la parte leggera dei segnaposto e il caricatore che dimentica i fallimenti |
| `src/features/editor/utils/frame-placeholder.ts` | togliere le definizioni spostate e ri-esportarle |
| `src/features/editor/utils/editor-frames.ts` | **solo** la riga di ri-esportazione di `mettiSegnapostoFoto` |
| `src/features/editor/utils/editor-shape-factories.ts` | **solo** gli import, `addPictureFrame` (`:587-617`), `addCollage` (`:625-699`) e la dipendenza facoltativa del caricatore |
| `src/features/editor/utils/editor-exporters.ts` | **solo** l'import a `:9` |
| `src/features/editor/components/segnaposto-svg.tsx` | **solo** l'import a `:34` |
| `src/features/editor/types.ts` | **solo** le due firme |
| `scripts/check-quality-budgets.mjs` | **solo** i due controlli «Peso totale per aprire l'editor», raw e gzip, e i loro commenti |
| `tests/segnaposto-a-richiesta-464.test.ts` | nuovo |
| i cinque script `e2e/` del punto 7 | **solo** `await` davanti ad `addCollage` e `addPictureFrame` |
| `docs/MISURA-464-segnaposto.md` e `docs/prove/464/` | nuovi |
| sul box | **solo** la tua copia e `/home/immaginia/lavori/log-gemello1/` |

## DIVIETI SPECIFICI

- **Non toccare** `cablaCornici` né `use-canvas-events.ts`: sono della 463-bis e sono verificati.
- **Non toccare** `editor-drop.ts`, `frame-shapes.ts`, `frames.ts`, `gruppo-cornici-*`, `frame-fill-run.ts`, `editor-frame-fill.ts`.
- **Non toccare** `tests/tetti-regola.test.ts`, le quattro prove delle cornici, `tests/cornici-a-richiesta-463-bis.test.ts`, `docs/MISURA-462-peso.md`, `docs/MISURA-463-cornici.md`.
- **Nessun altro tetto si muove.** Nessuna funzione tolta. Il segnaposto deve **vedersi identico**.
- **Non toccare** i file delle lettere 450-454 di ZCode:
  - `ai.ts`, `immagini-generate.ts`, `admin-consumi.ts`, `admin-migrations.ts`, `libro-collaborativo.ts`;
  - `genera-client.tsx`, `admin-blog-ai.tsx`, `features/ai/api/*`, `diagram-sidebar.tsx`;
  - `users.ts`, `auth.ts`, il middleware.

## CONDIZIONI DI ARRESTO

- Uno dei tre controlli della base non torna → **fermati**.
- Il box non risponde, oppure `node -v` non dà `v22.x` → **fermati**. Non installare niente.
- Al passo 0 il raw non è 1.702.780 ± 60 B → **fermati**.
- Dopo la cura il raw scende di **meno di 3.000 B** → **fermati** e riporta cosa resta nel conto: la premessa sarebbe sbagliata.
- Dopo la cura il cancello ha **un FAIL qualsiasi** → **fermati** e riporta la riga. Non toccare altri tetti.
- Trovi un chiamante che usa il valore di ritorno di `addPictureFrame` o `addCollage` → **fermati** e descrivilo.
- Una prova di mutazione **non** fa diventare rosso il suo caso → **fermati**.

## RICEVUTA

I sette punti, più questa tabella compilata con i numeri veri:

| Controllo | Base (box) | Dopo (box) | Dopo (Windows) | Tetto dopo |
| --- | --- | --- | --- | --- |
| Peso totale editor (raw) | 1.702.780 | | | |
| Peso totale editor (gzip) | 522.619 | | | |
| Moduli client editor (gzip) | 141.894 | | | 141.902 (fermo) |
| Moduli client editor (raw) | 397.249 | | | 397.764 (fermo) |
| JavaScript iniziale VERO editor (raw) | 394.323 | | | 394.814 (fermo) |
| JavaScript iniziale dashboard (raw) | 691.150 | | | 691.638 (fermo) |
| Cancello: PASS / FAIL | 136 / 1 | | | |
| Prove unitarie | 0 falliti (dopo la fusione) | | | |

Più:
- le righe `tetto:` e l'uscita di `node -e` dei conti;
- l'esito delle due prove di mutazione;
- l'elenco delle schermate committate;
- l'esito degli script e2e.
