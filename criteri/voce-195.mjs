// Voce 195 — node muore dentro la raccolta rifiuti di V8 su questo computer
export const voce = 195;
export const titolo = "node muore dentro la raccolta rifiuti di V8 su questo computer";
export const criterio =
  "il crollo e' a monte (V8/kernel/hardware, nessuna riga nostra nella pila) e non si ripara da qui; la parte NOSTRA e' la sorveglianza: il registro dei crolli si scrive (prove-unita.mjs) E si guarda prima di ogni pubblicazione (preflight/semaforo)";
export const esegui = async () => {
  const { readFile, access } = await import("node:fs/promises");
  const guardia = await readFile("scripts/prove-unita.mjs", "utf8");
  const scrive = guardia.includes("crolli.log");
  let provaPositiva = false;
  try {
    await access("tests/guardia-crolli.test.ts");
    provaPositiva = true;
  } catch {}
  let legge = false;
  for (const f of ["scripts/preflight-pubblicazione.mjs", "scripts/semaforo-pubblicazione.mjs"]) {
    try {
      if ((await readFile(f, "utf8")).includes("crolli")) legge = true;
    } catch {}
  }
  if (scrive && provaPositiva && legge) {
    return { esito: "verde", prova: "prove-unita.mjs scrive crolli.log, tests/guardia-crolli.test.ts lo prova, e il percorso di pubblicazione lo legge" };
  }
  if (scrive && provaPositiva && !legge) {
    return {
      esito: "rosso",
      prova:
        "meta' sorveglianza: prove-unita.mjs:63 scrive ~/.local/state/immaginia/crolli.log (con controllo positivo in tests/guardia-crolli.test.ts), ma il criterio di accettazione della voce — «il registro si guarda prima di ogni pubblicazione» — non ha un gancio: ne' scripts/preflight-pubblicazione.mjs ne' scripts/semaforo-pubblicazione.mjs nominano mai i crolli (grep -c: 0 e 0). Un registro che nessuno legge e' un file, non una sorveglianza",
    };
  }
  return { esito: "rosso", prova: `manca anche la scrittura: crolli.log in prove-unita.mjs=${scrive}, guardia-crolli.test.ts=${provaPositiva}` };
};
