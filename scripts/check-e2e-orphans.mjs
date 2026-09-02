import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// NESSUNA PROVA DIMENTICATA (27/7).
//
// ── PERCHÉ ESISTE ──
// Una verifica del repository ha trovato **23 file di prova su 119 che non
// giravano da nessuna parte**: non erano citati in nessuno script di
// `package.json`, quindi né la CI né `npm run staging` li avevano mai aperti.
// Non erano rottami: rilanciandoli a mano, dodici passavano al primo colpo —
// 156 controlli su like, follow, amicizie, profilo, 32 lingue, moderazione dei
// commenti — e nessuno li stava incassando. Altri erano rimasti indietro
// rispetto al prodotto e dicevano rosso su funzioni sane.
//
// Il guasto peggiore però è un altro: un test che non gira non è «neutro», è
// una copertura che TUTTI credono di avere. Chi legge `e2e/` conta 119 file e
// si fida.
//
// ── PERCHÉ NON BASTAVA IL CONTROLLO CHE C'ERA ──
// `check-roadmap-consistency.mjs` proteggeva **un solo file per nome**
// (`test-social.mjs`), aggiunto il giorno in cui era stato tolto dagli script.
// Proteggere un nome alla volta significa accorgersi del problema una volta
// per file, sempre dopo. Qui la regola è generale: se il file esiste, deve
// girare.
//
// ── ECCEZIONI ──
// Una sola, e non è un test: `smoke-env.mjs` è il modulo di configurazione che
// gli smoke importano. L'elenco è chiuso apposta — un'eccezione facile da
// allungare è il modo in cui questo controllo smetterebbe di servire.
// ─────────────────────────────────────────────────────────────────────────────

const root = process.cwd();
const e2eDir = path.join(root, "e2e");
const packageJson = readFileSync(path.join(root, "package.json"), "utf8");

/** Non sono prove: sono impalcatura importata dalle prove. */
const NON_SONO_PROVE = new Map([
  ["smoke-env.mjs", "modulo di configurazione condiviso, importato dagli smoke"],
  ["run.mjs", "il runner che ESEGUE le prove"],
]);

const failures = [];
const report = [];

const file = (nome) => readFileSync(path.join(e2eDir, nome), "utf8");

const prove = readdirSync(e2eDir)
  .filter((nome) => /^(test|smoke)-.+\.(mjs|ts)$/.test(nome))
  .filter((nome) => !NON_SONO_PROVE.has(nome))
  .sort();

// ── 1) Ogni prova è citata da uno script che qualcuno esegue ──
const orfane = prove.filter((nome) => !packageJson.includes(`e2e/${nome}`));
if (orfane.length) {
  failures.push("prove orfane");
  report.push(
    `FAIL · ${orfane.length} prove non sono citate in package.json, quindi non girano mai:`,
  );
  for (const nome of orfane) report.push(`         · e2e/${nome}`);
  report.push(
    "         Aggiungile alla suite giusta (test:e2e:*) oppure cancellale:",
  );
  report.push(
    "         un file che nessuno esegue è copertura che tutti credono di avere.",
  );
} else {
  report.push(`PASS · tutte le ${prove.length} prove sono citate in package.json`);
}

// ── 1b) «Citata» non vuol dire «ESEGUITA»: le chiavi doppie di package.json ──
// ⚠️ MISURATO IL 2/9, ED È IL DIFETTO CHE QUESTO CANCELLO NON VEDEVA. package.json
// aveva `test:e2e:smoke` scritta QUATTRO volte e `test:e2e:editor-color` DUE, con
// liste di prove diverse. In JSON l'ultima chiave vince e le altre spariscono, ma
// il controllo qui sopra legge `packageJson` come TESTO e le vedeva tutte: la riga
// «tutte le prove sono citate» usciva VERDE mentre TREDICI prove non venivano
// eseguite da nessuno — e nel riepilogo della pubblicazione comparivano come suite
// rosse «senza controllo nominato». Un cancello che legge la scatola invece del
// numero è peggio di un cancello che manca: mente con l'autorevolezza di un verde.
// Qui si guarda l'OGGETTO, cioè quello che `npm` esegue davvero.
const scripts = JSON.parse(packageJson).scripts ?? {};

/** Il testo del solo blocco `"scripts"`, ritagliato contando le graffe. */
const bloccoScripts = (() => {
  const i = packageJson.indexOf('"scripts": {');
  if (i < 0) return "";
  let profondita = 0;
  for (let k = packageJson.indexOf("{", i); k < packageJson.length; k += 1) {
    if (packageJson[k] === "{") profondita += 1;
    else if (packageJson[k] === "}") {
      profondita -= 1;
      if (profondita === 0) return packageJson.slice(i, k);
    }
  }
  return "";
})();

const chiaviScritte = [...bloccoScripts.matchAll(/\n\s+"([^"]+)":/g)].map((m) => m[1]);
const doppie = [...new Set(chiaviScritte.filter((k, i) => chiaviScritte.indexOf(k) !== i))];
if (doppie.length) {
  failures.push("chiavi doppie in package.json");
  report.push(
    `FAIL · package.json definisce ${doppie.length} script più di una volta: ${doppie.join(", ")}`,
  );
  report.push(
    "         npm ne esegue UNA sola, l'ultima: le altre sono copertura immaginaria.",
  );
} else {
  report.push(`PASS · nessuno script è definito due volte (${chiaviScritte.length} letti)`);
}

// E la rete sotto, che regge anche se le chiavi doppie sparissero per altre vie:
// una prova citata nel testo ma non raggiungibile dall'OGGETTO non gira mai.
const raggiungibili = new Set(
  [
    ...Object.values(scripts)
      .join(" ")
      .matchAll(/e2e\/([A-Za-z0-9._-]+\.(?:mjs|ts))/g),
  ].map((m) => m[1]),
);
const morte = prove.filter(
  (nome) => packageJson.includes(`e2e/${nome}`) && !raggiungibili.has(nome),
);
if (morte.length) {
  failures.push("prove citate ma non eseguite");
  report.push(
    `FAIL · ${morte.length} prove sono CITATE in package.json ma nessuno script le esegue:`,
  );
  for (const nome of morte) report.push(`         · e2e/${nome}`);
  report.push("         Di solito è una chiave scritta due volte: vince l'ultima.");
} else {
  report.push(
    `PASS · le ${raggiungibili.size} prove citate sono davvero raggiungibili da npm`,
  );
}

// ⚠️ CONTROLLO POSITIVO delle due sonde qui sopra, su un package.json finto: se
// non riconoscono il difetto quando c'è per costruzione, i due PASS non vogliono
// dire niente. È la stessa regola che questo repo pretende dalle prove.
{
  const finto = [
    "{",
    '  "scripts": {',
    '    "a": "node e2e/test-uno.mjs",',
    '    "a": "node e2e/test-due.mjs"',
    "  }",
    "}",
  ].join("\n");
  const blocco = finto.slice(finto.indexOf('"scripts": {'), finto.lastIndexOf("}"));
  const chiavi = [...blocco.matchAll(/\n\s+"([^"]+)":/g)].map((m) => m[1]);
  const doppieFinte = chiavi.filter((k, i) => chiavi.indexOf(k) !== i);
  const vive = new Set(
    [
      ...Object.values(JSON.parse(finto).scripts)
        .join(" ")
        .matchAll(/e2e\/([A-Za-z0-9._-]+\.(?:mjs|ts))/g),
    ].map((m) => m[1]),
  );
  if (doppieFinte.length !== 1 || vive.has("test-uno.mjs") || !vive.has("test-due.mjs")) {
    failures.push("sonda delle chiavi doppie rotta");
    report.push(
      "FAIL · controllo positivo: la sonda non riconosce una chiave doppia costruita apposta",
    );
  } else {
    report.push(
      "PASS · controllo positivo: su una chiave doppia finta le due sonde scattano",
    );
  }
}

// ── 2) Nessun percorso del vecchio sandbox ──
// Nove prove salvavano gli screenshot in `/root/progetto-canva/`: sul computer
// di sviluppo Playwright creava la cartella e non se ne accorgeva nessuno, ma
// il runner della CI non è root — lì la scrittura fallisce e il test muore
// PRIMA delle sue asserzioni. Era una delle ragioni per cui restavano fuori.
const conSandbox = prove.filter((nome) => /["'`]\/root\//.test(file(nome)));
if (conSandbox.length) {
  failures.push("percorsi del sandbox");
  report.push(
    `FAIL · percorso assoluto del vecchio sandbox in: ${conSandbox
      .map((n) => `e2e/${n}`)
      .join(", ")}`,
  );
  report.push("         Gli artefatti vanno in `e2e/out-*.png` (già in .gitignore).");
} else {
  report.push("PASS · nessun percorso del vecchio sandbox negli artefatti");
}

// ── 3) Le suite non citano file che non esistono ──
// Il difetto speculare: uno script che nomina un file cancellato fallisce in CI
// con un errore che sembra un guasto del prodotto.
const citate = [...packageJson.matchAll(/e2e\/([A-Za-z0-9._-]+\.(?:mjs|ts))/g)].map(
  (m) => m[1],
);
const fantasma = [...new Set(citate)].filter(
  (nome) => !existsSync(path.join(e2eDir, nome)),
);
if (fantasma.length) {
  failures.push("prove citate ma inesistenti");
  report.push(
    `FAIL · package.json cita file che non esistono: ${fantasma
      .map((n) => `e2e/${n}`)
      .join(", ")}`,
  );
} else {
  report.push("PASS · ogni file citato negli script esiste davvero");
}

// ── 4) Il gate delle release non deve controllare due volte la stessa cosa ──
// `check-roadmap-consistency.mjs` aveva SEI controlli i cui commenti dicevano
// di proteggere le release 17, 19, 20, 21, 23 e 24: tutti e sei asseriva­no la
// stessa identica stringa, `RELEASE 2026.07.26-24`. Le altre cinque release
// esistevano nella roadmap ma nessuno le guardava — cancellarne una avrebbe
// lasciato il gate verde. È la trappola che il progetto si è scritto da solo in
// CLAUDE.md: «una verifica che passa per il motivo sbagliato è peggio di una
// che manca», perché quella che manca si vede.
const gate = readFileSync(
  path.join(root, "scripts/check-roadmap-consistency.mjs"),
  "utf8",
);
const conteggi = new Map();
for (const [, versione] of gate.matchAll(
  /roadmap\.includes\("RELEASE (\d{4}\.\d{2}\.\d{2}-\d+)/g,
)) {
  conteggi.set(versione, (conteggi.get(versione) ?? 0) + 1);
}
const ripetute = [...conteggi].filter(([, n]) => n > 1);
if (ripetute.length) {
  failures.push("controlli di release duplicati");
  report.push(
    `FAIL · check-roadmap-consistency: ${ripetute
      .map(([v, n]) => `RELEASE ${v} verificata ${n} volte`)
      .join(", ")}`,
  );
  report.push(
    "         Ogni controllo deve nominare LA SUA release: se due la nominano",
  );
  report.push(
    "         uguale, una delle due release non è protetta da nessuno.",
  );
} else {
  report.push(
    `PASS · ogni release ha il suo controllo (${conteggi.size} distinte, nessuna doppia)`,
  );
}

// ── 5) IL NUMERO SCRITTO IN STATO.html È QUELLO DERIVATO QUI (2/8) ──────────
// `docs/STATO.html` vantava «153 prove e2e, tutte citate in package.json»
// mentre qui ne risultavano **158**. Il fastidioso non è lo scarto: è che il
// numero era derivabile — lo deriva questo script, riga 48 — e stava scritto a
// mano cinque righe sotto una card che dice, testualmente, «un numero che
// nessuno deriva non si scrive». Era vero anche per quello.
//
// Si controlla la CIFRA accanto alla parola, non la parola: cercare «prove
// e2e» direbbe soltanto che la frase c'è ancora.
const statoHtml = readFileSync(path.join(root, "docs/STATO.html"), "utf8");
const dichiarate = statoHtml.match(/<b>(\d+)<\/b>\s*prove e2e/);
if (!dichiarate) {
  failures.push("conteggio prove assente da STATO.html");
  report.push(
    "FAIL · docs/STATO.html non dichiara piu' quante prove e2e ci sono",
  );
} else if (Number(dichiarate[1]) !== prove.length) {
  failures.push("conteggio prove disallineato");
  report.push(
    `FAIL · docs/STATO.html dice ${dichiarate[1]} prove e2e, ma ce ne sono ${prove.length}`,
  );
  report.push(
    "         Il numero si deriva da questo script: aggiorna la card, non il gate.",
  );
} else {
  report.push(
    `PASS · docs/STATO.html porta il conteggio vero delle prove (${prove.length})`,
  );
}

console.log(report.join("\n"));
if (failures.length) {
  console.error(`\n✗ prove e2e: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\n✓ prove e2e: nessuna dimenticata, nessuna inventata.");
