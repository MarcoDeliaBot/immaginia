import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
//
// ── PERCHÉ ESPONE UNA FUNZIONE E SCRIVE SOLO SE LO ESEGUI (8/8) ──
// La frase «se le due cose divergono ha ragione la roadmap» era una **buona
// intenzione senza esecutore**: nessun controllo la faceva rispettare, e il
// documento è stato ritoccato a mano — misurato l'8/8, dichiarava 62 voci
// aperte quando erano 61. La prova che fosse una mano e non questo script sta
// nel ciclo qui sotto, che nella prima colonna stampa **sempre un numero**:
// la riga `| ✅ | 98 |` che si trovava nel file non poteva averla scritta lui.
// Adesso la costruzione è una funzione pura di (roadmap, data), quindi
// `check-roadmap-consistency.mjs` la richiama, **rigenera in memoria** e
// confronta con il file su disco. Non è sorvegliato il conteggio: è sorvegliato
// il file intero.
// ⚠️ La scrittura è dietro la guardia «mi hanno eseguito?»: senza, importare
// questo modulo per confrontare **riscriverebbe il file che sta confrontando**,
// e il controllo sarebbe verde per costruzione — la forma peggiore di verifica,
// quella che passa sempre.
// ─────────────────────────────────────────────────────────────────────────────

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

/**
 * Costruisce «Dove siamo» dal testo di ROADMAP.md. Pura: stesso ingresso,
 * stessa uscita — è ciò che permette al gate di confrontarla col disco.
 */
export const costruisciLista = (roadmap, oggi) => {
  const fetta = (da, a) => {
    const i = roadmap.indexOf(da);
    const j = roadmap.indexOf(a, i);
    if (i < 0 || j < 0) throw new Error(`sezione non trovata: ${da}`);
    return roadmap.slice(i, j);
  };

  const ordine = fetta("### 🔢 L'ORDINE DI PRIORITÀ", "### Miei — li posso fare da solo");
  const miei = fetta("### Miei — li posso fare da solo", "\n### Non miei");
  const nonMiei = fetta("\n### Non miei", "\n## ");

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

  let out = `# Dove siamo — la lista, in ordine di priorità

> ⚠️ **Questo file è GENERATO da \`ROADMAP.md\`.** Non si modifica a mano: si
> rigenera con \`npm run lista\`. Se dice una cosa diversa dalla roadmap, ha
> ragione la roadmap.
>
> ⚠️ **E dall'8/8 non è più una raccomandazione**: \`test:roadmap-consistency\`
> rigenera questa lista in memoria e la confronta con il file. Un ritocco a mano
> diventa rosso, perché è già successo — il file dichiarava 62 voci aperte
> quando erano 61.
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

  return { testo: out, aperte: POSIZIONI.length, bloccate: BLOCCATE.length };
};

/** Il nome del file derivato, in un posto solo: lo usa anche il controllo. */
export const PERCORSO_LISTA = "docs/DOVE-SIAMO.md";

// ⚠️ Scrive SOLO se questo file è stato eseguito, non importato: vedi la nota
// in cima. `pathToFileURL` perché su Windows `process.argv[1]` è `C:\…` e non
// coinciderebbe mai con `import.meta.url`, che è un URL `file:///C:/…`.
const eseguito = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (eseguito) {
  const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");
  const oggi = process.env.DATA_LISTA || new Date().toISOString().slice(0, 10);
  const { testo, aperte, bloccate } = costruisciLista(roadmap, oggi);
  writeFileSync(path.join(root, PERCORSO_LISTA), testo, "utf8");
  console.log(`✓ ${PERCORSO_LISTA} — ${aperte} voci aperte, ${bloccate} righe che aspettano Marco`);
}
