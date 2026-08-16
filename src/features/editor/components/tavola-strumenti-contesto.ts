"use client";

import { createContext } from "react";

// ── PERCHE' UN CONTESTO E NON UNA PROP ──
// Il pulsante che chiude sta dentro OGNI pannello (`<ToolSidebarClose/>`, 31
// file), mentre chi sa se la tavola è aperta e chi la sa animare è il guscio
// (`EditorToolPanels`). Passare una prop vorrebbe dire toccare trentuno
// componenti per una cosa che non li riguarda; il contesto lascia il pulsante
// dov'è e gli dà lo stato vero.
//
// ⚠️ Sta in un file suo, e non accanto al guscio, per non chiudere un anello:
// il guscio importa i pannelli, i pannelli importano il pulsante. Se il
// pulsante importasse dal guscio, l'anello si chiuderebbe.

export interface TavolaStrumenti {
  /** `false` mentre la tavola sta scivolando via: allora non è più aperta. */
  aperta: boolean;
  /** Chiude con l'animazione e riporta il focus a chi l'aveva aperta. */
  chiudi: () => void;
}

export const TavolaStrumentiContesto = createContext<TavolaStrumenti | null>(null);
