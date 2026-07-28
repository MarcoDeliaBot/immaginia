// ─────────────────────────────────────────────────────────────────────────────
// L'INDIRIZZO DEL SERVER, IN UN POSTO SOLO (29/7 — voce 2h).
//
// Fino a oggi 106 prove avevano "http://localhost:3000" scritto dentro. Con due
// sessioni sulla stessa macchina questo produceva rossi che non c'entravano col
// codice: `npm run staging` uccide chi occupa la 3000 prima di partire, e la
// vittima vedeva nove suite cadere di fila con ERR_CONNECTION_REFUSED. Il 28/7
// e' successo cinque volte.
//
// Cambiare porta non bastava: le prove interrogavano comunque la 3000, cioe' il
// server dell'ALTRA sessione — e una prova che parla col server sbagliato non
// e' rossa, e' peggio: puo' essere verde per il motivo sbagliato.
// ─────────────────────────────────────────────────────────────────────────────
export const BASE_URL =
  process.env.BASE_URL || process.env.E2E_BASE_URL || "http://localhost:3000";
