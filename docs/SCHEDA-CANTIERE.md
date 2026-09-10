# SCHEDA CANTIERE

> La memoria viva fra i cervelli. La tiene il **cervello di cantiere**; le
> chiusure di registro le firma **ZCode**; gli esecutori non la toccano. Ogni
> riga porta una data e, dove esiste, una ricevuta (sha). Regola: quello che
> non sta in questa scheda o in un commit spinto non è successo.
>
> Aggiornata: **10/9/2026, 13:20** (cervello 2, settima scrittura — la sezione 000 porta il 7-10/9, con la coda del 10/9 fino alle 13; la 00 il 7/9 mattina; la 0 il 6/9; le sezioni 1-8 sono la fotografia del 5/9).
> Base: `origin/main` a d18f05431. Produzione ancora a 50e8d41b7 (`/api/health`, 09:13): l'ondata del 10/9 aspetta il rito.

## 000. Il 10/9 alle 09:30 — a che punto siamo (113 commit dal 7/9, main a 892a73d8, online)

| fatto, misurato su main | ricevuta |
|---|---|
| Il ramo del cervello 2 è **fuso** (lettere 198, 199, 200, censimento P1-P4, scheda) | 250febe04 (7/9) |
| **La lettera 200 è stata eseguita da ZCode il 7/9 stesso, d'urgenza** («VOGLIO CHE TUTTO FUNZIONI»), poi **Marco l'ha corretta tre volte lo stesso giorno**: (2) sole icone con la descrizione al passaggio; (3) la «linea rossa»: Note e Cronologia **escono dalla barra delle pagine ed entrano nella barra sottile in basso** (`footer.tsx`, alta 48 px), pannelli in portale sopra le barre; poi l'icona per far sparire la linea delle pagine (icona LayoutDashboard scelta da Marco l'8/9) e la tastiera delle scorciatoie fuori dalla barra. Il 9/9 la **voce 305** (bug di Marco: a 1024×700 la barra cresceva da 76 a 123 px) toglie al gruppo l'ancoraggio assoluto e lo mette nel flusso del footer, primo a sinistra, misurato a quattro larghezze e due temi. **Stato del codice**: `editor.tsx` non monta più `ProjectDock`; lo monta `footer.tsx:80`; i pannelli sono `fixed bottom-[56px] left-2` (`project-dock.tsx:188, 345`). La pillola sopra il canvas non esiste più | 870fe6215 → 9d222d7ad; 0f242c55b; 50084bf03; 15cc16e4d; 6c0f3cc46; 20281074c; edda0d24e, 5e3efec83 |
| I **sei percorsi guidati** di Codex (PR #44) sono dentro, con 113 chiavi nuove in 12 dizionari | e9072c4ad, 281f88b4b (8/9) |
| **151-bis fuso** (404 → 409 «piano-assegnato» senza Stripe); sei righe passate al tu | 6b4a7f0ae, 892a73d8d (9/9) |
| Sicurezza: Next **15.5.25** + sharp 0.35.4 (CVE-2026-75604, filesystem Windows; AVIF via libheif 1.23.2), nodemailer 10.0.1, fast-uri | 030d32af6, 5efe846e5, d9fc2f86b |
| **P11** pulsante viola flottante tolto; **P14** in demo si scaricava senza registrarsi (una deroga «authorized by Marco» smentita da Marco): guardia della voce 105 ripristinata, quattro prove riallineate al muro, 31 gruppi verdi; **304 chiusa** (data inglese della roadmap legata alla data canonica) | a856828b9; 3f5d981ba, f13b3c3f0; dc96922c2, 85c6e115c |
| **Migratore 194**: la chiave DB vive in `/home/immaginia/.db-segreto` (600) e la legge **solo il passo [db]** del rito (P8); **la fotografia di produzione è stata fatta l'8/9** attraverso il rito — `docs/migratore-194/baseline-2026-09-08.json` (22.900 righe) e `BASELINE-8-SETTEMBRE.md`, adozione registrata (`ricevuta-p10-adozione-2026-09-08.json`), «applicata e verificata sul database». Il gesto che la scheda aspettava da Marco è avvenuto | a114dacff; 93cb392e2, dd1d7127c |
| **10/9, 09:19 — la prima migrazione futura è nel registro**: v68 (`lastUsedAt`) e v69 (`generazione_ai`) della PR #44 avevano fermato il rito il 9/9 («bootstrap storico modificato»); su «VAI» di Marco (P15) il manifesto è stato aggiornato (`legacyDdlHash` b69aa712 → b1a896d4, unica differenza) **con un UPDATE a mano sul DB**, le DDL applicate a mano il 9/9 sera sono state ritirate e rifatte come `drizzle/0007_registro_generazioni` (custom, idempotente); secco 3 → applica 0 → idempotenza 0. Produzione a 50e8d41b7, rito 633c411f3 | 50e8d41b7, 633c411f3, `docs/migratore-194/RICEVUTA-CANONICA-10-SETTEMBRE.md` |
| **ZCode ha passato il ruolo il 7/9 sera** a un nuovo cervello di fusioni (`docs/PASSAGGIO-CONSEGNE-7-9.md`, 8309936eb): i ruoli restano («Cantiere — l'altro cervello — verifica e scrive lettere»); il censimento `RICHIESTE-DI-MARCO.md` è ora **suo**, con la regola stessa-giornata: P5-P14 aggiunti da lui l'8-9/9 | 8309936eb, 81d8620fd |
| Cervello 1: **dieci lettere 329-338** committate nei registri il 9/9 (tre corrette da ZCode prima del dispatch; la 334 ferma: la sezione App è già nella rail) | a2a5b64f8 |
| Registro: voci nuove **299** (colonna Elementi con l'ordine di automo.ai — sorgente chiusa, niente repo), **300** (i budget rossi del 7/9: undicesimo split di `use-editor.ts`, 2.059 righe; tre cancelli su quattro verdi), **302** (cornici stile Canva, P10), **303**, **304** ✅, **305**; **P1 deciso da Marco il 9/9: Casa A**, due schermate separate per Collage e Cornici, disegno nella LETTERA-296 del cervello 1 | 70dc575bf, b3931f5ef, 81d8620fd, a73febab0 |
| Il **menu Aiuto** dal «?» in fondo alla colonna sinistra (cinque voci); il **? della scheda 138** ha un padrone solo (ShortcutsHelp) | 3bb8388ec, 9583ac0f7, f2197a651 |
| **10/9 mezzogiorno, ZCode**: scheda fusa (c4b554b31); **147 → 149 → 150 fusi** (7730f5a8a, 42 conflitti a mano): rotte `/ingrandisci` (voce 39, con paywall nel pannello proprietà) e `/voce` (voce 257) dentro, il vettoriale resta nella versione di main (voce 60), la prova `vettoriale-rotta-150` del ramo scartata, le altre quattro prove della catena dentro; **303 e 304 chiuse** nel registro e nella `CODA_CANONICA` (contatore 99); **D1, D2, D3 confermate** nella lettera 201 con misura sulla produzione — D2 delimitata: i quattro `planner_calendar_*` hanno default NULL e in `schema.ts` sono già così | c4b554b31, 7730f5a8a, 270c7400f, dda0d498c |
| **I tetti dell'editor si sono mossi il 7/9 con la riga `tetto:`** (voce 300, b3931f5ef): raw 1.690.000 → **1.720.000**, gzip 520.000 → **527.500** («fusioni legittime entrate senza catena dal 2/9»). La riga «tetti fermi» della sezione 00 era vera alle 11:40 del 7/9, non alla sera | b3931f5ef |
| Gemello 1: la **331** era già in main; PR #45 chiusa senza fondere (il merge avrebbe cancellato la migrazione 0007) | 212fdf0da |

| manca / da segnalare | stato |
|---|---|
| **Segnale 26 — la voce 303 contraddice il codice e la decisione di Marco.** La riga (81d8620fd, 9/9) dice «Passo 0 accertato da ZCode: la LETTERA-200 è su main ma il lavoro non è stato eseguito da nessuno — nessun commit sposta i pulsanti» e ordina una LETTERA-303 a Gemello 1 per metterli in `page-strip.tsx`. Misurato: la 200 **fu eseguita il 7/9** (870fe6215, antenato di main) e Marco la corresse **tre volte fino alla barra sottile** (50084bf03). Eseguire la 303 com'è scritta **disfarebbe la terza correzione di Marco**. Da fare (ZCode): chiudere o riscrivere la 303 — «fatta il 7/9 nella barra sottile, per decisione di Marco; il fondo unificato dalla 305» — e **nessuna lettera a Gemello 1** | ✅ chiusa da ZCode il 10/9 (270c7400f, dda0d498c) |
| **Segnale 27 — due P12 nel censimento**: 8/9 sera le cornici di Canva (rinominata da P10) e 9/9 la barra di zoom. Una delle due deve cambiare numero (il censimento è il libro delle perdute: un numero doppio è una perdita in attesa) | 🟡 |
| **Segnale 28 — ROADMAP cita LETTERA-296, -297, -303, -304 che non esistono come file su main** (`git ls-tree -r origin/main` non ha nessun `LETTERA-29x/30x`; le 329-338 invece ci sono). Regola della casa: una lettera è un file in `docs/`, un commit; quello che sta solo in una conversazione non è successo | 🟡 |
| **Segnale 29 — 147, 149, 150 ancora non fusi** (ea09faad, 50c17479, 09a99937 non sono antenati di main; 151 sì). Verificati sul ponte il 7/9 (sezione 00): catena 147 → 149 → 150, merge-tree pulita. Tre giorni sul ramo: voci 39, 257, 60 ferme | ✅ fusi il 10/9 (7730f5a8a) |
| **Segnale 30 — i nomi dei cervelli**: il commit 56c1b1d8f (ZCode, 10/9) registra «le quattro ricevute di **Cervello 2** (lettere 329, 330, 333, 337) con la verifica del **Cantiere**». In questa scheda «cervello 2» sono io (il Cantiere) e le 329-338 sono del cervello 1. Due nomi per la stessa persona e lo stesso nome per due: prima che una ricevuta finisca nella colonna sbagliata, ZCode scelga i nomi e li scriva nel passaggio di consegne (proposta: **Cantiere** = questa scheda e le lettere 194-201; **Cervello 1** = l'artefatto «Cantiere Immaginia» e le lettere 133-193, 300-338) | 🟡 |
| **Segnale 31 — il manifesto della baseline si è aggiornato a mano** (`UPDATE drizzle.__immaginia_baseline`, 10/9): un gesto giusto fatto fuori dal migratore. La lettera 201 (T2, commit 4) dà al rito il comando `--aggiorna-manifesto` con guardia e batch atomico, così non si ripete | 🟡 → 201 |
| **Segnale 32 — la lettera 338 (cervello 1, voce narrante) ha una premessa cambiata**: il suo passo 0 cerca `/api/voce` sul ponte perché «mai presa da nessuno»; dal 10/9 la rotta è **in main** (7730f5a8a, lettera 149). Resta solo la UI «Leggi ad alta voce» nel pannello testo: la 338 va ridotta a quello prima di darla a Gemello 1 | 🟡 cervello 1 / ZCode |
| **Segnale 33 — la fusione della scheda ha preso il ramo a 1e2f65c98**: il commit d7b9b36f5 (la 201 passa a Gemello 2, rami `gemello2/194-migratore-*`) è rimasto fuori e su main la lettera dice ancora Astra. Qui è riapplicato **sopra** le conferme D1-D3 di ZCode: da rifondere (solo documenti) | ✅ rifuso alle 12:29 (a135a5520): su main la 201 dice Gemello 2 |
| **Ponte, 10/9 12:15 — lettera 199 (Gemello 1) verificata**: `claude/199-home-foto-per-lingua` a 33167556a (sha combacia), 1 commit sopra main, base c4b554b31; **4 file, +69/−14**: `foto-campagna-per-lingua.ts` (puro, senza fs), `localized-landing.tsx` (variabile `--foto-campagna` inline), `immaginia-landing.css:488` (`var(--foto-campagna, url('/hero-campaign.png'))`), `tests/home-foto-per-lingua-199.test.ts` (4 prove, strutturale compresa); zero registri, zero `public/`, nessun export di pagina nuovo, `merge-tree` pulita. Un nit per la fusione: il commento a `localized-landing.tsx:188` dice `urlFotoCampagnaPer`, la funzione si chiama `urlFotoCampagna`. **Fusibile** | ✅ fusa alle 12:29 (0b2af17ab) con il commento corretto |
| **Ponte, 10/9 13:15 — lettera 338 (Gemello 1) consegnata**: `claude/338-voce-narrante-ui` a a49bc2bdf (origin = locale), 1 commit sopra main, base d18f05431 (la 338 ridotta da ZCode alle 12:32); **2 file di codice + 36 dizionari** (+458/−2): `video/text-panel.tsx` +99 (pulsante «Leggi ad alta voce», scelta della voce, `POST /api/voce`, i tre rifiuti `premium-required`/`quota-ai`/`audio-troppo-grande` con testo proprio, limite 2.000 caratteri detto prima di chiamare), `video/page.tsx` +1 riga (`onVoceFile` → `addMusic`: riusa le tracce audio, zero pipeline nuove), 10 chiavi `video.voce.*` in **36/36** dizionari; zero registri, zero `public/`, nessun export di pagina nuovo, `merge-tree` pulita, nessuna prova aggiunta (la 338 ridotta non la chiedeva). **Manca alla ricevuta** ciò che la lettera pretende: screenshot o registrazione, il WAV di un testo vero, i cancelli col numero, il collegamento alla PR | 🟡 codice fusibile; ricevuta incompleta |
| **Ponte, 10/9 13:15 — lettera 201, Tranche 2 (Gemello 2) in corso**: `gemello2/194-migratore-t2` a 1f93c099e, **1 commit su 4**: `tests/bootstrap-congelato-194.test.ts` (83 righe: la firma dell'inventario B+C+altro = `legacyDdlHash` via `firmaBootstrap`, che `migra-db-baseline-flow.mjs:11` esporta già su main; ultima migrazione v69; due controlli positivi; 4/4 dichiarati). Mancano i commit 2 (`schema-governato.ts` e le guardie), 3 (`semine.md`, `dmlStatements`), 4 (`--aggiorna-manifesto`, `COME-NASCE-UNA-COLONNA.md`). Il messaggio di ZCode «non trovo nessun ramo tuo» era di prima del push (12:34) | 🔵 in lavorazione |
| **198 e 199 non sono partite**: nessun ramo su origin né in locale; il worktree `326-branch` è fermo a f9c2fd167 (mai spinto: origin a 459de83e); `localized-landing.tsx` e `immaginia-landing.css` intatti dal 5/9; le righe 186 e 25 di ROADMAP non citano le lettere. Sono due lettere pronte per Gemello 2 (198) e Gemello 1 (199) | 🟡 la 199 è consegnata e verificata sul ponte (sotto); la 198 è in coda a Gemello 2 dopo la 201 |
| **Coda del cervello 2** rimisurata su 892a73d8: `as any` **133** (tetto 238, `check-quality-budgets.mjs:499`) → 42-T3 valida; `react-color` (`color-picker-controls.tsx:3`) e `jspdf` (`editor-pdf-export.ts:3`, planner) ancora statici → 292-discesa valida; **migratore T2-T3: ora che la baseline esiste la lettera si può scrivere**, dopo aver letto `docs/migratore-194/DECISO-ZCODE.md` e `BASELINE-8-SETTEMBRE.md` | prossime lettere |
| **Marco, 10/9**: chiede se aggiungere a Immaginia la repo `lnkiai/m3e-canvas` (schizzi di schermate Material 3 → prompt per il vibe-coding; Next 16, DOM, MIT, 8 giorni di vita). Risposta del cervello 2: **no come funzione** — altro cliente (chi fa app), altro oggetto (schermate, non grafica), stack fuori tetto; l'unica cosa da rubare è l'idea del «Riordina» (`lib/tidy.ts`). Non è una richiesta finché Marco non decide: se decide, va nel censimento lo stesso giorno | 🕐 a Marco |
| Il box alle 09:20 del 10/9 non ha processi node di `immaginia`: **nessun Gemello al lavoro** | misura |

## 00. Il 7/9 alle 11:40 — a che punto siamo (29 commit dalla sera del 6/9)

| fatto, misurato su main | ricevuta |
|---|---|
| **Le 17 PR del giro sono tutte dentro**, comprese #35-#37 che ieri sera erano fuori; più PR#42 (temi, voce 126) e PR#43 (Genera da schizzo, voce 295). **Zero PR aperte.** Deploy **Production success** alle 09:18 del 7/9, sito 200 | 51aa0f67, 76f59bbf, d7e8a7b6, b1bd7761 |
| Il censimento delle richieste è su main; la richiesta P2 è la **voce 296** «Importare template da Elementor e altre sorgenti», precisata da Marco il 7/9 lo stesso giorno («coatta» = forzata; «altre sorgenti» = tutte le repo passate; licenza delegata) e **sbloccata**: convertitori di formati aperti + cataloghi a licenza verificata; gli import si automatizzano sulla porta `/api/templates/ingest` che esiste già | 73081848, 866e913f, 73a03d12, 33be0c16 |
| Le due correzioni di disegno del 6/9 sono **fatte e dentro**: Cornici e Collage hanno due destinazioni (`__corniciVista = "collage"`, 06ef0e81) e le griglie stampabili stanno in Sfondi (8cf23e67, 37 file) | commit |
| **Migratore 194 applicato da ZCode**: la patch al rito è dentro (`immaginia-publish` cita `migra-db` in 4 righe) e `db:migra` è in `package.json`. Le tranche 2-3 non hanno ancora una lettera | eef076d7 |
| Registro rimesso a fuoco sui segnali della sezione 7: **201 chiusa** (a5bbf21d), 200/42/276 a fuoco, **290 chiusa** con ricevuta ritrovata (989fdbdb), voce 295 (Genera da schizzo) con le decisioni di Marco (fast-sdxl-canny + prompt fisso), voce 297 (pannello Scarica, schema Pro/gratis confermato da Marco). Voci aperte: **101** | 49b16f82, 3160df38, 8e12ae12, e01cc69a |
| I quattro rami con lavoro mai spinto (147 ingrandisci, 149 voce narrante, 150 vettoriale, 151 fatturazione) sono **ora su origin** (ea09faad, 50c17479, 09a99937, 9e908781) — non fusi: da verificare sul ponte e fondere | `ls-remote` |

| manca, per chi | stato |
|---|---|
| **Marco**: la fotografia di produzione (`scripts/schema-fotografia.mjs`) — senza, le tranche 2-3 del migratore e 128/129/293 non partono; le tre impostazioni Vercel; l'occhio sulla 132; Neon; l'eccezione dei +695 B (292); DPI (288); la via per la 33; la lettura della 61; la categoria hero (15) | nessun movimento misurabile nel repo |
| **ZCode / cervelli**: le lettere per 186 (26 bozze + avviso visibile), 25 (la home per lingua vera: la foto per locale alimenta solo un booleano), migratore T2-T3 (dopo la fotografia), 296 (la parte legittima, ora sbloccata) | da scrivere |
| **cervello 2**: coda rimisurata il 7/9 su main — `as any` **133** (tetto 238), `react-color` e `jspdf` ancora statici, tetti editor fermi (raw 1.690.000, gzip 520.000): 42-T3 e 292-discesa restano valide; 132-prova, 56-T2, 165 da riscrivere dopo le correzioni di disegno | fatto |

**I quattro rami 147-151, verificati sul ponte il 7/9 alle 12:00 contro `main` a 2cc6093b** — base ba1cf00e (4/9) per tutti, **catena** 147 → 149 → 150 (ognuno nasce sopra il precedente), 151 a parte; 36 dizionari ciascuno; nessun registro né `package.json`; nessun export fuori lista nelle pagine; **merge-tree pulita per tutti e quattro** anche contro il main di oggi:

| ramo · punta | commit | file | cosa porta |
|---|---|---|---|
| `claude/147-ingrandisci-fal` · ea09faad | 1 | 45 | rotta `ingrandisci.ts` (fal esrgan), `quota.ts`/`tetto.ts` (OPERAZIONI_CARE), `use-upscale` — voce 39 |
| `claude/149-voce-narrante` · 50c17479 | 3 | 47 | + rotta `voce.ts` (Kokoro italiano a crediti) — voce 257 |
| `claude/150-vettoriale-ai` · 09a99937 | 4 | 52 | + rotta `vettoriale.ts` (Recraft), pulsante in `ai-sidebar` — voce 60 |
| `claude/151-fatturazione-assegnato-bis` · 9e908781 | 1 | 40 | `subscriptions.ts` 404 → 409 «piano-assegnato», pagina Account, prova — voce 121-bis |

Ordine di fusione: 147, 149, 150 (in catena), poi 151. Le ricevute stanno nei commit dei rami (mai presentate a un cervello: gate da rilanciare alla fusione, come per ogni ramo del 4/9). Lettere scritte il 7/9: **199** (voce 25 tranche 1, la foto per lingua che non cambia — bug dichiarato dalla 320-BIS) e **198** (voce 186: 26 bozze + avviso visibile) — sezione 8.

## 0. Il 6/9, in breve (49 commit su main dal 718c1788 di ieri)

| cosa | stato misurato | ricevuta |
|---|---|---|
| **195, 196, 197 fuse** | 195 il 6/9 alle 13:42 (ad811891); 197 il 5/9 sera (79ca8f82, poi 53fb78aa): `use-editor.ts` a **2.148 righe**, `editor-gruppi-blocco.ts` esiste; 196: il cancello `tests/pagine-export-next-196.test.ts` l'ha scritto **ZCode** (939586dd) | `git log` |
| ramo del cervello | 4c1d4a54 **fuso** (con i due commit di Codex sulla riga 30; la pagina ora importa `RIGHE_MASSIME` da `./generazioni-limiti`) | `merge-base --is-ancestor` |
| produzione | risponde 308 alle 16:40; la build è tornata rossa una volta stamattina sulla guardia del text-path e curata (706769f7): lo stato vero lo dice il pannello Vercel | curl |
| **il giro 300-328** (cervello 1) | scritto la sera del 5/9 e **fuso da ZCode il 6/9** (3b08165f: 11 rami di Gemello 1; 19b15ac1: 314 di Gemello 2); Codex ha aperto e fuso le PR #19 e #20 (sync editor, text-click) | `git log 718c1788..aba4b87d` |
| **`criteri/`** | cartella nuova: **104 file** `criteri/voce-NN.mjs` + `lib-importatori.mjs` — un criterio misurabile per voce («un modulo puro conta come consegnato solo se una superficie del prodotto lo importa»); il registro scende a 96 (8b90b08e) | `git ls-tree` |
| **Lettera 328, ricevuta verificata sul ponte** (6/9 16:30, contro `main` a aba4b87d) | **9/9**: rami 307-313 (`claude/`) e 321, 327 (`gemello2/`), base **53fb78aa** per tutti (antenato di main, 5/9 18:55), **un file `docs/` ciascuno** con le righe dichiarate (90/65/73/61/52/35/60/97/97), zero collisioni su main, merge-tree **pulita** per tutti e nove, **PR #21-#29 aperte** su `main` (gh come immaginia). Nessuna fusione fatta dal cervello: la regola del 4/9 la dà a ZCode; la 328 la dà «al Cantiere» — **decide Marco chi preme** | tabella nella ricevuta; `gh pr list` |

**Le lettere «-BIS» del 6/9 (esecutore ZCode-CLI), verificate sul ponte alle 17:30 contro `main` a 01b606ca** — otto PR aperte, una fermata:

| lettera | PR · ramo · punta | aggiunge | verificato |
|---|---|---|---|
| 320-BIS (voce 25) | #30 · `gemello2/320-home-per-lingua` · 5e8a126e | misura + `localized-landing.tsx` (+16/−5) | sha ok, merge-tree pulita. **Difetto dichiarato e non curato**: `hero-campaign-<locale>.png` alimenta solo un booleano, il CSS dipinge un URL fisso (`immaginia-landing.css:488`): la home «per lingua» non cambia di un byte. Va nel registro della voce 25 |
| 305-BIS (voce 152) | #31 · `claude/305-riflusso-formato` · b1417f95 | `cambio-formato-riflusso.ts` + e2e 12/12 | pulita. **`criteri/voce-152.mjs` resta rosso per un nome**: cerca importatori di `riflusso-formato` e la superficie importa il ponte `cambio-formato-riflusso` — una riga di criterio da chi tiene `criteri/` |
| 319-BIS (voce 163) | #32 · `gemello2/319-moderazione-ruoli` · aec09b8e | rotta `moderazione-ricorso.ts` **montata** in `route.ts` (+2) | pulita; il ramo originale definiva la rotta senza montarla |
| 306-BIS (voce 156) | #33 · `claude/306-traduzione-immagini` · b23c4ce7 | rotta + ponte `traduci-immagine.ts` + e2e 8/8 + 36 dizionari | pulita |
| 317-BIS (voce 153) | #34 · `gemello2/317-ai-canvas` · f57bf2d9 | `pannello-assistente-tela.tsx` + 36 dizionari | pulita |
| 316-BIS (voce 151) | #35 · `gemello2/316-collaborative-book` · db92a2f0 | rotta + pannello + 36 dizionari | pulita, contiene già main |
| 315-BIS (voce 149) | #36 · `gemello2/315-style-remix` · 0fa272fd | `dialogo-stile-pubblico.tsx` + navbar + 36 dizionari | pulita, contiene già main |
| 318-BIS (voce 155) | #37 · `gemello2/318-strumenti-strutturali` · 8fb6b3c5 | `pannello-componenti-tela.tsx` + navbar + 36 dizionari | pulita, contiene già main |
| **326-BIS (voce 186)** | **arresto**, nessuna PR: worktree `workspace/326-branch` @ f9c2fd16 (merge pulito + asserzione anti-fantocci) | — | criterio rosso per costruzione: **8 lingue su 36** (soglia ≥ 34), la lettera vietava di aggiungerne; la marcatura «bozza» c'è già (`BOZZE_NON_VERIFICATE`, 6 lingue) ma **nessuno la mostra in pagina**. Serve un giro nuovo: 26 bozze col meccanismo `estrai → applica` + l'avviso visibile |

**Il fatto di sistema, misurato su main**: la fusione 3b08165f del giro 300-327 ha portato i **nuclei puri** (`ai-canvas.ts`, `griglie-guide.ts`, `libro-collaborativo.ts`, `riflusso-formato.ts`, `stile-remix.ts`, `traduzione-immagine.ts` e le loro prove) e **nessuna superficie**: zero rotte in `route.ts`, zero pannelli, zero chiavi i18n. «File presenti, prodotto assente» — è la regola di `criteri/lib-importatori.mjs`, ed è quello che le -BIS riparano. **Simulazione di fusione sequenziale** #30→#37 su main (commit-tree temporanei): **tutte pulite**, nessun conflitto fra le unioni dei dizionari.

**Costo**: 17 PR aperte (#21-#37) = 17 anteprime già costruite (tutte Ready); fonderle una a una da GitHub = **17 build di produzione**. Si fonde dal box, nell'ordine 21…37, con **un push solo**.

**La fusione di ZCode, verificata dopo (6/9, 18:45)** — `main` a **5d7a3b62** (18:28), 39 commit e 20 merge dopo 01b606ca, un push solo; deploy **Production success** alle 18:32 (GitHub deployments), sito **200**; `criteri/voce-152.mjs` conta il ponte; la pagina della 181 esporta solo `metadata` e `default`; `use-editor.ts` a 2.136 righe; la scheda del cervello (abd79573) è dentro.

| dentro main | **fuori** |
|---|---|
| PR #21-#29 (nove tranche-0) e **#30, #31, #32, #33, #34**: 14 su 17. Le superfici ci sono: rotte montate in `route.ts`, chiavi `ai.traduci`/`aiCanvas` nei dizionari | **#35 (316 Collaborative Book), #36 (315 Style/Remix), #37 (318 strumenti strutturali)**: nessun merge, PR ancora aperte, i loro file **non esistono** su main (`pannello-libro-collaborativo`, `dialogo-stile-pubblico`, `pannello-componenti-tela`, la rotta del libro), zero chiavi i18n. **La ricevuta di ZCode le dà «in produzione»: non lo sono.** Merge-tree contro il main di adesso: **pulita** per tutte e tre — si fondono con un secondo push |

Segnali del 6/9 a ZCode / Marco: (a) le nove PR sono pronte, ordine indifferente (basi identiche, file distinti); i titoli delle PR mappano le voci nuove sulle vecchie (307→9, 308→72, 309→134, 310→136, 311→141, 312→246, 313→269) — la corrispondenza va nel registro; (b) la lettera 328 non è un file in `docs/`: vive in ROADMAP/STATO — le lettere del giro 300-328 seguono un'altra convenzione dalla mia (file `PROMPT-*`), e i due cervelli restano due (#24); (c) la sezione 8 qui sotto (198+) è **da rimisurare**: parte di quella coda può essere entrata nel giro 300-327.

## 1. Il ponte

| cosa | stato misurato | quando |
|---|---|---|
| `origin/main` | a3efc7af (5/9 10:20): 57 commit dopo 039b2b50 — **24 rami fusi da ZCode** fra le 07:39 e le 10:20 (sezione 5) | 5/9 10:40 |
| **build di produzione** | ⛔ **ROSSA dalle 14:10 del 5/9** (build `5hakpydSE` su b6e46311): `src/app/admin/generazioni/page.tsx:30` esporta `RIGHE_MASSIME`, che Next non ammette in una pagina — la 181 è passata con tsc 0 e lint 0 perché solo `next build` lo vede. **Tredici commit** spinti dopo, tutti rossi; il sito vivo è fermo all'ultima build buona. Cura: una parola (togliere `export`), lettera **196** + cancello permanente. Chiusa solo a distribuzione **Ready** | mail e log Vercel, 5/9 14:40 |
| **produzione immaginia.com** | **viva ma ferma** (vedi riga sopra): sospesa da Vercel alle 22:33 del 4/9 (100 % del budget on-demand, 10,07 $; 503 `DEPLOYMENT_PAUSED` misurato alle 23:24), sbloccata a mano da Marco e rilanciata col trigger 039b2b50 (23:40). Alle 10:30 del 5/9 risponde 308 (reindirizzamento, non errore). L'hotfix del lucchetto (807cdea2) va guardato sul vivo prima di darlo per online | curl, 5/9 10:30 |
| costo Vercel del ciclo 14/8→14/9 | 30,13 $; **Build CPU 107 h = 22,47 $** (75 % dell'infrastruttura); credito 20 $ esaurito; budget alzato a 50 $ da Marco il 4/9 notte. **Tre gesti di Marco mai fatti** sul pannello: Ignored Build Step («solo produzione», o «salta se tocca solo `docs/` e `*.md`»), macchina di build Standard, limite ai build concorrenti | pannello Usage, 4/9 sera |
| macchina Linux | riavviata da Marco il 5/9 alle 07:20 (swap era al 99,7 % da due giorni); dopo: swap 0, RAM disponibile 11 GB | scheda del cervello 1, 5/9 |
| CRON_SECRET / BETA_OPEN_ACCESS | presenti e verificati in produzione (401 senza token; beta chiusa) | decisioni chiuse il 4/9 notte |

## 2. Prese (chi ha cosa)

**Il giro 166-193** (28 lettere: 14 + 14), scritto dal cervello 1 la notte del 4/9 e in mano ai due Gemelli **a lotti di 4** (regola di Marco del 4/9 sera: mai 14 in coda insieme; si aspettano le ricevute del lotto prima del successivo):

| chi | lotto 1 | lotto 2 | lotto 3 | lotto 4 |
|---|---|---|---|---|
| Gemello 1 | 167 bug navbar · 169 conteggio i18n · 171 test salva cloud · 172 misura test community | 173 misura routing lingua · 177 Reel t0 · 178 timeline t0 · 179 hero AI t0 | 180 modelli hero t0 · 181 registro generazioni t0 · 182 ingresso AI t0 · 183 residui 144 t0 | 184 cm/DPI t0 · 185 sezione App t0 |
| Gemello 2 | 166 ai.ts limiter (chiude voce 10+93) · 168 bug cache social · 170 fumo senza browser · 174 test Planner | 175 test font/KDP · 176 misura calendario Pro · 186 modelli/giorno t0 · 187 contatti t0 | 188 feed t0 · 189 Google Drive t0 · 190 verdetto Planner t0 · 191 gallery privata t0 | 192 backoff ZeroGPU t0 · 193 anima foto t0 |

Alle 10:40 del 5/9: **fuse** 169 (voce 40), 171 (voce 120), 172 (voce 122) — a3efc7af; alle 10:58 il **lotto 1 di Gemello 2** — 166, 170, 174 (1f3daf37). **Consegnata su origin, non fusa**: **173** (33a0940d, voci 73/183). Ramo creato senza commit: 177.

**Ricevute di Gemello 1 verificate sul ponte dal cervello 2** (5/9, 12:00 — sha, commit, file, scarti, registri, fusione in memoria contro `main` a 1f3daf37):

| lettera | ramo · sha | file | esito sul ponte | cosa dice |
|---|---|---|---|---|
| **180** (voce 15, t0) | `claude/180-hero-prof-misura` · 57e9af63 | 1, +88: `docs/PROPOSTA-180-modelli-hero-prof.md` | sha combacia · base a3efc7af (una fusione indietro) · merge-tree **pulita** · zero scarti | 23 builtin, 4 a 1920×1080, **la categoria «hero» non esiste** (`categorySlugOf` deriva 4 categorie dal solo rapporto d'aspetto): serve un campo `uso` o una rinuncia — **decisione di Marco**; proposta 6 hero (3 + 3 disegnati nell'editor) |
| **181** (voce 117, t0 + pagina) | `claude/181-registro-misura` · a32c3565 | 4, +385: misura, `src/app/admin/generazioni/page.tsx`, `vista.tsx`, `tests/admin-generazioni-181.test.ts` | sha combacia · base 1f3daf37 · merge-tree **pulita** · zero scarti · confermato sui file: `immagine_generata` nasce in `admin-migrations.ts:1342` e **non** in `schema.ts` | il registro per-evento è una giacenza Pro potata, senza costo né fornitore; `consumo_ai` è un contatore mensile; la riconciliazione spesa finisce in `console.warn`. Il «registro completo» chiede una migrazione → **aspetta il migratore (194)** |
| **183** (voce 144 residui) | `claude/183-residui-144` · a809db3d | 1, +64: `docs/MISURA-183-residui-144.md` | sha combacia · base 1f3daf37 · merge-tree **pulita** · confermato: i 5 commit (7019477c, 16caaeed, e1dab420, 8333252a, 456f057e) sono **dentro** origin/main, `correttore.ts` + prova esistono, «elettricista» nel dizionario | **la voce 144 è chiusa per intero** — segnale a ZCode (sezione 7, #9) |

**Ricevute di Gemello 2, lotto 2, verificate sul ponte dal cervello 2** (5/9, 12:30 — stesso metodo, contro `main` a 1f3daf37; tutte: sha combacia, un commit, base attuale, zero scarti, nessun registro, merge-tree **pulita**):

| lettera | ramo · sha | file | rimisurato dal cervello | cosa dice |
|---|---|---|---|---|
| **175** (voce 121) | `claude/175-kdp-unicode` · 8750cfe5 | 2, +149: `docs/MISURA-175-kdp-unicode.md`, `tests/font-manifest-disco-175.test.ts` | i 7 Noto su main pesano **54.499.720 B** al byte e i 7 sha256 stanno tutti nel manifesto | KDP non è un passaggio a sé ma profilo + formati + tre controlli già esistenti; `preflightPlanner` non ha chiamanti propri (dichiarato). **Deviazione d'ambiente dichiarata**: il worktree sul box non era scrivibile da `marco` e il lavoro è passato da un clone Windows — l'esecutore non conosce `sudo -n -u immaginia`: da scrivere nella prossima lettera |
| **176** (voce 123) | `claude/176-calendario-fonte-pro` · 18c538ee | 1, +93 (documento) | limiti `planner-calendar-access.ts`: fonti 0/5/20, connessioni 0/2/5 — confermati | tre fonti vere (Google OAuth, ICS file, ICS feed); il cancello Pro «mancante» **non esiste**; residuo: etichette PDF in 12/36 lingue, 70 ternari it/en nei due pannelli, v58 da applicare al DB vero, OAuth con credenziali dell'owner. **DOVE-SIAMO §64 è stantio** sulle suddivisioni regionali |
| **186** (voce 33, t0) | `claude/186-modelli-ogni-giorno` · 3cd8f9d8 | 1, +131 (documento) | 28 voci in `builtin-templates.ts` — confermato | cadenza manuale a raffiche, zero automazione; tre vie (A buffer + cron 1/giorno, C generatori parametrici, B fabbrica n8n) e raccomandazione A+C — **decisione di Marco** |
| **187** (voce 36, t0) | `claude/187-contatti-crea-cerca` · f2e5d474 | 1, +91 (documento) | `richiesta_contatto` in `schema.ts:567`, freno condiviso in `contatti.ts:114`, 14 prove — confermato | **la premessa «mai iniziata» è falsa**: la voce 36 esiste dal 13/8 (la lettera cercava «contatti» in inglese); residuo vero: richieste e messaggi non sono segnalabili (`social-segnalazioni.ts:26`) |

**Ricevute di Gemello 1, lotto 3 (182, 184, 185), verificate sul ponte dal cervello 2** (5/9, 14:30 — contro `main` a b6e46311; tutte: sha combacia, un commit, base 1f3daf37 con merge-tree **pulita**, un solo documento, zero scarti, nessun registro):

| lettera | ramo · sha | file | rimisurato dal cervello | cosa dice |
|---|---|---|---|---|
| **182** (voce 61, t0) | `claude/182-ingresso-ai` · 196e4d67 | 1, +77 (documento) | `genera-client.tsx` e `diagram-sidebar.tsx` chiamano l'AI fuori dal pannello — confermato | l'AI entra da 9 punti oltre `ai-sidebar.tsx`, quasi tutti decisioni deliberate; il difetto vero è il **plumbing** (tre pattern di chiamata: hook `features/ai/api/*`, fetch grezzi, fase tripla). Proposta: un modulo client unico `src/features/ai/ingresso.ts`, porte UI ferme — **decisione di Marco** (lettura larga o severa della 61) |
| **184** (voce 288, t0) | `claude/184-cm-dpi` · a44475ab | 1, +93 (documento) | preset A4 2480×3508 in `resize-formati.tsx:38` (300 DPI) confermato; il pannello Ridimensiona ha px/cm/in/mm, il dialog Nuovo no — confermato | tre opzioni DPI **senza scegliere**: 96 ovunque (zero codice) · 300 nel solo contesto stampa (chiude anche il dialog Nuovo) · DPI nel documento (migrazione). **Decisione di Marco.** La voce 288 **non si trova nei registri**: vedi sezione 7 |
| **185** (voce 255, t0) | `claude/185-sezione-app` · 3dac3351 | 1, +88 (documento) | `apps-sidebar.tsx` + `e2e/smoke-apps.mjs` esistono (misura del 4/9) | la «sezione App» è il pannello App dell'editor, governance già operativa: **non serve una lettera di costruzione**; 269 e 273 sono i pacchetti futuri, non iniziati |

**Ricevuta della 194 (ChatGPT Astra), verificata sul ponte dal cervello 2** (5/9, 15:20 — contro `main` a 718c1788):

| tranche | ramo · sha | file | esito sul ponte |
|---|---|---|---|
| **T0 mappa** | `astra/194-migratore-t0` · e90d95d7 | 12, +1.981: `docs/MIGRATORE-CANONICO-MAPPA.md`, `docs/migratore-194/{colonne.md, generate-futuro.sql, mappa.json}`, 7 script `scripts/schema-*.mjs`, `tests/schema-mappa-194.test.ts` | sha combacia · base 1f3daf37 · merge-tree **pulita** · zero scarti · **territorio rispettato**: niente `src/`, `package.json`, rito, `drizzle/`, registri |
| **T1 migratore** | `astra/194-migratore-t1` · d94a7583, nata sopra T0 | +5, +667: `scripts/migra-db.mjs` (+`-driver`, `-piano`), `tests/migra-db-194.test.ts`, `docs/migratore-194/rito-proposto.patch` | idem · **25/25 prove rilanciate dal cervello sul box** (tsx, PGlite, senza `DATABASE_URL`, 40 s) |

Autore dei commit: «Marco D'Elia» (la macchina di Marco), non MarcoDeliaBot. Le premesse della lettera **corrette dalla misura di Astra**: colonne con più padri **234** (407 contando `schema.ts`), non 222; DDL fuori da drizzle **79,6 %** per istruzione e **69 %** per colonna, non 84 %; neon-http non ha transazioni interattive ma ha il **batch atomico** `transaction([...])`, che il migratore usa (Serializable, lock consultivo). Rigioco: 97 tabelle, 756 colonne; ordine A→B→C è un contratto (B→A→C e C→A→B falliscono sul banco). Cinque default UUID divergenti fra `admin-migrations` e `schema.ts` (planner_*): **decisione prima della T3**. Il cancello `test:budgets` che Astra dichiara rosso «per impedimenti preesistenti» è rosso davvero su main: sezione 7, #21.

**Ricevuta della 195 (Gemello 1, bug anteprime cornici), verificata sul ponte dal cervello 2** (5/9, 16:00 — contro `main` a 718c1788): ramo `claude/195-anteprime-cornici` · **39a6f916** · 5 file, +446/−23 (`segnaposto-svg.tsx`, `frame-sidebar.tsx`, `tests/segnaposto-svg-195.test.ts`, `e2e/smoke-cornici-lettere-195.ts`, **e `src/app/admin/generazioni/page.tsx` con l'hotfix della 181 dentro**) · sha combacia · base 262a200c, merge-tree **pulita** · zero scarti · tela (`frame-placeholder.ts`) intatta · **export della pagina ora solo `metadata` e `default`** (regola nuova del ponte, verificata). Numeri dell'esecutore, misurati in browser nei due temi: A da 1 px/contrasto 1,74 a 1,6 px/4,18; I da 0 px a 1,6 px/4,58; W/A da 7 a 1,019; e2e 44/44, controprova «prima» rossa sugli stessi numeri. **Fondere questa per prima**: cura il bug e riaccende la build di produzione. Il commit di Codex `148d7507` (stessa parola tolta, clone Windows, non spinto) diventa superfluo.

**Il cancello `test:budgets` su main è rosso su TRE righe**, non una (misurato dalla 195 sulla base senza la sua cura, numeri identici): `use-editor.ts` 2.168/2.154 (lettera **197**); **raw del pacchetto editor 1.690.695 / 1.690.000** (+695 B: dentro ci sono i +242 B del 140 accettati da Marco «senza alzare il tetto» — un'eccezione accettata a voce e non scritta nel cancello rende rosso ogni esecutore); «payload lista progetti con select completa». Sezione 7, #21 e #23.

Gate dichiarati dagli esecutori (typecheck 0, lint 0, unit 5.789/0 per la 181, 5.784/0 per la 175, 5.807/0 per la 194, 5.795/0 + build:tetto PASS per la 195) **non rilanciati** dal cervello, salvo le 25 prove della 194. Gemello 1 ha chiuso i lotti 1-3 e il 184-185 del lotto 4: della sua coda resta la **132 tranche 1** «in attesa del via» — e la **195** (bug, davanti a tutto). Gemello 1 tiene la presa sulla **132 tranche 1** «in attesa del via»: il via lo dà chi ha scritto la lettera, e la 132 aspetta l'occhio di Marco sul disegno (sezione 2, code di ZCode).

**Le code di ZCode** (lettere di ripartenza 7eeda6c0), misurate su main di oggi:

| chi | coda | stato misurato |
|---|---|---|
| Gemello 1 | 132 (3 tranche) · 201 · 200 · 29-DXF · 42-T3 · 292 | **201 fatta** l'1/9 (a5bbf21d) · **200 fatta** il 23/8 (9e373cb7, `bg-su-scuro hover:bg-su-scuro/90`) · 132: il provider c'è dal 16/8, `/roadmap` e Admin hanno fogli propri **apposta** (`--rm-`, `--adm-`) · 42: `as any` **135** (tetto 238) · 292: `react-color` statico in `color-picker-controls.tsx:3`, `jspdf` in `editor-pdf-export.ts:3` · DXF: **decisione di Marco** (tenere o togliere dalla promessa) |
| Gemello 2 | migratore canonico T0-T3 · 39 · 257 · 255 · 161 | **migratore: nessuno ci lavora** (nessun ramo, nessuna lettera nel giro 166-193) → lettera al nuovo esecutore, sezione 8 · 39 e 257 **già eseguite** nei rami locali 147 e 149, mai spinti · 161: aspetta il migratore (colonna nuova) |
| Cervello 2 | scheda, arresti, verifiche sul ponte, lettera 194 | ramo `cervello/scheda-cantiere` |

## 3. Bloccate (nessuna lettera)

| voce | perché | si sblocca quando |
|---|---|---|
| 128 | migrazione dei dati: manca il migratore canonico nel rito | ZCode lo dichiara, a migratore T1 fuso |
| 129 | idem | idem |
| 293, accensione | la tranche 1 (159, rifiuto server) è **fusa** stamattina; il badge (145-bis) è fuso; resta la migrazione dei contenuti vecchi | idem |

## 4. Arresti

| cosa | ricevuta dell'arresto | stato |
|---|---|---|
| Flash 94, 96, 99, 100, 101, 102, 104 | `docs/ARRESTO-FLASH-94-104.md` | **chiusi come persi** (decisione di Marco, 4/9) |
| 121 | **mancante.** La lettera del cervello la chiama «arresto 121»; nel registro la voce 121 (font Unicode/KDP) è 🟡; il giro 166-193 le dà il **175** (test font/KDP) | aperto → ZCode, o si chiude con la ricevuta del 175 |
| 129 | **mancante come riga**; il perché è scritto (migratore) | aperto → ZCode |

## 5. Fusi stamattina (5/9, ZCode, «verificati sul ponte dal Cantiere»)

152, 153 (con la 148 dentro), 154, 155, 156, 157, 158, 159, 160, 161, 163 · 133, 134, 135, 137, 138, 139, 143 · 145-bis (e2a33a63), 146-bis (9b486752) · alle 10:03-10:20: 169, 171, 172 e **140** (trova-e-sostituisci: i +242 B raw **accettati da Marco** come eccezione dichiarata, nessun tetto alzato) · alle 10:58 il lotto 1 di Gemello 2: 166, 170, 174 (1f3daf37). Registro: ROADMAP +14 righe, DOVE-SIAMO aggiornato al 5/9, `docs/AMBIENTE.md` nuovo (158).

## 6. Rami con lavoro vero **non spinto** (clone canonico, `refs/heads`; misurato come `immaginia` con controllo positivo su `main`)

| ramo | commit propri | cosa |
|---|---|---|
| `claude/147-ingrandisci-fal` | 1 | ingrandisci con fal (voce 39) — la scheda lo dava «mai preso» |
| `claude/149-voce-narrante` | 3 | voce narrante Kokoro (voce 257) — idem |
| `claude/150-vettoriale-ai` | 4 | vettoriale Recraft (voce 60) — idem |
| `claude/151-fatturazione-assegnato-bis` | 1 | il 404 di fatturazione → 409 — idem |
| `claude/148-rotte-delle-versioni` | 1 | ora dentro main via 153: il ramo può sparire |
| `claude/131-conservazione`, `claude/132-theme-main-1cd575` | 2, 2 | agosto, superati da main: da archiviare |

## 7. Da segnalare a ZCode

| # | cosa | prova |
|---|---|---|
| 1 | Corrispondenza incarico → voce dei sette Flash, se la possiede; nessuna riga di registro chiusa citando quei numeri | `docs/ARRESTO-FLASH-94-104.md` |
| 2 | Ricevute degli arresti 121 e 129 | sezione 4 |
| 3 | **201** è fatta (a5bbf21d) e la riga dice ⛔ | `git log --grep="voce 201"` |
| 4 | **200** è fatta (9e373cb7: `resume-card.tsx:266`, `quest-panel.tsx:238`) e la riga dice ⛔; per chiudere manca la misura del contrasto in hover nei due temi | le due righe su main |
| 5 | **276** (PSD solo Pro) ha un ramo su origin dal 31/8 (`gemello/276-psd-pro`) e la riga dice 🔴 | `ls-remote` |
| 6 | **147, 149, 150, 151, 140**: lavoro vero mai spinto (sezione 6) — chi lo spinge, e le voci 39/257/60 nel registro non sono «mai iniziate» | `git log origin/main..<ramo>` |
| 7 | Il registro dice `as any` «~260»: su main sono **135** | `git grep -c` |
| 8 | Vercel: i tre gesti sul pannello (sezione 1) sono di Marco; l'`ignoreCommand` in `vercel.json` è di chi pubblica. `docs/` e `ROADMAP.md` non entrano nella build (`/roadmap` legge `src/lib/lavori-pubblici.generato.ts`, committato) | misura 4/9 |
| 9 | **La voce 144 è chiusa per intero** (ricevuta 183, verificata: i cinque commit A-F sono dentro main); la tavola PRESE del 31/8 la tiene ancora aperta | `docs/MISURA-183-residui-144.md` |
| 10 | **Voce 15**: la categoria «hero» non esiste nel catalogo (4 categorie derivate dal rapporto d'aspetto); prima di altre hero serve la decisione di Marco: campo `uso` sul template o rinuncia | `docs/PROPOSTA-180-modelli-hero-prof.md` |
| 11 | **Voce 117**: il registro completo delle generazioni chiede una migrazione — va sequenziato **dopo** la 194 (migratore T1), non prima | `docs/MISURA-181-registro-generazioni.md` |
| 12 | **Voce 36 non è «mai iniziata»**: è in produzione dal 13/8 (`richiesta_contatto`, 14 prove); la riga del registro è falsa. Residuo piccolo: la segnalabilità di richieste e messaggi | `docs/PROPOSTA-187-contatti-crea-cerca.md` |
| 13 | **Voce 123**: il cancello Pro c'è già; DOVE-SIAMO §64 è stantio sulle suddivisioni regionali; il residuo è i18n (24 lingue in ripiego inglese nel PDF, 70 ternari) + ambiente/owner | `docs/MISURA-176-calendario-fonte-pro.md` |
| 14 | **Voce 121**: i 52 MiB tornano al byte (54.499.720 B); «preflight KDP» non è un passaggio separato; la prova manifest↔disco è nuova (175). Resta fuori confine: anteprima Vercel, stampa fisica, PDF/X, CMYK | `docs/MISURA-175-kdp-unicode.md` |
| 15 | **Voce 33**: tre vie sul tavolo (buffer+cron, generatori, n8n) — **decisione di Marco**, poi una lettera. Due frodi vietate scritte nel documento: toccare `updatedAt`, ricontare i 60 della griglia | `docs/PROPOSTA-186-modelli-ogni-giorno.md` |
| 16 | **Ambiente degli esecutori**: la 175 ha lavorato da un clone Windows perché il worktree sul box non era scrivibile da `marco`; la forma giusta (`sudo -n -u immaginia`) va nella prossima lettera e nel prossimo giro | ricevuta 175 |
| 17 | ✅ **Voce 288 registrata da ZCode** in 718c1788 (5/9 14:22): `ROADMAP.md:929,1142`, `DOVE-SIAMO.md:149,1314`, `CODA_CANONICA:4870` — «registrata il 5/9: viveva solo nella scheda del cervello 1; la 184 l'ha misurata lo stesso», ⛔ bloccata sulla decisione DPI. **Correzione del cervello**: la mia misura delle 14:30 diceva «0 occorrenze» su quello stesso commit — il `\b` del pattern era stato mangiato dalle virgolette di ssh e il grep cercava `b288b`. Rimisurato con un pattern senza backslash | `git show 718c1788:ROADMAP.md` |
| 18 | **Voce 61**: la proposta 182 (modulo client unico `ingresso.ts`, porte UI ferme) aspetta la lettura di Marco — larga o severa — prima di una lettera | `docs/PROPOSTA-182-ingresso-ai.md` |
| 19 | **Voce 255**: definita e già operativa, nessuna lettera di costruzione; la riga può restare come governance | `docs/PROPOSTA-185-sezione-app.md` |
| 21 | **`test:budgets` è rosso su main dal 4/9**: `use-editor.ts` è a **2.168 righe** contro il tetto **2.154** (`check-quality-budgets.mjs:586`, fissato il 30/8) da `71f8aa2e` (voce 293, incarico 114, fuso il 4/9). `check` include `test:budgets`, e il rito lancia `check` prima del push: **il rito non può pubblicare** finché non scende. Regola 1 dei tetti: si cura il file (14 righe), non il numero | `git show 71f8aa2e:…/use-editor.ts \| wc -l`; ricevuta 194 |
| 22 | **194 da fondere**: T0 e T1 sono docs + `scripts/` + `tests/`, zero prodotto. Per ZCode restano tre atti **proposti, non applicati**: la riga npm `"db:migra": "node scripts/migra-db.mjs"`, la patch al rito (`docs/migratore-194/rito-proposto.patch`, passa `git apply --check`), e la decisione sulle tranche 2-3 (ordine proposto: congelare B → OAuth → famiglie additive → profili e Planner). La **fotografia di produzione** (`scripts/schema-fotografia.mjs`, sola lettura) la lancia Marco: senza, 128/129/293 restano ferme | `docs/MIGRATORE-CANONICO-MAPPA.md` |
| 20 | **Build rossa (181)**: l'hotfix è **dentro la 195** (39a6f916, verificata): fondere la 195 riaccende la build. La 196 resta per il **solo cancello** sugli export delle pagine. **Errore del cervello, dichiarato**: la verifica sul ponte della 181 non guardava gli export delle pagine di `src/app`; da oggi li guarda | log Vercel; ricevuta 195 |
| 25 | **Il ramo del cervello non è più solo documenti**: alle 17:08-17:10 Codex (dal clone Windows di Marco) ha spinto su `cervello/scheda-cantiere` due commit — a55a1949 «Fix preview build» e 9b408840 — con l'hotfix della riga 30 di `page.tsx`, per far passare l'anteprima Vercel del ramo. Li tengo (sono di Marco), ma alla fusione **la riga 30 va in conflitto con la 195** (39a6f916 ha la stessa cura con un commento in coda): si fonde prima la 195 e sulla riga vince la sua versione. Da ZCode: fondere la 195, poi il ramo del cervello | `git log origin/cervello/scheda-cantiere` |
| 24 | **Due cervelli sullo stesso ponte** (5/9 pomeriggio): il cervello 1 (artefatto «Cantiere Immaginia», in chat) ha verificato 180, 181, 183, 175, 176, 186, 187 e i lotti 2 dei Gemelli **dopo** che li avevo verificati io — esiti uguali, lavoro doppio. Ha anche «registrato la voce 288» e chiede a Marco chi possiede i registri (ZCode per la lettera del 4/9; il cervello 1 per l'ordine di Marco del 31/8). **Decisione di Marco, non nostra**: un cervello solo, oppure territori — proposta: ogni cervello verifica le ricevute delle **proprie** lettere (166-193 il cervello 1; 194-197 e seguenti io), la scheda nel repo resta la memoria condivisa, i registri restano di chi dice Marco | questa scheda; artefatto del cervello 1 |
| 23 | **Voce 292, governance dei tetti**: il raw del pacchetto editor è a 1.690.695 su 1.690.000. I +242 B del 140 li ha accettati Marco «senza alzare il tetto», ma un'eccezione non scritta nel cancello è un rosso permanente per tutti. Due strade, decide Marco: la riga `tetto:` nel formato del cancello con l'eccezione dichiarata (voce 292), o una dieta del pacchetto (estrazione pigra: candidati misurati il 4/9, `react-color` e `jspdf`). E «payload lista progetti con select completa» è una terza riga rossa da attribuire | ricevuta 195; `check-quality-budgets.mjs` |

## 8. Le prossime lettere

| # | lettera | stato |
|---|---|---|
| **194** | `docs/PROMPT-ASTRA-194-MIGRATORE-CANONICO.md` — il migratore canonico, tranche 0 (mappa) e 1 (`db:migra` con prova a secco), al nuovo esecutore (ChatGPT Astra) | **consegnata il 5/9 alle 14:43** (T0 e90d95d7, T1 d94a7583), verificata sul ponte con le 25 prove rilanciate; due numeri della lettera corretti dalla misura (234 e 79,6 %) |
| **195** | `docs/PROMPT-GEMELLO-195-ANTEPRIME-CORNICI.md` — **bug** segnalato da Marco il 5/9: le anteprime delle cornici a lettera quasi invisibili (tratto 0,3-0,6 px, riferimento della W, velo sul rettangolo con offset doppio). Gemello 1, **davanti al lotto 2** («prima i bug») | **scritta il 5/9**, misurata su `segnaposto-svg.tsx`, `frame-sidebar.tsx`, `frame-letters.json`, `frame-shapes.ts` |
| **196** | `docs/PROMPT-GEMELLO-196-BUILD-ROSSA-PAGINA-ADMIN.md` — **hotfix**: la build di produzione rossa dalle 14:10 (export `RIGHE_MASSIME` in una pagina Next) + il cancello sugli export di `page.tsx`/`layout.tsx`. Gemello 1, **davanti a tutto, anche alla 195** | **scritta il 5/9 14:40**, misurata sul log Vercel e su main |
| **197** | `docs/PROMPT-GEMELLO-197-DIETA-USE-EDITOR.md` — la dieta di `use-editor.ts` (2.168 → sotto 2.154): il decimo split, blocco #60 (`groupSelection`, `ungroupSelection`, `toggleLock`) in `utils/editor-gruppi-blocco.ts` con due dipendenze, tetto che scende nello stesso commit, prova col segno del lucchetto. Gemello 1, dopo la 196 | **scritta il 5/9 16:00** |
| **198** | `docs/PROMPT-GEMELLO-198-ROADMAP-26-LINGUE.md` — voce 186: le 26 lingue che mancano alla roadmap pubblica col meccanismo `estrai → applica` della 326 (parte dal worktree della 326-BIS, f9c2fd16), l'avviso di bozza **visibile** in pagina con chiave in 36 dizionari, la prova col controllo positivo, il criterio `voce-186` verde. Gemello 2 | **scritta il 7/9** |
| **199** | `docs/PROMPT-GEMELLO-199-HOME-PER-LINGUA-FOTO.md` — voce 25 tranche 1: la foto della campagna per lingua alimenta solo un booleano e il CSS dipinge un URL fisso (`localized-landing.tsx:193-197`, `immaginia-landing.css:488`): una variabile CSS dal server, prova rovesciata della 320-BIS. Gemello 1, bug | **scritta il 7/9** |
| **200** | `docs/PROMPT-GEMELLO-200-DOCK-NELLA-BARRA.md` — Note e Cronologia **dentro** la barra in basso, a sinistra: la richiesta del 19/7 fu eseguita come pillola galleggiante sopra il canvas mentre la barra delle pagine c'era dal 16/7; la parola «barra» si è persa nell'esecuzione (RICHIESTE-DI-MARCO, P4). Gemello 1, correzione di disegno ordinata da Marco il 7/9 | **scritta il 7/9** |
| 201+ | dopo il giro 166-193, su parola di Marco: 42-T3 (135 → ≤ 115) · 292-discesa · 132-prova nei due temi · 56-T2 display-list · 165 audio T1-T3 · 288 (dopo il DPI) · migratore T2-T3 (dopo la 194) · voce 33 (dopo la decisione fra le tre vie) | misurate, non scritte |
| — | DXF (29), 278 musica, 140-dieta | aspettano una decisione di Marco |

**10/9 — lettera 201 scritta** (`docs/PROMPT-ASTRA-201-MIGRATORE-T2-T3.md`, esecutore **Gemello 2** dal 10/9 perché Astra è impegnato, rami `gemello2/194-migratore-*`; ordine di Marco del 10/9; D1-D3 confermate da ZCode il 10/9): il migratore canonico, tranche 2 e 3. Misurato sulla fotografia dell'8/9: `schema.ts` dichiara 55 tabelle su 96 (41 mai dichiarate, 274 colonne; più 19 colonne su feedback/project/public_design/user), `generate` emetterebbe 81 istruzioni, nove `ensure*` in 30 punti delle rotte e `runAdminMigrations` emettono ancora DDL a ogni avvio freddo. T2: cancello del congelamento (`legacyDdlHash`, v69 ultima), i creatori diventano osservatori quando `drizzle.__immaginia_baseline` esiste, inventario delle semine, `--aggiorna-manifesto`. T3: `0008_assorbimento_dichiarate` (una migrazione per le 23 già dichiarate: drizzle non sa dividere lo snapshot), poi sei famiglie per le 41, poi il bootstrap in pensione; due guardie (effetto zero sul banco-baseline, `generate` a zero). Tre decisioni di disegno (D1 una migrazione per gruppo, D2 default UUID dei planner da produzione, D3 nomi di vincoli e indici da produzione) che **ZCode conferma alla fusione della T2**.

## 9. Diario della scheda

| quando | chi | cosa |
|---|---|---|
| 10/9 13:20 | cervello 2 | settima scrittura su d18f05431: 199 e scheda fuse da ZCode, 338 consegnata (codice pulito, ricevuta senza schermata/WAV/PR), Tranche 2 al primo commit su quattro |
| 10/9 12:20 | cervello 2 | sesta scrittura su dda0d498c: ponte della 199 (fusibile), la fusione di ZCode (scheda, 147-150, 303/304, D1-D3), i tetti mossi il 7/9 con la riga `tetto:`, i segnali 32-33; la 201 a Gemello 2 riapplicata sopra le conferme di ZCode perché la fusione aveva preso il ramo un commit prima |
| 10/9 09:30 | cervello 2 | quinta scrittura su 892a73d8 (main = produzione): la storia vera della 200 (eseguita da ZCode il 7/9, corretta tre volte da Marco, il fondo unificato dalla 305) contro la riga 303 che la dice mai eseguita; 198/199 ferme; 147/149/150 non fusi; migratore con la baseline di produzione fatta l'8/9; passaggio di ruolo di ZCode. Il ramo era stato fuso il 7/9 e riportato a main con un fast-forward |
| 4/9 sera | cervello 2 | prima scrittura su 0d29199d; arresto dei sette Flash; produzione sospesa da Vercel e hotfix 162 registrati; debiti 121/129 passati a ZCode |
| 5/9 15:25 | cervello 2 | **Errore del cervello, dichiarato**: ripulendo i processi della mia verifica della 194 con un `kill` per pattern (`tsx --test`), ho ucciso **quattro processi di Gemello 1** — la suite unitaria della 195 in corsa nel suo worktree `workspace/195-anteprime-cornici` (pid 233584, 233595, 240171, 240297). L'esecutore l'ha rilanciata (pid 240486). Costo: una corsa persa. Regola da oggi: si uccide solo per PID proprio o per percorso del proprio worktree, mai per nome del programma |
| 5/9 mattina | cervello 2 | seconda scrittura su a3efc7af: 24 rami fusi, il giro 166-193 a lotti, le code di ZCode rimisurate (201 e 200 già fatte), i rami non spinti, la lettera 194 al nuovo esecutore. Correzione onesta: la sonda «su origin» del 4/9 girava come `marco` senza chiave e diceva «no» a tutto; rifatta come `immaginia` con controllo positivo |
