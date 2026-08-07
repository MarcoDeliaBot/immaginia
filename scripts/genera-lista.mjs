import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// «METTILA IN UN DOCUMENTO CHE POSSO RILEGGERE» (Marco, 7/8)
//
// ── PERCHÉ SI GENERA E NON SI SCRIVE ──
// Marco ha chiesto un documento con due liste: cosa posso fare da solo, e cosa
// serve a lui. Scriverlo a mano sarebbe stato più veloce e **sbagliato**: un
// elenco copiato dalla roadmap invecchia alla prima voce chiusa, e questo
// progetto ha passato il 6 e il 7 agosto a pagare esattamente quel difetto —
// 29 richieste ritrovate rileggendo due mesi di conversazioni, tredici delle
// quali vivevano solo in una chat o in un commento.
//
// Qui il documento è **derivato**: `npm run lista` lo rigenera da ROADMAP.md in
// mezzo secondo. Se le due cose divergono, ha ragione la roadmap.
//
// ── PERCHÉ ESISTE, VISTO CHE LA ROADMAP C'È GIÀ ──
// Perché ROADMAP.md è lungo 800.000 caratteri e la tabella delle priorità dà il
// numero della voce, non il nome per esteso. Marco il 7/8: «*io vedo che manca
// sempre qualche pezzo… queste cose io non le leggo, fammi capire dove sono
// scritte*». Erano tutte in coda: illeggibili, non assenti. Questo file mette
// **il nome intero accanto a ogni posizione**, che è l'unica cosa che mancava.
// ─────────────────────────────────────────────────────────────────────────────

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");

const fetta = (da, a) => {
  const i = roadmap.indexOf(da);
  const j = roadmap.indexOf(a, i);
  if (i < 0 || j < 0) throw new Error(`sezione non trovata: ${da}`);
  return roadmap.slice(i, j);
};

const ordine = fetta("### 🔢 L'ORDINE DI PRIORITÀ", "### Miei — li posso fare da solo");
const miei = fetta("### Miei — li posso fare da solo", "\n### Non miei");
const nonMiei = fetta("\n### Non miei", "\n## ");

/** Toglie il grassetto e i richiami, lasciando il testo leggibile. */
const pulisci = (t) =>
  t
    .replace(/\*\*/g, "")
    .replace(/&apos;/g, "'")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&amp;/g, "&")
    .replace(/&egrave;/g, "è")
    .replace(/&agrave;/g, "à")
    .replace(/&ugrave;/g, "ù")
    .replace(/`/g, "")
    .trim();

// ── L'ordine: `| **N** | **M** — titolo *(nota)* | motivo |` ────────────────
const POSIZIONI = [...ordine.matchAll(/^\| \*\*(\d+)\*\* \|([^|]*)\|([^|]*)\|/gm)].map((m) => {
  const voce = m[2].match(/\*\*(\d+[a-z]?)\*\*/)?.[1] ?? "?";
  const titolo = pulisci(m[2].replace(/^\s*[^*]*\*\*\d+[a-z]?\*\*\s*—\s*/, "").replace(/\*\([^)]*\)\*/g, ""));
  return { pos: Number(m[1]), voce, titolo, perche: pulisci(m[3]) };
});

// ── La tabella «Miei»: `| M | **Titolo** — *nota* | testo |` ────────────────
const NOMI = new Map();
for (const m of miei.matchAll(/^\| (\d+[a-z]?) \| \*\*([^*]+)\*\*/gm)) NOMI.set(m[1], pulisci(m[2]));

// ── «Non miei»: righe senza numero, `| <segno> **Titolo** … | cosa manca |` ─
const BLOCCATE = [...nonMiei.matchAll(/^\|\s*([^|]*?\*\*[^*]+\*\*[^|]*)\|([^|]*)\|/gm)]
  .map((m) => ({ titolo: pulisci(m[1].replace(/—\s*\*[^*]*\*/g, "")), manca: pulisci(m[2]) }))
  .filter((x) => x.titolo && !/^Voce$/i.test(x.titolo) && !x.titolo.startsWith("~~"));

const oggi = process.env.DATA_LISTA || new Date().toISOString().slice(0, 10);

let out = `# Dove siamo — la lista, in ordine di priorità

> ⚠️ **Questo file è GENERATO da \`ROADMAP.md\`.** Non si modifica a mano: si
> rigenera con \`npm run lista\`. Se dice una cosa diversa dalla roadmap, ha
> ragione la roadmap.
>
> Esiste perché la tabella delle priorità dà il **numero** della voce e non il
> nome per esteso, e con cinquanta voci un numero non si legge. Qui c'è il nome
> intero accanto a ogni posizione.
>
> Aggiornato: ${oggi} · **${POSIZIONI.length} voci aperte**

---

## 1 · Quello che posso fare da solo

In ordine di priorità. Il criterio è quello dichiarato in cima alla roadmap:
**quanto costa lasciarla aperta un mese**.

| # | Voce | Che cos'è |
|---|---|---|
`;

for (const p of POSIZIONI) {
  const nome = NOMI.get(p.voce) ?? p.titolo;
  out += `| ${p.pos} | **${p.voce}** | **${nome}** |\n`;
}

out += `
### Perché stanno in quest'ordine

`;
for (const p of POSIZIONI.slice(0, 12)) {
  out += `**${p.pos}. ${NOMI.get(p.voce) ?? p.titolo}** *(voce ${p.voce})* — ${p.perche}\n\n`;
}

out += `> Le posizioni dalla 13 in giù seguono lo stesso criterio; il dettaglio di
> ognuna sta nella tabella «Miei» di \`ROADMAP.md\`.

---

## 2 · Quello che non posso fare senza Marco

Non sono cose dimenticate: sono cose che **dipendono da una sua decisione, da un
suo account o da un suo pagamento**. Per ognuna è scritto cosa manca, esattamente.

| Che cosa | Che cosa manca |
|---|---|
`;

for (const b of BLOCCATE) {
  out += `| **${b.titolo}** | ${b.manca} |\n`;
}

out += `
---

*Generato da \`scripts/genera-lista.mjs\` leggendo \`ROADMAP.md\`.*
`;

const dove = path.join(root, "docs", "DOVE-SIAMO.md");
writeFileSync(dove, out, "utf8");
console.log(`✓ docs/DOVE-SIAMO.md — ${POSIZIONI.length} voci aperte, ${BLOCCATE.length} righe che aspettano Marco`);
