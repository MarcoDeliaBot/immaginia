#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// LA RIPARAZIONE DELLA CATENA DEGLI SNAPSHOT 0008-0011 (lettera 257-bis,
// voce 194). Gli snapshot storici erano COPIE dello stato di 0007 con prevId
// sbagliati (0009 e 0011 puntavano a 0007, 0010 a 0008): `drizzle-kit
// generate` rifiuta la catena e si lavorava via API (COME-NASCE-UNA-COLONNA §2).
//
// QUESTO SCRIPT (si può rilanciare: è idempotente):
// 1. RICOSTRUISCE gli snapshot intermedi applicando a 0007, in sequenza, le
//    quattro tabelle — COPIATE VERBATIM dallo snapshot 0012 (la forma finale
//    assorbita, che è esattamente lo stato post-migrazione di ognuna: nessuna
//    di esse è mai stata ALTERata fra 0008 e 0011; l'ALTER di `propostoDa` è
//    dentro la 0009 stessa, e la forma di 0012 lo include già).
// 2. RIALLINEA i prevId (0008←0007, 0009←0008, 0010←0009, 0011←0010): gli id
//    dei file non cambiano, così 0012 continua a incatenarsi su 0011.
// 3. VERIFICA con `generateMigration` di drizzle-kit ogni coppia della catena
//    0007→…→0012: il SQL prodotto fra due snapshot consecutivi non deve
//    nominare tabelle estranee a quella migrazione (zero sorprese), e il diff
//    0011→0012 non deve ritoccare le quattro tabelle già vive.
//
// Non tocca il SQL delle migrazioni applicate né il manifesto baseline.
// Uso: node scripts/ripara-snapshot-0008-0011.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from "node:fs";
import { generateMigration } from "drizzle-kit/api";

const META = "drizzle/meta";
const leggi = (n) => JSON.parse(readFileSync(`${META}/${n}_snapshot.json`, "utf8"));
const scrivi = (n, s) => writeFileSync(`${META}/${n}_snapshot.json`, JSON.stringify(s, null, 2) + "\n");

const TABELLE_DELLE_VOCI = {
  "0008": "public.consumo_ai_giorno",
  "0009": "public.moderation_action",
  "0010": "public.quota_persona",
  "0011": "public.immagine_generata",
};

const s07 = leggi("0007");
const s12 = leggi("0012");

// gli id ORIGINALI dei quattro file restano loro (0012 incatena su quello di
// 0011: c6ee72eb): cambia il CONTENUTO e il prevId, non l'identità.
// ⚠️ FISSATI COME COSTANTI (misurati su origin/main PRIMA della prima corsa):
// rileggerli dai file dopo una corsa già eseguita leggerebbe gli id clonati
// della corsa stessa — la lezione della prima esecuzione.
const ID_ORIGINALI = {
  "0008": "8222e096-0e8a-4675-aecf-1f2ee9faedf6",
  "0009": "a32ad571-6e1d-4480-b53e-5887f08f07d7",
  "0010": "78877ab9-3b6d-4ebc-8102-b56fee9a508d",
  "0011": "c6ee72eb-22cb-44e3-a043-a9df50a564d8",
};

// ── 1+2: ricostruzione in sequenza ──
let corrente = structuredClone(s07);
const ids = {};
for (const n of Object.keys(TABELLE_DELLE_VOCI)) {
  const precedente = structuredClone(corrente);
  const tabella = TABELLE_DELLE_VOCI[n];
  const stato = structuredClone(precedente);
  stato.tables[tabella] = structuredClone(s12.tables[tabella]);
  stato.id = ID_ORIGINALI[n];      // l'identità del file resta
  stato.prevId = precedente.id;    // la catena si riallinea in sequenza
  scrivi(n, stato);
  ids[n] = stato.id;
  corrente = stato;
  console.log(`ricostruito ${n}_snapshot: ${Object.keys(stato.tables).length} tabelle, prevId ${String(stato.prevId).slice(0, 8)} (${tabella})`);
}

// ── 3: la verifica a coppie con generateMigration ──
const catena = ["0007", "0008", "0009", "0010", "0011", "0012"];
const snapshotVeri = Object.fromEntries(catena.map((n) => [n, leggi(n)]));
let sorprese = 0;
for (let i = 0; i < catena.length - 1; i++) {
  const da = catena[i], a = catena[i + 1];
  const lista = await generateMigration(snapshotVeri[da], snapshotVeri[a]);
  const sql = (Array.isArray(lista) ? lista.join(";\n") : String(lista)).trim();
  const oggetti = [...sql.matchAll(/(?:TABLE|INDEX|ALTER TABLE)\s+"?([a-z_]+)"?/gi)].map((m) => m[1]);
  const voci = Object.values(TABELLE_DELLE_VOCI).map((t) => t.replace("public.", ""));
  if (da === "0011") {
    // il diff 0011→0012 è l'assorbimento: NON deve ritoccare le quattro tabelle vive
    const toccate = oggetti.filter((o) => voci.includes(o));
    if (toccate.length) { sorprese++; console.log(`✗ ${da}→${a}: ritocca le tabelle già vive: ${toccate.join(", ")}`); }
    else console.log(`✓ ${da}→${a}: ${sql.split(";").filter((s) => s.trim()).length} istruzioni di assorbimento, le quattro tabelle non si ritoccano`);
  } else {
    // il diff di ogni coppia deve nominare SOLO la tabella della sua migrazione
    const attesa = TABELLE_DELLE_VOCI[a].replace("public.", "");
    const estranee = [...new Set(oggetti.filter((o) => o !== attesa && !o.startsWith(attesa)))];
    if (estranee.length) { sorprese++; console.log(`✗ ${da}→${a}: istruzioni inattese su ${estranee.join(", ")}`); }
    else console.log(`✓ ${da}→${a}: il diff nomina solo ${attesa} (${sql.split(";").filter((s) => s.trim()).length} istruzioni)`);
  }
}
console.log(sorprese ? `\n✗ ${sorprese} sorprese: la catena non è pulita` : "\n✓ catena pulita: zero istruzioni inattese fra gli snapshot");
process.exit(sorprese ? 1 : 0);
