// Voce 192 — i 17 template predefiniti vivono nel codice
export const voce = 192;
export const titolo = "I 17 template predefiniti vivono nel codice";
export const criterio =
  "i template predefiniti stanno nel database e compaiono in Gestione template; oggi sono costanti in builtin-templates.ts, l'editor li carica da li' e l'elenco admin legge solo project.isTemplate";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const dati = await readFile("src/features/editor/data/builtin-templates.ts", "utf8");
  const sidebar = await readFile("src/features/editor/components/template-sidebar.tsx", "utf8");
  const elenco = await readFile("src/lib/server/admin-templates.ts", "utf8");
  const inCodice = (dati.match(/id: "builtin-/g) ?? []).length;
  const editorDaCodice = sidebar.includes("loadBuiltinTemplates");
  const adminSoloDb = elenco.includes('p."isTemplate" = true') && !/BUILTIN/i.test(elenco);
  if (inCodice >= 17 && editorDaCodice && adminSoloDb) {
    return {
      esito: "rosso",
      prova: `builtin-templates.ts — ${inCodice} template come costanti nel codice; template-sidebar.tsx:18 li carica da li' (loadBuiltinTemplates); admin-templates.ts:33 (elencoTemplateAdmin) legge solo project.isTemplate dal DB: i predefiniti non compaiono in Gestione template e non si modificano (la rotta seed di admin.ts li copia in public_design, cioe' la galleria, non fra i template gestibili)`,
    };
  }
  return {
    esito: "verde",
    prova: `la disposizione e' cambiata: in-codice=${inCodice}, editor-da-codice=${editorDaCodice}, admin-solo-db=${adminSoloDb} — verificare che i predefiniti compaiano in Gestione template`,
  };
};
