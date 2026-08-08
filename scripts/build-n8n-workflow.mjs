// ─────────────────────────────────────────────────────────────────────────────
// GENERA IL WORKFLOW n8n DALLA FONTE (4/8, voce 9).
//
// ── PERCHÉ SI GENERA E NON SI SCRIVE ──
// Un workflow n8n è un JSON con dentro del codice JavaScript. Scritto a mano,
// quel codice sarebbe **una copia** di `src/features/templates/n8n-payload.ts`:
// stessa cosa in due posti, che è il difetto già pagato coi due cataloghi di
// icone (3/8). Qui il codice viene **estratto dal modulo vero**, quello che ha
// gli unitari, e infilato nel nodo «Code». Se il modulo cambia, si rigenera.
//
// Con `--check` non scrive: verifica che il file su disco sia ancora quello che
// nascerebbe adesso. È il gate che impedisce ai due di divergere in silenzio.
//
// Uso:
//   node scripts/build-n8n-workflow.mjs           → scrive n8n/template-factory.json
//   node scripts/build-n8n-workflow.mjs --check    → esce 1 se è disallineato
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = process.cwd();
const SORGENTE = resolve(root, "src/features/templates/n8n-payload.ts");
const USCITA = resolve(root, "n8n/template-factory.json");

// ── Il codice del nodo «Code», estratto dal modulo ──────────────────────────
// Si prendono le tre funzioni e si tolgono le parole di TypeScript, perché n8n
// esegue JavaScript puro. Non è una riscrittura: è lo stesso testo, senza tipi.
// ⚠️ I FINE-RIGA SI NORMALIZZANO SUBITO, e non è pignoleria da Windows.
// Le sostituzioni qui sotto cercano `\n}\n` (riga 33): su un checkout con
// CRLF il testo vero è `\r\n}\r\n`, quindi **non combaciano** — e la
// `interface SemeTemplate` sopravvive dentro un campo che n8n esegue come
// JavaScript. `interface` non è JavaScript valido: il nodo Code si romperebbe
// alla prima esecuzione, e il difetto non lo vedrebbe nessuno qui.
//
// Il sintomo era peggiore della causa: su Windows il cancello diceva sempre
// «disallineato», e chi lo prendeva sul serio rigenerava il file —
// **peggiorandolo**, perché il gate confronta il generato col committato e
// diventa verde su qualunque schifezza il generatore produca. Un cancello che
// si accontenta di «coincide con quello che genero adesso» è verde anche
// quando genero spazzatura: l'8/8 ci sono cascato e ho annullato la modifica
// solo dopo aver letto il diff.
//
// La prova che la correzione è giusta è che dopo di essa `git diff n8n/`
// resta **vuoto**: l'uscita torna identica a quella prodotta su una macchina
// con LF.
const modulo = readFileSync(SORGENTE, "utf8").replace(/\r\n/g, "\n");
const corpoFunzioni = modulo
  // via i commenti di testa (restano quelli dentro le funzioni)
  .replace(/^[\s\S]*?export const MISURA_MIN/, "const MISURA_MIN")
  // via le dichiarazioni di tipo, che a runtime non esistono
  .replace(/export interface SemeTemplate \{[\s\S]*?\n\}\n/, "")
  .replace(/export /g, "")
  .replace(/: SemeTemplate/g, "")
  .replace(/: string \| null/g, "")
  .replace(/: unknown\[\]/g, "")
  .replace(/: string/g, "")
  .replace(/ as const/g, "")
  .replace(/<[^<>()\n]*>\(/g, "(");

const codiceNodo = `${corpoFunzioni}

// ── Il pezzo che n8n esegue davvero ─────────────────────────────────────────
// Ogni riga in ingresso è un seme; ogni riga in uscita è un corpo pronto per
// POST /api/templates/ingest. Un seme sbagliato NON ferma gli altri: si segna
// e si prosegue, perché una riga storta in un foglio di calcolo non deve
// buttare via il lavoro delle altre venti.
const fuori = [];
for (const item of $input.all()) {
  const seme = item.json;
  const motivo = controllaSeme(seme);
  if (motivo) {
    fuori.push({ json: { scartato: true, nome: seme?.nome ?? "(senza nome)", motivo } });
    continue;
  }
  fuori.push({ json: corpoIngest(seme) });
}
return fuori;`;

const workflow = {
  name: "Immaginia · fabbrica template",
  nodes: [
    {
      parameters: {},
      id: "avvio-manuale",
      name: "Avvio a mano",
      type: "n8n-nodes-base.manualTrigger",
      typeVersion: 1,
      position: [0, 0],
    },
    {
      parameters: {
        // I semi di prova: si sostituiscono con un foglio, un database o un
        // nodo AI. Il resto del workflow non cambia.
        jsCode:
          'return [\n  { json: { nome: "Saldi estivi", larghezza: 1080, altezza: 1080, titolo: "SALDI", sottotitolo: "fino al 50%", sfondo: "#0f1115", testo: "#ffffff" } },\n  { json: { nome: "Aperti oggi", larghezza: 1080, altezza: 1350, titolo: "APERTI OGGI", sottotitolo: "9:00 - 19:00", sfondo: "#1d4ed8", testo: "#ffffff" } },\n];',
      },
      id: "semi",
      name: "I semi",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [220, 0],
    },
    {
      parameters: { jsCode: codiceNodo },
      id: "corpo",
      name: "Costruisci il corpo",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [440, 0],
      notes:
        "GENERATO da scripts/build-n8n-workflow.mjs a partire da src/features/templates/n8n-payload.ts — non modificare a mano: si rigenera.",
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $env.IMMAGINIA_URL || 'https://www.immaginia.com' }}/api/templates/ingest",
        sendHeaders: true,
        headerParameters: {
          parameter: [{ name: "x-admin-key", value: "={{ $env.IMMAGINIA_ADMIN_KEY }}" }],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify($json) }}",
        options: { response: { response: { neverError: false } } },
      },
      id: "ingest",
      name: "Manda a Immaginia",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [660, 0],
      // ⚠️ I semi scartati non si mandano: il nodo precedente li marca, e questo
      // li salta. Mandarli darebbe un 400 per ogni riga storta, cioè rumore.
      alwaysOutputData: false,
    },
  ],
  connections: {
    "Avvio a mano": { main: [[{ node: "I semi", type: "main", index: 0 }]] },
    "I semi": { main: [[{ node: "Costruisci il corpo", type: "main", index: 0 }]] },
    "Costruisci il corpo": {
      main: [[{ node: "Manda a Immaginia", type: "main", index: 0 }]],
    },
  },
  settings: { executionOrder: "v1" },
};

const testo = `${JSON.stringify(workflow, null, 2)}\n`;

if (process.argv.includes("--check")) {
  if (!existsSync(USCITA)) {
    console.error("FAIL · n8n/template-factory.json non esiste: rigeneralo");
    process.exit(1);
  }
  // ⚠️ SI CONFRONTA IL CONTENUTO, NON I FINE-RIGA (8/8, seconda puntata).
  // Il 8/8 mattina si era normalizzato il file SORGENTE, perche' con i CRLF le
  // sostituzioni che tolgono i tipi non combaciavano. Restava pero' questo
  // confronto, che e' l'altra meta' dello stesso problema: git consegna il JSON
  // con i fine-riga della piattaforma, il generatore lo scrive sempre con LF, e
  // su un checkout Windows i due testi differiscono **senza che una sola parola
  // sia diversa**. Il gate diceva «disallineato» a chi non aveva toccato
  // niente — e la reazione ovvia, rigenerare, e' esattamente quella che la
  // mattina aveva quasi fatto finire del TypeScript dentro un campo JavaScript.
  // Un cancello che grida al lupo insegna a non ascoltarlo.
  const suDisco = readFileSync(USCITA, "utf8").replace(/\r\n/g, "\n");
  if (suDisco !== testo) {
    console.error(
      "FAIL · n8n/template-factory.json è disallineato dal modulo.\n" +
        "       Il codice dentro il workflow deriva da n8n-payload.ts: rigeneralo con\n" +
        "       node scripts/build-n8n-workflow.mjs",
    );
    process.exit(1);
  }
  console.log("OK · il workflow n8n combacia con il modulo che lo genera");
  process.exit(0);
}

mkdirSync(dirname(USCITA), { recursive: true });
writeFileSync(USCITA, testo);
console.log(`Scritto ${USCITA}`);
