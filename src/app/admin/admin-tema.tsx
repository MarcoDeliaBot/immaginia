"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DEL TEMA DELLA CONSOLE (fase 1, 8/8)
//
// Il prototipo (`design/immaginia-admin.html`) ha due temi e un pulsante che li
// scambia, con la scelta ricordata. Qui c'è la stessa cosa, con tre differenze
// tutte dovute al fatto che questa non è una pagina statica ma una pagina resa
// dal server:
//
//  1. L'attributo sta su `<html>`, non su un contenitore interno, così lo
//     script di `SCRIPT_TEMA` può applicarlo PRIMA del primo disegno.
//  2. L'icona la sceglie il CSS leggendo l'attributo. Sceglierla in JavaScript
//     vorrebbe dire che il server (che non sa la scelta) e il browser rendono
//     due alberi diversi: è l'errore di idratazione, e su questa pagina si
//     vedrebbe come un lampo dell'icona sbagliata a ogni caricamento.
//  3. L'etichetta è FISSA — «Cambia tema chiaro/scuro», come nel prototipo — e
//     non «Passa al tema chiaro». Una etichetta che dipende dallo stato ricade
//     nel problema (2), e per giunta si legge sempre al contrario di quello che
//     uno si aspetta.
// ─────────────────────────────────────────────────────────────────────────────

/** Dove il browser ricorda la scelta. Lo stesso nome lo usa `SCRIPT_TEMA`. */
export const TEMA_STORAGE = "imm.admin.tema";

/** I due valori possibili. «scuro» è il predefinito, come nel prototipo. */
export type TemaAdmin = "scuro" | "chiaro";

// Lo script che gira prima del primo disegno. È scritto a mano e non generato
// perché deve restare corto: sta nell'HTML, quindi ogni carattere viaggia a
// ogni caricamento della console.
// ⚠️ Il `try` non è decorativo: in una finestra anonima con i cookie di terze
// parti bloccati `localStorage` può LANCIARE invece di tornare `null`, e senza
// la rete di sicurezza la console resterebbe una pagina bianca. Il ripiego è il
// tema scuro, cioè il predefinito.
export const SCRIPT_TEMA = `try{var t=localStorage.getItem(${JSON.stringify(
  TEMA_STORAGE,
)});if(t==="chiaro")document.documentElement.dataset.admTema="chiaro"}catch(e){}`;

/** Applica un tema adesso e lo ricorda. Esportata perché la useranno anche le
 *  prove in browser: pilotare il tema senza cliccare rende la misura del
 *  contrasto ripetibile. */
export const applicaTema = (tema: TemaAdmin) => {
  const radice = document.documentElement;
  if (tema === "chiaro") radice.dataset.admTema = "chiaro";
  else delete radice.dataset.admTema;
  try {
    localStorage.setItem(TEMA_STORAGE, tema);
  } catch {
    // Se non si può ricordare, il tema vale comunque per questa visita: meglio
    // di un pulsante che non fa niente.
  }
};

export const InterruttoreTema = () => (
  <button
    type="button"
    className="adm-icon-btn"
    data-testid="admin-tema"
    aria-label="Cambia tema chiaro/scuro"
    onClick={() =>
      applicaTema(
        document.documentElement.dataset.admTema === "chiaro"
          ? "scuro"
          : "chiaro",
      )
    }
  >
    {/* luna → si vede quando il tema è scuro, e porta al chiaro */}
    <svg
      className="adm-icona-scuro"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" />
    </svg>
    {/* sole → si vede quando il tema è chiaro, e porta allo scuro */}
    <svg
      className="adm-icona-chiaro"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.5 19.5l1.7-1.7M17.8 6.2l1.7-1.7" />
    </svg>
  </button>
);
