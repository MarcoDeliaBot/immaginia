// ─────────────────────────────────────────────────────────────────────────────
// IL DATABASE FINTO LOCALE (voci 191/192, 26/8) — un Postgres VERO (PGlite,
// Postgres compilato in WASM) dietro un finto endpoint HTTP di Neon.
//
// ── PERCHÉ ESISTE ──
// Su questo clone il «.env vero» non c'è (misurato il 7/8, CLAUDE.md): nessuna
// DATABASE_URL raggiunge Neon, quindi «provato in locale» per qualunque cosa
// tocchi il database era semplicemente impossibile — le verifiche si facevano
// in produzione, dal pannello. Questo script chiude quel buco per le PROVE:
// l'app parla il protocollo HTTP di Neon senza saperlo (il driver
// @neondatabase/serverless manda POST {query, params} e rilegge
// {fields, rows, rowCount}), e qui quello stesso protocollo viene servito da
// un Postgres locale. L'app di produzione non cambia di una virgola: il
// dirottamento avviene solo se qualcuno imposta DB_LOCALE_FINTO (vedi
// src/db/drizzle.ts), una variabile che nei deployment non esiste.
//
// ── CHE COSA NON È ──
// Non è un ambiente di sviluppo con dati veri e non vuole diventarlo: è il
// banco su cui si prova la MECCANICA (migrazioni, semina, riparazione,
// catalogo) prima di lanciare i comandi in produzione. I dati dentro sono
// finti e usa e getta.
//
// Uso:
//   node scripts/db-locale-finto.mjs [--porta=4499] [--dati=/tmp/pgdata]
//
// All'avvio applica le migrazioni drizzle/*.sql (spezzate su
// «--> statement-breakpoint»), poi serve:
//   POST /sql               una query {query, params} o un lotto {queries:[…]}
//
// La app si avvia con:
//   DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto \
//   DB_LOCALE_FINTO=http://127.0.0.1:4499/sql npx next dev -p 3220
//
// ── IMPORTABILE COME MODULO (lettera 287) ── i banchi che servono anche le
// TRANSAZIONI (il lucchetto di `prenotaPremioAllaCassa` passa da `getDbTx`,
// cioè dal driver neon-serverless via WebSocket: contro il finto endpoint
// HTTP la transazione muore) importano questo file NEL PROPRIO PROCESSO e
// trovano `dbDelBanco`, lo stesso PGlite dietro l'endpoint HTTP — un solo
// database, due modi di parlargli. `spegniBanco` chiude server e PGlite cosi'
// il processo di prova sa uscire. Come script CLI non cambia nulla.
// ─────────────────────────────────────────────────────────────────────────────
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

const arg = (nome, difetto) =>
  process.argv.find((a) => a.startsWith(`--${nome}=`))?.split("=")[1] ?? difetto;

const PORTA = Number(arg("porta", process.env.PORTA_BANCO_FINTO ?? "4499"));
const DATI = arg("dati", undefined); // senza --dati: tutto in memoria

const db = DATI ? new PGlite(DATI) : new PGlite();
await db.waitReady;

// ── le migrazioni vere del repo, nell'ordine dei file ───────────────────────
let statementsApplicati = 0;
for (const file of readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort()) {
  const testo = readFileSync(`drizzle/${file}`, "utf-8");
  for (const statement of testo.split("--> statement-breakpoint")) {
    const sql = statement.trim();
    if (!sql) continue;
    try {
      await db.exec(sql);
      statementsApplicati++;
    } catch (e) {
      // Le migrazioni vecchie non sono tutte rieseguibili (CREATE TABLE senza
      // IF NOT EXISTS in 0005, ALTER su colonne già presenti): su un data-dir
      // riaperto è normale. Si dice e si va avanti.
      console.error(`  (saltato in ${file}: ${String(e.message).slice(0, 100)})`);
    }
  }
}
console.log(`migrazioni applicate: ${statementsApplicati} statement`);

// ── il valore com'è scritto nel protocollo: testo grezzo, mai JS ────────────
// Il driver applica da sé i parser di tipo sul TESTO (processQueryResult):
// qui si riproduce l'output testuale di Postgres per i tipi che lo schema usa.
const inTesto = (v) => {
  if (v === null || v === undefined) return null;
  if (v === true) return "t";
  if (v === false) return "f";
  if (v instanceof Date) return v.toISOString().replace("T", " ").replace("Z", "+00");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

const eseguiUna = async ({ query, params }) => {
  const r = await db.query(query, params ?? [], { rowMode: "array" });
  return {
    command: (query.trim().split(/\s/)[0] || "SELECT").toUpperCase(),
    // per le SELECT `affectedRows` è 0: lì il conto giusto è quello delle righe
    rowCount: r.affectedRows || r.rows.length,
    fields: (r.fields ?? []).map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
    rows: r.rows.map((riga) => riga.map(inTesto)),
    rowAsArray: true,
  };
};

const server = createServer(async (req, res) => {
  if (req.method !== "POST" || !req.url.startsWith("/sql")) {
    res.writeHead(404).end("solo POST /sql");
    return;
  }
  let corpo = "";
  req.on("data", (c) => (corpo += c));
  req.on("end", async () => {
    try {
      const body = JSON.parse(corpo);
      const risposta = Array.isArray(body.queries)
        ? await (async () => {
            const esiti = [];
            for (const q of body.queries) esiti.push(await eseguiUna(q));
            return esiti;
          })()
        : await eseguiUna(body);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(risposta));
    } catch (e) {
      // La forma d'errore che il driver sa rileggere (HTTP 400 + campi pg).
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          message: String(e.message ?? e),
          code: e.code ?? "XX000",
          severity: "ERROR",
        }),
      );
    }
  });
});

server.listen(PORTA, "127.0.0.1", () => {
  console.log(`database finto pronto su http://127.0.0.1:${PORTA}/sql${DATI ? ` (dati in ${DATI})` : " (in memoria)"}`);
});

// ── LA MANIGLIA PER CHI IMPORTA ── lo stesso PGlite dietro l'endpoint HTTP.
export const dbDelBanco = db;

export const spegniBanco = async () => {
  await new Promise((ok) => server.close(ok));
  await db.close?.();
};

