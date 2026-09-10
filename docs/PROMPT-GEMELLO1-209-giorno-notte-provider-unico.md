# LETTERA D'INCARICO 209 — Giorno/Notte: l'editor entra nel tema unico, e la prova sul prodotto (voce 132, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il provider unico c'è dal 16/8 (`e04f8041d`): script prima del primo disegno,
  cookie + localStorage + account, comando a tre vie in Dashboard e Admin. Ma l'**editor** — la
  superficie più grande — non ha l'interruttore (0 `useTema` in `src/features/editor`), e nessuna
  prova apre le pagine del prodotto con la TUA scelta (cookie) e guarda i pixel: le sonde di
  contrasto emulano solo il sistema operativo, `smoke-tema` misura solo `/dev/tema` a 375 px.
- **Cosa si fa**: (1) `SelettoreTema` nel pannello Impostazioni dell'editor, stesso componente della
  Dashboard, zero chiavi nuove; (2) e2e che apre 5 pagine con cookie giorno e notte a 1440/390 e
  legge `data-tema` nell'HTML del server (niente lampo) e la luminanza dei fondi.
- **Chi**: Gemello 1, ramo `claude/209-giorno-notte-provider-unico`, 2-3 commit.
- **Fatto quando**: e2e verde 5×2×2; `test:e2e:contrasto-interno` come prima; nessun token nuovo.
- **Non si tocca**: `/roadmap` e Admin (fogli propri **apposta**), marketing (sempre chiaro, 199),
  `src/lib/tema/*`, i 30 token di `.dark` in `globals.css`.
- ⚠️ **Parte solo col tuo via**: ROADMAP:1515 «il disegno è di Marco — appena dà l'occhio (o
  autorizza il via cieco), parte». D1 qui sotto è la scelta da confermare.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La riga 132
> (ROADMAP:1085, 667 caratteri) è la descrizione del 13/8 senza stato né decisioni; DOVE-SIAMO
> §1·132 dice ancora «creare un provider globale»: stantio. La scheda del cantiere (ramo
> `cervello/scheda-cantiere`, `cce4e16ef`:180) misura: «il provider c'è dal 16/8, `/roadmap` e
> Admin hanno fogli propri apposta (`--rm-`, `--adm-`)»; :256 tiene in coda «132-prova nei due
> temi». Voce 199 (ROADMAP:853, `5653125f` fuso 4/9): il marketing resta chiaro anche di notte.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami in `ls-remote`: `gemello2/126-temi-ui` (`b3159bb42`) con `docs/PROMPT-GEMELLO-126-TEMI.md`
  e `tests/tema-file-126.test.ts` in main: la 126 ha toccato file del tema — **leggi la lettera**;
  se tocca `settings-sidebar.tsx` o `src/components/tema/*`, fermati e scrivi. Incarichi fusi:
  `claude/16-contrasti-notte`, `claude/97-marketing-notte`, `claude/107-faint-di-giorno`.
- Rifai `ls-remote --heads origin | grep -E "209|tema|notte"` e
  `git grep -c -E "useTema|SelettoreTema" origin/main -- src/features/editor` (oggi **0**).

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| il nucleo | `src/lib/tema/nucleo.ts` (174 righe) | `SCELTE_TEMA` giorno/notte/sistema :37; predefinita «sistema» :51; scrive `data-tema`, classe `dark`, `color-scheme` :109-111; `SCRIPT_TEMA` :174 |
| memoria | `deposito.ts` (135), `conto.ts` (127), `motore.ts` (118) | localStorage :70/:98/:122 + cookie un anno :32; account via `/api/preferenze/tema` :41; un motore per finestra :60 |
| primo disegno | `src/app/layout.tsx` | attributi dal cookie sul server :96 e :122-123; script inline prima di tutto :160 |
| il componente | `src/components/tema/selettore-tema.tsx:100`, `fornitore-tema.tsx:58` | `SelettoreTema` (tre vie, `icone` opzionale), `useTema()` |
| dove c'è l'interruttore | `src/app/(dashboard)/dashboard-header.tsx:53-70` | `TemaNellaBarra`: `SelettoreTema` + `useTema`, chiavi `tema.aspetto/chiaro/scuro/automatico` |
| | `src/app/admin/admin-shell.tsx:234` ← `admin-tema.tsx:85-86` | `InterruttoreTema` = fascetta su `useTema`: stesso provider |
| | `src/app/dev/tema/page.tsx` | pagina-arnese, 404 in produzione |
| **dove NON c'è** | `src/features/editor/**` | `useTema`/`SelettoreTema`/`data-tema`: **0**; `dark:`: 1; `bg-white`: 3 (`navbar.tsx` ×2, `background-sidebar.tsx` ×1); `#fff`/`#ffffff`: 23 (riempimenti di oggetti, non misurato quali siano fondi) |
| dove metterlo | `components/settings-sidebar.tsx` (595 righe) | `CollapsibleSection` «sheet» :196, «rail» :234-256, «pannelli» :265-293, «grid» :298 |
| tre tavolozze | `globals.css:224` `.dark` (30 variabili); `admin-tema.css` 53 `--adm-`, giorno :135; `roadmap/roadmap-tema.css` 174 righe, 93 token, notte in `:root`, giorno :121 | Admin e `/roadmap` seguono `data-tema` con fogli propri: **apposta** (scheda :180) |
| marketing | `(marketing)/immaginia-landing.css:12,69` | «il marketing resta SEMPRE CHIARO: i token di questo foglio sono FISSI» (199) |
| prove unitarie | `tests/` | 11 file `tema-*`/`selettore-tema`/`admin-tema-interruttore`/`roadmap-tema` |
| e2e tema | `e2e/smoke-tema.mjs` (in `test:e2e:smoke`) | apre SOLO `/dev/tema` :126/:188, viewport 375 :359; sonda dei pixel su tela :79-125 |
| e2e contrasto | `e2e/test-contrasto-interno.mjs` (1295 righe, `test:e2e:contrasto-interno`) | pagine :155-200 (editor reale, `/demo`, `/video`, blog, `/dev/dashboard-vera` + 11 schermate, anteprime); 1280/390 :257-262; **temi via `prefers-color-scheme`** :265-267 — la via «sistema», mai il cookie |
| lampo | `e2e/`, `tests/` | nessuna prova legge `data-tema` nell'HTML del server di una pagina del prodotto (grep: solo commenti in `smoke-admin-*`) |

## 2. La cura (in ordine, con i nomi dei file)
1. `settings-sidebar.tsx`: nuova `CollapsibleSection id="aspetto" title={t("tema.aspetto")}`
   dopo «rail» (:256), dentro `SelettoreTema` + `useTema()` **copiati da `TemaNellaBarra`**
   (`dashboard-header.tsx:53-70`) con le parole, senza `icone`; `data-testid="editor-tema"`.
   Le quattro chiavi `tema.*` esistono già in 36 lingue: **zero chiavi nuove** (verifica in `it.ts`).
2. `e2e/test-tema-prodotto-132.mjs` (vedi §3.2).
3. Se la prova trova un fondo fisso nell'editor: si corregge SOLO se è ≤ 5 righe e il token esiste
   già (`bg-background`, `bg-card`, `bg-muted`); altrimenti si dichiara nella ricevuta con
   file:riga e resta per la tranche 2. Nessuna tavolozza notturna nuova per l'editor: i colori
   sono i 30 di `.dark` in `globals.css`.

Fuori territorio: `/roadmap` e Admin (fogli propri apposta), il marketing (199), `/sign-in`
(non misurata qui), `src/lib/tema/*`, l'account, il motore, la Dashboard.

**D1 — da confermare da ZCode/Marco**: l'interruttore dell'editor sta nel pannello Impostazioni,
non nella navbar: la navbar ha già 1200+ righe e il selettore a parole ha bisogno di posto; se
Marco lo vuole nella barra, è uno spostamento di un commit. Una scelta sola.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/editor-tema-209.test.ts`, strutturale (idioma `tests/tema-cablaggio.test.ts`):
   `settings-sidebar.tsx` importa `SelettoreTema` e `useTema` per percorso reale e porta
   `editor-tema`; nessuna chiave `tema.*` nuova nei dizionari. **Controllo positivo**: togli
   l'import → rossa.
2. **In browser** `e2e/test-tema-prodotto-132.mjs`: pagine `/demo`, `/editor/e2e-reale`
   (`apriEditorReale`, `test-contrasto-interno.mjs:159-164`), `/dev/dashboard-vera`, `/roadmap`,
   `/` (controllo: resta chiaro). Per ciascuna × cookie `CHIAVE_TEMA` (nome in `nucleo.ts`) =
   giorno | notte × 1440/390: (a) l'HTML del server (`pg.request.get`) porta
   `data-tema="<scelta>"` su `<html>` — è `attributiPerIlServer` (`layout.tsx:96`): senza c'è il
   lampo; (b) dopo il caricamento `document.documentElement.dataset.tema` = scelta e
   `classList.contains("dark")` coerente; (c) **pixel**: screenshot e luminanza del fondo in tre
   punti (angolo alto-sinistra, pannello laterale dell'editor, fondo pagina) < 0,3 di notte e
   > 0,7 di giorno — si leggono i pixel, non `getComputedStyle` (sonda di `smoke-tema.mjs:79-125`);
   su `/` > 0,7 in **entrambi** (199); (d) nell'editor: click su `editor-tema` → Scuro →
   `data-tema="notte"`, cookie e localStorage scritti (`deposito.ts:122`), ricarica → resta.
   20 schermate. **Controllo positivo**: in locale togli `{...attributiTema}` da `layout.tsx:123`
   → (a) rossa; forza `data-tema="giorno"` con cookie notte → (c) rossa.
3. **Non regressione**: `npm run test:e2e:contrasto-interno` (le 18 pagine di prima, stessi
   numeri), `e2e/smoke-tema.mjs`, le 11 prove unitarie del tema.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # una sezione nel pannello: tetti fermi, se un numero si muove lo dichiari
npm run test:e2e:contrasto-interno
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit per passo (sezione + prova; e2e; eventuali fondi fissi) con: righe cambiate, la tabella
«pagina × tema × schermo: HTML / dataset / luminanza», le schermate, i controlli positivi, i
cancelli con l'uscita, e l'elenco dei fondi fissi trovati e NON corretti (file:riga).
**Condizioni di arresto**: `settings-sidebar.tsx` ha già una sezione tema su origin; la 126 ha
toccato gli stessi file; `attributiPerIlServer` non scrive più `data-tema`; Marco non ha dato il via.
