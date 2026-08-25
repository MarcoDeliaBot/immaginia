// Voce 164 — dal progetto al template, dal template alla comunita' (Marco, 17/8)
export const voce = 164;
export const titolo = "Dal progetto al template, dal template alla comunita'";
export const criterio =
  "le tre porte esistono: proposta di un progetto come template, approvazione (visibile a Pro e Ultra), e il secondo gesto del solo superuser che lo rende libero per tutti — oggi un template e' un booleano senza stati e l'unica via e' l'ingest del superuser";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const schema = await readFile("src/db/schema.ts", "utf8");
  const templates = await readFile("src/app/api/[[...route]]/templates.ts", "utf8");
  const projects = await readFile("src/app/api/[[...route]]/projects.ts", "utf8");

  // 1. lo stato del template: proposto → approvato (non un booleano secco)
  const statoTemplate = /proposto|approvato|templateState|statoTemplate/i.test(schema);
  const booleanoSecco = /isTemplate:\s*boolean\("isTemplate"\)/.test(schema);

  // 2. la porta della proposta: una rotta con cui l'utente propone il SUO progetto
  const portaProposta = /proponi|proposta|candidatura/i.test(templates) || /proponi|proposta.*template/i.test(projects);

  // 3. la visibilita' a livelli: approvato = Pro e Ultra, libero = tutti (superuser)
  const visibilitaLivelli = /pro.*ultra|visibilit/i.test(templates);

  if (statoTemplate && portaProposta && visibilitaLivelli) {
    return {
      esito: "verde",
      prova: "schema con stati proposto/approvato + rotta della proposta + visibilita' Pro/Ultra nei templates",
    };
  }
  return {
    esito: "rosso",
    prova:
      `il template nel database e' un booleano secco, isTemplate (schema.ts:118, ${booleanoSecco}) — nessuno stato proposto/approvato (${statoTemplate}); ` +
      `nessuna rotta con cui un utente propone il proprio progetto (${portaProposta}): l'unica via e' POST /api/templates/ingest, che accetta solo la chiave d'avvio o la sessione superuser (templates.ts:5-6); ` +
      `e la visibilita' a livelli (approvato = Pro e Ultra, libero per tutti = secondo gesto del superuser) non esiste (${visibilitaLivelli}) — ` +
      `manca anche il presupposto dichiarato dalla voce: il ruolo revisore della 163, anch'essa rossa`,
  };
};
