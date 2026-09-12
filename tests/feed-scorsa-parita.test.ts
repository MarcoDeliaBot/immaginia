// ─────────────────────────────────────────────────────────────────────────────
// `feed_scorsa` DEVE ESISTERE IN TRE POSTI, E DIRE LA STESSA COSA.
//
// Lo schema drizzle, la rete di sicurezza (`ensure*`) e la migrazione manuale.
// Se una colonna sta in due su tre, il difetto e' silenzioso e si scopre tardi:
// `db.select().from(x)` elenca in SQL **tutte** le colonne dichiarate, e una
// che manca nel database fa rispondere 42703 e uccide la query intera. E' il
// guasto che ha spento il Centro assistenza per quattro giorni il 6/8.
//
// `tests/rete-di-sicurezza-schema.test.ts` confronta gia' drizzle con la rete.
// Qui si aggiunge il terzo posto — la migrazione manuale — e la registrazione:
// una funzione `vNN` scritta e mai chiamata e' una migrazione che non esiste.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const schema = leggi("../src/db/schema.ts");
const rete = leggi("../src/db/ensure-product-tables.ts");
const migrazioni = leggi("../src/lib/server/admin-migrations.ts");

const TIPI = "text|boolean|integer|timestamp|serial|jsonb|numeric|bigint|real|date|uuid";

/** Le colonne SQL di una `CREATE TABLE` dentro un testo. */
const colonneCreate = (testo: string, tabella: string): Set<string> => {
  const re = new RegExp(
    `CREATE TABLE IF NOT EXISTS "${tabella}"\\s*\\(([\\s\\S]*?)\\n\\s*\\)`,
    "g",
  );
  const trovate = [...testo.matchAll(re)];
  const fuori = new Set<string>();
  for (const blocco of trovate) {
    for (const c of blocco[1].matchAll(new RegExp(`"(\\w+)"\\s+(?:${TIPI})`, "gi"))) {
      fuori.add(c[1]);
    }
  }
  return fuori;
};

/** Le colonne dichiarate in drizzle per una tabella. */
const colonneDrizzle = (tabella: string): Set<string> => {
  const inizio = schema.indexOf(`pgTable("${tabella}"`);
  assert.ok(inizio > 0, `«${tabella}» non e' dichiarata in schema.ts`);
  // ⚠️ La chiamata pgTable si chiude con `});` (extra a oggetto o nessun
  // extra) oppure con `]);` (extra a array, come feed_scorsa). Finché
  // feed_scorsa era l'ULTIMA tabella del file il primo bastava; dal 12/9
  // (194 T3a) dopo di lei nascono altre tabelle e il taglio onesto cerca
  // entrambe le chiusure a inizio riga.
  const taglio = schema.slice(inizio).search(/\n\}\);|\n\]\);/);
  assert.ok(taglio > 0, `chiusura di «${tabella}» non trovata`);
  const corpo = schema.slice(inizio, inizio + taglio);
  return new Set([...corpo.matchAll(/^\s*\w+\s*:\s*\w+\(\s*"([^"]+)"/gm)].map((m) => m[1]));
};

describe("feed_scorsa: parita' fra i tre posti", () => {
  const daDrizzle = colonneDrizzle("feed_scorsa");
  const daRete = colonneCreate(rete, "feed_scorsa");
  const daMigrazione = colonneCreate(migrazioni, "feed_scorsa");

  it("il riconoscitore ha letto davvero qualcosa", () => {
    // Senza questa, un parser rotto troverebbe tre insiemi vuoti, li
    // dichiarerebbe uguali e scriverebbe verde: la verifica che passa per il
    // motivo sbagliato.
    assert.ok(daDrizzle.size >= 10, `colonne da drizzle: ${daDrizzle.size}`);
    assert.ok(daRete.size >= 10, `colonne dalla rete: ${daRete.size}`);
    assert.ok(daMigrazione.size >= 10, `colonne dalla migrazione: ${daMigrazione.size}`);
  });

  it("drizzle e la rete di sicurezza dichiarano le stesse colonne", () => {
    assert.deepEqual([...daDrizzle].sort(), [...daRete].sort());
  });

  it("la migrazione manuale crea le stesse colonne", () => {
    assert.deepEqual([...daDrizzle].sort(), [...daMigrazione].sort());
  });

  it("la migrazione v59 esiste ED e' registrata", () => {
    assert.ok(/const v59 = async \(\) => \{/.test(migrazioni), "v59 non e' dichiarata");
    assert.ok(/\n  await v59\(\);/.test(migrazioni), "v59 e' scritta ma non chiamata");
    // Una funzione mai chiamata e' una migrazione che non esiste: il pulsante
    // su /admin/migrate girerebbe senza creare niente.
    const chiamate = [...migrazioni.matchAll(/\n  await (v\d+)\(\);/g)].map((m) => m[1]);
    assert.equal(
      new Set(chiamate).size,
      chiamate.length,
      `una migrazione e' chiamata due volte: ${chiamate.join(", ")}`,
    );
  });

  it("«feed_scorsa» e' nell'elenco delle tabelle migrate", () => {
    // E' l'elenco che il pannello mostra come diagnostica: una tabella che non
    // c'e' risulta «da migrare» per sempre, o non risulta affatto.
    assert.ok(/"feed_scorsa",/.test(migrazioni), "manca da MIGRATED_TABLES");
  });

  it("«feed_scorsa» e' nell'elenco MIGRATED_TABLES, che e' il quarto posto", () => {
    // I posti sono quattro, non tre: schema, rete, migrazione E l'elenco che il
    // pannello mostra come diagnostica. Una tabella creata ma non elencata
    // risulta «mai migrata» per sempre, e chi guarda il pannello non lo sa.
    const elenco = migrazioni.slice(
      migrazioni.indexOf("export const MIGRATED_TABLES"),
      migrazioni.indexOf("];", migrazioni.indexOf("export const MIGRATED_TABLES")),
    );
    assert.ok(elenco.length > 100, "MIGRATED_TABLES non e' stato letto: parser rotto");
    assert.ok(
      /"feed_scorsa"/.test(elenco),
      "manca da MIGRATED_TABLES: il pannello la darebbe per non migrata",
    );
  });

  it("la scadenza e' obbligatoria in tutti e due i posti che creano la tabella", () => {
    // Senza `NOT NULL` una riga senza scadenza non scadrebbe mai, e la potatura
    // le lascerebbe li' per sempre: un TTL che non taglia non e' un TTL.
    for (const [dove, testo] of [["rete", rete], ["migrazione", migrazioni]] as const) {
      assert.ok(
        /"scadeIl" timestamp NOT NULL/.test(testo),
        `in ${dove} «scadeIl» non e' obbligatoria`,
      );
      assert.ok(
        !/"scadeIl" timestamp NOT NULL DEFAULT/.test(testo),
        `in ${dove} «scadeIl» ha un valore predefinito: la scadenza la decide il codice`,
      );
    }
  });

  it("il TTL esiste, e' positivo, e c'e' una potatura che lo usa", () => {
    const scorsa = leggi("../src/lib/server/feed-scorsa.ts");
    const durata = /DURATA_SCORSA_MS = ([^;]+);/.exec(scorsa);
    assert.ok(durata, "DURATA_SCORSA_MS non trovata");
    const valore = durata![1]
      .split("*")
      .map((fattore) => Number(fattore.trim()))
      .reduce((totale, fattore) => totale * fattore, 1);
    assert.ok(valore > 0 && valore <= 24 * 60 * 60 * 1000, `TTL fuori scala: ${valore}`);
    assert.ok(
      /DELETE FROM "feed_scorsa" WHERE "scadeIl" </.test(scorsa),
      "manca la potatura: le righe scadute resterebbero, e il consumo crescerebbe in silenzio",
    );
    assert.ok(
      scorsa.indexOf("DELETE FROM") < scorsa.indexOf("INSERT INTO"),
      "la potatura deve girare PRIMA dell'inserimento, o non gira quasi mai",
    );
  });

  it("l'indice sulla scadenza c'e' in entrambi i posti che lo creano", () => {
    for (const [dove, testo] of [["rete", rete], ["migrazione", migrazioni]] as const) {
      assert.ok(
        testo.includes('CREATE INDEX IF NOT EXISTS "feed_scorsa_scadenza_idx"'),
        `l'indice manca nella ${dove}: la potatura leggerebbe tutta la tabella`,
      );
    }
  });
});
