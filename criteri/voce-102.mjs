// Voce 102 — avviso 30 giorni prima di ogni aumento
export const voce = 102;
export const titolo = "Avviso 30 giorni prima di ogni aumento";
export const criterio =
  "Il preavviso (features/prezzi/preavviso.ts) e' mostrato nelle tre superfici dettate da Marco: checkout, /account, email — cioe' il modulo ha importatori in quelle superfici, non solo un test";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { access } = await import("node:fs/promises");
  const run = promisify(execFile);
  // Il modulo puro deve esistere (consegnato il 17/8, PRESE riga 44).
  const moduloEsiste = await access("src/features/prezzi/preavviso.ts")
    .then(() => true)
    .catch(() => false);
  if (!moduloEsiste) {
    return { esito: "rosso", prova: "src/features/prezzi/preavviso.ts non esiste piu'" };
  }
  // Chi lo importa DENTRO src/ (i test non contano: non mostrano niente a nessuno).
  const out = await run("grep", ["-rln", "prezzi/preavviso", "src"]).catch(
    (e) => ({ stdout: e.stdout ?? "" }),
  );
  const importatori = out.stdout
    .trim()
    .split("\n")
    .filter(Boolean)
    .filter((f) => f !== "src/features/prezzi/preavviso.ts");
  const checkout = importatori.filter(
    (f) => f.includes("subscriptions") || f.includes("acquista") || f.includes("checkout"),
  );
  const account = importatori.filter((f) => f.includes("account"));
  const email = importatori.filter((f) => /mail|email/i.test(f));
  if (checkout.length && account.length && email.length) {
    return {
      esito: "verde",
      prova: `preavviso importato nelle tre superfici — checkout: ${checkout[0]}, account: ${account[0]}, email: ${email[0]}`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `il modulo puro esiste (src/features/prezzi/preavviso.ts, provato da tests/preavviso.test.ts) ma ha ${importatori.length} importatori in src/` +
      (importatori.length ? ` (${importatori.join(", ")})` : "") +
      ": nessuna delle tre superfici dettate (checkout, /account, email) mostra il preavviso — il calcolo c'e', l'avviso no",
  };
};
