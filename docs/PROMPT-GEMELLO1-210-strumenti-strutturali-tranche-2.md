# LETTERA D'INCARICO 210 — le guide della 155 scendono sul foglio vero (voce 155, tranche 2; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il pannello Componenti calcola margini e colonne su un foglio FISSO 1920×1080,
  non sul tuo; le guide le mostra come numeri e non le disegna mai sul foglio.
- **Cosa si fa**: un pulsante «Mostra le guide sul foglio» che legge il formato vero e posa
  margini + 12 colonne come guide magenta del motore che c'è già (si vedono, attirano, non
  escono negli export). Secondo clic: le toglie. Prova in browser con i pixel.
- **Chi**: Gemello 1, ramo `claude/210-guide-sul-foglio`, 1-2 commit.
- **Fatto quando**: su /demo, dal menu File → Componenti, un clic posa 28 guide sul foglio (e2e
  verde a 1440 e 390 px, due temi) e un oggetto trascinato si aggancia a una colonna.
- **Non si tocca**: `align-distribute.ts`, il motore `grid-guides.ts` (salvo il ritorno di
  `addGuide`), i componenti riusabili, `package.json`, i registri.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La voce 155
> (ROADMAP.md:1111) è PARZIALE: tranche 1 il 17/8 (`0534ea29`, `griglie-guide.ts`, 7/7);
> «restano i comandi in pagina e la prova in browser». La lettera 318 (Gemello 2, fusa con
> `51aa0f67`, ROADMAP.md:1432) ha portato la superficie `pannello-componenti-tela.tsx`.
> Direzione di Marco 17/8: «yft-design: si prendono gli algoritmi, non i template cinesi».
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin`: `gemello2/318-strumenti-strutturali` (8fb6b3c5, già fusa),
  `claude/137-griglie-stampabili` (voce 137, griglie da stampa: altra cosa). Nessun ramo 210.
- `docs/`: nessuna lettera su 155 oltre la 318 (unica PROMPT in docs: 250-191).
- Se trovi un ramo che già posa le guide della 155 sul foglio: fermati e scrivilo.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| nucleo puro | `src/features/editor/utils/griglie-guide.ts` | 219 righe: `guideMargine` 31-42 (4 margini + 2 centri = 6), `grigliaColonne` 49-65 (2 per colonna), `grigliaRighe` 68-84, `aggancia` 98-116, `agganciaOggetto` 124-145, componenti 149-219 |
| prove del nucleo | `tests/griglie-guide.test.ts` | 7 test (righe 18, 29, 43, 50, 61, 73, 108) |
| superficie | `src/features/editor/components/pannello-componenti-tela.tsx` | 368 righe; menu File `navbar-menu-componenti` (navbar.tsx:1338), import pigro navbar.tsx:22-23 |
| **formato fisso** | pannello :192-193 | `guideMargine({ larghezza: 1920, altezza: 1080 })`, `grigliaColonne({…1920×1080}, 12)`: mai `editor.getWorkspace()` (0 occorrenze nel file) |
| guide solo numeri | pannello :344-347 | «Margini: 115 · Colonne: 12 × 2» — nessuna guida sul foglio |
| snap a metà | pannello :204 | `const tutti = guide;` — aggancia SOLO a margini/centri, le colonne che mostra non attirano |
| motore che c'è | `grid-guides.ts` | `addGuide(orientation, pos?)` 1244-1260 (`makeGuide` name:"guide", 240-258), `clearGuides` 1261-1268 (toglie TUTTE), «le guide manuali attirano sempre» :735, Ctrl spegne la calamita :17; API in `types.ts:326-333` |
| idioma e2e | `e2e/test-grid-guides.mjs` | `window.__ed`, `getWorkspace()` left/top :65-67, `addGuide("v", left+250)` :68, conteggio `name === "guide"` :71, snap e Ctrl :182-183 |
| prova 318 | `tests/componenti-strutturali-318.test.ts` | 3 test (21, 39, 83): importa il nucleo, ciclo componenti, snap |
| i18n | `src/lib/i18n/it.ts:3029-3032` | 22 chiavi `componenti.*` in it/en; 36 dizionari in `src/lib/i18n/` |

Le due funzioni di 155 e il motore di 55/56 non si parlano: la 155 SA dove stanno margini e
colonne, il motore SA disegnare e attirare. La tranche 2 li collega, senza rifare nulla.

## 2. La cura (una cosa sola: le guide della 155 diventano guide del motore)

1. `griglie-guide.ts`: una funzione pura nuova `guideStrutturali(formato, colonne = 12): Guida[]`
   = `guideMargine` ∪ `grigliaColonne`, **senza doppioni** per (orientamento, posizione): il
   margine sinistro coincide con `colonna-1-inizio` e il destro con `colonna-12-fine` (stesso
   6% di default, righe 32 e 54). Per 1920×1080 a 12 colonne escono **28** guide (6 + 24 − 2).
2. `grid-guides.ts:1244` e `types.ts:332`: `addGuide` **restituisce** la `fabric.Line` creata
   (oggi `void`); chi ignora il ritorno non cambia. (D1: da confermare da ZCode — è l'unico tocco
   al motore, serve per togliere SOLO le guide nostre senza `clearGuides`.)
3. Pannello: il formato vero da `editor.getWorkspace()` (`getScaledWidth/Height`, idioma
   pptx-export.ts:90) sostituisce il 1920×1080 alle righe 192-193 — vale anche per
   `agganciaSelezione`, che ora aggancia a `guideStrutturali` (colonne comprese, riga 204).
4. Pannello: pulsante `data-testid="componenti-guide-foglio"` (chiave i18n nuova
   `componenti.guideFoglio` «Mostra le guide sul foglio» / `componenti.guideFoglioTogli`
   «Togli le guide del foglio», ×36, tu informale). Clic: per ogni guida
   `editor.addGuide(orient === "verticale" ? "v" : "h", left/top del foglio + posizione)`
   (conversione foglio→tela come in e2e :65-68); le linee restano in un `useRef` e il pulsante
   passa a «Togli». Secondo clic: `editor.canvas.remove(...linee)` + `requestRenderAll`.
   Undo unico (criterio della voce): un solo salvataggio a fine lotto, lo stesso gancio di
   `clearGuides` (:1267) — se dal pannello non è raggiungibile, dichiaralo nella ricevuta.
5. Il messaggio :226 e il riquadro :344-347 dicono il formato vero («1080×1080 · margini 65»).

Fuori territorio: scelta del numero di colonne (resta 12: tranche 3), righe orizzontali,
allineamento/distribuzione (`align-distribute.ts`, voce 138), componenti riusabili (318).
Niente template, niente asset, niente dipendenze (direzione 17/8).

## 3. Le prove (prima rosse, poi verdi)

1. **Unitaria** `tests/guide-sul-foglio-210.test.ts`: `guideStrutturali(1920×1080, 12)` dà 28
   guide, nessuna coppia (orientamento, posizione) ripetuta, tutte dentro il foglio; con
   1080×1080 le posizioni cambiano (il formato conta). Prova strutturale: il sorgente del
   pannello contiene `getWorkspace` e NON il letterale `1920` (idioma 318 :21).
   **Controllo positivo**: senza il filtro dei doppioni la prova dà 30 e arrossisce.
2. **In browser** `e2e/test-guide-foglio-210.mjs` (da `test-grid-guides.mjs`): su `/demo`
   apri File → `navbar-menu-componenti`, clic `componenti-guide-foglio`: le guide
   `name === "guide"` passano da 0 a 28 e stanno dentro `getWorkspace()`; crea un oggetto col
   command layer a 3 px da `colonna-2-inizio` e trascinalo: `left` finisce SULLA colonna
   (idioma :132-183), con Ctrl no; secondo clic: 0 guide. Esporta PNG: nessuna linea magenta
   (le guide sono `name:"guide"`, escluse). Schermate a 1440 e 390 px, tema chiaro e scuro.
3. **Non regressione**: `tests/griglie-guide.test.ts` 7/7, `tests/componenti-strutturali-318`
   3/3, `e2e/test-grid-guides.mjs` verde (il ritorno di `addGuide` non cambia il motore).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove ×36
npm run test:budgets     # il pannello è pigro (navbar.tsx:22): il gzip dell'editor non si muove
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (o due: nucleo+motore, poi pannello+e2e) con: le righe cambiate, l'esito delle
prove col numero (28 guide, snap alla colonna sì/Ctrl no), i cancelli con l'uscita, le quattro
schermate, e ciò che non hai fatto. Condizioni di arresto: se `addGuide` non può restituire
la linea senza rompere `tests/griglie-template-137` o `test-grid-guides`, fermati e scrivilo;
se il foglio di `/demo` non è un `fabric.Rect` con `getScaledWidth`, misura e scrivi.
