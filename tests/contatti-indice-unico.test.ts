// ─────────────────────────────────────────────────────────────────────────────
// L'INDICE UNICO PARZIALE: LO SCHEMA E LE DUE MIGRAZIONI DEVONO DIRE LO STESSO
// (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// L'arbitro della concorrenza — «una sola richiesta APERTA per coppia, anche
// quando due chiamate arrivano nello stesso istante» — è un indice unico
// parziale. `contatti-store.ts` gli attribuisce quella garanzia per iscritto.
// L'indice però esisteva in DUE posti su tre: nella migrazione dell'admin (v59)
// e nel bootstrap a runtime (`ensureContattiTables`). Nello schema drizzle
// (`src/db/schema.ts`) c'erano i tre indici NON unici e basta.
//
// Finché le tabelle nascono dal bootstrap la garanzia c'è. Ma lo schema drizzle
// è la sorgente da cui si generano le migrazioni: una migrazione generata da lì
// non avrebbe creato l'indice, e la protezione sarebbe sparita senza che una
// riga di codice cambiasse. Nessuna prova guardava quella deriva.
//
// ── COME SONO FATTE QUESTE PROVE, E CHE COSA NON PROVANO ──
// Due metà, e l'etichetta è onesta:
//
//  · STRUTTURALE — si legge l'oggetto schema con `getTableConfig`, cioè l'API
//    di drizzle, non il testo del file con un'espressione regolare. Si legge
//    davvero la struttura che drizzle userà. Il confronto con le due
//    migrazioni, quello sì, passa dal testo SQL: lì non c'è un oggetto da
//    interrogare.
//
//  · COMPORTAMENTALE (modello) — la regola che l'indice difende si può provare
//    senza database: «una aperta per coppia» e, soprattutto, «un rifiuto non
//    diventa un mai più». È il motivo per cui l'indice è PARZIALE.
//
// ⚠️ LIMITE DICHIARATO: nessuna di queste prove apre due connessioni verso un
// PostgreSQL vero. Che il motore rifiuti davvero la seconda scrittura
// simultanea NON è provato qui — è dedotto dalla definizione dell'indice. Una
// prova vera richiederebbe un database esterno, che questo ciclo non usa.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getTableConfig } from "drizzle-orm/pg-core";

import { richiesteContatto } from "../src/db/schema";
import { valutaRelazione, type FattiContatto } from "../src/lib/contatti";

const NOME_INDICE = "richiesta_contatto_aperta_unica";
const COLONNE = ["mittenteId", "destinatarioId"];

const leggi = (percorso: string) => readFileSync(new URL(percorso, import.meta.url), "utf8");

/** Spazi ridotti a uno: due SQL uguali scritti con indentazioni diverse. */
const compatta = (s: string) => s.replace(/\s+/g, " ").trim();

// ─────────────────────────────────────────────────────────────────────────────
// METÀ STRUTTURALE
// ─────────────────────────────────────────────────────────────────────────────

test("[strutturale] lo schema drizzle dichiara l'indice unico PARZIALE", () => {
  const config = getTableConfig(richiesteContatto);
  assert.ok(
    config.indexes.length >= 4,
    `lo schema dichiara solo ${config.indexes.length} indici: manca quello unico`,
  );

  const indice = config.indexes
    .map((i) => (i as unknown as { config: Record<string, unknown> }).config)
    .find((c) => c.name === NOME_INDICE);

  assert.ok(indice, `lo schema drizzle non dichiara «${NOME_INDICE}»`);
  assert.equal(indice.unique, true, "l'indice è dichiarato ma non è unico");

  const colonne = (indice.columns as { name: string }[]).map((c) => c.name);
  assert.deepEqual(
    colonne,
    COLONNE,
    "l'indice unico non è sulla coppia mittente/destinatario",
  );

  // ⚠️ È la riga che conta: senza `where` il vincolo varrebbe su TUTTE le
  // righe, e dopo un rifiuto non si potrebbe più riscrivere a quella persona.
  assert.ok(indice.where, "l'indice unico NON è parziale: manca il `where`");
  const dove = compatta(
    ((indice.where as { queryChunks?: unknown[] }).queryChunks ?? [])
      .map((chunk) => (Array.isArray(chunk) ? chunk.join("") : String((chunk as { value?: unknown })?.value ?? "")))
      .join(""),
  );
  assert.match(
    dove,
    /"stato"\s*=\s*'in_attesa'/,
    `il «where» dell'indice non è su stato = 'in_attesa': «${dove}»`,
  );
});

test("[strutturale] le due migrazioni scrivono lo stesso indice dello schema", () => {
  const fonti = {
    bootstrap: leggi("../src/db/ensure-product-tables.ts"),
    "migrazione v59": leggi("../src/lib/server/admin-migrations.ts"),
  };

  for (const [nome, corpo] of Object.entries(fonti)) {
    // Controllo positivo della sonda: se il file non si leggesse, o non
    // nominasse la tabella, ogni asserzione sotto sarebbe verde sul vuoto.
    assert.ok(corpo.length > 1_000, `${nome}: letto solo ${corpo.length} caratteri`);
    assert.ok(
      corpo.includes("richiesta_contatto"),
      `${nome}: non nomina la tabella delle richieste`,
    );

    const istruzione = corpo.match(
      /CREATE\s+UNIQUE\s+INDEX[\s\S]*?richiesta_contatto_aperta_unica[\s\S]*?WHERE\s+"stato"\s*=\s*'in_attesa'/i,
    )?.[0];
    assert.ok(istruzione, `${nome}: manca l'indice unico parziale «${NOME_INDICE}»`);

    const compattata = compatta(istruzione);
    assert.match(
      compattata,
      /IF NOT EXISTS/i,
      `${nome}: l'indice unico non è ripetibile`,
    );
    assert.match(
      compattata,
      /\(\s*"mittenteId"\s*,\s*"destinatarioId"\s*\)/,
      `${nome}: l'indice unico non è sulla coppia mittente/destinatario`,
    );
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// METÀ COMPORTAMENTALE (modello, senza database)
// ─────────────────────────────────────────────────────────────────────────────

const FATTI: FattiContatto = {
  mittenteId: "cliente",
  destinatarioId: "creator",
  preferenza: "tutti",
  bloccato: false,
  destinatarioSegueMittente: true,
  giaInAttesa: false,
  giaAccettata: false,
  rifiutataDiRecente: false,
  duplicata: false,
};

test("[comportamentale] una sola richiesta aperta per coppia", () => {
  assert.deepEqual(valutaRelazione({ ...FATTI, giaInAttesa: true }), {
    ok: false,
    motivo: "gia-in-attesa",
  });
});

test("[comportamentale] è PARZIALE: passato il periodo, un rifiuto non blocca per sempre", () => {
  // Questa è la ragione del `WHERE`. Con un indice unico pieno la coppia
  // resterebbe bloccata dalla riga rifiutata, per sempre.
  assert.deepEqual(valutaRelazione({ ...FATTI, rifiutataDiRecente: true }), {
    ok: false,
    motivo: "rifiutata-di-recente",
  });
  assert.deepEqual(valutaRelazione({ ...FATTI, rifiutataDiRecente: false }), {
    ok: true,
  });
});
