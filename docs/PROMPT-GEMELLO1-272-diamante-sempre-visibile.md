# LETTERA D'INCARICO 272 — BUG di Marco: il diamante Pro lampeggia e sparisce; deve restare sempre, per tutti (esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: su «Livelli Magici» il diamante compare per un attimo e poi sparisce. Il codice lo mostra **solo a chi non è Pro**: mentre carica il piano lo disegna, appena sa che sei Pro lo toglie.
- **Regola tua (12/9)**: il diamante dice «questa funzione è a pagamento». Sta lì **sempre**: free, Pro, Ultra.
- **Cosa si fa**: il diamante diventa fisso su ogni funzione a pagamento dell'editor (Livelli Magici, Espandi immagine, Ingrandisci, Voce, Vettoriale, PSD); il blocco per chi non paga resta dov'è (dentro il pannello, al clic).
- **Chi**: Gemello 1, ramo `claude/272-diamante-sempre-visibile`, 1 commit.
- **Fatto quando**: prova in browser con piano free, pro e ultra: il diamante c'è in tutti e tre, e non lampeggia.
- **Non si tocca**: il segno stesso (`segno-pro.tsx`), i paywall, le rotte, i registri, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a 3a43ca49e. Marco, 12/9, con
> screenshot dell'editor (pannello Magia AI, voce «Livelli Magici»): «dovrebbe comparire il
> diamante, lo fa per qualche decimo di secondo e poi sparisce; le funzioni Pro (tutte le funzioni
> a pagamento) devono avere il diamante sempre visibile, sia per i free sia per i pro sia per gli
> ultra». Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0
- `git grep -n -E "corona=\{" origin/main -- src` (oggi 2 righe: `ai-sidebar.tsx:725`,
  `navbar.tsx:1868`) e `ls-remote --heads origin | grep 272`.
- Leggi `e2e/smoke-livelli-tra-le-ai-204.mjs`: se una sua lettura pretende che il segno
  **sparisca** col piano pro, quella lettura è il bug messo a prova e va rovesciata (§3).

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| la voce nel menu Magia AI | `src/features/editor/components/ai-sidebar.tsx:721-726` | `corona={!livelliPro}`: il diamante **solo se non Pro** |
| da dove viene `livelliPro` | `:136-138` | `useQuotaAi()`; `livelliPro = quotaAi.data?.piano === "pro" \|\| … "ultra"` — **finché la risposta non arriva `data` è `undefined`** → `livelliPro` falso → diamante disegnato; alla risposta (Marco è Pro/Ultra) → tolto. È il lampeggio |
| la card | `:96-120` | `corona?: boolean` → `<SegnoPro taglia="s" />` (`:112-116`); commento della 340: «la serratura si VEDE» — la serratura, non la funzione |
| il segno | `src/components/segno-pro.tsx` (26 righe) | `Gem` di lucide, token `--segno-pro`, `aria-label` `pro.etichetta`: **non cambia** |
| stesso difetto altrove | `navbar.tsx:1868` | `corona={bloccatoPsd}`: il diamante sull'export PSD solo per chi è bloccato (voce 276 dice: PSD solo Pro, **con la corona**) |
| dove il diamante è già fisso (giusto) | `template-card.tsx:110`, `template-sidebar.tsx:313`, `planner-catalog-drawer.tsx:116` (`minimumPlan !== "gratis"`) | sui modelli Pro il segno non dipende dal piano dell'utente |
| le altre funzioni a pagamento nel menu AI | rotte con `premium-required`/403: `/api/outpaint` (Espandi, 403 Pro-only), `/api/ingrandisci`, `/api/voce`, `/api/vettoriale` (`git grep -n "premium-required" origin/main -- "src/app/api/[[...route]]/"`) | **misura tu** quali voci di `ai-sidebar.tsx` le aprono: oggi nessuna porta `corona` |
| prove | `tests/segno-pro-161.test.ts`; `e2e/smoke-livelli-tra-le-ai-204.mjs:16-20, 83-89, 117-119` | la 204 fotografa «la voce e il segno Pro» e ha il controllo positivo sulla **serratura** con piano pro: da leggere, non da rompere |

## 2. La cura (un commit)
1. `ai-sidebar.tsx`: `corona` diventa una **proprietà della funzione**, non dell'utente. Un
   elenco `FUNZIONI_A_PAGAMENTO` (costante nel file, con il commento «regola di Marco, 12/9: il
   diamante dice che è a pagamento, sta sempre») e ogni card del menu Magia AI che apre una rotta
   con `premium-required`/403 passa `corona` **sempre vero**: Livelli Magici, Espandi immagine,
   Ingrandisci, Voce narrante, Vettoriale (quelle che misuri al passo 0). `livelliPro` resta
   per quello che fa dopo il clic (la serratura dentro il pannello, `magic-layers-sidebar.tsx:479`).
2. `navbar.tsx:1868`: `corona` sull'export PSD **sempre vero** (`bloccatoPsd` resta per il blocco).
3. Nessuna chiave i18n nuova: `pro.etichetta` esiste in 36 lingue.

Fuori territorio: `segno-pro.tsx`, i paywall e i 402/403, le rotte, il pannello Livelli Magici,
i registri, `package.json`. Tetti fermi: sono booleani.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria strutturale** `tests/diamante-sempre-272.test.ts`: in `src/features/editor` nessun
   `corona={!` né `corona={bloccato`/`corona={…Pro}` (regex sul sorgente: il diamante non dipende
   da un piano); ogni voce dell'elenco `FUNZIONI_A_PAGAMENTO` porta `corona`. **Controllo
   positivo**: la copia del sorgente con `corona={!livelliPro}` arrossisce.
2. **In browser** `e2e/test-diamante-272.mjs`: apri l'editor con `/api/quota-ai` finto che risponde
   `piano: "free"`, poi `"pro"`, poi `"ultra"` (idioma di `apriMenuAi(piano)` in
   `smoke-livelli-tra-le-ai-204.mjs:119`): in tutti e tre, dentro `ai-entra-livelli` esiste
   `[role="img"][aria-label]` del segno, ed **è visibile anche prima che la risposta arrivi**
   (ritarda la risposta finta di 1,5 s e leggi il segno a 200 ms e a 2 s: c'è entrambe le volte).
   Lo stesso sull'export PSD nel menu File. Screenshot 1440 px nei due temi con piano pro.
   **Controllo positivo**: su main puro la lettura a 2 s con piano pro è rossa.
3. **Non regressione**: `smoke-livelli-tra-le-ai-204.mjs` (se pretendeva l'assenza del segno col
   piano pro, si rovescia e lo scrivi in ricevuta), `test-psd-pro-276.mjs`, `segno-pro-161`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
node e2e/run.mjs e2e/test-diamante-272.mjs
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: le righe cambiate, l'elenco delle funzioni a pagamento che ora portano il diamante
(con la rotta che lo giustifica), l'esito delle prove col numero e i controlli positivi, le
schermate, i cancelli con l'uscita. **Condizioni di arresto**: una funzione del menu AI è a
pagamento ma la sua rotta non risponde `premium-required`/403 (scrivila: decide Marco se è Pro);
la smoke 204 ha una lettura che contraddice la regola di Marco in modo che non si possa rovesciare
senza toccare la serratura.
