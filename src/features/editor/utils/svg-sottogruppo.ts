// ─────────────────────────────────────────────────────────────────────────────
// VOCE 140, tranche 5 (253) — SEPARARE UN SOTTO-GRUPPO DA UN SVG.
//
// Gli adesivi animati della collezione portano da 49 a 118 gruppi `<g>`
// dentro, ma il caricamento li appiattisce in un solo gruppo piatto: impossibile
// far pulsare la scintilla lasciando fermo il razzo. Qui sta la matematica
// della separazione, PURA: entra una stringa SVG, escono due SVG completi —
// niente Fabric, niente DOM, solo conteggio della profondità di `<g`/`</g>`.
//
// ⚠️ NIENTE REGEX GOLOSE: una regex che cerchi `<g id="x">.*?</g>` si fermerebbe
// alla PRIMA chiusura, anche se apriva tre gruppi dentro. Si cammina il file
// token per token tenendo il conto della profondità: il gruppo scelto finisce
// dove la sua profondità torna indietro.
// ─────────────────────────────────────────────────────────────────────────────

const TOKEN_GRUPPO = /<g\b[^>]*>|<\/g\s*>/g;

/** Gli `id` dei gruppi `<g id="…">` presenti nel file, nell'ordine del file. */
export const sottogruppiDi = (svg: string): string[] => {
  const id: string[] = [];
  for (const m of svg.matchAll(TOKEN_GRUPPO)) {
    if (m[0] === "</g>" || m[0].startsWith("</")) continue;
    const trovato = m[0].match(/id="([^"]+)"/);
    if (trovato) id.push(trovato[1]);
  }
  return id;
};

/**
 * Due SVG completi che insieme valgono l'originale:
 *
 *   · `parte` — un file SVG con lo stesso `<svg …viewBox>` dell'origine, il
 *     cui unico contenuto è il `<g id="…">` scelto, coi suoi discendenti;
 *   · `resto` — l'originale SENZA quel gruppo.
 *
 * `id` assente nel file, o tag sbilanciati (un `</g>` perso: il gruppo non
 * si può delimitare con certezza) → `null`, e il chiamante resta sul
 * percorso di oggi: tutto l'adesivo, piatto, com'era.
 */
export const separaSottogruppo = (
  svg: string,
  id: string,
): { resto: string; parte: string } | null => {
  if (!id) return null;
  // PRIMA la validazione: il file deve essere bilanciato (ogni `<g>` chiuso,
  // il conto torna a zero e non va mai sotto). Un `</g>` perso rende ogni
  // delimitazione un indovinello: null, e il chiamante resta sul percorso
  // di oggi invece di ritagliare un gruppo sbagliato.
  let saldo = 0;
  for (const m of svg.matchAll(TOKEN_GRUPPO)) {
    saldo += m[0].startsWith("</") ? -1 : 1;
    if (saldo < 0) return null;
  }
  if (saldo !== 0) return null;
  let prof = 0;
  let inizio = -1;
  let profInizio = 0;
  for (const m of svg.matchAll(TOKEN_GRUPPO)) {
    if (m[0] === "</g>" || m[0].startsWith("</")) {
      prof -= 1;
      if (inizio >= 0 && prof === profInizio) {
        const fine = (m.index ?? 0) + m[0].length;
        const gruppo = svg.slice(inizio, fine);
        // `parte` è un file SVG COMPLETO: stesso `<svg …viewBox>` dell'origine
        const inizioSvg = svg.indexOf("<svg");
        const fineApertura = svg.indexOf(">", inizioSvg);
        const aperturaSvg = svg.slice(inizioSvg, fineApertura + 1);
        const parte = `${aperturaSvg}
${gruppo}
</svg>
`;
        const resto = svg.slice(0, inizio) + svg.slice(fine);
        return { resto, parte };
      }
      continue;
    }
    if (inizio < 0) {
      const trovato = m[0].match(/id="([^"]+)"/);
      if (trovato && trovato[1] === id) {
        inizio = m.index ?? 0;
        profInizio = prof;
      }
    }
    prof += 1;
  }
  return null;
};
