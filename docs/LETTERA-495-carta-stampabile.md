# LETTERA 495: carta e griglie stampabili, prima parte (voce 56)
**Gemello 2 · ramo nuovo `gemello2/495-carta-stampabile` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello2/495-carta-stampabile` partendo da `origin/main`.

**Passo 0, sempre, prima di scrivere una riga.** Sul box Linux (sezione più sotto): build fresca della base, poi `npm run -s test:budgets` e `npm run -s test:unit`. Salva i due log. Le righe `FAIL` della base sono il tuo punto di partenza: alla fine non ne deve comparire **nessuna nuova**. Poi rifai tu le misure di «COSA C'È OGGI»: se una non torna, **fermati** e riporta.

**Push e main**
- Il push del TUO ramo è **OBBLIGATORIO**: è così che consegni.
- È **VIETATO** fare `push`, `merge` o `commit` diretto su `main`.

**Divieti permanenti.** Non aprire, non modificare e non creare file dentro:
`criteri/` · `scripts/tabellone-criteri.mjs` · `docs/TABELLONE.md` · `ROADMAP.md` · `docs/STATO.html` · `docs/DOVE-SIAMO.md` · `scripts/check-roadmap-consistency.mjs` · `scripts/genera-lista.mjs` · `package.json`.
Il registro lo scrivono i cervelli dopo la fusione. Tu **segnali**, non scrivi.

**Altre regole**
- **Schema del database**: nessuna migrazione. Se il lavoro la richiede, **fermati** e dichiaralo.
- **Regola di Marco del 3/9**: le pagine di marketing restano **sempre chiare**.
- **Commit**: solo i file del tuo territorio, nominati uno per uno. **Mai `git add -A`**, mai `git add .`.
- **Messaggio di commit**: `Carta stampabile (lettera 495, passo K): <cosa cambia>`.
- **Testi nuovi dell'interfaccia**: ogni chiave nuova va nel pezzo di dizionario dove vive oggi la sua famiglia (una `git grep` su una chiave vicina te lo dice), e in **tutte** le lingue che hanno quella famiglia. Le prove delle chiavi e i controlli «pezzi di dizionario» del cancello restano verdi.
- **Pesi**: nessun tetto si alza. Ogni peso contato dal cancello può crescere al massimo di **300 B raw** rispetto alla base: oltre, **fermati** e riporta. Il codice nuovo che serve a un gesto si carica con `import()` quando il gesto arriva.
- **`as any`**: nessuno nuovo. Il suo tetto nel cancello è a un passo dalla misura (109 su 110 il 29/9), e la lettera 497 lo porta giù.
- **Soldi veri**: nessuna prova e nessuna schermata chiama un servizio a pagamento (fal, Replicate, OpenRouter, Stripe vero).
- **Il terreno degli altri**: in fondo c'è l'elenco dei file che il giro assegna ad altre lettere. Non toccarli.

**FORMA DELLA RICEVUTA.** Senza questi sette punti la consegna viene respinta:
1. Ramo **esatto** e **sha** del commit finale, più lo sha della base.
2. `git diff --stat <base>..HEAD` completo.
3. Le prove: comandi e numeri esatti, **girati sullo sha finale dopo l'ultimo commit**. Scrivi su quale sha sono girati.
4. **Cosa NON hai fatto e perché.**
5. **Una cosa che hai scoperto e che nessuno ti aveva detto.**
6. **Il cancello per intero**, della base e della fine: `grep -c '^PASS'`, `grep -c '^FAIL'` e **tutte** le righe `FAIL`, parola per parola.
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/495/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello2-461`. All'inizio: `git fetch -q origin && git checkout -q -B gemello2/495-carta-stampabile origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello2/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Voce 56, chiesta da Marco il 5/8 indicando **incompetech.com/graphpaper**. Nell'ordine di priorità di `ROADMAP.md` è al posto **19**, con questa nota: «il rapporto fra ciò che costa e ciò che rende è il migliore della coda».

Come funziona la fonte, secondo ROADMAP (riga 753):
- **77 generatori** di carta stampabile, in sette famiglie: quadretti, puntinata, isometrica, esagonale, polare, logaritmica, pentagrammi, Cornell, storyboard, prospettiva…;
- non producono un PDF: producono una **lista di disegno** fatta di sette primitive: `L` linea, `P` polilinea, `D` disco, `C` cerchio, `T` testo, `R` rettangolo, `S` stile;
- **una sola funzione**, `dlToPdfOps` (3.180 caratteri), la traduce in PDF;
- licenza dichiarata **CC0**;
- peso di circa 238 KB, che si caricano con `import()` alla prima apertura.

Il criterio 56 è rosso: in `src` non ci sono `dlToFabric` né `dlToPdf`, e non c'è la cartella `features/carta`.

## COSA DEVI FARE (prima parte)
1. **La licenza, prima di tutto.** Trova sul sito la licenza **scritta**. Salva in `docs/LICENZA-CARTA-495.md` il testo esatto, l'indirizzo e la data. Se non è CC0 o pubblico dominio **nero su bianco**, **fermati** (regola 7).
2. **La fonte**: porta in `src/features/carta/` il codice dei generatori, con un'intestazione di attribuzione. In questa parte **solo quattro famiglie**: quadretti, puntinata, righe, Cornell.
3. **`dlToFabric`**, la funzione gemella di `dlToPdfOps`: da lista di disegno a oggetti Fabric (linee, polilinee, cerchi, dischi, testi, rettangoli, con lo stile). Pura e provata, in `src/features/carta/dl-to-fabric.ts`.
4. **Il gesto**: uno strumento «Carta» nella barra dell'editor (una voce in `editor-plugin-manifest.ts`, dove oggi ce ne sono 21). Il suo pannello si carica a richiesta: scegli la carta e il passo, e la pagina corrente si riempie con un gruppo bloccato sul fondo.
5. **Il peso**: il codice della carta non entra nel pacchetto principale. La voce del manifest è l'unica cosa che l'editor paga all'apertura, al massimo 300 B raw.
6. **Le prove** (`tests/carta-495.test.ts`):
   - `dlToFabric` traduce ognuna delle sette primitive;
   - una pagina di quadretti ha il numero di linee giusto per il passo scelto;
   - la puntinata ha il numero di punti giusto.
7. **Dal vivo**: le quattro carte applicate a una pagina A4. Schermate in `docs/prove/495/`.

## TERRITORIO: puoi toccare SOLO
- `src/features/carta/` (nuovo): i generatori, `dl-to-fabric.ts`, il pannello
- `src/features/editor/plugins/editor-plugin-manifest.ts`: solo la voce nuova
- il registro dei pannelli degli strumenti: solo la riga del pannello nuovo, a caricamento differito
- i dizionari: solo le chiavi della carta · `tests/carta-495.test.ts` (nuovo) · `docs/LICENZA-CARTA-495.md` (nuovo) · `docs/prove/495/`

## CONDIZIONI DI ARRESTO
- La licenza non è verificabile per iscritto → **fermati**.
- Dal sito si scaricano solo PDF e non il codice dei generatori → **fermati** e riporta cosa c'è.
- Il peso contato cresce più di 300 B → **fermati**.

---

## IL GIRO UFFICIALE, alla fine, sullo sha finale

Sul box: build, `npm run test:budgets`, `npm run test:unit`, `npm run typecheck`, `npm run lint`.
**Atteso**: nessuna riga `FAIL` nuova rispetto alla base; nelle prove unitarie, **0 falliti**, oppure esattamente gli stessi della base, elencati per nome.

## TERRENO DI ALTRI: file del giro assegnati ad altre lettere

| Lettera | File |
| --- | --- |
| 343 | `le-migliori.ts`, `admin-generazioni.ts`, `src/app/admin/generazioni/vista.tsx`, la gallery di `/genera-immagini`, le colonne `miglioreIl` e `miglioreDa` |
| 421 | tetto.ts, consumo-ai.ts, quota.ts, quota-persona.ts, tetto-ai.ts, blocco-quota.ts, quota-ai-card.tsx |
| 422 | tetto-ai.ts, limiti-piani.ts |
| 423 | il cancello raster (e2e/test-raster.mjs, le sue basi) e la chiamata in `npm run check` |
| 424 | lo schema del database e `drizzle/` |
| 425 | il salvataggio del client (dove sta il retry) e il suo avviso |
| 426 | l'albero `src/app/(marketing)/modelli/` e `sitemap.ts` |
| 427 | il montaggio del photobook (`photobook-vista.tsx` e la superficie raccolte) |
| 450 | `ai.ts`, `immagini-generate.ts`, `admin-consumi.ts`, `admin-migrations.ts` |
| 451 | il catalogo font e lo script prepara-font |
| 452 | `libro-collaborativo.ts` e il pannello del libro |
| 453 | `genera-client.tsx`, `admin-blog-ai.tsx`, `src/features/ai/api/*`, `diagram-sidebar.tsx` |
| 454 | `users.ts`, `auth.ts`, il middleware |
| 464 | `cornici-leggero.ts`, `frame-placeholder.ts`, `editor-frames.ts`, `editor-shape-factories.ts`, `segnaposto-svg.tsx`, `use-canvas-events.ts`, i due totali di peso in `check-quality-budgets.mjs` |
| 480 | `template-sidebar.tsx`, `template-filtro.ts` |
| 481 | `pannello-componenti-tela.tsx` |
| 482 | `text-effects.ts`, `e2e/smoke-forme-testo.mjs` |
| 483 | `src/features/prezzi/`, `src/app/(dashboard)/account/page.tsx`, `src/app/(marketing)/prezzi/page.tsx` |
| 484 | `gruppo-aiuto-ai.tsx`, `editor-vettoriale.ts` |
| 485 | nessun file di codice (solo un documento) |
| 486 | `frame-shapes.ts`, `frame-sidebar.tsx` |
| 487 | `src/lib/ambiente.ts`, `src/app/api/[[...route]]/route.ts`, il commento in testa a `boards.ts` |
| 488 | `shape-sidebar.tsx`, `foglio-vuoto-guidato.tsx`, `editor.tsx` |
| 489 | `shape-sidebar.tsx`, `ordine-elementi.ts` |
| 490 | le assegnazioni `categoriaMercato` dei modelli incorporati |
| 492 | `admin-limiti-piani.ts` |
| 493 | la sezione CSS e la guardia della build in `check-quality-budgets.mjs` |
| 494 | nessun file di codice (solo un documento) |
| 497 | i 10 file della voce 42 (`footer.tsx`, `watermark-panel.tsx`, `layers-sidebar.tsx`, `styles-sidebar.tsx`, `table-render.ts`, `watermark.ts`, `rulers.tsx`, `settings-sidebar.tsx`, `object-id.ts`, `fx-filters.ts`), `src/types/fabric-proprieta.d.ts`, la riga `as any` in `check-quality-budgets.mjs` |

Se il tuo territorio nomina un file che compare anche qui, tocca **solo** le righe che il tuo territorio ti assegna.
