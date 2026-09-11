# LETTERA D'INCARICO 263 — `en.ts` si spezza per superficie e i tetti dell'editor scendono (voci 32 e 292, tranche «coda lunga»; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il chunk del dizionario inglese pesa ~98 KB all'apertura dell'editor ed è l'unica leva
  vera per far scendere i tetti della voce 292 (l'arresto 214 lo ha misurato: react-color e jspdf sono
  già pigri). In `en.ts` restano 545 chiavi; **87** le usano solo superfici che l'editor non mostra.
- **Cosa si fa**: quelle chiavi escono in pezzi `en-*.ts` registrati da chi le mostra (meccanismo già
  in casa, 38 pezzi). Poi si misura la build e i tetti scendono nello stesso commit, riga `tetto:`.
- **Chi**: Gemello 2, ramo `gemello2/263-en-ts-in-pezzi`, 3 commit.
- **Fatto quando**: ≥87 chiavi fuori da `en.ts` (di più se il cancello lascia uscire le condivise), i
  tre tetti dell'editor abbassati sul misurato, cancello dei pezzi verde, smoke dei pezzi verde.
- **Non si tocca**: i 36 dizionari tradotti (nessuna chiave cambia nome), `package.json`, registri.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 32 (ROADMAP
> :971, «avanzata molto il 7/8, non chiusa»: 295 chiavi fuori, resta la coda lunga) e voce 292
> (:1153, «la discesa promessa come voce separata di ottimizzazione»). L'arresto 214
> (`docs/ARRESTO-214-discesa-tetti-react-color-jspdf.md`) indica questa leva e la stima «dieci volte»
> lo scatto. Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Nessun ramo `*263*`, `*en-ts*`, `*pezzi*` su origin; nessuna lettera in `docs/` sulla coda lunga
  della 32. Ricontrolla: `ls-remote --heads origin | grep -E "263|pezz|en-ts|tett"`.
- Rileggi `ROADMAP.md:971` per intero: le trappole del 7/8 (cancello che leggeva i commenti, regola
  per prefisso) sono già curate; non rifarle.
- `en.ts` è in **CRLF** (`memory`: un `i18n-add` ci ha saldato una chiave alla riga prima). Togli
  righe intere, in binario; `git diff --stat` deve mostrare SOLO le righe tolte.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il peso | `scripts/check-quality-budgets.mjs:1279, 1306` | «Il chunk del dizionario pesa 98 501 B all'apertura dell'editor … stringhe di superfici che l'editor non mostra mai» |
| i tetti dell'editor | `:1445-1446, :1708, :1741, :1786` | moduli client dichiarati raw 423.000 / gzip 148.500; peso totale raw 1.720.000 / gzip 527.500; JS iniziale VERO raw 436.000. Dashboard `:1825` 725.000 |
| il formato | `:476` | `tetto: <etichetta> <vecchio> → <nuovo> — <perché> (voce <n>)` |
| `en.ts` oggi | `src/lib/i18n/en.ts` | 28.254 B (CRLF, 551 righe), **545** chiavi piatte `"a.b": "…"` |
| il meccanismo | `src/lib/i18n/extra.ts:14-26`; `index.ts:176-181, 242-250` | `registraDizionarioExtra(pezzo)` / `testoExtra(chiave)`; `translate` cerca in dizionario attivo → `en` → pezzi → nome grezzo |
| il tipo | `src/lib/i18n/chiavi.ts:19-57, 60-97` | `TranslationKey` = unione di `keyof typeof en` e di ogni pezzo, solo `import type` (a runtime non esiste) |
| un pezzo | `src/lib/i18n/en-dash.ts:1-12`; registrazione in `app/(dashboard)/quest-panel.tsx:26-31` | `export const enX = { "k": "v", … }`; la superficie fa `registraDizionarioExtra(enX)` al top-level |
| il cancello statico | `check-quality-budgets.mjs:123-134, 145, 437-442, 455` | chiavi ESATTE del pezzo (+ prefisso solo per `` t(`p.${…}`) ``); copertura transitiva sul grafo degli import; «chi usa … registra» e «registrato da almeno una superficie» |
| la smoke sui pixel | `e2e/smoke-i18n-estratti.mjs:25-31, 46-52` | i gruppi si derivano da `en-*.ts`: **un pezzo nuovo senza pagina in `PAGINE` = rosso** (dashboard dietro `useSession` → anteprime `/dev/*`) |
| i 36 dizionari | `scripts/i18n-controlla.mjs:60` | l'inglese è l'unione `en.ts` + `en-*.ts`: spostare una chiave fra i due file è invisibile alle traduzioni |
| ⚠️ pezzi già DENTRO l'editor | `git grep 'i18n/en-' -- src/features/editor src/components …` | registrati da file dell'editor: en-dash (`settings-sidebar.tsx:40`, lettera 209 fusa l'11/9), en-settings (:5), en-quest (`template-sidebar.tsx:26`), en-video (`properties/video-anteprima.tsx:19`), en-social/en-np (`components/new-design-dialog.tsx:20,23`), en-editor, en-hero, en-animate, en-apps, en-bulk, en-campaign, en-diagram, en-mockup, en-barcode, en-editor-exit, en-workflows, en-watermark. `rawTot` somma anche i chunk differiti (ARRESTO-214, `:1594-1596`): **spostare lì non toglie un byte** |
| classificazione (statica, per chiave esatta, file che nominano `"chiave"`) | mia misura su origin/main | **EDITOR 363** (17.823 B: un file in `features/editor` la nomina) · **FUORI 87** (5.122 B: nessun uso in editor né in moduli condivisi) · **CONDIVISA 75** (4.174 B: solo `features/projects/formats.ts` (format 20, moderazione 7), `features/subscriptions/components/*-modal.tsx` (pro, toast, billing), `components/segno-pro.tsx`, `components/feedback-dialog.tsx`, `app/error.tsx`, `app/not-found.tsx`, `hooks/use-confirm.tsx`; l'editor importa 3 file di projects e 10 di subscriptions) · **ORFANA 20** (837 B: nessun uso statico, nessun `` t(`prefisso.${…}`) `` con quei prefissi) |
| le 87 FUORI, per prefisso → chi le mostra | idem | admin 16 → `app/admin`; quality 13 → `features/dashboard`, `app/(dashboard)`; dash 11 → `app/(dashboard)`, `app/gallery`, `features/auth`; video 8 + a11y 2 → `app/video`; messages 8 → `app/messages`, `app/contatti`, `features/social`; attivita 8 → `app/(dashboard)`, `features/auth`; memories 5 → `app/memories`; data 4, account 3, quest 2, premi 1 → `app/(dashboard)`; footer 2 → `features/auth`; tags 1 → `app/d`; notif 1, nav 1, collections 1 → `features/social` |

Il traguardo «150» del cervello si raggiunge solo se ≥63 delle 75 condivise escono: lo decide il
grafo del cancello e l'elenco dei file sommati dalla build (`:1515-1527`), non questa lettera.
Sotto 150 non è un arresto: è il numero vero, e va scritto.

## 2. La cura (tre commit, con i nomi dei file)
**Commit 1 — le 87 sicure, in pezzi registrati SOLO fuori dall'editor.**
1. Pezzi nuovi, uno per superficie che registra: `en-admin.ts` (admin.* 16; registra la radice client
   di `app/admin`), `en-dashboard.ts` (quality, dash, attivita, data, account, quest, premi = 42;
   registrano i file di `app/(dashboard)` che già registrano en-dash, es. `dashboard-header.tsx:71`),
   `en-messaggi.ts` (messages, notif, nav, collections, tags = 12; `app/messages`, `app/contatti`,
   i file di `features/social` che le usano), `en-studio.ts` (video, a11y = 10; `app/video/page.tsx`),
   `en-memories.ts` (5; `app/memories`); footer.* 2 → dentro `en-auth.ts` (registrato solo dall'auth).
   **Non** en-dash, en-quest, en-video, en-social: l'editor li registra (tabella sopra).
2. Le righe escono da `en.ts` (CRLF, intere) ed entrano nel pezzo in LF come gli altri. `chiavi.ts`:
   `import type` + membro dell'unione per ogni pezzo nuovo. Ogni chiave `dash.*`/`quest.*` che
   sposti la verifichi contro `en-dash.ts:8-12` (nove restano lì apposta: `dash.preset.*` a runtime).
3. `e2e/smoke-i18n-estratti.mjs`: una voce in `PAGINE` per ogni pezzo nuovo, con la pagina che
   mostra quelle stringhe (per admin/dashboard: anteprima `/dev/*` esistente o nuova, sotto
   `NEXT_PUBLIC_E2E`, come `/dev/mcp-preview`).
**Commit 2 — le condivise che il cancello lascia uscire.** Per ciascuna delle 75: se il file che la
usa NON è raggiungibile dal grafo dell'editor (usa la funzione del cancello, `:368-369`) e il suo
chunk non è nell'elenco sommato dalla build, esce nel pezzo della sua superficie; altrimenti resta e
lo scrivi (nome, file, motivo). Le 20 orfane restano: togliere chiavi è un altro lavoro (36 file).
**Commit 3 — i tetti scendono.** Build di casa (`npm run test:warnings`), poi i cinque numeri misurati
(`:1445, :1446, :1708, :1741, :1786`); ogni tetto scende a misurato + margine ≤ 2.500 B, con la riga
`tetto: … (voce 32/292)` accanto; il tetto dashboard `:1825` non sale (le chiavi le pagava già via
`en.ts`): se si muove, dici perché.

D1 (da confermare da ZCode): un pezzo per superficie registrante, non uno per prefisso: il cancello
ragiona per registratore, e un pezzo con più prefissi è già in casa (`en-dash` porta `tema.*`).
D2 (da confermare da ZCode, misura in ricevuta, NON in questo ramo): `settings-sidebar.tsx:40` registra
`en-dash` intero per 4 chiavi `tema.*` (lettera 209): spostare quelle 4 in `en-settings` e togliere
l'import farebbe uscire en-dash dal peso dell'editor. Pesa il chunk di en-dash nel manifesto e scrivilo.

Fuori territorio: `lib/quest.ts` (chiavi costruite a runtime, ROADMAP :971), i 36 dizionari, il
tono (`i18n-registro`), `package.json`, la leva D2 (proposta, non eseguita).

## 3. Le prove (prima rosse, poi verdi)
1. **Cancello dei pezzi** (`npm run test:budgets`): verde su ogni pezzo nuovo. **Controllo positivo**:
   sposta UNA chiave EDITOR (es. una `rail.*`) in `en-admin.ts` in una copia locale → il cancello
   arrossisce nominando il file dell'editor (`:437-442`); rimetti. Mostralo in ricevuta.
2. **Smoke sui pixel** `e2e/smoke-i18n-estratti.mjs`: verde con le pagine nuove; controllo positivo:
   commenta una `registraDizionarioExtra` → la pagina mostra la chiave grezza → rosso.
3. **Unitaria** `tests/en-ts-pezzi-263.test.ts`: (a) nessuna chiave dei pezzi nuovi resta in `en.ts`
   (rilettura CRLF-safe); (b) nessun file di `src/features/editor` e `src/app/editor` importa un pezzo
   nuovo (prova strutturale sul sorgente); (c) l'unione `en.ts` + `en-*.ts` ha esattamente le 545
   chiavi di oggi, zero doppie. Controllo positivo: una chiave doppia finta → rosso.
4. `npm run test:i18n` a **0 difetti** (nessuna chiave cambia nome), `npm run test:i18n-registro`.
5. Peso: prima/dopo dei cinque numeri, e il chunk `en.ts` nel manifesto (`:1515-1527`) prima/dopo.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n && npm run test:i18n-registro
npm run test:budgets            # dopo test:warnings: i tetti nuovi devono reggere
npm run test:e2e:smoke -- e2e/smoke-i18n-estratti.mjs
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit leggibili con: le chiavi spostate per pezzo (numero e prefissi), le condivise uscite e
quelle rimaste con il motivo, i cinque numeri prima/dopo e le righe `tetto:`, il controllo positivo
del cancello mostrato rosso, i cancelli con l'uscita, la misura D2. Arresto con la misura e spingi
se: un pezzo nuovo finisce comunque nell'elenco sommato dalla build (dici per quale import); le 87
non sono 87 col grafo del cancello (scrivi il numero); la build di casa non parte (heap: la ricetta
è `test:warnings`, non `next build` nudo). L'arresto con la misura è una consegna.
