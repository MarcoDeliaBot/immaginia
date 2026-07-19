// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ dal CLIENT (19/7): fire-and-forget verso POST /api/activity.
// Mai bloccare l'azione dell'utente: niente await nei chiamanti, niente
// errori mostrati. Se l'utente non è loggato (es. /demo) il server risponde
// 401 e va bene così — il log è un di più, non un requisito.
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
