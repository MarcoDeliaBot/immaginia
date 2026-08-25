// Voce 215 — la chiave MCP si crea ancora senza essere amministratore (24/8).
// GET/POST /tokens hanno solo verifyAuth(): nessun cancello di ruolo. Non è
// una fuga (ambiti personali, fail-closed) ma nessuno la sorveglia, e la
// decisione — chiudere o dichiarare — è di Marco.
export const voce = 215;
export const titolo = "La chiave MCP si crea ancora senza essere amministratore";
export const criterio =
  "le rotte GET/POST /tokens di mcp.ts hanno un cancello di ruolo (un rifiuto 403) oltre a verifyAuth(), oppure la porta è dichiarata: oggi qualunque utente autenticato crea una chiave";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const testo = await readFile("src/app/api/[[...route]]/mcp.ts", "utf8");

  const inizio = testo.indexOf('.get("/tokens"');
  const fine = testo.indexOf('"/tokens/:id"');
  if (inizio < 0 || fine < 0) {
    return {
      esito: "rosso",
      prova: `le rotte /tokens non si trovano più in mcp.ts (get: ${inizio}, :id: ${fine}) — il criterio va riscritto sul codice nuovo`,
    };
  }
  const segmento = testo.slice(inizio, fine);
  const rigaGet = testo.slice(0, inizio).split("\n").length;

  const soloVerifyAuth = segmento.includes("verifyAuth()");
  // un cancello di ruolo si riconosce dal rifiuto: c.json(..., 403) dentro il
  // segmento GET+POST /tokens. ruoloDiUtente da solo non basta: oggi c'è già,
  // ma serve solo a calcolare gli ambiti (ambitiPerRuolo), non a rifiutare.
  const rifiuto403 = /,\s*403\s*\)/.test(segmento);

  if (rifiuto403) {
    return {
      esito: "verde",
      prova: `mcp.ts:${rigaGet} — le rotte /tokens hanno un rifiuto 403 di ruolo oltre a verifyAuth(): la porta è sorvegliata`,
    };
  }
  return {
    esito: "rosso",
    prova: `mcp.ts:${rigaGet} — GET e POST /tokens hanno ${soloVerifyAuth ? "solo verifyAuth()" : "un cancello diverso da verifyAuth()"} e nessun rifiuto 403 di ruolo nel segmento: qualunque utente autenticato crea una chiave MCP (ruoloDiUtente compare solo per ambitiPerRuolo, cioè per gli ambiti, non per rifiutare). ⛔ Decisione di Marco: chiudere o dichiarare`,
  };
};
