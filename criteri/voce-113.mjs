// Voce 113 — il pennello dice cosa vuole, non solo dove (proposta)
export const voce = 113;
export const titolo = "Il pennello dice cosa vuole, non solo dove";
export const criterio =
  "la Gomma Magica offre tre pennelli con intento (aggiungi, togli, ricolora) — oggi i destini della pennellata sono due: cancella (eraser-apply) e Magic Grab (eraser-grab), e non esiste un pennello «aggiungi» ne' «ricolora»";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const sidebar = await readFile("src/features/editor/components/magic-eraser-sidebar.tsx", "utf8");

  const togli = sidebar.includes('data-testid="eraser-apply"');
  const grab = sidebar.includes('data-testid="eraser-grab"');
  const aggiungi = /aggiungi|data-testid="eraser-add"/i.test(sidebar);
  const ricolora = /ricolora|recolor/i.test(sidebar);

  if (togli && aggiungi && ricolora) {
    return { esito: "verde", prova: "magic-eraser-sidebar.tsx: pennelli togli, aggiungi e ricolora presenti" };
  }
  return {
    esito: "rosso",
    prova:
      `magic-eraser-sidebar.tsx ha il pennello per dimensione (riga 54) e due destini: cancella (riga 367, eraser-apply: ${togli}) e Magic Grab (riga 386, eraser-grab: ${grab}); ` +
      `il pennello «aggiungi» non esiste (${aggiungi}) e «ricolora» nemmeno (${ricolora}) — i tre pennelli con intento della proposta non sono nati`,
  };
};
