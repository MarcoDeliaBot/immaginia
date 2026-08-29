# PASSAGGIO DI CONSEGNA — 29 agosto 2026, notte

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

## RESTA (in ordine)
- **FASE 2** — pulsante App nella barra: punto d'ingresso unico per le funzioni
  aggiuntive; la barra non si allarga.
- **FASE 3** — 20 template generati con immagini AI, semina via `seed-builtins`
  (voce 192), griglia layout × coppie × palette; le immagini AI vengono da
  `/genera-immagini`.
- **4× upscale**: da decidere con Marco (il 2× c'è già).
- Ramo Neon `collaudi-95-97`: aspetta ancora l'autorizzazione per essere
  cancellato.
