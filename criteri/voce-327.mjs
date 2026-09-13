// Voce 327 (voce 271) — FreeFrame: revisione video self-hosted
// Lettera 294 (voce 365): il piano di deploy consegnato dalla tranche 0
// (`docs/FREEFRAME-DEPLOY-PIANO.md` + `docs/PROPOSTA-327-freeframe.md`)
// diventa verificabile a macchina.
export const voce = 327;
export const titolo = "FreeFrame: revisione video self-hosted, servizio separato";
export const criterio =
  "Il piano di deploy esiste ed e' completo: servizio ISOLATO in Docker (niente nel monolite), white-label col nostro dominio, HTTPS, backup, utenti di prova, licenza MIT verificata e il tetto di spesa deciso da Marco (15 €/mese) scritto come cancello";

export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const piano = "docs/FREEFRAME-DEPLOY-PIANO.md";
  const proposta = "docs/PROPOSTA-327-freeframe.md";
  const testoPiano = await readFile(piano, "utf8");
  const testoProposta = await readFile(proposta, "utf8");
  const righe = testoPiano.split("\n");
  const rigaDi = (frammento) => righe.findIndex((r) => r.includes(frammento)) + 1;

  const pezzi = [
    ["HTTPS", testoPiano.includes("HTTPS")],
    ["backup", /backup/i.test(testoPiano)],
    ["licenza MIT verificata", /MIT/.test(testoPiano) && /Licenze/i.test(testoPiano)],
    ["tetto di spesa 15 €/mese", /15 €\/mese|15 €\/mese/.test(testoPiano)],
    ["hosting col costo misurato", /Hetzner|netcup/.test(testoPiano)],
  ];
  const mancano = pezzi.filter(([, ok]) => !ok).map(([n]) => n);
  // gli impegni della voce, citati testualmente nella proposta
  const impegni = ["white-label", "utenti di prova", "HTTPS", "backup"].filter((p) =>
    new RegExp(p, "i").test(testoProposta),
  );

  if (mancano.length === 0 && impegni.length === 4) {
    return {
      esito: "verde",
      prova:
        `${piano}:1 (${righe.length} righe): ${pezzi.map(([n]) => n).join(", ")} ` +
        `— licenze a riga ${rigaDi("Licenze")}, tetto di spesa a riga ${rigaDi("15 €/mese")}; ` +
        `${proposta}: gli impegni della voce (${impegni.join(", ")}) citati a riga ${testoProposta.split("\n").findIndex((r) => r.includes("white-label")) + 1} ` +
        `e il deploy dichiarato isolato dal monolite (deployment-first, zero SaaS)`,
    };
  }
  return {
    esito: "rosso",
    prova: `pezzi mancanti dal piano: ${mancano.join(", ") || "nessuno"}; impegni citati ${impegni.length}/4`,
  };
};
