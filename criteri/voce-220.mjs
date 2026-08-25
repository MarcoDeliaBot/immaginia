// Voce 220 — una voce può entrare in ROADMAP.md e non comparire nella lista
export const voce = 220;
export const titolo = "Una voce può entrare in ROADMAP.md e non comparire nella lista";
export const criterio =
  "genera-lista.mjs ha un cancello che confronta la tavola «L'ORDINE DI PRIORITÀ» con la tabella di dettaglio «Miei» nei due versi: una voce presente di qua e assente di là ferma la corsa invece di sparire in silenzio";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile("scripts/genera-lista.mjs", "utf8");
  const righe = src.split("\n");

  // Verso A (quello che il 25/8 ha reso invisibili cinque voci committate):
  // una voce nella tabella di dettaglio ma non nell'ordine deve fermare la
  // corsa. Il cancello pretende un'ITERAZIONE sulle chiavi di DETTAGLI
  // (keys/entries/for-of) seguita da un throw che le confronta con l'ordine —
  // oggi DETTAGLI si legge solo con .get() dentro la mappa di POSIZIONI,
  // mai nel verso opposto.
  const guardiaA = righe.some((riga, i) => {
    if (!/DETTAGLI\.(keys|entries)\(\)|of DETTAGLI/.test(riga)) return false;
    const intorno = righe.slice(Math.max(0, i - 2), i + 11).join("\n");
    return intorno.includes("throw") && /idAperti|POSIZIONI/.test(intorno);
  });

  // Verso B: una voce nell'ordine senza riga di dettaglio oggi ricade in
  // silenzio su un oggetto sintetico ({titolo, dettaglio: perche}) invece di
  // essere rifiutata.
  const ricadutaSilenziosa = /DETTAGLI\.get.*\?\?\s*\{/.test(src);

  if (guardiaA && !ricadutaSilenziosa) {
    return {
      esito: "verde",
      prova: "genera-lista.mjs confronta dettaglio e ordine nei due versi: c'è un throw che incrocia DETTAGLI con l'ordine, e la ricaduta silenziosa dopo DETTAGLI.get è sparita",
    };
  }
  const buchi = [];
  if (!guardiaA)
    buchi.push(
      "nessun throw incrocia mai DETTAGLI con idAperti/POSIZIONI (DETTAGLI compare solo alle righe 396, 416 e 463, sempre in scrittura o in .get): una voce scritta solo nella tabella «Miei» sparisce da DOVE-SIAMO.md senza un errore — successo il 25/8, cinque voci committate e zero visibili",
    );
  if (ricadutaSilenziosa)
    buchi.push(
      "genera-lista.mjs:463 — una voce nell'ordine senza riga di dettaglio ricade in silenzio sul motivo sintetico invece di essere rifiutata",
    );
  return { esito: "rosso", prova: buchi.join("; ") };
};
