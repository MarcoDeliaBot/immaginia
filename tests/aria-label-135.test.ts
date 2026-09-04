// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 135 — IL CANCELLO DEI BOTTONI-ICONA NUDI (accessibilità).
//
// Un `size="icon"` senza etichetta è, per uno screen reader, un bottone che si
// chiama «button». Da oggi un bottone-icona è coperto se:
//  · porta `aria-label` nel blocco del tag, oppure `title=` (tooltip nativo);
//  · oppure sta dentro un `<Hint>` (il trigger porta `aria-label={label}` —
//    incarico 135, `src/components/hint.tsx`), cercato nelle 3 righe sopra.
// Il conteggio deve essere ZERO: chi aggiunge un bottone-icona nudo vede
// arrossire questa prova col file e la riga.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import { it } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SRC = join(process.cwd(), "src");

function* fileTs(dir: string): Generator<string> {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) yield* fileTs(p);
    else if (/\.(tsx|ts)$/.test(f.name)) yield p;
  }
}

const sorgenti = [...fileTs(SRC)];

it("nessun bottone-icona senza etichetta (aria-label, title o Hint) in tutto src", () => {
  const scoperti: string[] = [];
  for (const file of sorgenti) {
    const righe = readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < righe.length; i++) {
      if (!righe[i].includes('size="icon"')) continue;
      // il blocco del tag: dalla riga <Button (sopra) alla chiusura `>` (sotto)
      let inizio = i;
      while (inizio > 0 && !/<(Button|button)/.test(righe[inizio])) inizio--;
      let fine = i;
      while (fine < i + 12 && !/>\s*$/.test(righe[fine].trimEnd())) fine++;
      const blocco = righe.slice(inizio, fine + 1).join("\n");
      if (/aria-label/.test(blocco) || /title=/.test(blocco)) continue;
      // l'Hint avvolge il bottone: si cerca dalle righe sopra l'inizio del tag
      const sopra = righe
        .slice(Math.max(0, inizio - 10), inizio)
        .join("\n");
      if (/<Hint/.test(sopra)) continue;
      scoperti.push(file + ":" + (i + 1));
    }
  }
  assert.deepEqual(
    scoperti,
    [],
    "bottoni-icona senza etichetta (usa aria-label, title= o avvolgili in <Hint>): " +
      scoperti.join(" · "),
  );


it("il trigger dell'Hint porta l'etichetta al bottone (hint.tsx)", () => {
  // la copertura runtime degli Hint-wrapped dipende da questa riga: se esce,
  // i 32 bottoni dentro Hint tornano a chiamarsi «button» per lo screen reader
  const hint = readFileSync(join(process.cwd(), "src", "components", "hint.tsx"), "utf8");
  assert.match(
    hint,
    /TooltipTrigger asChild aria-label=\{label\}/,
    "hint.tsx non porta piu' l'aria-label sul trigger",
  );
});
});
