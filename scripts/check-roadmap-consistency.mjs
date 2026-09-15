import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
// Serve alla sonda della voce 106: nomi e graffe dentro stringhe o commenti non
// devono contare, e un parser artigianale li conterebbe.
import ts from "typescript";
// ⚠️ IMPORTARLO NON SCRIVE NIENTE: `genera-lista.mjs` scrive solo se eseguito.
// Se scrivesse all'import, il controllo piu' in basso riscriverebbe il file che
// sta per confrontare e sarebbe verde per costruzione (8/8).
import { costruisciLista, PERCORSO_LISTA } from "./genera-lista.mjs";
// Stessa guardia, stesso motivo: `numeri-stato.mjs` riscrive `docs/STATO.html`
// SOLO se lo si esegue, mai all'import. Qui si rigenerano le cifre in memoria e
// si confrontano con quelle sul disco (23/8).
import {
  applicaNumeri,
  numeriDerivati,
  PERCORSO_STATO,
} from "./numeri-stato.mjs";

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");
const roadmap = read("ROADMAP.md");
const continua = read("CONTINUA.md");
const publicPage = read("src/app/(marketing)/roadmap/page.tsx");
const publicContent = read("src/app/(marketing)/roadmap/contenuti.ts");
const stato = read("docs/STATO.html");
const legacy = read("docs/immaginia-roadmap.html");
const progressi = read("docs/progressi.html");
const e2e = read("e2e/test-roadmap.mjs");
const audit = read("docs/AUDIT-ROADMAP-2026-07-24.md");
// ANALISI: entra nel gate dal 26/7. E il documento che dice al futuro quali
// funzioni esistono gia: se resta indietro, la prossima analisi ripropone cose
// fatte.
const analisi = read("docs/ANALISI-CONCORRENZA-2026-07.md");
const claudeMd = read("CLAUDE.md");
const chatgpt = read("docs/CONDIVIDERE-CON-CHATGPT.md");
const changelog = read("src/lib/changelog.ts");
const changelogPage = read("src/app/(marketing)/changelog/page.tsx");

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

// La cronologia tecnica può contenere dettagli necessari alle verifiche, ma
// ciò che viene renderizzato dalla pagina pubblica deve restare una sintesi di
// prodotto. Controlliamo le nuove liste pubbliche e il componente, escludendo
// deliberatamente gli array storici che non vengono più mostrati.
// La superficie pubblica adesso e' il file dei contenuti INTERO — tutte le
// lingue insieme, non solo l'italiano — piu' la parte di pagina che viene
// renderizzata. E' piu' larga di prima: un dato riservato scritto nella
// traduzione inglese prima non lo avrebbe visto nessuno.
const publicMetadataStart = publicPage.indexOf("export async function generateMetadata");
const publicSurface =
  publicMetadataStart >= 0
    ? `${publicContent}\n${publicPage.slice(publicMetadataStart)}`
    : "";
const privateMarkers = [
  /\bMarco\b/i,
  /marco\.delia@/i,
  /\bpareggio\b/i,
  /\bmargine\b/i,
  /\bfatturato\b/i,
  /\bincasso\b/i,
  /\bbudget\b/i,
  /\bServerPlan\b/i,
  /\bStripe\b/i,
  /\b[0-9]{1,3}(?:\.[0-9]{1,3}){3}\b/,
];
const privateMarkersFound = privateMarkers.filter((pattern) => pattern.test(publicSurface));
check(
  publicSurface.length > 0 && privateMarkersFound.length === 0,
  `la superficie pubblica non contiene persone, conti o dettagli operativi (indicatori trovati: ${privateMarkersFound.length})`,
);
check(
  publicSurface.includes("informazioni economiche interne") &&
    publicSurface.includes("Mostriamo il contenuto della proposta, mai chi"),
  "la pagina pubblica dichiara il confine e protegge l'identità di chi propone",
);

// ── DOVE SI GUARDA CHE UNA SUITE GIRI (30/7) ────────────────────────────────
// Questi controlli cercavano `npm run test:e2e:...` dentro il workflow. Dal 30/7
// il workflow non nomina piu' le suite: nomina i GRUPPI, e l'elenco vive in
// `e2e/suite-groups.mjs` — unica definizione letta sia dalla CI sia dallo
// staging. Puntarli li' li rende anche piu' forti: seguono i gruppi ovunque
// vadano, invece di dipendere da come e' scritto il file della CI.
const gruppiSuite = read("e2e/suite-groups.mjs");

const version = roadmap.match(/roadmap `([^`]+)`/)?.[1];
check(Boolean(version), "ROADMAP.md espone una versione canonica");
// ── ⚠️ UNA SOLA RIGA «AGGIORNATA» (3/8) ────────────────────────────────────
// Ce n'erano DUE. La seconda era ferma alla release 99 ed è rimasta lì per
// quattro release: la release 100 (`a95965f`) ne ha scritta una nuova invece di
// aggiornare quella che c'era, e nessuno se n'è accorto perché **questo file
// legge la PRIMA occorrenza** — `roadmap.match()` senza `g` si ferma al primo
// risultato, quindi la copia stantia era invisibile per costruzione.
//
// È la stessa forma dei difetti di oggi: un controllo che guarda un punto solo
// non sa dirti se dietro ce n'è un altro che dice il contrario. Qui il rimedio
// è banale — si contano.
const righeAggiornata = (roadmap.match(/^> Aggiornata:/gm) ?? []).length;
check(
  righeAggiornata === 1,
  `ROADMAP.md ha UNA sola riga «Aggiornata» (trovate: ${righeAggiornata})`,
);

const versioned = [
  ["route pubblica", publicPage],
  ["CONTINUA.md", continua],
  ["STATO.html", stato],
  ["archivio roadmap", legacy],
  ["archivio progressi", progressi],
  ["smoke roadmap", e2e],
];
for (const [label, contents] of versioned) {
  check(Boolean(version && contents.includes(version)), `${label} usa la versione ${version}`);
}

check(
  /Copia\/incolla elementi tra progetti \| ✅ \*\*Fatto/.test(roadmap),
  "clipboard cross-project è chiusa nella tabella canonica",
);
check(
  roadmap.includes("test-clipboard-cross-project.mjs") &&
    audit.includes("test-clipboard-cross-project.mjs") &&
    publicPage.includes("copia/incolla tra progetti e schede verificato"),
  "clipboard ha prova automatica, audit e voce pubblica",
);
check(
  !roadmap.includes("| Homepage diversa per lingua/mercato | ⬜") &&
    !roadmap.includes("| Rilevamento lingua con fallback inglese | 🟡 **Solo UI") &&
    !roadmap.includes("| `immaginia.com` come dashboard del loggato | ⬜"),
  "root e localizzazione non risultano ancora interamente da fare",
);
check(
  roadmap.includes("✅ **S5.1 MUSA V1 in DB**") &&
    roadmap.includes("✅ **S5.2 Quest V1**") &&
    !roadmap.includes("⬜ **S5.1 MUSA V0 in DB**") &&
    !roadmap.includes("⬜ **S5.2 Quest V1**"),
  "MUSA V1 e Quest V1 non sono riaperte dai blocchi storici",
);
check(
  roadmap.includes("✅ **[P3] Confronto SNAPPING / GUIDE / HISTORY**") &&
    roadmap.includes("✅ **[P3] Modello a PLUGIN interno**"),
  "guide/history e fondazione plugin sono chiuse",
);
check(
  roadmap.includes("✅ **Pannello STILI**") &&
    roadmap.includes("✅ **Pannello SFONDI dedicato**") &&
    roadmap.includes("✅ **🕘 Log modifiche / cronologia versioni V1**"),
  "Stili, Sfondi e versioni hanno lo stato reale",
);
// ⚠️ «PIPELINE STILE TRELLO» E' USCITA DA QUI IL 4/8, e la storia merita una riga.
// Questo controllo pretendeva `Pipeline stile Trello | ⬜`: cioe' **obbligava**
// quella voce a restare aperta, e un gate che impone uno stato non lo verifica.
// Indagando su richiesta di Marco si e' scoperto che il lavoro era **gia' fatto
// dal 25 luglio** — `lib/project-workflow.ts`, cinque giorni PRIMA della
// Bacheca: stati che non si saltano, ruoli separati (`approve` non e' concesso
// a `editor`, perche' un flusso in cui l'autore approva se stesso e' un
// pulsante), e le notifiche a chi deve guardare. Restava ⬜ perche' nessuno
// l'aveva ricollegata, e perche' questa riga lo imponeva.
check(
  roadmap.includes("Terzo split") &&
    roadmap.includes("MUSA V2") &&
    roadmap.includes("Quest V2"),
  "i residui realmente aperti restano preservati",
);
// E al contrario: la pipeline non deve tornare a dirsi da fare.
check(
  !roadmap.includes("Pipeline stile Trello | ⬜"),
  "la pipeline kanban non risulta piu' da costruire (lo e' dal 25/7)",
);
check(
  roadmap.includes("RELEASE 2026.07.24-13 — notifica ticket") &&
    roadmap.includes("Editor delle pagine statiche in Admin") &&
    continua.includes("notifica ticket e piano editor pagine") &&
    stato.includes("Notifica sul link Ticket") &&
    publicContent.includes("disponibile: [") &&
    e2e.includes("Being consolidated"),
  "le due richieste del 24/7 restano nell'archivio interno; la pagina pubblica usa la sintesi professionale",
);
check(
  // Il changelog pubblico deve raccontare la versione corrente: se la roadmap
  // dice 16 e il changelog si ferma a 15, uno dei due mente.
  Boolean(version && changelog.includes(version)),
  `il changelog pubblico arriva alla versione ${version}`,
);
check(
  changelogPage.includes('data-testid="public-changelog"') &&
    changelogPage.includes("/changelog") &&
    read("src/app/sitemap.ts").includes("/changelog") &&
    read("src/app/(marketing)/_landing.html").includes('href="/changelog"'),
  "il changelog è raggiungibile: pagina, sitemap e link nel footer",
);
check(
  roadmap.includes("RELEASE 2026.07.26-17") &&
    continua.includes("generatore, critica, email e sesto split") &&
    stato.includes("Generatore di immagini con pagina propria") &&
    publicPage.includes("generatore di immagini ha una pagina tutta sua") &&
    publicPage.includes("Impostazioni email nel pannello di controllo") &&
    read("src/app/sitemap.ts").includes("/genera-immagini") &&
    read("src/app/(marketing)/_landing.html").includes('href="/genera-immagini"'),
  "la release del generatore, della critica e delle email è registrata ovunque",
);
check(
  roadmap.includes("RELEASE 2026.07.26-16") &&
    continua.includes("otto cantieri, changelog e guida di migrazione") &&
    stato.includes("La storia delle versioni, visibile") &&
    publicPage.includes("Novità e versioni") &&
    read("docs/MIGRAZIONE-PASSO-PASSO.md").includes("Passo 0"),
  "gli otto cantieri del 26/7 sono registrati ovunque, guida di migrazione compresa",
);
check(
  // La coda pubblica non può promettere ciò che è appena stato consegnato.
  !publicPage.includes("Quinto split dei moduli") &&
    !publicPage.includes("Trascrizione automatica dei sottotitoli con un modello") &&
    !publicPage.includes("Diagrammi: disposizione automatica"),
  "la coda pubblica non ripropone i cantieri chiusi il 26/7",
);
check(
  roadmap.includes("RELEASE 2026.07.25-15 — team e Kanban") &&
    roadmap.includes("chi approva non è chi esegue") &&
    continua.includes("team e Kanban, sottotitoli, app, reputazione, diagrammi") &&
    stato.includes("Ruoli, revisione e approvazioni") &&
    stato.includes("Connettori che seguono le forme") &&
    publicPage.includes("Bacheca dei progetti") &&
    publicPage.includes("Sottotitoli video temporizzati") &&
    publicPage.includes("Reputazione e opportunità"),
  "i cinque blocchi del 25/7 sono registrati ovunque",
);
check(
  roadmap.includes("e2e/test-board.mjs") &&
    roadmap.includes("e2e/test-video-subtitles.mjs") &&
    roadmap.includes("e2e/test-reputation.mjs") &&
    roadmap.includes("e2e/test-diagram.mjs") &&
    roadmap.includes("docs/CAPACITOR.md"),
  "ogni blocco del 25/7 cita la prova automatica che lo copre",
);
check(
  // La coda pubblica non può continuare a promettere ciò che è già consegnato.
  !publicPage.includes("Team, ruoli progetto, Kanban") &&
    !publicPage.includes("Sottotitoli Video temporizzati, SRT/VTT, burn-in") &&
    !publicPage.includes("Diagrammi con connettori intelligenti"),
  "la coda autonoma pubblica non ripropone i lavori appena chiusi",
);
check(
  roadmap.includes("project_member") &&
    roadmap.includes("creator_profile") &&
    stato.includes("critique"),
  "la migrazione richiesta da questa release è scritta dove serve",
);
check(
  roadmap.includes("RELEASE 2026.07.25-14 — SEO, editor pagine") &&
    roadmap.includes("variante B+A") &&
    continua.includes("SEO, editor pagine, cutover pronto") &&
    stato.includes("Editor delle pagine dal pannello") &&
    publicPage.includes("si presenta meglio nei motori di ricerca"),
  "i tre blocchi del 25/7 sono registrati ovunque",
);
check(
  roadmap.includes("docs/CUTOVER-SERVERPLAN.md") &&
    roadmap.includes("scripts/migrate-thumbnails.mjs"),
  "il cutover ha guida e script citati nella roadmap",
);
check(
  roadmap.includes("Notifica ticket nel pannello") &&
    roadmap.includes("test-ticket-badge.mjs"),
  "la notifica ticket è chiusa con la sua prova automatica",
);
check(
  roadmap.includes("RELEASE 2026.07.24-12 — cinque blocchi autonomi") &&
    continua.includes("cinque blocchi autonomi completati") &&
    stato.includes("QUEST V2") &&
    stato.includes("ANTIFRODE") &&
    // Dal 26/7 il quinto split è FATTO: esce dalla coda ed entra fra le cose
    // consegnate. Il controllo segue il fatto, non resta a guardare la coda.
    roadmap.includes("Quinto split e debito TypeScript") &&
    publicContent.includes("disponibile: [") &&
    e2e.includes("Disponibile adesso"),
  "i cinque blocchi 1-5 restano chiusi nell'archivio; il pubblico vede capacità, non il diario delle release",
);
check(
  roadmap.includes("abuse_review") &&
    roadmap.includes("public_design.canvasSignals") &&
    roadmap.includes("quest_notice") &&
    continua.includes("api/admin/migrate"),
  "la migrazione richiesta dopo il deploy è scritta dove serve",
);
check(
  roadmap.includes("RELEASE 2026.07.24-11 — terzo refactoring") &&
    continua.includes("terzo refactoring e tipi di dominio") &&
    stato.includes("TERZO SPLIT") &&
    publicPage.includes("Terzo refactoring completato") &&
    !publicPage.includes("Terzo refactoring Editor/Social/Admin, tipi di dominio"),
  "il terzo refactoring resta chiuso, senza riaprirsi nei blocchi storici",
);
check(
  roadmap.includes("Regola permanente di consegna richiesta da Marco") &&
    continua.includes("regola di progetto permanente") &&
    publicContent.includes("Prossimi lavori") &&
    e2e.includes("What comes next"),
  "protocollo di consegna interno e prossimi lavori pubblici restano distinti",
);

// Release 19 (26/7): il punto 4 chiuso, e le due correzioni che valgono più
// delle funzioni nuove. Quella sulla bacchetta irraggiungibile va scritta
// ovunque per una ragione precisa: è l'unico modo perché chi legge il changelog
// sappia che ieri gli abbiamo consegnato una funzione che non poteva aprire.
check(
  roadmap.includes("RELEASE 2026.07.26-19") &&
    roadmap.includes("~~Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe~~") &&
    continua.includes("punto 4 è completo") &&
    stato.includes("Il contenitore prima, la foto dopo") &&
    stato.includes("Una funzione che nessuno poteva aprire") &&
    publicPage.includes("Timbro clone") &&
    publicPage.includes("non aveva alcun pulsante che la aprisse"),
  "il punto 4 è chiuso ovunque, correzione della bacchetta compresa",
);
// Lo strumento cornice era segnato «parziale» nel confronto con la concorrenza:
// una riga che resta gialla dopo che il lavoro è fatto vale come una bugia.
check(
  roadmap.includes("| **Strumento cornice/frame** (tipo Adobe) | ✅ **fatto (26/7)**") &&
    !roadmap.includes("Manca lo strumento \"disegna un contenitore-frame vuoto"),
  "il confronto con la concorrenza registra le cornici come fatte",
);

// Release 20 (26/7). La correzione del timbro va scritta ovunque per la stessa
// ragione di ieri: è l'unico modo perché chi ha provato lo strumento e non
// è riuscito a usarlo sappia che il problema era nostro ed è stato risolto.
check(
  roadmap.includes("RELEASE 2026.07.26-20") &&
    continua.includes("RELEASE 2026.07.26-20") &&
    continua.includes("modalita pennello".replace("modalita", "modalit\u00e0")) &&
    stato.includes("Il timbro si usa, finalmente") &&
    publicPage.includes("Corretto: il timbro clone era inutilizzabile"),
  "la correzione del timbro segnalata da Marco è registrata ovunque",
);
// I due blocchi dell'analisi non devono restare aperti da nessuna parte: una
// riga che resta aperta dopo che il lavoro è fatto vale come una bugia, e la
// coda pubblica non deve riproporre cose già consegnate.
check(
  roadmap.includes("~~**Maschere vere sui livelli**~~") &&
    roadmap.includes("~~Creazione in blocco da CSV~~") &&
    !publicPage.includes("Maschere vere sui livelli: nascondere una parte") &&
    !publicPage.includes("un elenco di 200 prodotti diventa 200 grafiche") &&
    publicPage.includes("Maschere sui livelli") &&
    publicPage.includes("Creazione in blocco da un foglio di calcolo"),
  "B1 e B2 risultano chiusi e fuori dalla coda pubblica",
);

// Release 21 (26/7). Il timbro rifatto dopo la seconda prova di Marco. Il pezzo
// che DEVE stare scritto ovunque e uno solo: che il ritocco non tocca piu la
// foto originale. E la promessa su cui si basa la fiducia nello strumento —
// se un giorno tornasse distruttivo senza che nessuno se ne accorga, questa
// riga in tre documenti sarebbe una bugia scritta.
check(
  roadmap.includes("RELEASE 2026.07.26-21") &&
    continua.includes("Il ritocco va su un livello suo") &&
    stato.includes("La foto non si tocca piu") &&
    changelog.includes("livello separato che puoi nascondere") &&
    publicPage.includes("non modifica piu' la tua foto") &&
    analisi.includes("**non distruttivo**"),
  "il timbro non distruttivo e registrato ovunque",
);

// Release 22 (26/7). La prova in browser del timbro non deve poter sparire in
// silenzio: e' l'unico controllo che guarda se lo strumento fa qualcosa di
// VISIBILE, ed e' nato dopo tre consegne accettate da tutti gli altri gate.
check(
  existsSync(resolve(root, "e2e/smoke-clone-stamp.mjs")) &&
    read("package.json").includes("e2e/smoke-clone-stamp.mjs") &&
    roadmap.includes("smoke-clone-stamp"),
  "la prova in browser del timbro esiste, gira in CI ed e' citata nella roadmap",
);

// Release 23 (26/7). Le tre trappole che sono costate tre consegne devono
// restare scritte dove le legge chi riprende il lavoro: CLAUDE.md e il primo
// file che si apre, e una lezione pagata e scritta solo li' non si ripaga.
check(
  claudeMd.includes("Niente stato dentro `buildEditor`") &&
    claudeMd.includes("ruba i clic") &&
    roadmap.includes("RELEASE 2026.07.26-23") &&
    continua.includes("Lo stato del tratto viveva in una chiusura che si azzerava"),
  "le trappole del timbro sono scritte dove si leggono prima di ripagarle",
);

// Release 24 (26/7). La misura del traffico non deve poter sparire: e' l'unico
// controllo che impedisce a una pagina pubblica nuova di rimettersi a leggere
// il database a ogni visita, che e' il modo esatto in cui si e' esaurita la
// quota Neon la prima volta.
check(
  existsSync(resolve(root, "scripts/db-egress-audit.mjs")) &&
    read("package.json").includes("db-egress-audit.mjs --gate") &&
    existsSync(resolve(root, "src/lib/server/cached-read.ts")) &&
    roadmap.includes("RELEASE 2026.07.26-24"),
  "la misura del traffico del database esiste e boccia le pagine scoperte",
);
// Le otto alternative chieste da Marco: nessuna e' open source, e due non
// esistono piu' con quel nome. Se questa riga sparisse, la prossima analisi
// ripartirebbe da nomi datati.
check(
  analisi.includes("Sono open source?") &&
    analisi.includes("VistaCreate") &&
    analisi.includes("Adobe Express"),
  "la verifica delle licenze e i due nomi cambiati restano scritti",
);

// Release 25 (27/7). Due cose devono restare scritte, e per ragioni diverse.
// La prima: `/video` era fuori dalla sitemap, e l'audit SEO legge PROPRIO la
// sitemap — quindi riportava 26/26 verdi con una pagina intera invisibile. Se
// quella riga sparisse dalla sitemap, il gate tornerebbe cieco esattamente
// com'era, e senza dirlo. La seconda: le pagine-strumento non valgono niente se
// il pulsante non entra nello strumento, ed è l'unico test che lo verifica.
check(
  read("src/app/sitemap.ts").includes("/video") &&
    existsSync(resolve(root, "src/app/video/layout.tsx")) &&
    gruppiSuite.includes("test:seo"),
  "lo Studio Video è in sitemap, ha i suoi metadati, e l'audit SEO gira in CI",
);
check(
  existsSync(resolve(root, "e2e/test-tool-pages.mjs")) &&
    read("package.json").includes("e2e/test-tool-pages.mjs") &&
    gruppiSuite.includes("test:e2e:tool-pages") &&
    // ⚠️ LA FORMA VERA, misurata il 12/9 (lettera 359). Fino a oggi qui si
    // cercavano le stringhe "/collage" "/diagrammi" "/sottotitoli" DENTRO
    // `src/app/sitemap.ts`: era la forma del 27/7 (f47d3dd249), quando le tre
    // pagine stavano in sitemap a voce singola. L'11/9 la voce 183 tranche 2
    // (cd37d9f4e, lettera 236) le ha spostate nel gruppo PAGINE_LOCALIZZATE —
    // 37 voci per pagina invece di una, con gli hreflang — e la prova
    // `tests/pagine-localizzate-236.test.ts` VIETA il ritorno della voce
    // singola. Da quel giorno il controllo vecchio era inesigibile: l'unico
    // modo di soddisfarlo era NOMINARE le pagine in un commento. E' cosi' che
    // "/beta" passa oggi (riga ~4372): un controllo cieco, che resterebbe
    // verde anche se la pagina uscisse davvero dalla sitemap. Quindi qui non
    // si cerca piu' una stringa in un file: si verifica la CATENA. Le tre slug
    // stanno nell'ELENCO, e la sitemap CONSUMA l'elenco generando una voce per
    // locale. Un commento non basta piu', e togliere una slug fa rosso.
    // (Aggiornato con la lettera 296: lo stesso gesto e' stato applicato al
    // controllo cieco di "/beta" in fondo al file — il commento bugiardo di
    // sitemap.ts non basta piu' neanche lì.)
    ["collage", "diagrammi", "sottotitoli"].every((slug) =>
      read("src/lib/percorso-lingua.ts")
        .match(/export const PAGINE_LOCALIZZATE = \[([\s\S]*?)\] as const;/)?.[1]
        ?.includes(`"${slug}"`),
    ) &&
    read("src/app/sitemap.ts").includes("PAGINE_LOCALIZZATE") &&
    read("src/app/sitemap.ts").includes("${SITE}/${locale}/${slug}") &&
    roadmap.includes("RELEASE 2026.07.27-25") &&
    continua.includes("gli strumenti hanno una porta d'ingresso") &&
    stato.includes("Tre pagine, un pulsante che entra") &&
    publicPage.includes("apre l'editor con lo strumento GIA' APERTO"),
  "le pagine-strumento sono registrate ovunque e hanno la prova che entra nell'editor",
);
// Il filtro degli strumenti collegabili non è un dettaglio: senza, un link a uno
// strumento che pretende una selezione aprirebbe un pannello che si richiude nel
// fotogramma dopo — un link rotto che non dà alcun errore.
check(
  existsSync(resolve(root, "src/features/editor/plugins/editor-tool-link.ts")) &&
    existsSync(resolve(root, "tests/editor-tool-link.test.ts")) &&
    roadmap.includes("Gli strumenti che pretendono una selezione restano fuori"),
  "il deep-link esclude per costruzione gli strumenti che dipendono dalla selezione",
);
// La richiesta del 27/7 di Marco: se sparisse dalla roadmap, il blocco 1 della
// coda perderebbe la sua specifica e resterebbe un titolo.
check(
  roadmap.includes("«CREATIVE COCKPIT»") &&
    roadmap.includes(
      "Deve suggerirgli la cosa migliore da fare adesso",
    ) &&
    continua.includes("Creative Cockpit") &&
    stato.includes("Creative Cockpit") &&
    publicPage.includes("Creative Cockpit"),
  "la richiesta «Creative Cockpit» del 27/7 è registrata con la sua specifica",
);

// Release 26 (27/7) — Creative Cockpit, interventi 1 e 2.
// Il blocco viola deve restare CANCELLATO: se `hero.tsx` tornasse, tornerebbe
// accanto al Cockpit, cioè col peggio dei due mondi — più spazio occupato, non
// meno. E l'anteprima di sviluppo deve montare il Cockpit: è la pagina su cui
// girano i test della Dashboard, e puntata al vecchio blocco terrebbe verdi dei
// test su una schermata che non esiste.
check(
  !existsSync(resolve(root, "src/app/(dashboard)/hero.tsx")) &&
    existsSync(resolve(root, "src/app/(dashboard)/cockpit/cockpit-header.tsx")) &&
    read("src/app/dev/dashboard-preview/page.tsx").includes("CockpitHeader") &&
    !read("src/app/dev/dashboard-preview/page.tsx").includes('(dashboard)/hero"'),
  "il blocco viola è rimosso e l'anteprima di sviluppo monta il Cockpit vero",
);
// L'ordine della pagina È il lavoro dell'intervento 2: template PRIMA di Quest.
//
// ── PERCHÉ QUESTO CONTROLLO È STATO RISCRITTO (27/7) ──
// Cercava `<QuestPanel />` dentro `dashboard/page.tsx`. Quest è stato spostato
// nel piede della Dashboard (`dashboard-footer-row.tsx`), e da quel momento
// `indexOf` tornava −1: il controllo diventava rosso pur essendo l'invariante
// ancora rispettata, perché il piede sta comunque SOTTO i template.
//
// Il rimedio non è togliere il controllo — l'ordine conta ancora. È misurarlo
// dove ora vive: i template prima del piede nella pagina, e Quest dentro il
// piede. Un controllo che nomina un file sbagliato non protegge niente e
// intanto blocca il ramo principale.
check(
  (() => {
    const page = read("src/app/(dashboard)/dashboard/page.tsx");
    const piede = page.indexOf("<DashboardFooterRow />");
    const template = page.indexOf("<TemplatesSection />");
    return (
      template >= 0 &&
      piede > template &&
      read("src/app/(dashboard)/dashboard-footer-row.tsx").includes("<QuestPanel />")
    );
  })(),
  "i template stanno sopra Quest nella Dashboard",
);
check(
  existsSync(resolve(root, "e2e/test-cockpit.mjs")) &&
    read("package.json").includes("e2e/test-cockpit.mjs") &&
    gruppiSuite.includes("test:e2e:cockpit") &&
    gruppiSuite.includes("test:e2e:cockpit") &&
    existsSync(resolve(root, "tests/cockpit.test.ts")),
  "il Cockpit ha la sua prova in browser, in CI e in staging",
);
// Quest compressa: i due test che guardavano il pannello aperto devono aprirlo,
// e uno dei due deve verificare il CONTRARIO — che chiuso non occupi la pagina.
check(
  read("e2e/test-quest-v2.mjs").includes('quest-toggle') &&
    read("e2e/test-dashboard-pages.mjs").includes("quest-compact") &&
    read("e2e/test-dashboard-pages.mjs").includes(
      "il pannello esteso di Quest non occupa la pagina",
    ),
  "Quest è compressa e i suoi test seguono il flusso nuovo, in entrambi i versi",
);
check(
  roadmap.includes("RELEASE 2026.07.27-26") &&
    continua.includes("Creative Cockpit, interventi 1 e 2") &&
    stato.includes("La Dashboard suggerisce, non elenca") &&
    publicPage.includes("riprendere l'ultimo progetto") &&
    changelog.includes("2026.07.27-26"),
  "la release del Cockpit è registrata ovunque, changelog pubblico compreso",
);

// ── OGNI FUNZIONE NUOVA HA LA SUA PROVA IN BROWSER ──
// Il 27/7 un controllo ha scoperto che quattro funzioni su cinque consegnate in
// giornata non avevano nessuna verifica che fossero raggiungibili e funzionanti.
// E' la classe di difetto che sul timbro clone e' costata tre consegne: tsc
// pulito, unitari verdi, contratto al completo, e lo strumento inservibile.
//
// Questo controllo non puo' provare che le prove siano BUONE — nessun controllo
// puo' — ma pretende che esistano e che girino in CI. Toglierle diventa una
// scelta esplicita invece di una dimenticanza.
const SMOKE_RICHIESTI = [
  "e2e/smoke-clone-stamp.mjs",
  "e2e/smoke-mask-shapes.mjs",
  "e2e/smoke-editor-additions.mjs",
];
const pkg = read("package.json");
for (const file of SMOKE_RICHIESTI) {
  check(
    existsSync(resolve(root, file)) && pkg.includes(file),
    `${file} esiste e gira dentro test:e2e:smoke`,
  );
}
check(
  claudeMd.includes("Una funzione senza prova in browser non e' consegnata".replace("e'", "è")) ||
    claudeMd.includes("senza prova in browser non è consegnata"),
  "la lezione sulle prove in browser resta scritta in CLAUDE.md",
);
// ═══════════════════════════════════════════════════════════════════════════
// I DUE CATALOGHI DELLE ICONE DEVONO COMBACIARE (3/8, voce 28)
// ═══════════════════════════════════════════════════════════════════════════
//
// Le icone in vista fissa esistono in DUE elenchi scritti a mano:
//   · `ICONS` in `shape-sidebar.tsx` — quello che vede chi usa l'editor;
//   · `CATALOGO` in `mcp/icone-mcp.ts` — quello che può chiedere un assistente.
//
// Nessuno li teneva allineati. Aggiungerne una sola da una parte è il gesto
// naturale di chi non sa che l'altra esiste, e il difetto che ne esce non ha
// sintomi: il pannello mostra un'icona che l'assistente non sa creare, oppure
// l'assistente ne promette una che nel pannello non c'è. Si scopre mesi dopo,
// da un utente, e a quel punto nessuno ricorda quale dei due sia quello giusto.
//
// ⚠️ SI CONFRONTANO I COMPONENTI, NON I NOMI. Le chiavi del catalogo MCP sono
// in italiano (`fulmine`, `carrello`) perché le legge un modello linguistico;
// l'elenco del pannello è di componenti `react-icons`. L'unica cosa che i due
// hanno davvero in comune — e l'unica che conta — è **quale disegno** offrono.
const blocco = (testo, inizio, fine) => {
  const a = testo.indexOf(inizio);
  if (a < 0) return "";
  const b = testo.indexOf(fine, a + inizio.length);
  return b < 0 ? "" : testo.slice(a, b);
};
const iconeDi = (testo) => new Set(testo.match(/\bFa[A-Za-z0-9]+/g) ?? []);
const iconePannello = iconeDi(
  blocco(read("src/features/editor/components/shape-sidebar.tsx"), "const ICONS = [", "];"),
);
const iconeMcp = iconeDi(
  blocco(read("src/features/mcp/icone-mcp.ts"), "const CATALOGO = {", "} as const;"),
);
check(
  iconePannello.size > 0 && iconeMcp.size > 0,
  `i due cataloghi delle icone si leggono (pannello: ${iconePannello.size}, MCP: ${iconeMcp.size})`,
);
const soloPannello = [...iconePannello].filter((i) => !iconeMcp.has(i));
const soloMcp = [...iconeMcp].filter((i) => !iconePannello.has(i));
check(
  soloPannello.length === 0,
  `nessuna icona sta nel pannello e non nell'MCP (fuori: ${soloPannello.join(", ") || "nessuna"})`,
);
check(
  soloMcp.length === 0,
  `nessuna icona sta nell'MCP e non nel pannello (fuori: ${soloMcp.join(", ") || "nessuna"})`,
);
// Il documento che spiega come aggiungerne una: senza, la conoscenza resta
// sparsa nei commenti di un file da milletrecento righe, ed è il motivo per cui
// Marco ha dovuto chiedere. Il controllo pretende che nomini tutti e due i
// posti da toccare — un documento che ne cita uno solo ricrea la divergenza.
check(
  existsSync(resolve(root, "docs/COME-AGGIUNGERE-ELEMENTI.md")) &&
    ["shape-sidebar.tsx", "icone-mcp.ts", "ICON_LABELS"].every((p) =>
      read("docs/COME-AGGIUNGERE-ELEMENTI.md").includes(p),
    ),
  "esiste la guida per aggiungere un elemento, e nomina tutti i posti da toccare",
);

// ── LA COSTANTE CHE NESSUNO IMPORTAVA (3/8, voce 0b) ───────────────────────
// `PIANI_A_PAGAMENTO_ATTIVI` nasce il 2/8 con sopra un commento che la dichiara
// «ciò che impedisce alle pagine pubbliche di vendere un abbonamento che non si
// può comprare», e che «quando i pagamenti si accendono si cambia QUESTA RIGA,
// non sei pagine». Il 3/8 si è scoperto che **non la importava nessuno**: era
// codice morto, cambiarla non cambiava niente, e `/prezzi` mostrava 7,90 € con
// un pulsante «Passa a Pro» senza dire in nessun punto che il pagamento non
// esiste. Un commento non è un collegamento.
//
// ⚠️ SI GUARDANO LE RIGHE DI CODICE, NON I COMMENTI. La prima versione di
// questo controllo sarebbe stata verde grazie proprio al commento di
// `/immaginia-vs-canva` che nomina la costante per spiegare da dove viene: la
// stessa trappola già pagata il 27/7 con `aria-label="menu"` e il 28/7 con
// `select *`. Le righe che cominciano per `//` si scartano prima di cercare.
const importaDavvero = (percorso) =>
  read(percorso)
    .split(/\r?\n/)
    .filter((riga) => !riga.trim().startsWith("//") && !riga.trim().startsWith("*"))
    .some((riga) => riga.includes("venditeAperteAlPubblico()"));
for (const pagina of [
  "src/app/(marketing)/prezzi/page.tsx",
  "src/app/(marketing)/immaginia-vs-canva/page.tsx",
]) {
  check(
    importaDavvero(pagina),
    `${pagina.split("/").at(-2)} chiede davvero al server se si vende, non solo in un commento`,
  );
}
// E la pagina prezzi deve DIRLO, non solo saperlo: la prova in browser verifica
// il testo, qui si protegge l'esistenza del posto in cui quel testo vive.
check(
  read("src/app/(marketing)/prezzi/page.tsx").includes('data-testid="prezzi-avviso-beta"') &&
    read("e2e/smoke-prezzi-invito.mjs").includes("prezzi-avviso-beta"),
  "la pagina prezzi ha l'avviso «non si può comprare» e una prova che lo legge",
);

// ── UN RAMO ROSSO E' GIA' IN PRODUZIONE (3/8, voce 0e) ──────────────────────
// Costava dodici ore di violazione di contrasto viva su www.immaginia.com, e
// non perche' qualcuno l'avesse sottovalutata: perche' **nessun documento
// diceva che le due cose coincidono**. La CI e' un cancello sul RAMO, Vercel
// pubblica lo stesso — quindi «lo sistemo dopo» significa «lascio online un
// difetto», e chi lo scrive non lo sa. La lezione vale solo se sta nel file che
// si apre per primo, e questo controllo impedisce che ne esca in silenzio.
// ⚠️ Le due frasi cercate NON attraversano un a capo. La prima stesura cercava
// «il difetto è ONLINE» e in CLAUDE.md quel pezzo è mandato a capo dopo «il»:
// il controllo era rosso con la lezione scritta correttamente. Una frase-chiave
// si sceglie corta, dentro una riga sola, o il gate segue l'impaginazione
// invece del contenuto.
check(
  claudeMd.includes("La CI NON è un cancello sul deploy") &&
    claudeMd.includes("difetto è ONLINE"),
  "resta scritto in CLAUDE.md che un ramo rosso è già in produzione",
);
// E il corollario: due commit di fila hanno dichiarato verde un ramo rosso. Chi
// riprende deve guardare la CORSA, non il messaggio dell'ultimo commit.
check(
  claudeMd.includes("Il messaggio di un commit non è una misura") &&
    claudeMd.includes("gh run list"),
  "resta scritto che l'esito si legge dalla corsa, non dal messaggio di commit",
);


// ── LA VERSIONE DEVE ESSERE LA STESSA IN TUTTI I DOCUMENTI ──
// Il 27/7 e' venuto fuori che `CONDIVIDERE-CON-CHATGPT.md` era rimasto DUE
// release indietro: le consegne 25 e 26 lo avevano dimenticato, e nessun
// controllo se n'era accorto. E' il documento che dice a un assistente esterno
// che cosa esiste gia': se resta indietro, quell'assistente propone cose gia'
// fatte — il modo piu' rapido di far perdere tempo a tutti.
//
// Il controllo non guarda il contenuto, guarda che la STESSA stringa di
// versione compaia ovunque. E' meccanico apposta: un controllo che richiede
// giudizio non si esegue da solo.
const VERSIONE = roadmap.match(/RELEASE (\d{4}\.\d{2}\.\d{2}-\d+)/)?.[1] ?? "";
for (const [nome, testo] of [
  ["CONTINUA.md", continua],
  ["changelog pubblico", changelog],
  ["roadmap pubblica", publicPage],
  ["docs/STATO.html", stato],
  ["docs/CONDIVIDERE-CON-CHATGPT.md", chatgpt],
  ["docs/progressi.html", progressi],
  ["docs/immaginia-roadmap.html", legacy],
  ["e2e/test-roadmap.mjs", e2e],
]) {
  check(
    Boolean(VERSIONE) && testo.includes(VERSIONE),
    `${nome} porta la versione corrente (${VERSIONE})`,
  );
}

// Release 33 (27/7) — Cockpit 3, il seguito.
// La barra rapida esiste per una ragione sola: «le azioni importanti non
// emergono». Se tornasse a essere il solo `•••`, la segnalazione di Marco
// tornerebbe vera senza che nessun altro controllo se ne accorga.
check(
  existsSync(resolve(root, "src/app/(dashboard)/card-quick-actions.tsx")) &&
    existsSync(resolve(root, "e2e/test-card-actions.mjs")) &&
    read("package.json").includes("e2e/test-card-actions.mjs") &&
    gruppiSuite.includes("test:e2e:card-actions") &&
    gruppiSuite.includes("test:e2e:card-actions"),
  "la barra rapida ha la sua prova in browser, in CI e in staging",
);
// La misura è la parte che conta: «esiste» e «è visibile» erano verdi mentre la
// barra copriva i metadati. Se sparisse quel controllo, il difetto potrebbe
// tornare in silenzio.
check(
  read("e2e/test-card-actions.mjs").includes("non li copre") &&
    read("src/app/(dashboard)/card-quick-actions.tsx").includes("TOOL_PARAM"),
  "il test misura dove finisce la barra, e «Ridimensiona» resta legato al deep-link",
);
// La tabella degli interventi era rimasta tutta ⬜ con tre su quattro fatti:
// è la stessa bugia che il gate impedisce sulla roadmap pubblica.
check(
  !/\| \*\*1\*\* \| Ridurre il blocco iniziale[^|]*\| ⬜ \|/.test(roadmap) &&
    roadmap.includes("RELEASE 2026.07.27-33") &&
    continua.includes("Cockpit 3, il seguito") &&
    stato.includes("Sei pulsanti al posto di uno") &&
    publicPage.includes("invece del solo pulsante"),
  "la release 33 è registrata ovunque e la tabella degli interventi dice lo stato vero",
);

// Le rifiniture del timbro non sono un dettaglio da changelog: sono la terza
// consegna sullo stesso strumento, e la prova in browser deve restare citata.
check(
  roadmap.includes("RELEASE 2026.07.27-34") &&
    continua.includes("due verdi che mentivano") &&
    stato.includes("Il passo cresce col pennello") &&
    publicPage.includes("i tasti [ e ] cambiano la misura"),
  "le rifiniture del timbro sono registrate ovunque, changelog pubblico compreso",
);
// Una verifica che passa per il motivo sbagliato e' peggio di una che manca:
// quella non si vede. Il rimedio resta scritto dove si rilegge.
check(
  read("e2e/test-images-providers.ts").includes('evilRes.error === "host-not-allowed"') &&
    read("e2e/test-images-providers.ts").includes('bad.error === "bad-signature"'),
  "il test del proxy distingue il rifiuto di firma da quello di host",
);
// Il selettore che dipendeva da una parola tradotta ha reso rosso il ramo
// principale una volta: non deve tornarci. Il controllo guarda le PROVE, non il
// componente — cercare la stringa nel sorgente pescherebbe il commento che
// spiega perche' e' stata tolta, ed e' esattamente quello che e' successo.
const provePerCardMenu = [
  "e2e/test-dashboard-organization.mjs",
  "e2e/test-dashboard-pages.mjs",
  "e2e/test-s1-badge.mjs",
  "e2e/test-social.mjs",
];
check(
  read("src/app/(dashboard)/projects-view.tsx").includes('data-testid="card-menu"') &&
    provePerCardMenu.every((file) => !read(file).includes('aria-label="menu"')),
  "il menu delle schede si aggancia a un id stabile, non a una parola tradotta",
);

// A4 e B4 erano le due voci piu' vecchie ancora aperte del blocco B: che
// risultino chiuse ovunque, e non solo nel changelog, e' il punto.
check(
  roadmap.includes("RELEASE 2026.07.27-35") &&
    /A4\*\* \| ~~Penna/.test(roadmap) &&
    /B4\*\* \| ~~Mockup/.test(roadmap) &&
    continua.includes("gli ultimi tre pezzi grossi") &&
    stato.includes("L&apos;ultima cosa per cui si usciva") &&
    publicPage.includes("Penna e curve di Bezier"),
  "penna, mockup e animazioni risultano chiusi ovunque, changelog pubblico compreso",
);
// Ogni funzione nuova vuole la sua prova in browser, e la prova deve GIRARE.
// Averla scritta e non averla in CI e' lo stesso difetto del test orfano.
check(
  ["e2e/smoke-pen.mjs", "e2e/smoke-mockup.mjs", "e2e/smoke-animate.mjs"].every(
    (file) => existsSync(resolve(root, file)) && read("package.json").includes(file),
  ),
  "le prove in browser di penna, mockup e animazioni esistono e girano in CI",
);
// Il test orfano e' rientrato: se qualcuno lo togliesse di nuovo dagli script,
// tornerebbe a marcire in silenzio.
check(
  read("package.json").includes("e2e/test-social.mjs"),
  "test-social.mjs resta dentro una suite che gira davvero",
);
// La decisione sul codificatore era il punto C della roadmap: che resti
// SCRITTA, con il perche', e' cio' che impedisce di riaprirla a caso fra un
// mese.
check(
  read("src/features/editor/utils/editor-animation.ts").includes("LA DECISIONE SUL CODIFICATORE") &&
    read("src/features/editor/utils/editor-animation.ts").includes("QUELLO CHE NON C'\u00c8 ANCORA"),
  "la scelta del codificatore e cio' che manca restano scritti dove si leggono",
);

// Release 36 (27/7) — Dashboard desktop riallineata al riferimento.
// Tre cose devono restare vere, e nessuna e' estetica.
// 1) La testata esiste: senza, su desktop non c'e' nemmeno il logo e la ricerca
//    non ha un posto — era esattamente lo stato da cui siamo partiti.
// 2) Il Controllo qualita' NON deve mettere una spunta verde su cio' che non
//    misura. Se `quality-score.ts` perdesse lo stato "nd", il widget direbbe
//    «Brand applicato ✓» senza aver guardato un solo logo: una bugia che chi la
//    legge non ha modo di smascherare, e che gli farebbe pubblicare un lavoro
//    fidandosi di un controllo mai fatto.
// 3) Brand Kit e Analytics restano FUORI dal menu finche' non esistono.
check(
  existsSync(resolve(root, "src/app/(dashboard)/dashboard-header.tsx")) &&
    existsSync(resolve(root, "src/app/(dashboard)/dashboard-search.tsx")) &&
    read("src/app/(dashboard)/layout.tsx").includes("DashboardHeader") &&
    read("src/app/(dashboard)/dashboard-header.tsx").includes("Ctrl + K"),
  "la testata desktop esiste, e la scorciatoia e' scritta dove si vede",
);
check(
  existsSync(resolve(root, "src/features/dashboard/quality-score.ts")) &&
    read("src/features/dashboard/quality-score.ts").includes('"nd"') &&
    read("src/app/(dashboard)/quality-panel.tsx").includes("quality.ndNote"),
  "il controllo qualita' dichiara cio' che NON puo' misurare invece di darlo per buono",
);
// La regola non e' «queste due voci non esistono»: e' **una voce di menu punta
// a una pagina che esiste**. Il 27/7 significava tenerle spente; dal 28/7 il
// Brand Kit ha la sua pagina, quindi per lui la regola si verifica al
// contrario — il collegamento c'e' E la pagina dietro c'e'. Analytics resta
// fuori finche' non esiste.
// ⚠️ LA SONDA È CAMBIATA, L'INVARIANTE NO (5/8). Le destinazioni non sono piu'
// scritte a mano nel JSX: stanno in `DEST`, e il collegamento si chiama
// `href: "/brand-kit"` invece di `href="/brand-kit"`. Cercare ancora la forma
// vecchia non e' «severo», e' cieco — il gate sarebbe rosso mentre la voce
// funziona, e la tentazione successiva sarebbe cancellarlo. Aggiornare dove
// guarda, non cosa protegge: la pagina dietro deve esistere.
check(
  read("src/app/(dashboard)/sidebar-routes.tsx").includes('href: "/brand-kit"') &&
    existsSync(resolve(root, "src/app/(dashboard)/brand-kit/page.tsx")),
  "la voce Brand Kit punta a una pagina che esiste davvero",
);
// ⚠️ ANALYTICS SI È SPOSTATA (3/8, richiesta di Marco): dalla barra laterale al
// menu dell'avatar. La REGOLA non cambia — «una voce di menu punta a una pagina
// che esiste davvero» — cambia dove guardarla. Aggiornare il posto invece di
// togliere il controllo: l'invariante che protegge (nessuna voce morta) vale
// identica, e anzi qui vale di più, perché in un menu a tendina una voce che
// non porta da nessuna parte non la si vede finché non la si clicca.
//
// ⚠️ Il file è `(dashboard)/user-menu-analytics.tsx` e non `user-button.tsx`:
// tenerla dentro il bottone la faceva entrare nel pacchetto dell'editor e
// sforare il tetto di 191 byte. La voce la montano solo le testate della
// Dashboard — vedi il commento in quel file.
check(
  read("src/app/(dashboard)/user-menu-analytics.tsx").includes('href="/analytics"') &&
    existsSync(resolve(root, "src/app/(dashboard)/analytics/page.tsx")),
  "la voce Analytics punta a una pagina che esiste davvero",
);
// E non deve essere rimasta anche nella barra: due voci per la stessa pagina
// non sono uno spostamento, sono una duplicazione — e la prova in browser lo
// verifica sul DOM, questo lo verifica sul sorgente.
check(
  !read("src/app/(dashboard)/sidebar-routes.tsx").includes('href="/analytics"'),
  "Analytics non e' rimasta anche nella barra laterale",
);
check(
  roadmap.includes("RELEASE 2026.07.27-36") &&
    continua.includes("la Dashboard desktop riallineata") &&
    stato.includes("Lo screenshot non descriveva la consegna") &&
    publicPage.includes("una vera barra in alto") &&
    changelog.includes("2026.07.27-36"),
  "la release 36 e' registrata ovunque, difetto dello screenshot compreso",
);

// Release 37 (27/7) — allineamento al mockup, e i quattro punti che restano.
// Questi quattro NON devono poter sparire dalla coda in silenzio: sono le cose
// che il riferimento approvato chiede e che non abbiamo. E' esattamente il
// genere di riga che si perde fra una release e l'altra, lasciando credere che
// il lavoro sia chiuso quando non lo e'.
check(
  roadmap.includes("Diff pixel automatico") && roadmap.includes("Le tre spunte"),
  "i due scarti dal mockup ancora aperti restano scritti in coda, non spariti",
);
// Il diff pixel non e' rimandato per pigrizia: senza il PNG del mockup su disco
// non c'e' un originale da confrontare. Se il motivo sparisse, la voce
// sembrerebbe una promessa non mantenuta invece di una dipendenza dichiarata.
check(
  roadmap.includes("L'hero resta a **405px** e il bersaglio dei 320 è **ritirato**"),
  "la decisione di Marco sull'altezza dell'hero resta scritta, non solo eseguita",
);
// 1f (28/7): la sezione template e' stata guardata e ha reso tre difetti. Il
// piu' grave — una miniatura mancante che faceva sparire l'INTERA sezione — e'
// una regressione facile da reintrodurre: `|| ""` su una src e' un gesto che
// si rifa' senza pensarci. Il codice e' protetto dalla suite del Cockpit; qui
// si protegge il RACCONTO, perche' e' cio' che spiega perche' quel test esiste.
check(
  roadmap.includes("faceva sparire l'INTERA sezione") &&
    continua.includes("faceva sparire l'intera sezione"),
  "resta scritto che una miniatura mancante faceva sparire tutta la sezione",
);
check(
  read("src/app/(dashboard)/template-card.tsx").includes("UN TEMPLATE SENZA MINIATURA") &&
    !read("src/app/(dashboard)/templates-section.tsx").includes('thumbnailUrl || ""'),
  "la miniatura mancante disegna un segnaposto, non una stringa vuota",
);
check(
  roadmap.includes("Serve il PNG del mockup su disco"),
  "il motivo per cui il diff pixel non c'e' resta scritto accanto alla voce",
);
check(
  roadmap.includes("RELEASE 2026.07.27-37") &&
    continua.includes("allineata al mockup") &&
    stato.includes("Sette icone grigie non si distinguono") &&
    publicPage.includes("il marchio compariva due volte") &&
    changelog.includes("2026.07.27-37"),
  "la release 37 e' registrata ovunque, scarti dal mockup compresi",
);

// Release 38 (28/7) — la sezione template, guardata per la prima volta.
check(
  roadmap.includes("RELEASE 2026.07.28-38") &&
    continua.includes("guardare una sezione basta a trovare tre difetti") &&
    stato.includes("faceva sparire tutta la sezione") &&
    publicPage.includes("sparisse dalla schermata iniziale") &&
    changelog.includes("2026.07.28-38"),
  "la release 38 e' registrata ovunque, guasto compreso",
);
// L'anteprima di sviluppo deve avere la STESSA struttura del layout vero: e'
// la superficie su cui girano nove suite. Quando le due divergono, si verifica
// una pagina che in produzione non esiste — successo con la testata del 27/7.
check(
  read("src/app/dev/dashboard-preview/page.tsx").includes("<TemplatesSection />") &&
    read("src/app/dev/dashboard-preview/page.tsx").includes("STESSA STRUTTURA DEL LAYOUT VERO"),
  "l'anteprima monta i template e ha la struttura del layout vero",
);

// Release 39 (28/7) — due gate che mentivano.
check(
  roadmap.includes("RELEASE 2026.07.28-39") &&
    continua.includes("era una diagnosi sbagliata") &&
    stato.includes("PASS su una pagina mai vista") &&
    publicPage.includes("contrasto sotto la norma") &&
    changelog.includes("2026.07.28-39"),
  "la release 39 e' registrata ovunque, gate bugiardo compreso",
);
// L'audit di accessibilita' deve accorgersi se la pagina rimanda altrove: e'
// cio' che ha permesso a «PASS · /support» di coprire per mesi una schermata
// mai vista. E `/support` non deve tornare nell'elenco degli ospiti.
check(
  read("e2e/test-accessibility.mjs").includes("l'audit stava guardando un'altra pagina") &&
    !read("e2e/test-accessibility.mjs").includes('"/support"'),
  "l'audit fallisce sui rimandi, e /support non e' piu' spacciata per pagina da ospite",
);
// Il contrasto del messaggio d'errore: dal 19/8 (X13, approvato da Marco)
// il colore sta nel TOKEN globale al 40% — misurato sulla superficie vera:
// 4,32 -> 5,16. Il perche' del margine deve restare accanto al valore.
check(
  read("src/features/auth/components/auth-error.tsx").includes("text-destructive") &&
    !read("src/features/auth/components/auth-error.tsx").includes("337_74%_41%") &&
    read("src/app/globals.css").includes("--destructive: 337 74% 40%") &&
    read("src/features/auth/components/auth-error.tsx").includes("PERCHÉ 41% (E POI IL TOKEN AL 40%)") &&
    read("src/features/auth/components/auth-error.tsx").includes('role="alert"'),
  "il rosso del messaggio d'errore resta sopra soglia, col perche' scritto",
);
// 1j: la misura che smentisce la contesa di CPU deve restare, altrimenti fra
// un mese qualcuno «risolve» alzando il timeout.
check(
  read("e2e/test-dashboard-organization.mjs").includes("L'ho misurata, e non e'") &&
    read("e2e/test-dashboard-organization.mjs").includes("RESET LENTO"),
  "resta scritto che la contesa di CPU e' stata misurata ed esclusa",
);

// Release 40 (28/7) — Brand Kit. Il punto della funzione NON e' la pagina: e'
// che il kit si rilegga mentre si disegna. Se la fila «Il tuo brand» sparisse
// dal selettore colore, resterebbe un modulo che si compila una volta e non
// serve piu' a niente — e nessun test di pagina se ne accorgerebbe.
// `useBrandColors` e non `useBrandKit`: l'editor deve portarsi dietro SOLO i
// colori. Con il kit intero il pacchetto iniziale superava il budget bloccante
// di 115 byte, e la regola del progetto e' che una funzione paga il suo posto
// invece di far alzare il tetto.
check(
  read("src/features/editor/components/color-picker.tsx").includes("brand-colors-picker") &&
    read("src/features/editor/components/color-picker.tsx").includes("useBrandColors") &&
    !read("src/features/editor/components/color-picker.tsx").includes("useBrandKit"),
  "i colori del Brand Kit arrivano nel selettore, senza trascinarci il kit intero",
);
// La spunta «Brand applicato» resta dichiarata non verificata: ora il motivo e'
// che manca chi guarda il disegno, non il termine di paragone. Se qualcuno la
// accendesse perche' «il Brand Kit ormai c'e'», direbbe a chi ha riempito un
// modulo che il suo brand e' applicato.
check(
  read("src/features/dashboard/quality-score.ts").includes("manca chi guarda il disegno") &&
    read("src/features/dashboard/quality-score.ts").includes('{ id: "brand", state: "nd" }'),
  "«Brand applicato» resta non verificata, col motivo aggiornato",
);
check(
  roadmap.includes("RELEASE 2026.07.28-40") &&
    continua.includes("la voce di menu chiesta tre volte") &&
    stato.includes("I colori vengono prima del nome e del logo") &&
    publicPage.includes("che rosso avevo usato") &&
    changelog.includes("2026.07.28-40"),
  "la release 40 e' registrata ovunque",
);

// Release 41 (28/7) — Analytics per chi crea. Le due cose che, se sparissero,
// trasformerebbero questa pagina in un pannello di vanita':
// · i lavori che nessuno ha aperto (un cruscotto che mostra solo le buone
//   notizie e' pubblicita', e dopo due visite non lo si apre piu');
// · la distinzione fra «zero» e «non lo sappiamo» — una fila di zeri davanti a
//   chi ha pubblicato dieci lavori si legge «nessuno ti guarda», ed e' falso.
check(
  read("src/app/(dashboard)/analytics/analytics-client.tsx").includes("analytics-mai-aperti") &&
    read("src/app/(dashboard)/analytics/analytics-client.tsx").includes("analytics-unavailable"),
  "Analytics mostra i lavori mai aperti e distingue «zero» da «non lo sappiamo»",
);
// L'egress: `public_design` ha la colonna `json` col disegno intero. Se un
// giorno qualcuno scrivesse `SELECT *` qui, ogni apertura della pagina
// spedirebbe megabyte per mostrare cinque numeri.
// Si guardano le righe di CODICE, non i commenti: la prima versione di questo
// controllo pescava il commento che spiega perche' quel `select *` non c'e' —
// esattamente la trappola gia' pagata il 27/7 con `aria-label="menu"`.
check(
  !read("src/lib/server/creator-analytics.ts")
    .split(/\r?\n/)
    .filter((riga) => !riga.trim().startsWith("//"))
    .some((riga) => /select\s+\*/i.test(riga)),
  "le interrogazioni di Analytics non prendono mai tutte le colonne",
);
check(
  roadmap.includes("RELEASE 2026.07.28-41") &&
    continua.includes("i dati c'erano, li vedeva solo Marco") &&
    stato.includes("Si mostra anche quello che NON ha funzionato") &&
    publicPage.includes("i lavori che nessuno ha aperto") &&
    changelog.includes("2026.07.28-41"),
  "la release 41 e' registrata ovunque",
);

// Release 42 (28/7) — il motore del Controllo qualita'. Le due cose che, se
// sparissero, lo trasformerebbero in una macchina che dice sempre di si':
// · un progetto SENZA verdetto non e' «a posto», e' non misurato;
// · un testo su una foto non riceve un contrasto inventato.
check(
  read("src/features/quality/design-audit.ts").includes("Se un controllo non si può calcolare") &&
    read("src/features/dashboard/quality-score.ts").includes("if (!misurati) return { id, state: \"nd\" };"),
  "senza verdetto il Controllo qualita' dice «non misurato», non «va bene»",
);
// Il motore gira dove il canvas c'e' gia'. Se qualcuno lo spostasse sul server,
// ogni apertura della Dashboard caricherebbe il disegno di ogni progetto.
check(
  read("src/features/editor/components/editor.tsx").includes("auditDisegno") &&
    read("src/lib/server/quality-store.ts").includes("qualityJson"),
  "il verdetto si calcola nell'editor e si salva come poche decine di byte",
);
// Le sei segnalazioni del 28/7 restano in coda con la loro diagnosi: senza,
// fra un mese tornano come richieste nuove e si ripaga l'indagine.
check(
  roadmap.includes("Chrome traduce la pagina anche con l'italiano impostato") &&
    roadmap.includes("Il «+» in alto non fa niente su telefono") &&
    roadmap.includes("Le schede non si trascinano su telefono") &&
    roadmap.includes("Le immagini non si importano") &&
    roadmap.includes("«Specchia» non funziona sulle immagini") &&
    roadmap.includes("Generare musica con l'AI"),
  "le sei segnalazioni del 28/7 restano in coda con la diagnosi",
);
check(
  roadmap.includes("RELEASE 2026.07.28-42") &&
    continua.includes("il motore del Controllo qualita', e sei segnalazioni") &&
    stato.includes("Il Controllo qualità apre il disegno") &&
    publicPage.includes("apre il disegno invece di leggerne solo i dati") &&
    changelog.includes("2026.07.28-42"),
  "la release 42 e' registrata ovunque",
);

// Release 44 (28/7) — l'incidente delle immagini sparite. Tre cose che, se
// sparissero, riaprirebbero esattamente lo stesso guasto:
// · la guardia deve contare le IMMAGINI, non gli indirizzi vuoti: Fabric
//   SCARTA l'oggetto che non riesce a caricare, non lo azzera. Contare gli
//   indirizzi vuoti dava zero mentre una foto mancava davvero;
// · `STORAGE_PUBLIC_URL` deve restare obbligatoria: senza, le immagini
//   finiscono a un indirizzo che il browser non puo' aprire;
// · il recupero deve RIFIUTARSI quando l'abbinamento non e' obbligato.
check(
  read("src/features/editor/utils/save-guard-images.ts").includes("caricamentoHaPersoImmagini") &&
    read("src/features/editor/components/editor.tsx").includes("caricamentoHaPersoImmagini"),
  "il salvataggio si ferma se il caricamento ha PERSO immagini, non solo se le ha azzerate",
);
check(
  read("src/lib/storage/index.ts").includes("env.publicUrl?.trim()"),
  "STORAGE_PUBLIC_URL resta obbligatoria: meglio pesante che mancante",
);
check(
  read("src/lib/server/relink-images.ts").includes('motivo: "ambiguo"'),
  "il recupero si rifiuta quando ci sarebbe da scegliere, invece di indovinare",
);
check(
  roadmap.includes("RELEASE 2026.07.28-44") &&
    continua.includes("l'incidente della giornata") &&
    stato.includes("Un errore temporaneo diventava una perdita definitiva") &&
    publicPage.includes("poteva sparire dal progetto") &&
    changelog.includes("2026.07.28-44"),
  "la release 44 e' registrata ovunque, incidente compreso",
);

// ─────────────────────────────────────────────────────────────────────────────
// Release 45-49 (29/7) — E IL BUCO CHE LE HA LASCIATE PASSARE
//
// Il 29/7 questo file era verde 102/102 mentre la roadmap PUBBLICA prometteva
// come «in arrivo» sei cose consegnate fra il 27 e il 29 luglio, e la coda
// autonoma pubblica ne riproponeva altre quattro.
//
// Il motivo e' strutturale, non una svista: i controlli qui sopra sono stringhe
// CONGELATE, scritte a mano una release per volta. Le release 45, 46, 47 e 48
// non ne avevano nessuna — quindi le loro chiusure non potevano contraddire
// niente, e la coda poteva restare ferma senza che si accendesse un rosso. Un
// gate costruito cosi' protegge il passato; il presente lo guarda solo se
// qualcuno si ricorda di aggiungere la riga.
//
// Sotto ci sono due famiglie di controlli, e la seconda e' quella che conta.
// ─────────────────────────────────────────────────────────────────────────────

// ── 1. LE CHIUSURE DELLE RELEASE 45-48, CON LA PROVA CHE LE COPRE ───────────
check(
  roadmap.includes("RELEASE 2026.07.29-45") &&
    continua.includes("il telefono, gli export, e tre prove che mentivano") &&
    changelog.includes("2026.07.29-45") &&
    existsSync(resolve(root, "e2e/smoke-touch-layers.mjs")) &&
    pkg.includes("e2e/smoke-touch-layers.mjs"),
  "la release 45 e' registrata ovunque e i livelli col dito hanno la loro prova",
);
// 2h: l'indirizzo delle suite nasce in UN posto solo. Se tornasse scritto a
// mano nelle prove, due sessioni sulla stessa macchina tornerebbero a
// interrogare il server l'una dell'altra — e il caso peggiore non e' un rosso,
// e' un VERDE per il motivo sbagliato.
check(
  existsSync(resolve(root, "e2e/e2e-base.mjs")) &&
    read("scripts/staging.mjs").includes("E2E_BASE_URL: BASE_URL") &&
    read("e2e/test-roadmap.mjs").includes('from "./e2e-base.mjs"'),
  "l'indirizzo delle suite nasce in e2e-base.mjs e viene passato dallo staging",
);
check(
  roadmap.includes("RELEASE 2026.07.29-46") &&
    continua.includes("RELEASE 2026.07.29-46") &&
    changelog.includes("2026.07.29-46") &&
    ["e2e/smoke-command-palette.mjs", "e2e/smoke-campaign.mjs", "e2e/smoke-upload-guard.mjs"].every(
      (file) => existsSync(resolve(root, file)) && pkg.includes(file),
    ),
  "la release 46 e' registrata ovunque: Ctrl+K, campagne e guardia sul caricamento",
);
// 2d: il limite delle foto. Una foto di telefono pesa 3-12 MB; a 4 MB il
// caricamento RIFIUTAVA in silenzio, che non e' «rotto» ma per chi preme il
// pulsante e' peggio. Se il numero tornasse indietro, tornerebbe il difetto.
check(
  read("src/lib/upload-limits.ts").includes("MAX_UPLOAD_MB = 16") &&
    read("src/features/editor/components/image-sidebar.tsx").includes("MAX_UPLOAD_MB"),
  "il limite di caricamento resta adatto alle foto del telefono (16 MB), e si vede",
);
check(
  roadmap.includes("RELEASE 2026.07.29-47") &&
    continua.includes("un megabyte, e tre difetti che vedevo solo io") &&
    changelog.includes("2026.07.29-47") &&
    ["e2e/smoke-fit-box.mjs", "e2e/smoke-flip.mjs"].every(
      (file) => existsSync(resolve(root, file)) && pkg.includes(file),
    ),
  "la release 47 e' registrata ovunque: «adatta il riquadro» e «specchia» hanno la prova",
);
check(
  roadmap.includes("RELEASE 2026.07.29-48") &&
    continua.includes("quattro guasti, una causa sola") &&
    changelog.includes("2026.07.29-48") &&
    ["e2e/smoke-filter-preview.mjs", "e2e/smoke-thumbs-tainted.mjs"].every(
      (file) => existsSync(resolve(root, file)) && pkg.includes(file),
    ),
  "la release 48 e' registrata ovunque: anteprime degli effetti e miniature col foglio sporco",
);
// Lo sfondo ricostruito senza fantasmi era una voce della coda PUBBLICA. E'
// chiusa dal 27/7 allargando la maschera oltre l'alone della matte: se
// `dilateMask` sparisse, la voce andrebbe riaperta — e finche' il codice c'e',
// la coda non deve prometterla.
check(
  read("src/lib/inpaint.ts").includes("export function dilateMask") &&
    existsSync(resolve(root, "tests/inpaint-ghost.test.ts")),
  "lo sfondo senza fantasmi ha il codice che lo chiude e la prova che misura i pixel",
);

// ── 2. I CONTROLLI AL CONTRARIO: LA CODA NON PUO' PROMETTERE IL PASSATO ─────
// Questi sono i controlli che il 29/7 mancavano. Un controllo che pretende una
// riga protegge una consegna; solo un controllo che VIETA una riga si accorge
// che una promessa e' diventata una bugia.
//
// Regola per il futuro: quando una voce della coda pubblica viene consegnata,
// la si sposta in `delivered` E si aggiunge qui la sua frase. Costa dieci
// secondi e impedisce che quella riga torni indietro fra due release.
const PROMESSE_GIA_CONSEGNATE = [
  // Rel. 43 + 45 + 47 — le tre segnalazioni del telefono (2b, 2c, 2a).
  ["il «+» che non crea", "Il tasto «+» in alto porta alla schermata iniziale invece di creare"],
  // Rel. 46 — limite a 16 MB e messaggio d'errore (2d).
  ["il caricamento muto", "Oggi un caricamento che fallisce non mostra nessun messaggio"],
  // Chiusa il 27/7 — la ricostruzione parte da pixel di solo sfondo.
  ["lo sfondo coi fantasmi", "In arrivo: ricostruzione che parte dal vuoto invece che dal soggetto"],
  // Rel. 26 + 43 + 46 — testata, tre percorsi, «da completare», Ctrl+K.
  ["il Creative Cockpit da costruire", "una barra comandi con Ctrl+K che non cerca soltanto ma esegue"],
  // Rel. 46 — quattro formati da un disegno solo.
  ["i pacchetti campagna", "descrivi l'iniziativa una volta e ottieni post, storia, locandina"],
  // Rel. 34 — scorciatoie, gomma, pressione della penna.
  ["le rifiniture del timbro", "Timbro clone: scorciatoie da tastiera per la dimensione del pennello"],
  // Rel. 35 — le tre voci piu' vecchie del blocco B, chiuse insieme.
  ["il mockup di prodotto", "Mockup di prodotto: il tuo disegno su una maglietta, una confezione, uno schermo"],
  ["la penna con curve", "Strumento penna con curve, per chi disegna un logo da zero"],
];
for (const [nome, frase] of PROMESSE_GIA_CONSEGNATE) {
  check(
    !publicPage.includes(frase),
    `la coda pubblica non ripropone ${nome} (consegnato: la frase deve stare in delivered)`,
  );
}
// Il documento per gli assistenti esterni: sotto «Cosa manca DAVVERO» elencava
// cinque cose su sei gia' fatte. E' il danno peggiore in proporzione, perche'
// quel file esiste APPOSTA perche' un assistente non riproponga il fatto.
// Si vieta la RIGA D'APERTURA dell'elenco vecchio, non i nomi delle funzioni:
// quei nomi devono poter restare nel riquadro che spiega l'errore, altrimenti
// la spiegazione andrebbe cancellata insieme al difetto. E' la stessa trappola
// gia' pagata due volte cercando una stringa nel sorgente e pescando il
// commento che spiega perche' e' stata tolta.
// La DATA non si scrive a mano nel controllo (corretto il 30/7): pretendeva
// «riverificato il 29/7» e alla prima riverifica successiva e' diventato rosso
// per il motivo sbagliato — la riga era stata aggiornata proprio come si deve.
// Si chiede che ci SIA una riverifica contro il repository, con qualunque data:
// un numero scritto a mano in un controllo invecchia in silenzio.
check(
  !chatgpt.includes("Cosa manca DAVVERO (analisi del 26/7 su fonti primarie") &&
    /riverificato il \d{1,2}\/\d{1,2} contro il repository/.test(chatgpt),
  "«Cosa manca DAVVERO» non elenca piu' lavori consegnati",
);
// La data stampata accanto alla versione era ferma di due giorni: la versione e'
// una costante controllata, la data era testo libero che nessuno guardava. Ora
// deve coincidere con quella dichiarata in cima a ROADMAP.md.
const DATA_ROADMAP = roadmap.match(/> Aggiornata: \*\*([^*]+)\*\*/)?.[1]?.trim();
check(
  Boolean(DATA_ROADMAP) && publicPage.includes(`const UPDATED_AT = "${DATA_ROADMAP}"`),
  `la roadmap pubblica dichiara la stessa data di ROADMAP.md (${DATA_ROADMAP})`,
);

// ═══════════════════════════════════════════════════════════════════════════
// IL DIARIO: DUE NUMERI UGUALI NELLO STESSO GIORNO, E UNA DATA FERMA (9/8)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL PRIMO DIFETTO: OTTO COLLISIONI ──
// L'8 agosto due sessioni hanno lavorato sullo stesso clone e hanno numerato i
// blocchi **in parallelo**: sette coppie con lo stesso numero in un giorno solo,
// piu' una il 7/8. «Il sedicesimo blocco» smetteva di indicare qualcosa.
// ⚠️ E la riparazione ha rivelato una cosa che vale piu' della riparazione: la
// posizione nel file NON e' l'ordine vero. Ogni sessione inserisce sopra il
// PROPRIO blocco precedente, non in cima al file, quindi le due colonne si
// intrecciano — misurato: «la schermata di consenso» (commit delle 23:15) sta
// PIU' IN BASSO di un blocco delle 23:07. I numeri sono stati rifatti sull'ora
// del commit letta da git, non sulla posizione: era l'unica misura disponibile.
//
// ── PERCHE' IL CONTROLLO E' SUL GIORNO E NON SULLA SEQUENZA ──
// Pretendere «primo, secondo, terzo senza salti» obbligherebbe a rinumerare
// tutto il giorno ogni volta che una sessione ne inserisce uno: due sessioni si
// romperebbero a vicenda il gate. L'unicita' invece regge il parallelismo —
// basta che chi scrive guardi che il numero non sia gia' preso.
const BLOCCHI_DIARIO = [
  ...continua.matchAll(/^## (\d{1,2} [a-zà-ù]+ \d{4})[^(\n]*\(([a-zà-ù]+) blocco/gm),
];
const CHIAVI_BLOCCHI = BLOCCHI_DIARIO.map((m) => `${m[1]} · ${m[2]}`);
const blocchiDoppi = [
  ...new Set(CHIAVI_BLOCCHI.filter((k, i) => CHIAVI_BLOCCHI.indexOf(k) !== i)),
];
check(
  BLOCCHI_DIARIO.length > 0 && blocchiDoppi.length === 0,
  `nessun giorno di CONTINUA.md ha due blocchi con lo stesso numero (doppi: ${blocchiDoppi.join(" | ") || "nessuno"})`,
);

// ── IL SECONDO DIFETTO: LA DATA IN CIMA ERA FERMA DI SEI GIORNI ──
// `CONTINUA.md` diceva «Aggiornato: 3 agosto» sopra venti blocchi piu' recenti,
// e la stessa data era stampata sulla **roadmap pubblica**. Il controllo che
// c'era legava la data alla VERSIONE — ma dal 3/8 le consegne escono senza
// numero di release, quindi la versione non si muove piu' e legarcisi non
// misurava niente. La data ora si lega al **blocco piu' recente del diario**,
// che e' l'unica cosa che si muove per forza a ogni consegna.
// ⚠️ Si prende il massimo, non la prima riga: per il difetto qui sopra il
// blocco in cima al file non e' sempre il piu' recente.
const MESI_IT = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];
const DATE_DIARIO = [...continua.matchAll(/^## (\d{1,2}) ([a-zà-ù]+) (\d{4})/gm)]
  .map((m) => ({
    testo: `${Number(m[1])} ${m[2]} ${m[3]}`,
    ordine: Number(m[3]) * 10000 + (MESI_IT.indexOf(m[2]) + 1) * 100 + Number(m[1]),
    mese: MESI_IT.indexOf(m[2]),
  }))
  .filter((d) => d.mese >= 0);
const BLOCCO_PIU_RECENTE = DATE_DIARIO.reduce(
  (a, b) => (b.ordine > a.ordine ? b : a),
  DATE_DIARIO[0] ?? { testo: "", ordine: 0 },
);
const DATA_CONTINUA = continua.match(/^> Aggiornato: \*\*([^*]+)\*\*/m)?.[1]?.trim();
check(
  Boolean(DATA_CONTINUA) && DATA_CONTINUA === BLOCCO_PIU_RECENTE.testo,
  `CONTINUA.md dichiara la data del suo blocco piu' recente (dice: ${DATA_CONTINUA ?? "niente"}, il blocco piu' recente e' del ${BLOCCO_PIU_RECENTE.testo || "nessuno"})`,
);

// ⚠️ 17/8, il buco che ha lasciato la roadmap pubblica al 14 agosto per tre
// giorni nonostante due controlli verdi: i legami erano due COPPIE separate
// (CONTINUA<->diario e ROADMAP<->pagina pubblica), e ogni coppia poteva
// invecchiare da sola. ROADMAP.md dichiarava da settimane che la data era
// legata al diario, ma il controllo non esisteva. Adesso si': la data che
// legge chiunque passi dal sito non puo' restare indietro rispetto al diario.
check(
  Boolean(DATA_ROADMAP) && DATA_ROADMAP === BLOCCO_PIU_RECENTE.testo,
  `la data di ROADMAP.md e della roadmap pubblica e' quella del blocco piu' recente del diario (ROADMAP dice: ${DATA_ROADMAP ?? "niente"}, il blocco e' del ${BLOCCO_PIU_RECENTE.testo || "nessuno"})`,
);

// ═══════════════════════════════════════════════════════════════════════════
// /rimuovi-sfondo NON PUO' TORNARE A ESSERE UNA FINTA (9/8)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// La pagina era un PROTOTIPO spedito in produzione: `toResult()` aspettava 1,7
// secondi e scopriva un risultato disegnato in CSS, il pulsante di download
// cambiava etichetta senza scaricare niente, e la zona di rilascio dichiarava
// «fino a 40 MB» contro un limite vero di 16. Pubblica, nella sitemap, e nessun
// controllo la guardava: l'audit SEO legge la sitemap e verifica i METADATI —
// vedeva una pagina perfetta perche' guardava le cose giuste sul piano
// sbagliato.
//
// ── COSA GUARDANO QUESTI CONTROLLI ──
// Non che la pagina «funzioni» (quello lo prova `smoke-rimuovi-sfondo` in
// browser), ma che non possa tornare a MENTIRE: niente file HTML iniettato,
// nessun numero scritto a mano, il download che e' un file vero, e il motore
// caricato con `import()` — perche' uno statico rimetterebbe transformers.js
// nel pacchetto di una pagina di marketing.
const pagRs = read("src/app/(marketing)/rimuovi-sfondo/page.tsx");
const strumentoRs = read("src/app/(marketing)/rimuovi-sfondo/strumento-sfondo.tsx");
check(
  !existsSync(resolve(root, "src/app/(marketing)/rimuovi-sfondo/_rs.html")) &&
    !/toResult|dangerouslySetInnerHTML=\{\{ __html: html/.test(pagRs),
  "/rimuovi-sfondo non ha piu' il prototipo iniettato ne' il risultato simulato",
);
check(
  /import\("@\/lib\/remove-bg"\)/.test(strumentoRs) &&
    !/^import .*from "@\/lib\/remove-bg"/m.test(strumentoRs),
  "il motore di scontorno arriva con import() e non nel pacchetto della pagina",
);
// Il download e' un `<a download>`: un pulsante che cambia etichetta puo'
// fingere, un file scritto dal browser no.
check(
  /href=\{dopo\}[\s\S]{0,80}download="/.test(strumentoRs),
  "il download di /rimuovi-sfondo e' un file vero, non un'etichetta che cambia",
);
// I due numeri della pagina sono DERIVATI: il limite dalla costante degli
// upload, il peso del modello dalla tabella che ne verifica l'impronta.
check(
  /MAX_UPLOAD_MB/.test(pagRs) && /VERIFIED_MODELS\[/.test(pagRs) && !/40 MB/.test(pagRs),
  "il limite e il peso del modello si derivano dal codice, non sono scritti a mano",
);
// E la prova in browser esiste ed e' registrata: una suite che non gira non
// fallisce (e' la ragione per cui `e2e/suite-groups.mjs` esiste).
check(
  existsSync(resolve(root, "e2e/smoke-rimuovi-sfondo.mjs")) &&
    read("package.json").includes("e2e/smoke-rimuovi-sfondo.mjs"),
  "la prova in browser di /rimuovi-sfondo esiste ed e' in package.json",
);
// ── LA PROVA DEL CARICAMENTO NON PUO' TORNARE AD ASPETTARE UNA PAROLA ───────
// Il 29/7 il ramo principale era rosso per un'ora intera: la prova
// cercava «riprova» per dieci secondi e «again» solo dopo. Su CI, che parla
// inglese, i primi dieci secondi finivano a vuoto e l'avviso — che vive 4,2
// secondi, misurati — era gia' sparito. Passava sulla macchina di chi l'aveva
// scritta, falliva ovunque altro. Terza volta che una parola tradotta rende
// rosso un ramo verde (dopo `aria-label="menu"` e «senza titolo»).
check(
  read("e2e/smoke-upload-guard.mjs").includes('[data-sonner-toast][data-type="error"]') &&
    !read("e2e/smoke-upload-guard.mjs").includes('aspettaTesto("riprova"'),
  "la prova del caricamento si aggancia al tipo dell'avviso, non a una parola tradotta",
);

// E la release che ha riallineato tutto va registrata come le altre, altrimenti
// fra un mese sembra che le code si siano sistemate da sole.
check(
  roadmap.includes("RELEASE 2026.07.29-49") &&
    continua.includes("il ramo rosso, e le code") &&
    stato.includes("code dicevano il passato") &&
    changelog.includes("2026.07.29-49") &&
    publicPage.includes("Questa pagina è stata riallineata"),
  "la release 49 e' registrata ovunque, roadmap pubblica compresa",
);
// ── UNA CORREZIONE CHE NON DEVE POTER TORNARE INDIETRO ─────────────────────
// `CONTINUA.md` dichiarava, nella voce della release 48, che «finche' e' rossa
// Vercel non pubblica». E' FALSO, misurato il 29/7:
//   gh api repos/MarcoDeliaBot/immaginia/commits/2e95898/status -> Vercel=success
// su un commit il cui Quality e' fallito; e la release 49 e' andata live in due
// minuti con Quality ancora in corso. Vercel costruisce a ogni push,
// indipendentemente da GitHub Actions.
//
// La riga sbagliata era rimasta un giorno intero ed e' stata ripetuta da chi
// l'ha letta (io). Questo controllo pretende che la smentita resti scritta:
// senza, la prossima rilettura ripesca la frase vecchia — sta ancora li',
// barrata, ed e' giusto che ci resti perche' spiega da dove nasceva l'errore.
//
// ⚠️ RISCRITTO SUBITO, PERCHE' LA PRIMA VERSIONE ERA ROSSA SOLO IN CI.
// Cercava una frase che ATTRAVERSA un a capo («...continua a non\nfunzionare»).
// Su Windows i file hanno CRLF, quindi la ricerca non trovava niente e il
// controllo passava; su Linux hanno LF, la trovava, e il controllo falliva.
// Verde sulla macchina di chi l'ha scritto, rosso in CI: **la stessa famiglia
// del difetto che questa release e' nata per correggere**, ripetuta nello
// stesso commit che la raccontava.
//   Regola, adesso scritta: **un controllo non cerca mai attraverso un a
//   capo.** Un a capo non e' un carattere, e' una convenzione di sistema
//   operativo — e nel testo, dove va a capo una frase, e' un caso.
//
// E la regola vera non era «la frase non deve esserci»: la frase sbagliata
// RESTA, barrata, perche' spiega da dove nasceva l'errore. Deve solo non
// comparire mai SENZA la barratura — che si verifica contando, su una riga
// sola, quindi indipendentemente da come il sistema va a capo.
const FRASE_SBAGLIATA = "Finche' e' rossa Vercel non pubblica";
const volteScritta = continua.split(FRASE_SBAGLIATA).length - 1;
const volteBarrata = continua.split("~~" + FRASE_SBAGLIATA).length - 1;
check(
  continua.includes("Vercel costruisce a ogni push") &&
    roadmap.includes("Vercel costruisce a ogni push") &&
    volteScritta > 0 &&
    volteScritta === volteBarrata,
  `la frase sbagliata su Vercel compare solo barrata, con la smentita accanto (${volteBarrata}/${volteScritta})`,
);
// E il motivo per cui il rosso conta lo stesso, che e' un altro: si pubblica
// senza rete. Se sparisse, «la CI e' rossa» tornerebbe a sembrare un dettaglio.
check(
  roadmap.includes("si sta pubblicando senza rete") && stato.includes("si pubblica senza rete"),
  "resta scritto perche' un ramo rosso conta anche se il deploy parte lo stesso",
);

// ── NESSUN CONTROLLO PUO' CERCARE ATTRAVERSO UN A CAPO ──────────────────────
// Regola nata il 29/7 da un difetto vero, e resa automatica perche' ricordarsela
// non è bastato: la prima versione del controllo qui sopra cercava una frase che
// attraversava un a capo. Su Windows i file hanno CRLF, quindi non la trovava e
// il controllo passava; su Linux hanno LF, la trovava, e il ramo diventava
// rosso. Un a capo non e' un carattere del testo: e' una convenzione del sistema
// operativo, e per di piu' dove va a capo una frase in un documento e' un caso —
// basta riscrivere un paragrafo e un controllo del genere cambia esito da solo.
//
// Questo guarda il PROPRIO sorgente. Non e' ricorsione: e' l'unico punto in cui
// il difetto puo' rientrare, perche' e' qui che si scrivono le stringhe cercate.
{
  const sorgente = read("scripts/check-roadmap-consistency.mjs");
  // Righe di CODICE, non commenti: la spiegazione qui sopra nomina `\n` apposta
  // e cancellarla per far passare il controllo sarebbe la trappola gia' pagata
  // due volte (cercare nel sorgente e pescare il commento che spiega perche').
  const colpevoli = sorgente
    .split(/\r?\n/)
    .map((riga, i) => [i + 1, riga])
    .filter(([, riga]) => !riga.trim().startsWith("//"))
    .filter(([, riga]) => /\.includes\((["'])(?:(?!\1)[^\\]|\\.)*\\n/.test(riga));
  check(
    colpevoli.length === 0,
    `nessun controllo cerca attraverso un a capo${
      colpevoli.length ? ` (righe: ${colpevoli.map(([n]) => n).join(", ")})` : ""
    }`,
  );
}

// ── Release 50 (29/7) — le cinque viste filtrano DAVVERO ────────────────────
// La cosa che non deve poter tornare: `view2` letto solo per colorare la
// linguetta. Il controllo non guarda il componente (dove la stringa
// comparirebbe comunque nel commento che spiega il difetto): guarda che il
// filtro ESISTA come modulo, che abbia le sue prove, e che il componente lo
// CHIAMI davvero.
check(
  existsSync(resolve(root, "src/features/dashboard/project-views.ts")) &&
    existsSync(resolve(root, "tests/project-views.test.ts")) &&
    read("src/app/(dashboard)/projects-view.tsx").includes("filtraPerVista(props.items, props.view2"),
  "le cinque viste passano da un filtro vero, non solo dal colore della linguetta",
);
// La prova in browser conta le SCHEDE. Una che guardasse lo stato attivo
// sarebbe stata verde per tutti i due giorni in cui il difetto c'era.
check(
  existsSync(resolve(root, "e2e/smoke-project-views.mjs")) &&
    pkg.includes("e2e/smoke-project-views.mjs") &&
    read("e2e/smoke-project-views.mjs").includes("non lo stesso cinque volte"),
  "la prova in browser delle viste esiste, gira in CI e conta le schede",
);
// I dati dell'anteprima devono contenere il caso DIFFICILE: senza un progetto
// vecchio, uno preferito e uno condiviso, la prova sarebbe verde anche con la
// vista rotta. E' il difetto che l'ha resa inutile fino al 29/7.
check(
  (() => {
    const preview = read("src/app/dev/dashboard-preview/page.tsx");
    return (
      preview.includes("starred: true") &&
      preview.includes("sharedWithMe: true") &&
      preview.includes("isPublic: true")
    );
  })(),
  "l'anteprima di sviluppo contiene i casi che rendono la prova capace di fallire",
);
// «Condivisi con te» significa DI UN ALTRO: senza quel confronto la sezione
// direbbe il falso su chi ha fatto il lavoro.
check(
  read("src/app/api/[[...route]]/team.ts").includes('p."userId" <> ${me}') &&
    existsSync(resolve(root, "src/features/projects/api/use-shared-with-me.ts")),
  "«condiviso con me» esclude i progetti miei, e ha la sua chiamata dedicata",
);
check(
  roadmap.includes("RELEASE 2026.07.29-50") &&
    continua.includes("le cinque viste non filtravano niente") &&
    stato.includes("Le cinque viste non filtravano niente") &&
    changelog.includes("2026.07.29-50") &&
    publicPage.includes("adesso filtrano davvero"),
  "la release 50 e' registrata ovunque, roadmap pubblica compresa",
);
// La richiesta del 29/7 di Marco: se sparisse, resterebbe un titolo senza la
// diagnosi che dice che il lavoro e' «collegare», non «costruire».
check(
  roadmap.includes("scegliere il SOCIAL, non i pixel") &&
    roadmap.includes("non è montato in nessuna pagina"),
  "la richiesta «scegli il social» del 29/7 e' registrata con la sua diagnosi",
);

// ── Release 51 (29/7) — «Post social» CHIEDE dove pubblichi ─────────────────
// Le tre cose che, se sparissero, riporterebbero il difetto:
// · il pulsante deve chiamare il menu, non creare direttamente;
// · le misure devono restare in UN posto solo (due elenchi = uno resta
//   indietro, e una misura sbagliata non da' errore: si scopre a
//   pubblicazione fatta);
// · `banner.tsx` non deve tornare: era un file che sembrava una porta e non lo
//   era, e per giorni ha fatto credere che il menu fosse raggiungibile.
check(
  existsSync(resolve(root, "src/lib/social-formats.ts")) &&
    read("src/components/new-design-dialog.tsx").includes("FORMATI_SOCIAL") &&
    !existsSync(resolve(root, "src/app/(dashboard)/banner.tsx")),
  "le misure dei social stanno in un posto solo, e la porta finta e' stata tolta",
);
check(
  read("src/app/(dashboard)/cockpit/create-card.tsx").includes("onPickSocial") &&
    read("src/app/(dashboard)/cockpit/cockpit-header.tsx").includes("<SocialPicker"),
  "«Post social» apre il menu delle reti, ed e' montato dove il pulsante vive",
);
// La prova segue il PULSANTE: un controllo sull'esistenza del componente
// sarebbe stato verde anche quando il menu era irraggiungibile.
check(
  existsSync(resolve(root, "e2e/smoke-social-picker.mjs")) &&
    pkg.includes("e2e/smoke-social-picker.mjs") &&
    read("e2e/smoke-social-picker.mjs").includes("prima del clic il menu non c'e'"),
  "la prova del menu social esiste, gira in CI e segue il pulsante",
);
check(
  roadmap.includes("RELEASE 2026.07.29-51") &&
    continua.includes("chiede dove pubblichi") &&
    stato.includes("chiede dove pubblichi") &&
    changelog.includes("2026.07.29-51") &&
    publicPage.includes("adesso scegli DOVE pubblichi"),
  "la release 51 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 52 (29/7) — Cestino raggiungibile, e un logo solo ──────────────
// Due difetti gia' visti in questo progetto, segnalati da Marco guardando la
// Dashboard: un `<Link>` alla pagina su cui si e' gia' (identico al «+» della
// voce 2b) e un logo dentro un logo (identico alla release 37).
// ⚠️ RISCRITTO IL 6/8, e il motivo è la trappola già pagata quattro volte in
// questo file: **una stringa cercata nel sorgente non distingue il codice dalla
// prosa che lo descrive**. Questo controllo cercava `cestino=1` in
// `sidebar-routes.tsx`; dopo la correzione quella stringa c'è ancora — dentro
// il COMMENTO che spiega perché il vecchio indirizzo è stato abbandonato.
// Sarebbe rimasto verde raccontando una cosa non più vera.
// Adesso guarda forme che in un commento non compaiono: la voce di `DEST` col
// suo `href`, e la lettura di `searchParams` nel server component.
//
// Perché `/cestino` e non più `/dashboard?cestino=1`: verso lo STESSO percorso
// con un'altra query la navigazione di Next si perde ~1 volta su 3 (misurato
// 6/8, dieci giri; ogni voce verso un percorso diverso arriva sempre). Il
// vecchio indirizzo continua a funzionare, ed è il terzo controllo.
check(
  read("src/app/(dashboard)/sidebar-routes.tsx").includes('href: "/cestino"') &&
    read("src/app/(dashboard)/cestino/page.tsx").includes("<DashboardClient cestino") &&
    read("src/app/(dashboard)/dashboard/page.tsx").includes("await searchParams"),
  "il Cestino ha un percorso suo, e il vecchio indirizzo lo legge il server",
);
// E la prova che lo verifica NON si aggancia alla parola tradotta. Cercava un
// `<a>` col testo /cestino/i: verde in locale, rossa in CI, perche' il
// dizionario si carica dopo il mount e li' la voce diceva ancora «Trash».
// Secondo caso identico dopo quello del menu delle schede (27/7): questa volta
// il controllo entra insieme alla correzione, non dopo il prossimo ramo rosso.
// ⚠️ Stessa storia della voce qui sopra: dal 5/8 il testId e' assegnato in
// `DEST` (`? "sidebar-trash" :`) invece che come attributo scritto a mano, e la
// prova lo qualifica con `.nav-desktop` perche' adesso l'id esiste in DUE punti
// del DOM — mobile e desktop, superfici alternative mai visibili insieme.
// Pretendere il selettore NUDO avrebbe spinto a rendere globale l'id nel
// prodotto per far contento un gate: si aggiorna la sonda, non il prodotto.
check(
  read("src/app/(dashboard)/sidebar-routes.tsx").includes('"sidebar-trash"') &&
    read("e2e/smoke-project-views.mjs").includes('.nav-desktop [data-testid="sidebar-trash"]') &&
    !read("e2e/smoke-project-views.mjs").includes("/cestino/i.test"),
  "la prova del Cestino si aggancia a un id stabile, non alla parola tradotta",
);
// Il Wordmark contiene gia' la sua stella: accanto non ce ne va un'altra.
// Si controlla che i due si ESCLUDANO per larghezza, non che esistano.
check(
  read("src/app/(dashboard)/dashboard-header.tsx").includes('<Spark className="size-7 text-primary lg:hidden" />') &&
    read("e2e/smoke-project-views.mjs").includes("il marchio in testata compare una volta sola"),
  "il marchio in testata non e' piu' doppio, e una prova lo CONTA",
);
check(
  roadmap.includes("RELEASE 2026.07.29-52") &&
    changelog.includes("2026.07.29-52") &&
    publicPage.includes("compariva due volte"),
  "la release 52 e' registrata ovunque, roadmap pubblica compresa",
);

// ═══════════════════════════════════════════════════════════════════════════
// CONTROLLI STRUTTURALI — quelli che NON vanno riscritti a ogni release
// ═══════════════════════════════════════════════════════════════════════════
//
// Tutto quello che sta sopra e' una stringa congelata scritta a mano, una per
// release. Il 29/7 (release 49) avevo gia' scritto perche' non basta: «un gate
// scritto una riga per volta protegge il passato, non il presente» — le
// release nuove non hanno controlli finche' qualcuno non li scrive, quindi le
// loro dimenticanze non possono contraddire niente.
//
// La prova che avevo ragione e' arrivata due release dopo: il **blog** e'
// andato in produzione il 29/7 — due pagine pubbliche, in sitemap, con un
// articolo vero — e questo gate era verde 124/124 mentre nessuna roadmap lo
// nominava e **nessuna pagina del sito lo collegava**.
//
// Questi due controlli si derivano dai file invece di elencare frasi: valgono
// per la superficie che verra' aggiunta domani, senza che nessuno se ne ricordi.
const sitemap = read("src/app/sitemap.ts");
const rottePubbliche = [
  ...new Set(
    [...sitemap.matchAll(/url: `\$\{SITE\}(\/[a-z0-9-]+)`/g)].map((m) => m[1]),
  ),
].sort();

// 1 · OGNI ROTTA PUBBLICA HA UNA PORTA.
// Una pagina che sta solo nella sitemap e' raggiungibile da Google e da chi ne
// conosce l'indirizzo: per tutti gli altri non esiste. E' successo quattro
// volte (bacchetta magica rel. 19, pagine-strumento rel. 25, menu dei social
// rel. 51, blog 29/7), e ogni volta il codice era giusto e finito.
// Le fonti sono le superfici che portano la navigazione pubblica: la home,
// la home localizzata, il guscio delle pagine-strumento e il piede
// ricostruito per lingua (25/8: `/integrations` vive SOLO nel footer
// inglese, che non sta in _landing.html — si riscrive in landing-editorial).
const collegamenti = [
  "src/app/(marketing)/_landing.html",
  "src/app/(marketing)/localized-landing.tsx",
  "src/features/marketing/tool-landing.tsx",
  "src/lib/landing-editorial.ts",
]
  .map((path) => read(path))
  .join("\n");
const orfane = rottePubbliche.filter((r) => !collegamenti.includes(`href="${r}"`));
check(
  rottePubbliche.length >= 15 && orfane.length === 0,
  `ogni rotta pubblica della sitemap e' collegata da una pagina (${rottePubbliche.length} rotte, orfane: ${orfane.join(", ") || "nessuna"})`,
);

// 2 · IL BLOG E' UNA SUPERFICIE PUBBLICA, QUINDI STA NELLE CODE.
// Il controllo speculare di quello sopra: esistere e non essere scritto da
// nessuna parte e' come non esistere per chi riprende il lavoro. CONTINUA.md e'
// «la memoria del progetto»: se non lo nomina, la prossima sessione non sa che
// c'e' e rischia di riscriverlo.
check(
  roadmap.includes("/blog") &&
    continua.includes("/blog") &&
    changelog.includes("blog") &&
    stato.includes("/blog") &&
    chatgpt.includes("blog"),
  "il blog e' registrato in ROADMAP, CONTINUA, changelog pubblico, STATO e guida esterna",
);

// 3 · LE VOCI CHIUSE NON RESTANO APERTE NELLE CODE (controlli al contrario).
// Stessa famiglia degli otto aggiunti dalla release 49, e purtroppo per lo
// stesso motivo: la release 50 ha CHIUSO le sezioni dell'elenco progetti (voce
// 1) e tre code hanno continuato a prometterle. Chi legge una coda che
// ripropone il fatto smette di fidarsi anche delle righe giuste.
check(
  !stato.includes("<b>Sezioni dell&apos;elenco progetti</b>") &&
    !chatgpt.includes("sezioni nell'elenco progetti,"),
  "le sezioni dell'elenco progetti (chiuse dalla rel. 50) non sono piu' in coda",
);
// La voce 2i ha consegnato la misura e la separazione: la coda non puo' piu'
// dire «da valutare il costo in byte», perche' e' stato valutato e scritto.
check(
  !stato.includes("da misurare prima il costo in byte") &&
    roadmap.includes("separa-oggetti"),
  "la voce 2i porta la misura fatta, non la misura da fare",
);

// ── Release 53 (29/7) — il ramo rosso, il blog senza porta, l'ultimo accesso ──
check(
  read("src/lib/server/admin-migrations.ts").includes("user.lastSeenAt") &&
    read("src/auth.ts").includes("registraAccesso") &&
    read("src/app/admin/admin-sections.tsx").includes("Ultimo accesso"),
  "l'ultimo accesso si migra, si scrive e si vede nel pannello",
);
check(
  read("tests/blog.test.ts").includes("social-formats") &&
    read("e2e/smoke-blog.mjs").includes('footer a[href="/blog"]'),
  "la prova delle misure guarda il prodotto, e quella del blog parte dalla home",
);
check(
  roadmap.includes("RELEASE 2026.07.29-53") &&
    changelog.includes("2026.07.29-53") &&
    publicPage.includes("ultimo accesso"),
  "la release 53 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 54 (29/7) — un file dell'utente non e' una pagina nostra ────────
// Segnalazione di Google Search Console: «pagine ingannevoli». Dal 29/7 i file
// caricati si servono da www.immaginia.com, e fra i tipi accettati c'era
// `image/svg+xml`: un SVG e' XML, puo' contenere `<script>`, e la CSP globale
// del sito autorizza l'inline dalla nostra origine. Chiunque avesse un account
// poteva pubblicare una finta pagina di accesso col nostro dominio nella barra.
check(
  !read("src/app/api/upload/route.ts").includes('"image/svg+xml": "svg"'),
  "il caricamento non accetta piu' SVG (l'editor li importa dal computer)",
);
// Si guarda il VALORE della costante, non il testo del file: la prima versione
// di questo controllo cercava «allow-same-origin» in tutto il sorgente e
// pescava il commento che spiega perche' e' stata esclusa. E' la trappola gia'
// scritta in CLAUDE.md — «cercare la stringa nel sorgente pesca il commento che
// spiega perche' e' stata tolta» — e ci sono cascato scrivendola.
check(
  read("src/lib/server/file-headers.ts").includes(
    `CSP_FILE_UTENTE = "default-src 'none'; sandbox"`,
  ) &&
    read("src/app/api/files/[...chiave]/route.ts").includes("serveFile") &&
    read("tests/file-headers.test.ts").includes("sandbox non deve concedere l'origine"),
  "ogni file dell'utente porta una CSP propria, con sandbox e senza origine",
);
check(
  roadmap.includes("RELEASE 2026.07.29-54") &&
    changelog.includes("2026.07.29-54") &&
    continua.includes("pagine ingannevoli"),
  "la release 54 e' registrata ovunque",
);

// ── Release 55 (30/7) — i primi tre della coda autonoma ─────────────────────
// Chiesti da Marco. Tre controlli di presenza e, soprattutto, TRE AL CONTRARIO:
// le voci chiuse non possono restare nelle code. E' la deriva che ho corretto
// il 29/7 e che era tornata due release dopo — stavolta il controllo entra
// insieme alla chiusura, non dopo il prossimo riallineamento.
check(
  read("src/features/quality/design-fix.ts").includes("correzioniDisegno") &&
    read("src/features/editor/utils/editor-quality-fix.ts").includes("correggiFoglio") &&
    read("src/features/editor/components/command-palette-shell.tsx").includes("quality-fix"),
  "il pulsante che corregge esiste, ed e' raggiungibile dalla tavolozza",
);
// Il confine (testo, colori e brand NON si toccano) e' la decisione di prodotto
// piu' importante della voce: si controlla che la prova che lo fissa esista.
check(
  read("tests/design-fix.test.ts").includes(
    "il correttore NON tocca testo, colori e brand",
  ) && read("tests/design-fix.test.ts").includes("dopo la correzione l'audit non segnala"),
  "il confine del correttore e il suo effetto hanno una prova ciascuno",
);
check(
  read("src/features/editor/utils/editor-touch-object.ts").includes("estraiOggettoToccato") &&
    read("src/features/editor/components/magic-layers-sidebar.tsx").includes(
      'data-testid="magic-layers-touch"',
    ),
  "si puo' indicare l'oggetto col dito, dal pannello Livelli Magici",
);
check(
  read("src/lib/gif-encoder.ts").includes("codificaGif") &&
    read("src/features/editor/types.ts").includes("animGifExport") &&
    read("e2e/smoke-gif.mjs").includes("il browser la DECODIFICA"),
  "la GIF si codifica, si scarica, e una prova la fa decodificare al browser",
);
// I tre al contrario: le voci chiuse fuori dalle code.
check(
  !stato.includes("<b>Il pulsante che corregge</b>") &&
    !stato.includes("<b>Export animato in GIF</b>") &&
    !stato.includes("<b>Livelli Magici, ultimo passo</b>"),
  "le tre voci chiuse dalla rel. 55 non sono piu' nella coda di STATO.html",
);
check(
  !chatgpt.includes("il pulsante che CORREGGE nel Controllo qualita'") &&
    !chatgpt.includes("export animato in GIF (il video c'e')"),
  "la guida esterna non ripropone le tre voci chiuse dalla rel. 55",
);
check(
  roadmap.includes("RELEASE 2026.07.30-55") &&
    changelog.includes("2026.07.30-55") &&
    continua.includes("2026.07.30-55") &&
    publicPage.includes("adesso CORREGGE"),
  "la release 55 e' registrata ovunque, roadmap pubblica compresa",
);

// ── L'AUDIT SEO SEGUE LA PORTA (30/7) ───────────────────────────────────────
// Era l'ultima suite rimasta scoperta dalla voce 2h: l'indirizzo stava scritto
// dentro lo script npm, quindi su `PORT=3100 npm run staging` interrogava la
// 3000. Per due giorni ha risposto «34 pagine, zero problemi» perche' su quella
// porta c'era un `next start` avanzato da una corsa precedente — il «verde
// falso» che la 2h temeva, arrivato dall'unica porta che era rimasta aperta.
//
// Due controlli, perche' i modi di sbagliare sono due: rimettere l'indirizzo
// nello script, o lasciare che il cancello ripieghi sulla PRODUZIONE (che
// misurerebbe il sito live invece del commit in prova).
const seoAudit = read("scripts/seo-audit.mjs");
check(
  !/seo-audit\.mjs http:\/\/localhost/.test(pkg) &&
    seoAudit.includes("process.env.BASE_URL") &&
    read(".github/workflows/quality.yml").includes('BASE_URL: "http://localhost:3000"'),
  "l'audit SEO prende l'indirizzo dall'ambiente, non dallo script npm",
);
check(
  seoAudit.includes('GATE ? "http://localhost:3000"'),
  "col cancello acceso l'audit SEO non ripiega sul sito live",
);

// ── Release 56 (30/7) — multi-brand, avatar fuori dal DB, CI parallela ──────
check(
  read("src/lib/server/admin-migrations.ts").includes("brand_kit.multi") &&
    read("src/features/brand/brand-kit.ts").includes("scegliAttivo") &&
    read("src/app/(dashboard)/brand-kit/brand-kit-client.tsx").includes(
      'data-testid="brand-switcher"',
    ),
  "il multi-brand ha migrazione, regola dell'attivo e selettore nel pannello",
);
// La regola dell'attivo e' la decisione di prodotto della voce: con piu' kit,
// «il primo che torna dal database» vuol dire «uno a caso, che cambia».
check(
  read("tests/brand-multi.test.ts").includes("l'attivo vince anche sul piu' recente"),
  "quale kit vince ha una prova, e non e' l'ordine del database",
);
// Si guarda che il pannello USI `toBlob` e chiami `/api/upload`, non che la
// parola `toDataURL` sia sparita dal file: la prima versione di questo controllo
// cercava proprio quella, e pescava il commento che spiega perche' e' stata
// tolta. E' la trappola scritta in CLAUDE.md, ed e' la TERZA volta che ci cado
// scrivendo un controllo — vale la pena che resti annotata qui.
const paginaAccount = read("src/app/(dashboard)/account/page.tsx");
check(
  read("src/lib/avatar-source.ts").includes("controllaAvatar") &&
    read("src/app/api/[[...route]]/users.ts").includes("avatar-invalido") &&
    paginaAccount.includes("cv.toBlob(") &&
    paginaAccount.includes('fetch("/api/upload"'),
  "l'avatar e' un indirizzo: rifiutato in API, e il pannello lo CARICA",
);
// I gruppi delle suite: qui si controlla che la fonte unica esista e che il
// workflow non sia tornato a elencarle. Il resto lo fa `test:suite-groups`.
check(
  read("e2e/suite-groups.mjs").includes("GRUPPI_SUITE") &&
    read("scripts/staging.mjs").includes("TUTTE_LE_SUITE") &&
    read(".github/workflows/quality.yml").includes("run-suite-group.mjs") &&
    !/npm run test:e2e:/.test(read(".github/workflows/quality.yml")),
  "l'elenco delle suite e' in un posto solo, e la CI chiama i gruppi",
);
check(
  roadmap.includes("RELEASE 2026.07.30-56") &&
    changelog.includes("2026.07.30-56") &&
    continua.includes("2026.07.30-56") &&
    publicPage.includes("piu' di un Brand Kit"),
  "la release 56 e' registrata ovunque, roadmap pubblica compresa",
);
// Al contrario: le tre voci chiuse fuori dalle code.
check(
  !stato.includes("<b>Multi-brand</b>") &&
    !stato.includes("Avatar fuori dal database (D4)") &&
    !stato.includes("<b>Controlli automatici in parallelo</b>"),
  "le tre voci chiuse dalla rel. 56 non sono piu' nella coda di STATO.html",
);

// ── Release 57 (30/7) — template col brand, blog dal pannello, aree admin ───
// La PORTA, e stavolta il controllo la guarda da sola. «Scrivere dal pannello
// senza che il sito legga» e' il difetto ripetuto quattro volte: qui si verifica
// che tutte e tre le superfici pubbliche passino dal modulo che UNISCE seme e
// database. Se una tornasse a leggere solo il seme, un articolo pubblicato
// smetterebbe di esistere per il sito — in silenzio, e verde.
const SUPERFICI_BLOG = [
  "src/app/(marketing)/blog/page.tsx",
  "src/app/(marketing)/blog/[slug]/page.tsx",
  "src/app/sitemap.ts",
];
// Si cerca la FUNZIONE chiamata, non il nome del file: `includes("blog-store")`
// sarebbe passato anche con un `blog-storeX` inesistente — provato, ed era
// verde. Un controllo troppo largo e' una verifica che passa per il motivo
// sbagliato, cioe' peggio di una che manca (regola del 27/7).
const senzaPorta = SUPERFICI_BLOG.filter(
  (f) =>
    !/import \{[^}]*(tuttiGliArticoli|articoloPubblico)[^}]*\} from "@\/lib\/server\/blog-store"/.test(
      read(f),
    ),
);
check(
  senzaPorta.length === 0,
  `ogni superficie pubblica del blog legge anche gli articoli salvati (senza porta: ${
    senzaPorta.join(", ") || "nessuna"
  })`,
);
// Si scarta, non si corregge: un blocco che non riconosciamo non deve arrivare
// a una pagina pubblica, e nemmeno essere «aggiustato» a meta'.
check(
  read("src/lib/blog-sanitize.ts").includes("sanificaArticolo") &&
    read("src/lib/server/blog-store.ts").includes("revalidateTag") &&
    read("src/app/api/[[...route]]/blog-admin.ts").includes("sanificaArticolo"),
  "gli articoli passano dal filtro in scrittura, e la cache si invalida",
);
// Le aree sono DATI: ogni `mostra("x")` del pannello deve esistere nell'elenco,
// altrimenti quella sezione non si vedrebbe mai — e un refuso non da' errore.
const paginaAdmin = read("src/app/admin/page.tsx");
const barraAdmin = read("src/app/admin/admin-sidebar.tsx");
const areeUsate = [...paginaAdmin.matchAll(/mostra\("([^"]+)"\)/g)].map((m) => m[1]);
const areeNote = [...barraAdmin.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]);
const inventate = [...new Set(areeUsate)].filter((a) => !areeNote.includes(a));
check(
  areeUsate.length > 0 && inventate.length === 0,
  `ogni area usata dal pannello esiste nell'elenco (${areeUsate.length} usi, inventate: ${
    inventate.join(", ") || "nessuna"
  })`,
);
// Le due prove in browser esistono e girano: unitari verdi non dicono niente su
// cio' che conta, cioe' che premendo un pulsante succeda qualcosa.
const corsa = read("package.json");
check(
  corsa.includes("e2e/smoke-admin-aree.mjs") &&
    corsa.includes("e2e/smoke-brand-template.mjs") &&
    read("e2e/smoke-brand-template.mjs").includes("e quello del template se ne va"),
  "le due prove in browser della rel. 57 esistono e sono nella corsa",
);
// La data relativa non si calcola sul server: e' l'errore #418 che la prova
// nuova ha trovato, e la cura e' che il primo giro del browser disegni quello
// che ha disegnato il server.
// ⚠️ 8/8, voce 82: la funzione ora si chiama `tempoRelativo` — `date-fns` è
// uscito dalle dipendenze e le date le fa `Intl`, che sta nel browser e conosce
// tutte e trentadue le lingue invece di una. **Quello che questo controllo
// protegge non è cambiato**: la data aspetta `orologio`, cioè il montaggio.
check(
  /orologio\s*\?\s*tempoRelativo/.test(read("src/app/(dashboard)/projects-view.tsx")),
  "«2 ore fa» si calcola nel browser, non a cavallo dei due orologi",
);
check(
  roadmap.includes("RELEASE 2026.07.30-57") &&
    changelog.includes("2026.07.30-57") &&
    continua.includes("2026.07.30-57") &&
    publicPage.includes("per il tuo brand"),
  "la release 57 e' registrata ovunque, roadmap pubblica compresa",
);
// Al contrario: le voci chiuse fuori dalle code, in tutte e due le liste.
check(
  !stato.includes("<b>Template filtrati") &&
    !stato.includes("<b>Il blog scrivibile dal pannello</b>") &&
    !publicPage.includes("Template filtrati"),
  "le voci chiuse dalla rel. 57 non sono piu' promesse come future",
);

// ── Release 58 (30/7) — archiviare, il #418 chiuso, l'attestato come immagine ─
// LA LAPIDE DEVE ESSERE LETTA. Se un domani sparisse il controllo in lettura,
// gli articoli archiviati tornerebbero online **in silenzio**: nessun errore,
// nessuna prova rossa, solo una pagina pubblica che ricompare.
check(
  read("src/lib/blog-sanitize.ts").includes("MARCATORE_ARCHIVIATO") &&
    /if \(eArchiviato\(grezzo\)\) continue;/.test(read("src/lib/server/blog-store.ts")),
  "un articolo archiviato viene saltato in lettura, non solo scritto",
);
// UN ARTICOLO DEL CODICE NON SI ARCHIVIA, e non si offre nemmeno di farlo: il
// server risponde 409 e il pannello non mostra il pulsante. Le due cose devono
// restare d'accordo, altrimenti si propone un'azione che verra' rifiutata.
check(
  read("src/app/api/[[...route]]/blog-admin.ts").includes("articolo-nel-codice") &&
    read("src/app/admin/admin-blog-editor.tsx").includes("{!a.seme && ("),
  "il seme non si archivia: rifiutato in API, e il pulsante non compare",
);
// NIENTE DATE CALCOLATE A CAVALLO DI DUE OROLOGI. Sono i due punti che hanno
// prodotto i #418 delle release 57 e 58: uno relativo, uno assoluto.
const dateNelRender = [
  // `tempoRelativo` dall'8/8 (voce 82), prima `formatDistanceToNow`: cambia chi
  // scrive la frase, non la regola — si aspetta il montaggio.
  ["src/app/(dashboard)/projects-view.tsx", /orologio\s*\?\s*tempoRelativo/],
  ["src/app/(dashboard)/cockpit/resume-card.tsx", /const edited = orologio/],
];
const senzaOrologio = dateNelRender.filter(([f, re]) => !re.test(read(f)));
check(
  senzaOrologio.length === 0,
  `le date si calcolano nel browser, non fra i due orologi (scoperte: ${
    senzaOrologio.map(([f]) => f.split("/").pop()).join(", ") || "nessuna"
  })`,
);
// L'IMMAGINE DELL'ATTESTATO: i font si leggono dal disco, con il percorso
// dichiarato nel `next.config`. NON dall'origine della richiesta — quella la
// manda il client, ed e' la piccola SSRF scartata mentre si scriveva la voce.
const rottaAttestato = read("src/app/attestato/[token]/og-image/route.tsx");
check(
  rottaAttestato.includes("join(process.cwd()") &&
    !/new URL\(req\.url\)/.test(rottaAttestato) &&
    read("next.config.mjs").includes("outputFileTracingIncludes"),
  "i font dell'attestato si leggono dal disco, e il pacchetto se li porta dietro",
);
// E il ripiego silenzioso resta controllabile da fuori: e' l'unico motivo per
// cui la prova puo' accorgersi che l'immagine e' stata disegnata male.
check(
  rottaAttestato.includes('"x-immaginia-font"') &&
    read("e2e/smoke-attestato-immagine.mjs").includes("x-immaginia-font") &&
    read("src/app/attestato/[token]/page.tsx").includes("og-image"),
  "l'attestato dichiara la sua immagine, e l'immagine dichiara il suo carattere",
);
check(
  read("package.json").includes("e2e/smoke-attestato-immagine.mjs") &&
    // Il filtro sui #418 e' stato TOLTO quando la causa e' stata trovata: se
    // tornasse, la prova smetterebbe di guardare una famiglia di errori.
    !read("e2e/smoke-brand-template.mjs").includes("const eIdratazione"),
  "la prova dell'attestato gira, e quella del brand conta di nuovo tutti gli errori",
);
check(
  roadmap.includes("RELEASE 2026.07.30-58") &&
    changelog.includes("2026.07.30-58") &&
    continua.includes("2026.07.30-58") &&
    publicPage.includes("un'immagine col traguardo"),
  "la release 58 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 59 (30/7) — l'accesso segue il pagamento ────────────────────────
// IL BUCO CHE QUESTO CONTROLLO TIENE CHIUSO. Stripe, su un rinnovo fallito,
// AVANZA la data di fine periodo e mette `past_due`. Se la regola tornasse a
// guardare solo la data, chi non paga riprenderebbe il Pro per un periodo
// intero — e non lo direbbe nessuno, perche' non e' un errore: e' un «si».
const regolaAbbonamento = read("src/features/subscriptions/lib.ts");
check(
  regolaAbbonamento.includes("eNonPagato(abbonamento.status)") &&
    /past_due/.test(regolaAbbonamento) &&
    regolaAbbonamento.includes("GIORNI_TOLLERANZA = 3"),
  "l'accesso guarda lo STATO del pagamento, non solo la data",
);
// La riga che rende la tolleranza finita. Senza la guardia, ogni tentativo di
// Stripe rinfresca l'ancora dei tre giorni e la tolleranza diventa infinita.
check(
  read("src/app/api/[[...route]]/subscriptions.ts").includes("invoice.payment_failed") &&
    /!eNonPagato\(prima\.status\)/.test(read("src/app/api/[[...route]]/subscriptions.ts")),
  "l'addebito fallito e' ascoltato, e non allunga la tolleranza a ogni tentativo",
);
// Il blocco morbido esiste solo se la persona lo sa: mail piu' avviso in app.
check(
  read("src/lib/send-email.ts").includes("sendPaymentFailedEmail") &&
    read("src/features/subscriptions/components/late-payment-banner.tsx").includes(
      'data-testid="late-payment-banner"',
    ) &&
    read("package.json").includes("e2e/smoke-pagamento-in-ritardo.mjs"),
  "chi e' in ritardo viene avvisato: per mail e dentro l'app, con la prova",
);
// La regola la legge anche il BROWSER: una riga di troppo qui dentro trascina
// drizzle nel pacchetto del client e manda la Dashboard nel riquadro d'errore.
// E' successo il 30/7, e la prova lo ha mostrato solo dopo che le si e' insegnato
// a contare gli appigli invece di fidarsi di «l'avviso non c'e'».
// Si guarda l'IMPORT a inizio riga, non la stringa: la prima versione di questo
// controllo cercava `from "@/db/schema"` ovunque e pescava il COMMENTO che
// spiega perche' quell'import non ci deve stare. E' la quarta volta che ci
// cado scrivendo un controllo — vale la pena che resti scritto qui.
check(
  !/^\s*import .*from "@\/db\/schema"/m.test(regolaAbbonamento),
  "la regola dell'abbonamento non tira il database dentro al browser",
);

// ── Release 60 (30/7) — le bacheche che crei tu ─────────────────────────────
// IL PERIMETRO. Il difetto della Bacheca vecchia non era l'aspetto: prendeva
// TUTTI i progetti e li metteva in quattro colonne fisse. Se `/board` tornasse
// a montare la vista a stati, il muro di 44 bozze tornerebbe con lui.
check(
  read("src/app/(dashboard)/board/page.tsx").includes("BoardsList") &&
    read("src/app/(dashboard)/board/revisione/page.tsx").includes("BoardClient"),
  "/board e' l'elenco delle bacheche, e il flusso di revisione ha il suo indirizzo",
);
// IL TRASCINAMENTO ESISTE DAVVERO. La vista vecchia aveva un commento che
// diceva «il drag c'e'» e il drag non c'era: e' il difetto che questa riga
// impedisce di ripetere, perche' guarda la LIBRERIA, non una frase.
const vistaBacheca = read("src/app/(dashboard)/board/[id]/board-view.tsx");
check(
  /from "@atlaskit\/pragmatic-drag-and-drop/.test(vistaBacheca) &&
    vistaBacheca.includes("draggable({") &&
    vistaBacheca.includes("dropTargetForElements({"),
  "le schede si trascinano davvero, col motore di Trello (Apache 2.0)",
);
// E i pulsanti restano: col solo trascinamento la bacheca e' inagibile da
// tastiera e scomoda dal telefono.
check(
  /carta-\$\{carta\.id\}-verso-\$\{c\.id\}/.test(vistaBacheca) ||
    vistaBacheca.includes("-verso-"),
  "e restano i pulsanti, per la tastiera e per il telefono",
);
// La scheda mostra il DISEGNO: la copertina arriva con una JOIN, non con una
// chiamata per scheda — su cinquanta schede e' una lettura invece di 51.
check(
  read("src/lib/server/boards.ts").includes('p."thumbnailUrl" AS "copertina"') &&
    vistaBacheca.includes("carta.copertina"),
  "la scheda mostra la copertina del progetto, presa in una lettura sola",
);
// L'ordine non puo' collassare in silenzio: c'e' la difesa E la prova che il
// pericolo esiste davvero.
check(
  read("src/features/board/board-order.ts").includes("serveRinumerare") &&
    read("tests/board-order.test.ts").includes("esauriscono lo spazio"),
  "l'ordinamento ha la difesa contro il collasso, e la prova che serve",
);
check(
  read("package.json").includes("e2e/smoke-bacheche.mjs") &&
    read("src/lib/server/admin-migrations.ts").includes('"bacheche"'),
  "le bacheche hanno la prova in browser e la migrazione dichiarata",
);

// ── Release 61 (30/7) — la bacheca completata ───────────────────────────────
// Una scheda si aggiunge SCEGLIENDO UN PROGETTO, che e' il modo naturale di
// riempire una bacheca: senza, le copertine non hanno niente da mostrare.
const vistaB = read("src/app/(dashboard)/board/[id]/board-view.tsx");
check(
  read("src/app/(dashboard)/board/[id]/project-picker.tsx").includes("giaDentro") &&
    vistaB.includes("aggiungiProgetto"),
  "una scheda si aggiunge scegliendo un progetto, e i doppioni sono spenti",
);
// LE COLONNE SI SPOSTANO E SI RINOMINANO. La maniglia e' separata dal titolo
// apposta: due gesti diversi sullo stesso pixel si annullano a vicenda.
check(
  vistaB.includes('colonnaSorgente: colonna.id') &&
    vistaB.includes("colonna-maniglia-") &&
    vistaB.includes("colonna-rinomina-"),
  "le colonne si trascinano dalla maniglia e si rinominano dal titolo",
);
// La scheda e' anche un BERSAGLIO: senza, il trascinamento saprebbe solo
// «metti in fondo» — cioe' cambiare colonna ma non riordinare.
check(
  /getData: \(\) => \(\{ tipo: "posto"/.test(vistaB) &&
    read("src/lib/server/boards.ts").includes("spostaColonna"),
  "una scheda si lascia cadere FRA due schede, e il server sa spostare le colonne",
);

// ── Release 62 (30/7) — bacheche condivise e attestati sul profilo ──────────
// UN SOLO POSTO DECIDE CHI PUO' FARE COSA. Se tornassero i controlli sparsi,
// prima o poi una rotta ne dimenticherebbe uno — e su una bacheca condivisa
// vorrebbe dire qualcuno che modifica quello che non e' suo.
const apiBacheche = read("src/app/api/[[...route]]/boards.ts");
check(
  read("src/lib/server/boards.ts").includes("export const permesso") &&
    !/await eMia\(/.test(apiBacheche) &&
    apiBacheche.includes('permesso(me, id, "proprietario")') &&
    apiBacheche.includes('permesso(me, id, "editor")'),
  "sulle bacheche i permessi passano da un punto solo, e ogni rotta dice il minimo",
);
// Invitare e revocare e' del PROPRIETARIO: un editor che potesse invitare
// farebbe entrare gente nella bacheca di un altro, e lo si scoprirebbe mai.
check(
  /\.post\(\s*"\/:id\/membri"/.test(apiBacheche) &&
    apiBacheche.includes('"non-registrato"'),
  "solo il proprietario invita, e se l'indirizzo non ha un account lo si dice",
);
// La regola degli attestati vive in UN posto: la rotta quest e il profilo
// pubblico la leggono, non la ricopiano.
check(
  read("src/app/api/[[...route]]/quest.ts").includes("attestatiDaQuest") &&
    read("src/lib/server/public-certificates.ts").includes("attestatiDaQuest") &&
    read("tests/quest-certificates-build.test.ts").includes("per vacuita'"),
  "gli attestati hanno una regola sola, usata da entrambe le superfici",
);
// E il profilo pubblico li legge IN CACHE: su una pagina pubblica una manciata
// di `count(*)` per visitatore e' la forma con cui il 26/7 e' finita la quota.
check(
  read("src/lib/server/public-certificates.ts").includes("cachedPublicRead") &&
    read("src/app/u/[handle]/profile-client.tsx").includes('data-testid="profile-attestati"') &&
    read("package.json").includes("e2e/smoke-attestati-profilo.mjs"),
  "gli attestati sul profilo si leggono in cache, e hanno la prova in browser",
);

// ── Release 63 (30/7) — presentazioni col brand, clip a velocita' variabile ──
// FONDO E TESTO NON SI TOCCANO. E' il confine che tiene leggibili le
// diapositive: un kit con due colori scuri sul fondo le renderebbe illeggibili
// tutte insieme. Si controlla che dal kit escano SOLO `primary` e `accent`.
const brandDeck = read("src/features/brand/brand-deck.ts");
check(
  /primary: colori\[0\]/.test(brandDeck) &&
    /accent: colori\[1\] \?\? tavolozza\.accent/.test(brandDeck) &&
    !/\bbg: colori\[/.test(brandDeck) &&
    !/\btext: colori\[/.test(brandDeck),
  "nel deck il brand cambia colore principale e accento, mai fondo e testo",
);
// Il brand entra PRIMA che le diapositive esistano: `buildDeck` deve ricevere
// la tavolozza gia' sostituita, non un disegno da ricolorare dopo.
const barraAi = read("src/features/editor/components/ai-sidebar.tsx");
check(
  barraAi.includes("tavolozzaColBrand(grezzo.palette, kit)") &&
    barraAi.indexOf("tavolozzaColBrand") < barraAi.indexOf("buildDeck(editor, spec, cover)") &&
    read("src/features/editor/utils/deck.ts").includes("spec.fonts ?? fontForStyle"),
  "la presentazione nasce col brand dentro, invece di essere ricolorata dopo",
);
// `atempo` fuori da 0.5–2.0 non da' un errore leggibile: il segmento non nasce
// e l'export muore su «conversione fallita». La catena deve restare.
const velocita = read("src/features/video/clip-speed.ts");
check(
  /const ATEMPO_MAX = 2/.test(velocita) &&
    /while \(n > ATEMPO_MAX\)/.test(velocita) &&
    read("tests/clip-speed.test.ts").includes("ATEMPO NON SUPERA MAI 2"),
  "la velocita' audio si spezza in piu' `atempo`, e una prova lo verifica",
);
// Il ripiego «sicuro» dell'export DEVE tenere la velocita': senza, il segmento
// durerebbe quanto il taglio intero mentre il montaggio lo conta accorciato, e
// da li' in poi ogni clip successiva scivolerebbe — col ripiego che passa per
// un successo.
//
// ⚠️ 15/8 — QUESTO CONTROLLO GUARDAVA NEL POSTO SBAGLIATO, e non per colpa sua:
// la catena `-vf` viveva dentro una chiusura di `page.tsx` e l'unico modo di
// sorvegliarla era cercare `sptsFor(c)` nel sorgente. Dal 15/8 sta in
// `features/video/catena-filtri.ts`, cioe' in un modulo importabile, e
// l'invariante non si cerca piu' in una stringa: lo **esegue**
// `tests/video-catena-filtri.test.ts`, che pretende dal ripiego la riga esatta
// `transpose=1,setpts=0.500000*PTS,…`. Qui restano i due ancoraggi che la prova
// non puo' dare: che il ripiego non abbia perso la velocita' nel sorgente, e
// che l'anteprima converta ancora l'istante locale in istante di sorgente.
const paginaVideo = read("src/app/video/page.tsx");
const catenaFiltri = read("src/features/video/catena-filtri.ts");
const corpoRipiego = catenaFiltri.slice(
  catenaFiltri.indexOf("export const catenaVideoSemplice"),
);
check(
  corpoRipiego.includes("setptsDi(c)") &&
    read("tests/video-catena-filtri.test.ts").includes("setpts=0.500000*PTS,${BASE_1080},${CODA}") &&
    paginaVideo.includes("sorgenteDaLocale(at.clip.start"),
  "anche il ripiego dell'export tiene la velocita', e l'anteprima guarda nel punto giusto",
);
// ── IL RITAGLIO NON PUO' ENTRARE DALLA PORTA SBAGLIATA (15/8, voce 6) ────────
// `crop` dopo `scale`+`pad` ritaglierebbe la cornice con le bande nere invece
// dell'immagine, e prima di `transpose` userebbe le coordinate della sorgente
// non ruotata. L'ordine lo prova `tests/video-catena-filtri.test.ts`; qui si
// sorveglia che la pagina non si sia ricostruita una catena per conto suo.
check(
  !/const vfBase = /.test(paginaVideo) &&
    paginaVideo.includes("catenaVideo(filtrabile(c)") &&
    paginaVideo.includes("catenaVideoSemplice(filtrabile(c)"),
  "l'esportazione legge la catena provata invece di ricostruirsela nella pagina",
);
// Il documento deve portarsi dietro le clip: con `clips: []` scritto a mano,
// «Salva» salvava meta' e NESSUNA proprieta' di clip era annullabile.
check(
  paginaVideo.includes("documentoDa(\"video\"") &&
    !/clips: \[\],/.test(paginaVideo) &&
    read("tests/video-documento.test.ts").includes("UN trascinamento = UN passo"),
  "il documento del video contiene le clip, e una prova conta i passi di Annulla",
);
// La prova in browser REGISTRA un filmato: un mp4 finto dura zero secondi, e
// una barra lunga zero resta lunga zero a qualunque velocita'.
check(
  read("e2e/smoke-video-velocita.mjs").includes("MediaRecorder") &&
    read("package.json").includes("e2e/smoke-video-velocita.mjs"),
  "la velocita' ha una prova in browser che misura una durata vera",
);

// ── Release 64 (30/7) — la scheda della bacheca si apre ────────────────────
// LE COLONNE NUOVE SI LEGGONO A PARTE. Se qualcuno le riportasse nella SELECT
// di base, una produzione senza la migrazione v29 aprirebbe le bacheche VUOTE:
// non un errore, ma «le mie schede sono sparite». Si controlla che la query
// principale NON le nomini.
const datiBacheche = read("src/lib/server/boards.ts");
const selectBase = datiBacheche.slice(
  datiBacheche.indexOf('SELECT c."id", c."columnId"'),
  datiBacheche.indexOf("LIMIT 500"),
);
check(
  !/"etichette"|"completata"|"descrizione"/.test(selectBase) &&
    datiBacheche.includes("const corpi = new Map<string, RigaCorpo>()"),
  "il corpo delle schede si legge in una query a parte: senza migrazione la bacheca non si svuota",
);
// UNA LISTA VUOTA NON E' AL 100%. «0/0 · 100%» direbbe che una cosa mai
// iniziata e' finita, e si chiuderebbe un lavoro che nessuno ha fatto.
const regoleScheda = read("src/features/board/board-card.ts");
check(
  /perc: totale \? Math\.round/.test(regoleScheda) &&
    read("tests/board-card.test.ts").includes("UNA LISTA VUOTA E' A ZERO"),
  "una lista di spunte vuota resta a zero, e una prova lo verifica",
);
// «COMPLETATA» VINCE SU «SCADUTA»: lasciare rossa una cosa finita in ritardo
// insegna a ignorare il rosso.
check(
  /if \(completata\) return "completata";/.test(regoleScheda) &&
    regoleScheda.indexOf('if (completata)') < regoleScheda.indexOf('return "scaduta"'),
  "una scheda completata non resta rossa perche' era in ritardo",
);
// L'orologio NON si legge dentro la regola: e' il #418, ed e' anche cio' che
// rende la regola misurabile.
// Si guardano solo le righe di CODICE: il commento che spiega la regola dice
// «mai `Date.now()` qui dentro», e cercarlo nel file intero pescava quello.
// Quinta volta che un mio controllo legge la spiegazione invece del fatto.
const codiceScheda = regoleScheda
  .split("\n")
  .filter((r) => !/^\s*(\/\/|\*|\/\*)/.test(r))
  .join("\n");
check(
  !/Date\.now\(\)/.test(codiceScheda) && /adesso: number/.test(codiceScheda),
  "le regole della scheda non guardano l'orologio: l'istante arriva da fuori",
);
// Le etichette che arrivano dal browser NON decidono cosa finisce nel
// database: un id inventato diventerebbe una pastiglia senza colore ne' nome.
check(
  read("src/app/api/[[...route]]/boards.ts").includes(
    "scriviEtichette(leggiEtichette(b.etichette.join(\",\")))",
  ) && read("package.json").includes("e2e/smoke-scheda-bacheca.mjs"),
  "le etichette passano dal filtro del server, e la scheda ha la sua prova in browser",
);

// ── Release 65 (30/7) — chi se ne occupa, l'avviso, la porta giusta ────────
// IL FILTRO DEGLI ASSEGNATI STA SUL SERVER. Se scomparisse, un id qualsiasi
// mandato dal browser diventerebbe un destinatario di mail che non ha accesso
// a quella bacheca — cioe' un modo di scrivere a sconosciuti a nostro nome.
const apiB = read("src/app/api/[[...route]]/boards.ts");
check(
  /scriviAssegnati\(\s*b\.assegnati,\s*\(await membriBacheca\(id\)\)/.test(apiB),
  "si assegna solo chi e' davvero membro, e a deciderlo e' il server",
);
// DIECI CLIC NON SONO DIECI MAIL: senza il freno, un avviso utile diventa una
// ragione per mettere il mittente fra lo spam.
check(
  apiB.includes('return c.json({ error: "gia-avvisato" }, 429)') &&
    /puoAvvisare\(assegnati, dati\.avvisatoIl, Date\.now\(\)\)/.test(apiB) &&
    read("tests/board-card.test.ts").includes("DIECI CLIC NON SONO DIECI MAIL"),
  "l'avviso non si ripete entro l'ora, e una prova lo verifica",
);
// Chi manda NON riceve la propria mail: e' rumore, e fa credere che sia partita
// a tutti quando magari e' fallita per gli altri.
check(
  /if \(d\.id === me\) continue;/.test(apiB),
  "chi manda l'avviso non lo riceve",
);
// LA PORTA: il flusso di revisione non deve tornare in cima. La prova misura le
// posizioni in PIXEL — l'esistenza del riquadro non direbbe niente sull'ordine.
check(
  read("e2e/smoke-bacheche.mjs").includes("le TUE bacheche restano sopra"),
  "una prova misura che le tue bacheche stiano sopra il flusso di revisione",
);
// Le decisioni di Marco del 30/7 stanno scritte dove si cercano.
check(
  read("ROADMAP.md").includes("7,90 EUR/mese, 79 EUR/anno, 5,90 in promozione") &&
    read("ROADMAP.md").includes("porta un amico"),
  "prezzo deciso e programma «porta un amico» scritti in roadmap",
);

// ── Release 66 (30/7) — calendario, «Pubblicato», filtri, premi ───────────
// LE RIGHE DEL .ics SI CONTANO IN OTTETTI. «à» ne occupa due: contando i
// caratteri, un file italiano sfora il limite sembrando corto, e Google lo
// rifiuta senza dire quale riga.
const ics = read("src/features/board/board-ics.ts");
check(
  /Buffer\.from\(riga, "utf8"\)/.test(ics) &&
    read("tests/board-ics-filtri.test.ts").includes("SI CONTANO GLI OTTETTI"),
  "le righe del calendario si spezzano contando gli ottetti, non i caratteri",
);
// `DTEND` e' ESCLUSIVA: con la stessa data l'evento dura zero e certi
// calendari non lo disegnano affatto.
check(
  /DTEND;VALUE=DATE:\$\{fine\}/.test(ics) && /giornoDopo\(s\.giorno\)/.test(ics),
  "la fine dell'evento e' il giorno dopo, come pretende iCalendar",
);
// SI PUBBLICA SOLO CIO' CHE E' APPROVATO, e pubblicare pesa quanto approvare.
const flusso = read("src/lib/project-workflow.ts");
check(
  /approvato: \["lavorazione", "pubblicato"\]/.test(flusso) &&
    /to === "pubblicato" \|\| from === "pubblicato"/.test(flusso) &&
    read("tests/project-workflow.test.ts").includes("SI PUBBLICA SOLO CIO' CHE E' STATO APPROVATO"),
  "in «pubblicato» si entra solo da «approvato», e pretende il permesso di approvare",
);
// I FILTRI NASCONDONO DAVVERO: la prova conta le schede prima e dopo, non
// guarda se i pulsanti si accendono (lezione della release 50).
check(
  read("e2e/smoke-filtri-premi.mjs").includes("IL TESTO FILTRA DAVVERO") &&
    read("package.json").includes("e2e/smoke-filtri-premi.mjs"),
  "una prova conta le schede prima e dopo ogni filtro",
);
// IL PREMIO SCATTA AL PAGAMENTO. E' l'intera differenza fra un programma che
// funziona e una stampante di abbonamenti gratis.
const premi = read("src/features/premi/premi.ts");
check(
  /if \(opts\.proprietarioCodice === opts\.chiLoUsa\) return "codice-tuo";/.test(premi) &&
    /if \(!opts\.eNuovo\) return "non-nuovo";/.test(premi) &&
    read("src/lib/server/premi.ts").includes("export const segnaPagato") &&
    read("tests/premi.test.ts").includes("NON CI SI INVITA DA SOLI"),
  "non ci si invita da soli, e il premio matura solo su chi paga",
);
// La scala dei beta tester e' quella decisa da Marco, e non e' cumulativa.
check(
  /\{ segnalazioni: 2, mesi: 3 \}/.test(premi) &&
    /\{ segnalazioni: 5, mesi: 12 \}/.test(premi) &&
    read("tests/premi.test.ts").includes("NON CUMULATIVA"),
  "la scala dei beta tester e' 2→3 e 5→12, a scalini",
);
// Il tetto degli inviti si applica davvero: senza, un solo canale grosso
// azzera l'incasso di un anno.
check(
  /Math\.min\(TETTO_MESI_INVITI/.test(premi) &&
    read("tests/premi.test.ts").includes("IL TETTO SI APPLICA DAVVERO"),
  "il tetto dei mesi da inviti si applica, e una prova lo verifica",
);

// ── Release 67 (30/7) — premi chiusi, e il prezzo ──────────────────────────
// IL PREZZO STA IN UN POSTO SOLO. Scritto in tre punti diventa tre prezzi
// diversi al primo cambio, e il terzo lo si scopre da un cliente arrabbiato.
/**
 * Il sorgente **senza commenti** — righe `//`, blocchi e commenti JSX.
 *
 * ⚠️ Esiste perche' l'8/8 questo cancello e' diventato rosso su un codice
 * giusto: pescava «5,90» dentro il commento che SPIEGA il difetto appena
 * corretto nel paywall. La vecchia ripulitura toglieva solo le righe `//`.
 * E' la quinta volta che questo progetto paga «un cancello che cerca una
 * stringa non distingue il codice dalla prosa che lo descrive» — qui la
 * distinzione si fa in un posto solo, invece che in ogni singolo controllo.
 */
const soloCodice = (src) =>
  src
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

const prezzi = read("src/features/prezzi/prezzi.ts");
const listino = read("src/features/prezzi/listino.ts");
const paginaPrezzi = read("src/app/(marketing)/prezzi/page.tsx");
// ⚠️ RISCRITTI L'8/8, E SONO PIU' STRETTI DI PRIMA, non piu' larghi.
// Pretendevano il testo letterale `export const PREZZO_MESE = 7.9;`, cioe'
// descrivevano una FORMA che l'offerta definitiva non puo' avere: il Pro non
// ha un prezzo, ne ha tre fasce (primi 500 / primo anno / rinnovo). Un
// cancello che impone la forma vecchia impedisce di correggere il prodotto.
// Adesso guardano l'invariante vera: la verita' sta in `listino.ts`, in
// centesimi interi, e `prezzi.ts` la DERIVA invece di riscriverla.
check(
  /LISTINO = \{/.test(listino) &&
    /primi500: \{ mensile: 590, annuale: 5_900 \}/.test(listino) &&
    /rinnovo: \{ mensile: 890, annuale: 8_900 \}/.test(listino) &&
    // `prezzi.ts` non contiene piu' nessun numero di prezzo suo: li divide per
    // cento a partire dal listino. Se qualcuno ne riscrivesse uno a mano,
    // questa riga lo prende.
    /PREZZO_MESE = LISTINO\.pro\.primoAnno\.mensile \/ 100/.test(prezzi) &&
    !/7,90|5,90/.test(soloCodice(paginaPrezzi)),
  "il prezzo si scrive una volta sola: la pagina lo legge, non lo ricopia",
);
// LA PROMOZIONE HA UNA FINE. Senza, il prezzo di lancio diventa il prezzo.
// ⚠️ E dall'8/8 ha anche un prezzo ANNUALE: prima era mensile e basta, quindi
// i 59 EUR dei primi 500 non avevano nessun posto dove stare e il paywall
// offriva l'anno a 79 a chi aveva appena letto 5,90.
check(
  /export const POSTI_PROMO = 500;/.test(listino) &&
    /rimasti > 0 \? LISTINO\.pro\.primi500 : LISTINO\.pro\.primoAnno/.test(prezzi) &&
    /annualeCent: number/.test(prezzi) &&
    read("tests/prezzi-invito.test.ts").includes("LA PROMOZIONE FINISCE DAVVERO") &&
    read("tests/listino.test.ts").includes("le tre fasi del Pro sono in ordine crescente"),
  "la promozione ha un numero di posti e finisce davvero",
);
// La pagina pubblica NUOVA sta nella sitemap: il 27/7 lo Studio Video e'
// rimasto fuori dai motori per giorni perche' l'audit legge quell'elenco.
check(
  read("src/app/sitemap.ts").includes("/prezzi"),
  "la pagina dei prezzi e' nella sitemap",
);
// IL PREMIO MATURA AL PAGAMENTO, non all'iscrizione.
check(
  /segnaPagato\(session\.metadata\.userId\)/.test(
    read("src/app/api/[[...route]]/subscriptions.ts"),
  ),
  "il webhook di Stripe segna il premio solo su un pagamento vero",
);
// «ACCETTATA» NON E' «LETTA»: sono due colonne e due gesti. Fonderli vorrebbe
// dire che archiviare un messaggio regala tre mesi di Pro.
const datiFeedback = read("src/lib/server/admin-feedback.ts");
check(
  /export const segnaAccettata/.test(datiFeedback) &&
    /export const segnaLetto/.test(datiFeedback) &&
    read("src/app/admin/admin-lists.tsx").includes('data-testid="feedback-toggle-accetta"'),
  "accettare e leggere una segnalazione restano due gesti distinti",
);
// IL CODICE INVITO SCADE: uno trovato sei mesi dopo non e' un invito.
const invito = read("src/features/premi/invito-ricordato.ts");
check(
  /VALIDITA_INVITO_MS = 30 \* 24 \* 60 \* 60 \* 1000/.test(invito) &&
    read("tests/prezzi-invito.test.ts").includes("NON E' UN INVITO: E' UN RESIDUO") &&
    read("package.json").includes("e2e/smoke-prezzi-invito.mjs"),
  "il codice invito ricordato scade, e ha la sua prova in browser",
);

// ── Release 68 (30/7) — i premi in cassa, e il confronto ───────────────────
// IL COUPON VALE UNA VOLTA SOLA. Uno riutilizzabile e' un codice che gira, e un
// codice che gira non e' piu' un premio: e' uno sconto per chiunque lo trovi.
const abbonamenti = read("src/app/api/[[...route]]/subscriptions.ts");
check(
  // ⚠️ `duration_in_months: mesi` fino all'8/8; dal blocco L5 il numero arriva
  // dalla decisione pura (`decisione.mesi`), che e' la stessa cosa detta da un
  // posto che si puo' provare. Il controllo segue il valore, non il nome.
  /max_redemptions: 1/.test(abbonamenti) &&
    /duration_in_months: (mesi|decisione\.mesi)/.test(abbonamenti),
  "il coupon dei premi vale una volta sola e per i mesi guadagnati",
);
// SE IL COUPON NON NASCE, SI PAGA LO STESSO. Bloccare un pagamento per non
// essere riusciti a fare un regalo e' il baratto sbagliato.
// ⚠️ Dall'8/8 (blocco L5) il ramo «niente buono» non e' piu' vuoto: porta il
// CAMPO dove digitare un codice, che `/prezzi` prometteva da giorni. La cosa
// che questo controllo difende non cambia — senza buono il pagamento parte.
check(
  /\.\.\.\(sconto \? \{ discounts: sconto \} : \{ allow_promotion_codes: true \}\)/.test(
    abbonamenti,
  ),
  "senza sconto il checkout parte comunque",
);
// ── ⚠️ IL «PRIMO MESE A 1 €» NON DEVE TORNARE (8/8, ordine di Marco) ────────
// La correzione vincolante al mandato di lancio lo elimina, insieme a 4,90 e
// 9,90, e lo sostituisce con la promozione dei primi 500 — che è **un prezzo**,
// non uno sconto, perché deve restare uguale a ogni rinnovo.
// Non era solo una scelta commerciale: quel coupon calcolava lo sconto su
// `PREZZO_MESE - 1`, cioè su una sola delle tre fasce. Sulla promozione lo
// sconto sarebbe stato più grande del prezzo e Stripe avrebbe rifiutato la
// sessione; sull'annuale avrebbe tolto 6,90 su 79.
// Questo controllo guarda il CODICE, non i commenti: nel file c'è un commento
// lungo che spiega perché è stato tolto, e cercare la stringa nel sorgente
// grezzo pescherebbe quello — l'errore già pagato il 27/7 col `data-testid`.
check(
  !/motivo: "invito"/.test(soloCodice(abbonamenti)) &&
    !/amount_off/.test(soloCodice(abbonamenti)),
  "il «primo mese a 1 €» resta eliminato: nessuno sconto in cifra fissa nel checkout",
);
// ── I MESI PREMIO NON SI APPLICANO ALL'ANNUALE ─────────────────────────────
// Un coupon al 100% con `duration_in_months: 1` copre la prima fattura: su un
// piano mensile è un mese, su un annuale è **un anno intero regalato per un
// invito**, e il tetto di 12 mesi diventerebbe fino a dodici anni di Pro.
// Finché esisteva un solo prezzo mensile il caso non poteva capitare.
// ⚠️ 8/8, blocco L5: LA REGOLA E' USCITA DALLA ROTTA. Stava scritta qui dentro
// come una `if`, e `server-only` impediva a qualunque prova di importarla —
// cioe' la cosa che decide se qualcuno riceve un anno di Pro gratis non era
// coperta da nessuna unitaria. Adesso e' `scontoAllaCassa`, e questo controllo
// guarda **il posto nuovo** piu' la prova che ci sta sopra: cercare ancora la
// vecchia `if` significherebbe difendere una riga che non esiste piu'.
check(
  /periodicita === "mensile"/.test(soloCodice(read("src/features/premi/sconti.ts"))) &&
    read("tests/sconti-cassa.test.ts").includes(
      "sull'ANNUALE il premio in mesi non si applica",
    ) &&
    /const decisione = scontoAllaCassa/.test(soloCodice(abbonamenti)),
  "un premio in mesi non regala un anno intero su un piano annuale",
);

// ── Blocco 4 del lancio (8/8) — il checkout sceglie fra gli otto prezzi ─────
// Prima leggeva UNA variabile scritta a mano dentro `line_items`. Con tre piani
// e due periodicita' non basta piu', e la scelta deve passare per il listino.
check(
  /price: prezzo\.priceId/.test(abbonamenti) &&
    !/price: process\.env\.STRIPE_PRICE_ID/.test(soloCodice(abbonamenti)),
  "il checkout prende il prezzo dal listino, non da una variabile scritta a mano",
);
// ⚠️ E SI RIFIUTA INVECE DI RIPIEGARE. Ripiegare su un altro prezzo vuol dire
// far pagare a qualcuno una cifra diversa da quella che ha appena letto.
check(
  /if \(!prezzo\) \{/.test(abbonamenti) && /Prezzo non configurato/.test(abbonamenti),
  "e se quel prezzo non e' configurato rifiuta, invece di far pagare altro",
);
// ⚠️ LA FASCIA NON ARRIVA DAL BROWSER. Il corpo accettato contiene solo `piano`
// e `periodicita`: se contenesse la fascia, chiunque sappia scrivere una parola
// in una richiesta si regalerebbe la tariffa dei primi 500.
// ⚠️ Aggiornato l'8/8 con la schermata d'ordine: il corpo accettato adesso
// porta anche le DUE SPUNTE. Quello che NON deve mai portare resta lo stesso —
// un identificativo di prezzo, una cifra o la fascia. La fascia in particolare:
// chiederla al browser vorrebbe dire regalare la tariffa dei primi 500 a
// chiunque sappia scrivere una parola in una richiesta.
check(
  /piano: z\.enum\(\["pro", "ultra"\]\)/.test(abbonamenti) &&
    /periodicita: z\.enum\(\["mensile", "annuale"\]\)/.test(abbonamenti) &&
    !/fase: z\./.test(abbonamenti) &&
    !/priceId: z\./.test(abbonamenti) &&
    !/centesimi: z\./.test(abbonamenti) &&
    !/prezzo: z\./.test(abbonamenti),
  "il browser manda una scelta e due spunte, mai la fascia ne' un prezzo",
);
// ── LE DUE SPUNTE DELL'ORDINE (8/8) ─────────────────────────────────────────
// ⚠️ `obbligoDiPagare` e' `literal(true)`, non `boolean`: una richiesta che non
// lo porta viene rifiutata dal validatore prima di arrivare al codice. Senza
// quel riconoscimento (art. 51 c.2 Cod. Cons.) **il consumatore non e'
// vincolato dal contratto** — la sanzione piu' dura del Codice, e non si ripara
// dopo aver incassato.
check(
  /obbligoDiPagare: z\.literal\(true\)/.test(abbonamenti),
  "senza il riconoscimento dell'obbligo di pagare il checkout non parte nemmeno",
);
// ⚠️ E il consenso si SCRIVE prima di aprire Stripe, senza un `try` che lascia
// passare: aprire una cassa senza aver registrato il consenso vuol dire
// incassare da un contratto a cui il consumatore non e' vincolato.
// ⚠️ E si guarda il COMPORTAMENTO, non la sintassi. La prima stesura pretendeva
// che non ci fosse nessun `try` intorno alla scrittura; il 10/8 ne e' arrivato
// uno che **non lascia passare** — registra il guasto e risponde 503, cosi' la
// causa si legge invece di uscire come «internal». Un cancello che vieta una
// parola chiave invece di un esito boccia anche il codice che fa la cosa
// giusta, e allora lo si toglie: e' cosi' che i cancelli muoiono.
check(
  /consensoId = await scriviConsenso\(\{/.test(abbonamenti) &&
    abbonamenti.indexOf("scriviConsenso") <
      abbonamenti.indexOf("stripe.checkout.sessions.create") &&
    /error: "consenso-non-scritto"/.test(abbonamenti) &&
    // Il ramo di guasto RITORNA: non prosegue verso la cassa.
    /consenso NON scritto[\s\S]{0,120}return c\.json\(/.test(abbonamenti),
  "il consenso si scrive PRIMA della sessione, e se non si scrive la cassa non si apre",
);
// ⚠️ E UNA CASSA CHE NON SI APRE DEVE DIRE PERCHE'. Al primo collaudo vero
// (10/8) la creazione della sessione e' fallita e la risposta e' stata
// `{"error":"internal"}`: il gestore globale inghiotte il messaggio di
// proposito, e la causa restava solo nei registri del fornitore. Su una cassa
// e' il peggior posto dove nasconderla — chi paga vede un errore muto, e noi lo
// scopriamo se qualcuno ce lo scrive. Stripe la causa la dice sempre.
// ⚠️ Questo cancello e' nato collaudando gli altri: sostituendo il nome
// dell'errore con «internal» restava tutto verde, perche' nessuno guardava qui.
check(
  /error: "checkout-non-aperto"/.test(abbonamenti) &&
    /\[stripe\] sessione NON creata/.test(abbonamenti),
  "una cassa che non si apre dice perche', invece di uscire come «internal»",
);
// ⚠️ E GLI INDIRIZZI DI RITORNO SONO ASSOLUTI. Il difetto vero trovato al primo
// collaudo (10/8): `success_url` e `cancel_url` erano composti con
// `${process.env.NEXT_PUBLIC_APP_URL}` **senza ripiego**, mentre le altre venti
// letture di quella variabile nel progetto ne hanno uno. Stripe ha risposto
// «Invalid URL: An explicit scheme (such as https) must be provided»: nessun
// cliente avrebbe potuto pagare, il primo giorno di vendita.
check(
  !/\$\{process\.env\.NEXT_PUBLIC_APP_URL\}/.test(abbonamenti) &&
    /indirizzoApp\(\)/.test(abbonamenti) &&
    (soloCodice(read("src/lib/indirizzo-app.ts")).match(/new URL\(/g) ?? []).length >= 1,
  "gli indirizzi di ritorno della cassa sono assoluti, verificati, e non dipendono da come e' scritta una variabile",
);
// ⚠️ E I METODI DI PAGAMENTO NON SI ELENCANO NEL CODICE. Secondo blocco trovato
// al collaudo del 10/8: `payment_method_types: ["card", "paypal"]` con PayPal
// non abilitato sull'account faceva cadere l'INTERA sessione — non «un metodo
// in meno», proprio nessun pagamento, nemmeno con la carta. Omesso il campo,
// Stripe usa quelli davvero attivi sul cruscotto.
check(
  !/^\s*payment_method_types:/m.test(soloCodice(abbonamenti)),
  "i metodi di pagamento li decide il cruscotto Stripe, non un elenco cablato",
);
// La schermata esiste, e il pulsante dice che si paga: e' una formula di legge,
// non una scelta di copywriting.
{
  const ordineSrc = read("src/lib/i18n/en-ordine.ts");
  const paginaOrdine = read("src/app/acquista/acquista-client.tsx");
  check(
    /"ordine\.pulsante": "Order with obligation to pay"/.test(ordineSrc),
    "il pulsante dell'ordine dice, letto da solo, che si paga",
  );
  // ⚠️ Non prespuntate: una casella gia' segnata non e' un consenso. Si
  // verifica che lo stato parta da `false`, che e' l'unica forma in cui il
  // browser non la mostra segnata.
  check(
    /useState\(false\);\s*\n\s*const \[subito, setSubito\] = useState\(false\)/.test(
      paginaOrdine,
    ),
    "le due caselle dell'ordine non sono prespuntate",
  );
}
// Dalla 260 (12/9): la fascia esce da faseDovuta() sul server, con la prima
// attivazione pagata letta dal database (idioma del checkout), non dal browser.
check(
  /faseDovuta\(/.test(abbonamenti) && /primaAttivazionePagata\(/.test(abbonamenti),
  "la fascia la conta il server dai posti rimasti",
);
// ⚠️ NESSUN COMPONENTE DEL BROWSER IMPORTA LA MAPPA DEI PREZZI.
// Sostituisce il marchio `server-only` che stava in `listino-server.ts`: quel
// file trascinava un modulo irrisolvibile fuori da Next dentro il grafo dei
// test, e due suite esistenti cadevano. La protezione vera e' che le chiavi
// dell'ambiente si leggono a runtime (`env[nome]`), quindi non c'e' niente che
// un impacchettatore possa sostituire; questo controllo copre il resto, cioe'
// che nessuno importi comunque quel modulo da un componente client.
{
  const sotto = readdirSync(resolve(root, "src"), { recursive: true, encoding: "utf8" });
  const client = sotto
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => ({ f, testo: read("src/" + String(f).split("\\").join("/")) }))
    .filter(({ testo }) => /^\s*["']use client["']/m.test(testo));
  // ⚠️ Controllo positivo: se il cammino delle cartelle non trovasse niente,
  // la riga sotto sarebbe verde su un elenco vuoto — il classico verde per il
  // motivo sbagliato. Nel progetto i componenti del browser sono centinaia.
  check(client.length > 100, `il cammino trova i componenti del browser (${client.length})`);
  const conPrezzi = client
    .filter(({ testo }) => /features\/prezzi\/listino-prezzi/.test(testo))
    .map(({ f }) => f);
  check(
    conPrezzi.length === 0,
    `la mappa dei prezzi non finisce in un componente del browser (${conPrezzi.join(", ") || "nessuno"})`,
  );
}
// ⚠️ LA COLONNA `priceId` DEVE CONTENERE UN PREZZO. Fino all'8/8 ci finiva
// `price.product`, cioe' `prod_...`: `fasciaDaPriceId` non avrebbe trovato
// corrispondenza MAI, e chi comprava l'Ultra risultava «pro». Guasto muto.
// ⚠️ E si guarda l'ASSEGNAZIONE, non la stringa. La prima stesura cercava
// `price.product` **ovunque** nel file, e il 10/8 e' diventata rossa per una
// riga che non c'entrava niente: `expand: ["line_items.data.price.product"]`
// nel checkout, che serve a leggere il NOME del prodotto per il collaudo. Un
// cancello che vieta una sequenza di caratteri invece di un comportamento
// obbliga a rinominare codice sano per farlo tacere — ed e' cosi' che i
// cancelli si imparano a disattivare.
check(
  !/priceId:[^,\n]*price\.product/.test(soloCodice(abbonamenti)) &&
    (soloCodice(abbonamenti).match(/priceId: subscription\.items\.data\[0\]\??\.price\.id/g) ?? [])
      .length === 2,
  "il webhook salva il PREZZO in `priceId`, in tutti e due i punti che lo scrivono",
);
// IL CONTATORE DEI POSTI E' VERO E IN CACHE: un numero inventato e' una bugia a
// scoppio ritardato, e una lettura per visitatore e' la quota Neon del 26/7.
const promoSrv = read("src/lib/server/promo.ts");
// ⚠️ RISCRITTO L'8/8 (blocco 4). Prima pretendeva la query letterale
// `COUNT(*) FROM "subscription"`: descriveva una stesura, e quella stesura era
// diventata SBAGLIATA. Con otto prezzi, contare gli abbonamenti vuol dire che
// chi compra l'Ultra brucia un posto della promozione del Pro — e cosi' chi
// entra a prezzo pieno. La promessa e' «i primi 500 clienti Pro a 5,90».
const postiSrv = read("src/lib/server/posti-promo.ts");
check(
  /cachedPublicRead\(/.test(promoSrv) && /postiOccupati\(\)/.test(promoSrv),
  "i posti in promozione si contano dalla loro tabella, e in cache",
);
check(
  !/FROM "subscription"/.test(soloCodice(promoSrv)),
  "e non si contano piu' gli abbonamenti, che includono Ultra e prezzo pieno",
);
// ⚠️ IL NUMERO LO DA' POSTGRES. Calcolarlo con un `MAX + 1` nel nostro codice
// sarebbe una corsa: due pagamenti nello stesso istante leggerebbero lo stesso
// massimo. La serializzazione deve stare nel database.
// ⚠️ `soloCodice`, e non e' pignoleria: il file SPIEGA in un commento perche'
// serve `ON CONFLICT`, quindi cercarlo nel sorgente grezzo pesca la spiegazione
// e resta verde anche se la riga vera sparisce. Trovato collaudando: il terzo
// dei quattro controlli passava per il motivo sbagliato.
check(
  /"numero" serial PRIMARY KEY/.test(soloCodice(read("src/lib/server/admin-migrations.ts"))) &&
    /ON CONFLICT \("userId"\) DO NOTHING/.test(soloCodice(postiSrv)),
  "il posto lo numera il database, e assegnarlo due volte non ne consuma due",
);
// ⚠️ IL CONTATORE NON TORNA MAI INDIETRO. Col conteggio delle righe, cancellarne
// una farebbe risalire il numero e permetterebbe di rientrare a 5,90 dopo
// essere usciti. Il massimo di una sequenza non torna indietro nemmeno allora.
check(
  // Dalla 260 (12/9): conta le RIGHE veramente (COUNT), e il MAX sopravvive
  // solo nei commenti — per questo entrambe le letture passano da soloCodice.
  /COUNT\(\*\)/.test(soloCodice(postiSrv)) && !/MAX\("numero"\)/.test(soloCodice(postiSrv)),
  "il contatore dei posti conta le righe veramente (COUNT), non il massimo",
);
// ⚠️ IL POSTO SI ASSEGNA AL PAGAMENTO, NON AL CHECKOUT: al checkout si sa solo
// che qualcuno ha aperto una pagina di Stripe, e i carrelli abbandonati
// brucerebbero i posti a 5,90.
check(
  /assegnaPosto\(session\.metadata\.userId/.test(abbonamenti) &&
    !/assegnaPosto/.test(soloCodice(abbonamenti).split("/webhook")[0]),
  "il posto si assegna nel webhook, non al checkout",
);

// ── IL RINCARO DOPO DODICI MESI (8/8, blocco 4) ─────────────────────────────
// Stripe NON passa dal prezzo del primo anno a quello di rinnovo da solo: senza
// qualcuno che glielo dica, i due prezzi di rinnovo non li userebbe mai nessuno
// e il rincaro scritto sulla pagina dei prezzi non avverrebbe.
const programmaSrv = read("src/lib/server/programma-prezzo.ts");
check(
  /programmaIlRincaro\(\s*subscription\.id/.test(abbonamenti),
  "il rincaro dopo dodici mesi si programma quando il pagamento arriva",
);
// ⚠️ `end_behavior: "release"` NON e' un dettaglio: il valore predefinito di
// Stripe alla fine di un programma e' **cancellare l'abbonamento**. Sarebbe il
// guasto peggiore immaginabile — un cliente che paga regolarmente e a cui
// l'abbonamento sparisce da solo.
check(
  /end_behavior: "release"/.test(soloCodice(programmaSrv)),
  "alla fine del programma l'abbonamento continua, invece di essere cancellato",
);
// ⚠️ LE REGOLE STANNO IN UN POSTO SOLO. Chi cambia prezzo lo decide la funzione
// pura, che ha le sue prove; se il webhook ricominciasse a controllare le fasce
// da solo, le due copie prima o poi direbbero cose diverse — ed e' il difetto
// che il blocco 3 ha appena finito di chiudere.
check(
  !/fase === "primoAnno"/.test(soloCodice(abbonamenti)),
  "la decisione su chi cambia prezzo non e' duplicata dentro il webhook",
);
// I primi 500 non cambiano prezzo MAI: e' una promessa contrattuale, e la
// regola pura la difende. Qui si verifica che quella regola esista scritta.
const passaggioSrv = read("src/features/prezzi/passaggio-fascia.ts");
check(
  /if \(fascia\.fase !== "primoAnno"\) return null;/.test(soloCodice(passaggioSrv)) &&
    /if \(fascia\.piano !== "pro"\) return null;/.test(soloCodice(passaggioSrv)),
  "i primi 500 e l'Ultra sono esclusi dal rincaro alla radice",
);
// ⚠️ DODICI GIRI SUL MENSILE, UNO SULL'ANNUALE. Contarli in mesi su entrambi
// darebbe a chi paga l'annuale dodici ANNI al prezzo scontato: e' lo stesso
// errore del premio in mesi applicato a una fattura annuale.
check(
  /periodicita === "mensile" \? 12 : 1/.test(soloCodice(passaggioSrv)),
  "la durata della prima fascia si conta in giri di fatturazione, non in mesi",
);

// ── I TERMINI DI SERVIZIO (8/8) ─────────────────────────────────────────────
// Riscritti perche' quelli vecchi dicevano «durante la beta il servizio e'
// gratuito» e le parole recesso, rimborso, rinnovo e disdetta comparivano ZERO
// volte. Prima di incassare un euro serviva un contratto che le contenesse.
// ⚠️ DUE FILE DAL 9/8, e i controlli sotto devono vederli tutti e due. Il testo
// dei documenti e' stato spostato in `legal-testi.ts` perche' la conferma
// d'ordine deve allegare i Termini, e il componente della pagina vive nel
// browser. Chi legge solo il componente non troverebbe piu' nessuna delle
// parole che questi cancelli pretendono — e passerebbe, trovando il vuoto.
const legale =
  read("src/features/legal/legal-content.tsx") +
  read("src/features/legal/legal-testi.ts");
{
  const mancanti = ["recesso", "rimborso", "rinnovo", "disdet", "14 giorni", "withdrawal", "refund"]
    .filter((w) => !legale.toLowerCase().includes(w));
  check(
    mancanti.length === 0,
    `i Termini nominano recesso, rimborsi, rinnovo e disdetta (mancano: ${mancanti.join(", ") || "nessuno"})`,
  );
}
// ⚠️ LA PIATTAFORMA ODR EUROPEA NON ESISTE PIU': chiusa il 20 luglio 2025, il
// Reg. UE 524/2013 e' stato abrogato. Metterne il link vorrebbe dire indicare
// al cliente un rimedio inesistente — un'informazione essa stessa ingannevole,
// e il primo indizio che il contratto e' copiato da un modello vecchio.
check(
  !/ec\.europa\.eu\/consumers\/odr|524\/2013/.test(legale),
  "nessun rinvio alla piattaforma ODR europea, che e' stata dismessa",
);
// ⚠️ LA PAGINA RENDE TESTO SEMPLICE: `{paragraph}` dentro un <p>. Un `**` nel
// testo si vede come due asterischi, su quella che e' la pagina piu' formale
// del sito. Sbagliato una volta, l'8/8, scrivendo i Termini nuovi.
check(
  !/\*\*/.test(legale),
  "nessun marcatore di grassetto nel testo legale: la pagina lo mostrerebbe cosi' com'e'",
);
// ⚠️ I TERMINI HANNO LA LORO DATA. Era condivisa con la Privacy: riscrivere il
// contratto faceva dichiarare all'informativa una revisione mai avvenuta.
check(
  /const TERMS_UPDATED_IT/.test(legale) && /updated: TERMS_UPDATED_IT/.test(legale),
  "la data dei Termini e' loro, e non trascina quella della Privacy",
);
// Il contratto dichiara che oggi non si compra: senza, ventitre' sezioni
// descrivono acquisti che nessuno puo' fare.
check(
  /non sono ancora attivi/.test(legale) && /not switched on yet/.test(legale),
  "i Termini dicono, in tutte e due le lingue, che oggi non si puo' comprare",
);
// ── LA CONFERMA D'ORDINE (9/8) ──────────────────────────────────────────────
// L'art. 51 comma 7 del Codice del Consumo pretende che dopo un acquisto a
// distanza il cliente riceva la conferma del contratto su un mezzo durevole.
// Fino al 9/8 Immaginia non la mandava. Questi controlli sorvegliano le tre
// cose che, sbagliate, non fanno rumore da nessuna parte.
const conferma = read("src/features/legal/conferma-ordine.ts");
const societa = read("src/features/legal/societa.ts");
const testiLegali = read("src/features/legal/legal-testi.ts");
{
  // 1. I DATI DELLA SOCIETA' SONO GLI STESSI NEL CONTRATTO E NELLA CONFERMA.
  // La conferma li legge da `societa.ts`, i Termini li portano scritti in
  // prosa: senza questo controllo la sede potrebbe cambiare in un posto solo,
  // e divergerebbero in silenzio su due documenti contrattuali.
  const valori = [
    ...societa.matchAll(
      /^\s*(?:ragioneSociale|via|citta|partitaIva|registroImprese|rea|capitaleSociale|sdi|email):\s*"([^"]+)"/gm,
    ),
  ].map((m) => m[1]);
  const assenti = valori.filter((v) => !testiLegali.includes(v));
  check(
    valori.length === 9 && assenti.length === 0,
    `i dati della societa' combaciano fra la conferma d'ordine e i Termini (${valori.length}/9; assenti: ${assenti.join(", ") || "nessuno"})`,
  );

  // ⚠️ E L'ART. 2250 DEL CODICE CIVILE VUOLE QUATTRO COSE, in tutte e due le
  // lingue del contratto: sede, ufficio del Registro delle Imprese col numero,
  // capitale **come effettivamente versato**, e — se il socio e' uno solo — che
  // lo si dica. L'ultima non l'aveva chiesta nessuno: e' saltata fuori il 9/8
  // leggendo la visura, e mancava.
  //
  // ⚠️ E SI GUARDA DENTRO LE DUE FRASI, NON DENTRO IL FILE. La prima stesura
  // cercava le parole nell'intero `legal-testi.ts`: togliendo il REA
  // dall'italiano restava quello dell'inglese, e il cancello passava. Il
  // collaudo l'ha trovato subito — un controllo che concatena due lingue non sa
  // dire quale delle due ha perso un pezzo.
  const frase = (inizio) => {
    const i = testiLegali.indexOf(inizio);
    return i < 0 ? "" : testiLegali.slice(i, testiLegali.indexOf('",', i));
  };
  const fraseIt = frase("Immaginia è un servizio di Web Agency");
  const fraseEn = frase("Immaginia is a service of Web Agency");
  const mancaIt = ["REA RM-1629213", "socio unico", "interamente versato", "1.000,00"].filter(
    (f) => !fraseIt.includes(f),
  );
  const mancaEn = ["REA RM-1629213", "single shareholder", "fully paid up", "1,000.00"].filter(
    (f) => !fraseEn.includes(f),
  );
  check(
    fraseIt.length > 100 &&
      fraseEn.length > 100 &&
      mancaIt.length === 0 &&
      mancaEn.length === 0,
    `i Termini portano REA, capitale versato e socio unico in tutte e due le lingue (mancano: ${[...mancaIt.map((m) => "it:" + m), ...mancaEn.map((m) => "en:" + m)].join(" · ") || "niente"})`,
  );
}
{
  // 2. LA CONFERMA ESCE DAL WEBHOOK, E DENTRO UN `try` SUO.
  // ⚠️ Se un errore di posta salisse al `catch` grande, il webhook
  // risponderebbe 503 dopo aver liberato la prenotazione dell'evento: il
  // ritentativo di Stripe rifarebbe l'INSERT in `subscription`, cioe' una riga
  // doppia in una tabella che e' quella contata per i 500 posti promozionali.
  // Un errore di posta diventerebbe un posto a 5,90 rubato a qualcun altro.
  const hook = soloCodice(read("src/app/api/[[...route]]/subscriptions.ts"));
  const ramo = hook.slice(hook.indexOf('event.type === "checkout.session.completed"'));
  const invio = ramo.indexOf("sendOrderConfirmationEmail");
  const tryPrima = ramo.lastIndexOf("try {", invio);
  const catchDopo = ramo.indexOf("catch", invio);
  // ⚠️ «C'e' un `try` prima» non basta: prima dell'invio ce ne sono tre (posto
  // promo, rincaro, premio) e sono tutti gia' chiusi. Se il `try` dell'invio
  // sparisse, il piu' vicino sarebbe quello del premio — e il controllo
  // resterebbe verde su un difetto che duplica gli abbonamenti. La condizione
  // vera e' che fra quel `try` e l'invio non ci sia gia' un `catch`: vorrebbe
  // dire che il blocco si e' chiuso e l'invio e' rimasto fuori.
  const dentro = tryPrima >= 0 && !ramo.slice(tryPrima, invio).includes("catch");
  check(
    invio > 0 && dentro && catchDopo > invio,
    "la conferma d'ordine parte dal ramo del pagamento riuscito, dentro un try suo",
  );
}
{
  // 3. L'ALLEGATO PASSA DA TUTTE E DUE LE STRADE.
  // ⚠️ SMTP e' la prima scelta, Resend la riserva. Se l'allegato arrivasse solo
  // alla prima, il giorno in cui il server di casa non risponde la conferma
  // partirebbe **senza i Termini**: formalmente spedita, sostanzialmente
  // incompleta, e senza un errore da nessuna parte. E' il caso peggiore.
  const posta = soloCodice(read("src/lib/send-email.ts"));
  const conAllegati = posta.match(/allegati\?\.length/g)?.length ?? 0;
  check(
    conAllegati === 2 && /attachments/.test(posta) && /toString\("base64"\)/.test(posta),
    "l'allegato dei Termini passa sia da SMTP sia dalla riserva",
  );
  // E la conferma li allega davvero, invece di limitarsi a collegarli: un
  // collegamento non e' un supporto durevole (Corte di giustizia, C-49/11).
  check(
    /allegatoTermini\(/.test(soloCodice(conferma)) &&
      /sendOrderConfirmationEmail/.test(posta),
    "la conferma d'ordine allega i Termini, non li collega soltanto",
  );
}

// ── IL PULSANTE DELLA MIGRAZIONE DICE LA VERITA' (9/8) ──────────────────────
// Il 9/8 Marco ha premuto «Esegui la migrazione» due volte e ha letto «65
// tabelle verificate» tutte e due, senza nessun modo di sapere se la seconda
// corsa girava sul codice nuovo. Due difetti in una schermata sola.
{
  const mig = read("src/lib/server/admin-migrations.ts");
  const pannello = read("src/app/admin/admin-migrate-panel.tsx");

  // 1. ⚠️ «VERIFICATE» ERA UNA PAROLA FALSA. L'elenco e' un array scritto a
  // mano che la rotta restituisce tale e quale: nessuno lo confronta col
  // database. Il verde dice una cosa vera e piu' modesta — le istruzioni sono
  // state APPLICATE, perche' `runAdminMigrations()` non ha lanciato.
  check(
    !/tabelle verificate/.test(soloCodice(pannello)) &&
      /voci applicate/.test(pannello),
    "il pannello della migrazione non promette una verifica che non fa",
  );

  // 2. LE COLONNE AGGIUNTE A UNA TABELLA CHE ESISTE GIA' SI DICHIARANO.
  // Senza, il numero non cambia e il pulsante non sa dire se il rilascio nuovo
  // e' arrivato: la v44 rigira sempre, e aggiunge le colonne in silenzio.
  const dichiarate = mig.slice(
    mig.indexOf("export const MIGRATED_TABLES"),
    mig.indexOf("] as const;", mig.indexOf("export const MIGRATED_TABLES")),
  );
  const colonne = [...dichiarate.matchAll(/"consenso_ordine\.(\w+)"/g)].map((m) => m[1]);
  const senzaAlter = colonne.filter(
    (c) => !new RegExp(`ADD COLUMN IF NOT EXISTS "${c}"`).test(mig),
  );
  check(
    colonne.length === 2 && senzaAlter.length === 0,
    `le colonne dichiarate di consenso_ordine hanno il loro ALTER (${colonne.join(" ")}; senza: ${senzaAlter.join(" ") || "nessuna"})`,
  );
}

// ── LE QUATTRO FUNZIONI CHE IL CONTRATTO NON NOMINAVA (9/8) ─────────────────
// Messaggi diretti, progetti condivisi, attestati e sconti per inviti: quattro
// cose che il prodotto fa e che i Termini non dicevano. La piu' delicata e'
// l'ultima, perche' riduce un canone — cioe' ha un valore economico.
{
  const t = read("src/features/legal/legal-testi.ts");
  const versione = read("src/features/legal/versione.ts");

  // 1. LE QUATTRO SEZIONI CI SONO IN TUTTE E DUE LE LINGUE, e la coda e' stata
  // rinumerata. Le sezioni di chiusura di un contratto restano in fondo.
  const attese = [
    "20. I messaggi diretti", "21. I progetti condivisi", "22. Gli attestati",
    "23. Sconti per inviti e segnalazioni", "27. Contatti e dati societari",
    "20. Direct messages", "21. Shared projects", "22. Achievement records",
    "23. Discounts for invitations and reports", "27. Contact and company details",
  ].filter((x) => !t.includes(`"${x}"`));
  check(
    attese.length === 0,
    `i Termini coprono messaggi, team, attestati e sconti in tutte e due le lingue (mancano: ${attese.join(" · ") || "niente"})`,
  );

  // 2. ⚠️ IL LESSICO DEGLI SCONTI. Un beneficio chiamato «premio» assegnato «a
  // insindacabile giudizio» somiglia a un concorso a premi (DPR 430/2001), che
  // vuole comunicazione al Ministero, regolamento e cauzione — e la parola
  // «insindacabile» verso un consumatore e' anche una clausola squilibrata
  // (art. 33 Cod. Cons.). Qui il beneficio e' una **riduzione del canone**, e
  // il lessico deve restare quello.
  // ⚠️ Si vietano solo le parole che il testo non usa nemmeno per negarle: la
  // sezione dice «non e' un premio e non e' un concorso a premi», quindi
  // vietare «premio» boccerebbe la smentita. E' la stessa trappola per cui un
  // cancello sui prezzi pescava il commento che li aveva tolti.
  const tossiche = ["insindacabile", "montepremi", "sorteggio", "estrazione", "sole discretion"]
    .filter((w) => t.toLowerCase().includes(w));
  check(
    tossiche.length === 0,
    `il contratto non usa il lessico dei concorsi a premi (${tossiche.join(" ") || "nessuna"})`,
  );

  // 3. ⚠️ LA VERSIONE LEGGIBILE DALLA MACCHINA E QUELLA SCRITTA COINCIDONO.
  // `VERSIONE_TERMINI` finisce nel nome del file allegato alla conferma
  // d'ordine e nella riga che dice al cliente quale contratto ha accettato. Se
  // resta indietro rispetto alla data dei Termini, la conferma dichiara una
  // versione che non e' quella spedita — e l'onere di provare quale testo era
  // applicabile e' nostro (art. 49 comma 5 e ultimo, Cod. Cons.).
  const MESI_IT = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
    "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const scritta = /TERMS_UPDATED_IT = "Ultimo aggiornamento: (\d{1,2}) (\w+) (\d{4})"/.exec(t);
  const macchina = /VERSIONE_TERMINI = "(\d{4})-(\d{2})-(\d{2})"/.exec(versione);
  const combacia =
    scritta && macchina &&
    macchina[1] === scritta[3] &&
    Number(macchina[2]) === MESI_IT.indexOf(scritta[2]) + 1 &&
    Number(macchina[3]) === Number(scritta[1]);
  check(
    Boolean(combacia),
    `la versione dei Termini combacia con la loro data (${macchina?.[0] ?? "?"} vs «${scritta?.[0] ?? "?"}»)`,
  );
}

// ── I DATI DELLA SOCIETA' SU OGNI PAGINA PUBBLICA (9/8) ─────────────────────
// L'art. 2250 del Codice Civile li vuole «negli atti e nella corrispondenza».
// Misurato il 9/8 sul sito vivo: `/it_it` portava la partita IVA, `/en_us` —
// cioe' dove atterra chi apre www.immaginia.com — non portava niente, perche'
// `applicaEditorialeCompleto` ricostruisce il pie' di pagina da zero e nel
// rifarlo perdeva la riga. Otto lingue su nove senza dati societari.
{
  const landing2 = read("src/app/(marketing)/_landing.html");
  const editoriale = read("src/lib/landing-editorial.ts");
  const soc = read("src/features/legal/societa.ts");

  // 1. LA LANDING ITALIANA li porta tutti e quattro. E' HTML statico, quindi e'
  // una COPIA: il controllo pretende che combaci con l'originale, valore per
  // valore, invece di fidarsi che qualcuno li tenga allineati a mano.
  const valoriSoc = [
    ...soc.matchAll(/^\s*(?:ragioneSociale|via|citta|partitaIva|rea|capitaleSociale):\s*"([^"]+)"/gm),
  ].map((m) => m[1]);
  const fuori = valoriSoc.filter((v) => !landing2.includes(v));
  check(
    valoriSoc.length === 6 && fuori.length === 0 && /socio unico/.test(landing2),
    `la landing italiana porta i dati della societa' e il socio unico (assenti: ${fuori.join(", ") || "nessuno"})`,
  );

  // 2. ⚠️ E LE ALTRE OTTO LINGUE LI IMPORTANO, non li ricopiano. Una copia
  // scritta a mano in un nono posto e' una copia che un giorno divergera' — ed
  // e' il motivo per cui qui si pretende l'import, non la stringa.
  check(
    /import \{ RIGA_SOCIETA_EN \} from "@\/features\/legal\/societa"/.test(editoriale) &&
      /esc\(RIGA_SOCIETA_EN\)/.test(editoriale) &&
      !/16018121000/.test(editoriale),
    "il pie' di pagina delle altre lingue importa i dati della societa', non li ricopia",
  );
}

// ── L'INDIRIZZO DEL SERVER STA IN UN POSTO SOLO (9/8) ───────────────────────
// `e2e-base.mjs` esiste dal 29/7 proprio per questo, e la sua intestazione lo
// dice: con due sessioni sulla stessa macchina una prova che si scrive
// l'indirizzo per conto suo va a bussare al server DELL'ALTRA. Il 9/8
// `smoke-blog-copertina.mjs` aveva una copia locale che leggeva solo
// `E2E_BASE_URL` e ignorava `BASE_URL`: e' finita in un rifiuto di connessione,
// che almeno si vede. Se sulla 3000 ci fosse stato un server compatibile
// sarebbe passata VERDE contro il codice sbagliato. Mancava il cancello.
{
  const conIndirizzo = readdirSync(resolve(root, "e2e"))
    .filter((f) => /\.(mjs|ts)$/.test(f) && f !== "e2e-base.mjs")
    .filter((f) => read(`e2e/${f}`).includes("localhost:3000"));
  check(
    conIndirizzo.length === 0,
    `nessuna prova si scrive l'indirizzo del server: viene da e2e-base.mjs (${conIndirizzo.join(" ") || "nessuna"})`,
  );
}

// ── LE PREFERENZE SEGUONO LA PERSONA (9/8) ──────────────────────────────────
// La scelta di quali pulsanti mostrare nella barra dell'editor viveva in
// `localStorage`: cambi computer e torna com'era. Marco l'aveva chiesta lui a
// luglio, e ritrovandola e' saltato fuori il limite.
{
  const pref = read("src/lib/server/preferenze-utente.ts");
  const rotta = read("src/app/api/[[...route]]/preferenze.ts");
  const gancio = read("src/features/editor/hooks/use-rail-prefs.ts");
  const migrazioni2 = read("src/lib/server/admin-migrations.ts");

  // 1. LA TABELLA ESISTE, GIRA, ED E' DICHIARATA. Senza il nome nell'elenco, il
  // pulsante di /admin non direbbe se la migrazione e' passata.
  // ⚠️ IL NOME SI CERCA NELL'ELENCO, NON NEL FILE. Prima stesura: cercava
  // `"preferenza_utente"` in tutto `admin-migrations.ts` — ma quella stringa
  // c'e' anche dentro il `CREATE TABLE`, quindi togliendola dall'elenco il
  // controllo restava VERDE. Trovato col collaudo, ed e' la stessa famiglia del
  // cancello che concatenava due lingue: un file lungo contiene sempre la
  // parola che cerchi, da qualche parte.
  const elenco = migrazioni2.slice(
    migrazioni2.indexOf("export const MIGRATED_TABLES"),
    migrazioni2.indexOf("] as const;", migrazioni2.indexOf("export const MIGRATED_TABLES")),
  );
  check(
    /const v49 = async/.test(migrazioni2) &&
      /await v49\(\);/.test(migrazioni2) &&
      elenco.includes('"preferenza_utente"') &&
      /PRIMARY KEY \("userId", "chiave"\)/.test(migrazioni2),
    "la v49 crea le preferenze per utente, gira, ed e' dichiarata",
  );

  // 2. ⚠️ L'ELENCO DELLE CHIAVI E' CHIUSO, E LA ROTTA LO USA. Senza, la rotta
  // diventa un archivio chiave-valore che chiunque abbia un account puo'
  // riempire dal browser: nessun limite al numero di righe, e il database di
  // produzione si riempie di roba che non abbiamo scritto noi. La guardia sta
  // in DUE punti — nella rotta e nel modulo che tocca il database — perche' il
  // modulo un giorno lo chiamera' anche qualcun altro.
  // ⚠️ E LA GUARDIA VA CONTATA, non cercata. Prima stesura: bastava che la
  // parola comparisse una volta — cosi' togliendola dalla lettura restava
  // quella della scrittura e il controllo passava. I punti d'ingresso sono due
  // e la guardia serve in tutti e due.
  const guardie = (soloCodice(rotta).match(/eChiavePreferenza\(/g) ?? []).length;
  check(
    /CHIAVI_PREFERENZA = \[/.test(pref) &&
      guardie >= 2 &&
      /valore\.length > MAX_VALORE/.test(soloCodice(pref)),
    `le chiavi delle preferenze sono un elenco chiuso in tutti i punti d'ingresso (guardie: ${guardie}) e il valore ha un tetto`,
  );

  // 3. ⚠️ LA LETTURA DAL BROWSER RESTA SINCRONA. E' la riga che evita di
  // mostrare la barra predefinita per un istante a ogni apertura dell'editor,
  // su ogni computer. L'account e' la copia durevole, non la prima risposta.
  check(
    /useState<Record<RailKey, boolean>>\(readRailPrefs\)/.test(gancio) &&
      /salvaInLocale\(\{ \.\.\.readRailPrefs\(\), \.\.\.dallAccount \}\)/.test(gancio),
    "la barra si disegna dal browser e l'account la raggiunge dopo",
  );
}

// ── LA LANDING NON TIENE PREZZI IN CANTINA (9/8) ────────────────────────────
// `_landing.html` conteneva due schede prezzi con le cifre di un listino
// abbandonato da giorni. Non le vedeva nessuno — `localizeLandingHtml`
// sostituisce quella sezione con l'invito alla beta a ogni resa — ed e' proprio
// per questo che erano pericolose: una bugia con la sicura tirata, pronta a
// diventare pubblica il giorno in cui la sostituzione avesse smesso di
// agganciare.
{
  const landing = read("src/app/(marketing)/_landing.html");
  const localizzatore = read("src/lib/landing-locales.ts");

  // 1. NESSUNA CIFRA NOSTRA NEL FILE STATICO.
  // ⚠️ Questo file non puo' derivare niente da `listino.ts`: e' HTML scritto a
  // mano. Quindi qualunque prezzo scritto qui e' una copia, e una copia
  // diverge. I prezzi stanno su `/prezzi`, che li legge dal listino.
  const morte = ["4,90", "9,90", "5,90", "7,90", "8,90", "14,99", "200 GB"]
    .filter((c) => landing.includes(c));
  check(
    morte.length === 0 && !/class="price"/.test(landing),
    `la landing statica non tiene cifre del listino (${morte.join(" ") || "nessuna"})`,
  );

  // 2. ⚠️ E LA SEZIONE RESTA AGGANCIABILE. Cancellarla sembrerebbe la cosa
  // pulita, e invece toglierebbe l'invito alla beta da TUTTE le lingue: il
  // localizzatore la cerca per `id="prezzi"` e ci mette dentro il suo testo.
  // Qui non si controlla che «esista una sezione»: si prende l'espressione VERA
  // dal localizzatore e le si chiede di agganciare il file vero. Se qualcuno
  // cambia una virgola da una parte sola, questo controllo se ne accorge.
  const sorgente = /<section class="sec container" id="prezzi"\[\\s\\S\]\*\?<\\\/section>/.test(
    localizzatore,
  );
  const aggancia = /<section class="sec container" id="prezzi"[\s\S]*?<\/section>/.exec(landing);
  check(
    sorgente && Boolean(aggancia) && /close-cta/.test(aggancia?.[0] ?? ""),
    "il localizzatore aggancia ancora la sezione prezzi della landing",
  );
}

// ── LA CONFERMA PARLA LA LINGUA DEL CLIENTE (9/8) ───────────────────────────
// ⚠️ Marco ha respinto la prima versione, che era in italiano fisso: «la tua
// scelta non mi piace». Aveva ragione, e la misura che ha fatto emergere e'
// peggiore di quello che avevo dichiarato — non era solo la mail: **venticinque
// dizionari su trentadue mostravano la schermata d'ordine in INGLESE**, comprese
// le due formule di legge. Questi controlli tengono chiuso quel buco.
{
  const codici = read("src/lib/i18n/lingue.ts");
  const elencate = [...codici.matchAll(/"([a-z]{2})",/g)].map((m) => m[1]);
  check(
    // ⚠️ 12/8: qui c'era `=== 32` due volte, ed e' diventato falso nel momento
    // esatto in cui sono entrate arabo, cinese, giapponese e coreano. La cosa
    // vera da sorvegliare non e' il numero, sono DUE invarianti: che non ci
    // siano doppioni (un codice ripetuto rompe il caricatore in silenzio) e che
    // non se ne perdano per strada. Trentadue e' il pavimento storico, non il
    // tetto.
    elencate.length === new Set(elencate).size && elencate.length >= 32,
    `l'elenco delle lingue non ha doppioni e non ne perde (${elencate.length} dichiarate, ${new Set(elencate).size} distinte)`,
  );

  // 1. OGNI LINGUA HA LE SUE PAROLE, SU DISCO.
  // Il tipo garantisce che un file dichiarato sia completo; non garantisce che
  // esista. Un `import()` verso un file mancante e' un errore di compilazione,
  // quindi in teoria basterebbe — ma il conto qui sopra e' quello che si legge
  // quando si aggiunge una lingua, ed e' li' che si dimentica il file.
  const daDisco = readdirSync(resolve(root, "src/features/legal/conferma-testi"))
    .filter((f) => /^[a-z]{2}\.ts$/.test(f))
    .map((f) => f.slice(0, 2));
  const senzaTesti = elencate.filter((c) => !daDisco.includes(c));
  check(
    senzaTesti.length === 0 && daDisco.length === elencate.length,
    `la conferma d'ordine ha le sue parole in tutte le lingue (mancano: ${senzaTesti.join(" ") || "nessuna"})`,
  );

  // 2. ⚠️ NESSUN DIZIONARIO MOSTRA PIU' L'INGLESE SULLA SCHERMATA D'ORDINE.
  // E' il difetto esatto che Marco ha fatto notare, misurato: `i18n-add.mjs`
  // da' testo proprio solo a it/en/es/fr/de/pt/nl e ripiega sull'inglese per
  // gli altri venticinque. Su una schermata qualunque e' un fastidio; su
  // quella dove si riconosce l'obbligo di pagare e' una formula di legge che
  // il cliente non legge nella sua lingua.
  const spuntaInglese = "I understand that this order carries an obligation to pay";
  const pulsanteInglese = "Order with obligation to pay";
  const inInglese = [];
  for (const c of elencate) {
    if (c === "en") continue;
    const d = read(`src/lib/i18n/${c}.ts`);
    if (d.includes(spuntaInglese) || d.includes(pulsanteInglese)) inInglese.push(c);
  }
  check(
    inInglese.length === 0,
    `nessun dizionario lascia in inglese le formule dell'ordine (${inInglese.join(" ") || "nessuno"})`,
  );

  // 3. LA LINGUA SI REGISTRA COL CONSENSO, E LA CONFERMA LA RILEGGE.
  // Senza il primo pezzo il server non saprebbe in che lingua ha presentato
  // l'ordine; senza il secondo la saprebbe e non la userebbe.
  const rotta = soloCodice(read("src/app/api/[[...route]]/subscriptions.ts"));
  check(
    /lingua: z\.enum\(CODICI_LINGUA\)/.test(rotta) &&
      /scriviConsenso\(\{[\s\S]{0,400}?lingua,/.test(rotta) &&
      /consenso\?\.lingua/.test(rotta),
    "la lingua dell'ordine si registra col consenso e la conferma la rilegge",
  );
  // E la cassa di Stripe parla la stessa lingua, con una lista di permessi:
  // un locale che Stripe non conosce e' un pagamento che non si apre.
  check(
    /localeStripe\(lingua\)/.test(rotta) &&
      /SENZA_LOCALE_STRIPE/.test(read("src/features/legal/locale-stripe.ts")),
    "anche la cassa di Stripe parla la lingua del cliente, e solo se la conosce",
  );
}

// IL PAYWALL DICE IL PREZZO, e lo LEGGE invece di ricopiarlo.
const modale = read("src/features/subscriptions/components/subscription-modal.tsx");
check(
  /data-testid="paywall-prezzo"/.test(modale) &&
    /from "@\/features\/prezzi\/prezzi"/.test(modale) &&
    !/7,90|5,90/.test(soloCodice(modale)),
  "il paywall dice il prezzo, e lo legge dall'unico posto dove e' scritto",
);
// ── BLOCCO L4b (8/8): LA FINESTRA VENDE QUELLO CHE NOMINA ──────────────────
// Aveva UN pulsante solo, cablato su `periodicita: "mensile"`, sotto un testo
// che diceva «con l'annuale N mesi sono in regalo»: nominava un'offerta e poi
// non la vendeva. Il periodo cablato e' la forma esatta del difetto, quindi e'
// la forma esatta che questo controllo vieta.
check(
  /periodicita: periodo/.test(soloCodice(modale)) &&
    !/periodicita: "mensile"/.test(soloCodice(modale)) &&
    /data-testid="paywall-periodo"/.test(modale),
  "il paywall manda il periodo SCELTO, non uno cablato",
);
// ⚠️ E NON OFFRE DI COMPRARE QUANDO I PIANI SONO SPENTI.
// Trovato costruendo L4b, non era nella richiesta: con
// `PIANI_A_PAGAMENTO_ATTIVI = false` gli otto prezzi su Stripe non esistono,
// il checkout risponde **400 «Prezzo non configurato»** e chi premeva riceveva
// un avviso rosso generico — un vicolo cieco che non diceva di esserlo.
// `/prezzi` la distinzione la faceva gia': era applicata a una superficie sola.
check(
  modale.includes("PIANI_A_PAGAMENTO_ATTIVI") &&
    /data-testid="paywall-avviso-beta"/.test(modale) &&
    /data-testid="paywall-compra"/.test(modale) &&
    /"data-vendite"\)\) === "aperte"/.test(
      soloCodice(read("e2e/smoke-modelli-pro.mjs")),
    ),
  "il paywall non vende a vendite chiuse, e la prova lo DERIVA dalla stessa fonte",
);
// ⚠️ E NON PARLA ITALIANO A CHI HA SCELTO UN'ALTRA LINGUA.
// Il riquadro del prezzo era scritto a mano in italiano dentro un prodotto in
// trentadue lingue: «Prezzo di lancio invece di … — e chi entra adesso lo tiene
// per sempre» lo leggeva **anche chi ha l'interfaccia in tedesco**. E' la stessa
// famiglia delle date della voce 82, sulla superficie che decide un pagamento.
check(
  !/al mese|in regalo|Prezzo di lancio/.test(soloCodice(modale).replace(/"pro\.[^"]*"/g, "")) &&
    /t\("pro\.prezzo\.alMese"\)/.test(modale),
  "il riquadro del prezzo nel paywall e' tradotto, non scritto a mano in italiano",
);

// ══ BLOCCHI L5-L6 (8/8) — sconti alla cassa e registro degli inviti ═════════
const cassaSrv = read("src/app/api/[[...route]]/subscriptions.ts");
const premiSrv = read("src/lib/server/premi.ts");
const migrazioni = read("src/lib/server/admin-migrations.ts");

// ⚠️ O IL BUONO O IL CAMPO, MAI TUTTI E DUE.
// Stripe RIFIUTA una sessione che porta insieme `discounts` e
// `allow_promotion_codes`: sarebbe un pagamento che non si apre, e lo
// scopriremmo dal primo cliente. Qui si pretende la forma che rende
// l'esclusione strutturale — un `if/else` su una cosa sola — invece di due
// campi che qualcuno puo' aggiungere in due punti diversi senza accorgersene.
check(
  /\.\.\.\(sconto \? \{ discounts: sconto \} : \{ allow_promotion_codes: true \}\)/.test(
    soloCodice(cassaSrv),
  ),
  "alla cassa arriva o il buono o il campo del codice, mai tutti e due",
);
// E LA REGOLA STA IN UN MODULO PURO, non dentro la rotta: `server-only`
// impediva a qualunque prova di importarla, e li' dentro ci sono due cose che
// sbagliate costano soldi (il premio che non deve toccare l'annuale, e
// l'esclusione qui sopra).
check(
  cassaSrv.includes('import("@/features/premi/sconti")') &&
    /periodicita === "mensile"/.test(soloCodice(read("src/features/premi/sconti.ts"))) &&
    !/mesi > 0 && !sconto && periodicita/.test(soloCodice(cassaSrv)) &&
    read("tests/sconti-cassa.test.ts").includes("sull'ANNUALE il premio in mesi non si applica"),
  "la regola dello sconto alla cassa e' pura, provata, e non piu' dentro la rotta",
);
// ⚠️ IL REGISTRO SI SCRIVE IN CODA: NIENTE PIU' `UPDATE ... pagato`.
// Con un booleano riscritto in posto, togliere un premio rimborsato vuol dire
// **cancellare il fatto che c'era stato**, e nessuno puo' piu' dire quando una
// segnalazione e' diventata pagante.
check(
  !/UPDATE "premio_uso" SET "pagato"/.test(premiSrv) &&
    /INSERT INTO "premio_evento"/.test(premiSrv) &&
    premiSrv.includes("annullaPremio"),
  "i premi si scrivono in coda: nessun aggiornamento in posto della colonna «pagato»",
);
// ⚠️ E L'ORDINE LO DA' LA SEQUENZA, NON LA DATA.
// Due fatti nello stesso millisecondo esistono — il webhook di Stripe consegna
// in parallelo — e con `ORDER BY at` due righe pari escono a caso: lo stesso
// invito conterebbe come pagante un giorno si' e uno no.
check(
  /ORDER BY e\."usoId", e\."seq" DESC/.test(premiSrv) &&
    /ORDER BY "seq" DESC/.test(premiSrv) &&
    !/ORDER BY "at"/.test(premiSrv),
  "lo stato di un invito si legge per SEQUENZA, non per data",
);
// La migrazione esiste, gira, ed e' dichiarata: senza il nome in
// MIGRATED_TABLES il pulsante di /admin non direbbe se e' passata.
check(
  /const v43 = async/.test(migrazioni) &&
    /await v43\(\);/.test(migrazioni) &&
    migrazioni.includes('"premio_evento"') &&
    /bigserial PRIMARY KEY/.test(migrazioni),
  "la v43 crea il registro dei premi, gira, ed e' dichiarata fra le tabelle",
);
// UN PAGAMENTO CHE TORNA INDIETRO TOGLIE IL PREMIO. Senza questo ramo il
// premio maturato con una carta rubata resta maturato per sempre — ed e'
// esattamente la meta' che con la vecchia colonna non si poteva scrivere.
check(
  /charge\.refunded/.test(cassaSrv) &&
    /charge\.dispute\.created/.test(cassaSrv) &&
    cassaSrv.includes("annullaPremio"),
  "un rimborso o una contestazione scrivono l'annullamento del premio",
);

// ══ IL PREMIO SI INCASSA UNA VOLTA SOLA (9/8) ══════════════════════════════
// Il difetto che questi cancelli chiudono non dava nessun errore e valeva un
// abbonamento gratis a tempo indeterminato: il saldo si ricalcolava dal
// **maturato** a ogni cassa aperta, quindi disdici-e-riabbonati produceva un
// secondo buono dello stesso valore, e cosi' a ogni giro. Il tetto di dodici
// mesi non lo fermava — e' un tetto sul saldo, non sul totale incassato.
const premiPuro = soloCodice(read("src/features/premi/premi.ts"));
check(
  /export const mesiDisponibili/.test(premiPuro) &&
    /mesiDisponibili\(/.test(soloCodice(cassaSrv)) &&
    /stato\.mesiSpesi/.test(soloCodice(cassaSrv)) &&
    !/mesiTotali\(stato\.invitatiPaganti/.test(soloCodice(cassaSrv)),
  "alla cassa arriva il SALDO, non il totale maturato",
);
// ⚠️ E LA SPESA SI SEGNA AL PAGAMENTO, NON ALLA CASSA. Fra la cassa e il
// pagamento c'e' un carrello che si puo' abbandonare: segnarla li' brucerebbe
// i mesi di chi ci ripensa. `subscription.id` esiste **solo** nel webhook —
// la rotta di checkout non ha nessun abbonamento in mano — quindi questa e'
// una prova di DOVE sta la chiamata, non solo che ci sia.
check(
  /segnaSpeso\(\s*session\.metadata\.userId,\s*mesiSpesi,\s*subscription\.id\s*\)/.test(
    soloCodice(cassaSrv),
  ) && /mesiPremio > 0 \? \{ mesiPremio: String\(mesiPremio\) \}/.test(soloCodice(cassaSrv)),
  "i mesi spesi si segnano nel webhook, con l'id dell'abbonamento",
);
// ⚠️ L'INDICE UNICO NON E' UN DI PIU'. `ON CONFLICT ("riferimento")` senza un
// indice unico sotto **alza**, e `segnaSpeso` inghiotte l'errore: la spesa non
// verrebbe mai scritta e il difetto tornerebbe vivo, in silenzio. E il nome in
// MIGRATED_TABLES e' l'unico modo che ha il pulsante di /admin di dire se la
// tabella e' arrivata davvero.
check(
  /const v50 = async/.test(migrazioni) &&
    /await v50\(\);/.test(migrazioni) &&
    /CREATE UNIQUE INDEX IF NOT EXISTS "premio_speso_riferimento"/.test(migrazioni) &&
    /"premio_speso",/.test(migrazioni) &&
    /ON CONFLICT \("riferimento"\) DO NOTHING/.test(soloCodice(premiSrv)),
  "la v50 crea `premio_speso` con l'indice unico che rende la spesa scrivibile una volta sola",
);
// ⚠️ E LA SPESA NON ENTRA NEL REGISTRO DEGLI INVITI. Ogni riga di
// `premio_evento` appartiene a un `usoId` e lo stato di un invito e' il suo
// ultimo fatto: uno `speso` li' dentro farebbe rispondere «no» a `ePagante`,
// cioe' spendere un mese ne cancellerebbe un altro.
check(
  !/"speso"/.test(soloCodice(read("src/features/premi/registro.ts"))) &&
    /INSERT INTO "premio_speso"/.test(soloCodice(premiSrv)),
  "la spesa sta in una tabella sua, non fra i fatti di un invito",
);
// La pagina dei premi mostra il SALDO. Il totale maturato resta scritto, ma
// sotto: chi legge «hai 3 mesi», va alla cassa e non vede nessuno sconto non
// pensa «li avevo gia' usati», pensa che glieli abbiamo tolti.
check(
  /mesiDisponibili: mesiDisponibili\(/.test(read("src/app/api/[[...route]]/premi.ts")) &&
    /\{dati\?\.mesiDisponibili \?\? 0\}/.test(
      read("src/app/(dashboard)/premi/premi-client.tsx"),
    ),
  "la pagina dei premi mostra i mesi che restano, non quelli maturati",
);

// ══ VOCE 88 (8/8) — la quota AI cambia col piano, e si vede ════════════════
// ⚠️ DALLA 259 (fusione 12/9) il muro unico vive in `blocco-quota.ts`: ai.ts e
// le otto rotte fal delegano, così la risposta «ai-spenta» vale per tutte le
// rotte AI e non solo per /generate-image. La sorveglienza segue il codice.
const rotteAi = read("src/app/api/[[...route]]/ai.ts");
const muroQuota = read("src/lib/server/blocco-quota.ts");
const rotteAdmin = read("src/app/api/[[...route]]/admin.ts");
const quotaPura = read("src/features/ai/quota.ts");
// ⚠️ IL BLOCCO E LA BARRA LEGGONO LA STESSA FUNZIONE.
// Se facessero due conti diversi, il giorno in cui divergono la barra dice «te
// ne restano tre» e il pulsante risponde «hai finito»: chi guarda non pensa a
// un difetto, pensa che gli sia stato tolto qualcosa.
check(
  /statoQuota/.test(rotteAi) &&
    read("src/app/api/[[...route]]/quota-ai.ts").includes("statoQuota") &&
    read("src/app/(dashboard)/account/quota-ai-card.tsx").includes("/api/quota-ai"),
  "il blocco e la barra della quota AI leggono lo stesso conto",
);
// SI CONTA DOPO IL SUCCESSO, MAI PRIMA: far pagare una quota per una cosa non
// ricevuta e' il difetto peggiore che questa voce possa produrre. Le strade
// della generazione sono DUE (fornitore principale e ripiego) e vanno contate
// tutte e due, altrimenti la quota vale il doppio proprio quando i crediti del
// fornitore sono finiti — cioe' quando la gente genera di piu'.
// ⚠️ Contare le occorrenze di una stringa protegge la FORMA del codice; qui si
// protegge il fatto. Le due strade della generazione attraversano una porta
// sola, quindi l'aggancio e' uno: si controlla che sia quello vero e che dentro
// quella porta si conti PRIMA di ogni uscita.
// ⚠️ Si conta **ogni immagine ottenuta dal fornitore**, anche quella che poi
// rifiutiamo: l'unita' venduta e' «operazioni AI» (pagina dei prezzi e scheda in
// /account) e quel tetto e' derivato dal costo che sosteniamo noi. Non contarla
// aprirebbe un buco — chiedere una proporzione che il fornitore non rispetta
// costerebbe a noi e niente a chi la chiede. La regola di `consumo-ai.ts` («si
// conta dopo che l'operazione e' riuscita») riguarda il tentativo **senza
// risultato**, che non arriva nemmeno alla consegna.
const portaConsegna = read("src/lib/server/consegna-immagine.ts");
const doveSiConta = portaConsegna.indexOf("await conta();");
// ⚠️ L'ancora e' `return {` e non `stato: "non-misurabile"`: quelle parole
// compaiono anche nella dichiarazione del tipo, molte righe piu' su, e
// un'ancora che combacia due volte non misura quello che si crede.
const dovEsceLaPrima = portaConsegna.indexOf("return {");
check(
  // UNA sola chiamata: l'`import` destruttura il nome senza parentesi, quindi
  // l'unica occorrenza con la parentesi e' il punto in cui la rotta chiama.
  (rotteAi.match(/generaEConsegna\(/g) || []).length === 1 &&
    /conta: \(\) => segnaOperazione\(c, "generate-image"\)/.test(rotteAi) &&
    /conserva: \([^)]*\) => tieni\(/.test(rotteAi) &&
    doveSiConta > 0 &&
    dovEsceLaPrima > 0 &&
    doveSiConta < dovEsceLaPrima &&
    (rotteAi.match(/await segnaOperazione\(c, /g) || []).length >= 2 &&
    /const fuoriQuota = await quotaEsaurita\(c, "generate-image"\)/.test(rotteAi) &&
    /const fuoriQuota = await quotaEsaurita\(c, "remove-bg"\)/.test(rotteAi) &&
    /const fuoriQuota = await quotaEsaurita\(c, "magic-eraser"\)/.test(rotteAi),
  "le tre operazioni care controllano la quota, e ogni immagine ottenuta si conta una volta",
);

// ══ VOCE 106 (12/8) — UNA VOLTA OTTENUTI I BYTE, NIENTE GENERA DUE VOLTE ═════
// Il ripiego su Space e' una **seconda generazione vera**, cioe' un secondo
// costo. Se la consegna stesse dentro il `try` della chiamata al fornitore,
// qualunque errore successivo ai byte — contare, conservare, serializzare —
// verrebbe scambiato per «il principale e' caduto» e farebbe pagare due
// immagini per una. L'ordine e' quindi una struttura: `ottieniImmagine` e'
// l'unico posto in cui il ripiego puo' partire, e la consegna viene chiamata
// **dopo** che quella funzione e' tornata. Qui si controlla che resti cosi':
// ⚠️ Ancore aggiornate il 14/8 e portate su AST. Cercavano due frasi letterali
// che la voce 106 ha cambiato PER RAFFORZARE questo stesso invariante, e la
// sonda era diventata rossa su un codice piu' sicuro di prima.
const albero = (p) => ts.createSourceFile(p, read(p), ts.ScriptTarget.Latest, true);
// ⚠️ Il corpo a blocco NON e' stile: `forEachChild` si ferma al primo valore di
// ritorno truthy, quindi una arrow che restituisce l'array visita un figlio solo.
const rami = (n, out = []) => {
  out.push(n);
  n.forEachChild((c) => {
    rami(c, out);
  });
  return out;
};
// ⚠️ Il nome CHIAMATO, non il testo dell'espressione: dentro `generaEConsegna`
// il ripiego si invoca come `fonti.ripiego()`, e un confronto sul testo intero
// leggerebbe «fonti.ripiego» e non lo vedrebbe. E' la forma realistica della
// regressione, ed era il buco che la controprova esterna ha trovato.
const nomeChiamato = (x) => {
  if (ts.isIdentifier(x.expression)) return x.expression.text;
  if (ts.isPropertyAccessExpression(x.expression)) return x.expression.name.text;
  return "";
};
const chiamateA = (n, nome) =>
  rami(n).filter((x) => ts.isCallExpression(x) && nomeChiamato(x) === nome);
const dentro = (n, a) => n.getStart() >= a.getStart() && n.getEnd() <= a.getEnd();
const funzione = (f, nome) =>
  rami(f).find((n) => ts.isVariableDeclaration(n) && n.name.getText() === nome);
const proprieta = (f, nome) =>
  rami(f).find((n) => ts.isPropertyAssignment(n) && n.name.getText() === nome);

const fGenera = albero("src/lib/server/genera-immagine.ts");
const fRotte = albero("src/app/api/[[...route]]/ai.ts");
const ottieni = funzione(fGenera, "ottieniImmagine");
const consegnaFn = funzione(fGenera, "generaEConsegna");
const alRipiego = chiamateA(fGenera, "ripiego");
const laFonte = consegnaFn ? chiamateA(consegnaFn, "ottieniImmagine") : [];
const laConsegna = consegnaFn ? chiamateA(consegnaFn, "consegnaImmagine") : [];
// ⚠️ Il vaglio si valida ESATTAMENTE, non «c'e' un if che nomina la funzione»:
// togliere il solo `!` lascia l'if e la chiamata dove sono e INVERTE la guardia,
// cioe' fa partire il ripiego proprio sugli esiti ambigui.
const vaglioValido = (n) => {
  if (!ts.isIfStatement(n) || !ts.isPrefixUnaryExpression(n.expression)) return false;
  if (n.expression.operator !== ts.SyntaxKind.ExclamationToken) return false;
  const chiamata = n.expression.operand;
  if (!ts.isCallExpression(chiamata) || nomeChiamato(chiamata) !== "ripiegoConsentito") return false;
  if (chiamata.arguments.length !== 1 || chiamata.arguments[0].getText() !== "motivo") return false;
  // ⚠️ E il ramo vero ESCE, per davvero: un blocco con UNA sola istruzione, ed
  // e' un `return`. «Contiene da qualche parte un return» accetterebbe un
  // `if (false) return x;` annidato — vero per la sonda, e in esecuzione si
  // cade oltre l'if fino al ripiego, che e' esattamente cio' che si vieta.
  if (!ts.isBlock(n.thenStatement) || n.thenStatement.statements.length !== 1) return false;
  const sola = n.thenStatement.statements[0];
  return ts.isReturnStatement(sola) && chiamateA(sola, "ripiego").length === 0;
};
const ilVaglio = ottieni ? rami(ottieni).find(vaglioValido) : undefined;

// ⚠️ E il motivo dev'essere QUEL calcolo e nient'altro: un corpo come
// `(classificaFallimento(...), "mai-partita")` contiene la chiamata giusta e
// butta via il risultato, restituendo la costante che riapre la spesa doppia.
//
// ⚠️ 23/8: LA SONDA SEGUE LA SEPARAZIONE IN DUE FASI, e ci guadagna. Fino a
// ieri il motivo era una proprieta' scritta in linea nell'unica rotta, e questa
// sonda ne guardava UNA. Adesso le strade che producono byte sono due — la
// generazione tutta in una volta (barra dell'editor) e il ritiro della seconda
// fase (pagina `/genera-immagini`) — e attraversano una porta sola,
// `consegnaGenerazione`, a cui il motivo arriva come PARAMETRO. Quindi non si
// guarda piu' una proprieta': si guardano TUTTI i passaggi da quella porta, e
// si pretende che ognuno calcoli il motivo invece di affermarlo. Una strada
// nuova che scrivesse `() => "mai-partita"` — cioe' che riaprisse la spesa
// doppia — cadrebbe qui, e prima non l'avrebbe vista nessuno.
const motivoCalcolato = (arg) => {
  if (!arg || !ts.isArrowFunction(arg) || arg.parameters.length !== 0) return false;
  const corpo = arg.body;
  return (
    ts.isCallExpression(corpo) &&
    nomeChiamato(corpo) === "classificaFallimento" &&
    corpo.arguments.length === 1
  );
};
// La porta unica, e tutti i suoi passaggi. `consegnaGenerazione(c, principale,
// motivoDelFallimento, richiesta)`: gli indici sono il contratto.
const laPorta = funzione(fRotte, "consegnaGenerazione");
const passaggi = chiamateA(fRotte, "consegnaGenerazione").filter(
  (x) => !laPorta || !dentro(x, laPorta),
);
const laCallback = proprieta(fRotte, "ripiego");
// ⚠️ 17/8: LE DUE STRADE SI SONO SCAMBIATE DI POSTO, e questa sonda descriveva
// quella vecchia. Fino al 16/8 il primario era fal-ai (a consumo) e lo Space era
// il ripiego, quindi si pretendeva `fluxViaSpace` DENTRO la callback del
// ripiego. Adesso lo Space e' il primario e il ripiego non genera piu' niente —
// perche' l'unico secondo fornitore disponibile sarebbe a consumo, e un guasto
// della strada gratuita non deve poter aprire una spesa che nessuno ha chiesto.
// La sonda segue lo spostamento e ci AGGIUNGE la clausola nuova: dentro il
// ripiego non ci deve essere nessuna generazione.
// Le due strade che producono byte, una per fase. Ognuna deve stare DENTRO il
// «principale» di un passaggio dalla porta: una generazione fuori di li'
// sarebbe una strada che consegna senza contare la quota.
const alloSpace = chiamateA(fRotte, "generaConSpace");
const alRitiro = chiamateA(fRotte, "ritiraDaSpace");
const dentroUnPrimario = (chiamata) =>
  passaggi.some((p) => p.arguments[1] && dentro(chiamata, p.arguments[1]));
// ⚠️ «IL RIPIEGO NON GENERA» SI VERIFICA SULLA FORMA, NON SU UN ELENCO DI NOMI.
// La prima versione di questa sonda guardava se dentro `ripiego` ci fosse una
// chiamata a `generaConSpace`, e diceva «il ripiego non genera niente»:
// affermazione piu' larga della misura. Sarebbe rimasta VERDE con un
// `client.textToImage({provider: FAL.id})` li' dentro, cioe' proprio con la
// spesa che si vuole vietare — e nessun elenco di nomi vietati chiude il buco,
// perche' il nome successivo non e' ancora stato inventato.
// Qui si pretende invece che il corpo sia ESATTAMENTE `() => Promise.resolve(null)`:
// una forma chiusa, dentro cui non c'e' posto per nessuna chiamata, di nessun
// fornitore, ne' oggi ne' domani.
const ripiegoNonGenera = (p) => {
  if (!p || !ts.isArrowFunction(p.initializer)) return false;
  if (p.initializer.parameters.length !== 0) return false;
  const corpo = p.initializer.body;
  if (!ts.isCallExpression(corpo) || nomeChiamato(corpo) !== "resolve") return false;
  if (!ts.isPropertyAccessExpression(corpo.expression)) return false;
  if (corpo.expression.expression.getText() !== "Promise") return false;
  return corpo.arguments.length === 1 && corpo.arguments[0].getText() === "null";
};
check(
  Boolean(ottieni && consegnaFn && ilVaglio && laPorta && laCallback) &&
    // La porta e' UNA e la attraversano tutti: almeno un passaggio, e la
    // chiamata che genera-e-consegna sta dentro la porta, non nelle rotte.
    passaggi.length >= 1 &&
    // Il ripiego si invoca UNA volta in tutto il file — in qualunque forma, non
    // solo `await` — dentro `ottieniImmagine` e dopo il vaglio che separa «ha
    // rifiutato» da «non so com'e' andata». Senza quel vaglio, un lavoro gia'
    // accettato farebbe partire una seconda generazione.
    alRipiego.length === 1 &&
    dentro(alRipiego[0], ottieni) &&
    ilVaglio.getStart() < alRipiego[0].getStart() &&
    // I byte prima della consegna, una consegna sola, e nessun `try` in
    // `generaEConsegna`: nessun `catch` puo' riaprire il ripiego.
    laFonte.length === 1 &&
    laConsegna.length === 1 &&
    laFonte[0].getStart() < laConsegna[0].getStart() &&
    !rami(consegnaFn).some(ts.isTryStatement) &&
    // Il motivo si CALCOLA, in OGNI passaggio: mai una costante.
    passaggi.every((p) => motivoCalcolato(p.arguments[2])) &&
    // Le due strade si invocano una volta ciascuna, e ognuna dentro il
    // «principale» di un passaggio.
    alloSpace.length === 1 &&
    alRitiro.length === 1 &&
    dentroUnPrimario(alloSpace[0]) &&
    dentroUnPrimario(alRitiro[0]) &&
    // E il ripiego vive DENTRO la porta, non nelle rotte: se ogni rotta
    // portasse il suo, una potrebbe portarne uno che genera.
    dentro(laCallback, laPorta) &&
    // E il ripiego non genera NIENTE, per FORMA: `() => Promise.resolve(null)`
    // e nient'altro. Dal 17/8 non esiste nessuna seconda strada, perche' l'unica
    // disponibile sarebbe a consumo — e un guasto della strada gratuita non deve
    // poter aprire una spesa che nessuno ha chiesto.
    ripiegoNonGenera(laCallback),
  "ottenuti i byte, nessun errore puo' far partire una seconda generazione",
);
// IL LIMITE A RAFFICA RESTA: risponde a «quanto in fretta», la quota a «quanto
// in tutto». Toglierne uno per aggiungere l'altro sarebbe uno scambio.
check(
  /enforceAiRateLimit/.test(rotteAi) && /consumeRateLimit/.test(rotteAi),
  "il limite a raffica non e' stato sostituito dalla quota: convivono",
);
// E IL TESTO NON CONSUMA NIENTE: e' una scelta, non una dimenticanza.
// ⚠️ Voce 256 (decisione chiusa): «trascrivi-audio» entra fra le operazioni
// care — la trascrizione dei sottotitoli CONTA anche se il motore è
// self-hosted. La lista si è allargata per decisione di Marco, non per
// distrazione: la prova che la difende resta lì.
check(
  (quotaPura.match(/OPERAZIONI_CARE = \[([\s\S]*?)\] as const;/)?.[1] ?? "").includes('"outpaint"') &&
    (quotaPura.match(/OPERAZIONI_CARE = \[([\s\S]*?)\] as const;/)?.[1] ?? "").includes('"segmenta"') &&
    read("tests/quota-ai.test.ts").includes("consumano quota solo le operazioni care"),
  "solo le operazioni care consumano quota, e una prova lo difende",
);
// LA MIGRAZIONE ESISTE, GIRA ED E' DICHIARATA.
check(
  /const v45 = async/.test(migrazioni) &&
    /await v45\(\);/.test(migrazioni) &&
    migrazioni.includes('"consumo_ai"'),
  "la v45 crea il contatore dei consumi AI, gira, ed e' dichiarata",
);
// ⚠️ E LA PAGINA DEI PREZZI NON PROMETTE PIU' QUELLO CHE NON DA'.
// Diceva «fino a 8 al minuto» e il codice ne dava 8 ogni QUINDICI minuti; e
// «rimuovere lo sfondo quante volte vuoi» sarebbe diventato falso l'8/8, perche'
// da quel giorno lo sfondo consuma la stessa quota. Le due frasi sono state
// sostituite da una che dice il numero vero.
// ⚠️ Si guarda `soloCodice`, non il sorgente grezzo: sopra quelle righe c'e' un
// commento che CITA le due frasi vecchie per spiegare perche' sono state tolte,
// e cercandole nel testo intero si pescherebbe quello. E' l'errore gia' pagato
// il 27/7 col `data-testid`, e questo cancello ci e' cascato mentre lo scrivevo.
const testoPrezzi = soloCodice(read("src/features/prezzi/prezzi.ts"));
check(
  !/8 al minuto/.test(testoPrezzi) &&
    !/quante volte vuoi/.test(testoPrezzi) &&
    /operazioni al mese/.test(testoPrezzi) &&
    read("tests/prezzi-verita.test.ts").includes("quotaMensile"),
  "il piano gratis non promette piu' un'AI senza limiti che non ha mai avuto",
);

// ══ BLOCCO L9 (9/8) — i consumi si vedono, e ci sono due leve ══════════════
const pannelloAi = read("src/app/admin/admin-ai-panel.tsx");
const interruttorePuro = read("src/features/ai/interruttore.ts");
// ⚠️ L'INTERRUTTORE VIENE PRIMA DEL TETTO, e l'ordine non e' estetico: se il
// conto del consumo smettesse di funzionare e tornasse zero, il tetto direbbe
// «acceso» — e l'unica cosa che deve continuare a valere in quel caso e' la
// decisione presa da una persona.
check(
  /if \(\(spenta \?\? ""\)\.trim\(\) === "1"\) return \{ acceso: false, motivo: "spenta-a-mano" \}/.test(
    interruttorePuro,
  ) &&
    read("tests/interruttore-ai.test.ts").includes("l'interruttore viene PRIMA del tetto"),
  "l'interruttore a mano vince sul tetto, e una prova lo difende",
);
// ⚠️ UNA CONFIGURAZIONE STORTA NON APRE. Un tetto vuoto o scritto male non deve
// valere «infinito»: varrebbe dire che chi sbaglia a scrivere una casella
// spegne la protezione senza accorgersene.
check(
  /return Number\.isFinite\(n\) && n > 0 \? Math\.floor\(n\) : TETTO_AI_PREDEFINITO/.test(
    interruttorePuro,
  ),
  "un tetto scritto storto torna al predefinito, non a «nessun limite»",
);
// LE TRE ROTTE CARE CHIEDONO L'INTERRUTTORE, e rispondono con un MOTIVO: un
// errore generico manda la gente a riprovare e a pensare che sia guasto.
check(
  /error: "ai-spenta", motivo: stato\.motivo/.test(muroQuota) &&
    /statoAiOra/.test(muroQuota),
  "quando l'AI e' spenta le rotte lo dicono, invece di sembrare rotte",
);
// IL PANNELLO NON SCRIVE COLORI A MANO: sul tema scuro un `bg-red-500`
// resterebbe identico mentre tutto il resto cambia. E' il debito che la console
// ha appena finito di pagare, e questo controllo impedisce di riaprirlo.
check(
  !/bg-(red|amber|emerald|slate)-[0-9]|text-(red|amber|emerald|slate)-[0-9]/.test(
    soloCodice(pannelloAi),
  ) && /adm-tono-(ok|allerta|guasto)/.test(pannelloAi),
  "il pannello dei consumi usa i token del tema, non colori scritti a mano",
);
// E LA PROVA GUARDA COSA VIENE MANDATO, non solo cosa compare: un bottone che
// cambia etichetta senza dire niente al server e' peggio di un bottone assente.
check(
  read("e2e/smoke-consumi-ai.mjs").includes("il server ha ricevuto") &&
    read("package.json").includes("e2e/smoke-consumi-ai.mjs"),
  "la prova dell'interruttore legge il corpo della richiesta, ed e' nella corsa",
);
// LEGGERE PUO' UN ADMIN, SCRIVERE SOLO UN SUPERUSER: spegnere l'AI a tutti o
// alzare il tetto sono decisioni che costano soldi.
// ⚠️ Le due rotte vivono in un FILE LORO, e non e' una preferenza: `admin.ts`
// ha un tetto di righe e questa consegna l'aveva superato (1.087 su 1.040).
// La regola del progetto e' che si paga il posto, non si alza il tetto.
const rotteConsumi = read("src/app/api/[[...route]]/admin-consumi.ts");
check(
  /\.get\("\/", async \(c\) => \{\s*if \(!\(await allow\(c\)\)\)/.test(rotteConsumi) &&
    /if \(!\(await allowSuper\(c\)\)\)/.test(rotteConsumi) &&
    read("src/app/api/[[...route]]/route.ts").includes('.route("/admin/consumi-ai", adminConsumi)'),
  "i consumi li legge un admin, l'interruttore lo gira solo un superuser",
);

// ══ BLOCCO L10 / VOCE 65 (9/8) — il motore musicale, scelto e costruito ════
const motoreMusica = read("src/features/musica/motore.ts");
const rottaMusica = read("src/app/api/[[...route]]/musica.ts");
// ⚠️ LA LICENZA E' LA PRIMA COSA, ed e' la regola 7 del progetto: MIT/Apache/BSD
// si possono usare, GPL/AGPL/CC-NC no. Qui sta scritta accanto al modello,
// perche' un motore scelto senza licenza verificata e' un problema legale che
// si scopre tardi.
check(
  /licenzaCodice: "(MIT|Apache-2\.0|BSD)"/.test(motoreMusica) &&
    /licenzaPesi: "(MIT|Apache-2\.0|BSD)"/.test(motoreMusica) &&
    read("tests/musica-motore.test.ts").includes("la licenza permette l'uso commerciale"),
  "il motore musicale ha una licenza permissiva, dichiarata e provata",
);
// E IL COSTO PER CANZONE E' MISURATO, non stimato: e' meta' del confine scritto
// nella voce 65 («un modello scelto, con licenza verificata e costo per canzone
// misurato — o la riga sparisce dal listino»).
check(
  /costoCentesimiUsd: [0-9.]+/.test(motoreMusica) &&
    read("tests/musica-motore.test.ts").includes("la promessa dell'Ultra sta dentro il suo prezzo"),
  "il costo per canzone e' scritto, e una prova verifica che stia dentro il prezzo dell'Ultra",
);
// ⚠️ IL BONUS E' UN TRAGUARDO, NON DIECI IN PIU' A TUTTI. Il listino dice «30 al
// mese, PIU' 10 DI BONUS SE FINISCI LE PRIME»: con «40 e basta» la frase
// resterebbe vera nel totale e falsa nel modo.
check(
  /bonusSbloccato = fatte >= base/.test(motoreMusica) &&
    read("tests/musica-motore.test.ts").includes("il bonus è un TRAGUARDO"),
  "il bonus delle canzoni scatta solo dopo aver finito le prime",
);
// SI CONTA DOPO IL SUCCESSO, e la canzone non ricevuta non si paga. Qui pesa
// piu' che sulle immagini: di canzoni ce ne sono trenta al mese, non 400.
check(
  /await segnaCanzone\(me\);/.test(rottaMusica) &&
    rottaMusica.indexOf("await segnaCanzone") > rottaMusica.indexOf("const esito = await generaCanzone"),
  "una canzone si conta solo dopo che e' stata prodotta davvero",
);
// L'INTERRUTTORE GLOBALE VALE ANCHE QUI: una canzone costa dieci volte
// un'immagine, quindi il tetto di spesa la ferma come ferma il resto.
check(
  /statoAiOra/.test(rottaMusica) && /error: "ai-spenta"/.test(rottaMusica),
  "il tetto di spesa spegne anche la musica, non solo le immagini",
);
// E LA CANZONE ENTRA NELLO STUDIO VIDEO COME UN FILE CARICATO: se restasse un
// file scaricato avremmo costruito un giocattolo accanto allo Studio.
check(
  read("src/app/video/page.tsx").includes("<GeneraMusica onCanzone={(file) => addMusic([file])} />") &&
    read("e2e/smoke-musica-ai.mjs").includes("music-name") &&
    read("package.json").includes("e2e/smoke-musica-ai.mjs"),
  "la canzone generata diventa la traccia audio, e una prova in browser lo verifica",
);

// ══ LA CAPACITA' CRESCE CON CHI PAGA (10/8) ════════════════════════════════
// Decisione di Marco: gli 8 GiB non sono piu' il tetto del prodotto ma il
// bacino del piano gratuito, e ogni abbonato attivo porta la capacita' che gli
// e' stata venduta. Il difetto chiuso: il primo cliente Pro veniva rifiutato al
// 32% della sua quota, e con il motivo sbagliato — il controllo globale veniva
// prima di quello personale, quindi «hai finito il TUO spazio» era
// irraggiungibile per Pro e Ultra.
{
  const logica = soloCodice(read("src/features/storage/prenotazione-logica.ts"));
  const capacita = read("src/features/storage/capacita.ts");
  // ⚠️ `soloCodice`: il commento in cima al file NOMINA `DISTINCT ON`, e un
  // cancello che legge il sorgente grezzo resterebbe verde su una query da cui
  // la deduplica e' stata tolta. Misurato in collaudo il 10/8.
  const conteggio = soloCodice(read("src/lib/server/abbonati-attivi.ts"));

  // ⚠️ L'ORDINE. La quota personale si guarda PRIMA di quella complessiva: e'
  // la riga che fa arrivare alla persona il messaggio vero.
  const iUtente = logica.indexOf('return { ok: false, motivo: "utente" }');
  const iGlobale = logica.indexOf('return { ok: false, motivo: "globale" }');
  check(
    iUtente > 0 && iGlobale > 0 && iUtente < iGlobale,
    "si controlla prima la quota personale, poi quella complessiva",
  );

  // ⚠️ E chi paga non lo ferma il bacino gratuito.
  check(
    /const paga = opts\.pianoRichiedente === "pro" \|\| opts\.pianoRichiedente === "ultra";/.test(
      logica,
    ) && /if \(!paga && globale > opts\.capacitaTotale\)/.test(logica),
    "un abbonato dentro la sua quota non viene fermato dal bacino gratuito",
  );

  // ⚠️ La capacita' si DERIVA dagli abbonamenti, e la capacita' aggiunta e'
  // quella venduta: due costanti gemelle prima o poi divergono.
  check(
    /spazioDelPiano\("pro"\)/.test(capacita) &&
      /spazioDelPiano\("ultra"\)/.test(capacita) &&
      /QUOTE\.pro\.aiMese/.test(capacita) &&
      /DISTINCT ON \("userId"\)/.test(conteggio) &&
      /export const contaAttivi/.test(conteggio),
    "la capacita' si deriva dagli abbonamenti attivi, senza duplicazioni",
  );

  // ⚠️ E le tre situazioni che Marco ha chiesto hanno una prova ciascuna.
  const proveConto = read("tests/abbonati-attivi.test.ts");
  check(
    /disdetta a fine periodo/.test(proveConto) &&
      /pagamento fallito e periodo di tolleranza/.test(proveConto) &&
      /riabbonamento e cambio piano: mai due volte/.test(proveConto),
    "disdetta, tolleranza e cambio piano hanno la loro prova",
  );

  // Il freno d'emergenza resta separato dalle quote contrattuali.
  check(
    read("src/features/storage/prenotazione-logica.ts").includes("FRENO D'EMERGENZA") &&
      read("src/features/ai/interruttore.ts").includes("BLOCCO D'EMERGENZA"),
    "il freno d'emergenza e' dichiarato separato dalle quote, in tutti e due i posti",
  );
}

// ══ I MESSAGGI DICONO LA VERITA' (10/8) ════════════════════════════════════
{
  const rotta = read("src/app/api/upload/route.ts");
  const client = read("src/features/storage/carica.ts");
  // «usi 1 kB su 1 kB»: la risposta non portava i numeri e il client leggeva
  // `?? 0`, che il formattatore arrotonda per eccesso a un kB.
  check(
    /usato: errore\.usato/.test(rotta) &&
      /totale: errore\.quota/.test(rotta) &&
      /motivo: errore\.motivo/.test(rotta) &&
      /const perCausa: Record<string, string>/.test(client) &&
      !/dati\?\.usato \?\? 0/.test(client),
    "il messaggio dello spazio porta i numeri veri e cambia con la causa",
  );
  // La conferma d'acquisto dice il piano comprato, non «Pro» per tutti.
  check(
    /success=1&piano=\$\{piano\}/.test(read("src/app/api/[[...route]]/subscriptions.ts")) &&
      /t\("pro\.success", \{ piano: /.test(
        read("src/features/subscriptions/components/success-modal.tsx"),
      ),
    "la conferma d'acquisto nomina il piano vero",
  );
}

// ══ LA CASSA SI APRE DAL SERVER, NON DALLA GRAFICA (10/8) ══════════════════
// Marco ha autorizzato un **collaudo live controllato**: sito pubblico chiuso,
// cassa aperta al solo amministratore, verifica lato server. Questi cancelli
// tengono ferme le tre cose che, sbagliate, non danno nessun errore — aprono e
// basta.
{
  const listino = soloCodice(read("src/features/prezzi/listino.ts"));
  const guardia = soloCodice(read("src/lib/server/vendite-guardia.ts"));
  const cassa = soloCodice(read("src/app/api/[[...route]]/subscriptions.ts"));
  const ordine = soloCodice(read("src/app/acquista/page.tsx"));

  // ⚠️ IL BUCO CHE HA APERTO QUESTO BLOCCO. Fino al 10/8 `POST /checkout` non
  // guardava l'interruttore: lo guardava solo la pagina. Cioe' la protezione
  // stava nella grafica, e una richiesta scritta a mano apriva una cassa viva
  // mentre il sito diceva «non si puo' comprare nulla».
  check(
    /venditaConsentitaA\(/.test(cassa) && /venditaConsentitaA\(/.test(ordine),
    "la cassa E la pagina d'ordine chiedono alla STESSA guardia",
  );
  // E la guardia sta prima di ogni scrittura: un rifiuto tardivo lascia in giro
  // un coupon, una riga di consenso o un cliente Stripe di un ordine mai nato.
  check(
    cassa.indexOf("venditaConsentitaA(") > 0 &&
      cassa.indexOf("venditaConsentitaA(") < cassa.indexOf("scriviConsenso({"),
    "e il permesso si chiede PRIMA di scrivere qualunque cosa",
  );
  check(
    /"spente"/.test(listino) && /"collaudo"/.test(listino) && /"aperte"/.test(listino) &&
      /export const MODALITA_AMMESSE/.test(listino) &&
      // ⚠️ E lo stato NON e' piu' scritto nel codice: sta in una variabile
      // d'ambiente solo-server. Una costante qui vorrebbe dire due verita'.
      !/export const MODALITA_VENDITE/.test(listino) &&
      /import "server-only"/.test(read("src/lib/server/modalita-vendite.ts")) &&
      // ⛔ Senza prefisso pubblico: con `NEXT_PUBLIC_` finirebbe nel pacchetto
      // JavaScript di chiunque apra il sito.
      !/NEXT_PUBLIC_MODALITA/.test(read("src/lib/server/modalita-vendite.ts")),
    "la modalita' di vendita ha tre stati, sta nell'ambiente, e non arriva al browser",
  );
  // ⚠️ In collaudo il pubblico non deve accorgersi di niente: `venditeAlPubblico`
  // e' vera **solo** in `aperte`, ed e' quella che leggono /prezzi, il confronto
  // con Canva, `llms.txt` e i dati strutturati.
  check(
    /modo === "aperte"/.test(listino) &&
      // ⚠️ Si chiude in caso di dubbio: manca, e' vuota, e' scritta male → spente.
      /: "spente";/.test(listino) &&
      /leggiModalita/.test(soloCodice(read("src/lib/server/modalita-vendite.ts"))),
    "in collaudo il pubblico non se ne accorge, e un valore storto chiude",
  );
  // ⚠️ E LA MODALITA' EFFETTIVA SI VEDE. Con lo stato in una variabile
  // d'ambiente, «le vendite sono spente» diventa una frase senza causa
  // visibile — e un valore SCRITTO MALE si comporta esattamente come uno non
  // impostato. Due situazioni identiche a vedersi e opposte da correggere: se
  // il pannello non le distingue, un refuso su Vercel si scopre dal fatto che
  // nessuno compra.
  const pannelloPagamenti = soloCodice(read("src/app/admin/admin-abbonamenti.tsx"));
  check(
    /data-testid="abbonamenti-modalita"/.test(pannelloPagamenti) &&
      /modalita\.ripiegata/.test(pannelloPagamenti) &&
      /modalita\.assente/.test(pannelloPagamenti) &&
      /diagnosiModalita\(\)/.test(soloCodice(read("src/lib/server/admin-abbonamenti.ts"))),
    "il pannello dice la modalita' effettiva, e distingue «non impostata» da «scritta male»",
  );
  // ⚠️ Al browser arriva l'ESITO, mai la variabile.
  check(
    /data-vendite=\{venditeAperteAlPubblico\(\) \? "aperte" : "chiuse"\}/.test(
      read("src/app/layout.tsx"),
    ) &&
      /dataset\.vendite === "aperte"/.test(
        soloCodice(read("src/features/subscriptions/components/subscription-modal.tsx")),
      ),
    "il paywall legge l'esito dal <body>, non la variabile",
  );
  // ⚠️ Il ruolo si legge dal DATABASE. Non da un parametro, non da
  // un'intestazione, non dal corpo: tutte cose che chi bussa controlla.
  // ⚠️ Si guarda la CHIAMATA, non che il nome compaia. Collaudando questo
  // cancello e' venuto fuori che con `/ruoloDiUtente/` restava verde anche
  // sostituendo `ruolo: await ruoloDiUtente(userId)` con `ruolo: "superuser"`:
  // la riga dell'`import` bastava a farlo tacere, e la cassa si sarebbe aperta
  // a chiunque. Un nome citato non e' un nome usato.
  check(
    /ruolo: await ruoloDiUtente\(userId\)/.test(guardia) &&
      /SELECT "role" FROM "user"/.test(soloCodice(read("src/lib/server/ruolo-utente.ts"))),
    "il permesso del collaudo si verifica sul database, non su cio' che dice il browser",
  );
  // ⛔ E la chiave `ADMIN_SETUP_KEY` qui NON apre: viaggia in un'intestazione, e
  // un segreto che viaggia e' un segreto che puo' finire in un registro.
  check(
    !/ADMIN_SETUP_KEY|hasAdminSetupKey|x-admin-key/i.test(guardia),
    "e la chiave di servizio non apre la cassa: solo il ruolo sul database",
  );
  check(
    /ruolo === "superuser"/.test(guardia) && !/ruolo === "admin"/.test(guardia),
    "in collaudo compra il solo superuser, non un `admin` qualsiasi",
  );
  check(
    /ULTRA_ACQUISTABILE = false/.test(listino) &&
      /pianiVendibili\(modo\)\.includes\(piano\)/.test(guardia),
    "⛔ l'Ultra resta fuori dalla vendita in ogni modalita'",
  );
}

// ══ IL REGISTRO DEI RECESSI (10/8) ═════════════════════════════════════════
// I Termini promettono il rimborso entro 14 giorni e sotto non c'era niente.
// ⚠️ Il denaro NON si muove dal codice: si registra la richiesta e il termine.
{
  const reg = read("src/lib/server/recessi.ts");
  check(
    // ⚠️ v53, non v52: durante il riallineamento del 10/8 l'altra sessione
    // aveva gia' una `v52` (`project.in_distruzione_dal`) e la mia e' slittata.
    // Lasciato «v52» il cancello sarebbe rimasto verde grazie alla LORO
    // migrazione, cioe' avrebbe smesso di guardare questa.
    /const v53 = async/.test(migrazioni) &&
      /await v53\(\);/.test(migrazioni) &&
      /"recesso_richiesta",/.test(migrazioni) &&
      /export const registraRichiesta/.test(reg) &&
      /GIORNI_PER_RIMBORSARE = 14/.test(reg) &&
      read("src/app/api/[[...route]]/route.ts").includes('.route("/recesso", recesso)'),
    "le richieste di recesso hanno un registro, un termine e una rotta",
  );
  check(
    !/stripe\.refunds/.test(reg) && !/refunds\.create/.test(reg),
    "e il registro non muove denaro: il rimborso resta un gesto su Stripe",
  );

  // ⚠️ MISURATO SUL SITO VERO IL 10/8, e sono due difetti della stessa
  // famiglia: una risposta tranquilla che copre un guasto.
  const pannello = soloCodice(read("src/app/admin/admin-abbonamenti.tsx"));
  check(
    /Promise<RichiestaRecesso\[\] \| null>/.test(soloCodice(reg)) &&
      /return null;/.test(soloCodice(reg)) &&
      /dati\.recessi === null/.test(pannello) &&
      /NON risponde/.test(pannello),
    "un registro dei recessi muto lo DICE: «nessuna richiesta» non e' la risposta a «non lo so»",
  );
  check(
    /MiB/.test(pannello) && /KiB/.test(pannello),
    "e lo spazio occupato sotto il GiB si legge, invece di arrotondarsi a «0 GiB»",
  );

  // ⚠️ IL REGISTRO DEVE AVERE DUE PORTE, O NON E' UN REGISTRO (10/8).
  // Al primo collaudo ne aveva ZERO: `registraRichiesta` era chiamata solo da
  // una rotta che nessuna schermata usava, e `chiudiRichiesta` non la chiamava
  // nessuno. Un elenco in cui non entra niente resta vuoto per sempre; uno da
  // cui non esce niente cresce per sempre. In tutti e due i casi il numero
  // «quante ne abbiamo aperte» — l'unico che dice se rispettiamo i 14 giorni —
  // smette di voler dire qualcosa.
  const modulo = soloCodice(read("src/app/recesso/recesso-client.tsx"));
  check(
    /fetch\("\/api\/recesso"/.test(modulo) &&
      /data-testid="recesso-invia"/.test(modulo) &&
      /account\.recesso/.test(read("src/app/(dashboard)/account/page.tsx")) &&
      /www\.immaginia\.com\/recesso/.test(read("src/features/legal/legal-testi.ts")),
    "chi ha comprato può chiedere il recesso da una schermata, e i Termini la nominano",
  );
  check(
    /"\/recesso\/:id\/chiudi"/.test(read("src/app/api/[[...route]]/admin.ts")) &&
      /chiudiRichiesta/.test(read("src/app/api/[[...route]]/admin.ts")) &&
      /recesso-chiudi-/.test(pannello),
    "e una richiesta evasa si può chiudere: l'elenco non cresce e basta",
  );
  // ⚠️ La conferma si dà solo se la scrittura e' riuscita davvero. Un «richiesta
  // registrata» detto a vuoto e' la bugia peggiore di quella schermata: la
  // persona smette di insistere e il termine di legge corre lo stesso.
  check(
    /dati\?\.ok === true/.test(modulo) && /erroreTitolo/.test(modulo),
    "e il modulo conferma solo se la richiesta e' stata davvero registrata",
  );
}

// ══ IL PERCORSO DEL DENARO, PRIMA DI ACCENDERE (10/8) ══════════════════════
// Il mandato di Marco del 10/8: preparare il Pro con le vendite SPENTE, e
// lasciare l'Ultra esplicitamente non acquistabile. Questi cancelli tengono
// ferme le correzioni che quel lavoro ha portato — tutte cose che, sbagliate,
// non danno errore.
{
  const cassa = soloCodice(read("src/app/api/[[...route]]/subscriptions.ts"));
  const lettore = read("src/features/subscriptions/stripe-payload.ts");

  // ⚠️ NIENTE LETTURE AL PRIMO LIVELLO. Dalla versione 2025-03-31 dell'API di
  // Stripe `invoice.subscription` e `subscription.current_period_end` non
  // esistono piu' li': su un endpoint recente il primo faceva uscire il ramo
  // con 200 senza fare niente (rinnovi mai registrati, avvisi di pagamento
  // fallito mai spediti), il secondo produceva `Invalid Date` e un 503
  // perpetuo. E il tipo TypeScript dice che i campi ci sono, quindi il
  // compilatore non protegge da niente.
  check(
    !/invoice\.subscription/.test(cassa) &&
      !/subscription\.current_period_end/.test(cassa) &&
      /idAbbonamentoDi\(/.test(cassa) &&
      /dataFinePeriodo\(/.test(cassa) &&
      /export const idAbbonamentoDi/.test(lettore) &&
      /export const finePeriodoDi/.test(lettore),
    "il webhook legge Stripe con un lettore che capisce tutte e due le forme",
  );

  // Le due forme si provano davvero, con un carico scritto a mano: su questa
  // macchina non esiste nessuna delle due, e la versione la decide il cruscotto.
  const proveCarico = read("tests/stripe-payload.test.ts");
  check(
    /parent: \{ subscription_details/.test(proveCarico) &&
      /items: \{ data: \[\{ current_period_end/.test(proveCarico) &&
      /subscription: "sub_vecchia"/.test(proveCarico),
    "le prove del lettore coprono la forma vecchia E quella nuova",
  );

  // ⚠️ NIENTE `catch` MUTI SUL PERCORSO DEL DENARO. Erano quattro, e il peggiore
  // inghiottiva il premio alla cassa: il cliente pagava pieno con i suoi mesi
  // maturati in mano, e non lo sapeva nessuno.
  check(
    !/\} catch \{\}/.test(cassa),
    "nessun `catch` muto nella rotta dei pagamenti",
  );

  // I quattro momenti che valgono soldi lasciano una traccia leggibile.
  check(
    /\[stripe\] incasso registrato/.test(cassa) &&
      /\[stripe\] pagamento fallito/.test(cassa) &&
      /risalita al cliente fallita/.test(cassa) &&
      /\[premi\] sconto NON applicato alla cassa/.test(cassa),
    "incasso, pagamento fallito, rimborso e premio non applicato si scrivono nel log",
  );

  // ⚠️ E il rimborso non si fida piu' di `metadata.userId` sull'addebito:
  // Stripe non copia i nostri metadata sul `Charge`, quindi il ramo non faceva
  // niente — senza una riga di log. Adesso risale: addebito → fattura →
  // abbonamento → la nostra riga.
  check(
    /stripe\.invoices\.retrieve\(idFattura\)/.test(cassa),
    "il rimborso risale al cliente dalla fattura, non solo dai metadata",
  );

  // Il ritorno da Stripe non passa piu' dalla radice, che con un `redirect`
  // buttava via `?success=1` — quindi la conferma a schermo non l'ha mai vista
  // nessuno, perche' chi paga e' sempre loggato.
  check(
    // ⚠️ L'indirizzo di base passa da `indirizzoApp()` dal 10/8: la variabile
    // nuda non dava un indirizzo assoluto in produzione, e Stripe rifiutava la
    // sessione. Qui interessa **dove si torna**, non da dove viene l'origine.
    /success_url: `\$\{indirizzoApp\(\)\}\/dashboard\?success=1/.test(cassa),
    "il ritorno da Stripe punta alla dashboard, e la conferma non si perde",
  );
}

// ══ I PULSANTI: IL PRO COMPRA, L'ULTRA NO (10/8) ═══════════════════════════
// Decisione di Marco: si prepara il Pro, l'Ultra resta fermo finche' 100 GB,
// 1.500 operazioni AI, musica con voce e accesso anticipato non sono capacita'
// davvero erogabili. Prima i due pulsanti puntavano tutti e due a `/sign-up`:
// con le vendite accese avrebbero detto «Passa a Pro» senza vendere niente.
{
  const pag = read("src/app/(marketing)/prezzi/page.tsx");
  check(
    /\/acquista\?piano=pro&periodicita=\$\{periodo\}/.test(pag) &&
      pag.includes('data-testid="prezzi-ultra-non-acquistabile"') &&
      !/\/acquista\?piano=ultra/.test(pag),
    "il Pro porta alla cassa col suo periodo, e l'Ultra non ha nessun percorso d'acquisto",
  );
}

// ══ LA PRIVACY NOMINA CHI TRATTA I PAGAMENTI (10/8) ════════════════════════
// Obbligo dell'art. 13 GDPR, e misurato in produzione: `/privacy` non conteneva
// ne' «Stripe» ne' «pagamenti», in nessuna delle due lingue.
{
  const legali = read("src/features/legal/legal-testi.ts");
  check(
    /Stripe Payments Europe, Ltd\./.test(legali) &&
      /Pagamenti: che cosa passa da Stripe/.test(legali) &&
      /Payments: what goes through Stripe/.test(legali),
    "l'informativa privacy dichiara Stripe, in italiano e in inglese",
  );
}

// ══ IL PANNELLO DEI PAGAMENTI ESISTE, ED E' MONTATO (10/8) ═════════════════
// Trentasei file in `src/app/admin/` e nessuno parlava di soldi: nessuna
// superficie diceva quanti abbonati ci fossero, a chi non fosse arrivata la
// conferma d'ordine, o quale Price ID mancasse. Le due funzioni che lo
// sapevano dire — `prezziDuplicatiIn` e la risoluzione delle fasce — erano
// scritte e senza un solo chiamante.
{
  const dati = read("src/lib/server/admin-abbonamenti.ts");
  const pagina = read("src/app/admin/page.tsx");
  check(
    /export const statoAbbonamenti/.test(dati) &&
      /prezziDuplicatiIn\(env\)/.test(dati) &&
      /confermaInviata" IS NULL/.test(dati) &&
      /<AdminAbbonamenti\s+dati=\{pagamenti\}/.test(pagina) &&
      read("src/app/api/[[...route]]/admin.ts").includes('"/abbonamenti"'),
    "il pannello dei pagamenti esiste, legge conferme e prezzi, ed e' montato in /admin",
  );
  // ⚠️ E DEGRADA invece di abbattere. Con una risposta di forma inattesa la
  // prima stesura faceva cadere l'INTERA pagina admin: il pannello nato per
  // rendere visibili i guasti li nascondeva tutti. Trovato in prova.
  check(
    /const normalizza = /.test(read("src/app/admin/admin-abbonamenti.tsx")),
    "e se non capisce la risposta degrada, invece di spegnere tutta la console",
  );
}

// ══ UN ABBONAMENTO COMPRATO NON LO CANCELLA LA BETA (10/8) ═════════════════
// Il difetto: `risolviPiano` tiene la fonte piu' GENEROSA, e la beta vale
// «ultra». Per un Pro pagante quella fonte diventava `"beta"`, e la vecchia
// regola `fonte === "beta" ? "gratis" : piano` gli restituiva **gratis**: 500 MB
// invece di 25 GB e 40 operazioni AI invece di 400, a chi aveva appena pagato.
// L'Ultra non era colpito (ultra non scavalca ultra), ed e' il motivo per cui
// non se n'era accorto nessuno.
//
// Adesso il piano che vale per le quote e' un CAMPO calcolato a parte
// (`pagante`), dove la beta non entra mai. Il cancello pretende tutte e due le
// meta': che il campo esista e che nessuno ricostruisca la regola vecchia.
{
  const piani = soloCodice(read("src/features/subscriptions/piani.ts"));
  check(
    /pagante: Piano;/.test(piani) &&
      /export const pianoPagante = \(r: PianoRisolto\): Piano => r\.pagante;/.test(piani) &&
      !/fonte === "beta" \? "gratis"/.test(piani),
    "il piano che vale per le quote e' un campo suo, e la beta non lo tocca",
  );
  // ⚠️ E LA PROVA DEVE COMPORRE, non costruire il piano a mano. Quelle di prima
  // chiamavano `pianoPagante` su un oggetto scritto a mano: cinque asserzioni
  // verdi, e la composizione dove viveva il difetto mai toccata. Qui si pretende
  // che la prova parta dalle FONTI e che nomini i quattro casi chiesti.
  const provaPiani = read("tests/piani.test.ts");
  check(
    /pianoPagante\(risolviPiano\(fonti\)\)/.test(provaPiani) &&
      /stripe: "pro", beta: true/.test(provaPiani) &&
      /stripe: "pro", beta: false/.test(provaPiani) &&
      /stripe: "ultra", beta: true/.test(provaPiani) &&
      /stripe: "ultra", beta: false/.test(provaPiani),
    "le prove dei piani compongono le fonti, e coprono Pro e Ultra con beta aperta e chiusa",
  );
}

// ══ LA CIFRA DEL CONCORRENTE HA UNA FONTE, E DICE DI CHI E' (9/8) ══════════
// «Altrove 12€/mese» stava sulla landing dal 14 luglio, scritta a mano, e la
// costante `CANVA` conosceva solo i prezzi ANNUALI: nel repository non c'era
// una riga da cui quel 12 potesse venire. Riverificata il 9/8 sulla pagina
// italiana di Canva, la cifra e' **vera** — quindi il difetto non era il
// numero, erano due cose diverse: non aveva una FONTE, e non diceva la sua
// UNITA' ne' di CHI fosse («Altrove» accanto a una scheda sullo scontorno si
// legge come «lo scontorno altrove costa 12 al mese»).
//
// ⚠️ La stessa frase viveva in TRE file: la landing e i due prototipi in
// `design/` da cui e' stata copiata. Correggerne uno solo la fa rientrare alla
// copia dopo — ed e' il motivo per cui questo cancello li guarda tutti e tre.
//
// ⚠️ E la cifra attesa si DERIVA dalla costante, non si riscrive qui: un
// cancello che ripete il numero a mano e' un secondo posto da tenere allineato,
// cioe' lo stesso difetto che sta chiudendo.
{
  const listinoSrc = read("src/features/prezzi/listino.ts");
  const trovata = listinoSrc.match(/proMese:\s*([\d_]+)/);
  const cent = trovata ? Number(trovata[1].replace(/_/g, "")) : Number.NaN;
  const cifra =
    cent % 100 === 0 ? String(cent / 100) : (cent / 100).toFixed(2).replace(".", ",");
  const atteso = `Su Canva serve il Pro: <span class="price-strike">${cifra} €/mese</span>`;
  const conCifra = [
    "src/app/(marketing)/_landing.html",
    "design/v1-opendesign/index.html",
    "design/v2-fusione/index-canonico.html",
  ];
  const senzaFonte = conCifra.filter((f) => !read(f).includes(atteso));
  check(
    Number.isFinite(cent) &&
      senzaFonte.length === 0 &&
      /canva\.com\/it_it\/prezzi/.test(listinoSrc) &&
      /riverificat[oe] il 9 agosto 2026/.test(listinoSrc) &&
      /L'IVA NON E' VERIFICATA/.test(listinoSrc),
    `la cifra mensile di Canva viene dalla costante e dice di chi e' (${senzaFonte.join(" ") || "tutti e tre allineati"})`,
  );
}
// ⚠️ E LA PERCENTUALE SEGUE IL PREZZO CHE LA TABELLA MOSTRA DAVVERO.
// `scontoSuCanva()` senza argomenti e' fissa su 79/110 = 28%, ma la riga della
// tabella mostra `proAnno`, che con la promozione accesa diventa 59: sarebbero
// usciti «59 €» e «28% in meno» a un centimetro di distanza, quando il vero e'
// 46. Dormiva solo perche' i pagamenti sono spenti.
check(
  /scontoSuCanva\(proAnno \/ 100\)/.test(
    soloCodice(read("src/app/(marketing)/prezzi/page.tsx")),
  ),
  "la percentuale su /prezzi si calcola sul prezzo che la tabella sta mostrando",
);
// E su /prova il confronto e' mese contro mese: «7,90 al mese contro 110
// all'anno» erano due unita' diverse nella stessa frase.
{
  const prova = soloCodice(read("src/app/(marketing)/prova/page.tsx"));
  check(
    /CANVA_PRO_MESE/.test(prova) &&
      !/CANVA_PRO_ANNO/.test(prova) &&
      /scontoSuCanva\(PREZZO_MESE, CANVA_PRO_MESE\)/.test(prova),
    "/prova confronta mese con mese, e la percentuale parla della stessa unita'",
  );
}

// ══ IL CRITERIO DELLE SEGNALAZIONI E' UNO SOLO, E LO APPLICA IL CODICE (9/8) ══
// Il prodotto ne dichiarava DUE, incompatibili: i Termini (sez. 23) chiedevano
// tre condizioni verificabili — riproducibile, non gia' nota, su funzione
// pubblicata — mentre /beta e /premi dicevano «ha prodotto una correzione o e'
// entrata nella roadmap», che e' una decisione nostra presa dopo. Si
// escludevano su un caso scritto: /beta metteva fra le cose che CONTANO una
// richiesta di funzione, che la terza condizione esclude. Chi leggeva la pagina
// e chi leggeva il contratto riceveva risposte opposte.
{
  const segn = read("src/features/premi/segnalazioni.ts");
  const beta = read("src/app/(marketing)/beta/page.tsx");
  const premiPag = read("src/app/(dashboard)/premi/premi-client.tsx");
  const termini = read("src/features/legal/legal-testi.ts");
  // ⚠️ Non basta che il NOME compaia: un import rimasto in cima sopravvive a
  // un JSX che ha smesso di usarlo, e il cancello resterebbe verde su una
  // pagina tornata alle frasi scritte a mano (misurato in collaudo, 9/8).
  // Si pretende la scorsa dell'elenco, che è il gesto che rende la pagina
  // davvero derivata dalla fonte.
  const dallaFonte = (t) => /CONDIZIONI_SEGNALAZIONE\.map\(/.test(soloCodice(t));
  check(
    dallaFonte(beta) &&
      dallaFonte(premiPag) &&
      dallaFonte(read("src/app/admin/admin-lists.tsx")) &&
      !/entrata nella roadmap/.test(soloCodice(beta)) &&
      !/entrata nella roadmap/.test(soloCodice(premiPag)),
    "le tre condizioni vengono da un file solo, e il criterio vecchio non e' piu' reso",
  );
  // ⚠️ E le tre condizioni del CODICE devono restare quelle del CONTRATTO. Se
  // qualcuno riscrive le une senza le altre torna il disallineamento, che e'
  // esattamente il difetto chiuso oggi — e stavolta con l'aggravante che le
  // pagine sembrerebbero derivate da una fonte unica.
  check(
    /riusciamo a riprodurre seguendo i passi/.test(termini) &&
      /non è già stata segnalata da altri né già nota/.test(termini) &&
      /riguarda una funzione pubblicata del servizio/.test(termini) &&
      /riproducibile/.test(segn) &&
      /nuova/.test(segn) &&
      /pubblicata/.test(segn),
    "le tre condizioni del codice sono ancora quelle scritte nei Termini",
  );
}
// ⚠️ LA PROMESSA «TI DICIAMO QUALE DELLE TRE MANCA» HA UN'IMPLEMENTAZIONE.
// Era scritta nei Termini dall'8/8 e non esisteva niente con cui mantenerla:
// una colonna booleana, dove `false` voleva dire tanto «valutata e non accolta»
// quanto «nessuno l'ha ancora guardata». Pubblicare condizioni oggettive senza
// il meccanismo sarebbe stato peggio del criterio discrezionale di prima: una
// promessa esplicita non mantenuta.
{
  const dati = read("src/lib/server/admin-feedback.ts");
  // ⚠️ La rotta è uscita da `admin.ts` il 9/8 — il budget di qualità l'ha
  // imposto — e questo cancello è diventato rosso subito, che è la sua ragione
  // di esistere. Adesso guarda tutte e due le metà: il sotto-applicativo che
  // dichiara la rotta E il montaggio che le dà il suo indirizzo. Controllare
  // solo la prima lascerebbe passare un modulo scritto e mai montato, cioè un
  // pulsante che risponde 404.
  const rotta = read("src/app/api/[[...route]]/admin-feedback-rotte.ts");
  const montaggio = read("src/app/api/[[...route]]/admin.ts");
  check(
    /const v51 = async/.test(migrazioni) &&
      /await v51\(\);/.test(migrazioni) &&
      /"feedback\.esito",/.test(migrazioni) &&
      /export const decidiSegnalazione/.test(dati) &&
      /"\/:id\/decidi"/.test(soloCodice(rotta)) &&
      /\.route\("\/feedback", feedbackRoutes\)/.test(soloCodice(montaggio)) &&
      /esito === "non-accolta" && !condizione/.test(soloCodice(rotta)) &&
      read("src/app/admin/admin-lists.tsx").includes('data-testid="feedback-non-accolgo"') &&
      read("src/app/(dashboard)/premi/premi-client.tsx").includes(
        'data-testid="premi-mie-segnalazioni"',
      ),
    "un rifiuto porta il motivo, la rotta lo pretende, e chi ha scritto lo vede",
  );
  // ⚠️ E LE DUE COLONNE SI SCRIVONO INSIEME. `accettato` conta i mesi, `esito`
  // e' quello che la persona legge: due UPDATE separate prima o poi divergono,
  // e il giorno in cui divergono qualcuno legge «accolta» e non vede i mesi.
  check(
    (soloCodice(dati).match(/UPDATE "feedback"\s+SET "accettato"/g) ?? []).length === 1 &&
      /segnaAccettata = async[\s\S]{0,200}decidiSegnalazione\(/.test(soloCodice(dati)),
    "nessuno scrive `accettato` senza scrivere anche l'esito",
  );
}

// LA PAGINA DI CONFRONTO DICE ANCHE COSA FA MEGLIO CANVA: una in cui vinciamo
// su ogni riga non la crede nessuno.
check(
  read("src/app/(marketing)/immaginia-vs-canva/page.tsx").includes(
    "Cosa fa meglio Canva",
  ) && read("src/app/sitemap.ts").includes("/immaginia-vs-canva"),
  "il confronto con Canva e' onesto ed e' nella sitemap",
);

// ── Release 69 (30/7) — consenso, pixel, landing, beta tester ──────────────
// IL PIXEL NON SI CARICA SENZA UN SI'. E' la riga che separa una campagna da
// una sanzione: lo script deve stare DENTRO la condizione, non partire e
// spegnersi — uno script di Meta caricato ha gia' chiamato i loro server.
const consenso = read("src/features/marketing/consenso.tsx");
check(
  /\{attivo && \(\s*<Script/.test(consenso) &&
    /puoTracciare\(consenso, PIXEL_ID\)/.test(consenso),
  "il pixel di Meta non viene caricato senza consenso esplicito",
);
// CHI NON HA SCELTO NON HA ACCONSENTITO, e «SI»/«true»/1 non sono un si'.
const regolePixel = read("src/features/marketing/pixel.ts");
check(
  /consenso === "si" && !!pixelId/.test(regolePixel) &&
    read("tests/pixel.test.ts").includes("CHI NON HA SCELTO NON HA ACCONSENTITO"),
  "il silenzio non vale come consenso, e una prova lo verifica",
);
// «Si e' iscritto» UNA VOLTA SOLA: a ogni apertura della Dashboard sarebbero
// cento conversioni per una persona, e Meta ottimizzerebbe sul numero sbagliato.
check(
  /if \(!localStorage\.getItem\(SEGNO_ISCRITTO\)\)/.test(
    read("src/features/premi/ricorda-invito.tsx"),
  ),
  "l'evento «iscritto» non si ripete a ogni apertura della Dashboard",
);
// LA LANDING HA UNA COSA SOLA DA FARE, ed e' `noindex` per non competere con
// la home e con /prezzi sulla stessa offerta.
const prova = read("src/app/(marketing)/prova/page.tsx");
check(
  /robots: \{ index: false/.test(prova) &&
    (prova.match(/<Link/g) ?? []).length === 1 &&
    read("e2e/smoke-consenso-landing.mjs").includes("UNA COSA SOLA DA FARE"),
  "la landing degli annunci ha un solo collegamento ed e' fuori dall'indice",
);
// IL CRITERIO DEI BETA TESTER E' SCRITTO: senza, «feedback vero» e' una
// promessa che qualcuno si sentira' tradire.
// ⚠️ RISCRITTO SULLA CATENA (lettera 296, residuo 359 — lo stesso malessere
// curato per le tre pagine-strumento sopra). Fino a oggi il terzoConditions
// cercava la stringa "/beta" DENTRO `src/app/sitemap.ts`: dal 12/9 (266) la
// voce sta nel gruppo PAGINE_LOCALIZZATE e in sitemap di "/beta" resta solo
// il COMMENTO che lo racconta — il controllo era verde grazie a un commento,
// e sarebbe restato verde anche togliendo /beta dalla sitemap. Ora si verifica
// la CATENA, con lo stesso gesto delle pagine-strumento: la slug sta
// nell'ELENCO di percorso-lingua.ts e la sitemap CONSUMA l'elenco. Un
// commento non basta piu': togliere /beta dall'elenco fa rosso anche con
// dieci commenti che la nominano.
const beta = read("src/app/(marketing)/beta/page.tsx");
const elencoPagine = read("src/lib/percorso-lingua.ts").match(
  /export const PAGINE_LOCALIZZATE = \[([\s\S]*?)\] as const;/,
)?.[1];
check(
  // Dalla 266 (12/9) i testi di /beta vivono in landing-contenuti.ts (localizzati).
  read("src/features/marketing/landing-contenuti.ts").includes("Cosa vuol dire «accettata»") &&
    read("src/features/marketing/landing-contenuti.ts").includes("Non conta") &&
    !!elencoPagine?.includes('"beta"') &&
    read("src/app/sitemap.ts").includes("PAGINE_LOCALIZZATE") &&
    read("src/app/sitemap.ts").includes("${SITE}/${locale}/${slug}"),
  "la pagina beta dice cosa vale e cosa no, e la sitemap la serving via gruppo localizzato",
);
// E `/prova` NON sta in sitemap: chiedere di indicizzare cio' che si e'
// marcato `noindex` sono due istruzioni contrarie sulla stessa pagina.
check(
  !read("src/app/sitemap.ts").includes("/prova"),
  "la landing `noindex` non e' anche in sitemap",
);

// ── Release 70 (31/7) — le cinque segnalazioni di Marco ────────────────────
// LA ROTTA PER RINOMINARE HA UNA PORTA. C'era dal 30/7 senza nessun modo di
// chiamarla: e' la classe di difetto che questo gate esiste per impedire.
const vista = read("src/app/(dashboard)/board/[id]/board-view.tsx");
check(
  vista.includes('data-testid="board-rinomina"') &&
    /method: "PATCH"[\s\S]{0,200}JSON\.stringify\(\{ nome \}\)/.test(vista),
  "il nome della bacheca si cambia dall'interfaccia, non solo dall'API",
);
// IL COLORE DELLE SCRITTE SEGUE LO SFONDO, e la prova legge il colore
// CALCOLATO: una classe giusta con un fondo diverso resterebbe invisibile.
// 21/8: il letterale atteso cambia da `text-white` / `text-primary` a
// `text-primary-foreground` / `text-marchio-testo`. NON e' un controllo
// indebolito: e' il codice che e' migliorato. `text-white` era un bianco
// fisso, fuori dal tema; i token no. Stesso file, stesso elemento (il link
// `board-tutte` in board-view.tsx, riga ~689), stessa precisione: il
// letterale resta esatto e NON combacia con l'altro `sfondo.scuro ?` dello
// stesso file (il titolo, riga ~644, che usa `text-foreground`).
// 23/8: il letterale del ramo CHIARO cambia ancora, da `text-marchio-testo` a
// `text-su-chiaro-marchio`, e per la stessa ragione del 21/8 — il codice e'
// migliorato. Lo sfondo della bacheca e' una sfumatura LETTERALE scelta
// dall'utente: non segue il tema. `--marchio-testo` invece si', e di notte
// schiarisce (56% -> 76%) aspettandosi un fondo che si scurisce; sopra
// «Grigio», la sfumatura chiara predefinita, il fondo non si scurisce mai e il
// link misurava 2,28. `--su-chiaro-marchio` e' dichiarato FUORI dai due temi,
// cioe' e' fisso come il fondo su cui sta: dopo, 5,43 sia di giorno sia di
// notte. Il ramo scuro non si tocca. La precisione resta la stessa: il
// letterale e' esatto e continua a NON combaciare con l'altro `sfondo.scuro ?`
// dello stesso file, che ora usa `text-su-chiaro` (il titolo, per lo stesso
// motivo: misurava 1,05).
check(
  /sfondo\.scuro \? "text-primary-foreground" : "text-su-chiaro-marchio"/.test(vista) &&
    read("src/app/(dashboard)/board/[id]/share-board.tsx").includes("suFondoScuro") &&
    read("e2e/smoke-scheda-bacheca.mjs").includes("getComputedStyle(l).color"),
  "sui fondi scuri le scritte restano leggibili, misurato sul colore calcolato",
);
// UN ALLEGATO DEVE ESSERE UN INDIRIZZO NOSTRO. Un URL qualsiasi dal browser
// sarebbe un'immagine caricata da un sito che non controlliamo.
const apiBac = read("src/app/api/[[...route]]/boards.ts");
check(
  /const indirizzoNostro = /.test(apiBac) &&
    /if \(!url\) return c\.json\(\{ error: "indirizzo-non-valido" \}, 400\)/.test(apiBac),
  "gli allegati accettano solo indirizzi dei nostri file",
);
// LA COPERTINA CANCELLATA NON LASCIA UN RETTANGOLO ROTTO.
check(
  /UPDATE "board_card" SET "copertinaFile" = NULL/.test(read("src/lib/server/boards.ts")),
  "togliendo l'allegato che era copertina, la copertina va via con lui",
);
// Un progetto si collega a una scheda ESISTENTE, non solo creandone una nuova.
check(
  read("src/app/(dashboard)/board/[id]/card-panel.tsx").includes(
    'data-testid="scheda-progetto"',
  ) && /if \(patch\.projectId !== undefined\)/.test(read("src/lib/server/boards.ts")),
  "un progetto si collega a una scheda gia' scritta",
);

// ── Release 71 (31/7) — il flusso di revisione compare quando serve ────────
// NASCONDERE NON E' CANCELLARE: la rotta resta, e il riquadro dipende da un
// segnale del server. Se qualcuno un giorno togliesse la pagina «per pulizia»,
// sparirebbe l'unica cosa che le bacheche non fanno.
check(
  existsSync(resolve(root, "src/app/(dashboard)/board/revisione/page.tsx")) &&
    read("src/app/(dashboard)/board/boards-list.tsx").includes("{collabora && ("),
  "il flusso di revisione si nasconde ma resta raggiungibile al suo indirizzo",
);
// NEL DUBBIO SI NASCONDE: una lettura fallita non deve riportare il riquadro.
check(
  /catch \{[\s\S]{0,400}return false;/.test(read("src/lib/server/collaborazione.ts")),
  "se il segnale non si legge, il flusso di revisione resta nascosto",
);
// LA PROVA GUARDA LE DUE DIREZIONI: una che vedesse solo l'assenza sarebbe
// verde anche se la funzione fosse sparita per sempre.
const provaBacheche = read("e2e/smoke-bacheche.mjs");
check(
  provaBacheche.includes("chi lavora da solo non vede il flusso") &&
    provaBacheche.includes("chi lavora con qualcuno lo rivede"),
  "la prova verifica sia che sparisca sia che ricompaia",
);
// I TIPI DI FILE SI ELENCANO, su ENTRAMBE le porte: due porte che accettano
// cose diverse sono due porte di cui una prima o poi si dimentica.
// Solo le righe di CODICE: il commento qui accanto SPIEGA che `image/svg+xml`
// non va accettato, e cercarlo nel file intero pescava quello. E' la stessa
// trappola gia' vista cinque volte — un controllo che legge la spiegazione
// invece del fatto e' un controllo che mente.
const uploadThing = read("src/app/api/uploadthing/core.ts").replace(/^\s*\/\/.*$/gm, "");
check(
  !/f\(\{\s*image:/.test(uploadThing) &&
    /"image\/png"/.test(uploadThing) &&
    !/svg/i.test(uploadThing),
  "anche UploadThing elenca i tipi, e l'SVG non c'e'",
);

// ── Release 72 (31/7) — lo spazio e la compressione ────────────────────────
// IL LIMITE STA SUL SERVER. Un controllo che vive solo nel browser non e' un
// limite: e' un suggerimento, e chiunque sappia aprire gli strumenti per
// sviluppatori lo aggira.
const rottaUpload = read("src/app/api/upload/route.ts");
// ⚠️ 8/8: l'invariante e' cambiata, ed e' piu' forte. Il limite non sta piu'
// DENTRO questa rotta: sta in `scriviConTetto`, l'unica porta che scrive su R2.
// Cercare qui `ciSta` proteggerebbe una porta su cinque — ed e' esattamente il
// difetto che questo lavoro chiude. Adesso si pretende che la rotta NON scriva
// da sola e che passi dal tetto.
check(
  /scriviConTetto\(/.test(rottaUpload) &&
    !/getStorage\(\)\.put\(/.test(rottaUpload) &&
    /status: 507/.test(rottaUpload),
  "il caricamento passa dal tetto e non scrive mai da solo",
);
// OGNI PIANO HA IL SUO SPAZIO, E IL LIMITE NON PASSA DALLA BETA.
// Storia in tre righe, perche' ogni versione ha sbagliato in modo diverso:
//  (1) la prima dava 500 MB anche a chi paga;
//  (2) la seconda distingueva solo `pro: boolean`, e con un booleano l'Ultra
//      **non poteva esistere** — chi lo avesse comprato avrebbe ricevuto 5 GB
//      mentre la pagina gliene prometteva 100 (voce 84, misurata l'8/8);
//  (3) la terza ha risolto il piano con `pianoDi`, che e' il risolutore
//      giusto per «cosa puo' aprire» e quello **sbagliato** per «quanti
//      gigabyte gli spettano»: a beta aperta risponde «ultra» a chiunque, e
//      quindi dava 100 GB a ogni iscritto. Un modello regalato e' marketing,
//      cento gigabyte regalati sono una bolletta.
// Qui si pretende `pianoPerLeQuote`, che parte dallo stesso risolutore unico
// e ne toglie **solo** la beta — non i piani assegnati a mano, non
// l'allowlist del proprietario.
check(
  /spazioDelPiano\(\s*await pianoPerLeQuote\(/.test(rottaUpload),
  "il limite di chi carica viene dal piano che PAGA, non dalla beta",
);
// ⚠️ `soloCodice`, non il sorgente grezzo: in `spazio.ts` c'e' un commento che
// SPIEGA perche' `haPro` e' stata tolta, e cercarla nel testo intero pescava
// quello — la prova sarebbe stata rossa per la ragione opposta a quella per
// cui e' scritta. E' l'errore gia' pagato il 27/7 col `data-testid` del menu,
// e ci sono ricascato qui: la prima stesura di questa riga e' fallita subito.
check(
  !/\bhaPro\b/.test(soloCodice(read("src/lib/server/spazio.ts"))),
  "e la quarta definizione di «chi ha diritto a cosa» non e' tornata in spazio.ts",
);
// LE GIF NON SI COMPRIMONO: si perderebbe l'animazione, e una perdita
// silenziosa di contenuto e' peggio di un file grande.
const regoleSpazio = read("src/features/storage/quota.ts");
check(
  /if \(opts\.tipo === "image\/gif"\) return false;/.test(regoleSpazio) &&
    read("tests/quota.test.ts").includes("LE GIF NON SI COMPRIMONO"),
  "le GIF restano intere, e una prova lo verifica",
);
// CHI NON PAGA NON PUO' SPEGNERE LA COMPRESSIONE: e' la ragione per cui il
// limite basta. Senza, 500 MB sono quaranta foto da telefono.
check(
  /if \(opts\.pro && !opts\.compressioneAttiva\) return false;/.test(regoleSpazio) &&
    read("tests/quota.test.ts").includes("IL GRATIS NON PUO' SPEGNERLA"),
  "solo il Pro puo' spegnere la compressione",
);
// SE LA COMPRESSIONE FALLISCE SI CARICA L'ORIGINALE: perdere un caricamento
// per non essere riusciti a ottimizzare sarebbe il baratto sbagliato.
check(
  /catch \{\s*return originale;/.test(read("src/features/storage/comprimi.ts")),
  "se la compressione non riesce, il file si carica lo stesso",
);
// IL TOTALE SI RICALCOLA dalle righe: un contatore che si incrementa diverge.
check(
  /SUM\("peso"\)/.test(read("src/lib/server/spazio.ts")) &&
    read("package.json").includes("e2e/smoke-spazio.mjs"),
  "lo spazio usato si ricalcola dai file, e ha la sua prova in browser",
);

// ═══════════════════════════════════════════════════════════════════════════
// LA CODA CANONICA (31/7, rel. 73) — l'UNICO posto dove la coda esiste
// ═══════════════════════════════════════════════════════════════════════════
//
// PERCHE' ESISTE. Il 29/7 (rel. 49) questo file aveva gia' registrato la
// diagnosi: «un gate scritto una riga per volta protegge il passato, non il
// presente». Il rimedio di allora e' stato... un'altra manciata di righe
// scritte a mano, una per release. Due giorni dopo il difetto era tornato,
// identico e per lo stesso motivo:
//
//   · i controlli della rel. 63 verificano che la presentazione nasca col brand
//     e che `atempo` non superi 2 — cioe' che la FUNZIONE sia arrivata;
//   · NESSUNO verificava che la CODA avesse smesso di prometterla.
//
// Risultato: 249/249 verde mentre `docs/STATO.html` prometteva da NOVE release
// la casella «per il tuo brand» (chiusa dalla rel. 63), la coda di ROADMAP.md
// prometteva da SEDICI release il blog dal pannello (chiuso dalla rel. 57), e
// tre lavori scritti il 30/7 non erano entrati in NESSUN elenco.
//
// COME FUNZIONA. Sotto c'e' UN elenco. Ogni voce dice:
//   `stato`   — la frase che deve comparire in docs/STATO.html
//   `pubblica`— la frase che deve comparire sulla roadmap pubblica
// e `CHIUSE` elenca cio' che non puo' piu' comparire da nessuna delle due.
//
// Il controllo guarda in DUE direzioni: una voce aperta che manca da una
// superficie e' rossa, e una voce chiusa che ricompare e' rossa. Per chiudere
// un lavoro si sposta UNA riga da `CODA_CANONICA` a `CHIUSE`, e le due code
// sono obbligate a seguirla. Non e' piu' possibile ricordarsene a meta'.
const CODA_CANONICA = [
  { voce: 4, nome: "reel", stato: "Reel automatici", pubblica: "Reel automatici" },
  // 2/8: l'animazione dei testi nell'export e' USCITA da questa voce (chiusa).
  // 3/8: sono uscite anche le TRANSIZIONI, collegate davvero. Restano due.
  //
  // ⚠️ LA FRASE PUBBLICA E' CAMBIATA, E NON PER STILE. Era «transizioni fra una
  // clip e l'altra», e il gate la trovava — dentro una riga che diceva «…ci
  // sono gia'». Cioe' il controllo era VERDE su una promessa che affermava il
  // contrario di quello che l'elenco crede di sorvegliare: legge la presenza
  // della frase, non il suo segno. Il rimedio non e' una frase piu' furba: e'
  // che una coda di lavori APERTI nomini solo lavori aperti. Il fatto vive in
  // `delivered`, che e' la lista fatta per quello.
  // ⚠️ La frase pubblica cambia il 3/8 perche' cambia CHE COSA dichiara.
  // Marco ha chiesto da dove venissero ritaglio e keyframe: non li ha chiesti
  // lui, li ha aggiunti una nostra revisione del codice il 31/7 (`ddca996`).
  // «Restano due cose» li faceva leggere come un debito verso qualcuno, e la
  // roadmap pubblica non deve confondere quello che abbiamo promesso con quello
  // che ci piacerebbe fare. Il gate segue il testo, non lo vincola.
  { voce: 6, nome: "ritaglio e keyframe video", stato: "Studio Video: ritaglio e keyframe", pubblica: "il ritaglio dell'inquadratura e i keyframe" },
  { voce: 9, nome: "SDK plugin", stato: "SDK plugin interno", pubblica: "SDK plugin preparatorio" },
  { voce: 10, nome: "rate-limit", stato: "Adapter distribuito del rate-limit", pubblica: "Adapter distribuito per i limiti di frequenza" },
  // ── HERO E BANNER WEB (31/7) — le sei voci che restano della specifica in
  // venticinque sezioni. La categoria e i cinque preset sono consegnati dalla
  // rel. 76; queste sono il resto, ognuna col suo confine in ROADMAP.md.
  { voce: 12, nome: "hero: AI a livelli", stato: "generazione AI con i livelli separati", pubblica: "hero generata dall'AI con i testi che restano modificabili" },
  { voce: 15, nome: "hero: modelli", stato: "Hero: modelli professionali", pubblica: "odelli pronti per le hero" },
  // Segnalata da Marco il 2/8 con la repo LongCat-Video. Il modello non si
  // ospita: 13,6 miliardi di parametri e una H800 per due minuti di video.
  { voce: 22, nome: "anima una foto", stato: "Anima una foto: da immagine ferma a video", pubblica: "nimare una foto: da una foto ferma" },
  // ── Le sei voci chieste da Marco il 2/8, dopo la release 96 ──────────────
  { voce: 25, nome: "home per lingua", stato: "Home davvero per lingua", pubblica: "ome diverse per lingua, non solo tradotte" },
  { voce: 26, nome: "prezzi per mercato", stato: "Prezzi per mercato", pubblica: "rezzi per mercato" },
  // 2/8, corretta: Marco intendeva i PROGETTI/MODELLI, non i prompt. E la
  // metà che manca non è il flag: è il controllo nella rotta.
  { voce: 29, nome: "PSD coi testi e DXF", stato: "PSD: i testi restano testo", pubblica: "esti di un PSD che restano testo" },
  // ── 3/8: LA VOCE CHE HA DIMOSTRATO IL LIMITE DI QUESTO ELENCO ─────────────
  // La voce 30 e' stata scritta in ROADMAP.md e in CONTINUA.md il 3/8 (commit
  // 8802cc6) e in NESSUN'ALTRA superficie. Questo controllo era verde
  // 483 su 483 mentre succedeva, e non per un difetto: **per costruzione**.
  // Guardava che ogni voce DI QUESTO ELENCO comparisse nelle due code; una voce
  // che a questo elenco non era stata data non esisteva per lui.
  //
  // ✅ CHIUSO IL 3/8 (voce 0a). Il campo `voce` qui sopra e il controllo di
  // COMPLETEZZA piu' sotto legano ogni riga al suo numero nella tabella di
  // ROADMAP.md, nelle due direzioni. Adesso una riga aggiunta alla tabella e
  // dimenticata qui e' ROSSA, e una riga rimasta qui dopo essere sparita dalla
  // tabella pure. Il gesto minimo torna a essere UNO SOLO.
  // ⚠️ IL COMMENTO CHE STAVA QUI PARLAVA DELLA VOCE 31 (Google Analytics), che
  // e' stata CHIUSA il 3/8 sera: la riga e' uscita e il commento e' rimasto
  // sopra la 32, dove sembrava descrivere lei. Tolto il 4/8. Un commento orfano
  // e' un piccolo caso della stessa famiglia dei difetti di questo file: il
  // testo resta indietro rispetto al fatto, e nessun controllo legge i commenti.
  { voce: 32, nome: "spezzare en.ts", stato: "Spezzare il dizionario", pubblica: "dizionario che rallenta" },
  // ── Le due voci trovate il 4/8, rileggendo tutto su richiesta di Marco ─────
  // La 33 e' la piu' piccola della coda ed e' la PRIMA dell'ordine: una frase
  // falsa su una pagina pubblica costa piu' di una funzione che manca.
  { voce: 33, nome: "modelli che non nascono ogni giorno", stato: "E ne nascono ogni giorno", pubblica: "modelli pronti scriviamo che ne nascono ogni giorno" },
  // La 34 e' il difetto che ha fatto ricomparire la 0d il giorno dopo averla
  // chiusa: le consegne senza numero di release non hanno un posto nel
  // changelog, e il controllo che lo sorveglia guarda solo la VERSIONE.
  // Chiesta da Marco il 31/7 con lo screenshot: manca su due strati, verificato.
  // Trovata il 31/7 negli screenshot di Search Console mandati da Marco:
  // `BreadcrumbList` esiste solo su due tipi di pagina su trentasette.
  // Le quattro richieste MCP di Marco del 31/7 rimaste aperte dopo la rel. 79.
  // ═════════════════════════════════════════════════════════════════════════
  // LE DODICI VOCI ENTRATE IL 4/8 — lavori che esistevano e non erano in coda
  // ═════════════════════════════════════════════════════════════════════════
  // Marco: «manca qualcosa». Mancava, e per una ragione di forma: il controllo
  // fra questo elenco e la roadmap pubblica era **unidirezionale** — verificava
  // che ogni voce di qui comparisse la', non che la' non ce ne fossero altre.
  // Cosi' sei promesse VIVE su www.immaginia.com non erano in nessuna coda, e
  // altri sei lavori stavano solo dentro sezioni vecchie di ROADMAP.md.
  { voce: 35, nome: "premio concreto per gli XP", stato: "Ricompense che si sentono", pubblica: "Ricompense che si sentono" },

  { voce: 38, nome: "feed per qualita e diversita", stato: "Feed con qualit&agrave; e diversit&agrave;", pubblica: "feed che non premi solo la popolarit" },
  { voce: 39, nome: "upscale V2 Real-ESRGAN", stato: "Upscale V2", pubblica: "ngrandire una foto senza sgranarla" },
  { voce: 40, nome: "le lingue che la home promette", stato: "lingue che la home promette e l&apos;applicazione non parla", pubblica: "ingue oltre le 32 di oggi" },
  // ⚠️ `pubblica: null` = VOLUTAMENTE fuori dalla pagina pubblica, non
  // dimenticata. La roadmap pubblica parla a chi USA Immaginia: «sesto split dei
  // moduli» non gli dice niente, e riempirla di lavoro interno la rende
  // illeggibile proprio a chi la legge. `null` lo DICHIARA; una stringa vuota
  // sarebbe passata lo stesso (`includes("")` è sempre vero) senza dire perché.
  { voce: 42, nome: "sesto split e as any", stato: "Sesto split", pubblica: null },
  // ═════════════════════════════════════════════════════════════════════════
  // LE RICHIESTE DI MARCO DEL 5 AGOSTO — 51, 52, 53, 54 e 55
  // ═════════════════════════════════════════════════════════════════════════
  // ⚠️ PERCHE' NON ESISTONO LE VOCI 47-50, ed e' una riconciliazione, non una
  // perdita. Un lavoro locale non committato aveva codificato le STESSE
  // richieste con i numeri 47, 48, 49 e 50, mentre 51-54 erano gia' pubblicate
  // in produzione. Tenere entrambe avrebbe messo quattro requisiti in coda DUE
  // VOLTE — 47≡51, 48≡52, 50≡53, 49≡55 — che e' esattamente la deriva contro
  // cui esiste questo file. I numeri pubblicati non si rinumerano, quindi il
  // CONTENUTO di 47-50 e' stato travasato dentro 51-54 e 55: nessuna riga di
  // quel lavoro e' andata persa, e nessun requisito compare due volte.
  //
  // ⚠️ 51 e 52 restano DUE REQUISITI ma UN SOLO INTERVENTO: stessa lista
  // `DEST`, stesso gruppo, stesse prove da aggiornare. Farle in due commit
  // paga due volte il budget e due volte l'aggiornamento delle prove, e un
  // rilascio parziale lascia la barra del telefono con un posto vuoto in una
  // griglia a cinque colonne. Il vincolo e' scritto per esteso in ROADMAP.md.
  // ⚠️ 53 E 54 STANNO FUORI DALLA PAGINA PUBBLICA, e non e' pigrizia.
  // La 53 e' una deliberazione legale in corso: annunciare «stiamo valutando se
  // registrare il marchio» dice a chiunque legga che oggi **non** e' registrato,
  // e in UE vale il primo che deposita.
  // La 54 non nomina il dominio nemmeno qui: scriverlo su una pagina
  // indicizzata e' il modo piu' rapido per trovarlo gia' preso, a un prezzo
  // deciso da chi l'ha letto. Restano tracciate, e non pubblicate.
  { voce: 53, nome: "registrazione del marchio", stato: "Ricerca legale sul marchio Immaginia", pubblica: null },
  // ⚠️ LA 55 E' PUBBLICA, al contrario di 51 e 52 che sono riorganizzazioni di
  // menu: e' l'unica delle cinque che cambia cio' che una persona VEDE mentre
  // lavora, quindi e' l'unica che sia una notizia per chi usa Immaginia.
  // 5/8, seconda segnalazione di Marco: incompetech.com/graphpaper. Verificato
  // in browser: 77 generatori, licenza CC0 (pubblico dominio), un file HTML solo,
  // zero risorse esterne. Sta sulla pagina pubblica perche' e' l'unica richiesta
  // del giorno che diventa una superficie che le persone cercano da sole.
  { voce: 56, nome: "carta e griglie stampabili", stato: "Carta e griglie stampabili", pubblica: "arta da stampare: quadretti, puntinata, isometrica" },
  // 5/8, aperta dal lavoro sul collegamento OAuth: si collega e non si
  // scollega, e quella meta' non e' una dimenticanza — e' stata rinviata da
  // Marco sapendo che scollegare puo' chiudere fuori di casa chi resta senza
  // altri metodi. Il lavoro e' il DIVIETO, non il pulsante.
  // 6/8: nata dalla segnalazione di un cliente che il supporto non ha saputo
  // raccogliere. `pubblica: null` perche' non e' una funzione per chi usa
  // Immaginia: e' il modo in cui i guasti arrivano a noi.
  { voce: 78, nome: "collocamento sul mercato", stato: "Collocamento sul mercato: come ci facciamo conoscere", pubblica: null },
  // ── 6/8: le tre lacune trovate confrontandoci con Kittl ────────────────
  // ⚠️ Entrate in coda LO STESSO GIORNO in cui sono state trovate, e non e'
  // zelo: e' la regola che il 4/8 ha fatto rientrare sei voci dimenticate.
  // Una lacuna che vive in una conversazione e non qui **non esiste** — ed e'
  // esattamente il difetto che questo elenco e' nato per chiudere.
  // `pubblica: null` per tutte e tre: sono lavori, non promesse gia' fatte.
  { voce: 61, nome: "un ingresso solo per l'AI", stato: "Un ingresso solo per l&apos;AI", pubblica: null },
  // 6/8: RITROVATA rileggendo due mesi di conversazioni. Chiesta il 25/7
  // insieme all'audit SEO e mai entrata in coda: delle cinque cose chieste
  // quel giorno, quattro consegnate e questa sparita.
  // ── 6/8: LE TREDICI RITROVATE rileggendo 557 messaggi dal 18 giugno ─────
  // Marco: «hai gia' saltato almeno 10 funzionalita' da inserire nella roadmap,
  // e tu hai accesso solo a questa ultima chat». Le chat vecchie pero' sono su
  // disco. Queste sono le sue richieste che non erano scritte DA NESSUNA PARTE
  // — alcune vivevano solo in un commento nel codice, che per lui non esiste.
  // ⚠️ Nessuna e' nuova: le aveva gia' chieste, e nessuno le aveva registrate.
  { voce: 68, nome: "il gemello si verifica da solo", stato: "Il gemello si verifica senza aprire il browser", pubblica: null },
  { voce: 69, nome: "il bilancio previsionale", stato: "Il bilancio previsionale copre i primi dodici mesi", pubblica: null },
  { voce: 71, nome: "il video si pubblica sulle reti", stato: "Il video si pubblica direttamente sulle reti", pubblica: null },
  { voce: 72, nome: "la fustella 3D", stato: "La fustella 3D si progetta e si stampa", pubblica: null },
  { voce: 73, nome: "il prefisso di lingua sui modelli", stato: "Le pagine modello prendono il prefisso di lingua", pubblica: null },
  // ✅ 76 chiusa il 9/8: le cifre morte sono uscite da `_landing.html`, e due
  //    cancelli impediscono che tornino. Vedi il blocco «LA LANDING NON TIENE
  //    PREZZI IN CANTINA» piu' su.
  // 7/8, chiesta da Marco: «i prodotti che sono nel cestino vengano cancellati
  // dopo 60 giorni e automatizzi tutto con questa regola».
  // ⚠️ `pubblica` NON e' null, ed e' l'unica di questo gruppo: qui non stiamo
  // costruendo una funzione, stiamo per **cancellare cose di altri a scadenza**.
  // Una regola che distrugge dati e' l'ultimo posto dove tenere il silenzio: chi
  // usa Immaginia deve poterla leggere PRIMA che il primo progetto sparisca.
  // 7/8: trovata dopo aver reso rosso `main` con una prova che cercava
  // l'italiano su un runner inglese. Misurato lo stesso giorno: 26 file di
  // prova si difendono forzando la lingua, DIECI no.
  // 7/8: trovata rimisurando i criteri della issue #3 prima di chiuderla su
  // richiesta di Marco. La issue resta aperta con altri tre pezzi; questo
  // e' il solo che possa gia' fare danno, perche' il MCP remoto e' vivo.
  { voce: 100, nome: "i prezzi salgono dal secondo anno", stato: "I prezzi salgono dal secondo anno", pubblica: null },
  { voce: 101, nome: "i primi 500 valgono anche in annuale", stato: "I primi 500 valgono anche in annuale", pubblica: null },
  { voce: 102, nome: "avviso 30 giorni prima di ogni aumento", stato: "Avviso 30 giorni prima di ogni aumento", pubblica: null },
  { voce: 89, nome: "misurare la pubblicita prima di pagarla", stato: "Misurare la pubblicita prima di pagarla", pubblica: null },
  { voce: 90, nome: "l editor delle pagine funziona solo per la home", stato: "L editor delle pagine funziona solo per la home", pubblica: null },
  { voce: 91, nome: "la timeline video a piu tracce", stato: "La timeline video a piu tracce", pubblica: null },
  { voce: 92, nome: "chi c e durante la beta resta gratis", stato: "Chi c e durante la beta resta gratis", pubblica: null },
  { voce: 93, nome: "l AI a pagamento dentro il Pro", stato: "L AI a pagamento dentro il Pro", pubblica: null },
  { voce: 94, nome: "un agente che pubblica sui social ogni giorno", stato: "Un agente che pubblica sui social ogni giorno", pubblica: null },
  { voce: 97, nome: "i poster che dicono qualcosa", stato: "I poster che dicono qualcosa", pubblica: null },
  // ⚠️ LA VOCE 99 E' USCITA DA QUESTO ELENCO IL 9/8, E NON E' UNA CHIUSURA.
  // Non va in `CHIUSE`: quella lista dice «consegnato», e gli otto prezzi su
  // Stripe non esistono ancora. E' uscita perche' questo elenco governa la
  // tabella «Miei — li posso fare da solo», nelle due direzioni, e della voce 99
  // non e' piu' mio niente: la mappa piano→prezzo l'ha consegnata il blocco L4
  // l'8/8, la riconciliazione delle due variabili vecchie e' del 9/8. Quello che
  // resta — creare gli otto prezzi sul cruscotto — sono le credenziali di Marco.
  // ⚠️ Vive adesso nella tabella «Non miei» di ROADMAP.md e nella sezione
  // «Aperto, ma non mio» di `docs/STATO.html`, come le altre ventitre' righe che
  // aspettano lui: quelle non passano da qui, ed e' giusto cosi' — questo elenco
  // sorveglia la coda del lavoro MIO. Tenercela avrebbe obbligato la tabella
  // «Miei» a ospitare per sempre una voce su cui non posso muovere un dito.
  // 11/8: sette richieste di Marco verificate sul checkout Linux. Restano
  // interne finche' non sono consegnate: un audit non diventa una promessa.
  { voce: 109, nome: "salvataggio visibile su Google Drive", stato: "Salvataggio visibile su Google Drive", pubblica: null },
  { voce: 110, nome: "qualita verificabile del Render 3D", stato: "Qualita verificabile del preset Render 3D", pubblica: null },
  // 12/8: copy approvato direttamente da Marco per /sign-in. La pagina e'
  // gia' localizzata; la voce riguarda titolo, sottotitolo e i 32 dizionari.
  // 12/8: richiesta diretta di Marco, ampliata dopo la precisazione sulle
  // opzioni. Il registro copre ogni tentativo futuro e la console Admin; la
  // demo anonima resta effimera e lo storico gratuito perso non si inventa.
  { voce: 117, nome: "registro completo generazioni e console Admin", stato: "Registro completo delle generazioni e console Admin", pubblica: null },
  // 12/8: evoluzioni autonome del Planner. La voce 118 e' gia' chiusa nello
  // stesso intervento (Dashboard + firma Gratis), quindi non vive nella coda.
  { voce: 119, nome: "collaudare Planner account e Community dopo la migrazione", stato: "Collaudare account/Community dopo la migrazione Admin", pubblica: null },
  { voce: 120, nome: "collaudare salvataggio Planner cloud dopo la migrazione", stato: "Collaudare Salva riapri e correggi sul cloud", pubblica: null },
  { voce: 121, nome: "collaudare font Unicode e preflight sul runtime finale", stato: "Collaudare font Unicode e preflight KDP sul runtime finale", pubblica: null },
  { voce: 122, nome: "chiudere test lunghi e Community autenticata", stato: "Chiudere i test automatici lunghi e Community autenticata", pubblica: null },
  { voce: 123, nome: "calendario internazionale e fonti Pro", stato: "Completare calendario internazionale e fonti Pro", pubblica: null },
  { voce: 126, nome: "temi import export e offline", stato: "Import/export temi e riconciliazione offline", pubblica: null },
  { voce: 127, nome: "far crescere il catalogo Planner", stato: "Far crescere il catalogo Planner senza perdere provenienza", pubblica: null },
  { voce: 128, nome: "chiudere livello commerciale e prodotto futuro", stato: "Chiudere livello commerciale e prodotto Planner futuro", pubblica: null },
  // 12/8: richieste dirette di Marco. La Gallery nasce privata e opt-in; le
  // regole legali/di conservazione sono una voce separata perché richiedono
  // revisione professionale prima dell'attivazione.
  { voce: 129, nome: "Gallery dei prompt migliori privata all origine", stato: "Gallery Immaginia dei prompt migliori, privata per impostazione predefinita", pubblica: null },
  // 13/8: richieste dirette di Marco. Tema e collaborazione sono visibili a chi
  // usa il prodotto; la matrice Admin resta interna. La rimozione e' pubblica,
  // mentre il dettaglio dell'archivio vive in Privacy e nelle procedure.
  { voce: 132, nome: "tema giorno notte globale", stato: "Modalita giorno e notte in tutto il sito", pubblica: "Modalita' giorno e notte in tutto il sito" },
  { voce: 134, nome: "collaborazione simultanea C4", stato: "Collaborazione simultanea come Google Docs e Canva", pubblica: "Modifica in tempo reale con più persone" },
  { voce: 135, nome: "rimozione cliente e archivio separato", stato: "Rimuovi dalla raccolta e conserva nell archivio legale", pubblica: "Rimuovere un'immagine dalla propria raccolta" },
  // 13/8: iniziativa PhotoBook chiesta direttamente da Marco. L'audit e' gia'
  // iniziato, ma non diventa una promessa pubblica finche' il prototipo e la
  // prova di stampa non dimostrano qualita' tecnica, estetica e d'uso.
  { voce: 136, nome: "PhotoBook da fotografie a un libro gia bello", stato: "Immaginia PhotoBook da fotografie a un libro gia bello", pubblica: null },
  // 16/8 — #143 interna (infrastruttura di prova, fuori dalla roadmap pubblica): pubblica:null.
  // 14/8: confronto chiesto da Marco con HyCanvas e Presenton. La prima voce
  // rende finalmente visibile il valore gia' presente; le altre tre chiudono
  // assenze misurate. Restano fuori dalla promessa pubblica finche' non hanno
  // almeno una prima tranche verificata.
  { voce: 138, nome: "libreria creativa unificata e piacevole", stato: "Libreria creativa unificata e piacevole", pubblica: null },
  { voce: 139, nome: "dati visuali completi e modificabili", stato: "Dati visuali completi e modificabili", pubblica: null },
  { voce: 140, nome: "icone e adesivi animati con provenienza", stato: "Icone e adesivi animati con provenienza", pubblica: null },
  { voce: 141, nome: "Template Studio e presentazioni ricche", stato: "Template Studio e presentazioni ricche", pubblica: null },
  // 12/8: quattro voci nate dall'analisi di ventuno repo chiesta da Marco.
  // ⚠️ `pubblica: null` NON e' una dimenticanza: sono PROPOSTE mie, non
  // richieste sue. Prometterle su www.immaginia.com e' una sua decisione.
  { voce: 112, nome: "ritocco del ritratto ed effetti cartone", stato: "Ritocco del ritratto ed effetti cartone", pubblica: null },

  { voce: 142, nome: "template community e contributori", stato: "Template professionali, community e contributori", pubblica: null },
  { voce: 148, nome: "magic start", stato: "Magic Start", pubblica: null },
  { voce: 149, nome: "style e remix", stato: "Style/Remix", pubblica: null },
  { voce: 151, nome: "collaborative book", stato: "Collaborative Book", pubblica: null },
  { voce: 155, nome: "strumenti creativi strutturali", stato: "Strumenti creativi strutturali", pubblica: null },
  // 16/8: quattro richieste dirette di Marco. `pubblica: null` per tutte e
  // quattro, e non e' una dimenticanza: sono arrivate oggi, nessuna ha ancora
  // un perimetro provato, e la 157 e' una RIDUZIONE di privilegio — annunciare
  // su www.immaginia.com chi entra nel pannello non aiuta nessuno.
  // 17/8: quattro DECISIONI di Marco registrate come voci. `pubblica` non e'
  // null per tre di esse, e la scelta e' ragionata voce per voce invece che in
  // blocco: la 162 (quanto si puo' generare), la 163 (che cosa succede se ti
  // tolgono un contenuto) e la 164 (dare un proprio modello alla comunita')
  // riguardano chi usa Immaginia e vanno dette a lui. La 161 no: chi dentro
  // l'azienda puo' regalare quota e' governo interno, e annunciarlo su
  // www.immaginia.com non aiuta nessuno — stessa ragione della 157.
  // ⚠️ L'accento di «comunita'» e' scritto come entita' HTML perche' questa
  // stringa viene cercata **dentro docs/STATO.html**, dove gli accenti stanno
  // in quella forma: una stringa con l'accento vero non si troverebbe mai.
  { voce: 161, nome: "chi puo' regalare quota AI", stato: "Regalare quota AI: soltanto il superuser", pubblica: null },
  // ⚠️ Il titolo pubblico della 162 e' cambiato il 17/8 — diceva «al giorno» e
  // adesso dice «ogni mese» — perche' Marco ha deciso che in pubblico si
  // dichiara SOLO il limite mensile. Un titolo che promette il numero
  // giornaliero sopra un testo che non lo contiene piu' e' una promessa rotta
  // nella prima riga: il titolo si sposta insieme al testo, non dopo.
  { voce: 162, nome: "i numeri dei limiti AI", stato: "Tetto mensile, tetto giornaliero e anti-raffica", pubblica: "Quante immagini puoi generare ogni mese" },
  { voce: 163, nome: "ruoli e moderazione dei contenuti pubblici", stato: "Revisore e moderatore, con appello e registro", pubblica: "Se togliamo un contenuto, ti diciamo perché" },
  // 17/8 sera, voce 165 (Marco: «il punto interrogativo si toglie, è deciso»):
  // il sorpasso sull'audio. NON SI APRE prima che la 160 sia chiusa e
  // pubblicata — una funzione da fenomeno sopra un audio che sparisce alla
  // chiusura della pagina è una casa senza fondamenta.
  { voce: 165, nome: "sorpasso audio", stato: "Superare Canva sull'audio", pubblica: "Superare Canva sull'audio: tagliare l'audio in mezzo, trascinarlo con precisione, più di una traccia anche fuori dai video" },  // ── Le undici richieste di Marco del 17-18/8 (166-176). La 168 e' un
  // DIFETTO: pubblica null, e sulla pagina pubblica non ci va.


  { voce: 176, nome: "riordino elementi", stato: "Riordino del pannello Elementi", pubblica: "Il pannello Elementi si riordina: i blocchi sotto i Testi, i numeri con una categoria loro" },
  // 18/8, difetto della 159: pubblica null, in vetrina non ci va.
  { voce: 183, nome: "url localizzate per ogni pagina", stato: "URL localizzate per ogni pagina, funzione ed elemento", pubblica: null },
  { voce: 184, nome: "creator proposta economica interna", stato: "Programma Creator proposta economica INTERNA", pubblica: null },
  // ── 24/8: le sei voci delle misure serali. Tutte `pubblica: null`: la 215
  // e' un difetto di sicurezza APERTO (mai su una pagina pubblica), le altre
  // sono manutenzione interna. Righe aggiunte il 25/8: erano entrate in
  // tabella e nell'ordine senza che nessuno aggiornasse questa coda, ed e'
  // esattamente il rosso che queste due direzioni esistono per dare.
  // ── 26/8: la 228 nasce dal collaudo di Marco su /modelli in produzione
  // (decine di schede rotte). I built-in sono coperti dalla prova della 227;
  // questa sorveglia i dinamici della tabella `projects`. Misurato sul vivo
  // (25/8): 53 immagini, 28 rotte, tutte 422 — la rotta rifiuta gli SVG.
  // `pubblica: null`: e' un difetto, non una promessa.
  // ── 26/8: la 230 nasce dalla schermata di Marco — la scheda «Gradiente»
  // del pannello proprieta' apre il selettore della tinta unita: il gradiente
  // si applica (dalla sidebar del riempimento) ma non si definisce, e un
  // tocco su una tinta lo sostituisce in silenzio. L'editor parziale esiste
  // gia' (fill-color-sidebar: preset, due colori, angolo); mancano posizioni
  // degli stop, radiale e il collegamento della scheda. `pubblica: null`:
  // difetto interno, non una promessa.
  { voce: 186, nome: "tradurre tutto in tutte le lingue", stato: "Tradurre tutto in tutte le lingue partendo dall inglese", pubblica: null },

  { voce: 192, nome: "i 17 predefiniti nel database", stato: "I template predefiniti non si possono modificare", pubblica: null },
  { voce: 195, nome: "node crolla nella raccolta rifiuti di V8", stato: "node crolla dentro la raccolta rifiuti di V8", pubblica: null },
  { voce: 238, nome: "libreria di musiche libere", stato: "Una libreria di musiche libere nello Studio Video", pubblica: null },
  { voce: 246, nome: "censimento app e integrazioni", stato: "Il censimento delle app: cosa esiste gratis e come entra da noi", pubblica: null },
  { voce: 248, nome: "condivisione editabile o vista", stato: "Condivisione: solo vista o editabile, lo decide chi condivide", pubblica: null },
  { voce: 254, nome: "espandi immagine", stato: "Espandi immagine: dalla vetrina al vero", pubblica: null },
  // 5/9: registrata dalla misura del 184 (viveva solo nella scheda del
  // cervello 1). BLOCCATA sulla decisione DPI: 96 ovunque, 300 nel contesto
  // stampa, o DPI nel documento (migrazione). Il motore delle unità esiste (267).
  // 10/9: la pagina dell'onestà (idea di Marco dalla pagina del progetto Pi).
  // Le RIGHE pubbliche le approva Marco prima della pubblicazione: ogni riga
  // è una promessa che entra nel registro e si tiene.
  // 10/9: Genera da schizzo (sketch-to-image). Parte A consegnata (rotta con
  // guardie nell'ordine esatto + UI nel menù AI), Parte B (collegamento fal
  // reale) aspetta che Marco scelga il modello e il costo.
  { voce: 295, nome: "genera da schizzo", stato: "Genera da schizzo", pubblica: null },
  { voce: 296, nome: "importare template da elementor e altre sorgenti", stato: "Importare template da Elementor e altre sorgenti", pubblica: null },
  { voce: 299, nome: "colonna elementi una pagina sola", stato: "La colonna Elementi in una pagina sola, con l’ordine di automo.ai", pubblica: null },
  { voce: 300, nome: "cancelli rossi dei budget", stato: "I cancelli rossi dei budget: il conto delle feature di oggi", pubblica: null },
  { voce: 294, nome: "la pagina dell'onestà", stato: "La pagina dell'onestà: cosa non abbiamo costruito", pubblica: null },
  { voce: 288, nome: "formati personalizzati in centimetri", stato: "Formati personalizzati anche in centimetri", pubblica: null },
  { voce: 255, nome: "sezione app nel registro", stato: "La sezione App entra nel registro", pubblica: null },

  { voce: 257, nome: "voce narrante italiana tts", stato: "Voce narrante italiana (TTS) a crediti", pubblica: null },
  { voce: 250, nome: "livelli magici v2", stato: "Livelli Magici V2: da immagine a livelli modificabili", pubblica: null },
  { voce: 258, nome: "foto dei template col nostro generatore", stato: "Le foto dei template col nostro generatore", pubblica: null },


  { voce: 264, nome: "admin stili anteprima e collassabile", stato: "Admin, stili di testo: anteprima in tempo reale e sezione collassabile", pubblica: null },

  { voce: 269, nome: "app hub nucleo condiviso", stato: "Le app dell'Hub: nucleo condiviso e roadmap successive", pubblica: null },
  { voce: 271, nome: "freeframe revisione video self-hosted", stato: "FreeFrame: la revisione video self-hosted, accanto a Immaginia", pubblica: null },
  { voce: 273, nome: "secondo pacchetto di app vagliato", stato: "Il secondo pacchetto di app dell'operatore: 10 idee vagliate da ZCode", pubblica: null },
  // 30/8: richiesta di Marco del 20/8 rimasta fuori dalla registrazione per colpa
  // di ZCode; entrata in coda alla fusione del 30/8 con la sua carta nell'ordine (112).

  // 30/8: decisione di Marco dopo la segnalazione della riga PSD doppia — resta
  // la riga con l'icona a livelli, il PSD diventa PRO con la corona stile Canva.
  { voce: 276, nome: "export psd solo pro corona", stato: "Export PSD solo PRO, con la corona", pubblica: null },
  // 30/8: le composizioni di testo a piu' livelli volute da Marco (mini-loghi,
  // titoli composti) — costruite dall'Admin, applicate nel pannello Testo.
  // 2/9: i quattro tetti alzati la notte dell'1/9 senza voce — la correzione
  // ordinata da Marco («PUNTO 4 SÌ»): misura vera, formato giusto, discesa promessa.
  { voce: 292, nome: "tetti alzati senza voce correzione", stato: "I quattro tetti alzati senza voce: la correzione e la discesa", pubblica: null },
  // 2/9: la corona Pro sugli oggetti — la tranche 3 della 248 staccata in voce
  // propria: macchinario che tocca l'editor di tutti, merita la sua corsa.
  { voce: 293, nome: "corona pro sugli oggetti", stato: "La corona Pro sugli oggetti: bandierina Pro per contenuto e migrazione dei dati esistenti", pubblica: null },
  // ── 22/8, notte: sette voci MISURATE e non riparate dai tre cantieri in
  // parallelo. Tutte `pubblica: null`: sono difetti di contrasto e debiti di
  // nome, non promesse a chi usa Immaginia.
  { voce: 200, nome: "il testo di Continua sparisce sull hover", stato: "Il pulsante «Continua» si cancella sotto il mouse", pubblica: null },
  // ── 9/9: tre voci nuove dal Cantiere di Claude, registrate da ZCode nei
  // registri e qui (le 296-304 della scheda del Cantiere e della coda sono
  // due fili diversi: la 298 della scheda, lo zoom a barra, NON e' la 298
  // di questa coda).
  { voce: 302, nome: "cornici stile canva", stato: "Cornici stile Canva: qualsiasi forma chiusa diventa cornice riempibile", pubblica: null },
  { voce: 305, nome: "barra in basso si spacca sugli schermi piccoli", stato: "La barra in basso si spacca e si sovrappone sugli schermi piccoli", pubblica: null },
  { voce: 306, nome: "livelli magici tra le funzioni AI", stato: "Livelli magici deve comparire tra le funzioni AI", pubblica: null },
  { voce: 307, nome: "punto interrogativo diverso nella colonna di sinistra", stato: "Il punto interrogativo della colonna di sinistra è graficamente diverso dalle altre icone", pubblica: null },
  { voce: 308, nome: "impostazioni sotto app penultimo posto", stato: "Impostazioni deve stare sotto App, penultimo posto", pubblica: null },
  { voce: 309, nome: "zoom a barra di scorrimento stile canva", stato: "Zoom a barra di scorrimento, stile Canva", pubblica: null },
  { voce: 310, nome: "sottolineatura fantasma su casa", stato: "Sottolineatura fantasma su «Casa» e etichetta pannello sbagliata", pubblica: null },
  { voce: 311, nome: "francobollo deformato su resize", stato: "Francobollo dentellato deformato su resize non quadrato", pubblica: null },
];
// ═══════════════════════════════════════════════════════════════════════════
// L'ELENCO SI DERIVA DALLA TABELLA (3/8, voce 0a) — il gesto torna a essere UNO
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// `CODA_CANONICA` sorvegliava le due code derivate, ma NESSUNO sorvegliava lei.
// Quindi una voce scritta nella tabella di ROADMAP.md e non aggiunta qui era
// **invisibile**: il 3/8 e' successo alla voce 30, con questo file a 483/483
// verde mentre la coda perdeva un pezzo. Non era un difetto del controllo, era
// la sua forma — verificava le voci del proprio elenco, e un elenco non puo'
// accorgersi di cio' che non contiene.
//
// La rel. 73 aveva gia' fatto questo ragionamento un anello piu' in la': prima
// ogni coda derivava per conto suo, e la cura fu farle derivare tutte da qui.
// Ma «qui» si scriveva a mano, quindi il punto di dimenticanza si era spostato
// di un passo, non chiuso. Sopra ogni elenco scritto a mano ne serve un altro,
// finche' uno non si aggancia a una cosa che si tiene aggiornata **per forza**:
// la tabella che la persona legge.
//
// ── PERCHE' SI DERIVA IL NUMERO E NON LA FRASE ──
// La tentazione era generare `stato` e `pubblica` dal titolo della tabella. E'
// sbagliato, e per una ragione di prodotto: `docs/STATO.html` parla a chi
// sviluppa e la roadmap pubblica a chi usa Immaginia — «Home davvero per
// lingua» diventa «Home diverse per lingua, non solo tradotte». Derivare la
// frase costringerebbe le tre superfici a dire la stessa cosa con le stesse
// parole, cioe' peggiorerebbe la pagina pubblica per comodita' di un controllo.
//
// Quello che DEVE essere derivato e' l'**insieme** delle voci aperte, non il
// modo di nominarle. Le frasi restano dichiarate; a essere obbligatoria e' la
// loro **esistenza**. Da qui il campo `voce`, e i tre controlli qui sotto.
const inizioMiei = roadmap.indexOf("### Miei — li posso fare da solo");
const inizioNonMiei = roadmap.indexOf("### Non miei");
check(
  inizioMiei > 0 && inizioNonMiei > inizioMiei,
  "la tabella «Miei» di ROADMAP.md si trova ancora al suo posto",
);
// Solo le righe-voce: `| 4 | **Titolo** | confine |`. L'intestazione e il
// separatore non hanno un numero, quindi cadono da soli.
const VOCI_TABELLA = [
  ...roadmap.slice(inizioMiei, inizioNonMiei).matchAll(/^\| (\d+) \| \*\*/gm),
].map((m) => Number(m[1]));
const VOCI_ELENCO = CODA_CANONICA.map((v) => v.voce);
// ⚠️ I NUMERI VALIDI SI SEPARANO SUBITO, e non e' pignoleria: e' un difetto
// trovato collaudando questo controllo apposta per vederlo fallire (3/8).
// Togliendo un `voce` a una riga, `fantasmi` diventava `[undefined]` —
// lunghezza 1, quindi rosso — ma `[undefined].join(", ")` e' la stringa vuota,
// quindi il messaggio stampava «fantasmi: nessuno». Un rosso che dichiara di
// non aver trovato niente manda chi legge a cercare nel posto sbagliato, ed e'
// la stessa famiglia della «verifica che passa per il motivo sbagliato»: qui
// falliva per quello giusto, ma lo raccontava male. Le righe senza numero le
// segnala gia' `senzaNumero`; questi due controlli guardano solo i numeri veri.
const VOCI_VALIDE = VOCI_ELENCO.filter((n) => Number.isInteger(n));

check(
  VOCI_TABELLA.length > 0,
  `la tabella «Miei» espone le sue voci (${VOCI_TABELLA.length} trovate)`,
);
// ⚠️ E OGNI RIGA DEVE ESSERE STATA CAPITA, non solo qualcuna (3/8).
// Il buco che restava dopo tutto il resto: il riconoscitore pretende la forma
// `| N | **Titolo**`, quindi una riga scritta senza numero o senza grassetto
// verrebbe SALTATA IN SILENZIO — e una voce saltata è di nuovo una voce
// invisibile, cioè il difetto che questo blocco esiste per chiudere, rientrato
// dalla finestra. Qui si contano le righe-dati della tabella e si pretende che
// il numero coincida con quelle riconosciute: se qualcuno scrive una voce in
// un'altra forma, il gate lo dice invece di ignorarla.
const righeDati = roadmap
  .slice(inizioMiei, inizioNonMiei)
  .split(/\r?\n/)
  .filter((r) => r.startsWith("|") && !r.startsWith("|---") && !r.startsWith("| # |"));
check(
  righeDati.length === VOCI_TABELLA.length,
  `ogni riga della tabella è stata riconosciuta (${VOCI_TABELLA.length} su ${righeDati.length})`,
);
// ⚠️ OGNI RIGA DELL'ELENCO PORTA UN NUMERO. Senza questo, aggiungere una riga
// senza `voce` la farebbe sfuggire ai due controlli qui sotto — cioe' si
// ricostruirebbe il buco appena chiuso, un livello piu' in basso.
const senzaNumero = CODA_CANONICA.filter((v) => !Number.isInteger(v.voce));
check(
  senzaNumero.length === 0,
  `ogni riga di CODA_CANONICA dichiara la sua voce (senza: ${senzaNumero.map((v) => v.nome).join(", ") || "nessuna"})`,
);
// ── DIREZIONE 1: la tabella comanda. Una voce scritta li' e non sorvegliata
// qui e' esattamente il caso della 30.
const nonSorvegliate = VOCI_TABELLA.filter((n) => !VOCI_ELENCO.includes(n));
check(
  nonSorvegliate.length === 0,
  `ogni voce della tabella ha la sua riga in CODA_CANONICA (scoperte: ${nonSorvegliate.join(", ") || "nessuna"})`,
);
// ── DIREZIONE 2: e al contrario. Una riga che resta qui dopo che la voce e'
// sparita dalla tabella fa promettere a STATO.html e alla roadmap pubblica un
// lavoro che non esiste piu' — con il gate che PRETENDE che continuino a
// prometterlo. E' successo alla voce 7 (editoriale/RTL): chiudendola andavano
// tolte tre righe da tre file, e nessun controllo lo imponeva.
const fantasmi = VOCI_VALIDE.filter((n) => !VOCI_TABELLA.includes(n));
check(
  fantasmi.length === 0,
  `nessuna riga di CODA_CANONICA sopravvive alla sua voce (fantasmi: ${fantasmi.join(", ") || "nessuno"})`,
);
// Due righe sullo stesso numero significano due frasi da tenere allineate per
// una voce sola: il modo piu' silenzioso di farne divergere una.
const doppioni = VOCI_VALIDE.filter((n, i) => VOCI_VALIDE.indexOf(n) !== i);
check(
  doppioni.length === 0,
  `nessuna voce compare due volte in CODA_CANONICA (doppie: ${doppioni.join(", ") || "nessuna"})`,
);

// ═══════════════════════════════════════════════════════════════════════════
// L'ORDINE DI PRIORITA' ERA LA QUARTA CODA, E L'UNICA NON SORVEGLIATA (4/8)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// L'indice di priorita' e' nato il 3/8, su richiesta di Marco, DENTRO LO STESSO
// COMMIT (`b89cc68`) che chiudeva la voce 0a legando fra loro le tre code. In
// meno di un giorno mentiva in quattro punti: dava per aperta la voce 31
// (consegnata la sera stessa), non conteneva affatto la 32 — benche' la sezione
// di GA scriva che sta «in cima allo scaglione 3» —, saltava la posizione 4, e
// dichiarava diciassette voci aperte quando erano quattordici.
//
// Nessuno di questi era invisibile: erano tutti leggibili in questo file. Il
// punto e' che NESSUNO LI LEGGEVA, perche' l'ordine non era agganciato a
// niente. E un elenco scritto a mano SOPRA tre elenchi controllati deriva piu'
// in fretta di quelli che sorveglia: chi chiude una voce tocca la tabella —
// dove il gate lo obbliga — e l'indice non glielo ricorda nessuno.
//
// ── PERCHE' SI CONTROLLA L'INSIEME E NON L'ORDINE ──
// Questi controlli NON verificano che l'ordine sia GIUSTO: la priorita' e' un
// giudizio, e un giudizio non si mette in un gate. Verificano che l'indice
// parli delle voci che esistono davvero — cioe' la stessa cosa che la voce 0a
// pretende dalle altre tre code, ne' piu' ne' meno.
const inizioOrdine = roadmap.indexOf("### 🔢 L'ORDINE DI PRIORITÀ");
check(
  inizioOrdine > 0 && inizioOrdine < inizioMiei,
  "l'indice di priorità di ROADMAP.md si trova ancora al suo posto",
);
const bloccoOrdine = roadmap.slice(inizioOrdine, inizioMiei);
// Le righe-posizione hanno la forma `| **N** | ... **M** — ...`, dove N e' il
// posto nell'ordine e M la voce. Le voci chiuse sono scritte `| ✅ | ~~**M**~~`
// e cadono da sole: non hanno un numero di posizione, ed e' voluto — restano
// visibili a chi legge senza entrare nel conteggio.
const RIGHE_ORDINE = [...bloccoOrdine.matchAll(/^\| \*\*(\d+)\*\* \|([^|]*)\|/gm)];
const POSIZIONI = RIGHE_ORDINE.map((m) => Number(m[1]));
// ⚠️ `25b` e `29b` sono META' di una voce: la loro altra meta' e' chiusa. Il
// numero della voce e' quello che conta, la lettera dice quale pezzo — quindi
// si cattura la cifra e si ignora la lettera, o le due voci risulterebbero
// «fantasmi» pur essendo nella tabella.
const VOCI_ORDINE = RIGHE_ORDINE.map((m) => {
  const trovata = m[2].match(/\*\*(\d+)[a-z]?\*\*/);
  return trovata ? Number(trovata[1]) : undefined;
});
check(
  RIGHE_ORDINE.length > 0 && VOCI_ORDINE.every((v) => Number.isInteger(v)),
  `ogni posizione dell'indice nomina la sua voce (${RIGHE_ORDINE.length} posizioni lette)`,
);
// ── DIREZIONE 1: una voce aperta che l'ordine non colloca. Era il caso della 32.
const nonCollocate = VOCI_VALIDE.filter((n) => !VOCI_ORDINE.includes(n));
check(
  nonCollocate.length === 0,
  `ogni voce aperta ha un posto nell'ordine (senza posto: ${nonCollocate.join(", ") || "nessuna"})`,
);
// ── DIREZIONE 2: una voce chiusa che l'ordine continua a dare per aperta. Era
// il caso della 31, e in una tabella di priorita' e' il difetto piu' caro: manda
// a lavorare su una cosa gia' fatta.
const giaChiuse = VOCI_ORDINE.filter((n) => Number.isInteger(n) && !VOCI_VALIDE.includes(n));
check(
  giaChiuse.length === 0,
  `l'ordine non colloca voci già chiuse (chiuse ma in elenco: ${giaChiuse.join(", ") || "nessuna"})`,
);
// ── E le posizioni sono 1..N senza salti. Il 4 mancava, e un ordine con un buco
// fa cercare a chi legge una voce che non c'e'.
const atteso = POSIZIONI.map((_, i) => i + 1);
check(
  POSIZIONI.join(",") === atteso.join(","),
  `le posizioni dell'ordine sono consecutive da 1 (lette: ${POSIZIONI.join(",") || "nessuna"})`,
);
// ── E il numero scritto in prosa e' quello vero. Era «diciassette» con
// quattordici voci in coda: una frase che nessun controllo leggeva.
const dichiarate = bloccoOrdine.match(/Con \*\*(\d+) voci aperte\*\*/)?.[1];
check(
  Number(dichiarate) === VOCI_VALIDE.length,
  `l'indice dichiara il numero vero di voci aperte (dice: ${dichiarate ?? "niente"}, sono: ${VOCI_VALIDE.length})`,
);

// ── E NESSUN NUMERO E' USATO DA DUE VOCI DIVERSE (9/8) ─────────────────────
// Quattro numeri lo erano — 84, 85, 86 e 87 — perche' due sessioni numeravano
// in parallelo nello stesso giorno. E' lo stesso difetto dei numeri dei
// blocchi del diario, corretto poche ore prima; qui non lo guardava nessuno.
// ⚠️ Tre di quei quattro avevano una voce APERTA nascosta dietro il numero di
// una chiusa: chi cercava «la voce 85» trovava «le bozze ai ticket, chiusa
// l'8/8» e concludeva che fosse fatta, mentre la 85 vera era un impegno sui
// prezzi dettato da Marco e mai cominciato. Un numero che indica due cose non
// e' un appiglio: e' una trappola per chi riprende il lavoro.
const NUMERI_INDICE = [...bloccoOrdine.matchAll(/^\|[^|]*\|\s*(?:~~)?\**(\d+[a-z]?)\**\s*—/gm)].map((m) => m[1]);
const NUMERI_DOPPI = NUMERI_INDICE.filter((n, i) => NUMERI_INDICE.indexOf(n) !== i);
check(
  NUMERI_DOPPI.length === 0,
  `nessun numero di voce e' usato da due voci diverse nell'indice (doppi: ${[...new Set(NUMERI_DOPPI)].join(", ") || "nessuno"})`,
);

// ═══════════════════════════════════════════════════════════════════════════
// LA QUINTA CODA: «DOVE SIAMO» ERA DERIVATO E NON LO SORVEGLIAVA NESSUNO (8/8)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// `docs/DOVE-SIAMO.md` e' nato il 7/8 generato da ROADMAP.md, e lo dichiara
// nella sua prima riga: «se dice una cosa diversa dalla roadmap, ha ragione la
// roadmap». Era una buona intenzione senza esecutore. Misurato l'8/8: il file
// dichiarava **62 voci aperte** quando erano 61, e dava alla voce 99 la
// posizione 62 invece della 61 — perche' era stato RITOCCATO A MANO invece che
// rigenerato. Non e' un sospetto: il ciclo di `genera-lista.mjs` stampa SEMPRE
// un numero nella prima colonna, quindi la riga `| ✅ | 98 |` che si trovava
// nel file non poteva venire da li'.
//
// ⚠️ E NON ERA IL GESTO DI UNO DISTRATTO: nello stesso momento l'altra sessione
// chiudeva la voce 88 con la stessa mossa, lasciando indietro undici posizioni.
// Quando due persone diverse sbagliano nello stesso modo, il difetto non e'
// loro: e' che la mossa a mano era possibile e non la vedeva nessuno.
// «DOVE-SIAMO» compariva in ZERO script di verifica — la quinta coda, e
// l'unica non sorvegliata, esattamente come l'indice di priorita' era la
// quarta il 4/8.
//
// ── PERCHE' SI CONFRONTA IL FILE INTERO, NON IL CONTEGGIO ──
// Un gate sul solo numero avrebbe preso il caso di oggi e lasciato passare un
// titolo riscritto a mano, che e' la deriva piu' probabile e la piu' difficile
// da vedere. Qui si RIGENERA in memoria e si confronta tutto: qualunque
// scostamento e' rosso, e la riparazione e' sempre la stessa riga.
// ⚠️ La data e' l'unica cosa esclusa: cambia a ogni rigenerazione e non dice
// niente sul contenuto.
// ⚠️ E i fine riga si normalizzano PRIMA di confrontare. Su questa macchina git
// riscrive i file in CRLF mentre il generatore produce LF: senza quella riga il
// controllo sarebbe rosso qui e verde nei controlli automatici di GitHub, cioe'
// peggio che assente — un gate che dipende dalla macchina insegna a ignorarlo.
const listaSuDisco = read(PERCORSO_LISTA);
const risultatoListaAttesa = costruisciLista(roadmap, "");
const listaAttesa = risultatoListaAttesa.testo;
const senzaDataNeFineRiga = (t) =>
  t.replace(/\r\n/g, "\n").replace(/^> Aggiornato: .*$/m, "> Aggiornato:");
check(
  senzaDataNeFineRiga(listaSuDisco) === senzaDataNeFineRiga(listaAttesa),
  `${PERCORSO_LISTA} e' ancora quello che la roadmap produce (se rosso: npm run lista)`,
);
// ── E il conteggio a parte, per un motivo di diagnosi. Il confronto qui sopra
// dice «diverso» e non «dove»: questo secondo controllo nomina il caso piu'
// frequente, che e' quello gia' successo.
const aperteScritte = listaSuDisco.match(
  /\| Totale attivo[^\n]*\n\|[-:| ]+\|\n\| \*\*(\d+)\*\*/,
)?.[1];
check(
  Number(aperteScritte) === risultatoListaAttesa.aperte,
  `${PERCORSO_LISTA} dichiara il numero vero di attività aperte, interventi esterni compresi (dice: ${aperteScritte ?? "niente"}, sono: ${risultatoListaAttesa.aperte})`,
);
// ── E il comando che ripara esiste davvero. Senza, il messaggio del rosso
// manderebbe a eseguire una cosa che non c'e': un'istruzione sbagliata dentro
// un errore costa piu' dell'errore.
check(
  read("package.json").includes('"lista":'),
  "il comando che ripara la lista esiste (npm run lista)",
);

// ═══════════════════════════════════════════════════════════════════════════
// LE CIFRE DI docs/STATO.html NON SI RICOPIANO PIU' A MANO (23/8)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// Nella notte fra il 22 e il 23 agosto TRE agenti diversi hanno aggiornato a
// mano gli stessi numeri di `docs/STATO.html` — le prove e2e da 211 a 212 a
// 213, le suite del browser da 21 a 22 a 23 — e uno di loro ha dovuto
// risolvere un conflitto proprio su quel file. Ogni volta il numero era gia'
// DERIVATO da un cancello, e poi ricopiato da una persona.
//
// Il documento porta scritta la sua regola: «un numero che nessuno deriva non
// si scrive». Era rispettata dalla mano, non dalla macchina — cioe' era una
// buona intenzione senza esecutore, esattamente come `docs/DOVE-SIAMO.md`
// prima dell'8/8. La differenza con la lista e' che STATO.html non si puo'
// rigenerare intero: e' prosa scritta per una persona. Quindi si rigenerano le
// CIFRE, ognuna agganciata al testo che la circonda, e la prosa non si tocca.
//
// ── PERCHE' UNA VOCE PER NUMERO E NON UN CONFRONTO SOLO ──
// Il confronto del file intero (come per DOVE-SIAMO) direbbe «diverso» e non
// «dove»: su un documento di novecento righe e' un rosso che costa mezz'ora
// per capire cosa correggere. Qui ogni cifra ha il suo rigo, con quello che
// c'e' scritto, quello che dovrebbe esserci e il comando che lo deriva.
//
// ⚠️ E se un'ancora smette di agganciare, `applicaNumeri` LANCIA invece di
// tacere: e' il difetto di famiglia di questi strumenti — la prosa cambia, il
// `replace` non trova niente, non succede niente, e il gate resta verde su un
// numero che nessuno aggiorna piu'. Una sonda che dichiara di non vedere vale
// piu' di una che tace.
// ⚠️ Una cifra per volta, ognuna nel suo try: un'ancora rotta e' un rosso, non
// un interruttore che spegne gli altri otto controlli. La prima stesura
// avvolgeva tutto il ciclo e una sola prosa cambiata faceva sparire dal
// rapporto le altre cifre — cioe' un difetto ne nascondeva altri, che e' il
// difetto che si sta cercando di togliere da questo documento.
const statoSuDisco = read(PERCORSO_STATO);
for (const voce of numeriDerivati()) {
  let numero;
  try {
    [numero] = applicaNumeri(statoSuDisco, [voce]).esiti;
  } catch (errore) {
    check(
      false,
      `${PERCORSO_STATO} · ${voce.chiave} (${voce.dove}): ${errore.message.split("\n")[0]}`,
    );
    continue;
  }
  check(
    numero.ok,
    `${PERCORSO_STATO} · ${numero.chiave} (${numero.dove}): ` +
      (numero.ok
        ? `${numero.valore}, derivato`
        : `dice ${numero.scritto}, e' ${numero.valore} — lo deriva ${numero.comando}; si ripara con «npm run lista»`),
  );
}
// E il comando che ripara esiste davvero, come per la lista: un'istruzione
// sbagliata dentro un errore costa piu' dell'errore.
check(
  read("package.json").includes("node scripts/numeri-stato.mjs"),
  "il comando che ripara le cifre di STATO.html esiste (npm run lista)",
);

// La ricerca legale e le istruzioni di Marco non devono tornare a essere due
// code invisibili. Il rapporto è una prova richiamata dalla voce 130; il file
// operativo di Marco deve dichiarare che l'ordine vero vive in DOVE-SIAMO.
const rapportoGenerazioni = read("docs/RAPPORTO-LEGALE-GENERAZIONI-AI.md");
// censimento 24/8: la 130 è chiusa — check rimosso
const coseDiMarco = read("docs/COSE-DI-MARCO.md");
check(
  coseDiMarco.includes("Questo non è più una seconda lista") &&
    coseDiMarco.includes("DOVE-SIAMO.md") &&
    coseDiMarco.includes("FATTO IL 10 AGOSTO"),
  "COSE-DI-MARCO rimanda alla roadmap unica e non riapre Stripe gia' completato",
);

// ═══════════════════════════════════════════════════════════════════════════
// LE CONSEGNE SENZA NUMERO DI RELEASE DEVONO DICHIARARSI (4/8, voce 34)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── IL DIFETTO CHE CHIUDE ──
// Il changelog pubblico e' sorvegliato da UN controllo: che arrivi alla versione
// corrente della roadmap (`changelog.includes(version)`, piu' sopra). Dal 2/8
// molte consegne escono **senza numero di release** — scelta giusta, perche' con
// due sessioni sullo stesso clone un numero lega nove superfici e fa collidere.
// Ma una consegna senza numero **non cambia la versione**: era quindi invisibile
// per costruzione, e il gate restava verde mentre il changelog perdeva pezzi.
// E' successo il 3/8 (voce 0d, rimediata a mano) e di nuovo la sera stessa con
// la misurazione del sito e la voce sotto l'avatar: la 0d aveva rimesso le due
// che mancavano, non chiuso la ragione per cui mancavano.
//
// ── PERCHE' SI DERIVA DALLE SEZIONI E NON DA UN ELENCO ──
// La tentazione era un array `SENZA_NUMERO` scritto a mano. Sarebbe stato il
// difetto della voce 0a per la terza volta: un elenco che non sa cio' che non
// contiene. Le sezioni datate di ROADMAP.md invece si scrivono **per forza**,
// perche' e' li' che si racconta il lavoro appena fatto. Ogni sezione datata
// deve portare un marcatore che dice se la consegna viene annunciata:
//
//   <!-- changelog: si · AAAA-MM-GG -->   → il changelog deve avere quella data
//   <!-- changelog: no · <motivo> -->     → e il motivo si legge
//
// Il gate NON giudica se la scelta sia giusta: giudica che sia stata **presa**.
// Il silenzio non e' piu' un'opzione, ed e' tutto quello che serviva.
// ⚠️ NIENTE `$` NEL LOOKAHEAD, ed è un difetto preso scrivendo questo controllo
// (4/8). La prima versione finiva con `(?=\n## |$)`: con la flag `m` il `$`
// significa **fine riga**, non fine file, quindi era soddisfatto subito e il
// gruppo catturato restava **vuoto** — tutte e dodici le sezioni risultavano
// «mute» mentre i marcatori erano al loro posto. Un rosso che accusa il file
// sbagliato manda a correggere quello che è già giusto. Qui si prendono i primi
// 200 caratteri dopo il titolo: il marcatore sta due righe sotto, e 200 non
// bastano per sconfinare nella sezione seguente.
const SEZIONI_DATATE = [
  ...roadmap.matchAll(/^## (?:✅|🔴|🟡|🔶) (\d+ (?:AGOSTO|LUGLIO|SETTEMBRE)[^\n]*)\n([\s\S]{0,200})/gm),
];
check(
  SEZIONI_DATATE.length > 0,
  `ROADMAP.md espone le sue sezioni datate (${SEZIONI_DATATE.length} trovate)`,
);
const senzaMarcatore = SEZIONI_DATATE.filter(
  (m) => !/<!-- changelog: (si|no) · /.test(m[2]),
).map((m) => m[1].slice(0, 45));
check(
  senzaMarcatore.length === 0,
  `ogni sezione datata dichiara se va nel changelog (mute: ${senzaMarcatore.join(" | ") || "nessuna"})`,
);
// ── E un «si» deve corrispondere a una voce vera del changelog ──────────────
// Senza questo, il marcatore sarebbe una promessa che nessuno mantiene: si
// scriverebbe «si» e il changelog resterebbe com'era. E' esattamente il modo in
// cui la 0d e' stata dichiarata chiusa mentre il difetto tornava.
const promesse = SEZIONI_DATATE.map((m) => ({
  titolo: m[1].slice(0, 45),
  data: m[2].match(/<!-- changelog: si · (\d{4}-\d{2}-\d{2})/)?.[1],
})).filter((s) => s.data);
const nonMantenute = promesse.filter((s) => !changelog.includes(`date: "${s.data}"`));
check(
  nonMantenute.length === 0,
  `ogni consegna dichiarata «si» ha la sua voce nel changelog (mancanti: ${nonMantenute.map((s) => `${s.titolo} → ${s.data}`).join(" | ") || "nessuna"})`,
);
// ── E il changelog deve poter OSPITARE una consegna senza numero ────────────
// Il campo `version` e' stato reso facoltativo il 4/8. Se qualcuno lo rendesse
// di nuovo obbligatorio, le consegne senza numero tornerebbero senza posto e
// questo intero meccanismo diventerebbe una decorazione.
check(
  /version\?: string/.test(changelog) && changelog.includes("latestNumbered"),
  "il changelog ospita le consegne senza numero, e la pagina sa qual è l'ultima numerata",
);

// La coda di STATO.html: si isola la SEZIONE, non il file intero. Cercare la
// frase ovunque pescherebbe le note di release che la nominano per dire che e'
// CHIUSA — cioe' il gate leggerebbe una chiusura e la scriverebbe come apertura.
const codaStato = stato.slice(
  stato.indexOf("Cosa posso fare autonomamente"),
  stato.indexOf("Aperto, ma non mio"),
);
// ⚠️ DUE SEZIONI, NON UNA (4/8) — ed è il buco da cui sono passate sei promesse.
// Questo controllo isolava solo `autonomous`. Ma la pagina pubblica ha ANCHE un
// elenco `planned`, ed è lì che vivevano «app negli store», «modifica in tempo
// reale», «ricompense che si sentono» e altre tre: promesse **vive su
// www.immaginia.com** che nessuna coda conosceva, perché il gate non guardava
// dove stavano. Marco l'ha detto in una riga — «manca qualcosa» — e mancava.
//
// Il difetto non era il contenuto ma la MIRA: un gate vede solo dove lo si
// punta, ed è la stessa lezione già scritta in CLAUDE.md per l'audit SEO, che
// leggeva la sitemap e quindi non guardava `/video`.
const sezionePubblica = (da, a) => {
  const i = publicPage.indexOf(da);
  if (i < 0) return "";
  const j = publicPage.indexOf(a, i);
  return publicPage.slice(i, j < 0 ? publicPage.length : j);
};
const codaPubblica =
  sezionePubblica("const autonomous = [", "const active = [") +
  sezionePubblica("const planned = [", "\nconst ");
check(
  codaStato.length > 200 && codaPubblica.length > 200,
  "le due code si trovano ancora al loro posto (sezione isolata, non file intero)",
);
for (const voce of CODA_CANONICA) {
  check(
    codaStato.includes(voce.stato),
    `coda: «${voce.nome}» e' in docs/STATO.html`,
  );
  // `pubblica: null` = voce interna, dichiarata fuori dalla pagina pubblica.
  // Si controlla lo stesso, ma al contrario: che NON ci sia finita per sbaglio
  // con la sua frase di STATO.html.
  if (voce.pubblica === null) {
    check(
      !codaPubblica.includes(voce.stato),
      `coda: «${voce.nome}» resta fuori dalla pagina pubblica, come dichiarato`,
    );
  } else {
    check(
      codaPubblica.includes(voce.pubblica),
      `coda: «${voce.nome}» e' sulla roadmap pubblica`,
    );
  }
}
// AL CONTRARIO. Ogni riga qui e' un lavoro CONSEGNATO: se ricompare in una coda,
// quella coda sta promettendo il passato. La frase e' scelta corta e propria
// della voce — non una parola comune che apparirebbe per caso.
const CHIUSE = [
  // chiusa il 15/9 con la verifica dal vivo (incarico 7): il pannello Scarica fotografato in tutti
  // gli stati su build di produzione — le cinque gemme sono i cinque PRO dello schema di Marco del 7/9,
  // i gratis (Salva impostazioni, Seleziona pagine con miniature) sono gratis. Sospetto confermato.
  { nome: "pannello scarica scelte residue (297)", frase: "Pannello Scarica V2: le quattro scelte residue" },
  // chiuse l'11/9: la 298 col pulsante Segnala sui messaggi (220 fusa davvero dopo l'errore del changelog 13), la 278 col lettore musica (237 fusa, PR #62)
  { nome: "segnalare alla moderazione i messaggi (298)", frase: "Segnalare alla moderazione i messaggi" },
  { nome: "musica riga viva e barra di progresso (278)", frase: "onda animata" },

  // chiuse il 10/9 (ordine di Marco): la 200 era stata eseguita il 7/9 (870fe6215) e corretta tre volte; la 304 era chiusa dal 9/9 (gate autorizzato, dc96922c2)
  { nome: "note e cronologia nella barra delle pagine (303)", frase: "note e cronologia nella barra" },
  { nome: "data inglese della roadmap indietro (304)", frase: "data inglese della roadmap indietro" },
  { nome: "vettoriale AI (60)", frase: "Vettoriale AI, e da immagine a vettoriale" },
  { nome: "contatti crea-cerca (36)", frase: "Contatti fra chi crea e chi cerca" },
  { nome: "intestazione aiuto (201)", frase: "L’intestazione del pannello d’aiuto non segue il tema" },
  { nome: "pannello Scarica (290)", frase: "Pannello Scarica con le opzioni vere" },
  // ── 6/9 (2): tre voci con criterio oggettivo VERDE su main dopo le
  // fusioni -BIS (riflusso, traduzione immagini, AI canvas).
  { nome: "riflusso formato (6/9)", frase: "Riflusso intelligente del formato" },
  { nome: "traduzione immagini (6/9)", frase: "Traduzione completa delle immagini" },
  { nome: "ai canvas (6/9)", frase: "AI canvas" },

  // ── 6/9: tre voci con criterio oggettivo VERDE e codice in main —
  // chiuse dopo la misura del Cantiere sul giro 300-327.
  { nome: "ocr riconosce il font (6/9)", frase: "OCR riconosce anche il font originale" },
  { nome: "pennello con intento (6/9)", frase: "Il pennello dice cosa vuole, non solo dove" },
  { nome: "memories raccolte private (6/9)", frase: "modello-raccolte.ts è montato in memories/page.tsx" },

  // ── 5/9: la 144 era fatta per intero, la tavola PRESE la teneva aperta
  // per inerzia — segnale del 183, chiusa da ZCode con verifica sui file.
  { nome: "sei difetti editor (5/9)", frase: "Sei difetti di navigazione e scrittura" },

  // ── 5/9: tre voci vive su main che il registro diceva non iniziate —
  // censite sul ponte da Claude Code, verificate e chiuse da ZCode.
  { nome: "tabelle professionali (5/9)", frase: "Tabelle professionali" },
  { nome: "importare un audio (5/9)", frase: "Importare un audio" },
  { nome: "dal progetto al template (5/9)", frase: "Trasformare un tuo progetto in un modello per tutti" },

  // ── 4/9: il cestino (79) era tutto su main dal 7-8/8, con prova a fuoco
  // del 28/8 sul ramo Neon.ricevuta nella riga d'indice; resta CRON_SECRET a Marco.
  { nome: "cestino 60 giorni (4/9)", frase: "PROVA A FUOCO del 28/8 sul ramo Neon" },

  // ── 4/9: quattro consegne degli incarichi del box Linux, verificate e fuse
  // da ZCode (98, 82, 97, 86) — ricevute complete nelle righe d'indice di ROADMAP.
  { nome: "hero coppia desktop telefono (4/9)", frase: "coppia desktop+mobile collegata" },
  { nome: "dashboard primo carico scarica al clic (4/9)", frase: "La dashboard pesa il doppio" },
  { nome: "marketing sempre chiaro strada b (4/9)", frase: "La carta delle pagine pubbliche resta chiara anche di notte" },
  { nome: "composizioni peso ombra bordo (4/9)", frase: "Composizioni di testo a più livelli: mini-loghi e titoli composti" },

  // ── 29/8: 191 (miniature, causa SVG del seed originale) e 219 (PR chiuse,
  // riverificate con gh) — consegna della gemella, verifica ZCode.
  { nome: "miniature dei template rotte (29/8)", frase: "Le miniature dei template non si vedono" },
  // ── 29/8: 252 (Media tre schede) e 253 (tooltip Presenta/Condividi),
  // consegnate dalla gemella e verificate da ZCode prima della fusione.
  { nome: "media solo foto video musica (29/8)", frase: "tre sole schede" },
  { nome: "tooltip presenta e condividi (29/8)", frase: "tooltip nativo" },
  // 29/8, igiene del registro (PROMPT 3 di Marco): la voce è CONSEGNATA E ONLINE — la frase «Apri nell'editor: le note portano i dettagli della generazione» non deve più comparire nelle liste aperte.
  { voce: 242, nome: "apri nell'editor con la ricetta", frase: "Apri nell'editor: le note portano i dettagli della generazione" },
  // 29/8, igiene del registro (PROMPT 3 di Marco): la voce è CONSEGNATA E ONLINE — la frase «Stili di testo: da 23 a centinaia, navigabili» non deve più comparire nelle liste aperte.
  { voce: 244, nome: "stili di testo a centinaia", frase: "Stili di testo: da 23 a centinaia, navigabili" },
  // 29/8, igiene del registro (PROMPT 3 di Marco): la voce è CONSEGNATA E ONLINE — la frase «Gli stili si governano da Admin» non deve più comparire nelle liste aperte.
  { voce: 245, nome: "stili governati da admin", frase: "Gli stili si governano da Admin" },
  // 29/8, igiene del registro (PROMPT 3 di Marco): la voce è CONSEGNATA E ONLINE — la frase «Link personalizzato: il codice lo sceglie chi paga» non deve più comparire nelle liste aperte.
  { voce: 247, nome: "link personalizzato paganti", frase: "Link personalizzato: il codice lo sceglie chi paga" },
  // 29/8, igiene del registro (PROMPT 3 di Marco): la voce è CONSEGNATA E ONLINE — la frase «Analisi delle condivisioni: visite uniche, totali ed esportazione» non deve più comparire nelle liste aperte.
  { voce: 249, nome: "analisi delle condivisioni", frase: "Analisi delle condivisioni: visite uniche, totali ed esportazione" },
  // ── 26/8: la 137, ricontrollata a freddo e chiusa. La ricevuta canonica la
  // porta la build stessa (`onlineReceipt()`), Admin e piede del sito leggono
  // quella sorgente sola, e le prove coprono i tre scenari: checkout uguale al
  // deploy, checkout avanti, ricevuta assente. La home resta senza riga per
  // decisione di Marco: e' una pagina pubblicitaria e ha un piede suo.
  // ⚠️ La frase non e' il TITOLO, che sopravvive barrato in STATO.html: e' la
  // promessa, che li' e' stata tolta. Ripetere il titolo renderebbe questo
  // controllo rosso per costruzione.
  { nome: "versione online e ultimo aggiornamento (26/8)", frase: "devono comparire numero, commit breve" },
  // ── 26/8: la 233, chiusa nel pomeriggio — l'export psql di Marco ha
  // portato le cinque tele vere, e i modelli sono entrati in BUILTIN_TEMPLATES
  // con gli UUID di produzione (stesso id: la semina trova la riga presente
  // invece di creare un doppione, gli indirizzi non si muovono). Miniature
  // rese nell'editor vero, e la semina ora ripara la miniatura SVG di una
  // riga gia' presente con la guardia doppia — senza, il buco in produzione
  // restava. Lavoro di catalogo: nessuna promessa pubblica da spegnere.
  { nome: "i cinque modelli nel catalogo (26/8)", frase: "i cinque modelli nati nel database entrano nel catalogo" },
  // ── 26/8: la 235, aperta e chiusa nello stesso giro — la scheda del piano
  // su /account non nominava «ultra»: chi paga il piano piu' alto leggeva
  // «Piano Pro». Ora la scheda legge il piano pagante dalla stessa risposta
  // della barra delle quote (una fonte sola, principio del 24/8), con la
  // prova vista rossa prima della cura. Mai stata in coda: la frase e' il
  // titolo della voce, nessuna promessa pubblica da spegnere.
  { nome: "chi ha Ultra leggeva «Pro» (26/8)", frase: "chi ha Ultra si vedeva scritto «Pro»" },
  // ── 26/8: la 232, aperta e chiusa nello stesso giro — la riparazione
  // delle miniature scriveva nel database ma /modelli non cambiava: la
  // rotta delle anteprime legge da una cache di un'ora che nessuno buttava
  // alla scrittura. Ora il tag vive in un posto solo e chi scrive lo
  // invalida, senza che un guasto dell'invalidazione neghi una scrittura
  // confermata. Lavoro di manutenzione: nessuna promessa pubblica.
  { nome: "la cache che nascondeva le riparazioni (26/8)", frase: "la cache che nascondeva le riparazioni delle miniature" },
  // ── 26/8: la 231, aperta e chiusa nello stesso giro — i quattro errori del
  // giorno (screenshot EACCES che ferma lo staging, conferma rifiutata senza
  // mostrare il ricevuto, SIGSEGV a swap piena scambiato per un rosso del
  // codice, attesa silenziosa spenta dal guardiano) diventano cancelli, ognuno
  // con la prova rossa vista prima della cura. Lavoro interno: nessuna
  // promessa pubblica da spegnere, la frase e' la diagnosi del giorno.
  { nome: "i quattro errori diventano cancelli (26/8)", frase: "tre corse fermate in un giorno da errori evitabili" },
  // ── 26/8: la 106, chiusa dalla prova dal vivo di Marco sul sito vero — la
  // generazione funziona in tutti i formati (6–13 s, punta a ~40), quindi il
  // muro dei 60 s e' davvero caduto (197 confermata in produzione) e il token
  // autentica. Margine annotato nella voce: la cura molla a 50 s cronometrati.
  // (Riaperta il 13/8 proprio perche' in produzione i preset non quadrati
  // tornavano 1024x1024: quella storia resta scritta nella voce.)
  { nome: "proporzioni native, provate dal vivo (26/8)", frase: "generi davvero i cinque preset" },
  // ── 26/8: la 229, aperta e chiusa nello stesso giro — la foto cancellata
  // che tornava da sola: elimina perso per strada, storia riletta da cursore
  // 0 che rimaterializzava. Cura: riconciliazione (collabCursore) + sanatura.
  // SECONDA META', stesso giorno: il sondaggio era cieco alla pagina (copie
  // sulla pagina nuova, sanatura che uccideva la pagina 1, operazioni false a
  // ogni cambio pagina). Cura: la pagina dentro la chiave delle operazioni,
  // fotografia rifatta al cambio, pendenti per le altre pagine. Una radice,
  // una voce: niente 230.
  { nome: "la foto cancellata che tornava (26/8)", frase: "ricompariva da sola alla riapertura" },
  // ── 26/8: la 227, aperta e chiusa nello stesso giro — i tre modelli
  // ristorazione erano scritti in templates-seed.json, che nessuno legge.
  { nome: "i modelli ristorazione nel catalogo vero (26/8)", frase: "finivano in un file che non legge nessuno" },
  // ── 26/8: le quattro voci del collaudo del 25/8, chiuse con prove viste
  // rosse prima della cura (222 apertura che non ridisegnava; 223 eco del
  // sondaggio che uccideva i Pattern; 224 velo sulla cella; 225 scelta
  // multipla dai Livelli).
  { nome: "trame del testo che non si vedevano (26/8)", frase: "Le trame del testo non si vedono, e al rientro sparisce il lavoro" },
  { nome: "collage: le foto che sparivano (26/8)", frase: "Nel collage fotografico le foto compaiono e poi spariscono" },
  { nome: "collage: dove finisce la foto (26/8)", frase: "Trascinando una foto nel collage non si vede dove finira'" },
  { nome: "livelli: la scelta multipla (26/8)", frase: "Dal pannello Livelli non si possono scegliere piu' elementi" },
  // ── 23/8, lo scrivano: sei voci chiuse contro il CODICE, non contro le carte.
  // Cinque erano gia' chiuse da giorni e nessuno aveva aggiornato la riga.
  { nome: "il muro dei 60 secondi della generazione (23/8)", frase: "La generazione non arriva mai in tempo" },
  { nome: "il contrasto notturno a 1,08, trovato (23/8)", frase: "Il contrasto notturno a 1,08 non e' stato trovato" },
  { nome: "la trama sulla tela vera, misurata (22/8)", frase: "Nessuno misura la trama sulla tela vera" },
  { nome: "le nove voci di debito gia' corrette (23/8)", frase: "Nove voci di debito gia' corrette da togliere" },
  { nome: "le trame senza anteprima (22/8)", frase: "Le trame non mostrano la loro anteprima" },
  { nome: "gli effetti del testo che non si toglievano (20/8)", frase: "Gli effetti del testo non si tolgono" },
  { nome: "il SIGSEGV che fermava le prove unitarie (20/8)", frase: "Le prove unitarie si fermano con un SIGSEGV" },
  { nome: "la miniatura si controlla dove si scrive (20/8)", frase: "miniatura si controlla solo dove si legge" },
  { nome: "la cornice che non si rimpicciolisce (20/8)", frase: "cornice inserita non si rimpicciolisce" },
  { nome: "Home esplicita e uscita sicura dall'editor (14/8)", frase: "Home esplicita e uscita sicura dall editor" },
  { nome: "clic e zoom sull'immagine generata (13/8)", frase: "Clic e zoom sull immagine generata" },
  { nome: "critica pubblica con notifica (13/8)", frase: "Chiedo una critica&raquo; sulla pagina pubblica" },
  { nome: "primo articolo con copertina pubblicato (13/8)", frase: "Il primo articolo con la copertina va pubblicato" },
  { nome: "Progetti non duplica Home (13/8)", frase: "Progetti smette di duplicare il link di Home" },
  { nome: "copy Immaginia su sign-in (13/8)", frase: "La pagina di accesso parla con la voce di Immaginia" },
  { nome: "compositore singola occorrenza (12/8)", frase: "Completare il compositore fino alla singola occorrenza" },
  { nome: "visibilita' sugli LLM (7/8)", frase: "sugli LLM ha una voce propria" },
  { nome: "prove agganciate a parole tradotte (7/8)", frase: "si agganciano a parole tradotte" },
  { nome: "retry non duplicano (7/8)", frase: "retry di un assistente non devono creare progetti doppi" },
  { nome: "le immagini generate restano tue (7/8)", frase: "Le immagini generate restano tue" },
  { nome: "stato di elaborazione sulle immagini (7/8)", frase: "Stato di elaborazione sulle immagini" },
  { nome: "un ticket avvisa per mail (7/8)", frase: "Un ticket avvisa per mail" },
  { nome: "assegnare Pro o Ultra dal pannello (6/8)", frase: "admin assegna Pro o Ultra a un utente" },
  { nome: "editoriale completo e RTL/CJK (rel. 100)", frase: "Editoriale completo</b> en/it/pt/ru" },
  { nome: "casella «per il tuo brand» (rel. 63)", frase: "non si ricorda" },
  { nome: "blog scrivibile dal pannello (rel. 57)", frase: "blog scrivibile dal pannello" },
  { nome: "sottotitoli automatici (26/7)", frase: "sottotitoli automatici (Whisper)" },
  { nome: "velocita' delle clip (rel. 63)", frase: "clip a velocita' variabile da fare" },
  { nome: "export GIF (rel. 55)", frase: "Export animato in GIF" },
  { nome: "selezione CAD (rel. 74)", frase: "convenzione dei CAD" },
  { nome: "matitina di «Da spuntare» (rel. 78)", frase: "matitina per correggere una riga" },
  { nome: "tetto sul peso dell'editor (rel. 75)", frase: "tetto sul peso dell'editor" },
  { nome: "QR e grafici torta/linea (rel. 84)", frase: "il QR, e i grafici a torta" },
  { nome: "azioni di moderazione vere (rel. 85)", frase: "Azioni di moderazione vere" },
  { nome: "MCP moderazione (rel. 87)", frase: "moderare i contenuti" },
  { nome: "MCP utenti (rel. 87)", frase: "modificarne i dati, mandare avvisi" },
  { nome: "calibrazione MUSA V2 (rel. 88)", frase: "Calibrazione di MUSA V2" },
  { nome: "briciole di pane (rel. 92)", frase: "riciole di pane su tutte le pagine" },
  { nome: "pagina dei traguardi (rel. 93)", frase: "Pagina profilo dei traguardi" },
  { nome: "voto sulla roadmap (rel. 95)", frase: "Voto e moderazione della roadmap" },
  { nome: "modelli per abbonati (2/8)", frase: "odelli riservati agli abbonati" },
  // ── 2/8, le quattro voci chiuse dopo l'audit ──────────────────────────────
  { nome: "diagrammi dal testo (2/8)", frase: "Diagrammi di flusso dal testo" },
  { nome: "hero: zone sicure (2/8)", frase: "zone sicure, punto focale" },
  { nome: "hero: anteprima responsive (2/8)", frase: "anteprima responsive e confronto" },
  { nome: "hero: export SEO (2/8)", frase: "esportazione WebP/ZIP con i campi SEO" },
  // ── 3/8 ──────────────────────────────────────────────────────────────────
  // Collegate davvero: quattro tipi, la durata col numero vero, l'anteprima che
  // compone due clip, la timeline che accavalla le barre e `xfade` nell'export.
  // Se questa frase ricompare in una coda, quella coda promette il 3 agosto.
  { nome: "transizioni video (3/8)", frase: "transizioni fra una clip" },
  // ── 3/8, chiuse in blocco su richiesta di Marco ──────────────────────────
  { nome: "analytics sotto l'avatar (3/8)", frase: "Analytics nel menu del tuo avatar" },
  { nome: "come si aggiungono gli elementi (3/8)", frase: "ocumentare come si aggiunge un elemento" },
  { nome: "Google Analytics (3/8)", frase: "Google Analytics" },
  // ── 4/8, le due voci consegnate oggi ────────────────────────────────────
  // La copertina esiste: campo dell'articolo, miniatura nell'indice e rotta
  // `og-image` che garantisce 1200×630. Se questa frase ricompare in una coda,
  // quella coda promette una cosa che c'è dal 4 agosto.
  { nome: "copertina dell'articolo (4/8)", frase: "immagine di copertina agli articoli" },
  // Il changelog ospita le consegne senza numero, e un controllo derivato dalle
  // sezioni datate pretende che ognuna dichiari se viene annunciata.
  { nome: "changelog senza numero (4/8)", frase: "esce senza un numero di versione" },
  // 5/8: il listino non vende piu' cio' che e' gia' gratis. Se questa frase
  // ricompare in una coda, quella coda promette un lavoro fatto il 5 agosto.
  { nome: "il listino non vende piu' il gia' gratis (5/8)", frase: "esportazione senza filigrana e la generazione di immagini senza tetto giornaliero" },
  // ── 5/8: le due voci di menu spostate sotto l'avatar (51 e 52) ───────────
  // Se una di queste frasi ricompare in una coda, quella coda promette un
  // lavoro fatto il 5 agosto. Le voci erano `pubblica: null` — spostare una
  // voce di menu non e' una notizia per chi usa Immaginia — quindi qui basta
  // sorvegliare `docs/STATO.html`.
  // ── 24/8: le sette voci dell'editor consegnate e pubblicate (fino a b57d0b37).
  // Le prime cinque sono sulla pagina pubblica; le ultime due sono interne
  // (pubblica null) e si sorvegliano qui per nome tecnico.
  { nome: "condividere su WhatsApp (24/8)", frase: "Condividere il progetto su WhatsApp col link" },
  { nome: "QR del progetto nel Condividi (24/8)", frase: "Un QR del progetto, da inquadrare per aprirlo" },
  { nome: "etichette dei livelli (24/8)", frase: "Ogni livello del pannello mostra la sua etichetta" },
  { nome: "raggruppare dal pannello dei livelli (24/8)", frase: "Raggruppare gli oggetti direttamente dal pannello dei livelli" },
  { nome: "icona del salvataggio (24/8)", frase: "Il salvataggio si vede da un'icona: salvato, in corso, non salvato" },
  { nome: "segnaposto nelle cornici vuote (24/8)", frase: "dice qui va una foto" },
  { nome: "animazioni oggetto e gruppo (29/8)", frase: "Animazioni oggetto e gruppo, modello Polotno" },
  { nome: "export psd con livelli (29/8)", frase: "Export PSD con livelli" },
  { nome: "traccia del salvataggio fallito (24/8)", frase: "senza traccia leggibile" },
  // ── 26/8, tre voci chiuse da ZCode.
  { nome: "ruoli di testo su fondo scuro (26/8)", frase: "text-su-palcoscenico" },
  { nome: "veli col nome in prestito (26/8)", frase: "bg-primary-foreground/" },
  { nome: "chiave MCP senza amministratore (26/8)", frase: "senza essere amministratore" },
  // ── 26/8, ZCode: tre voci brevi chiuse.
  { nome: "limiti veri sulla pagina di confronto (26/8)", frase: "scrivi i limiti giornalieri" },
  { nome: "lavoro automatico a vuoto (26/8)", frase: "gira a vuoto ogni cinque minuti" },
  { nome: "due pull request dimenticate (26/8)", frase: "due pull request in bozza dimenticate" },
  { nome: "«Impostazioni» sotto l'avatar (5/8)", frase: "Impostazioni nel menu dell'avatar" },
  { nome: "«Premi» sotto l'avatar (5/8)", frase: "Premi nel menu dell'avatar" },
];
for (const voce of CHIUSE) {
  check(
    !codaStato.includes(voce.frase) && !codaPubblica.includes(voce.frase),
    `coda: «${voce.nome}» NON e' piu' promessa da nessuna delle due`,
  );
}

// ── ⚠️ IL GATE GUARDAVA UN TERZO DELLA PAGINA (2/8, audit integrale) ────────
// `codaPubblica` si ferma a `const active = [`. Quindi «Consolidamento in
// corso» (`active`) e «Nuovi requisiti registrati» (`planned`) — due sezioni
// intere della roadmap pubblica — non erano guardate da NESSUN controllo, pur
// avendo sopra un commento che dice «queste frasi non possono ricomparire».
//
// COSTO DEL SILENZIO, misurato: dalla release 95 (2/8) la pagina diceva in
// cima che le richieste **si votano** e duecento righe piu' sotto che il voto
// era il passo successivo. Le due frasi erano vive INSIEME su
// www.immaginia.com. Nessun rosso: il gate non guardava li'.
//
// Non e' una lista nuova da tenere allineata: sono le STESSE voci di CHIUSE,
// con in piu' le parole che usa la pagina pubblica quando differiscono —
// li' il linguaggio e' per chi legge, non per chi sviluppa, quindi la frase
// tecnica non combacia mai.
const attivePubbliche = publicPage.slice(
  publicPage.indexOf("const active = ["),
  publicPage.indexOf("const planned = ["),
);
const pianificatePubbliche = publicPage.slice(
  publicPage.indexOf("const planned = ["),
  publicPage.indexOf("export const metadata"),
);
check(
  attivePubbliche.length > 200 && pianificatePubbliche.length > 200,
  "le altre due sezioni pubbliche (attive, pianificate) si trovano al loro posto",
);
// ⚠️ LA FRASE NON VA RIPETUTA NEL COMMENTO CHE SPIEGA PERCHE' E' STATA TOLTA.
// Queste porzioni comprendono i commenti del sorgente, quindi un commento che
// cita la promessa per dire che e' morta la farebbe risorgere agli occhi del
// controllo. Sbagliato una volta il 27/7 con il `data-testid` del menu schede.
const CHIUSE_PUBBLICHE = [
  { nome: "contatti crea-cerca (36)", frase: "Contatti fra chi crea e chi cerca" },
  { nome: "versione online, consegnata (26/8)", frase: "Versione online e ultimo aggiornamento" },
  { nome: "formati nativi, consegnati (26/8)", frase: "Formati nativi verificati" },
  { nome: "critica dalla pagina pubblica (voce 45)", frase: "hiedere una critica dalla pagina pubblica" },
  { nome: "editoriale completo e RTL/CJK (rel. 100)", frase: "Editoriale completo delle quattro homepage" },
  { nome: "voto sulla roadmap (rel. 95)", frase: "voto e regole di moderazione" },
  { nome: "pagina dei traguardi (rel. 93)", frase: "pagina dei traguardi arriver" },
  { nome: "briciole di pane (rel. 92)", frase: "percorso in cima alle pagine arriver" },
];
for (const voce of [...CHIUSE, ...CHIUSE_PUBBLICHE]) {
  check(
    !attivePubbliche.includes(voce.frase) &&
      !pianificatePubbliche.includes(voce.frase),
    `pubblica: «${voce.nome}» non torna fra le attive o le pianificate`,
  );
}
// LA DATA. Era ferma al 30 luglio mentre ROADMAP.md diceva 31: la versione e'
// una costante controllata, la data accanto era testo libero che nessuno
// guardava. Si deriva dal file invece di essere ripetuta a mano.
const dataRoadmap = roadmap.match(/Aggiornata: \*\*(\d+ \w+ \d{4})\*\*/)?.[1];
check(
  Boolean(dataRoadmap) && stato.includes(`aggiornata ${dataRoadmap}`),
  `docs/STATO.html porta la data di ROADMAP.md (${dataRoadmap})`,
);
// LA DATA INGLESE (voce 304, autorizzata da Marco il 9/9). contenuti.ts
// dichiara dataAggiornamento in inglese: deve essere la TRADUZIONE della
// data canonica — il mese italiano si converte, il numero resta. Prima di
// questo controllo la stringa poteva invecchiare da sola, come accaduto
// l'8/9 (diceva 7 per un giorno intero dopo la fusione).
const MESI_EN = {
  gennaio: "January", febbraio: "February", marzo: "March", aprile: "April",
  maggio: "May", giugno: "June", luglio: "July", agosto: "August",
  settembre: "September", ottobre: "October", novembre: "November",
  dicembre: "December",
};
const partiData = (dataRoadmap ?? "").split(" ");
const dataAttesaEn = partiData.length === 3
  ? `${partiData[0]} ${MESI_EN[partiData[1]] ?? partiData[1]} ${partiData[2]}`
  : "";
const contenutiTs = read("src/app/(marketing)/roadmap/contenuti.ts");
const dataEnContenuti = contenutiTs.match(/dataAggiornamento: "([^"]+)"/)?.[1];
check(
  Boolean(dataAttesaEn) && dataEnContenuti === dataAttesaEn,
  `la data inglese della roadmap segue la canonica (${dataEnContenuti ?? "assente"} — attesa: ${dataAttesaEn || "niente"})`,
);
// IL DOCUMENTO PER GLI ASSISTENTI ESTERNI porta la versione corrente. Era una
// riga libera, proprio nel file che esiste perche' un assistente non riproponga
// il fatto: se resta indietro fa esattamente il danno che deve impedire.
check(
  chatgpt.includes(`Versione corrente della roadmap: ${version}`),
  `docs/CONDIVIDERE-CON-CHATGPT.md porta la versione ${version}`,
);
// LA CODA STA IN CIMA, come il file dichiara alla riga 29. Per sedici release
// non c'era: l'unico elenco vivo stava dentro le note della release 49, a
// duemilaottocento righe di distanza. Si controlla la POSIZIONE, non l'esistenza.
check(
  roadmap.includes("## 🧭 CODA CORRENTE") &&
    roadmap.indexOf("## 🧭 CODA CORRENTE") < roadmap.indexOf("## ✅ RELEASE"),
  "ROADMAP.md ha la coda corrente IN CIMA, prima delle note di release",
);
// La voce 2i e' chiusa dalla rel. 55: non puo' restare 🟡, che per la legenda
// di questo progetto conta come ROSSO.
check(
  !roadmap.includes("## 🟡 2i") && roadmap.includes("## ✅ 2i"),
  "la voce 2i non si dichiara piu' aperta: l'ha chiusa la release 55",
);

// ── Release 83 (31/7) — bozze ai ticket (voce 19) e PR (voce 22) ───────────
// ⚠️ IL CONFINE CHE FA UN DANNO IRREVERSIBILE: una bozza che raggiunge il
// cliente. Un messaggio partito a nome nostro non si richiama, e il difetto non
// darebbe nessun errore — la persona lo legge nel suo thread e nessuno sa che
// non l'aveva approvato nessuno.
const rottaTicket = read("src/app/api/[[...route]]/tickets.ts");
check(
  /COALESCE\("bozza", false\) = false/.test(rottaTicket),
  "il thread del cliente filtra le bozze, in SQL",
);
// IL CONTRARIO: nel pannello di chi approva le bozze SI VEDONO, o sarebbero
// risposte preparate e perse.
check(
  read("src/lib/server/ticket-bozze.ts").includes('COALESCE("bozza", false) AS "bozza"') &&
    read("src/app/admin/tickets/page.tsx").includes("admin-bozza-approva"),
  "il pannello mostra le bozze e ha i pulsanti per deciderle",
);
// NON ESISTE UN MODO DI MANDARE. Se qualcuno aggiungesse una rotta o un ambito
// che invia, questa riga diventa rossa.
check(
  !/"\/tickets\/:id\/(invia|send|rispondi)"/.test(read("src/app/api/[[...route]]/mcp.ts")) &&
    !/tickets:(send|reply|invia)/.test(read("src/lib/api-token.ts")),
  "non esiste ne' una rotta ne' un permesso che invii una risposta",
);
// APPROVARE TOGLIE IL FLAG, non copia: copiando si perderebbe chi l'ha
// preparata, e fra sei mesi non si saprebbe chi ha detto cosa a un cliente.
// Le query stanno in `lib/server/ticket-bozze.ts`, non nella rotta: `admin.ts`
// era esattamente al suo tetto di righe e qualunque rotta nuova lo sfondava.
check(
  read("src/lib/server/ticket-bozze.ts").includes('SET "bozza" = false, "createdAt" =') &&
    read("src/app/api/[[...route]]/admin.ts").includes("decidiBozza(id, azione,"),
  "approvare promuove la riga e ne aggiorna la data, invece di duplicarla",
);
// LA COLONNA NASCE `false`: se nascesse `true`, ogni risposta gia' letta dai
// clienti sparirebbe dai thread in un colpo solo.
check(
  read("src/lib/server/admin-migrations.ts").includes('"bozza" boolean NOT NULL DEFAULT false') &&
    read("src/lib/server/admin-migrations.ts").includes('"ticket_message.bozza"'),
  "la migrazione delle bozze e' idempotente, sicura e verificabile dopo il deploy",
);
// VOCE 22: il permesso sui workflow NON si da', o l'assistente potrebbe
// disattivare i controlli che dovrebbero bocciarlo.
check(
  chatgpt.includes("Workflows`: nessuno") && chatgpt.includes("Su `main` non si scrive mai"),
  "la via del codice via PR e' documentata, workflow esclusi",
);
check(
  roadmap.includes("RELEASE 2026.07.31-83") &&
    changelog.includes("2026.07.31-83") &&
    continua.includes("2026.07.31-83") &&
    publicPage.includes("preparare una risposta, ma non mandarla"),
  "la release 83 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 86 (1/8) — un account limitato sa di esserlo ───────────────────
// ⚠️ IL DIFETTO CHE QUESTO BLOCCO TIENE CHIUSO. La rel. 85 ha fatto la parte
// difficile — 403 `account-limitato` PRIMA della scrittura, su due rotte — e
// nessuno dei due chiamanti lo leggeva: chi era stato limitato riceveva il
// messaggio di un GUASTO («non e' stato possibile»), quindi concludeva che il
// sito fosse rotto e riprovava, invece di scrivere a Supporto. Un blocco che
// non si spiega manda al supporto la segnalazione sbagliata.
const usePublish = read("src/features/projects/api/use-publish-design.ts");
const commentiApi = read("src/features/social/comments.ts");
const commentiUi = read("src/features/social/comments-section.tsx");
check(
  /account-limitato[\s\S]{0,80}social\.limited/.test(usePublish),
  "pubblicare da limitato mostra il messaggio giusto, non «Pubblicazione non riuscita»",
);
// ⚠️ SI GUARDA IL CORPO, NON SOLO IL NUMERO: su questa rotta 403 vuol dire
// ANCHE «bloccato dall'autore del design». Leggere lo stato e concludere il
// motivo sbagliato e' l'errore del proxy immagini (27/7), che era diventato
// verde controllando un rifiuto per un altro.
check(
  commentiApi.includes('body?.error === "account-limitato"') &&
    /status = 403/.test(commentiApi),
  "commentare da limitato distingue il 403 della moderazione dagli altri 403",
);
// ⚠️ SOLO LE RIGHE DI CODICE. Scritta ingenuamente, questa verifica bocciava il
// COMMENTO che spiega perche' non si manda a `/sign-in` — cioe' esattamente la
// spiegazione giusta accanto alla soluzione giusta. E' il sesto controllo di
// questo progetto che pesca i propri commenti, e il rimedio e' sempre lo stesso.
const soloCodiceJs = (testo) =>
  testo.replace(/^\s*\/\/.*$/gm, "").replace(/^\s*\*.*$/gm, "");
const ramoLimitato = soloCodiceJs(commentiUi).match(
  /status === 403\)\s*\{[\s\S]{0,300}?\n\s*\}/,
)?.[0];
check(
  Boolean(ramoLimitato) &&
    ramoLimitato.includes("social.limited") &&
    !ramoLimitato.includes("sign-in"),
  "chi e' limitato NON viene mandato alla pagina di accesso: e' gia' dentro",
);
// LA FRASE ESISTE IN TUTTI E 32 I DIZIONARI, o `tsc` si rompe — ma qui si
// verifica anche che ITALIANO e INGLESE abbiano un testo PROPRIO e non il
// fallback: e' il messaggio che leggera' chi viene moderato.
check(
  read("src/lib/i18n/it.ts").includes('"social.limited": "Il tuo account'),
  "il messaggio esiste in italiano, non come fallback inglese",
);
check(
  read("src/lib/i18n/en.ts").includes('"social.limited": "Your account'),
  "e in inglese, che e' la fonte dei 32 dizionari",
);
// LA PROVA IN BROWSER, con la sua controprova. Senza il caso 500 la prova
// sarebbe verde anche se il messaggio «sei limitato» comparisse SEMPRE — cioe'
// accusando chi non lo e' ogni volta che il server cade.
const provaLimitato = read("e2e/smoke-account-limitato.mjs");
check(
  existsSync(resolve(root, "e2e/smoke-account-limitato.mjs")) &&
    pkg.includes("e2e/smoke-account-limitato.mjs"),
  "la prova dell'account limitato esiste ed e' in una suite che gira",
);
check(
  provaLimitato.includes("status: 500") && provaLimitato.includes("i due casi si distinguono"),
  "la prova ha la controprova: un guasto vero resta un guasto",
);
// IL MOTIVO E' UNA NOTA INTERNA. «like comprati» detto in faccia a qualcuno e'
// un'accusa: la nota serve allo storico e a chi rivedra' il caso.
check(
  provaLimitato.includes("resta interno: non finisce sullo schermo"),
  "una riga verifica che il motivo del moderatore NON compaia a chi e' stato limitato",
);
check(
  provaLimitato.includes("/editor/test123") && provaLimitato.includes("/d/d1"),
  "la prova apre tutte e due le superfici bloccate, non una sola",
);
check(
  roadmap.includes("RELEASE 2026.08.01-86") &&
    changelog.includes("2026.08.01-86") &&
    continua.includes("2026.08.01-86") &&
    publicPage.includes("adesso te lo diciamo"),
  "la release 86 e' registrata ovunque, roadmap pubblica compresa",
);
// ⚠️ I NUMERI DICHIARATI SONO NUMERI, NON ATMOSFERA. `docs/STATO.html` diceva
// «12 suite su 12» quando erano tredici — e le tredici sono diventate tali
// nella rel. 85 stessa, spostando `test:mcp-grafici` nel gruppo `editor`. Un
// conteggio sbagliato e' l'unico modo che ha chi legge per credere che una
// corsa abbia guardato tutto quando non l'ha fatto. Qui il numero si DERIVA.
const quanteSuite = (gruppiSuite.match(/"test:[^"]+"/g) ?? []).length;
check(
  stato.includes(`<b>${quanteSuite} suite su ${quanteSuite} verdi</b>`),
  `docs/STATO.html dichiara le suite che esistono davvero (${quanteSuite})`,
);

// ── Release 88 (1/8) — la calibrazione di MUSA V2 (voce 1) ─────────────────
// ⚠️ RIPRODUCIBILE O NON È UNA CALIBRAZIONE. Con `Math.random` o con l'orologio
// dentro, «calibrato» tornerebbe a significare «l'ho visto una volta», che è
// esattamente il difetto che questa voce esisteva per chiudere.
const musaSim = read("src/lib/musa-simulazione.ts").replace(/^\s*[/*].*$/gm, "");
// Si cerca la COSTANTE del generatore e non la parola «mulberry»: quella sta
// solo nei commenti, e i commenti qui sopra vengono tolti apposta. Sesta volta
// che un controllo di questo progetto rischia di pescare le proprie parole.
check(
  !/Math\.random|Date\.now|new Date\(/.test(musaSim) && musaSim.includes("0x6d2b79f5"),
  "la simulazione di MUSA V2 e' deterministica: nessun caso, nessun orologio",
);
// SI MISURA SU PIU' SEMI. Con un seme solo il verdetto si ribalta — misurato.
check(
  musaSim.includes("export const SEMI") && musaSim.includes("simulaSuPiuSemi"),
  "il verdetto non si fida di un seme solo",
);
// ⚠️ IL CONFRONTO È APPAIATO: si guarda il segno seme per seme, non la media.
// Con la regola di prima (guadagno > dispersione) una configurazione che vince
// su tutti e cinque i semi veniva dichiarata rumore: uno strumento incapace di
// raccomandare qualunque cosa.
check(
  musaSim.includes("qualitaPerSeme") && musaSim.includes("GUADAGNO_MINIMO"),
  "la calibrazione consiglia solo cio' che vince su OGNI seme, e non per niente",
);
// L'ASSUNZIONE SU `craft` È UN PARAMETRO, non una costante nascosta: la
// risposta della calibrazione dipende quasi tutta da lei.
check(
  musaSim.includes("correlazioneCraft") &&
    read("scripts/musa-calibrazione.mjs").includes("SENSIBILITA'"),
  "l'assunzione su `craft` e' esposta, e il rapporto ne mostra la sensibilita'",
);
check(
  pkg.includes('"musa:calibra"'),
  "la calibrazione si rilancia con un comando, non si ricorda a memoria",
);
// LO STORICO PER BRACCIO: il totale dice CHI ha vinto, non QUANDO.
check(
  read("src/lib/server/product-kpis.ts").includes("date_trunc('week', \"occurredAt\")") &&
    read("src/app/admin/admin-sections.tsx").includes('data-testid="ranking-storico"'),
  "il pannello confronta i tre bracci settimana per settimana, non solo in totale",
);
check(
  roadmap.includes("RELEASE 2026.08.01-88") &&
    changelog.includes("2026.08.01-88") &&
    continua.includes("2026.08.01-88") &&
    publicPage.includes("per ora non va cambiato"),
  "la release 88 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 87 (1/8) — l'assistente propone, Marco conferma (voci 20 e 21) ─
// ⚠️ IL CONFINE: non esiste nessuna via per cui un token applichi da solo.
// Gli ambiti si chiamano `propose` e non `write`, ed e' una promessa che deve
// restare vera nelle rotte: se un giorno comparisse `applicaModerazione` dentro
// `mcp.ts`, il nome direbbe una cosa e il codice un'altra.
const mcpProposte = read("src/app/api/[[...route]]/mcp.ts");
check(
  read("src/lib/api-token.ts").includes('"moderation:propose"') &&
    read("src/lib/api-token.ts").includes('"users:propose"') &&
    !/["'](users|moderation):(write|apply)["']/.test(read("src/lib/api-token.ts")),
  "gli ambiti nuovi dicono `propose`, e non esiste un `write` sugli utenti",
);
check(
  !/applicaModerazione|applicaProposta/.test(
    mcpProposte.replace(/^\s*\/\/.*$/gm, ""),
  ),
  "nessuna rotta MCP applica: le proposte le esegue solo il pannello",
);
// GLI INDIRIZZI NON ESCONO. Per decidere cosa proporre non serve una mail, e
// una mail che esce di li' e' uscita per sempre.
const elencoUtenti = mcpProposte.slice(
  mcpProposte.indexOf('.get("/users"'),
  mcpProposte.indexOf('"/moderazione/proposte"'),
);
check(
  elencoUtenti.length > 200 && !/"email"|birthdate/.test(elencoUtenti),
  "l'elenco MCP degli utenti non porta fuori gli indirizzi",
);
// ⚠️ IL LUCCHETTO. Senza, due clic mandano due volte la stessa mail — e nessuno
// dei due produce un errore.
const proposte = read("src/lib/server/proposte.ts");
check(
  proposte.includes(`WHERE "id" = \${id} AND "stato" = 'in_attesa'`) &&
    proposte.includes('RETURNING "id"'),
  "l'approvazione passa dallo stato: un avviso parte una volta sola",
);
check(
  !proposte.replace(/^\s*[/*].*$/gm, "").includes('"superuser"') &&
    proposte.includes(`COALESCE("role", '') <> 'superuser'`),
  "`superuser` non e' proponibile, e resta intoccabile anche in applicazione",
);
// LA PORTA, e la prova che la preme davvero.
check(
  read("src/app/api/[[...route]]/admin.ts").includes(
    "decidiProposta(id, decisione, chi, applicaProposta)",
  ),
  "il pannello e' l'unico posto da cui una proposta diventa vera",
);
check(
  existsSync(resolve(root, "e2e/smoke-proposte.mjs")) &&
    pkg.includes("smoke-proposte.mjs") &&
    read("e2e/smoke-proposte.mjs").includes("gia-decisa"),
  "la prova in browser preme i pulsanti e verifica anche il lucchetto",
);
check(
  roadmap.includes("RELEASE 2026.08.01-87") &&
    changelog.includes("2026.08.01-87") &&
    continua.includes("2026.08.01-87") &&
    publicPage.includes("non succede niente finché non le confermi tu"),
  "la release 87 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 85 (31/7) — le azioni di moderazione vere (voce 2) ─────────────
// ⚠️ IL CONFINE SCRITTO DA MARCO: «ogni azione dev'essere REVERSIBILE e
// lasciare scritto CHI l'ha presa». Sono la stessa cosa, se il registro si
// aggiunge invece di aggiornarsi — e se qualcuno un giorno ci mettesse una
// UPDATE per «semplificare», perderebbe tutte e due insieme, in silenzio.
const moderazione = read("src/lib/server/moderazione.ts");
check(
  !/UPDATE "moderation_action"/.test(moderazione) &&
    !/DELETE FROM "moderation_action"/.test(moderazione) &&
    moderazione.includes('INSERT INTO "moderation_action"'),
  "il registro della moderazione si aggiunge e non si tocca: reversibile e con un padre",
);
// IL BLOCCO STA SULLA STRADA, non nei pulsanti: chi apre le API a mano deve
// trovare la stessa porta chiusa. Due rotte, due controlli.
const rottaSocial = read("src/app/api/[[...route]]/social.ts");
check(
  (rottaSocial.match(/statoModerazione\(/g) ?? []).length === 2 &&
    rottaSocial.includes("account-limitato"),
  "pubblicare e commentare passano tutti e due dal controllo di moderazione",
);
// LA MIGRAZIONE NON TOCCA `user`. Sta in CLAUDE.md: il login non deve mai
// dipendere da una colonna appena aggiunta, e una moderazione che rompe
// l'accesso sarebbe un autogol completo.
check(
  read("src/lib/server/admin-migrations.ts").includes(
    'CREATE TABLE IF NOT EXISTS "moderation_action"',
  ) && read("src/lib/server/admin-migrations.ts").includes('"moderation_action",'),
  "la moderazione e' una tabella nuova, verificabile dopo il deploy",
);
// LA CONSOLE NON DICE PIU' UNA COSA FALSA. Prima dichiarava, nel prodotto e nel
// proprio commento, «nessun account viene bloccato da qui»: dal 31/7 non e' piu'
// vero, e una frase rimasta indietro e' una bugia scritta in pagina.
check(
  !read("src/app/admin/admin-abuse-console.tsx").includes(
    "Nessun account viene bloccato da qui",
  ),
  "la console non promette piu' di non poter fare niente",
);
check(
  read("e2e/test-abuse-console.mjs").includes('abuse-riabilita-u-farm'),
  "la prova in browser preme davvero «Limita» e «Riabilita»",
);
check(
  roadmap.includes("RELEASE 2026.07.31-85") &&
    changelog.includes("2026.07.31-85") &&
    continua.includes("2026.07.31-85") &&
    publicPage.includes("limitare davvero un account"),
  "la release 85 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 84 (31/7) — torta, linea e QR: la voce 18 chiusa ───────────────
// ⚠️ IL DIFETTO CHE NESSUNO VEDE: un QR che non si legge.
// Il quadrato c'e', sta nel posto giusto, e il telefono non lo prende. Non da'
// nessun errore, e chi l'ha stampato lo scopre dai clienti. Due regole dello
// standard, e tutte e due si controllano qui perche' togliere il controllo
// costerebbe una riga e non romperebbe niente.
const qrMcp = read("src/features/mcp/qr-mcp.ts");
const schemaMcpQr = read("src/features/mcp/progetto-completo.ts");
const strumentoMcpQr = read("scripts/immaginia-mcp.mjs");
check(
  qrMcp.includes("MARGINE_QR = 4"),
  "il QR porta la zona di silenzio di 4 moduli dello standard",
);
check(
  qrMcp.includes("CONTRASTO_QR_MINIMO = 3") &&
    schemaMcpQr.includes("motivoQrIllegibile"),
  "un QR chiaro su scuro, o con poco contrasto, viene SALTATO col motivo",
);
// LA PROVA IN BROWSER esiste ed e' in package.json. Le prove pure verificano la
// geometria che ho calcolato io; `left`/`top` dentro un gruppo li decide Fabric,
// e li' si puo' avere ragione a tavolino e torto sullo schermo.
// ⚠️ Sta in un GRUPPO DEL BROWSER, non fra i controlli statici. L'avevo messa
// in `npm run check` e la CI e' diventata rossa al primo giro: quel job non ha
// i browser installati e Playwright si e' fermato su `launch`. In locale
// passava, perche' il browser ce l'ho.
check(
  existsSync(resolve(root, "e2e/smoke-mcp-grafici.ts")) &&
    pkg.includes('"test:mcp-grafici"') &&
    gruppiSuite.includes('"test:mcp-grafici"'),
  "la prova in browser di torta, linea e QR esiste ed e' in un gruppo del browser",
);
// La prova RILEGGE il QR disegnato invece di guardare che ci sia: contare i
// rettangoli sarebbe verde anche con le corse unite male.
check(
  read("e2e/smoke-mcp-grafici.ts").includes("rilegge esattamente la matrice attesa"),
  "la prova del QR ricostruisce la matrice dai pixel, non conta gli oggetti",
);
// I TRE STILI dichiarati dallo strumento E dal server: e' l'errore della rel. 81
// (strumento non aggiornato, funzione irraggiungibile) che non deve tornare.
for (const stile of ["barre", "torta", "linea"]) {
  check(
    schemaMcpQr.includes(`"${stile}"`) && strumentoMcpQr.includes(`'${stile}'`),
    `lo stile di grafico «${stile}» e' dichiarato SIA nel server SIA nello strumento MCP`,
  );
}
check(
  schemaMcpQr.includes('stile: z.enum(["barre", "torta", "linea"]).default("barre")'),
  "chi non dice `stile` ha ancora le barre della rel. 82",
);
// La dipendenza e' DIRETTA: usarla di rimbalzo da `qr-code-styling` funziona
// finche' quella non cambia idea, e quel giorno si romperebbe una cosa nostra.
check(
  pkg.includes('"qrcode-generator"'),
  "`qrcode-generator` e' una dipendenza dichiarata, non presa di rimbalzo",
);
check(
  roadmap.includes("RELEASE 2026.07.31-84") &&
    changelog.includes("2026.07.31-84") &&
    continua.includes("2026.07.31-84") &&
    publicPage.includes("QR e i grafici a torta"),
  "la release 84 e' registrata ovunque, roadmap pubblica compresa",
);
// ⚠️ STATO.html ERA RIMASTA ALLA 77 mentre uscivano la 78, 79, 80, 81, 82 e 83.
// Sei release senza una riga di cronaca, e il gate verde per tutto il tempo:
// controllava la VERSIONE scritta in cima e la CODA, mai se la pagina
// raccontasse la consegna corrente. Quel titolo si aggiorna in una riga, quindi
// dimenticarlo costa zero — ed e' esattamente il tipo di cosa che si dimentica.
// Questo non recupera le sei mancanti: impedisce la settima.
const titoloStato = stato.match(/<h1>([^<]+)<\/h1>/)?.[1];
// ⚠️ ANCHE 🔑, NON SOLO ✅ (1/8). La legenda del progetto dice che 🔑 vuol dire
// «serve Marco»: una release puo' essere finita, verificata e **ferma** in attesa
// di una chiave o di una variabile d'ambiente. Pretendere la spunta verde
// costringerebbe a mentire sullo stato per far passare il controllo — che e' il
// modo esatto in cui un gate smette di dire la verita'.
const titoloRelease = roadmap.match(/## (?:✅|🔑) RELEASE 2026\.\d\d\.\d\d-\d+ — (.+)/)?.[1];
// Confronto senza maiuscole: un titolo comincia con la maiuscola e nel testo
// corrente della roadmap no. Distinguere le due cose renderebbe il controllo
// rosso per una differenza che non e' un difetto — e un gate che urla per
// niente e' un gate che si impara a ignorare.
// `docs/STATO.html` scrive le apostrofi come `&apos;` e le vocali accentate
// come entita': si decodificano prima di confrontare, o il controllo bocciava
// due titoli identici per come sono SCRITTI e non per cosa DICONO.
const senzaEntita = (t) =>
  (t ?? "")
    .replace(/&apos;/g, "'")
    .replace(/&egrave;/g, "e")
    .replace(/&agrave;/g, "a")
    .replace(/&mdash;/g, "-")
    .toLowerCase();
check(
  Boolean(titoloStato) &&
    Boolean(titoloRelease) &&
    senzaEntita(titoloStato) === senzaEntita(titoloRelease),
  `docs/STATO.html racconta la consegna corrente («${titoloStato}» vs «${titoloRelease}»)`,
);
// Le schede della consegna corrente stanno in cima, e quella prima subito
// sotto: il controllo guarda la POSIZIONE, non l'esistenza — una sezione
// «Ultima consegna» che racconta la penultima e' peggio di una che manca.
check(
  stato.indexOf("<h2>Ultima consegna &mdash;") <
    stato.indexOf("<h2>Consegna precedente &mdash;"),
  "docs/STATO.html mette la consegna corrente sopra la precedente",
);
check(
  stato.includes("Ultima consegna &mdash; i conflitti lasciano una traccia") &&
    stato.includes("Consegna precedente &mdash; il salvataggio non cancella piu&apos; chi ha scritto prima") &&
    stato.includes("Consegna 100 &mdash; editoriale, RTL e CJK") &&
    stato.includes("Consegna 99 &mdash; i modelli per abbonati") &&
    stato.includes("Consegna precedente &mdash; il pulsante collega, la seconda met&agrave;") &&
    stato.includes("Consegna 97 &mdash; il server MCP si collega a ChatGPT") &&
    stato.includes("Consegna 96 &mdash; il pannello diventa un indice") &&
    stato.includes("Consegna 95 &mdash; il voto sulla roadmap") &&
    stato.includes("Consegna 94 &mdash; i warning del build sono dichiarati") &&
    stato.includes("Consegna 93 &mdash; la pagina dei traguardi") &&
    stato.includes("Consegna 85 &mdash; le azioni di moderazione vere"),
  "docs/STATO.html ha le schede della release 102 in cima, e sotto la 101, la 100, la 99, la 98, la 97, la 96, la 95, la 94, la 93 e la 85",
);
// ⚠️ LA CARD DEI NUMERI DEVE DIRE SU QUALE RELEASE E' STATA MISURATA (1/8).
//
// Il difetto, preso due volte in tre ore. La release 86 ha corretto tre numeri
// fermi a una corsa vecchia («unitari 1296/1296», «12 suite su 12»). La
// release 87 e' uscita poche ore dopo e li ha lasciati indietro di nuovo:
// 1462 invece di 1486, 390 invece di 396, resilienza 48 invece di 50 — con
// sopra scritta la frase «rimisurato l'1/8», che nel frattempo era diventata
// falsa anche lei.
//
// Non e' distrazione: e' che NIENTE derivava quei numeri. L'unico che ha
// tenuto e' il conteggio delle suite, perche' un controllo lo confronta con
// `suite-groups.mjs`. Gli altri tre erano testo libero, e il testo libero
// invecchia da solo — e' la stessa lezione della coda (rel. 73) e della
// motivazione dell'MCP di moderazione (rel. 86).
//
// Quanti siano i test unitari, un controllo statico non puo' saperlo senza
// eseguirli. Ma puo' pretendere che la card **nomini la release corrente**:
// la versione cambia a ogni consegna, quindi una card rimasta indietro
// diventa ROSSA invece di restare plausibile. Non garantisce che i numeri
// siano giusti; garantisce che qualcuno li abbia guardati, che e' l'unica
// cosa che un gate puo' onestamente promettere qui.
const cardVerifiche = stato.slice(
  stato.indexOf("Verifiche dell"),
  stato.indexOf("<h3>Browser reale</h3>"),
);
check(
  cardVerifiche.includes(`Misurato sulla release <code>${version}</code>`),
  `docs/STATO.html dice su quale release ha misurato il quality gate (${version})`,
);
// ⚠️ NELLA CARD NON SI SCRIVONO PIU' CONTEGGI (1/8, decisione di Marco).
//
// Il timbro della release qui sopra ha funzionato a META': ha costretto la
// rel. 88 ad aggiornare la versione citata, NON i numeri accanto — coerenza
// 397 invece di 406, unitari 1486 invece di 1509. Un controllo che pretende un
// timbro fa guardare la riga; non fa rimisurare chi guarda.
//
// Quei numeri il gate non li puo' derivare: quanti test unitari esistano non
// si sa senza eseguirli. Quindi si toglie la causa invece di rincorrere
// l'effetto — «un numero che nessuno deriva non si scrive» — e i conteggi
// restano nelle note della release, che sono la fotografia di UNA corsa e per
// definizione non invecchiano. Qui restano gli esiti (verde/EXIT=0) e il
// conteggio delle suite, che invece e' derivato da `suite-groups.mjs`.
//
// Il controllo guarda la card SENZA gli `<code>` (dentro ci sono la versione,
// che porta l'anno, e i nomi dei comandi) e boccia due forme: un rapporto
// `N/N` e qualunque numero di tre cifre o piu'. Per questo la card non porta
// nemmeno date con la barra: `31/7` e un conteggio sono la stessa cosa per una
// regola, e una regola che deve distinguerli si sbaglia il giorno che cambia
// il testo.
// Si tolgono anche le ENTITA' HTML: `&#171;` e `&#187;` sono le virgolette
// basse, e per una regex sono tre cifre. Preso da questo stesso controllo al
// primo giro — che e' il modo giusto di scoprirlo.
const cardSenzaCodice = cardVerifiche
  .replace(/<code>[\s\S]*?<\/code>/g, "")
  .replace(/&#?\w+;/g, " ");
const conteggi = [
  ...cardSenzaCodice.matchAll(/\d+\s*\/\s*\d+/g),
  ...cardSenzaCodice.matchAll(/\d{3,}/g),
].map((m) => m[0]);
check(
  conteggi.length === 0,
  `la card delle verifiche non porta conteggi scritti a mano (trovati: ${conteggi.join(", ") || "nessuno"})`,
);

// ── Release 89 (1/8) — un caricamento che falliva senza spiegare ───────────
// ⚠️ IL DIFETTO: due strati che perdevano l'informazione, uno sopra l'altro.
// Il bridge leggeva solo `error` e scartava `dettaglio`; e il dettaglio a sua
// volta diceva «failed with status 400», cioe' l'URL e il numero. Qui si
// verifica che tutti e due passino la causa, perche' ripararne uno solo
// lascerebbe il buco esattamente dov'era.
const caricaAsset = read("src/lib/server/carica-asset.ts");
const bridge = read("scripts/immaginia-mcp.mjs");
check(
  bridge.includes("payload.dettaglio") && bridge.includes("payload.causa"),
  "il bridge MCP passa la causa e il dettaglio, non solo il codice d'errore",
);
check(
  /descriviErroreUpload/.test(read("src/app/api/[[...route]]/mcp.ts")),
  "la rotta classifica l'errore di caricamento invece di rispondere solo «upload-fallito»",
);
// ⚠️ LA VARIABILE GIUSTA E' UNA SOLA. L'SDK installato (v6) legge soltanto
// UPLOADTHING_SECRET: accettare anche UPLOADTHING_TOKEN faceva passare il
// controllo a un ambiente configurato alla maniera della v7, che poi falliva
// piu' avanti — un verde per il motivo sbagliato.
check(
  caricaAsset.includes("UPLOADTHING_TOKEN") &&
    /dalla v7 l'SDK legge solo UPLOADTHING_TOKEN/.test(caricaAsset),
  "la diagnosi nomina la variabile che l'SDK legge davvero, e spiega l'altra",
);
// ⚠️ NIENTE SEGRETI NEL TESTO: il dettaglio arriva all'assistente e finisce
// nei suoi log. E' il posto piu' facile da cui far uscire una credenziale.
check(
  /sk_\[A-Za-z0-9_-\]\+\/g/.test(caricaAsset) && caricaAsset.includes("senzaSegreti"),
  "il dettaglio dell'errore passa da un filtro che cancella le chiavi",
);
// ATOMICITA': il caricamento PRIMA della scrittura. Non e' un'intenzione, e'
// un ordine — l'unica cosa che si puo' rompere spostando righe.
const rottaMcp89 = read("src/app/api/[[...route]]/mcp.ts");
const pezzoCompleto = rottaMcp89.slice(rottaMcp89.indexOf('"/projects/completo"'));
check(
  pezzoCompleto.indexOf("caricaAssetProgetto(") > 0 &&
    pezzoCompleto.indexOf("caricaAssetProgetto(") < pezzoCompleto.indexOf(".insert(projects)"),
  "un asset che non sale non lascia un progetto a meta': il caricamento viene prima",
);
// ⚠️ 20/8, VOCE 194: qui c'era `pkg.includes("tests/*.test.ts")`. Quel glob non
// sta piu' in package.json perche' `test:unit` passa da `scripts/prove-unita.mjs`,
// che raccoglie da se' tutti i `*.test.ts` della cartella. Il fatto sorvegliato
// e' identico -- che questa prova venga DAVVERO eseguita -- ma adesso va letto
// dove sta: nel copione che raccoglie i file. Allentare il controllo invece di
// spostarlo sarebbe stato il modo comodo, e sbagliato.
check(
  read("tests/carica-asset.test.ts").includes("niente progetto se l'asset non sale") &&
    pkg.includes("scripts/prove-unita.mjs") &&
    read("scripts/prove-unita.mjs").includes('.endsWith(".test.ts")'),
  "l'atomicita' ha una prova, e quella prova gira",
);
check(
  roadmap.includes("RELEASE 2026.08.01-89") &&
    changelog.includes("2026.08.01-89") &&
    continua.includes("2026.08.01-89") &&
    publicPage.includes("adesso ti diciamo perché"),
  "la release 89 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 93 (2/8) — la pagina dei traguardi (voce 3) ────────────────────
// ⚠️ LA PAROLA, che e' tutta la voce. La data in `quest_notice` dice quando il
// sistema ha VISTO il traguardo, non quando e' stato raggiunto: chi aveva il
// livello il 25/7 ha una riga datata 30/7. «Raggiunto il …» sarebbe falso in un
// modo che nessuno potrebbe correggere, perche' la data vera non ce l'ha
// nessuno.
const paginaTraguardi = read("src/app/(dashboard)/traguardi/traguardi-client.tsx");
check(
  paginaTraguardi.includes("<b>registrato</b>") &&
    paginaTraguardi.includes("data non registrata"),
  "la pagina dei traguardi dice «registrato», e ammette quando la data non c'e'",
);
// IL MODULO PURO NON TRADUCE: le sfide portano la chiave i18n, e a tradurla e'
// il componente che ha `t`. Regola gia' pagata una volta in questo progetto.
check(
  read("src/lib/traguardi.ts").includes("chiaveTesto"),
  "le sfide portano la chiave i18n, non una frase tradotta nel modulo puro",
);
// LA PORTA: senza collegamento sarebbe una pagina che nessuno trova.
check(
  read("src/app/(dashboard)/quest-panel.tsx").includes('data-testid="quest-vai-traguardi"'),
  "dal pannello Quest si arriva alla pagina dei traguardi",
);
// FUORI DAI MOTORI, con due porte: la pagina e robots.txt.
check(
  read("src/app/(dashboard)/traguardi/page.tsx").includes("index: false") &&
    read("src/app/robots.ts").includes('"/traguardi"'),
  "la pagina dei traguardi e' fuori dai motori, in pagina e in robots.txt",
);
// ⚠️ LA PROVA GUARDA DAVVERO. La prima versione puntava alla rotta protetta:
// senza sessione rimandava al login, il ramo del contenuto non girava mai, e
// stampava «tutte le verifiche superate» avendo verificato solo il redirect.
check(
  read("e2e/smoke-traguardi.mjs").includes("/dev/traguardi-preview") &&
    read("e2e/smoke-traguardi.mjs").includes("raggiunto il"),
  "la prova in browser apre davvero la pagina, e vieta «raggiunto il <data>»",
);
check(
  roadmap.includes("RELEASE 2026.08.02-93") &&
    changelog.includes("2026.08.02-93") &&
    continua.includes("2026.08.02-93") &&
    publicPage.includes("I tuoi traguardi"),
  "la release 93 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 92 (1/8) — le briciole di pane (voce 17) ───────────────────────
// ⚠️ IL CONFINE: la scala rispecchia la navigazione VERA. `/strumenti` non
// esiste, quindi nessun anello deve puntarci — chi lo clicca finisce su un 404
// e Google marca la struttura non valida.
const briciole = read("src/lib/briciole.ts");
check(
  !briciole.replace(/^\s*[/*].*$/gm, "").includes("/strumenti"),
  "nessuna briciola punta a `/strumenti`, che non esiste",
);
// UNA VARIABILE SOLA per la nav e per il JSON-LD: due sorgenti divergono, e la
// struttura che non corrisponde alla pagina e' cio' che Google boccia.
const compBriciole = read("src/components/briciole.tsx");
check(
  (compBriciole.match(/briciolePer\(/g) ?? []).length === 1 &&
    compBriciole.includes("bricioleJsonLd(scala,"),
  "la briciola visibile e il BreadcrumbList escono dalla stessa scala",
);
// LE HOME LOCALIZZATE SI DERIVANO: scrivendole a mano ne avevo dimenticate due.
check(
  briciole.includes("LANDING_LOCALE_CODES.map"),
  "le home localizzate si derivano dall'elenco delle lingue, non a mano",
);
// L'AUDIT SEO pretende TUTTE E DUE le meta' su ogni URL della sitemap.
const auditSeo = read("scripts/seo-audit.mjs");
check(
  auditSeo.includes("nessun BreadcrumbList") &&
    auditSeo.includes("briciola dichiarata ma non visibile"),
  "l'audit pretende il BreadcrumbList e la briciola visibile, su ogni URL",
);
// LE MISURE DEI MODELLI. Il 1/8 sette righe su dieci di `verified-models.ts`
// erano numeri mai presi, e i due modelli AI rifiutavano se stessi.
check(
  pkg.includes('"modelli:verifica"') && existsSync(resolve(root, "scripts/verifica-modelli.mjs")),
  "le misure dei modelli si possono ri-misurare con un comando",
);
check(
  roadmap.includes("RELEASE 2026.08.01-92") &&
    changelog.includes("2026.08.01-92") &&
    continua.includes("2026.08.01-92") &&
    publicPage.includes("mostrano ora il percorso in cima"),
  "la release 92 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 91 (1/8) — il passaggio a uploadthing v7 ───────────────────────
// ⚠️ LA CAUSA ERA LA STRADA, non la chiave: l'SDK v6 chiamava un endpoint
// RITIRATO e il servizio rispondeva «Unsupported operation». Qui si verifica
// che il passaggio sia completo su tutti i fronti che, se dimenticati,
// falliscono in SILENZIO.
const pkgJson = JSON.parse(pkg);
const versioneUt = pkgJson.dependencies?.uploadthing ?? "";
check(
  /\^?7\./.test(versioneUt),
  `uploadthing e' alla v7, che e' l'unica servita dal fornitore (${versioneUt})`,
);
// LA FALLA CHE LA v7 SI PORTA DIETRO: `effect` sotto la 3.20 ha una
// vulnerabilita' high. Senza override sono quattro vulnerabilita' in
// dipendenze di PRODUZIONE, cioe' `npm run check` e la CI rossi.
check(
  /\^?3\.(2[0-9]|[3-9][0-9])/.test(pkgJson.overrides?.effect ?? ""),
  "l'override su `effect` tiene fuori la vulnerabilita' che la v7 si porta dietro",
);
// IL DOMINIO DEI FILE CAMBIA e sarebbe un difetto silenzioso: senza questo
// host, ogni immagine caricata da oggi verrebbe rifiutata da next/image, e lo
// si scoprirebbe aprendo una scheda.
check(
  read("next.config.mjs").includes("ufs.sh"),
  "il dominio dei file della v7 e' autorizzato per next/image",
);
// IL CAMPO DELL'INDIRIZZO SI DECIDE IN UN POSTO SOLO: `url` e' deprecato e
// sparira'. Scritto a mano in tre punti, il giorno che sparisce si rompe tre
// volte. E il ripiego serve ai file caricati PRIMA del passaggio.
check(
  read("src/lib/uploadthing.ts").includes("indirizzoDelFile") &&
    read("src/lib/uploadthing.ts").includes("ufsUrl"),
  "l'indirizzo di un file caricato si legge da un posto solo, con il ripiego sui vecchi",
);
check(
  !/res\?\.\[0\]\?\.url|f\.url,/.test(read("src/app/(dashboard)/brand-kit/brand-kit-client.tsx")),
  "nessuno legge piu' `url` a mano nel Brand Kit",
);
check(
  roadmap.includes("RELEASE 2026.08.01-91") &&
    changelog.includes("2026.08.01-91") &&
    continua.includes("2026.08.01-91") &&
    publicPage.includes("allegare immagini ai progetti"),
  "la release 91 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 90 (1/8) — una correzione che non correggeva ───────────────────
// ⚠️ LA 89 E' USCITA SENZA MORDERE. Cercava il corpo della risposta seguendo
// `cause` PER NOME; l'SDK gira dentro Effect e il corpo sta dietro una chiave
// SYMBOL — `Object.keys` non le vede. La ricerca tornava vuota in silenzio e il
// dettaglio ripiegava sul messaggio di prima. Scoperto riproducendo l'errore
// vero, non rileggendo: una diagnosi provata solo su un errore inventato da noi
// non e' una diagnosi.
check(
  caricaAsset.includes("getOwnPropertySymbols"),
  "la ricerca del corpo cammina anche sui Symbol, che e' dove l'SDK lo mette",
);
check(
  read("tests/carica-asset.test.ts").includes('Symbol.for("effect/Runtime/FiberFailure/Cause")'),
  "una prova ricostruisce la forma MISURATA dell'errore, non una inventata",
);
check(
  read("tests/carica-asset.test.ts").includes("circolari"),
  "e una verifica che un oggetto circolare non mandi in stallo la diagnosi",
);
check(
  roadmap.includes("RELEASE 2026.08.01-90") &&
    changelog.includes("2026.08.01-90") &&
    continua.includes("2026.08.01-90") &&
    publicPage.includes("arriva davvero"),
  "la release 90 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 95 (2/8) — il voto sulla roadmap (voce 8) ──────────────────────
// ⚠️ IL VOTO ORDINA, NON PROMUOVE. E' la regola che tutti si aspettano diversa,
// ed e' la piu' importante: una soglia automatica e' una promessa presa da un
// contatore. Se un giorno comparisse, queste righe diventano rosse.
const regoleVoto = read("src/lib/roadmap-voti.ts").replace(/^\s*[/*].*$/gm, "");
const storeVoto = read("src/lib/server/roadmap-voti-store.ts").replace(/^\s*[/*].*$/gm, "");
const rottaVoto = read("src/app/api/[[...route]]/roadmap.ts").replace(/^\s*[/*].*$/gm, "");
check(
  ![regoleVoto, storeVoto, rottaVoto].some((t) => /soglia|threshold/i.test(t)),
  "nessuna soglia promuove una richiesta da sola: il voto ordina e basta",
);
check(
  read("src/app/(marketing)/roadmap/richieste-votabili.tsx").includes(
    "Non fanno partire il lavoro da soli",
  ),
  "la pagina dice a chi vota che il voto non fa partire il lavoro",
);
// ⚠️ IL TITOLO PUBBLICO. Fino al 2/8 la roadmap mostrava il subject scritto
// dall'utente: bastava promuovere un ticket con un insulto nell'oggetto.
check(
  read("src/app/admin/tickets/page.tsx").includes("!titoloPubblicabile(current.roadmapTitolo)") &&
    read("src/lib/server/admin-migrations.ts").includes(
      'ADD COLUMN IF NOT EXISTS "roadmapTitolo"',
    ),
  "senza titolo pubblico riscritto non si pubblica sulla roadmap",
);
// L'UNICITA' STA NEL DATABASE: un `if` si supera correndo, un indice no.
check(
  read("src/lib/server/admin-migrations.ts").includes(
    'ON "roadmap_vote" ("ticketId", "userId")',
  ) && storeVoto.includes('ON CONFLICT ("ticketId", "userId") DO NOTHING'),
  "un account un voto, garantito dall'indice e non da un controllo",
);
// LA LETTURA RESTA PUBBLICA: `verifyAuth()` l'avrebbe resa un'area riservata.
check(
  !rottaVoto.slice(rottaVoto.indexOf('.get("/"'), rottaVoto.indexOf(".post(")).includes(
    "verifyAuth()",
  ),
  "la roadmap si legge senza account: solo il voto chiede di entrare",
);
// LA PROVA IN BROWSER guarda il RITORNO INDIETRO, che e' il difetto silenzioso.
check(
  existsSync(resolve(root, "e2e/smoke-roadmap-voti.mjs")) &&
    pkg.includes("smoke-roadmap-voti.mjs") &&
    read("e2e/smoke-roadmap-voti.mjs").includes("il numero TORNA com'era"),
  "la prova in browser verifica che un voto rifiutato non resti sullo schermo",
);
check(
  roadmap.includes("RELEASE 2026.08.02-95") &&
    changelog.includes("2026.08.02-95") &&
    continua.includes("2026.08.02-95") &&
    publicPage.includes("nessuna soglia promuove niente in automatico"),
  "la release 95 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 94 (2/8) — i warning del build sono dichiarati ─────────────────
// ⚠️ COSA NON SI POTEVA FARE: il warning `import.meta` sta dentro
// `@huggingface/transformers`, non nel nostro codice. Renderlo «bloccante» alla
// lettera vorrebbe dire far fallire il build per una riga che non dipende da
// noi. Il rischio vero — scritto nell'audit stesso — e' che il PROSSIMO
// aggiornamento ne aggiunga uno nuovo e nessuno se ne accorga, perche'
// «Compiled with warnings» era gia' li' ed era diventato paesaggio.
const gateWarning = read("scripts/check-build-warnings.mjs");
check(
  gateWarning.includes("Accessing import.meta directly is unsupported") &&
    /motivo:/.test(gateWarning),
  "il warning noto e' dichiarato CON il motivo per cui e' accettato",
);
// DUE DIREZIONI, come la coda canonica: uno nuovo e' rosso, e uno dichiarato
// che sparisce e' rosso anche lui, perche' quella riga e' diventata una bugia.
check(
  gateWarning.includes("se e' sparito, togli la sua riga da DICHIARATI") &&
    gateWarning.includes("nessun warning nuovo"),
  "il controllo guarda in due direzioni, non solo i warning nuovi",
);
// ⚠️ NON AVVOLGE `npm run build`: quello e' il comando che esegue Vercel, e
// mettere uno script nostro fra il deploy e la produzione non vale un log.
check(
  JSON.parse(pkg).scripts.build === "next build",
  "`npm run build` resta quello che esegue Vercel, senza involucri",
);
check(
  JSON.parse(pkg).scripts.check.includes("test:warnings") &&
    !/npm run test:e2e:mcp && npm run build &&/.test(JSON.parse(pkg).scripts.check),
  "dentro `check` il gate sostituisce il passo del build: non se ne fanno due",
);
check(
  roadmap.includes("RELEASE 2026.08.02-94") &&
    changelog.includes("2026.08.02-94") &&
    continua.includes("2026.08.02-94") &&
    publicPage.includes("controllo in più prima di ogni aggiornamento"),
  "la release 94 e' registrata ovunque, roadmap pubblica compresa",
);

// ⚠️ IL `<title>` E L'ARCHIVIO PORTANO IL TITOLO VERO, NON SOLO IL NUMERO (1/8).
//
// Preso due volte nello stesso giorno: `docs/STATO.html` aveva
// `<title>… 2026.08.01-88 · un account limitato adesso sa di esserlo` e
// `docs/immaginia-roadmap.html` diceva `(versione 2026.08.01-88, un account
// limitato…)`. Il numero era stato aggiornato, la frase accanto no: e' il
// titolo della release 86, rimasto per DUE consegne.
//
// Perche' succede: il gate controllava che la VERSIONE comparisse ovunque —
// una costante, facile da sostituire — e mai che la frase accanto fosse quella
// giusta. Un'etichetta scritta a mano che nessuno deriva invecchia da sola.
// Qui si deriva dal titolo della release corrente in ROADMAP.md.
const titoloCorrente = roadmap.match(/## (?:✅|🔑) RELEASE 2026\.\d\d\.\d\d-\d+ — (.+)/)?.[1]?.trim();
const primaParteTitolo = (titoloCorrente ?? "").split(/[,:]/)[0].trim().toLowerCase();
check(
  Boolean(primaParteTitolo) &&
    (stato.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").toLowerCase().includes(version) &&
    (stato.match(/<title>([^<]*)<\/title>/)?.[1] ?? "")
      .toLowerCase()
      .includes(primaParteTitolo.slice(0, 24)),
  `il <title> di docs/STATO.html porta versione E titolo correnti («${primaParteTitolo.slice(0, 40)}»)`,
);
check(
  legacy.includes(`(versione ${version},`) &&
    legacy.toLowerCase().includes(primaParteTitolo.slice(0, 24)),
  "docs/immaginia-roadmap.html porta versione E titolo correnti",
);

// ⚠️ `docs/MCP.md` NOMINA TUTTI GLI STRUMENTI CHE ESISTONO (1/8).
//
// Il difetto: quella pagina ne dichiarava CINQUE su tredici, e fra i mancanti
// c'era `immaginia_create_complete_project` — cioe' proprio quello che serviva
// a chi apriva il documento per sapere se esisteva. E' costato una domanda che
// non andava fatta: lo strumento c'era da otto release.
//
// Perche' era rimasta indietro: nessuno la guardava. E' la stessa famiglia
// della coda (rel. 73), della motivazione dell'MCP di moderazione (rel. 86) e
// della card dei numeri qui sopra — testo scritto a mano che niente deriva
// invecchia da solo, sempre, e in silenzio.
//
// `docs/MCP.md` non e' una pagina qualsiasi: dice al futuro quali funzioni
// esistono. Quando resta indietro fa cercare altrove cose che ci sono gia', o
// fa cancellare dalla coda un lavoro che nessuno ha fatto — lo stesso danno
// della spunta sbagliata sul Brand Kit, gia' pagato.
//
// Qui l'elenco si DERIVA dalle registrazioni del bridge: aggiungere uno
// strumento senza nominarlo nella pagina rende questo controllo rosso.
//
// ⚠️ DUE FORME, PERCHE' IL BRIDGE E' CAMBIATO E IL GATE L'HA PRESO (2/8).
// Dal 2/8 i tool si registrano da un aiutante — `registra(server, "nome", …)` —
// che attacca da solo il `_meta` con i `securitySchemes`: se ognuno se lo
// scrivesse addosso, il quattordicesimo nascerebbe senza e non lo direbbe
// nessuno. Questo controllo cercava solo `server.registerTool(` e di colpo ha
// trovato ZERO strumenti, concludendo che `docs/MCP.md` ne prometteva tredici
// inesistenti. Aveva ragione a diventare rosso: guardava nel posto giusto con
// gli occhi vecchi. Adesso riconosce entrambe le forme — e continuera' a
// vedere zero, giustamente, se un domani cambiasse di nuovo.
const bridgeMcp = read("scripts/immaginia-mcp.mjs");
const docMcp = read("docs/MCP.md");
const strumentiRegistrati = [
  ...bridgeMcp.matchAll(/(?:server\.registerTool|registra)\(\s*(?:server,\s*)?"([a-z_]+)"/g),
].map((m) => m[1]);
check(
  strumentiRegistrati.length >= 13,
  `il bridge MCP registra gli strumenti attesi (${strumentiRegistrati.length})`,
);
const nonDocumentati = strumentiRegistrati.filter((nome) => !docMcp.includes(nome));
check(
  nonDocumentati.length === 0,
  `docs/MCP.md nomina ogni strumento del bridge (fuori: ${nonDocumentati.join(", ") || "nessuno"})`,
);
// E AL CONTRARIO: la pagina non deve promettere strumenti che non esistono —
// un assistente che ne chiama uno inventato riceve un errore che sembra un
// guasto del server invece di una riga sbagliata in un documento.
const inventati = [...docMcp.matchAll(/`(immaginia_[a-z_]+)`/g)]
  .map((m) => m[1])
  .filter((nome, i, tutti) => tutti.indexOf(nome) === i)
  .filter((nome) => !strumentiRegistrati.includes(nome));
check(
  inventati.length === 0,
  `docs/MCP.md non promette strumenti inesistenti (${inventati.join(", ") || "nessuno"})`,
);

// ── Release 82 (31/7) — icone, adesivi, cornici, grafici ───────────────────
// ⚠️ LO STRUMENTO E IL SERVER DEVONO DICHIARARE GLI STESSI TIPI.
// La rel. 81 e' stata spedita con lo strumento MCP NON aggiornato: una
// sostituzione automatica era andata a vuoto senza dirlo, e `pagine` non era
// dichiarato. Con `.strict()` l'assistente si sarebbe visto rifiutare un
// carosello dal suo stesso strumento, mentre il server lo accettava. Nessun
// errore da nessuna parte: solo una funzione che non si poteva usare.
const strumentoMcp = read("scripts/immaginia-mcp.mjs");
const schemaMcp = read("src/features/mcp/progetto-completo.ts");
for (const tipo of [
  "testo", "forma", "immagine", "bottone", "tabella", "icona", "adesivo", "cornice", "grafico",
]) {
  check(
    schemaMcp.includes(`z.literal("${tipo}")`) && strumentoMcp.includes(`tipo:'${tipo}'`),
    `il tipo «${tipo}» e' dichiarato SIA nel server SIA nello strumento MCP`,
  );
}
check(
  strumentoMcp.includes("pagine: z") && schemaMcp.includes("pagine: z"),
  "le pagine multiple sono dichiarate in tutti e due",
);
// LE ICONE SONO TRACCIATI, non immagini: incollate come immagine non si
// ricolorano e sgranano — sarebbero icone morte.
check(
  schemaMcp.includes('type: "path"') &&
    read("tests/progetto-completo.test.ts").includes("TRACCIATO, non un'immagine"),
  "le icone diventano tracciati veri, e una prova lo verifica",
);
// I MARCHI che l'editor usa per riconoscere cornici e grafici.
check(
  schemaMcp.includes("isFrame: true") && schemaMcp.includes('name: "chart"'),
  "cornici e grafici portano i marchi con cui l'editor li riconosce",
);
check(
  roadmap.includes("RELEASE 2026.07.31-82") &&
    changelog.includes("2026.07.31-82") &&
    continua.includes("2026.07.31-82") &&
    publicPage.includes("icone, adesivi, cornici"),
  "la release 82 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 81 (31/7) — bottoni, tabelle, pagine multiple ──────────────────
// I FIGLI DI UN GRUPPO SONO RELATIVI AL CENTRO. Con le coordinate assolute il
// gruppo si apre SCOMPOSTO, e non da' nessun errore. La traduzione sta in una
// funzione sola: se qualcuno la aggira, questa riga diventa rossa.
const compilatore81 = read("src/features/mcp/progetto-completo.ts");
check(
  /left: \(f\.left as number\) - larghezza \/ 2/.test(compilatore81) &&
    read("tests/progetto-completo.test.ts").includes("relativi al CENTRO del gruppo"),
  "i figli dei gruppi si traducono al centro, in un posto solo",
);
// I BOTTONI SI PRENDONO DAL CATALOGO VERO, non si ridisegnano: uno inventato
// somiglia al nostro senza esserlo, e nessun controllo lo vede.
check(
  compilatore81.includes("BUTTON_CATALOG") && compilatore81.includes("ID_BOTTONI"),
  "i bottoni si scelgono dal catalogo del prodotto, non si descrivono",
);
// `name: "table"` E' IL MARCHIO che l'editor usa per riconoscerla: senza, il
// doppio clic non la separa in celle e smette di essere una tabella.
check(
  compilatore81.includes('name: "table"') &&
    read("tests/progetto-completo.test.ts").includes("l'editor non la riconosce"),
  "la tabella compilata porta il marchio che l'editor riconosce",
);
// UN PROGETTO VUOTO NON SI CREA: un foglio bianco chiamato «fatto» e' il buco
// che questa rotta esiste per chiudere.
check(
  compilatore81.includes("un progetto senza contenuto non e' un progetto") &&
    compilatore81.includes("non tutti e due"),
  "un progetto vuoto, o ambiguo fra `livelli` e `pagine`, viene rifiutato",
);
check(
  roadmap.includes("RELEASE 2026.07.31-81") &&
    changelog.includes("2026.07.31-81") &&
    continua.includes("2026.07.31-81") &&
    publicPage.includes("pulsanti veri di Immaginia"),
  "la release 81 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 80 (31/7) — un post completo in una chiamata sola ──────────────
// IL FOGLIO `clip` DEVE ESSERCI. Senza, l'editor apre su una tela infinita e
// `ensureWorkspace` ricrea un foglio di misura predefinita: il progetto nasce
// della grandezza sbagliata, e non se ne accorge nessuno.
const compilatore = read("src/features/mcp/progetto-completo.ts");
check(
  compilatore.includes('name: "clip"') &&
    read("tests/progetto-completo.test.ts").includes("e' della misura chiesta"),
  "il progetto compilato porta il suo foglio, della misura chiesta",
);
// `styles: {}` SU OGNI TESTO: senza, Fabric esplode al caricamento. E' scritto
// in CLAUDE.md fra i difetti gia' pagati una volta.
check(
  compilatore.includes("styles: {}") &&
    read("tests/progetto-completo.test.ts").includes("Fabric esplode al caricamento"),
  "ogni testo compilato porta `styles: {}`, e una prova lo verifica",
);
// L'IMMAGINE NON FINISCE DENTRO IL DOCUMENTO. Un `data:` URI nel JSON viaggia
// per intero a ogni apertura e a ogni salvataggio: e' l'audit dell'egress del
// 26/7, quando la quota di Neon e' finita per meno di questo.
check(
  read("src/lib/server/carica-asset.ts").includes("UTApi") &&
    !/src: `data:/.test(compilatore),
  "gli asset si caricano come file, e nel documento resta l'indirizzo",
);
// GLI ASSET PRIMA, IL PROGETTO DOPO: l'ordine inverso lascerebbe in dashboard
// un progetto con dentro immagini che non esistono.
const rottaCompleto = read("src/app/api/[[...route]]/mcp.ts");
check(
  rottaCompleto.indexOf("caricaAssetProgetto(decodifica.file)") <
    rottaCompleto.indexOf('logActivity(identity.userId, "mcp.project.create-complete"'),
  "gli asset si caricano prima che il progetto venga scritto",
);
// I LIVELLI SALTATI SI RESTITUISCONO: un segnaposto silenzioso e' una grafica
// sbagliata che sembra giusta.
check(
  compilatore.includes("saltati.push") && rottaCompleto.includes("saltati: compilato.saltati"),
  "i livelli saltati tornano all'assistente invece di sparire",
);
// LA PROVA CHE I LIMITI NON IMPEDISCONO IL LAVORO VERO. Marco l'ha chiesto
// esplicitamente: «questi controlli non devono impedire la normale creazione
// di grafiche professionali».
check(
  read("tests/progetto-completo.test.ts").includes("una grafica professionale vera passa senza inciampi"),
  "una prova verifica che un post professionale completo passi i limiti",
);
check(
  roadmap.includes("RELEASE 2026.07.31-80") &&
    changelog.includes("2026.07.31-80") &&
    continua.includes("2026.07.31-80") &&
    publicPage.includes("crea un progetto già pieno in un colpo solo"),
  "la release 80 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 79 (31/7) — l'MCP sa creare ────────────────────────────────────
// L'AMBITO NUOVO NON DEVE RAGGIUNGERE I TOKEN VECCHI. Se `parseApiTokenScopes`
// tornasse l'elenco completo invece di filtrare, ogni chiave gia' in giro
// guadagnerebbe il permesso di scrivere — in silenzio, senza errori, senza log.
const tokenLib = read("src/lib/api-token.ts");
check(
  tokenLib.includes('"projects:write"') &&
    tokenLib.includes("parsed.filter") &&
    read("tests/mcp-crea-progetto.test.ts").includes("non guadagna il potere di creare"),
  "l'ambito `projects:write` esiste e NON si applica ai token gia' emessi",
);
// IL TETTO. Dietro la rotta c'e' un'AI, cioe' qualcosa che sbaglia dentro un
// ciclo: senza limite un `for` storto riempie il database, e nessuna quota lo
// ferma (quella del 31/7 conta i file, non le righe).
const rottaMcp = read("src/app/api/[[...route]]/mcp.ts");
check(
  rottaMcp.includes("consumeRateLimitCondiviso(`mcp:create:") && rottaMcp.includes('"Retry-After"'),
  "creare progetti col token ha un tetto orario, e dice quando riprovare",
);
// IL PROPRIETARIO NON SI SCEGLIE: niente `ownerEmail` nel corpo. Chi crea per
// conto di altri riempie la dashboard di chiunque, e nessuno sa da dove arrivi.
const corpoCrea = rottaMcp.slice(
  rottaMcp.indexOf("CREARE UN PROGETTO CON UN TOKEN"),
  rottaMcp.indexOf("API privata consumata dal server MCP"),
);
check(
  corpoCrea.length > 200 &&
    // Solo le righe di CODICE: la spiegazione qui sopra cita `ownerEmail` per
    // dire perche' NON si accetta, e un controllo sul testo pescherebbe il
    // commento. Terza volta oggi che questa trappola scatta.
    !corpoCrea.replace(/^\s*\/\/.*$/gm, "").includes("ownerEmail") &&
    corpoCrea.includes("userId: identity.userId"),
  "il progetto creato appartiene sempre al padrone del token",
);
// L'ELENCO DEGLI STRUMENTI si controlla PER NOME, non contando: un numero dice
// che sono sei, un elenco dice quali.
check(
  read("e2e/test-mcp-server.mjs").includes('"immaginia_create_project"') &&
    read("e2e/test-mcp-server.mjs").includes("strumenti previsti"),
  "la prova MCP elenca gli strumenti per nome, non li conta",
);
check(
  roadmap.includes("RELEASE 2026.07.31-79") &&
    changelog.includes("2026.07.31-79") &&
    continua.includes("2026.07.31-79") &&
    publicPage.includes("creare progetti"),
  "la release 79 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 78 (31/7) — la matitina di «Da spuntare» ────────────────────────
// I DUE DIFETTI TROVATI DALLA PROVA, e non da me. Se qualcuno li «semplifica»,
// tornano identici e senza sintomi:
// 1) il ref: `setInModifica` e' ASINCRONO e `blur()` e' SINCRONO, quindi Escape
//    salvava proprio il testo che stava annullando;
// 2) `stopPropagation`: il pannello chiude su Escape con un ascoltatore su
//    `window`, quindi annullare una parola faceva sparire tutta la scheda.
const pannelloScheda = read("src/app/(dashboard)/board/[id]/card-panel.tsx");
check(
  pannelloScheda.includes("annullaRef.current = true;") &&
    pannelloScheda.includes("annullaRef.current = false;") &&
    pannelloScheda.includes("e.stopPropagation();"),
  "Escape annulla la riga senza salvarla e senza chiudere la scheda",
);
// IL VUOTO NON SI SALVA, su tutti e due gli strati: nell'interfaccia e sul
// server. Una spunta senza testo non si sa piu' cosa fosse.
check(
  read("src/app/api/[[...route]]/boards.ts").includes('return c.json({ error: "voce-vuota" }, 400);') &&
    read("src/lib/server/boards.ts").includes("export const rinominaVoce"),
  "il testo di una riga passa dal server, e il vuoto viene rifiutato",
);
// LA PROVA GUARDA IL CORPO CHE PARTE, e anche quello che NON deve partire.
check(
  read("e2e/smoke-scheda-bacheca.mjs").includes("Escape non manda niente al server") &&
    read("e2e/smoke-scheda-bacheca.mjs").includes("una riga svuotata non si salva"),
  "la prova verifica anche cio' che NON deve arrivare al server",
);
check(
  roadmap.includes("RELEASE 2026.07.31-78") &&
    changelog.includes("2026.07.31-78") &&
    continua.includes("2026.07.31-78") &&
    publicPage.includes("correggere il testo di una riga"),
  "la release 78 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 77 (31/7) — la prova instabile, non riprodotta ──────────────────
// `force: true` SALTA i controlli di azionabilita' di Playwright. Se qualcuno lo
// rimette, il prossimo rosso torna a essere un timeout nudo — e questa volta
// sappiamo quanto costa: due fallimenti in CI senza una sola informazione utile.
// ⚠️ Si guardano le righe di CODICE, non il file intero: la spiegazione qui
// dentro CITA `click({ force: true })` per dire perche' e' stato tolto, e un
// controllo sul testo pescherebbe il commento — errore gia' fatto due volte
// oggi, la prima con `CONDIVIDERE-CON-CHATGPT.md`.
const righeCodice = (path) =>
  read(path)
    .split("\n")
    .filter((r) => !r.trim().startsWith("//"))
    .join("\n");
const codiceElemMenu = righeCodice("e2e/smoke-elem-menu.mjs");
const provaElemMenu = read("e2e/smoke-elem-menu.mjs");
check(
  !/force:\s*true/.test(codiceElemMenu) && codiceElemMenu.includes("elementFromPoint"),
  "la prova del menu elementi non usa piu' `force`, e dice cosa ha visto se fallisce",
);
// LA MISURA CHE SMENTISCE L'IPOTESI resta scritta: senza, la prossima persona
// rifa' la stessa indagine e riscopre lo stesso «no».
check(
  provaElemMenu.includes("NON SO ANCORA PERCHE'") && provaElemMenu.includes("e' FALSA"),
  "la prova dichiara cio' che e' stato misurato e cio' che resta ignoto",
);
check(
  roadmap.includes("RELEASE 2026.07.31-77") &&
    changelog.includes("2026.07.31-77") &&
    continua.includes("2026.07.31-77") &&
    publicPage.includes("senza dire perché"),
  "la release 77 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 76 (31/7) — il formato HERO ─────────────────────────────────────
// UN ELENCO SOLO. Il dialogo «Crea nuovo» e la ricerca del Cockpit devono
// IMPORTARE le misure hero, non ricopiarle: e' la situazione esatta in cui il
// 29/7 sono nati due elenchi disallineati, con l'aggravante che una misura
// sbagliata non da' errore — si scopre a pubblicazione fatta.
const registroHero = read("src/features/hero/formati-hero.ts");
check(
  read("src/components/new-design-dialog.tsx").includes(
    'from "@/features/hero/formati-hero"',
  ) &&
    read("src/features/projects/formats.ts").includes(
      'from "@/features/hero/formati-hero"',
    ),
  "le misure hero si importano dal registro, non si ricopiano",
);
// LE CINQUE MISURE. Scritte qui perche' un controllo che rileggesse il registro
// per confrontarlo con se stesso sarebbe verde per costruzione.
check(
  /w: 1600,\s*\n\s*h: 900/.test(registroHero) &&
    /w: 1920,\s*\n\s*h: 1080/.test(registroHero) &&
    /w: 1200,\s*\n\s*h: 630/.test(registroHero) &&
    /w: 1600,\s*\n\s*h: 500/.test(registroHero) &&
    /w: 800,\s*\n\s*h: 1200/.test(registroHero),
  "i cinque preset hero portano le misure dichiarate",
);
// IL PRESET «RESPONSIVE» NON DEVE COMPARIRE finche' `PageState` non ha misure
// per pagina: sarebbe un pulsante che crea due tavole identiche, cioe' il
// «pulsante finto» che la richiesta vieta. Il controllo guarda la CAUSA — se un
// giorno le pagine avranno una misura propria, questa riga va tolta insieme.
check(
  !registroHero.includes('key: "np.f.heroShopifyResponsive"') &&
    !read("src/features/editor/utils/pages.ts").includes("larghezza?: number"),
  "nessun preset responsive finche' le pagine non hanno misure proprie",
);
// LA PROVA GUARDA LA CHIAMATA AL SERVER, non il testo del bottone: un bottone
// che mostra «1600 x 900» e crea un 1080x1080 passerebbe qualunque controllo
// sul testo.
check(
  read("e2e/smoke-hero-formati.mjs").includes("corpo.width === 1600 && corpo.height === 500") &&
    read("package.json").includes("e2e/smoke-hero-formati.mjs"),
  "la prova hero legge il corpo della POST, ed e' in package.json",
);
check(
  roadmap.includes("RELEASE 2026.07.31-76") &&
    changelog.includes("2026.07.31-76") &&
    continua.includes("2026.07.31-76") &&
    publicPage.includes("Hero e banner web"),
  "la release 76 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 75 (31/7) — il tetto sul peso dell'editor ───────────────────────
// L'ELENCO SI DERIVA DAI MANIFESTI, mai a mano: e' l'unica ragione per cui il
// tetto seguira' il codice quando qualcuno spostera' altre cose nel differito.
const budget = read("scripts/check-quality-budgets.mjs");
check(
  budget.includes("react-loadable-manifest.json") &&
    budget.includes("app-build-manifest.json") &&
    /Peso totale per aprire l'editor \(raw\)/.test(budget),
  "il tetto sul peso dell'editor esiste e si deriva dai due manifesti",
);
// NON PUO' MORIRE IN SILENZIO. I tre casi che altrove sarebbero un `continue`
// devono restare rossi dichiarati: un gate che smette di guardare restando
// verde e' peggio di un gate che non c'e'. Il terzo e' il piu' insidioso —
// sommare solo i file presenti darebbe un tetto che si allarga da solo.
check(
  budget.includes("peso editor: manifesto non riconosciuto") &&
    budget.includes("peso editor: chunk mancanti") &&
    budget.includes("manifesti peso editor"),
  "il tetto sul peso fallisce a voce alta invece di saltare in silenzio",
);
// LA CHIAVE SI CERCA, non si scrive: contiene separatori di percorso, che su
// Windows sono `\` e in CI sono `/`.
check(
  /Object\.keys\(loadable\)\.find\(/.test(budget),
  "la chiave del caricamento differito si cerca, quindi vale anche in CI",
);
check(
  roadmap.includes("RELEASE 2026.07.31-75") &&
    changelog.includes("2026.07.31-75") &&
    continua.includes("2026.07.31-75") &&
    publicPage.includes("un tetto automatico su quanto pesa aprire l'editor"),
  "la release 75 e' registrata ovunque, roadmap pubblica compresa",
);
// LA CORREZIONE RESTA SCRITTA. Nella rel. 74 avevo dichiarato che «24 dei 46
// chunk non esistono su disco»: era falso (erano id numerici). Una correzione
// che sparisce e' una bugia che si dimentica, quindi il gate pretende che resti
// visibile dove l'errore era finito.
check(
  roadmap.includes("Correzione del 31/7 (rel. 75)") &&
    continua.includes("Correzione del 31/7 (rel. 75)") &&
    stato.includes("Ieri avevo scritto una cosa falsa"),
  "la correzione dell'errore della rel. 74 resta scritta dov'era finito",
);

// ── Release 74 (31/7) — la selezione a rettangolo con la convenzione CAD ────
// LA CONDIZIONE COPIATA DA FABRIC. La prima versione usciva su `event.target`,
// e sarebbe stata morta: `_checkTarget` richiede `evented`, non `selectable`,
// quindi il piano di lavoro viene restituito come bersaglio e ogni
// trascinamento sul foglio sarebbe uscito. Se qualcuno la «semplificasse»,
// la funzione smetterebbe di accendersi senza nessun sintomo.
const agganciCad = read("src/features/editor/utils/editor-selezione-cad.ts");
check(
  /!t\.selectable && !t\.isEditing && t !== canvas\.getActiveObject\(\)/.test(agganciCad) &&
    agganciCad.includes("canvas.selection &&"),
  "l'aggancio CAD usa la stessa condizione con cui Fabric crea il rettangolo",
);
// IL VERSO SI DECIDE UNA VOLTA SOLA: se seguisse il mouse, tornando indietro la
// selezione si ribalterebbe a meta' gesto.
const regoleCad = read("src/features/editor/utils/selezione-cad.ts");
check(
  /if \(stato\.bloccato \|\| stato\.verso\) return stato;/.test(regoleCad) &&
    read("tests/selezione-cad.test.ts").includes("il verso non si ribalta"),
  "il verso si decide una volta sola, e una prova lo verifica",
);
// LA SOGLIA protegge anche il clic: con `fullyContained` acceso un rettangolo
// di misura zero non selezionerebbe NIENTE.
check(
  /SOGLIA_VERSO_PX = 4/.test(regoleCad) &&
    read("tests/selezione-cad.test.ts").includes("non accende mai «finestra»"),
  "la soglia esiste, e copre anche il caso del clic",
);
// LA PROVA IN BROWSER CONTA GLI OGGETTI, non legge la proprieta': una che
// leggesse `selectionFullyContained` resterebbe verde se Fabric smettesse di
// applicarlo.
const provaCad = read("e2e/smoke-selezione-cad.mjs");
check(
  provaCad.includes("finestra.quanti !== intersezione.quanti") &&
    read("package.json").includes("e2e/smoke-selezione-cad.mjs"),
  "la prova CAD conta gli oggetti nelle due direzioni, ed e' in package.json",
);
check(
  roadmap.includes("RELEASE 2026.07.31-74") &&
    changelog.includes("2026.07.31-74") &&
    continua.includes("2026.07.31-74") &&
    publicPage.includes("trascinando verso destra"),
  "la release 74 e' registrata ovunque, roadmap pubblica compresa",
);

// ── Release 73 (31/7) — i documenti riallineati ─────────────────────────────
check(
  roadmap.includes("RELEASE 2026.07.31-73") &&
    changelog.includes("2026.07.31-73") &&
    continua.includes("2026.07.31-73") &&
    publicPage.includes("l'elenco dei lavori in corso vive in un posto solo"),
  "la release 73 e' registrata ovunque, roadmap pubblica compresa",
);

const conta = (lingua, campo) => {
  const iL = publicContent.indexOf(`const ${lingua}: ContenutiRoadmap`);
  if (iL < 0) return -1;
  const iC = publicContent.indexOf(`  ${campo}: [`, iL);
  if (iC < 0) return -1;
  const fine = publicContent.indexOf("\n  ],", iC);
  const blocco = publicContent.slice(iC, fine);
  return campo === "prossimi"
    ? (blocco.match(/\n      title:/g) || []).length
    : (blocco.match(/\n    "/g) || []).length;
};
for (const campo of ["disponibile", "inCorso", "prossimi"]) {
  const nEn = conta("en", campo);
  const nIt = conta("it", campo);
  check(
    nEn > 0 && nEn === nIt,
    `le lingue della roadmap hanno lo stesso numero di voci in ${campo} (en ${nEn}, it ${nIt})`,
  );
}
check(
  publicContent.includes('CONTENUTI[LINGUA_BASE]') && publicContent.includes('LINGUA_BASE = "en"'),
  "le lingue non tradotte appoggiano l'inglese, non l'italiano (voce 186)",
);

// ── LETTERA 294 (voce 365): LE QUATTRO VOCI SENZA CRITERIO ORA LO HANNO ──────
// La coda CODA-344-371.md le dichiarava «non verificabili a macchina oggi»:
// i quattro criteri esistono come file che esportano `esegui`, e le loro
// misure sono nel TABELLONE (rigenerato da scripts/tabellone-criteri.mjs).
// I numeri sono quelli della coda: 312→voce 246, 313→voce 269, 321→voce 94,
// 327→voce 271 (mappatura del giro 300-327, SCHEDA-CANTIERE.md).
const CRITERI_ENTRATI = [
  { voce: "312", firma: "Il censimento delle app" },
  { voce: "313", firma: "Le app dell'Hub: nucleo condiviso" },
  { voce: "321", firma: "Un agente che pubblica sui social ogni giorno" },
  { voce: "327", firma: "FreeFrame: revisione video self-hosted" },
];
const tabellone = read("docs/TABELLONE.md");
for (const { voce, firma } of CRITERI_ENTRATI) {
  const src = read(`criteri/voce-${voce}.mjs`);
  check(
    src.includes("export const esegui") && src.includes(`export const voce = ${voce}`),
    `criteri/voce-${voce}.mjs esiste ed è eseguibile (${firma})`,
  );
  const rigaTabellone = tabellone.split(/\r?\n/).find((r) => r.includes(`| ${voce} —`));
  check(
    !!rigaTabellone && rigaTabellone.includes("🟢") && rigaTabellone.includes(firma),
    `la voce ${voce} (${firma}) è nel TABELLONE con il criterio verde`,
  );
}

// ── LETTERA 369 (voce 190): IL VERDETTO SULLA PROVENIENZA PLANNER ───────────
// La tranche 0 (docs/MISURA-190-planner-provenienza.md) dà il verdetto (b):
// la provenienza è DETTA nel tipo e registrata su due strati (catalogo con
// cancello permanente + campi Community), col residuo dichiarato. Il criterio
// la misura, e il TABELLONE la conta come riga verde.
{
  const criterio190 = read("criteri/voce-190.mjs");
  check(
    criterio190.includes("export const esegui") &&
      criterio190.includes("export const voce = 190"),
    "criteri/voce-190.mjs esiste ed è eseguibile (il verdetto sulla provenienza Planner)",
  );
  const rigaTabellone190 = read("docs/TABELLONE.md")
    .split(/\r?\n/)
    .find((r) => r.includes("| 190 —"));
  check(
    !!rigaTabellone190 && rigaTabellone190.includes("🟢"),
    "la voce 190 è nel TABELLONE con il criterio verde",
  );
  check(
    roadmap.includes("MISURA-190-planner-provenienza") &&
      roadmap.includes("la provenienza è DETTA e registrata su due strati"),
    "il verdetto della 190 è registrato nella riga della voce 127",
  );
}

console.log(
  `\n${failures.length ? "✗" : "✓"} roadmap consistency: ${
    total - failures.length
  }/${total}`,
);
if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exit(1);
}
