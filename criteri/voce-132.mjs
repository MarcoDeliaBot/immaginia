// Voce 132 — modalità giorno/notte unica in tutto il sito
export const voce = 132;
export const titolo = "Modalità giorno/notte unica in tutto il sito";
export const criterio =
  "il motore del tema esiste (lib/tema + chiave «tema» nelle preferenze) E in src/app non resta nessun bg-white fisso senza variante dark: — finché ce ne sono, quelle superfici restano bianche a tema notte";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");

  const motore = await readFile("src/lib/tema/motore.ts", "utf8").catch(() => null);
  const pref = await readFile("src/lib/server/preferenze-utente.ts", "utf8").catch(() => "");
  const motoreOk = motore !== null && pref.includes('"tema"');

  // Conta le occorrenze di `bg-white` senza `dark:` sulla stessa riga, in src/app.
  const residui = [];
  const visita = async (dir) => {
    for (const voce of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, voce.name);
      if (voce.isDirectory()) await visita(p);
      else if (/\.tsx?$/.test(voce.name)) {
        const righe = (await readFile(p, "utf8")).split("\n");
        righe.forEach((r, i) => {
          if (r.includes("bg-white") && !r.includes("dark:")) residui.push(`${p}:${i + 1}`);
        });
      }
    }
  };
  await visita("src/app");

  if (motoreOk && residui.length === 0) {
    return {
      esito: "verde",
      prova: "src/lib/tema/motore.ts + chiave «tema» in preferenze-utente.ts, e zero bg-white senza dark: in src/app",
    };
  }
  return {
    esito: "rosso",
    prova: motoreOk
      ? `il motore c'è (src/lib/tema/motore.ts, chiave «tema» in preferenze-utente.ts) ma restano ${residui.length} bg-white senza dark: in src/app — primi: ${residui.slice(0, 3).join(", ")}`
      : "manca il motore del tema (src/lib/tema/motore.ts o la chiave «tema» nelle preferenze)",
  };
};
