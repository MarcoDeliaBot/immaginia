// ─────────────────────────────────────────────────────────────────────────────
// IL CICLO DI VITA DI UN TICKET (10/8, proposta di Federico adottata da Marco).
//
// Stato del lavoro, archivio e cestino sono tre domande diverse:
//   · aperto / in lavorazione / risolto / chiuso = a che punto e' il dialogo;
//   · archiviato = e' fuori dalla coda ordinaria, ma resta nella storia;
//   · cestinato = e' nella vista di recupero, mai cancellato fisicamente.
//
// Tenerle separate impedisce il caso che Marco ha escluso: far sparire dalla
// coda un lavoro ancora aperto. Le regole sono pure, quindi si provano senza
// database e valgono allo stesso modo per API e interfaccia.
// ─────────────────────────────────────────────────────────────────────────────

export const STATI_TICKET = ["aperto", "in_lavorazione", "risolto", "chiuso"] as const;
export type StatoTicket = (typeof STATI_TICKET)[number];

export const VOTI_ASSISTENZA = ["negativo", "neutro", "positivo"] as const;
export type VotoAssistenza = (typeof VOTI_ASSISTENZA)[number];

export const MOTIVI_CHIUSURA = ["risolto", "duplicato", "nessuna_risposta", "altro"] as const;
export type MotivoChiusura = (typeof MOTIVI_CHIUSURA)[number];

export type AzioneTicket =
  | "chiudi"
  | "riapri"
  | "archivia"
  | "togli-archivio"
  | "cestina"
  | "ripristina-cestino";

export interface StatoCicloTicket {
  status: StatoTicket;
  archived: boolean;
  trashed: boolean;
}

export interface EsitoAzioneTicket {
  ok: boolean;
  errore?: "va-chiuso-prima" | "gia-chiuso" | "non-chiuso" | "nel-cestino" | "non-archiviato" | "non-cestinato";
}

/** La politica approvata, espressa senza dipendenze dall'interfaccia. */
export const validaAzioneTicket = (
  stato: StatoCicloTicket,
  azione: AzioneTicket,
): EsitoAzioneTicket => {
  switch (azione) {
    case "chiudi":
      return stato.status === "chiuso" ? { ok: false, errore: "gia-chiuso" } : { ok: true };
    case "riapri":
      return stato.status === "chiuso" ? { ok: true } : { ok: false, errore: "non-chiuso" };
    case "archivia":
      if (stato.status !== "chiuso") return { ok: false, errore: "va-chiuso-prima" };
      if (stato.trashed) return { ok: false, errore: "nel-cestino" };
      return { ok: true };
    case "togli-archivio":
      return stato.archived ? { ok: true } : { ok: false, errore: "non-archiviato" };
    case "cestina":
      return stato.status === "chiuso" ? { ok: true } : { ok: false, errore: "va-chiuso-prima" };
    case "ripristina-cestino":
      return stato.trashed ? { ok: true } : { ok: false, errore: "non-cestinato" };
  }
};
