# LETTERA D'INCARICO 202 — la colonna Elementi in una pagina sola, nell'ordine di Marco (voce 299, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: oggi Elementi è una griglia di 12 card grandi (entra / torna indietro). Tu il 7/9 hai
  chiesto l'ordine di automo.ai: tutte le sezioni in fila, in una pagina che scorre.
- **Cosa si fa**: la home di Elementi diventa una colonna di righe orizzontali di anteprime, una per
  categoria, con «Vedi tutto» accanto al titolo. Ordine: Forme → Cornici → Tabelle → Icone →
  Stelle e scoppi → Frecce → Nuvole, poi le altre. Nessuna funzione nuova.
- **Chi**: Gemello 1, ramo `claude/202-elementi-una-pagina`, 2 commit.
- **Fatto quando**: la smoke misura le righe nell'ordine sopra, a 1440 e 390 px, nei due temi.
- **Non si tocca**: le viste interne, la ricerca, le cornici (schermata loro, Casa A del 9/9).

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Nasce dalla P5 di
> Marco del 7/9 (`docs/RICHIESTE-DI-MARCO.md:88`): «mi piaceva tantissimo l'ordine che aveva dato
> alla colonna... potevamo rubare tantissimo o tutto». Automo.ai è sorgente chiusa: si copia
> l'ORDINE, non il contenuto (ROADMAP.md:1159). La voce 176 (Marco 18/8, fusa il 26/8 in
> `bad2ef70`) resta vincolante: niente «Blocchi» in Elementi. Ricevuta = commit spinto.
> Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin` al 10/9: nessun ramo `299`. Esistono `claude/114-elementi-pro-t0` e
  `claude/81-elementi-deformano`: ricontrolla che siano già dentro main (`merge-base --is-ancestor`)
  e che non tocchino la home di `shape-sidebar.tsx`. Se uno la tocca: fermati e scrivilo.
- `docs/` su origin/main non ha nessuna LETTERA/PROMPT 299 (solo LETTERA-340, MISURA-176).
- Se trovi la home già a righe: arresto con la misura.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Voce 299 | `ROADMAP.md:1159` | «NON INIZIATA — l'analisi dei buchi è fatta (7/9)»; ordine voluto: Forme → Cornici → Tabelle → Icone → Stelle e scoppi → Frecce → Nuvole; TRE mancanze: (1) pagina unica, (2) linguette sorgenti, (3) chip filtro. Questa lettera = (1) |
| Voce 176 | `ROADMAP.md:1118` | DECISO da Marco: Blocchi sotto Testi; Numeri con categoria e icona propria (`Hash`) |
| Il pannello | `src/features/editor/components/shape-sidebar.tsx` | 1874 righe; `aside` largo 360 px (1065-1067) |
| Le viste | `shape-sidebar.tsx:476-490` | `ElemView`: null + 9 viste (shapes, buttons, lines, icons, decor, stickers, charts, tables, numbers) |
| Le card | `shape-sidebar.tsx:959-983` | `CATS`: 9 card; più 3 card fisse: `cat-card-frames` (1210, apre lo strumento `frames` con `__corniciVista="cornici"`), `cat-card-collage` (1233), `cat-card-qr` (1254) |
| La home | `shape-sidebar.tsx:985` | `home = !qq && view === null`; 1109-1267: recenti (`elements-recent`, striscia orizzontale 1116-1123) → consigliati (`elements-suggested`, 1130-1173) → griglia `elements-cats` a 3 colonne (1178-1265) |
| Torna indietro | `shape-sidebar.tsx:1090-1105` | `elements-back` → `setView(null)` |
| Le sezioni | `shape-sidebar.tsx` | `shapes-section` 1272 (gruppi da `CATEGORIE_FORME`, 1313-1322), `arrows-section` 1361, `lines-section` 1384, `icons-section` 1418, `iconify-section` 1527, `buttons-section` 1582, `decor-section` 1621, `stickers-section` 1658, `charts-section` 1693, `tables-section` 1782, `stats-section` 1821 |
| Chi sta in che vista | `src/features/editor/data/sottocategorie-elementi.ts:39-60` | mappa `SOTTOCATEGORIE` (voce 144-B): la prova la legge da qui |
| Stelle e scoppi | `src/features/editor/utils/shapes.ts:198` | gruppo `stelle-poligoni`, testid `shapes-cat-stelle-poligoni`; titolo `shapes.gruppo.stelle-poligoni` = «Stelle e poligoni» (`it.ts:2843`) |
| Nuvole | `shape-sidebar.tsx:243,255` | UNA icona locale (`FaCloud`, etichetta «cloud nuvola sky»); i sinonimi 222-223 mandano «nuvola» su `cloud` di iconify (130 icone, caricate pigre: `modIconify` 821) |
| Cornici in Elementi | `shape-sidebar.tsx:373-376` | l'anteprima `SegnapostoSvg` da `FRAME_CATALOG` esiste già qui dentro |
| «Vedi tutto» | `src/lib/i18n/it.ts` | non esiste nel dominio elementi: solo `todo.seeAll` (1853) e `dash.templates.seeAll` (1928) |
| Prove che entrano dalle card | `e2e/` | `cat-card-` in 11 file (fra cui `smoke-icone-libreria.mjs` 8 volte, `smoke-subcategorie-144b.mjs` 4); `elements-cats`/`elements-home`/`elements-back` in 5 file |
| Tetti | `scripts/check-quality-budgets.mjs` | nessun tetto di righe su `shape-sidebar.tsx` (i tetti a righe: 591, 602, 646, 693, 722); JS iniziale editor raw ≤ 436 000 B (1782) |

Casa A (Marco, 9/9, `docs/SCHEDA-CANTIERE.md:25`): Collage e Cornici hanno schermate separate.
La riga «Cornici» qui NON le riporta dentro: il suo «Vedi tutto» apre lo strumento come oggi la card.

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **L'ordine è un dato**: nuovo `src/features/editor/data/ordine-elementi.ts` con
   `ORDINE_ELEMENTI`: `{ id, etichetta: TranslationKey, testid: "riga-elementi-<id>", vediTutto }`.
   I primi sette, nell'ordine di Marco: `forme` (vista `shapes`), `cornici` (strumento `frames`,
   `__corniciVista="cornici"`), `tabelle` (vista `tables`), `icone` (vista `icons`),
   `stelle` (vista `shapes` + scorrimento a `shapes-cat-stelle-poligoni`), `frecce` (vista `lines`),
   `nuvole` (ricerca `q="nuvola"`). **D1**: dopo i sette, le altre nell'ordine di oggi: bottoni,
   decori, adesivi, grafici, numeri, collage, qr — nessuna categoria orfana (da confermare da ZCode).
2. **La home a righe** in `shape-sidebar.tsx`: al posto della griglia 1178-1265, per ogni voce di
   `ORDINE_ELEMENTI` una riga: `SectionTitle` + pulsante «Vedi tutto» a destra + striscia
   orizzontale (stesso idioma di `elements-recent`, 1116-1123) con le prime 6-8 anteprime della
   categoria, cliccabili con i gestori che esistono (`addBasic`, `addShape`, `addDecor`,
   `addSticker`, le icone locali, le frecce di `arrows-section`). Cornici: 6 `SegnapostoSvg`
   (373-376) che aprono lo strumento. Tabelle: una tessera che apre la vista (D2: la riga Tabelle
   non aggiunge tabelle, il modulo righe×colonne resta nella vista). Nuvole: `FaCloud` + «Vedi tutto».
   Il pulsante «Vedi tutto» PORTA il `data-testid="cat-card-<k>"` di oggi e fa `setView(k)` (o apre
   lo strumento) esattamente come la card: le 11 prove che entrano dalle card non cambiano.
   Il contenitore della colonna tiene `data-testid="elements-cats"` (5 prove lo cercano).
3. Recenti e consigliati restano sopra (ordine Canva: 1108). La barra «indietro» (1090-1105), la
   ricerca e le viste interne non cambiano di una riga.
4. Chiave nuova `elements.seeAll` («Vedi tutto») in **36** dizionari con `scripts/i18n-add.mjs`
   (attento: `en.ts` è in CRLF, l'inglese dell'editor sta in `en-editor.ts`).

Fuori territorio: linguette Stock / Marchio / I miei asset e chip filtro (tranche 2 e 3 della 299);
Blocchi (176); Collage e Cornici come schermate (Casa A); nessuna icona iconify caricata in home.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/ordine-elementi-299.test.ts`: i primi sette id di `ORDINE_ELEMENTI` sono
   esattamente forme, cornici, tabelle, icone, stelle, frecce, nuvole; ogni `vediTutto` punta a una
   vista di `VistaElementi` o a uno strumento; ogni vista di `SOTTOCATEGORIE` è raggiunta da almeno
   una riga. **Controllo positivo**: scambia due dei sette nel dato → la prova arrossisce.
2. **In browser** `e2e/smoke-elementi-una-pagina-299.mjs` (apri Elementi come `smoke-elem-menu.mjs`,
   su `/demo`): le righe `riga-elementi-*` stanno nel DOM con `getBoundingClientRect().top`
   crescente nell'ordine dei sette; ogni riga tranne Nuvole ha ≥ 1 tessera; una tessera di Forme
   aggiunge un oggetto (`window.__ed.canvas.getObjects()` +1); «Vedi tutto» di Forme mostra
   `shapes-section` ed `elements-back` riporta le righe; «Vedi tutto» di Cornici apre il pannello
   cornici; a **1440 e 390 px, nei due temi**: nessuno scorrimento orizzontale del pannello
   (`scrollWidth ≤ clientWidth` dell'`aside`) e testi leggibili — si misura, non si ragiona.
   **Controllo positivo**: con l'ordine di oggi (griglia) la sonda dell'ordine è rossa.
3. **Non regressione**: `smoke-elem-menu.mjs`, `smoke-subcategorie-144b.mjs`,
   `smoke-icone-libreria.mjs`, `test-forme-188.mjs`, `test-cornici-74.mjs`, `e2e-cornici-74.mjs`,
   `smoke-editor-additions.mjs`: verdi con gli stessi numeri di prima (scrivili).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # una chiave nuova
npm run test:budgets     # JS iniziale editor: scrivi il numero prima/dopo
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (dato + prova; home + smoke) con: le righe cambiate, l'esito delle prove col numero e il
controllo positivo, i cancelli con l'uscita, quattro schermate (1440/390 × chiaro/scuro) della home a
righe, e ciò che non hai fatto. Condizioni di arresto: se `elements-cats` non può restare sul nuovo
contenitore senza rompere una delle 5 prove, o se una riga costringe a caricare iconify in home,
fermati e scrivi la misura: l'arresto con la misura è una consegna.
