import type { TabellaV1 } from "@/features/editor/tables-modello";

// ─────────────────────────────────────────────────────────────────────────────
// «QUESTO E' UNA TABELLA?» — LA DOMANDA IN UN POSTO SOLO (voce 154, 3ª tranche)
//
// La fanno in tre: la barra in alto (per mostrare «Modifica tabella»), il
// pannello di modifica (per riempirsi) e lo strumento che ricostruisce il
// gruppo. Se ognuno la ponesse a modo suo — chi guarda `name === "table"`, chi
// il modello — basterebbe un caso di confine perché il pulsante comparisse
// senza pannello dietro, o il contrario.
//
// ⚠️ Si pretende IL MODELLO, non il nome interno. Un gruppo che si chiama
// «table» ma non porta colonne e righe non è modificabile: aprire il pannello
// su quello vorrebbe dire mostrare campi vuoti che, alla prima modifica,
// cancellerebbero il disegno. Succede davvero a una tabella inserita prima che
// `tabella` entrasse in JSON_KEYS.
//
// ⚠️ Il modulo è PURO e non importa fabric: la barra viaggia nel pacchetto
// iniziale dell'editor, e un import di fabric qui sarebbe peso per tutti.
// ─────────────────────────────────────────────────────────────────────────────

/** Le proprietà che un gruppo-tabella porta con sé nel progetto salvato. */
export interface PortaTabella {
  name?: string;
  tabella?: TabellaV1;
  altText?: string;
  label?: string;
}

export const comeTabella = <T extends object>(
  oggetto: T | null | undefined,
): (T & { tabella: TabellaV1 }) | null => {
  if (!oggetto) return null;
  const forse = oggetto as T & PortaTabella;
  const t = forse.tabella;
  if (!t || !Array.isArray(t.colonne) || !Array.isArray(t.righe)) return null;
  if (!Array.isArray(t.celle) || t.colonne.length === 0 || t.righe.length === 0) return null;
  return forse as T & { tabella: TabellaV1 };
};

export const eUnaTabella = (oggetto: object | null | undefined): boolean =>
  comeTabella(oggetto) !== null;
