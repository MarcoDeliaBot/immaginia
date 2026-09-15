// ─────────────────────────────────────────────────────────────────────────────
// IL RUNTIME DEI PLUGIN — L'ISOLAMENTO D'ESECUZIONE (voce 9, tranche A2).
//
// ── LA LEGGE ──
// Un plugin non riceve l'editor. Riceve un CONTESTO costruito dal runtime che
// esperta solo i gesti che il suo manifesto dichiara: ogni chiamata passa dal
// cancello della A1 (`azioneConsentita`) PRIMA di toccare qualsiasi cosa, e un
// gesto fuori dalle scope solleva un errore suo, con la scope mancante dentro.
//
// ── I TRE CONFINI, DETTI PER ESTESO ──
// 1. SCRITTURA: senza `write:canvas`/`write:project` il gesto non arriva
//    all'esecutore dell'host — il guard la ferma prima.
// 2. RETE: senza `network` nessuna chiamata; con le `rotte` dichiarate, solo
//    gli URL che combaciano passano (stessa legge del modello).
// 3. STATO DELL'EDITOR: il contesto NON espone l'editor, la tela, fabric o
//    l'oggetto finestra — espone i gesti congelati (Object.freeze: anche
//    sostituire i metodi del contesto fallisce). Un plugin eseguito con
//    `eseguiPlugin` riceve SOLO questo contesto come argomento.
//
// ── L'ONESTÀ, SCRITTA QUI E NON SOLO IN RICEVUTA ──
// Il confinamento è CAPABILITY-based sul contesto: dentro lo stesso regno
// JavaScript un codice ostile può ancora raggiungere i globali (`window.__ed`,
// `fetch` diretto) — quello si chiude con un regno separato o un worker, che
// è territorio di decisione (e la A3 parla dei limiti a runtime). Il runtime
// garantisce che LA VIA UFFICIALE sia sorvegliata: chi passa dai gesti
// dichiarati non può fare un passo fuori dalle scope; chi vuole uscire dalle
// dichiarazioni deve abbandonare il contesto, e allora lo si vede.
// ─────────────────────────────────────────────────────────────────────────────

import {
  azioneConsentita,
  type AzionePlugin,
  type PermessiPlugin,
} from "./plugin-permessi";

/** L'errore di un gesto fuori dalle scope dichiarate. */
export class ErroreScopePlugin extends Error {
  readonly azione: AzionePlugin;
  constructor(azione: AzionePlugin) {
    super(`plugin: azione fuori dalle scope dichiarate (${descrizioneAzione(azione)})`);
    this.name = "ErroreScopePlugin";
    this.azione = azione;
  }
}

const descrizioneAzione = (a: AzionePlugin): string => {
  switch (a.tipo) {
    case "read":
    case "write":
      return `${a.tipo}:${a.target}`;
    case "network":
      return `network → ${a.url}`;
    case "storage":
      return `storage:${a.operazione}`;
    case "ui":
      return `ui:${a.superficie}`;
  }
};

/** Il cancello del runtime: il modello della A1 applicato, con l'errore suo. */
const esigi = (permessi: PermessiPlugin, azione: AzionePlugin): void => {
  if (!azioneConsentita(permessi, azione)) throw new ErroreScopePlugin(azione);
};

/** Gli esecutori che l'HOST (l'editor) presta al runtime. L'host è codice
 *  fidato: il runtime non espone l'host al plugin, solo i gesti sorvegliati. */
export interface HostPlugin {
  leggiCanvas: () => unknown;
  leggiProgetto: () => unknown;
  scriviCanvas: (payload: unknown) => void;
  scriviProgetto: (payload: unknown) => void;
  apriSuperficie: (superficie: "panel" | "rail", id: string) => void;
}

/** Un gestore di rete sorvegliato: il runtime inietta il fetch, così la prova
 *  non tocca la rete vera e il plugin non vede il fetch globale. */
export type GestoreRete = (url: string, init?: RequestInit) => Promise<Response>;

export interface ContestoPlugin {
  readonly id: string;
  readonly permessi: readonly string[];
  leggi: (target: "canvas" | "project") => unknown;
  scrivi: (target: "canvas" | "project", payload: unknown) => void;
  rete: (url: string, init?: RequestInit) => Promise<unknown>;
  storageLeggi: (chiave: string) => string | null;
  storageScrivi: (chiave: string, valore: string) => void;
  ui: (superficie: "panel" | "rail", id: string) => void;
}

/**
 * Il contesto di un plugin: SOLO i gesti che il manifesto dichiara, ciascuno
 * passando dal cancello. L'oggetto è congelato: sostituire un metodo del
 * contesto non è un gesto, è un tentativo di evasione e fallisce.
 */
export const creaContestoPlugin = (
  id: string,
  permessi: PermessiPlugin,
  host: HostPlugin,
  gestoreRete: GestoreRete,
  storage: Pick<Storage, "getItem" | "setItem">,
): ContestoPlugin => {
  const contesto: ContestoPlugin = {
    id,
    permessi: [...permessi.scopes],

    leggi: (target) => {
      esigi(permessi, { tipo: "read", target });
      return target === "canvas" ? host.leggiCanvas() : host.leggiProgetto();
    },

    scrivi: (target, payload) => {
      esigi(permessi, { tipo: "write", target });
      if (target === "canvas") host.scriviCanvas(payload);
      else host.scriviProgetto(payload);
    },

    // async: un rifiuto di scope torna come promessa rigettata, come per
    // qualunque chiamata di rete — il chiamante fa la sua catch e basta.
    rete: async (url, init) => {
      esigi(permessi, { tipo: "network", url });
      return gestoreRete(url, init) as unknown;
    },

    storageLeggi: (chiave) => {
      esigi(permessi, { tipo: "storage", operazione: "read" });
      return storage.getItem(chiave);
    },

    storageScrivi: (chiave, valore) => {
      esigi(permessi, { tipo: "storage", operazione: "write" });
      storage.setItem(chiave, valore);
    },

    ui: (superficie, idPlugin) => {
      esigi(permessi, { tipo: "ui", superficie });
      host.apriSuperficie(superficie, idPlugin);
    },
  };
  return Object.freeze(contesto);
};

/**
 * L'esecuzione di un plugin a codice: la funzione riceve SOLO il contesto —
 * nessun editor, nessuna chiusura sull'host. Il codice del plugin che cerca
 * lo stato dell'editor sui propri argomenti non lo trova.
 *
 * ⚠️ Onestà: nel regno corrente i globali restano raggiungibili da codice
 * ostile (la ricevuta lo dichiara); questa funzione chiude la via UFFICIALE.
 */
export const eseguiPlugin = (
  contesto: ContestoPlugin,
  corpo: (contesto: ContestoPlugin) => unknown,
): unknown => corpo(contesto);
