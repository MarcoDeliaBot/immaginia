// Voce 312 (voce 246) — il censimento delle app esterne
// Lettera 294 (voce 365): il censimento consegnato dalla tranche 0
// (`docs/censimento-voce-246-app.md`) diventa verificabile a macchina.
export const voce = 312;
export const titolo = "Il censimento delle app: cosa esiste gratis e come entra da noi";
export const criterio =
  "Il censimento esiste come documento nel repo: una tabella di servizi esterni gratuiti dove OGNI riga dichiara piano gratuito, licenza/termini e forma d'integrazione — con la sezione degli scartati col motivo e la regola d'onestà «dove non ho letto i termini è scritto da verificare»";

export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const percorso = "docs/censimento-voce-246-app.md";
  const testo = await readFile(percorso, "utf8");
  const righe = testo.split("\n");
  const rigaDi = (frammento) => righe.findIndex((r) => r.includes(frammento)) + 1;

  // Le tre colonne della promessa, su OGNI riga della tabella dei candidati.
  const inizioTabella = rigaDi("## LA TABELLA");
  const inizioScartati = rigaDi("## SCARTATI");
  const righeCandidati = righe.slice(inizioTabella, inizioScartati - 1).filter((r) => /^\| \d+ \|/.test(r));
  const complete = righeCandidati.filter(
    (r) => /gratuit|locale|free|chiave/i.test(r) && /licenza|License|MIT|Apache|CC|da verificare/i.test(r) && /client-side|server-side|API|npm|WASM|bundled/i.test(r),
  );
  const onesta = /da verificare/.test(testo);
  const scartatiConMotivo = righe
    .slice(inizioScartati - 1, rigaDi("## NOTE") - 1)
    .filter((r) => /^\|/.test(r) && r.length > 40).length;

  if (
    righeCandidati.length >= 5 &&
    complete.length === righeCandidati.length &&
    onesta &&
    scartatiConMotivo > 0
  ) {
    return {
      esito: "verde",
      prova:
        `${percorso}:1 (${righe.length} righe): ${righeCandidati.length} candidati in tabella (da riga ${inizioTabella}), ` +
        `tutti con piano gratuito + licenza + forma d'integrazione (${complete.length}/${righeCandidati.length} complete); ` +
        `la regola d'onestà «da verificare» compare a riga ${rigaDi("da verificare")}; ` +
        `scartati col motivo: ${scartatiConMotivo} righe da ${inizioScartati}`,
    };
  }
  return {
    esito: "rosso",
    prova: `candidati ${righeCandidati.length} (complete ${complete.length}); regola d'onestà: ${onesta}; scartati col motivo: ${scartatiConMotivo}`,
  };
};
