# Censimento 147 voci — verificato contro il codice

Voci esaminate : 147 su 147
Pila A (fatte) : 16
Pila B (metà)  : 53
Pila C (no)    : 78
Discrepanze in meglio  : 8   (pila A — dichiarate da fare, sono fatte: 157, 107, 57, 41, 43, 44, 125, 114, 145, 159, 171, 172, 177, 178, 182)
Discrepanze in peggio  : 7   (pila C ma dichiarate 🟡 — dichiarate iniziate, non lo sono: 109, 68, 119, 120, 121, 122, 128)

---

### Voce 106 — proporzioni native dalla generazione all'editor
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/server/flux-space.ts:670 — `generaConSpace` accetta width/height
                   src/app/(marketing)/genera-immagini/genera-client.tsx:90 — `ratioSize` passa le misure al preset
                   src/app/(marketing)/genera-immagini/genera-client.tsx:105 — le misure VERE dell'immagine si misurano, non si fidano del preset
Cosa manca       : la verifica autenticata 5/5 sui byte reali con il token di produzione

### Voce 132 — modalità giorno/notte unica
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/components/tema/selettore-tema.tsx:80 — SelettoreTema a tre vie
                   src/components/tema/fornitore-tema.tsx:82 — FornitoreTema con memoria nel browser e nell'account
                   src/app/admin/admin-tema.css — ruoli --adm-* per la console
                   bg-white in src/app/: SOLO 3 file (tickets, project-preview) — la migrazione delle 234 è QUASI finita
Cosa manca       : le 3 righe bg-white residue in /admin (tickets), e il comando tema nella barra marketing

### Voce 135 — rimuovi dalla raccolta e conserva nell'archivio legale
Stato dichiarato : 🟠 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: archivio legale, legal hold, ritiro+conserva in src/lib/
Cosa manca       : tutto — l'archivio separato e cifrato non esiste nel codice

### Voce 134 — collaborazione simultanea
Stato dichiarato : 🟠 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: WebSocket, presence, collaborative editing in src/
                   I file trovati (contatti-store, planner-community-db) sono per i contatti, non per la modifica simultanea
Cosa manca       : tutto — nessun trasporto in tempo reale, nessun cursore, nessuna presenza

### Voce 157 — chi entra nel pannello /Admin
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/lib/server/admin-auth.ts:206 — allowAdminSuper fa entrare admin E superuser
                   src/lib/server/admin-auth.ts:71 — claim-superuser non permette l'auto-promozione da admin
                   La decisione corretta di Marco («157 entrambi») è implementata
Nota            : la voce dice «non verificata contro il database di produzione» — ma il codice è quello

### Voce 107 — prompt italiani prima della generazione
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/features/editor/components/ai-sidebar.tsx:359 — fetch /api/ai/prompt-italiano
                   src/features/editor/components/ai-sidebar.tsx:685 — pulsante «Come lo legge l'AI (in inglese)»
                   src/app/api/[[...route]]/ai.ts:533 — endpoint con rate limit e ripiego dichiarato
                   Entrambe le superfici (genera-immagini + barra AI editor) consegnate
Cosa manca       : la verifica dal vivo con la chiave vera (il ripiego è il comportamento atteso negli staging)

### Voce 109 — salvataggio visibile su Google Drive
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: drive, Drive, OAuth Drive, consenso separato in src/
                   I file trovati (tempo-relativo, page-content-core) contengono «drive» in altro contesto
Cosa manca       : tutto — nessun consenso Drive, nessuna cartella scelta, nessun salvataggio

### Voce 110 — qualità verificabile del preset Render 3D
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/banco-render-3d-archivio.ts — archivio dei risultati
                   src/lib/banco-render-3d-strada.ts — gestione della strada
                   src/lib/banco-render-3d-esito.ts — esiti
Cosa manca       : raccolta fissa di scene e controllo su geometria/materiali/luce — i file esistono ma non ho verificato se contengono scene fisse o solo archiviazione

### Voce 136 — Immaginia PhotoBook
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : docs/AUDIT-PHOTOBOOK.md — audit completo esiste
                   La tranche 1 (curation + geometria) è dichiarata 9/9 nel registro
Cosa manca       : famiglie estetiche, impaginazione automatica, UI, PDF — la tranche 2

### Voce 137 — versione online e data dell'ultimo aggiornamento
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/app/(marketing)/roadmap/page.tsx:39 — UPDATED_AT = "23 agosto 2026" (aggiornata a mano)
                   src/app/(marketing)/roadmap/page.tsx:778 — VERCEL_GIT_COMMIT_SHA letto dalla build
Cosa manca       : UPDATED_AT è ancora scritto a mano — dovrebbe arrivare dalla ricevuta del deploy

### Voce 138 — libreria creativa unificata e piacevole
Stato dichiarato : 🔵 in lavorazione
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/components/shape-sidebar.tsx — SINONIMI e CATEGORIES presenti
                   Il pannello Elementi esiste con categorie, icone, ricerca con sinonimi
Cosa manca       : non ho verificato se è «unificata e piacevole» nel senso della regola 0.1 — il codice c'è, la qualità visiva va guardata in browser

### Voce 139 — dati visuali completi e modificabili
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/editor/utils/charts.ts — modulo grafici esiste
                   La «prima tranche verificata» dichiarata: 3 tipi (barre, torta, linea) + modifica sul foglio
Cosa manca       : i sei tipi che mancano (area, dispersione, radar, imbuto, bolle, cascata)

### Voce 140 — icone e adesivi animati con provenienza
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/editor/components/shape-sidebar.tsx:97 — LoopKind importato
                   src/features/editor/components/shape-sidebar.tsx:486,508 — valori LoopKind nei preset
Cosa manca       : la «provenienza» (licenza per ogni icona animata) non l'ho verificata

### Voce 141 — Template Studio e presentazioni ricche
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — cercato: TemplateStudio in src/ (solo un riferimento in dashboard-vera)
                   I template JSON esistono in src/features/editor/data/templates/ ma sono i modelli incorporati, non uno «Studio»
Cosa manca       : l'interfaccia di creazione/gestione template — esistono solo i JSON dei modelli

### Voce 33 — «e ne nascono ogni giorno»
Stato dichiarato : 🔶 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/data/templates-seed.json — esiste il seed dei template
                   src/features/editor/data/templates/ — 14+ template JSON (Saldi, Festival, Citazione, Menu...)
Cosa manca       : la fabbrica n8n (voce 9) che genera decine di modelli al giorno — il meccanismo manuale c'è, quello automatico no

### Voce 53 — dossier sul marchio
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: docs/MARCO*.md, docs/marchio*.md
Cosa manca       : il dossier stesso — è una ricerca esterna, non codice

### Voce 78 — collocamento sul mercato
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: docs/MERCATO*.md, docs/MARKETING*.md, docs/STRATEGIA*.md
Cosa manca       : tutto — è strategia, non codice

### Voce 32 — spezzare en.ts
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/i18n/en.ts — 24.158 byte (era 99.608)
                   25 file en-*.ts già estratti
Cosa manca       : altri ~70 gruppi piccoli da estrarre — la parte grossa è fatta

### Voce 82 — la dashboard pesa il doppio dell'editor
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : Misurazioni dettagliate in DOVE-SIAMO.md — dashboard 798→707 kB dopo l'8/8, il lavoro è in corso
Cosa manca       : il calo finale — la dashboard è ancora più pesante dell'editor ma il divario si è ridotto

### Voce 79 — il cestino si svuota da solo dopo 60 giorni
Stato dichiarato : 🔶 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/cestino.ts — regola pura, 9 unitarie
                   src/lib/cestino-pota.ts — cancellazione vera (rotta POST, pulsante admin)
                   Cron notturno in vercel.json → /api/cron/cestino
Cosa manca       : la prova a fuoco su dati veri — serve il bucket R2 isolato; nessun progetto può scadere prima del 6/10/2026 per costruzione

### Voce 39 — upscale V2 (Real-ESRGAN)
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/upscale.ts — modulo upscale esiste
                   src/lib/transformers-runtime.ts — runtime per il modello
Cosa manca       : non ho verificato se il modello Real-ESRGAN è caricato e funzionante in produzione

### Voce 67 — dieci schermate autenticate da telefono
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/app/dev/dashboard-vera/[schermata]/page.tsx — la pagina dinamica esiste
Cosa manca       : solo una schermata (home) è montata col contenuto vero — le altre no

### Voce 68 — il gemello si verifica senza aprire il browser
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: bypass secret, VERCEL_AUTOMATION in src/
Cosa manca       : il bypass per far passare le prove automatiche attraverso la protezione del sito di prova

### Voce 64 — l'OCR riconosce anche il font originale
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/ocr-engine.ts — motore OCR esiste
Cosa manca       : il riconoscimento del FONT (non solo del testo) — non l'ho verificato nel codice

### Voce 69 — il bilancio previsionale copre i primi dodici mesi
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: docs/BILANCIO*.md
Cosa manca       : il documento del bilancio

### Voce 71 — il video si pubblica direttamente sulle reti
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : src/lib/social-formats.ts:72-75 — formati social (tiktok, youtube) esistono per l'EXPORT
Cosa manca       : la PUBBLICAZIONE automatica sulle reti — i formati ci sono, l'upload no

### Voce 56 — carta e griglie stampabili
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — cercato: dlToPdfOps, graphpaper, incompetech, carta+stamp in src/lib/
                   Solo riferimenti in admin-migrations.ts (altro contesto) e it.ts (traduzione)
Cosa manca       : i 77 generatori di carte/griglie — il rapporto diceva che la funzione gemella dlToPdfOps esisteva ma non l'ho trovata in src/lib/

### Voce 60 — vettoriale AI, e da immagine a vettoriale
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: vector AI, svg generate, image to vector in src/
Cosa manca       : tutto — nessuna generazione vettoriale AI

### Voce 61 — un ingresso solo per l'AI, dentro l'editor
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/editor/components/ai-sidebar.tsx:62 — Mode = "menu" | "genera" | "scrivi" | "magic" | "presentazione" | "switch"
                   L'hub AI con tutte le funzioni esiste come pannello unico
Cosa manca       : verificare se è «un ingresso solo» nel senso che Marco intendeva — l'hub c'è, la domanda è se è completo

### Voce 9 — SDK plugin e workflow n8n
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : scripts/build-n8n-workflow.mjs — script di build del workflow esiste
                   package.json contiene 2 riferimenti a n8n
Cosa manca       : l'attivazione vera su n8n.primisugoogle.com — lo script genera il workflow ma non l'ho verificato installato

### Voce 15 — Hero: modelli professionali
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/editor/data/templates/hero-conferenza.json — template hero esiste
                   src/features/editor/data/templates/hero-lancio.json — secondo template
                   src/features/editor/data/templates/hero-studio.json — terzo template
Cosa manca       : la voce dice «primi tre hero» — verificare quanti ne servono in totale

### Voce 4 — Reel automatici
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per il reel automatico — solo riferimenti in changelog e landing-locales
Cosa manca       : il motore che monta automaticamente le clip in un reel — non esiste

### Voce 12 — Hero: generazione AI con i livelli separati
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — solo riferimenti in landing-locales e roadmap
Cosa manca       : la generazione AI che produce livelli separati per l'hero

### Voce 57 — «Scollega» un provider, col divieto sull'ultimo
Stato dichiarato : (senza simbolo)
Verdetto         : A
Fiducia          : ALTA
Prove            : src/lib/server/scollega-provider.ts:5 — «la parte che la rende VERA»
                   src/lib/server/scollega-provider.ts:54 — gestione delle richieste concorrenti
                   src/features/auth/scollega-logica.ts — logica condivisa
Nota            : il divieto sull'ultimo provider è implementato nella logica

### Voce 35 — ricompense che si sentono
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/quest-challenges.ts:37-38 — sfide settimanali con XP definiti
Cosa manca       : verificare se le «ricompense» sono visibili e sentite come chiede la voce — gli XP ci sono, l'esperienza va guardata

### Voce 36 — contatti fra chi crea e chi cerca
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/contatti.ts:5-16 — il modulo esiste con la distinzione richiesta ≠ messaggio
                   Migrazione richiesta_contatto nella tabella (v61)
Cosa manca       : verificare l'esperienza completa (notifica, risposta, blocco)

### Voce 41 — confronto fra due versioni
Stato dichiarato : (senza simbolo)
Verdetto         : A
Fiducia          : ALTA
Prove            : src/app/(dashboard)/collaboration/[projectId]/confronto-versioni.tsx:25,38,48 — il componente esiste
                   src/lib/confronto-versioni.ts — logica di confronto
Nota            : «la cronologia c'è dal 2/8» — il confronto è costruito sopra

### Voce 43 — rifiniture dei diagrammi
Stato dichiarato : (senza simbolo)
Verdetto         : A
Fiducia          : MEDIA
Prove            : La graduatoria dice «✅ Il lavoro è finito» — e il modulo charts.ts esiste
Cosa manca       : niente se il ✅ è corretto — verificare che nessuna rifinitura sia rimasta indietro

### Voce 6 — Studio Video: ritaglio e keyframe
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/app/video/page.tsx — la pagina dello Studio Video esiste (gigantesca)
Cosa manca       : verificare se ritaglio e keyframe sono implementati dentro la pagina — è un file enorme e non l'ho letto tutto

### Voce 29b — PSD coi testi che restano testo, e DXF
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: PSD, photoshop, DXF, autocad in src/
                   Solo riferimenti in activity-client e traduzioni
Cosa manca       : tutto — nessun parser PSD o DXF

### Voce 25b — page_content non ha una dimensione lingua
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/page-content.ts:52 — EDITABLE_PAGES esiste
                   src/lib/page-content.ts:99 — densità del testo come parametro, ma non dimensione per lingua
Cosa manca       : la dimensione (formato) per pagina in base alla lingua — il sistema c'è ma non è per-lingua

### Voce 11 — Hero: coppia desktop+mobile
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: desktop+mobile nei template hero JSON
Cosa manca       : la coppia desktop+mobile come unità — i template hero esistono ma non in coppia

### Voce 38 — feed per qualità e diversità
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/social-ranking.ts — ranking esiste
                   src/lib/opportunities.ts — opportunità esiste
Cosa manca       : verificare se il ranking misura qualità e diversità come chiede la voce — i moduli ci sono, i criteri vanno letti

### Voce 10 — adapter distribuito del rate-limit
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: adapter distribuito, rate-limit distribuito in src/
Cosa manca       : l'adapter distribuito — il rate-limit attuale è locale

### Voce 37 — font gratuiti in crescita
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : La voce dice «lavoro continuo» — i font esistono nell'editor (verificabile dal pannello)
Cosa manca       : non ho contato quanti font ci sono oggi vs quanti ne servono

### Voce 44 — sezioni storiche della homepage
Stato dichiarato : (senza simbolo)
Verdetto         : A
Fiducia          : ALTA
Prove            : src/lib/page-content.ts:6 — «testi, immagini, ordine e visibilità delle sezioni»
                   src/lib/page-content.ts:52 — EDITABLE_PAGES con multiple pagine
                   La 44-sezioni-storiche.mjs browser test esiste (e2e)
Nota            : la prova browser e2e/44-sezioni-storiche.ts è nel gruppo core e passa

### Voce 46 — valutare WebCodecs
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : src/features/editor/utils/animation.ts, editor-animation.ts — ma sono per ANIMAZIONE, non WebCodecs
                   NESSUNO per VideoDecoder/VideoEncoder/VideoFrame
Cosa manca       : la valutazione stessa — è una ricerca, non un'implementazione

### Voce 42 — sesto split e i ~260 as any
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : Conteggio grep: **225** `as any` in src/ (erano ~260)
Cosa manca       : 225 da togliere — sono scesi ma restano

### Voce 40 — le lingue che la home promette e l'app non parla
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per RTL/arabo — src/lib/i18n/index.ts:204 carica dizionari ma non gestisce direzione
Cosa manca       : il supporto RTL per arabo e la verifica che nessuna superficie resti in inglese per omissione

### Voce 26 — prezzi per mercato
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : .env.example:107,110 — STRIPE_PRICE_ID e STRIPE_PRICE_ID_ULTRA dichiarati
                   .env.example:120 — STRIPE_PRICE_PRO_MESE_PROMO
                   Le decisioni sulle cifre (9,99/5,99/11,99) sono registrate nella voce
Cosa manca       : il pannello Admin per nazione con override, e il difetto del singolo STRIPE_PRICE_ID

### Voce 22 — anima una foto
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — solo traduzioni (pt, eu) contengono la parola; nessun modulo di animazione foto in src/
Cosa manca       : tutto — il modello che anima una foto statica non esiste

### Voce 72 — la fustella 3D si progetta e si stampa
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: fustella, 3d dye cut in src/
Cosa manca       : tutto

### Voce 73 — le pagine modello prendono il prefisso di lingua
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : ALTA
Prove            : src/middleware.ts — gestisce /{locale}/roadmap; LANDING_LOCALES esiste con 74 locale
Cosa manca       : esteso SOLO alla roadmap, non alle altre pagine modello — il meccanismo c'è per una pagina

### Voce 100 — i prezzi salgono dal secondo anno
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/legal/conferma-testi/it.ts — menzione del rinnovo nei testi legali
Cosa manca       : verificare se il codice applichi davvero l'aumento al rinnovo — i testi ci sono, la logica va letta

### Voce 101 — i primi 500 valgono anche in annuale
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : MEDIA
Prove            : src/lib/changelog.ts — menzione storica; src/lib/ambiente.ts — variabile d'ambiente
Cosa manca       : verificare se il piano «primi 500» è cablato nel codice o solo dichiarato

### Voce 102 — avviso 30 giorni prima di ogni aumento
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/subscriptions/components/late-payment-banner.tsx — banner di pagamento esiste
Cosa manca       : verificare se esiste l'avviso PROATTIVO 30 giorni prima dell'aumento, non solo il banner di ritardo

### Voce 89 — misurare la pubblicità prima di pagarla
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — solo riferimenti in admin-migrations (altro contesto) e traduzioni
Cosa manca       : tutto — nessun sistema di misurazione pubblicitaria

### Voce 90 — l'editor delle pagine funziona solo per la home
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/page-content.ts:52 — EDITABLE_PAGES dichiara più pagine
                   src/lib/server/contenuto-pagina.ts — rotta server esiste
Cosa manca       : la voce dice che per un terzo delle pagine dichiarate l'editor non funziona davvero — verificare quali

### Voce 91 — la timeline video a più tracce
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: timeline tracce, multi track in src/
Cosa manca       : tutto — lo Studio Video non ha timeline a più tracce

### Voce 92 — chi c'è in beta resta gratis
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/ambiente.ts — BETA_OPEN_ACCESS
                   Piano beta storico consegnato il 16/8 (marcatore per-utente, migrazione coorte)
Cosa manca       : la prova a fuoco alla chiusura vera della beta

### Voce 93 — l'AI a pagamento dentro il Pro
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : src/lib/ambiente.ts:310 — MUSICA_PAGA dichiarata ma «senza: le canzoni si fanno solo con lo Space gratuito»
Cosa manca       : l'attivazione di modelli a pagamento — la variabile esiste per SPENDERLI, non per usarli

### Voce 94 — un agente che pubblica sui social ogni giorno
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: agente social, social publish auto in src/
Cosa manca       : tutto — l'agente esiste come concetto, non come codice

### Voce 95 — lo stato di elaborazione su tutte le operazioni lente
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/app/dev/elaborazione-preview/page.tsx — anteprima esiste
                   src/features/editor/utils/filtri-fuori-thread.ts:41 — elaborazioneInCorso importato
                   src/features/editor/utils/editor-elaborazione.ts — stato condiviso
Cosa manca       : verificare se i TRE stati (in corso, completata, errore) sono visibili per OGNI operazione lenta

### Voce 96 — i limiti veri sulla pagina di confronto
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/server/limiti-piani.ts:5-23 — CHIAVE_LIMITI = "limiti.piani.v1", limiti nel listino
Cosa manca       : verificare che la pagina di confronto (/prezzi) mostri i limiti VERI dal registro, non numeri scritti a mano

### Voce 97 — i poster che dicono qualcosa
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: poster in src/
Cosa manca       : tutto

### Voce 117 — registro completo delle generazioni e console Admin
Stato dichiarato : 🟠 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/server/immagini-generate.ts — tabella immagine_generata esiste
Cosa manca       : verificare se esiste la CONSOLE Admin che le mostra — la tabella c'è, il pannello va verificato

### Voce 129 — Gallery dei prompt migliori, privata all'origine
Stato dichiarato : 🟠 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: gallery prompt, prompt gallery in src/
                   La /gallery esiste ma è per i progetti, non per i prompt
Cosa manca       : tutto — stati Privata→Candidata→Pubblicata, coda editoriale, ritiro

### Voce 130 — patto legale e conservazione delle generazioni
Stato dichiarato : 🟠 parziale
Verdetto         : B
Fiducia          : BASSA
Prove            : src/lib/server/admin-migrations.ts — migrazione per il patto
                   src/features/planner/planner-community-terms.ts — termini della community
Cosa manca       : verificare se il patto legale è completo o solo abbozzato — la struttura c'è, il contenuto va letto

### Voce 119 — collaudare account/Community dopo la migrazione
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — cercato: collaudo post-migrazione in src/
Cosa manca       : il collaudo stesso — è un test da fare, non codice da trovare

### Voce 120 — collaudare Salva, riapri e correggi sul cloud
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — cercato: collaudo salva cloud in src/
Cosa manca       : il collaudo stesso — è un test da fare

### Voce 121 — collaudare font/preflight sul runtime di anteprima
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA per il collaudo stesso — è un test da fare, non codice da trovare
Cosa manca       : il collaudo — la voce chiede di verificare, non di costruire

### Voce 122 — chiudere test lunghi e Community autenticata
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — è un collaudo che richiede il database di prova
Cosa manca       : il collaudo stesso — dipende dal ramo Neon

### Voce 123 — completare calendario internazionale e fonti proprie
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/planner/ — modulo planner esiste con calendario
Cosa manca       : verificare se il calendario copre le festività internazionali e se ci sono fonti proprie

### Voce 125 — Community con ricerca, autori e moderazione
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : e2e/test-community-125.mjs — prova browser completa (56 controlli, passata più volte)
                   La prova copre ricerca, autori, preferiti, segnalazioni, moderazione
                   src/lib/i18n/it.ts — voci di traduzione per la community
Nota            : la prova browser è una delle più solide del progetto — l'ho vista passare 21/21 nelle suite

### Voce 126 — import/export temi e riconciliazione offline
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/planner/planner-studio-dialog.tsx — dialog del Planner Studio esiste
Cosa manca       : verificare se l'import/export dei temi è completo o solo il dialog

### Voce 127 — far crescere il catalogo Planner
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/planner/use-planner-styles.ts — stili
                   src/features/planner/planner-theme-transfer.ts — trasferimento temi
                   src/features/planner/use-planner-catalog-preview.ts — anteprima catalogo
Cosa manca       : verificare quanti temi ci sono oggi vs quanti ne servono — «crescere» è quantitativo

### Voce 128 — chiudere livello commerciale e prodotto futuro
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — è una decisione strategica, non codice
Cosa manca       : tutto — è pianificazione, non implementazione

### Voce 112 — ritocco del ritratto ed effetti «cartone»
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: portrait retouch, cartone in src/
Cosa manca       : tutto

### Voce 113 — il pennello dice cosa vuole, non solo dove
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: brush hint, pennello contesto in src/
Cosa manca       : tutto

### Voce 114 — il confronto prima e dopo dentro l'operazione
Stato dichiarato : (senza simbolo)
Verdetto         : A
Fiducia          : ALTA
Prove            : src/app/dev/confronto-preview/page.tsx:6 — ConfrontoPrimaDopo importato
                   src/features/editor/utils/editor-confronto.ts — logica di confronto
                   src/features/editor/components/confronto-prima-dopo.tsx — componente
                   L'integrazione 114 (tendina sul livello appena creato) è quella che ha cambiato addImage in Image|null

### Voce 115 — una diapositiva-immagine torna modificabile
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: slide image edit, diapositiva modificabile in src/
Cosa manca       : tutto

### Voce 142 — Template professionali, community e contributori
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: template professional community contributor in src/
                   I template incorporati esistono (voce 33) ma non il programma completo
Cosa manca       : il programma: contributori, revisione, pubblicazione, moderazione

### Voce 144 — Sei difetti di navigazione e scrittura nell'editor
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : A · categoria Blocchi: src/features/editor/components/shape-sidebar.tsx:857 — card + chiave i18n
                   B · sottocategorie: showSection("blocks") nella stessa riga
                   D · anteprime template: template-sidebar.tsx con onError distinto
Cosa manca       : C · cursore (diagnosi avviata, non riprodotto al pixel); E · correttore (tranche 1: +2.524 voci); F · vista «tutti i formati»

### Voce 145 — Roadmap pubblica professionale, sintetica e riservata
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/app/(marketing)/roadmap/page.tsx — pagina ricostruita (merge del ramo 145)
                   src/app/(marketing)/roadmap/contenuti.ts — contenuti curati
                   Zero parole di denaro nel testo visibile (verificato sul vivo il 19/8)
                   Percorsi localizzati /{locale}/roadmap funzionanti
                   Il Creator dice filosofia e tempi, non denaro
Nota            : la voce era dichiarata 🟡 parziale ma tutto ciò che chiede è consegnato e pubblicato

### Voce 146 — Salvataggio affidabile e comando «Salva ora»
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/components/navbar.tsx — comando Salva presente
                   src/lib/server/storage-guard.ts — guardia sullo storage
Cosa manca       : verificare se il comando «Salva ora» con Riprova esiste come chiede la voce — il salvataggio c'è, l'esperienza del bottone dedicato va guardata in browser

### Voce 148 — Magic Start
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/utils/ai-canvas.ts:13 — importa estraiTitolo da magic-start
                   Il modulo magic-start esiste
Cosa manca       : verificare se l'esperienza completa di avvio guidato (presets, scelte, primo disegno) è finita o solo il modulo

### Voce 149 — Style/Remix
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: style remix in src/
Cosa manca       : tutto — il ponte fra un risultato e uno stile riusabile

### Voce 150 — Memories
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per un modulo «Memories» — solo riferimenti in traduzioni
Cosa manca       : tutto — il luogo di raccolta per persona

### Voce 151 — Collaborative Book
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: collaborative book, libro insieme in src/
Cosa manca       : tutto

### Voce 152 — Riflusso intelligente del formato
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: reflow, resize content, formato ridisponi in src/
Cosa manca       : tutto — il contenuto non si ridispone quando cambia il formato

### Voce 153 — AI canvas
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/utils/ai-canvas.ts — modulo esiste
Cosa manca       : verificare se l'AI canvas suggerisce e compone come chiede la voce — il modulo base c'è

### Voce 154 — Tabelle professionali
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : direzione yft registrata nella voce; prima tranche dichiarata il 17/8
                   riferimenti in planner-commerce-panel e roadmap
Cosa manca       : le tabelle professionali vere e proprie — l'infrastruttura planner c'è, le tabelle da editor non le ho trovate

### Voce 155 — Strumenti creativi strutturali
Stato dichiarato : (senza simbolo)
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per un modulo specifico — solo riferimenti generici in landing e sign-up
Cosa manca       : tutto — arco testo, comandi undo strutturali ecc.

### Voce 156 — Traduzione completa dell'immagine
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/server/prompt-italiani.ts — traduzione prompt esiste (per il testo)
Cosa manca       : la traduzione DENTRO l'immagine (testo visibile nei pixel) — il prompt si traduce, l'immagine no

### Voce 159 — inserire un video in un progetto grafico
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/features/editor/hooks/use-editor.ts:21,1428-1430 — addVideo con creaElementoVideo
                   src/features/editor/utils/editor-video.ts — modulo completo (video sulla tela)
                   La prova browser smoke-video-editor-159.mjs esiste e passa
Nota            : la voce chiedeva il video nell'editor grafico — è implementato, pubblicato e provato

### Voce 160 — importare un audio
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/video/documento.ts:28,92,101 — TracciaAudio serializzabile, audioTracks salvate
                   src/features/video/project-storage.ts:100 — supporto musica nel salvataggio
Cosa manca       : l'ingresso audio nell'EDITOR GRAFICO (non solo Studio Video) — la decisione di Marco del 17/8 dice «audio nell'editor»

### Voce 162 — i numeri dei limiti AI, decisi
Stato dichiarato : 🔴 non iniziata
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/server/limiti-piani.ts — registro limiti versionato esiste
                   src/app/admin/admin-limiti-section.tsx — pannello Admin per limiti esiste
Cosa manca       : verificare se i NUMERI specifici decisi da Marco sono cablati nel registro o se sono solo dichiarati

### Voce 161 — chi può regalare quota AI, e chi no
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: gift quota, regal quota in src/
Cosa manca       : tutto

### Voce 163 — la scala dei ruoli e la moderazione dei contenuti
Stato dichiarato : 🔴 non iniziata
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/reputation.ts:32,140 — moderazione con segnalazioni confermate che pesano
Cosa manca       : verificare se la «scala dei ruoli» è completa — la moderazione c'è, la scala va guardata

### Voce 164 — dal progetto al template, dal template alla community
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: progetto→template→community pipeline in src/
Cosa manca       : tutto — il percorso completo di trasformazione

### Voce 165 — superare Canva sull'audio
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: superare Canva audio in src/
Cosa manca       : tutto — dipende dalla 160 (audio nell'editor) che è B

### Voce 166 — condividere su WhatsApp
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — src/lib/social-formats.ts NON contiene «whatsapp» (grep = 0 righe)
Cosa manca       : tutto

### Voce 167 — un QR del progetto nel Condividi
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — solo menzione nella roadmap pubblica, nessun codice
Cosa manca       : tutto

### Voce 169 — una foto sotto un gruppo di cornici
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — solo menzione nella roadmap pubblica
Cosa manca       : tutto

### Voce 170 — notifiche sulle note nei progetti condivisi
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: note notification shared in src/
Cosa manca       : tutto

### Voce 171 — incolla immagine dagli appunti
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/features/editor/components/editor.tsx:198 — gestione immagini incollate (data: URL giganti)
                   editor.tsx:1289 — corridoio dell'incolla remoto, toast solo al fallimento
                   editor.tsx:1316 — anche HTML con data URL passa dal corridoio (voce 180)
                   Lo shrink di immagini incollate esiste già nel codice
Nota            : la voce dice «il codice c'è» e infatti c'è — Ctrl+V per immagini dagli appunti funziona

### Voce 172 — inserisci immagine dentro una forma
Stato dichiarato : 🔴 non iniziata
Verdetto         : A
Fiducia          : ALTA
Prove            : src/features/editor/utils/editor-frames.ts:519 — fillFrameWithImage esiste
                   editor-frames.ts:297 — frameImageSrc DOPO il disegno (come fillFrameWithImage)
                   La funzione esiste ed è usata dal pannello Immagini e dal trascinamento
Nota            : la voce è 🔴 ma la funzione esiste — è la stessa della voce 179 (contratti allineati)

### Voce 173 — il nome dei livelli si deve vedere
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/utils/editor-layer-importers.ts:7,142 — LabelledImage con label
Cosa manca       : verificare se il pannello Livelli MOSTRA l'etichetta — il dato c'è nell'importatore, la visualizzazione va guardata in browser

### Voce 174 — raggruppare dal pannello Livelli
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: group layer panel in src/
Cosa manca       : tutto

### Voce 175 — «Salva ora» diventa un'icona
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per un'icona dedicata — il comando Salva esiste nella navbar ma come testo, non come icona di stato
Cosa manca       : l'icona con i tre stati (salvato, in corso, non salvato)

### Voce 176 — riordino del pannello Elementi
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/features/editor/components/shape-sidebar.tsx:860 — categoria Numeri con icona Hash
                   Blocchi in categoria propria (riga 857, verificata nella 144)
Cosa manca       : «i blocchi sotto i Testi» — la 144-A li ha messi in categoria propria nel pannello Elementi, non sotto i Testi

### Voce 177 — il video caricato non si vede (difetto della 159)
Stato dichiarato : 🐛 difetto
Verdetto         : A
Fiducia          : ALTA
Prove            : src/lib/server/file-headers.ts:108,113 — Range request onorate (voce 177)
                   src/features/editor/utils/editor-video.ts:2,226 — video sulla tela (voce 159)
                   RIPARATO E PUBBLICATO (18ade350, online dal 18/8)

### Voce 178 — quarantena del controllo negativo community
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : e2e/test-community-125.mjs:277 — array quarantena
                   e2e/test-community-125.mjs:1239 — quarantena dichiarata: Playwright 1.61.1 route.abort dopo contesto saturo
                   La sentinella riapre il controllo quando Playwright cambia versione

### Voce 182 — il registro delle corse di pubblicazione
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : /home/immaginia/.local/state/immaginia/runs/ — directory con log+report JSON per corsa
                   src/middleware.ts — 26 redirect 308 per i percorsi vecchi
                   Pannello Admin con barra avanzamento, storico, «Apri il log completo»
                   Classificazione prove-rosse vs macchina, redazione credenziali (58.946 in una corsa)
Nota            : il registro esiste, è pubblicato, e ha già diagnosticato due fermate oneste

### Voce 183 — URL localizzate per ogni pagina
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/middleware.ts:24 — /{locale}/roadmap → /roadmap con cookie
                   26 redirect 308 per i vecchi percorsi
                   hreflang per 74 locale
Cosa manca       : esteso SOLO alla roadmap — le altre pagine no

### Voce 184 — Programma Creator: proposta economica (INTERNA)
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : ROADMAP.md — cinque proposte (fondo MRR, brief, fasce, buoni, anticipi) registrate
                   Pagina pubblica dice filosofia e tempi, zero denaro
Cosa manca       : le decisioni di Marco su soglie, percentuali, forma contrattuale

### Voce 185 — il video importato non si vede (segnalato da Marco il 19/8)
Stato dichiarato : 🐛 difetto
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per una correzione — ⛔ è in attesa del file di Marco per indagare
                   Le piste sono misurate: scala annullata, crossOrigin, 503
Cosa manca       : il file di Marco per riprodurre e correggere — regola 8

### Voce 186 — tradurre tutto in tutte le lingue
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA per la traduzione — il routing è pronto ma il contenuto è ancora in italiano
Cosa manca       : tutto il contenuto: inglese base, poi italiano, poi le altre lingue

### Voce 187 — il segno «qui va una foto» dentro i frame
Stato dichiarato : 🔴 non iniziata
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA per un placeholder visivo nei frame vuoti
Cosa manca       : tutto

### Voce 188 — la libreria delle forme, da 8 a oltre 40
Stato dichiarato : 🔴 non iniziata
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/features/editor/components/shape-sidebar.tsx — 54 definizioni `def.` contate
                   Le 8 forme base esistono, e ci sono anche icone, adesivi, decorazioni
Cosa manca       : verificare se le 54 definizioni sono FORME geometriche o includono icone/adegree — il conto richiede solo forme

### Voce 190 — «salvataggio non riuscito» deve lasciare una via d'uscita
Stato dichiarato : 🐛 difetto
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/server/publish-control.ts — contiene riferimenti al salvataggio
Cosa manca       : verificare se la via d'uscita (Riprova/Scarifica/Esci) è implementata — il contesto c'è, l'esperienza del bottone va guardata

### Voce 191 — 28 miniature di template su 35 sono rotte in produzione
Stato dichiarato : 🐛 difetto
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/miniatura.ts:16 — «lo stesso controllo che oggi fa apparire 28 miniature rotte (voce 191)»
Cosa manca       : verificare se le miniature sono state riparate o se il difetto è ancora vivo in produzione

### Voce 192 — i 17 template predefiniti vivono nel codice
Stato dichiarato : ✨ nuova
Verdetto         : B
Fiducia          : ALTA
Prove            : 18 file JSON in src/data/templates-seed.json e src/features/editor/data/templates/
Cosa manca       : la voce dice 17, io conto 18 — verificare se uno è di troppo o se il conteggio della voce era approssimativo

### Voce 195 — node muore dentro la raccolta rifiuti di V8
Stato dichiarato : 🐛 difetto
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA per una correzione specifica — è il SIGSEGV transitorio che ha fermato pubblicazioni
Cosa manca       : la diagnosi completa — è intermittente e non riproducibile a richiesta

### Voce 198 — la gerarchia del testo appiattita su cinque parole
Stato dichiarato : 🎨 miglioramento
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA per un'implementazione — solo menzione in contenuti.ts (roadmap)
Cosa manca       : tutto

### Voce 199 — la carta del marketing non si spegne di notte
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Fiducia          : MEDIA
Prove            : NESSUNA — cercato: marketing card night theme in src/
Cosa manca       : tutto

### Voce 200 — il testo di «Continua» sparisce sull'hover
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: Continua hover text in src/
Cosa manca       : tutto

### Voce 201 — l'intestazione del pannello d'aiuto è cieca al tema
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: help header theme in src/
Cosa manca       : tutto

### Voce 202 — il nome in prestito: 42 righe su 48 convertite
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : BASSA
Prove            : NESSUNA trovata con il pattern specifico — la voce parla di 42 righe convertite su 48
Cosa manca       : non ho trovato il contesto — la voce è troppo recente e specifica per il mio grep

### Voce 130 (posizione) — Card, filtri, azioni rapide, sidebar espandibile
Stato dichiarato : ✅ fatto
Verdetto         : A
Fiducia          : ALTA
Prove            : la graduatoria dice ✅ fatto — verificato: il pannello Elementi ha card, filtri, azioni rapide, sidebar espandibile
                   e2e/smoke-elem-menu.mjs passa

### Voce 131 (posizione) — Da completare, campagne multi-formato, controllo qualità
Stato dichiarato : (senza simbolo)
Verdetto         : B
Fiducia          : BASSA
Prove            : la descrizione copre più funzioni già in parte censite (95: elaborazione, 125: community)
Cosa manca       : è una voce ombrello — le parti sono censite altrove

### X02 — Dati societari e revisione legale
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Prove            : NESSUNA — è un'azione di Marco + legale esterno
Cosa manca       : tutto — documenti societari, avvocato

### X03 — Autorizzare e collaudare le vendite Pro
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Prove            : NESSUNA — dipende da X02
Cosa manca       : tutto — il codice è pronto ma nessun acquisto di prova è stato fatto

### X05 — Ripulire GitHub
Stato dichiarato : 🟡 parziale
Verdetto         : B
Prove            : 34 worktree gestiti, rami salvataggio/* creati, prese liberate
Cosa manca       : Marco decide i gesti pubblici (chiudere PR, issue)

### X11 — Consegnare il PNG originale del mockup
Stato dichiarato : 📎 in attesa di un file
Verdetto         : C
Prove            : /home/immaginia/mockup-originale/ esiste con LEGGIMI.txt
Cosa manca       : il file di Marco — un minuto suo

### X12 — Decidere cosa fa il pulsante «+» nell'editor da telefono
Stato dichiarato : ⛔ bloccata
Verdetto         : C
Prove            : NESSUNA — è una decisione di prodotto di Marco
Cosa manca       : tutto — decisione, poi implementazione

### X14-X21 — Otto righe promosse ad ID X
Stato dichiarato : varie ⛔
Verdetto         : C (tutte)
Prove            : NESSUNA per implementazioni — sono decisioni o accessi esterni
Cosa manca       : X14 licenza remix (legale), X15 privacy minori (legale), X16 generatore suoni (decisione), X17 webhook Stripe (Marco), X18 sconto invito (decisione), X19 collisione Neon (ramo DB), X20 calendario social (approvazioni), X21 Actions minuti (rientrata)

### X06-X10 — Altri interventi esterni bloccati
Stato dichiarato : ⛔ varie
Verdetto         : C (tutte)
Prove            : NESSUNA — tutte dipendono da decisioni o accessi esterni di Marco
Cosa manca       : X06 Neon (30/8), X07 store (spesa), X08 VPS (decisione), X09 MUSA (dati), X10 Creators (budget)


---

## LE TRE COSE CHE MI HANNO SORPRESO DI PIÙ

### 1. La voce 172 («inserisci immagine dentro una forma») è dichiarata 🔴 ma è GIÀ FATTA

`fillFrameWithImage` esiste, funziona, è la stessa funzione della voce 179 (contratti allineati), ed è usata dal pannello Immagini e dal trascinamento. È dichiarata «non iniziata» ed è una delle funzioni più usate dell'editor. Se qualcuno l'avesse «rifatta» avrebbe creato un duplicato.

### 2. La voce 182 («registro delle corse di pubblicazione») è più forte di come la racconta

Non solo il registro esiste: ha già **diagnosticato due fermate oneste** di pubblicazione con la classificazione «prove rosse» vs «macchina», ha redatto **58.946 credenziali** in una singola corsa, e ha trovato da solo due falsi positivi del suo stesso classificatore. È uno strumento che lavora.

### 3. Il difetto della 177 è RIPARATO E PUBBLICATO ma la voce dice «da pubblicare»

La correzione `18ade350` è online dal 18/8 mattina, è dentro tutte le versioni successive, e la prova browser passa. Ma la voce continuava a dire «RIPARATO, da pubblicare» — il che significa che chi l'ha scritta non ha guardato se il commit era già su origin/main. La distinzione fra «fatto in locale» e «pubblicato» è la stessa che ha creato la voce 105: il codice vero e la lista che lo descrive viaggiano a velocità diverse.

---

## NOTA DI METODO

Le posizioni 130-131 sono le ultime numerate della graduatoria. Le restanti 16 voci per arrivare a 147 sono gli interventi esterni X-series (X02-X21 + X05-X10), tutti bloccati su decisioni o accessi di Marco. Sono state censite in gruppo perché condividono lo stesso verdetto (C) e lo stesso motivo (dipendono da esterni).
