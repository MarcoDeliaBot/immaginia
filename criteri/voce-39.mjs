// Voce 39 — upscale V2 (Real-ESRGAN), chiesto da Marco il 18/7.
// Il V1 esiste (src/lib/upscale.ts, Swin2SR 2× in-browser); il V2 è un motore
// diverso — Real-ESRGAN ricostruisce il dettaglio invece di interpolarlo.
// Il criterio cerca il motore V2 in TUTTO src/, non solo in upscale.ts:
// se un giorno nasce come upscale-v2.ts deve diventare verde da solo.
export const voce = 39;
export const titolo = "Upscale V2 (Real-ESRGAN)";
export const criterio =
  "un modulo in src/ usa Real-ESRGAN; il V1 Swin2SR da solo non basta";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const file = (await readdir("src", { recursive: true })).filter(
    (f) => f.endsWith(".ts") || f.endsWith(".tsx"),
  );
  const conEsrgan = [];
  for (const f of file) {
    const testo = await readFile(`src/${f}`, "utf8");
    if (/esrgan/i.test(testo)) conEsrgan.push(f);
  }
  const v1 = await readFile("src/lib/upscale.ts", "utf8");
  const v1Presente = v1.includes("swin2SR");
  if (conEsrgan.length > 0) {
    return {
      esito: "verde",
      prova: `Real-ESRGAN compare in: ${conEsrgan.join(", ")} (V1 Swin2SR in upscale.ts: ${v1Presente})`,
    };
  }
  return {
    esito: "rosso",
    prova: `il V1 c'è (src/lib/upscale.ts:10 — Xenova/swin2SR-classical-sr-x2-64), ma «esrgan» non compare in nessuno dei ${file.length} file di src/: il V2 chiesto il 18/7 non è mai stato costruito`,
  };
};
