// Voce 170 — notifiche sulle note nei progetti condivisi
export const voce = 170;
export const titolo = "Notifiche sulle note nei progetti condivisi";
export const criterio =
  "Una nota su un progetto condiviso fa partire la campanella: NotificationKind ha un tipo per le note e la rotta delle note chiama notify()";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const grafo = await readFile("src/lib/server/social-graph.ts", "utf8");
  const note = await readFile("src/app/api/[[...route]]/notes.ts", "utf8");
  // Il tipo di notifica: l'unione NotificationKind deve contenere una voce
  // per le note (es. "note", "project_note").
  const blocco = grafo.match(/NotificationKind =([\s\S]*?);/)?.[1] ?? "";
  const tipoNota = /"(project_)?not[ae]\w*"/.test(blocco);
  // La rotta delle note deve far partire l'avviso.
  const chiamaNotify = /\bnotify\s*\(/.test(note);
  if (tipoNota && chiamaNotify) {
    return {
      esito: "verde",
      prova: "NotificationKind ha il tipo per le note (social-graph.ts) e notes.ts chiama notify()",
    };
  }
  return {
    esito: "rosso",
    prova:
      `tipo-nota in NotificationKind: ${tipoNota} (social-graph.ts:55-74 elenca follow/like/comment/friend_*/project_invite/project_stage/critique/contatto_*, niente note); ` +
      `notes.ts chiama notify(): ${chiamaNotify} (119 righe, ogni query filtra per userId — notes.ts:6,34 — quindi nessun condiviso vede la nota e nessuna campanella parte; email Pro/Ultra idem)`,
  };
};
