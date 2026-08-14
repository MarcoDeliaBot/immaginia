// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ dal CLIENT (19/7): fire-and-forget verso POST /api/activity.
// Mai bloccare l'azione dell'utente: niente await nei chiamanti, niente
// errori mostrati — il log è un di più, non un requisito.
//
// ⚠️ IN DEMO NON PARTE NIENTE, E NON È PIÙ «va bene così» (voce 105).
// Questa riga diceva che senza account il server risponde 401 e amen. Ma il
// 401 è la RISPOSTA: la richiesta partiva lo stesso, ed è esattamente ciò
// che la voce 105 promette di non fare. Adesso senza progetto attivo la
// funzione esce prima di toccare la rete.
//
// PROGETTO ATTIVO (19/7): l'editor registra qui l'id del progetto aperto, così
// OGNI azione client (export, template…) eredita il targetId senza che ogni
// punto di chiamata debba conoscerlo. Il pannello "cronologia" in basso a
// sinistra legge poi le azioni di QUEL progetto. In demo resta null → niente
// log e niente cronologia (il progetto "demo" non è reale).
// ─────────────────────────────────────────────────────────────────────────────

let activeProjectId: string | null = null;

/** L'editor chiama questo all'apertura di un progetto reale (null in demo). */
export const setActiveProject = (id: string | null) => {
  activeProjectId = id;
};

export const logClientActivity = (
  action: string,
  targetId?: string,
  meta?: string,
) => {
  // se il chiamante non passa un targetId, usa il progetto aperto
  const target = targetId ?? activeProjectId ?? undefined;
  // ── ⚠️ SENZA PROGETTO NON SI REGISTRA NIENTE (voce 105) ─────────────────
  // Il commento qui sopra diceva che in `/demo` «il server risponde 401 e va
  // bene così». Non va bene: la richiesta PARTE. Chi prova il prodotto senza
  // account, applicando un modello o importando un PSD, spediva una POST a
  // `/api/activity` con `targetId` vuoto — che il server rifiuta, ma che è
  // comunque una scrittura tentata verso un progetto che non esiste, e che
  // rende falsa la promessa «dalla demo non parte niente».
  // Non è nemmeno una perdita: senza `targetId` quella riga non sarebbe
  // finita nella cronologia di nessun progetto. Era traffico e basta.
  if (!target) return;
  try {
    void fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, targetId: target, meta }),
      keepalive: true, // sopravvive anche se la pagina sta navigando via
    }).catch(() => {});
  } catch {
    // mai far fallire un export per colpa del log
  }
};
