import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CODICE DENTRO IL WORKFLOW n8n DEVE ESSERE JAVASCRIPT (8/8)
//
// ── COS'È SUCCESSO ──
// `n8n/template-factory.json` contiene, dentro il campo `jsCode`, il codice che
// n8n **esegue**. Lo genera `scripts/build-n8n-workflow.mjs` estraendolo dal
// modulo TypeScript vero e togliendo i tipi.
//
// Le sostituzioni che tolgono i tipi cercavano `\n}\n`. Su un checkout Windows
// il testo è `\r\n}\r\n`: **non combaciavano**, e la `interface SemeTemplate`
// sopravviveva dentro il campo. `interface` non è JavaScript: il nodo Code si
// sarebbe rotto alla prima esecuzione vera.
//
// ⚠️ E LA PARTE PEGGIORE È IL CANCELLO, non il difetto. Il controllo esistente
// confronta il file generato con quello committato — quindi **rigenerare lo
// fa diventare verde su qualunque cosa il generatore produca**, spazzatura
// compresa. L'8/8 ci sono cascato: ho letto «disallineato», ho rigenerato, il
// cancello è passato, e solo leggendo il diff ho visto che avevo appena
// scritto TypeScript dentro un campo JavaScript. Un cancello che si accontenta
// di «coincide con ciò che genero adesso» non misura la correttezza: misura
// la sua stessa uscita.
//
// Questa prova guarda il CONTENUTO, non la coincidenza: qualunque sia la causa
// — un fine-riga, una sostituzione cambiata, un tipo nuovo — se nel campo
// finisce qualcosa che non è JavaScript, diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────

const workflow = JSON.parse(
  readFileSync(new URL("../n8n/template-factory.json", import.meta.url), "utf8"),
) as { nodes: { parameters?: { jsCode?: string } }[] };

const codice = workflow.nodes
  .map((n) => n.parameters?.jsCode ?? "")
  .filter(Boolean)
  .join("\n");

test("il workflow contiene davvero del codice da eseguire", () => {
  // Senza questa riga, tutte le altre passerebbero su una stringa vuota — la
  // «verifica che passa per il motivo sbagliato» applicata a un controllo
  // positivo mancante.
  assert.ok(codice.length > 500, `il campo jsCode ha ${codice.length} caratteri`);
  assert.match(codice, /const controllaSeme/);
  assert.match(codice, /return fuori;/);
});

test("⚠️ nessun avanzo di TypeScript: n8n lo esegue come JavaScript", () => {
  const avanzi = [
    [/\binterface\s+\w+/, "una `interface`"],
    [/:\s*(number|string|boolean|unknown)\b/, "un'annotazione di tipo"],
    [/\bas const\b/, "un `as const`"],
    [/\bexport\s/, "un `export`"],
  ] as const;
  const trovati = avanzi.filter(([re]) => re.test(codice)).map(([, cosa]) => cosa);
  assert.deepEqual(trovati, [], `nel codice eseguito da n8n c'è ${trovati.join(", ")}`);
});

test("⚠️ nessun ritorno a capo Windows dentro il codice", () => {
  // È la causa vera del difetto dell'8/8: con i CRLF le sostituzioni che
  // tolgono i tipi non combaciano più. Il `\r` qui dentro non è un problema
  // estetico — è il sintomo che il generatore ha letto un file non
  // normalizzato, e quindi che i tipi potrebbero essere passati.
  assert.ok(!codice.includes("\r"), "il codice contiene CRLF: il generatore non normalizza");
});

test("il generatore normalizza i fine-riga prima di ritagliare", () => {
  // La causa, non solo il sintomo: se qualcuno togliesse questa riga il file
  // resterebbe giusto finché non lo rigenera qualcuno su Windows.
  const gen = readFileSync(
    new URL("../scripts/build-n8n-workflow.mjs", import.meta.url),
    "utf8",
  );
  assert.match(gen, /readFileSync\(SORGENTE, "utf8"\)\.replace\(\/\\r\\n\/g, "\\n"\)/);
});

test("⚠️ e anche il CONFRONTO normalizza, o grida al lupo su Windows", () => {
  // L'altra metà dello stesso problema, trovata l'8/8 sera. Normalizzare solo
  // la sorgente non basta: `--check` confronta il file su disco col testo
  // generato, git consegna il JSON coi fine-riga della piattaforma e il
  // generatore scrive sempre LF. Su un checkout Windows i due testi
  // differiscono **senza che una sola parola sia diversa**, e il cancello dice
  // «disallineato» a chi non ha toccato niente.
  //
  // ⚠️ Non è un fastidio estetico: la reazione ovvia a quel messaggio è
  // rigenerare il file, ed è esattamente la mossa che la mattina dell'8/8 ha
  // quasi fatto finire del TypeScript dentro un campo che n8n esegue come
  // JavaScript. Un cancello che grida al lupo insegna a non ascoltarlo.
  const gen = readFileSync(
    new URL("../scripts/build-n8n-workflow.mjs", import.meta.url),
    "utf8",
  );
  assert.match(gen, /readFileSync\(USCITA, "utf8"\)\.replace\(\/\\r\\n\/g, "\\n"\)/);
});

test("il codice si legge come JavaScript valido", () => {
  // La prova più diretta: se non è JavaScript, `new Function` lancia. Non lo
  // ESEGUE — lo compila e basta, quindi non tocca niente.
  // `$input` è la variabile che n8n inietta: la si dichiara come parametro.
  assert.doesNotThrow(() => {
    // eslint-disable-next-line no-new-func
    new Function("$input", codice);
  }, "il codice dentro il workflow non compila come JavaScript");
});
