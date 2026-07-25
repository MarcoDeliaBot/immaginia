import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");
const roadmap = read("ROADMAP.md");
const continua = read("CONTINUA.md");
const publicPage = read("src/app/(marketing)/roadmap/page.tsx");
const stato = read("docs/STATO.html");
const legacy = read("docs/immaginia-roadmap.html");
const progressi = read("docs/progressi.html");
const e2e = read("e2e/test-roadmap.mjs");
const audit = read("docs/AUDIT-ROADMAP-2026-07-24.md");

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const version = roadmap.match(/roadmap `([^`]+)`/)?.[1];
check(Boolean(version), "ROADMAP.md espone una versione canonica");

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
check(
  roadmap.includes("Terzo split") &&
    roadmap.includes("MUSA V2") &&
    roadmap.includes("Quest V2") &&
    roadmap.includes("Pipeline stile Trello | ⬜"),
  "i residui realmente aperti restano preservati",
);
check(
  roadmap.includes("RELEASE 2026.07.24-13 — notifica ticket") &&
    roadmap.includes("Editor delle pagine statiche in Admin") &&
    continua.includes("notifica ticket e piano editor pagine") &&
    stato.includes("Notifica sul link Ticket") &&
    publicPage.includes("quanti aspettano una risposta") &&
    // La voce "Modificare le pagine dal pannello" è uscita da `planned` ed è
    // entrata in `delivered`: ora la richiesta è costruita, non pianificata.
    publicPage.includes("Le pagine del sito si modificano dal pannello") &&
    e2e.includes("quanti aspettano una risposta"),
  "le due richieste del 24/7 sono registrate ovunque",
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
    publicPage.includes("Console antifrode") &&
    publicPage.includes("MUSA V2") &&
    publicPage.includes("Attestati verificabili") &&
    publicPage.includes("Quinto split") &&
    e2e.includes("Sfide della settimana"),
  "i cinque blocchi 1-5 risultano chiusi ovunque e la coda è avanzata",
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
    publicPage.includes("Cosa posso fare autonomamente") &&
    e2e.includes("Cosa posso fare autonomamente"),
  "protocollo di consegna e coda autonoma sono registrati ovunque",
);

console.log(
  `\n${failures.length ? "✗" : "✓"} roadmap consistency: ${
    total - failures.length
  }/${total}`,
);
if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exit(1);
}
