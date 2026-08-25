// Voce 89 — misurare la pubblicita' prima di pagarla
export const voce = 89;
export const titolo = "Misurare la pubblicita' prima di pagarla";
export const criterio =
  "Esistono i tre pezzi chiesti: parametri di campagna (utm) letti e conservati all'iscrizione lato server, e un riquadro di acquisizione nel pannello Admin che conta arrivi/progetti/ritorni";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const grep = async (pattern, ...dove) =>
    (
      await run("grep", ["-rln", "-E", pattern, ...dove]).catch((e) => ({
        stdout: e.stdout ?? "",
      }))
    ).stdout
      .trim()
      .split("\n")
      .filter(Boolean);
  // (a) la cattura server-side dei parametri di campagna: utm_source/utm_campaign
  // letti nel codice server o API (le sidebar dell'editor linkano Unsplash con
  // ?utm_source in USCITA: non sono una cattura, e stanno fuori da questi percorsi).
  const cattura = await grep(
    "utm_(source|campaign|medium)",
    "src/lib/server",
    "src/app/api",
    "src/features/auth",
  );
  // (b) un riquadro di acquisizione nel pannello Admin. Non si cerca «campagna»:
  // la parola compare in un commento di admin-ai-panel.tsx e mentirebbe verde.
  const pannello = await grep("acquisizion|utm_", "src/app/admin");
  if (cattura.length && pannello.length) {
    return {
      esito: "verde",
      prova: `cattura campagne in ${cattura[0]}, riquadro acquisizione in ${pannello[0]}`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `cattura dei parametri di campagna in src/lib/server+src/app/api+src/features/auth: ${cattura.length} file; ` +
      `riquadro acquisizione in src/app/admin: ${pannello.length} file — ` +
      "nessun link tracciato viene letto ne' conservato all'iscrizione e il pannello non dice da dove arriva chi arriva: oggi un euro di pubblicita' non sarebbe misurabile",
  };
};
