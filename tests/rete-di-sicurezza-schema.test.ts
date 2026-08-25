import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LA RETE DI SICUREZZA DEVE BASTARE DAVVERO (6/8, difetto segnalato da un cliente)
//
// ── COS'È SUCCESSO ──
// Il 2/8 la colonna `roadmapTitolo` è entrata in `schema.ts` e nella migrazione
// MANUALE v37. Non è entrata in `ensureSupportTables()`. Per quattro giorni il
// Centro assistenza ha risposto «Il supporto non è disponibile in questo
// momento» a chiunque, con il database perfettamente sano.
//
// Il meccanismo è questo, e vale per QUALUNQUE tabella:
// `db.select().from(x)` non chiede `SELECT *` — elenca in SQL **tutte** le
// colonne dichiarate nello schema drizzle. Una sola colonna assente dal
// database fa rispondere a Postgres `42703` e uccide la query intera, anche se
// quella colonna non serviva a nessuno.
//
// ── PERCHÉ UN CONTROLLO E NON «STIAMO PIÙ ATTENTI» ──
// Le funzioni `ensure*Tables()` esistono per **non** dipendere da un clic
// manuale su `/admin/migrate`. È una promessa, e una promessa che nessuno
// verifica invecchia in silenzio: qui è invecchiata di quattro giorni e l'ha
// scoperta un cliente, non noi. Chi aggiunge una colonna a una tabella di
// prodotto non deve *ricordarsi* di aggiornare anche la rete — deve trovarsi
// un rosso addosso se non lo fa.
//
// ⚠️ Il controllo deve fallire anche quando è il PARSER a rompersi. Un
// riconoscitore che smette di trovare tabelle troverebbe zero differenze e
// scriverebbe verde — la «verifica che passa per il motivo sbagliato» del 27/7.
// Per questo si asserisce prima di tutto che abbia letto qualcosa di sensato.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const schema = leggi("../src/db/schema.ts");
const rete = leggi("../src/db/ensure-product-tables.ts");

/** Dallo schema drizzle: nome SQL della tabella → colonne SQL dichiarate. */
const tabelleDrizzle = (): Map<string, Set<string>> => {
  const out = new Map<string, Set<string>>();
  const re = /export const \w+\s*=\s*pgTable\(\s*"([^"]+)"\s*,\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(schema))) {
    // Corpo bilanciato: la definizione contiene graffe annidate (default,
    // riferimenti), quindi un `}` qualsiasi non è la fine.
    let i = re.lastIndex - 1;
    let prof = 0;
    let fine = i;
    for (; i < schema.length; i++) {
      if (schema[i] === "{") prof++;
      else if (schema[i] === "}") {
        prof--;
        if (prof === 0) {
          fine = i;
          break;
        }
      }
    }
    const corpo = schema.slice(re.lastIndex, fine);
    const cols = new Set<string>();
    // `nomeTs: tipo("nomeSql", …)` — conta il nome SQL, che è quello che
    // finisce nella query.
    for (const c of corpo.matchAll(/^\s*\w+\s*:\s*\w+\(\s*"([^"]+)"/gm)) cols.add(c[1]);
    out.set(m[1], cols);
  }
  return out;
};

/** Dalla rete: tabella → colonne che sa creare, e la funzione che la copre. */
const tabelleRete = (): Map<string, { cols: Set<string>; funzione: string }> => {
  const out = new Map<string, { cols: Set<string>; funzione: string }>();
  const funzioni = [...rete.matchAll(/export const (ensure\w+)\s*=/g)].map((x) => ({
    nome: x[1],
    da: x.index ?? 0,
    a: rete.length,
  }));
  funzioni.forEach((f, k) => {
    if (k + 1 < funzioni.length) f.a = funzioni[k + 1].da;
  });
  // ⚠️ `bigserial` PRIMA di `bigint`/`serial`: e' un tipo a se' in Postgres
  // (project_ops.seq, 25/8) e nessuna delle due alternative corte lo copre —
  // senza, il riconoscitore non conta una colonna che la CREATE TABLE crea
  // davvero, e il rosso accusa la rete di un buco che non ha.
  const TIPI = "text|boolean|integer|timestamp|bigserial|serial|jsonb|numeric|bigint|real|date|uuid";
  for (const f of funzioni) {
    const blocco = rete.slice(f.da, f.a);
    for (const ct of blocco.matchAll(/CREATE TABLE IF NOT EXISTS "([^"]+)"\s*\(([\s\S]*?)\n\s*\)/g)) {
      const cols = new Set(
        [...ct[2].matchAll(new RegExp(`"(\\w+)"\\s+(?:${TIPI})`, "gi"))].map((x) => x[1]),
      );
      out.set(ct[1], { cols, funzione: f.nome });
    }
    for (const ac of blocco.matchAll(/ALTER TABLE "([^"]+)" ADD COLUMN IF NOT EXISTS "(\w+)"/g)) {
      if (!out.has(ac[1])) out.set(ac[1], { cols: new Set(), funzione: f.nome });
      out.get(ac[1])!.cols.add(ac[2]);
    }
  }
  return out;
};

test("il riconoscitore legge davvero i due file (senza, un verde non direbbe niente)", () => {
  const drizzle = tabelleDrizzle();
  const bootstrap = tabelleRete();
  assert.ok(drizzle.size >= 30, `tabelle lette dallo schema: ${drizzle.size}`);
  assert.ok(bootstrap.size >= 10, `tabelle lette dalla rete: ${bootstrap.size}`);
  // E le colonne, non solo i nomi: un corpo mal ritagliato darebbe tabelle
  // senza colonne, e ogni confronto risulterebbe soddisfatto.
  for (const [nome, cols] of drizzle) {
    assert.ok(cols.size > 0, `la tabella «${nome}» risulta senza colonne: parser rotto`);
  }
});

test("ogni colonna dichiarata è creabile dalla rete di sicurezza che copre la tabella", () => {
  const drizzle = tabelleDrizzle();
  const bootstrap = tabelleRete();
  const mancanti: string[] = [];
  for (const [tabella, { cols, funzione }] of bootstrap) {
    const dichiarate = drizzle.get(tabella);
    if (!dichiarate) continue; // tabella creata dalla rete e non in drizzle: legittimo
    for (const c of dichiarate) {
      if (!cols.has(c)) mancanti.push(`${tabella}.${c} (la copre ${funzione})`);
    }
  }
  assert.deepEqual(
    mancanti,
    [],
    // Il messaggio dice cosa fare, perché chi lo legge sta scoprendo la regola
    // adesso: il rosso arriva mesi dopo che la regola è stata scritta.
    `Queste colonne sono nello schema drizzle ma la rete di sicurezza non le sa creare.\n` +
      `In produzione ogni \`db.select().from(<tabella>)\` muore con 42703 finché\n` +
      `qualcuno non lancia a mano /admin/migrate.\n` +
      `Aggiungi un \`ALTER TABLE … ADD COLUMN IF NOT EXISTS\` in\n` +
      `src/db/ensure-product-tables.ts, nella funzione indicata:\n  ` +
      mancanti.join("\n  "),
  );
});

test("la tabella dei ticket è coperta, colonna per colonna (è quella che si è rotta)", () => {
  const drizzle = tabelleDrizzle();
  const bootstrap = tabelleRete();
  const dichiarate = drizzle.get("ticket");
  const coperte = bootstrap.get("ticket");
  assert.ok(dichiarate, "la tabella «ticket» non è più nello schema drizzle");
  assert.ok(coperte, "la tabella «ticket» non è più coperta da nessuna rete");
  // Il caso concreto del 6/8, fissato per nome: se qualcuno riscrive la rete e
  // riperde proprio questa, il rosso lo dice senza far ragionare nessuno.
  assert.ok(
    coperte!.cols.has("roadmapTitolo"),
    "«roadmapTitolo» è tornata fuori dalla rete: è il difetto del 6/8, identico",
  );
  assert.equal(
    [...dichiarate!].filter((c) => !coperte!.cols.has(c)).length,
    0,
    "una colonna dei ticket non è creabile dalla rete",
  );
});
