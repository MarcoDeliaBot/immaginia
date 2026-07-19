// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ dal CLIENT (19/7): fire-and-forget verso POST /api/activity.
// Mai bloccare l'azione dell'utente: niente await nei chiamanti, niente
// errori mostrati. Se l'utente non è loggato (es. /demo) il server risponde
// 401 e va bene così — il log è un di più, non un requisito.
// ─────────────────────────────────────────────────────────────────────────────

export const logClientActivity = (
  action: string,
  targetId?: string,
  meta?: string,
) => {
  try {
    void fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, targetId, meta }),
      keepalive: true, // sopravvive anche se la pagina sta navigando via
    }).catch(() => {});
  } catch {
    // mai far fallire un export per colpa del log
  }
};
