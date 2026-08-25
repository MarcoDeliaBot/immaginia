// Voce 37 — font gratuiti in crescita (lavoro continuo: il criterio e' il pavimento)
export const voce = 37;
export const titolo = "Font gratuiti in crescita";
export const criterio =
  "il catalogo del pannello Testo conta almeno 140 famiglie e il progetto self-hosta almeno 120 pacchetti @fontsource: il pavimento e' la misura del 25/8, scendere sotto e' regressione";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const catalogo = await readFile(
    "src/features/editor/catalogs/fonts.ts",
    "utf8",
  );
  const inizio = catalogo.indexOf("export const fonts = [");
  const fine = catalogo.indexOf("];", inizio);
  const famiglie = (
    catalogo.slice(inizio, fine).match(/"[^"]+"/g) ?? []
  ).length;
  const pkg = await readFile("package.json", "utf8");
  const pacchetti = (pkg.match(/"@fontsource(?:-variable)?\//g) ?? []).length;
  if (famiglie >= 140 && pacchetti >= 120) {
    return {
      esito: "verde",
      prova: `catalogs/fonts.ts: ${famiglie} famiglie nell'array fonts (pavimento 140); package.json: ${pacchetti} pacchetti @fontsource self-hosted (pavimento 120). Misura del 25/8: 156 e 137`,
    };
  }
  return {
    esito: "rosso",
    prova: `famiglie nel catalogo: ${famiglie} (minimo 140), pacchetti @fontsource: ${pacchetti} (minimo 120) — il catalogo e' regredito sotto il pavimento`,
  };
};
