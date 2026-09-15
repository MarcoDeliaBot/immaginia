// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELL'OSPITE CHE MODIFICA, FUORI DAL PACCHETTO INIZIALE (voce 248).
//
// Le mostra solo la pagina `/review/[token]/modifica`, che le registra
// all'import (voce 32: `en.ts` è l'unico dizionario nel pacchetto iniziale, e
// ogni chiave che vive lì la pagano tutte le pagine). Le traduzioni stanno nei
// 35 dizionari, come per `en-collab.ts`.
// ─────────────────────────────────────────────────────────────────────────────
export const enOspite = {
  "ospite.entra": "Enter the editor",
  "ospite.solaLettura": "Edit permission was withdrawn: from now on view only. Changes not yet sent were not saved — ask whoever shared the project for a new link.",
  "ospite.spento": "Shared editing is not available right now.",
  "ospite.pianoRichiesto": "The project owner's plan does not allow shared editing at the moment.",
  "ospite.registrati": "Create a free account to save your own projects.",
} as const;

