// ─────────────────────────────────────────────────────────────────────────────
// LA FACCIATA DEGLI HOOK SUL CONDOTTO (voce 61, tranche 2 — LETTERA 453).
//
// La mappa stato-del-condotto → risposta alla forma vecchia, scritta UNA
// volta per gli hook semplici. Il contratto di ogni hook non cambia: la
// mutation risolve col corpo, come quando restituiva `response.json()` — con
// qualunque stato. I rifiuti senza corpo (403/429) risolvono con un OGGETTO
// vuoto e non con `null`: chi monta legge `data` (o `"data" in res`), che
// manca come mancava nel corpo d'errore — e `null` romperebbe proprio il
// `"data" in res`.
// ─────────────────────────────────────────────────────────────────────────────
import type { EsitoAi } from "@/features/ai/ingresso";

export const esitoACorpo = <T>(esito: EsitoAi<T>): T =>
  esito.stato === "ok" || esito.stato === "guasto"
    ? (esito.corpo as T)
    : ({} as unknown as T);
