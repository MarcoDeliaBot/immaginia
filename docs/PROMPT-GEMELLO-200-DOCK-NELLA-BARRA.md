# LETTERA D'INCARICO 200 — Note e Cronologia entrano nella barra in basso, a sinistra (Gemello 1, correzione di disegno ordinata da Marco)

> Scritta dal cervello di cantiere il 7/9/2026 su `origin/main` a `2cc6093b`.
> Marco, il 7/9: «Note e Cronologia dovevano andare nella barra in basso a
> sinistra; lo ricordo benissimo». La richiesta è del **19/7** («aggiungi a
> singolo progetto il log visibile in basso a sinistra, aggiungi le NOTE
> esempio», `CONTINUA.md:25004`) e fu fatta lo stesso giorno (49478d45) —
> come **pillola galleggiante** sopra il canvas, mentre la barra in basso
> esisteva già da tre giorni (la barra delle pagine, 16/7). La parola «barra»
> si è persa nell'esecuzione. Questa lettera la rimette.
> Ramo `claude/200-dock-nella-barra` da `origin/main`. Ricevuta = commit
> spinto. Mai su main. Registri e `package.json` non si toccano.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| la pillola | `src/features/editor/components/project-dock.tsx:173` | `absolute bottom-2 left-1/2 -translate-x-1/2 … lg:bottom-4 lg:left-4`: dentro il contenitore del canvas, **sopra** la barra; su telefono centrata (23/7, d58adb01) |
| dove è montata | `editor.tsx:1923-1925` | `{panels.dock && (<ProjectDock …/>)}` dentro il contenitore `relative` del canvas |
| la barra in basso | `page-strip.tsx:193` (399 righe), montata a `editor.tsx:1957` con `{panels.pagine && <PageStrip …/>}` | `z-[41] flex h-[76px] w-full shrink-0 items-center gap-x-2 overflow-x-auto border-t bg-card px-2`: le miniature (`data-testid="page-thumb"`), poi «+», zoom, «Pagina n di m» |
| gli interruttori dei pannelli (voce 226, 26/8) | `use-editor-panels.ts:30` | `PREDEFINITI = { pagine: true, dock: true, barra: true }` — «barra pagine» e «dock Note e Cronologia» sono **due interruttori distinti** in Impostazioni → Pannelli nascosti (`settings.pannello.dock`) |
| cosa fa la pillola | `project-dock.tsx` | **Note**: apre il taccuino (`notes-panel`, `notes-sticky`, `notes-input`); **Cronologia**: pannello a scomparsa con le azioni del progetto (`dock.history`, `dock.historyTitle`, `GET /api/activity?projectId`) |
| chi la prova | `e2e/smoke-confronto.mjs`, `smoke-confronto-versioni.mjs`, `smoke-tabelle-vive.mjs`, `smoke-traguardi.mjs`, `smoke-icone-libreria.mjs`, `smoke-barcode-artistico.mjs` | sei smoke la cercano per testid: non devono rompersi |

## 2. La cura (disegno deciso da Marco: nella barra, a sinistra)

1. **I due pulsanti entrano nella barra delle pagine**, come primo gruppo a
   sinistra, prima delle miniature: stessa altezza della barra (76 px), stile
   dei pulsanti che la barra già usa (il «+» e lo zoom), etichette
   `dock.notes`/`dock.history` che esistono già. Un separatore verticale
   sottile fra il gruppo e le miniature (il ruolo `border` del tema, niente
   colori nuovi).
2. **I pannelli che aprono restano quelli**: il taccuino delle note e la
   cronologia si aprono **verso l'alto** dalla barra, ancorati a sinistra,
   con gli stessi testid (`notes-panel`, `notes-sticky`, `notes-input`, e
   quelli della cronologia): le sei smoke devono passare senza toccarle.
3. **La pillola sparisce** da sopra il canvas: `ProjectDock` smette di essere
   `absolute`; la sua logica (stato, fetch, taccuino) resta in un modulo solo,
   montato dalla barra. Niente codice duplicato: i pulsanti nella barra
   chiamano lo stesso componente.
4. **Gli interruttori della voce 226 restano coerenti**: «barra pagine»
   spenta e «dock» accesa → il gruppo Note/Cronologia resta visibile in una
   **barra ridotta** (solo il gruppo, altezza minima), perché un interruttore
   non può spegnere una cosa che l'utente ha chiesto di tenere; «dock» spenta
   → il gruppo sparisce dalla barra. Le tre combinazioni si provano.
5. **Telefono**: il gruppo sta nella barra anche su schermi stretti (la barra
   scorre in orizzontale, `overflow-x-auto`): niente più pillola centrata
   sopra il foglio, che sul telefono copriva il disegno (schermate del 23/7,
   ROADMAP 13553).

Fuori territorio: il contenuto dei due pannelli (taccuino, cronologia), le
rotte `/api/notes` e `/api/activity`, la barra superiore, i registri,
`package.json`. Niente chiavi i18n nuove: le etichette esistono in 36 lingue.
Tetti fermi: si sposta, non si aggiunge.

## 3. Le prove (prima rosse, poi verdi)

1. **Unitaria strutturale** `tests/dock-nella-barra-200.test.ts`: la barra
   delle pagine monta il gruppo Note/Cronologia; `editor.tsx` non monta più
   `ProjectDock` in posizione assoluta sopra il canvas; i testid storici
   esistono ancora una volta sola. **Controllo positivo**: reintroduci il
   montaggio assoluto in una copia e la prova arrossisce.
2. **In browser, con i pixel** (regola di casa): apri `/demo` a 1440 px e a
   390 px; il pulsante «Note» sta **dentro** il rettangolo della barra
   (`getBoundingClientRect` del gruppo contenuto in quello di
   `page-strip`), a sinistra delle miniature; nessun elemento assoluto sopra
   il canvas con quelle etichette; i pannelli si aprono verso l'alto e non
   coprono la barra. Nei **due temi**. Schermate prima/dopo in ricevuta:
   Marco ha chiesto questa cosa due volte, la vede da una schermata.
3. **Le tre combinazioni degli interruttori** (pagine on/off × dock on/off,
   meno la doppia off che è la via di rientro) in una e2e corta.
4. **Non regressione**: le sei smoke sopra, `npm run test:e2e:pages-44` se
   tocca la barra, e la prova che le note restano escluse dagli export
   (`withGuidesHidden`, già coperta: non toccarla, lanciala).

## 4. Cancelli prima della consegna

```
npm run typecheck && npm run lint
npm run test:unit            # nessun «not ok»
npm run test:i18n            # 0 difetti (nessuna chiave nuova: se ne serve una, 36 dizionari)
npm run test:budgets         # tetti fermi: è uno spostamento
node e2e/run.mjs <la tua prova pixel> + le sei smoke
```

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta

Un commit (due se separi il modulo dalla barra), le schermate prima/dopo nei
due temi e a due larghezze, l'esito delle prove col numero e il controllo
positivo, i cancelli con l'uscita, e ciò che non hai fatto. Se scopri che i
pannelli verso l'alto coprono la tela in modo che non si può accettare senza
una decisione di disegno, fermati con le schermate: decide Marco.
