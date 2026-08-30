# PASSAGGIO DI CONSEGNA — 29 agosto 2026, notte

## REGOLA ADOZIONI — "GATE 0" (dalla ricerca repo dell'operatore, 30/8)
Prima di adottare QUALSIASI repo esterna: (1) versione e commit bloccati e
scritti; (2) SBOM + registro licenze (codice, PESI e asset — tre licenze
diverse); (3) benchmark su casi nostri veri; (4) golden test; (5) mai cloni
integrali alla cieca. Vale per tutte le voci 2xx/26x che adottano repo.

## CANDIDATI DALL'AUDIT (22 nomi letti — primo vaglio ZCode, 31/8)
- **pdfme** → è ESATTamente lo strumento della voce 266 (template + dati → PDF): candidato primo.
- **whisper.cpp** → alternativa LOCALE (browser/machine, zero cloud) per la voce 256 sottotitoli: meglio del cloud se regge.
- **Loro / TinyBase / LiveStore** → alternative a Yjs/Hocuspocus per il kernel collaborativo (voce 269): arricchiscono la decisione di Marco.
- **C2PA JS** → provenienza e autenticità delle immagini AI (Content Credentials): candidata voce futura (direzione EU/trasparenza).
- **Mediabunny** → elaborazione media nel browser: candidato per le voci video.
- **EmailBuilder.js / Maily / Puck / GrapesJS** → newsletter e micro-siti (voce 269, onda successiva).
- **OpenPencil / Grida / Graphite / miniPaint** → editor: SOLO riferimento, mai sostituire il nostro (come da ricerca del 29/8).
**Il file Excel dell'audit NON è su questa macchina**: serve che l'operatore lo salvi qui (es. in Downloads) per il pass completo di ZCode sulle 139 voci.

---


# ⏸️ IL PUNTO — stato unico al 31/8 (leggi solo questo, il resto è storia)

## IL SITO È VIVO E AGGIORNATO. Tutto il resto aspetta il suo turno.

## MARCO FA SOLO QUESTE 4 COSE (tutte brevi)
1. **Console Neon** → leggi il consumo e scrivilo a ZCode: è la foto X06 «prima della cura» (base dell'8/8: 37,89 CU-ore).
2. **Curl miniature** (comando già pronto da ChatGPT, chiave admin) → poi apri /modelli e guarda.
3. **Studio Video → Musica libera → esporta** → se senti la musica, scrivi «sentita».
4. **Console Neon** → cancella il branch staging `ep-tiny-cake-asq3r6ny` (NON quello di produzione).

## GLI ALTRI FANNO IL RESTO
- **GEMELLA** (codice): sta eseguendo la CODA-2 (`docs/PROMPT-GEMELLA-CODA-2.md`) e il completamento 264 (`docs/PROMPT-GEMELLA-264-COMPLETAMENTO.md`). ZCode verifica e pubblica ogni consegna.
- **CHATGPT/OPERATORE**: mani su produzione e console quando serve (chiavi, Letture Neon).
- **CLAUDE CODE — RIENTRA per le cose ESTREMAMENTE DIFFICILI** (234 fusa e pubblicata da ZCode; il resto del suo mestiere torna a lui). La sua coda: `docs/PROMPT-CLAUDE-CODE-CODA.md`.

## DECISIONI GIÀ PRESE — non si riaprono
- FreeFrame: ACCANTO a Immaginia, mai dentro (voce 271, Claude Code... il deployment fa Claude Code).
- Moodboard: template del NOSTRO editor (niente Excalidraw).
- Brief: Hocuspocus + grafica curata.
- Outpainting 254: FLUX.1 Fill via API Replicate, foto selezionata, quota generatore.
- Foto template: generatore nostro, tetto 50 (voce 258).

## APERTO CHE ASPETTA SOLO MARCO (1 solo, non urgentissimo)
- **Il tetto GPU per i Livelli Magici (250)**: 20$ già proposti — un «ok 20$» e parte il pilot.

---

## 30/8 POMERIGGIO — ZCode: fusioni pubblicate, collaudo browser assegnato alla gemella

- **Fusi e pubblicati** (`ee18d77a` + `507b67b4` + commit di chiusura): ramo
  `gemella/lavoro` (10 commit — 258 prima pietra con tetto 50 e sonda 15',
  60 banco VTracer, 115 modulo slide-editabile, 169 geometria gruppo-cornici,
  238 collaudo vivo, 240 maschere) e ramo `voce-245-stili` (264 Admin stili:
  anteprima live + collassabile + campi strutturati). Gate verdi: coerenza
  1002/1002, lavori pubblici 7/7, i18n 0, typecheck 0, slide-editabile 14/14,
  modelli-database 4/4. ⚠️ Due cure minimali di ZCode per il typecheck:
  firma di `estraiRighe` estesa a null/undefined (il corpo già le gestiva) e
  tipo `Oggetto` del test modelli-database esteso con objectId/src/clipPath.
- **COLLAUDO BROWSER ASSEGNATO ALLA GEMELLA** (prompt sotto — il build E2E e
  le smoke le esegue lei, non ZCode):
  1. `NEXT_PUBLIC_E2E=true npx next build` → `npx next start -p 3000`
  2. `node e2e/run.mjs e2e/smoke-toast-pubblicazione.mjs` (voce 263)
  3. `node e2e/run.mjs e2e/smoke-admin-stili-anteprima.mjs` (voce 264)
  4. `BASE_URL=http://localhost:3000 node e2e/test-foto-template-258.mjs` (258)
  5. Rosso = cura sul SUO branch; verde = ricevuta, e ZCode può ripubblicare.
- **Ricevuta 258 (precisazione)**: 3/50 generazioni usate; la finestra anonima
  dello Space FLUX.1-schnell è chiusa da 5+ ore (reset probabilmente
  giornaliero); sonda a 15 minuti per 24 giri — le 17 foto mancanti atterrano
  da sole quando riapre. Le 5 righe nate nel DB aspettano la decisione di
  Marco (rifare dall'editor o togliere).

## 30/8 — IDEE DAI CLONI CANVA (screenshot di Marco, da registrare se le vuole)
Registrata la **266 — Generazione in serie** (modello + CSV = cento file).
Altri candidati visti negli screenshot, NON ancora registrati: **Bleed e
unità di misura (pollici/mm) per la stampa**; **modalità Semplice/Studio**
(l'editor offre due esperienze); **pannello Placeholders**; **pannello
Mockups**; **pin personalizzabili delle App nel More**. Da dove vengono i
loro migliaia di template: API di store template (es. Polotno templates),
pacchetti licenziati (Freepik/Envato), UGC della community, generazione
automatica, e talvolta scraping illegale di Canva. La nostra strada resta la
261 (griglia) + 258 (foto nostre); comprare pacchetti licenziati è decisione
di Marco.

## 29/8 SERA — ZCode (stato e gesti pendenti, scritto per ordine di Marco: «non lasciare nulla appeso»)

- **Voci registrate e spinte**: 252 (Media solo Foto/Video/Musica), 253
  (tooltip Presenta/Condividi), 254 (Espandi immagine), 255 (sezione App nel
  registro), 256 (sottotitoli automatici), 257 (voce narrante TTS a crediti,
  clonazione esclusa), 258 (foto dei template, tetto 50 generazioni —
  opzione 3 di Marco: solo il nostro generatore, **il token HF non serve**),
  250 (Livelli Magici V2, presa della gemella + pipeline decisa: Grounded
  SAM 2 → Qwen-Image-Layered → Qwen-Image-Edit, pilot GPU solo col tetto di
  spesa di Marco). VTracer annotato in voce 60. Regola 23 scritta in
  CLAUDE.md (ricevuta = commit spinto e ispezionabile).
- **Prompt per la gemella (in repo, committati)**: `docs/PROMPT-GEMELLA-251.md`
  (catalogo OFL, implementazione completa) e `docs/PROMPT-GEMELLA-CODA.md`
  (10 prompt autonomi, senza intervento di Marco).
- **GESTI PENDENTI DI MARCO**: (1) il tetto di spesa per la pilot GPU dei
  Livelli Magici; (2) conferma cancellazione del ramo Neon staging
  (ep-tiny-cake-asq3r6ny — nessun riferimento nel repo, consiglio: cancella);
  (3) se il pannello stili non è popolato, ripremere «Esegui la migrazione»
  (v66 fixata + v67 sono sul main dal 19:02); (4) la coda dei prompt è da
  dare alla gemella (una riga: leggi PROMPT-GEMELLA-CODA.md).
- **Sospesi in attesa della gemella**: il ramo `voce-245-stili` NON è su
  origin — fino allo push niente verifica né fusione (Regola 23). Il collaudo
  della 238 è fatto col browser, resta «l'export sentito» (orecchio di Marco).
- **Ambiente Windows**: node_modules del checkout di pubblicazione è stato
  rigenerato (`npm install`) dopo la cancellazione accidentale per junction
  (colpa di ZCode, ammessa). Le riparazioni della batteria su Windows
  (glob cmd.exe, reporter TAP, chiavi mock, CRLF) sono descritte nella
  PARTE 0 di `docs/PROMPT-GEMELLA-251.md` e vanno applicate prima del primo
  `npm run check` locale.

## ONLINE (publish80, head 20a9e57… — lint/unit/budget, e2e 0 rossi, deploy e verifica ok)
- **CENSIMENTO BUCKET 1 CHIUSO** (docs/RICERCA-APPS.md):
  - **Iconify** — ~219mila icone cercabili nel pannello Elementi, accanto alla
    libreria locale (87 collezioni con licenza aperta MIT/Apache/CC0/ISC;
    ricerca con `prefixes=` nell'API, filtro locale dei prefissi, inserimento
    dallo stesso `addSvg`, sezione zitta senza rete, nota licenze SPDX).
  - **Vectorizza** — foto → disegno vettoriale (imagetracerjs, pubblico
    dominio): tre preset logo/disegno/foto, sostituzione in posizione con
    Annulla, rifiuto delle immagini senza pixel visibili.
  - **Palette dall'immagine** — i dominanti della foto diventano la tavolozza
    del documento via `applyDesignPalette` (quantizzazione nativa, zero
    dipendenze, i pixel trasparenti non votano).
- **Fix sistematico `smoke-uscita-editor`**: nel blocco telefono (375×812) il
  bersaglio è la SCINTILLA (`editor-back-dashboard`), non il wordmark —
  `hidden` sotto 640px. Il rosso di publish71/72/73 era questo. Il fix 5b28c88f
  di era sera aveva puntato tutto al wordmark: i gruppi desktop sono verdi, il
  telefono no.
- **b/c/d del piano di Marco erano GIÀ NEL PRODOTTO** — nessun lavoro duplicato:
  Pexels video = voce 237 · GIF export = voce 3 della coda (encoder custom +
  `smoke-gif`) · Upscale 2× = #64 (Swin2SR). Resterebbe solo l'eventuale 4×.

## GOTCHAS NUOVI (quelli vecchi restano validi)
- **Dipendenze nuove: `npm install` ANCHE nel workspace principale**
  (`/home/immaginia/workspace/immaginia`). Il contenitore di staging monta QUEL
  `node_modules`: installare solo nel worktree fa cadere le prove unitarie per
  MODULE_NOT_FOUND (successo a publish76 con imagetracerjs).
- **Chiave i18n nuova con prefisso mai visto → nasce un «gruppo»** e
  `smoke-i18n-estratti` pretende la sua pagina: dichiararla nella mappa
  `PAGINE` della suite (fatto per `elab: ["/demo"]`). NB: le chiavi in `en.ts`
  non generano gruppi — solo i file `en-*.ts`.
- **Il budget gzip dell'editor è a ~4,5 kB dal tetto** (507.400 B): i motori
  nuovi entrano con `import()` AL MOMENTO D'USO, non statici — imagetracerjs al
  click su Vectorizza, il catalogo Iconify alla prima ricerca, il quantizzatore
  della palette al click. Verificare in locale con
  `node scripts/check-quality-budgets.mjs` dopo il build PRIMA di pubblicare.
- **Niente server di prova sulle porte locali mentre una pubblicazione gira**:
  il semaforo la mette in attesa (e il suo `pkill` si uccide da solo se il
  pattern matcha il wrapper — chiudere il server per PID di ascolto, `ss -tlnp`).

## ONLINE ANCHE (publish86, 29/8 pomeriggio)
- **FASE 2 — le App**: pulsante in fondo alla rail, pannello con le sei card
  (Icone, Musica, Video, Upscale, GIF, Analisi). ULTIMA voce della barra: le
  funzioni nuove del censimento entrano nel pannello, non allungano la rail
  (il contratto conta 36/35/21/20 e la suite UI della rail vuole 17 voci).
- **FASE 3 — pipeline dei 20 template COMPLETA MA NON ATTIVA**: la griglia
  (4 layout × 5 temi, coppia+palette a rotazione) genera i JSON
  (scripts/griglia-246-genera.mjs → src/features/editor/data/templates/
  griglia-*.json), le foto AI escono con
  `HF_TOKEN=… npx tsx scripts/foto-griglia-246.ts` (usa generaConSpace, la
  strada del prodotto) e il render-verify con miniature vere e` verde 20/20
  (scripts/renders-griglia-246.mjs). MANCANO SOLO LE 20 FOTO: HF_TOKEN non e`
  sul box (il Vercel token non puo` leggere i valori decriptati, 403). Quando
  ci sono: foto → render --rifai → registrazione in builtin-templates.ts
  (voce per ognuna, id builtin-griglia-*) → POST /api/templates/seed-builtins
  (chiave di setup o superuser).

## GOTCHAS DI OGGI (aggiunta)
- **Ogni prova e2e nuova sposta il contatore di docs/STATO.html**: girare
  `npm run lista` prima di pubblicare (publish82/83 cadute per questo).
- **Il registro della cortesia** (i18n-registro): il prodotto da del tu —
  le traduzioni in lv/lt/cs/sk/sl/pt/hr/el/bg/ru/uk/be con «vostra/jūsų»
  fuori dai blocchi legali falliscono il gate.
- **Prefisso i18n nuovo = gruppo nuovo** = pagina da dichiarare nella mappa
  PAGINE di e2e/smoke-i18n-estratti.mjs (successo per elab e apps).

## RESTA (in ordine)
- **FASE 2** — pulsante App nella barra: punto d'ingresso unico per le funzioni
  aggiuntive; la barra non si allarga.
- **FASE 3** — 20 template generati con immagini AI, semina via `seed-builtins`
  (voce 192), griglia layout × coppie × palette; le immagini AI vengono da
  `/genera-immagini`.
- **4× upscale**: da decidere con Marco (il 2× c'è già).
- Ramo Neon collaudi-95-97: NON compare piu nella console (29/8, dopo il giro con ChatGPT) — restano solo production (Default) e staging. Da chiarire se staging sia il ramo dei collaudi: cliccarlo e leggere lel endpoint prima di toccarlo. Autorizzazione di Marco valeva per il solo collaudi-95-97.

## INCIDENTE 30/8 — chiuso
La v66 in produzione esplodeva con reading dialect: la semina riceveva
db.execute STACCATO dal suo oggetto (il questo di drizzle perso). Fix: la
semina riceve una freccia legata (444f062c). Niente dati toccati: la migrazione
si era fermata prima di scrivere. Rilanciare la migrazione dal pannello Admin
dopo il deploy del fix: completa semina (148 righe) e v67 (colonna note).
Lezione: i test con collector finto non vedono il questo perso — le semine
vanno provate contro un database vero almeno una volta.
## 29/8 SERA — ZCode (stato e gesti pendenti, scritto per ordine di Marco: «non lasciare nulla appeso»)

- **Voci registrate e spinte**: 252 (Media solo Foto/Video/Musica), 253
  (tooltip Presenta/Condividi), 254 (Espandi immagine), 255 (sezione App nel
  registro), 256 (sottotitoli automatici), 257 (voce narrante TTS a crediti,
  clonazione esclusa), 258 (foto dei template, tetto 50 generazioni —
  opzione 3 di Marco: solo il nostro generatore, **il token HF non serve**),
  250 (Livelli Magici V2, presa della gemella + pipeline decisa: Grounded
  SAM 2 → Qwen-Image-Layered → Qwen-Image-Edit, pilot GPU solo col tetto di
  spesa di Marco). VTracer annotato in voce 60. Regola 23 scritta in
  CLAUDE.md (ricevuta = commit spinto e ispezionabile).
- **Prompt per la gemella (in repo, committati)**: `docs/PROMPT-GEMELLA-251.md`
  (catalogo OFL, implementazione completa) e `docs/PROMPT-GEMELLA-CODA.md`
  (10 prompt autonomi, senza intervento di Marco).
- **GESTI PENDENTI DI MARCO**: (1) il tetto di spesa per la pilot GPU dei
  Livelli Magici; (2) conferma cancellazione del ramo Neon staging
  (ep-tiny-cake-asq3r6ny — nessun riferimento nel repo, consiglio: cancella);
  (3) se il pannello stili non è popolato, ripremere «Esegui la migrazione»
  (v66 fixata + v67 sono sul main dal 19:02); (4) la coda dei prompt è da
  dare alla gemella (una riga: leggi PROMPT-GEMELLA-CODA.md).
- **Sospesi in attesa della gemella**: il ramo `voce-245-stili` NON è su
  origin — fino allo push niente verifica né fusione (Regola 23). Il collaudo
  della 238 è fatto col browser, resta «l'export sentito» (orecchio di Marco).
- **Ambiente Windows**: node_modules del checkout di pubblicazione è stato
  rigenerato (`npm install`) dopo la cancellazione accidentale per junction
  (colpa di ZCode, ammessa). Le riparazioni della batteria su Windows
  (glob cmd.exe, reporter TAP, chiavi mock, CRLF) sono descritte nella
  PARTE 0 di `docs/PROMPT-GEMELLA-251.md` e vanno applicate prima del primo
  `npm run check` locale.

## ONLINE (publish80, head 20a9e57… — lint/unit/budget, e2e 0 rossi, deploy e verifica ok)
- **CENSIMENTO BUCKET 1 CHIUSO** (docs/RICERCA-APPS.md):
  - **Iconify** — ~219mila icone cercabili nel pannello Elementi, accanto alla
    libreria locale (87 collezioni con licenza aperta MIT/Apache/CC0/ISC;
    ricerca con `prefixes=` nell'API, filtro locale dei prefissi, inserimento
    dallo stesso `addSvg`, sezione zitta senza rete, nota licenze SPDX).
  - **Vectorizza** — foto → disegno vettoriale (imagetracerjs, pubblico
    dominio): tre preset logo/disegno/foto, sostituzione in posizione con
    Annulla, rifiuto delle immagini senza pixel visibili.
  - **Palette dall'immagine** — i dominanti della foto diventano la tavolozza
    del documento via `applyDesignPalette` (quantizzazione nativa, zero
    dipendenze, i pixel trasparenti non votano).
- **Fix sistematico `smoke-uscita-editor`**: nel blocco telefono (375×812) il
  bersaglio è la SCINTILLA (`editor-back-dashboard`), non il wordmark —
  `hidden` sotto 640px. Il rosso di publish71/72/73 era questo. Il fix 5b28c88f
  di era sera aveva puntato tutto al wordmark: i gruppi desktop sono verdi, il
  telefono no.
- **b/c/d del piano di Marco erano GIÀ NEL PRODOTTO** — nessun lavoro duplicato:
  Pexels video = voce 237 · GIF export = voce 3 della coda (encoder custom +
  `smoke-gif`) · Upscale 2× = #64 (Swin2SR). Resterebbe solo l'eventuale 4×.

## GOTCHAS NUOVI (quelli vecchi restano validi)
- **Dipendenze nuove: `npm install` ANCHE nel workspace principale**
  (`/home/immaginia/workspace/immaginia`). Il contenitore di staging monta QUEL
  `node_modules`: installare solo nel worktree fa cadere le prove unitarie per
  MODULE_NOT_FOUND (successo a publish76 con imagetracerjs).
- **Chiave i18n nuova con prefisso mai visto → nasce un «gruppo»** e
  `smoke-i18n-estratti` pretende la sua pagina: dichiararla nella mappa
  `PAGINE` della suite (fatto per `elab: ["/demo"]`). NB: le chiavi in `en.ts`
  non generano gruppi — solo i file `en-*.ts`.
- **Il budget gzip dell'editor è a ~4,5 kB dal tetto** (507.400 B): i motori
  nuovi entrano con `import()` AL MOMENTO D'USO, non statici — imagetracerjs al
  click su Vectorizza, il catalogo Iconify alla prima ricerca, il quantizzatore
  della palette al click. Verificare in locale con
  `node scripts/check-quality-budgets.mjs` dopo il build PRIMA di pubblicare.
- **Niente server di prova sulle porte locali mentre una pubblicazione gira**:
  il semaforo la mette in attesa (e il suo `pkill` si uccide da solo se il
  pattern matcha il wrapper — chiudere il server per PID di ascolto, `ss -tlnp`).

## ONLINE ANCHE (publish86, 29/8 pomeriggio)
- **FASE 2 — le App**: pulsante in fondo alla rail, pannello con le sei card
  (Icone, Musica, Video, Upscale, GIF, Analisi). ULTIMA voce della barra: le
  funzioni nuove del censimento entrano nel pannello, non allungano la rail
  (il contratto conta 36/35/21/20 e la suite UI della rail vuole 17 voci).
- **FASE 3 — pipeline dei 20 template COMPLETA MA NON ATTIVA**: la griglia
  (4 layout × 5 temi, coppia+palette a rotazione) genera i JSON
  (scripts/griglia-246-genera.mjs → src/features/editor/data/templates/
  griglia-*.json), le foto AI escono con
  `HF_TOKEN=… npx tsx scripts/foto-griglia-246.ts` (usa generaConSpace, la
  strada del prodotto) e il render-verify con miniature vere e` verde 20/20
  (scripts/renders-griglia-246.mjs). MANCANO SOLO LE 20 FOTO: HF_TOKEN non e`
  sul box (il Vercel token non puo` leggere i valori decriptati, 403). Quando
  ci sono: foto → render --rifai → registrazione in builtin-templates.ts
  (voce per ognuna, id builtin-griglia-*) → POST /api/templates/seed-builtins
  (chiave di setup o superuser).

## GOTCHAS DI OGGI (aggiunta)
- **Ogni prova e2e nuova sposta il contatore di docs/STATO.html**: girare
  `npm run lista` prima di pubblicare (publish82/83 cadute per questo).
- **Il registro della cortesia** (i18n-registro): il prodotto da del tu —
  le traduzioni in lv/lt/cs/sk/sl/pt/hr/el/bg/ru/uk/be con «vostra/jūsų»
  fuori dai blocchi legali falliscono il gate.
- **Prefisso i18n nuovo = gruppo nuovo** = pagina da dichiarare nella mappa
  PAGINE di e2e/smoke-i18n-estratti.mjs (successo per elab e apps).

## RESTA (in ordine)
- **FASE 2** — pulsante App nella barra: punto d'ingresso unico per le funzioni
  aggiuntive; la barra non si allarga.
- **FASE 3** — 20 template generati con immagini AI, semina via `seed-builtins`
  (voce 192), griglia layout × coppie × palette; le immagini AI vengono da
  `/genera-immagini`.
- **4× upscale**: da decidere con Marco (il 2× c'è già).
- Ramo Neon collaudi-95-97: NON compare piu nella console (29/8, dopo il giro con ChatGPT) — restano solo production (Default) e staging. Da chiarire se staging sia il ramo dei collaudi: cliccarlo e leggere lel endpoint prima di toccarlo. Autorizzazione di Marco valeva per il solo collaudi-95-97.

## INCIDENTE 30/8 — chiuso
La v66 in produzione esplodeva con reading dialect: la semina riceveva
db.execute STACCATO dal suo oggetto (il questo di drizzle perso). Fix: la
semina riceve una freccia legata (444f062c). Niente dati toccati: la migrazione
si era fermata prima di scrivere. Rilanciare la migrazione dal pannello Admin
dopo il deploy del fix: completa semina (148 righe) e v67 (colonna note).
Lezione: i test con collector finto non vedono il questo perso — le semine
vanno provate contro un database vero almeno una volta.
## 30/8 — IDEE DAI CLONI CANVA (screenshot di Marco, da registrare se le vuole)
Registrata la **266 — Generazione in serie** (modello + CSV = cento file).
Altri candidati visti negli screenshot, NON ancora registrati: **Bleed e
unità di misura (pollici/mm) per la stampa**; **modalità Semplice/Studio**
(l'editor offre due esperienze); **pannello Placeholders**; **pannello
Mockups**; **pin personalizzabili delle App nel More**. Da dove vengono i
loro migliaia di template: API di store template (es. Polotno templates),
pacchetti licenziati (Freepik/Envato), UGC della community, generazione
automatica, e talvolta scraping illegale di Canva. La nostra strada resta la
261 (griglia) + 258 (foto nostre); comprare pacchetti licenziati è decisione
di Marco.

## 29/8 SERA — ZCode (stato e gesti pendenti, scritto per ordine di Marco: «non lasciare nulla appeso»)

- **Voci registrate e spinte**: 252 (Media solo Foto/Video/Musica), 253
  (tooltip Presenta/Condividi), 254 (Espandi immagine), 255 (sezione App nel
  registro), 256 (sottotitoli automatici), 257 (voce narrante TTS a crediti,
  clonazione esclusa), 258 (foto dei template, tetto 50 generazioni —
  opzione 3 di Marco: solo il nostro generatore, **il token HF non serve**),
  250 (Livelli Magici V2, presa della gemella + pipeline decisa: Grounded
  SAM 2 → Qwen-Image-Layered → Qwen-Image-Edit, pilot GPU solo col tetto di
  spesa di Marco). VTracer annotato in voce 60. Regola 23 scritta in
  CLAUDE.md (ricevuta = commit spinto e ispezionabile).
- **Prompt per la gemella (in repo, committati)**: `docs/PROMPT-GEMELLA-251.md`
  (catalogo OFL, implementazione completa) e `docs/PROMPT-GEMELLA-CODA.md`
  (10 prompt autonomi, senza intervento di Marco).
- **GESTI PENDENTI DI MARCO**: (1) il tetto di spesa per la pilot GPU dei
  Livelli Magici; (2) conferma cancellazione del ramo Neon staging
  (ep-tiny-cake-asq3r6ny — nessun riferimento nel repo, consiglio: cancella);
  (3) se il pannello stili non è popolato, ripremere «Esegui la migrazione»
  (v66 fixata + v67 sono sul main dal 19:02); (4) la coda dei prompt è da
  dare alla gemella (una riga: leggi PROMPT-GEMELLA-CODA.md).
- **Sospesi in attesa della gemella**: il ramo `voce-245-stili` NON è su
  origin — fino allo push niente verifica né fusione (Regola 23). Il collaudo
  della 238 è fatto col browser, resta «l'export sentito» (orecchio di Marco).
- **Ambiente Windows**: node_modules del checkout di pubblicazione è stato
  rigenerato (`npm install`) dopo la cancellazione accidentale per junction
  (colpa di ZCode, ammessa). Le riparazioni della batteria su Windows
  (glob cmd.exe, reporter TAP, chiavi mock, CRLF) sono descritte nella
  PARTE 0 di `docs/PROMPT-GEMELLA-251.md` e vanno applicate prima del primo
  `npm run check` locale.

## ONLINE (publish80, head 20a9e57… — lint/unit/budget, e2e 0 rossi, deploy e verifica ok)
- **CENSIMENTO BUCKET 1 CHIUSO** (docs/RICERCA-APPS.md):
  - **Iconify** — ~219mila icone cercabili nel pannello Elementi, accanto alla
    libreria locale (87 collezioni con licenza aperta MIT/Apache/CC0/ISC;
    ricerca con `prefixes=` nell'API, filtro locale dei prefissi, inserimento
    dallo stesso `addSvg`, sezione zitta senza rete, nota licenze SPDX).
  - **Vectorizza** — foto → disegno vettoriale (imagetracerjs, pubblico
    dominio): tre preset logo/disegno/foto, sostituzione in posizione con
    Annulla, rifiuto delle immagini senza pixel visibili.
  - **Palette dall'immagine** — i dominanti della foto diventano la tavolozza
    del documento via `applyDesignPalette` (quantizzazione nativa, zero
    dipendenze, i pixel trasparenti non votano).
- **Fix sistematico `smoke-uscita-editor`**: nel blocco telefono (375×812) il
  bersaglio è la SCINTILLA (`editor-back-dashboard`), non il wordmark —
  `hidden` sotto 640px. Il rosso di publish71/72/73 era questo. Il fix 5b28c88f
  di era sera aveva puntato tutto al wordmark: i gruppi desktop sono verdi, il
  telefono no.
- **b/c/d del piano di Marco erano GIÀ NEL PRODOTTO** — nessun lavoro duplicato:
  Pexels video = voce 237 · GIF export = voce 3 della coda (encoder custom +
  `smoke-gif`) · Upscale 2× = #64 (Swin2SR). Resterebbe solo l'eventuale 4×.

## GOTCHAS NUOVI (quelli vecchi restano validi)
- **Dipendenze nuove: `npm install` ANCHE nel workspace principale**
  (`/home/immaginia/workspace/immaginia`). Il contenitore di staging monta QUEL
  `node_modules`: installare solo nel worktree fa cadere le prove unitarie per
  MODULE_NOT_FOUND (successo a publish76 con imagetracerjs).
- **Chiave i18n nuova con prefisso mai visto → nasce un «gruppo»** e
  `smoke-i18n-estratti` pretende la sua pagina: dichiararla nella mappa
  `PAGINE` della suite (fatto per `elab: ["/demo"]`). NB: le chiavi in `en.ts`
  non generano gruppi — solo i file `en-*.ts`.
- **Il budget gzip dell'editor è a ~4,5 kB dal tetto** (507.400 B): i motori
  nuovi entrano con `import()` AL MOMENTO D'USO, non statici — imagetracerjs al
  click su Vectorizza, il catalogo Iconify alla prima ricerca, il quantizzatore
  della palette al click. Verificare in locale con
  `node scripts/check-quality-budgets.mjs` dopo il build PRIMA di pubblicare.
- **Niente server di prova sulle porte locali mentre una pubblicazione gira**:
  il semaforo la mette in attesa (e il suo `pkill` si uccide da solo se il
  pattern matcha il wrapper — chiudere il server per PID di ascolto, `ss -tlnp`).

## ONLINE ANCHE (publish86, 29/8 pomeriggio)
- **FASE 2 — le App**: pulsante in fondo alla rail, pannello con le sei card
  (Icone, Musica, Video, Upscale, GIF, Analisi). ULTIMA voce della barra: le
  funzioni nuove del censimento entrano nel pannello, non allungano la rail
  (il contratto conta 36/35/21/20 e la suite UI della rail vuole 17 voci).
- **FASE 3 — pipeline dei 20 template COMPLETA MA NON ATTIVA**: la griglia
  (4 layout × 5 temi, coppia+palette a rotazione) genera i JSON
  (scripts/griglia-246-genera.mjs → src/features/editor/data/templates/
  griglia-*.json), le foto AI escono con
  `HF_TOKEN=… npx tsx scripts/foto-griglia-246.ts` (usa generaConSpace, la
  strada del prodotto) e il render-verify con miniature vere e` verde 20/20
  (scripts/renders-griglia-246.mjs). MANCANO SOLO LE 20 FOTO: HF_TOKEN non e`
  sul box (il Vercel token non puo` leggere i valori decriptati, 403). Quando
  ci sono: foto → render --rifai → registrazione in builtin-templates.ts
  (voce per ognuna, id builtin-griglia-*) → POST /api/templates/seed-builtins
  (chiave di setup o superuser).

## GOTCHAS DI OGGI (aggiunta)
- **Ogni prova e2e nuova sposta il contatore di docs/STATO.html**: girare
  `npm run lista` prima di pubblicare (publish82/83 cadute per questo).
- **Il registro della cortesia** (i18n-registro): il prodotto da del tu —
  le traduzioni in lv/lt/cs/sk/sl/pt/hr/el/bg/ru/uk/be con «vostra/jūsų»
  fuori dai blocchi legali falliscono il gate.
- **Prefisso i18n nuovo = gruppo nuovo** = pagina da dichiarare nella mappa
  PAGINE di e2e/smoke-i18n-estratti.mjs (successo per elab e apps).

## RESTA (in ordine)
- **FASE 2** — pulsante App nella barra: punto d'ingresso unico per le funzioni
  aggiuntive; la barra non si allarga.
- **FASE 3** — 20 template generati con immagini AI, semina via `seed-builtins`
  (voce 192), griglia layout × coppie × palette; le immagini AI vengono da
  `/genera-immagini`.
- **4× upscale**: da decidere con Marco (il 2× c'è già).
- Ramo Neon collaudi-95-97: NON compare piu nella console (29/8, dopo il giro con ChatGPT) — restano solo production (Default) e staging. Da chiarire se staging sia il ramo dei collaudi: cliccarlo e leggere lel endpoint prima di toccarlo. Autorizzazione di Marco valeva per il solo collaudi-95-97.

## INCIDENTE 30/8 — chiuso
La v66 in produzione esplodeva con reading dialect: la semina riceveva
db.execute STACCATO dal suo oggetto (il questo di drizzle perso). Fix: la
semina riceve una freccia legata (444f062c). Niente dati toccati: la migrazione
si era fermata prima di scrivere. Rilanciare la migrazione dal pannello Admin
dopo il deploy del fix: completa semina (148 righe) e v67 (colonna note).
Lezione: i test con collector finto non vedono il questo perso — le semine
vanno provate contro un database vero almeno una volta.
## 29/8 SERA — ZCode (stato e gesti pendenti, scritto per ordine di Marco: «non lasciare nulla appeso»)

- **Voci registrate e spinte**: 252 (Media solo Foto/Video/Musica), 253
  (tooltip Presenta/Condividi), 254 (Espandi immagine), 255 (sezione App nel
  registro), 256 (sottotitoli automatici), 257 (voce narrante TTS a crediti,
  clonazione esclusa), 258 (foto dei template, tetto 50 generazioni —
  opzione 3 di Marco: solo il nostro generatore, **il token HF non serve**),
  250 (Livelli Magici V2, presa della gemella + pipeline decisa: Grounded
  SAM 2 → Qwen-Image-Layered → Qwen-Image-Edit, pilot GPU solo col tetto di
  spesa di Marco). VTracer annotato in voce 60. Regola 23 scritta in
  CLAUDE.md (ricevuta = commit spinto e ispezionabile).
- **Prompt per la gemella (in repo, committati)**: `docs/PROMPT-GEMELLA-251.md`
  (catalogo OFL, implementazione completa) e `docs/PROMPT-GEMELLA-CODA.md`
  (10 prompt autonomi, senza intervento di Marco).
- **GESTI PENDENTI DI MARCO**: (1) il tetto di spesa per la pilot GPU dei
  Livelli Magici; (2) conferma cancellazione del ramo Neon staging
  (ep-tiny-cake-asq3r6ny — nessun riferimento nel repo, consiglio: cancella);
  (3) se il pannello stili non è popolato, ripremere «Esegui la migrazione»
  (v66 fixata + v67 sono sul main dal 19:02); (4) la coda dei prompt è da
  dare alla gemella (una riga: leggi PROMPT-GEMELLA-CODA.md).
- **Sospesi in attesa della gemella**: il ramo `voce-245-stili` NON è su
  origin — fino allo push niente verifica né fusione (Regola 23). Il collaudo
  della 238 è fatto col browser, resta «l'export sentito» (orecchio di Marco).
- **Ambiente Windows**: node_modules del checkout di pubblicazione è stato
  rigenerato (`npm install`) dopo la cancellazione accidentale per junction
  (colpa di ZCode, ammessa). Le riparazioni della batteria su Windows
  (glob cmd.exe, reporter TAP, chiavi mock, CRLF) sono descritte nella
  PARTE 0 di `docs/PROMPT-GEMELLA-251.md` e vanno applicate prima del primo
  `npm run check` locale.

## ONLINE (publish80, head 20a9e57… — lint/unit/budget, e2e 0 rossi, deploy e verifica ok)
- **CENSIMENTO BUCKET 1 CHIUSO** (docs/RICERCA-APPS.md):
  - **Iconify** — ~219mila icone cercabili nel pannello Elementi, accanto alla
    libreria locale (87 collezioni con licenza aperta MIT/Apache/CC0/ISC;
    ricerca con `prefixes=` nell'API, filtro locale dei prefissi, inserimento
    dallo stesso `addSvg`, sezione zitta senza rete, nota licenze SPDX).
  - **Vectorizza** — foto → disegno vettoriale (imagetracerjs, pubblico
    dominio): tre preset logo/disegno/foto, sostituzione in posizione con
    Annulla, rifiuto delle immagini senza pixel visibili.
  - **Palette dall'immagine** — i dominanti della foto diventano la tavolozza
    del documento via `applyDesignPalette` (quantizzazione nativa, zero
    dipendenze, i pixel trasparenti non votano).
- **Fix sistematico `smoke-uscita-editor`**: nel blocco telefono (375×812) il
  bersaglio è la SCINTILLA (`editor-back-dashboard`), non il wordmark —
  `hidden` sotto 640px. Il rosso di publish71/72/73 era questo. Il fix 5b28c88f
  di era sera aveva puntato tutto al wordmark: i gruppi desktop sono verdi, il
  telefono no.
- **b/c/d del piano di Marco erano GIÀ NEL PRODOTTO** — nessun lavoro duplicato:
  Pexels video = voce 237 · GIF export = voce 3 della coda (encoder custom +
  `smoke-gif`) · Upscale 2× = #64 (Swin2SR). Resterebbe solo l'eventuale 4×.

## GOTCHAS NUOVI (quelli vecchi restano validi)
- **Dipendenze nuove: `npm install` ANCHE nel workspace principale**
  (`/home/immaginia/workspace/immaginia`). Il contenitore di staging monta QUEL
  `node_modules`: installare solo nel worktree fa cadere le prove unitarie per
  MODULE_NOT_FOUND (successo a publish76 con imagetracerjs).
- **Chiave i18n nuova con prefisso mai visto → nasce un «gruppo»** e
  `smoke-i18n-estratti` pretende la sua pagina: dichiararla nella mappa
  `PAGINE` della suite (fatto per `elab: ["/demo"]`). NB: le chiavi in `en.ts`
  non generano gruppi — solo i file `en-*.ts`.
- **Il budget gzip dell'editor è a ~4,5 kB dal tetto** (507.400 B): i motori
  nuovi entrano con `import()` AL MOMENTO D'USO, non statici — imagetracerjs al
  click su Vectorizza, il catalogo Iconify alla prima ricerca, il quantizzatore
  della palette al click. Verificare in locale con
  `node scripts/check-quality-budgets.mjs` dopo il build PRIMA di pubblicare.
- **Niente server di prova sulle porte locali mentre una pubblicazione gira**:
  il semaforo la mette in attesa (e il suo `pkill` si uccide da solo se il
  pattern matcha il wrapper — chiudere il server per PID di ascolto, `ss -tlnp`).

## ONLINE ANCHE (publish86, 29/8 pomeriggio)
- **FASE 2 — le App**: pulsante in fondo alla rail, pannello con le sei card
  (Icone, Musica, Video, Upscale, GIF, Analisi). ULTIMA voce della barra: le
  funzioni nuove del censimento entrano nel pannello, non allungano la rail
  (il contratto conta 36/35/21/20 e la suite UI della rail vuole 17 voci).
- **FASE 3 — pipeline dei 20 template COMPLETA MA NON ATTIVA**: la griglia
  (4 layout × 5 temi, coppia+palette a rotazione) genera i JSON
  (scripts/griglia-246-genera.mjs → src/features/editor/data/templates/
  griglia-*.json), le foto AI escono con
  `HF_TOKEN=… npx tsx scripts/foto-griglia-246.ts` (usa generaConSpace, la
  strada del prodotto) e il render-verify con miniature vere e` verde 20/20
  (scripts/renders-griglia-246.mjs). MANCANO SOLO LE 20 FOTO: HF_TOKEN non e`
  sul box (il Vercel token non puo` leggere i valori decriptati, 403). Quando
  ci sono: foto → render --rifai → registrazione in builtin-templates.ts
  (voce per ognuna, id builtin-griglia-*) → POST /api/templates/seed-builtins
  (chiave di setup o superuser).

## GOTCHAS DI OGGI (aggiunta)
- **Ogni prova e2e nuova sposta il contatore di docs/STATO.html**: girare
  `npm run lista` prima di pubblicare (publish82/83 cadute per questo).
- **Il registro della cortesia** (i18n-registro): il prodotto da del tu —
  le traduzioni in lv/lt/cs/sk/sl/pt/hr/el/bg/ru/uk/be con «vostra/jūsų»
  fuori dai blocchi legali falliscono il gate.
- **Prefisso i18n nuovo = gruppo nuovo** = pagina da dichiarare nella mappa
  PAGINE di e2e/smoke-i18n-estratti.mjs (successo per elab e apps).

## RESTA (in ordine)
- **FASE 2** — pulsante App nella barra: punto d'ingresso unico per le funzioni
  aggiuntive; la barra non si allarga.
- **FASE 3** — 20 template generati con immagini AI, semina via `seed-builtins`
  (voce 192), griglia layout × coppie × palette; le immagini AI vengono da
  `/genera-immagini`.
- **4× upscale**: da decidere con Marco (il 2× c'è già).
- Ramo Neon collaudi-95-97: NON compare piu nella console (29/8, dopo il giro con ChatGPT) — restano solo production (Default) e staging. Da chiarire se staging sia il ramo dei collaudi: cliccarlo e leggere lel endpoint prima di toccarlo. Autorizzazione di Marco valeva per il solo collaudi-95-97.

## INCIDENTE 30/8 — chiuso
La v66 in produzione esplodeva con reading dialect: la semina riceveva
db.execute STACCATO dal suo oggetto (il questo di drizzle perso). Fix: la
semina riceve una freccia legata (444f062c). Niente dati toccati: la migrazione
si era fermata prima di scrivere. Rilanciare la migrazione dal pannello Admin
dopo il deploy del fix: completa semina (148 righe) e v67 (colonna note).
Lezione: i test con collector finto non vedono il questo perso — le semine
vanno provate contro un database vero almeno una volta.