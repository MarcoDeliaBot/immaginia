// ─────────────────────────────────────────────────────────────────────────────
// LE SUITE DEL BROWSER, IN UN POSTO SOLO (30/7 — «CI in job paralleli»).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Fino a ieri l'elenco delle suite stava scritto **due volte**: dentro
// `.github/workflows/quality.yml` e dentro `scripts/staging.mjs`. Finché erano
// due liste sequenziali identiche il rischio era sopportabile; spezzando la CI
// in job paralleli diventerebbe una macchina per perdere pezzi — basta
// aggiungere una suite a una delle due e nessuno se ne accorge, perché una
// suite che non gira non fallisce.
//
// Qui c'è **l'unica** definizione. `staging.mjs` la legge e le esegue tutte in
// fila (come sempre); la CI legge i nomi dei gruppi e ne dà uno per job. E un
// controllo automatico verifica che i gruppi coprano esattamente le suite che
// esistono: vedi `scripts/check-suite-groups.mjs`.
//
// ── COME SONO STATI DIVISI I GRUPPI ──
// Non a caso e non in ordine alfabetico: **per durata misurata**, dai tempi di
// una corsa vera di `npm run staging`. `social`, `core`, `editor-color` e
// `smoke` sono le quattro grosse e stanno in gruppi diversi; le piccole si
// distribuiscono intorno per pareggiare. Il tempo della CI è quello del gruppo
// più lento, quindi un gruppo sbilanciato annulla metà del guadagno.
//
// ── QUELLO CHE NON CAMBIA ──
// Ogni job monta il proprio server sulla porta 3000: le suite non condividono
// stato fra loro (mockano le API con `page.route`), quindi separarle è sicuro.
// Ciò che NON si può separare è una suite in due: `e2e/run.mjs` gestisce già
// il parallelismo interno e i ritentativi.
// ─────────────────────────────────────────────────────────────────────────────

/** Un gruppo = un job della CI. Le suite dentro girano in fila. */
export const GRUPPI_SUITE = {
  // La più lunga da sola: trenta file, fra cui mobile-recovery (100 controlli).
  social: ["test:e2e:social"],

  // `core` sono le diciannove prove recuperate il 27/7 più i video; `product` e
  // `a11y` sono corte e le stanno dietro senza allungare il gruppo.
  // ⚠️ `contrasto` sta QUI, accanto ad `a11y`, per due motivi. Il primo è la
  // durata: **sei secondi** misurati, cioè non sposta il gruppo più lento, che
  // è quello che decide il tempo di tutta la CI. Il secondo è la parentela —
  // guarda le stesse pagine di `a11y` e copre i punti ciechi del suo audit, e
  // quando una delle due diventa rossa si va a leggere anche l'altra.
  // Le due del Planner stanno qui per parentela: `planner-mobile` guarda le
  // stesse cose di `a11y` (assi di Axe) su due viewport estremi, e
  // `planner-calendar` e' un file solo. ⚠️ La loro durata NON e' stata
  // misurata su una corsa vera: se questo gruppo diventa il piu' lento, il
  // posto giusto e' quello che pareggia i tempi, non questo commento.
  core: [
    "test:e2e:core",
    "test:e2e:product",
    "test:e2e:a11y",
    "test:e2e:contrasto",
    "test:e2e:planner-calendar",
    "test:e2e:planner-mobile",
    // La terza del Planner, per la stessa parentela delle due qui sopra: apre
    // il dialogo dello Studio dalla Dashboard e guarda la galleria della
    // Community. ⚠️ La durata NON e' stata misurata su una corsa vera: se
    // questo gruppo diventasse il piu' lento, il posto giusto e' quello che
    // pareggia i tempi, non questo.
    "test:e2e:community",
    // La ricevuta di deploy (voce 137): tre pagine, sola lettura del footer.
    // Sta qui per parentela con contrasto/a11y: guarda le stesse pagine
    // pubbliche, e se un giorno diventasse rossa insieme a quelle si va a
    // leggere prima il telaio condiviso.
    "test:e2e:ricevuta",
    // L'anteprima del prompt interpretato (voce 107): una pagina, due
    // passaggi, API sostituita. Leggera per costruzione: guarda la stessa
    // pagina della generazione e non genera niente.
    "test:e2e:prompt-italiano",
    // Nessuna chiave di traduzione a schermo (23/8). Sta QUI per parentela con
    // `contrasto` e `a11y`: e' la terza sonda che LEGGE una pagina resa invece
    // di guidarla, e apre due delle stesse superfici pubbliche. Durata misurata
    // su questa macchina: **sei secondi**, cioe' non sposta il gruppo piu'
    // lento, che e' quello che decide il tempo di tutti i controlli.
    "test:e2e:chiavi-a-schermo",
    // E la sonda del contrasto sulle tre pagine che `contrasto-interno`
    // dichiara di NON aprire (`/u/[handle]`, `/board/[id]`, `/attestato/[token]`).
    // Sta QUI e non nel gruppo `editor` accanto a `contrasto-interno` per la
    // durata: tre superfici per due temi, **nove secondi** misurati su questa
    // macchina, contro i minuti dell'altra che apre anche l'editor. La sua
    // parentela vera resta `contrasto`/`a11y`, che stanno gia' in questo gruppo.
    "test:e2e:contrasto-identificativo",
  ],

  // L'editor: colori, livelli, poster reale (che carica BiRefNet e da solo vale
  // un minuto). Con le due pagine che gli stanno vicine.
  // `mcp-grafici` sta QUI e non in `npm run check` (31/7): l'avevo messo fra i
  // controlli statici e la CI e' diventata rossa subito — quel job non ha i
  // browser installati, e Playwright si e' fermato al primo `launch`. Una prova
  // che apre un browser va in un gruppo del browser, sempre.
  editor: [
    "test:e2e:composizioni-277",
    "test:e2e:cornici-lettere",
    "test:e2e:editor-color",
    "test:e2e:tool-pages",
    "test:e2e:cockpit",
    "test:mcp-grafici",
    // Le anteprime «Aa» degli effetti del testo (22/8). Sta QUI per parentela
    // con `mcp-grafici`: e' l'altra prova che guarda i PIXEL veri in un
    // browser senza chiedere niente al server — apre una pagina vuota, dipinge
    // e conta. Se un giorno diventassero rosse insieme, la prima cosa da
    // sospettare e' il browser della macchina, non due difetti scollegati.
    // Durata misurata su questa macchina: **cinque secondi**, quindi non
    // sposta il gruppo piu' lento, che e' quello che decide il tempo di tutti
    // i controlli automatici.
    "test:e2e:trame-pixel",
    // E la sorella che guarda la TELA (22/8): la stessa lente, ma sulla
    // lettera disegnata da Fabric con l'effetto e la trama addosso — cioe' il
    // file che il cliente esporta, dove un difetto costa piu' che in
    // un'anteprima. Sta qui accanto per la stessa parentela: pixel veri in un
    // browser, nessun server e nessuna porta. Durata misurata su questa
    // macchina: **tre secondi**.
    "test:e2e:tela-pixel",
    // E il resto di `catalogs/` (23/8): le pastiglie di colore, le miniature
    // dei filtri e le 155 righe dei caratteri — le altre tessere di quella
    // cartella che MOSTRANO un effetto, e che `check-grafica.mjs` salta
    // apposta perche' li' dentro i colori sono contenuto. Stessa parentela
    // delle due qui sopra: pixel veri in un browser, nessun server e nessuna
    // porta (i caratteri arrivano da `node_modules` via `page.route`, non
    // dalla rete). Durata misurata su questa macchina: **otto secondi**.
    "test:e2e:cataloghi-pixel",
    // Il contrasto delle superfici INTERNE (22/8): l'editor, il cruscotto, lo
    // Studio Video, gli articoli del blog — cioe' le pagine che
    // `test:e2e:contrasto` (marketing) e `test:e2e:a11y` non aprono mai.
    // ⚠️ STA QUI, e non accanto a `contrasto` nel gruppo `core`, per la
    // DURATA. La sonda di marketing dura sei secondi; questa apre l'editor su
    // due schermi e due temi e fotografa i punti ciechi uno per uno: la corsa
    // misurata su questa macchina e' scritta nel commento in cima al file.
    // Metterla in `core` avrebbe raddoppiato il gruppo che oggi decide il
    // tempo di tutti i controlli automatici. Qui sta col gruppo che gia' apre
    // l'editor, che e' anche la sua parentela vera.
    // ⚠️ Se un giorno `editor` diventasse il gruppo piu' lento, il posto
    // giusto e' quello che pareggia i tempi, non questo commento.
    "test:e2e:contrasto-interno",

    // E la terza della famiglia (23/8): la stessa lente sul FILE che l'utente
    // scarica davvero — esporta per davvero nei sette formati, riapre i file e
    // conta i pixel. Sta qui per la stessa parentela delle due sopra: pixel
    // veri in un browser, nessun server e nessuna porta. E' la piu' lenta
    // delle tre perche' scarica ventitre' file e ricarica la pagina ogni otto
    // (Chromium non ne concede di piu' a una pagina sola): durata misurata su
    // questa macchina **nove secondi**, quindi non sposta il gruppo piu'
    // lento, che e' quello che decide il tempo di tutti i controlli.
    "test:e2e:file-esportato",

    // Le lettere dentro le cornici (voce 195) e le composizioni di testo a piu'
    // livelli (voce 277, chiusa il 7/9): entrambe guidano l'editor nel browser,
    // quindi stanno nel gruppo che apre l'editor, non fra le smoke.
    "test:e2e:cornici-lettere",
    "test:e2e:composizioni-277",
  ],

  // Le smoke — ventotto file, comprese le tre nuove del 30/7 — più le pagine
  // del pannello e **l'audit SEO**, che vuole il build vero e sta bene in fondo.
  smoke: [
    "test:e2e:smoke",
    "test:e2e:editoriale",
    "test:e2e:card-actions",
    "test:e2e:brand-kit",
    "test:e2e:analytics-mie",
    // ⚠️ `pages-44` sta QUI per parentela: guida l'editor delle pagine del
    // pannello (come `card-actions`/`brand-kit`/`analytics-mie`) e rende la landing
    // pubblica in due lingue (come `editoriale`). E' il fratello di `test:e2e:pages`,
    // che senza il gruppo `social` starebbe fra le pagine del pannello.
    // ⚠️ La sua durata NON e' stata misurata su una corsa vera di `npm run
    // staging`: se questo gruppo diventa il piu' lento, il posto giusto e' quello
    // che pareggia i tempi, non questo commento.
    "test:e2e:pages-44",
    "test:seo",
  ],
  // Voce 276/261: le tre prove riparate dal ramo 261 (font-upload, note-notifiche,
  // serie-pannello) — il nome «da-riparare» è il nome storico della catena; le cure
  // sono entrate e le prove sono verdi sul banco dell'autore (4499/4511).
  "da-riparare": ["test:e2e:da-riparare"],
};


/** Tutte le suite, nell'ordine di sempre: è quello che esegue lo staging. */
export const TUTTE_LE_SUITE = Object.values(GRUPPI_SUITE).flat();

/** I nomi dei gruppi, per la matrice della CI. */
export const NOMI_GRUPPI = Object.keys(GRUPPI_SUITE);
