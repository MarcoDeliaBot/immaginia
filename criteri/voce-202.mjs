// Voce 202 — il nome in prestito: il ruolo --su-scuro esiste, ma restano usi di
// primary-foreground come FONDO (il token di testo usato come velo chiaro).
export const voce = 202;
export const titolo = "Il nome in prestito: 42 righe su 48 convertite";
export const criterio =
  "il ruolo --su-scuro è dichiarato ed esposto a Tailwind, e nessuna classe usa più bg-primary-foreground come fondo: il token di testo non fa da velo chiaro";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");

  const globals = await readFile("src/app/globals.css", "utf8");
  const tw = await readFile("tailwind.config.ts", "utf8");
  const ruoloDichiarato = /--su-scuro:\s*\d/.test(globals);
  const ruoloEsposto = tw.includes('"su-scuro"');

  // tutti gli usi di bg-primary-foreground (anche hover:) sono il token di
  // testo usato come fondo — il nome in prestito che la voce censisce.
  const residui = [];
  const visita = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) await visita(p);
      else if (/\.(tsx|ts)$/.test(e.name)) {
        const righe = (await readFile(p, "utf8")).split("\n");
        righe.forEach((riga, i) => {
          const pos = riga.indexOf("bg-primary-foreground");
          if (pos < 0) return;
          // i commenti che SPIEGANO quale classe non usare non sono usi
          const commento = riga.indexOf("//");
          if (commento >= 0 && commento < pos) return;
          residui.push(`${p}:${i + 1}`);
        });
      }
    }
  };
  await visita("src");

  if (ruoloDichiarato && ruoloEsposto && residui.length === 0) {
    return {
      esito: "verde",
      prova:
        "--su-scuro dichiarato in src/app/globals.css ed esposto in tailwind.config.ts, zero usi di bg-primary-foreground come fondo in src",
    };
  }
  if (!ruoloDichiarato || !ruoloEsposto) {
    return {
      esito: "rosso",
      prova: `il ruolo manca: dichiarato in globals.css=${ruoloDichiarato}, esposto in tailwind.config.ts=${ruoloEsposto}`,
    };
  }
  return {
    esito: "rosso",
    prova: `il ruolo esiste (globals.css --su-scuro, tailwind.config.ts "su-scuro") ma restano ${residui.length} usi di bg-primary-foreground come fondo: ${residui.join(", ")} — i due censiti il 23/8 (wordmark.tsx, anteprima-grande.tsx) più i pomelli degli interruttori che la scheda 147 diceva di non toccare finché il ruolo non esisteva: ora esiste`,
  };
};
