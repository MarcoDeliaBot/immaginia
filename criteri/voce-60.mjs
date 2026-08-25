// Voce 60 — vettoriale AI, e da immagine a vettoriale (vectorizer raster→SVG)
export const voce = 60;
export const titolo = "Vettoriale AI, e da immagine a vettoriale";
export const criterio =
  "Esiste un vectorizer raster→SVG: una dipendenza (potrace/imagetracer) o un modulo di vettorializzazione nel sorgente";
export const esegui = async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  const dipendenze = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
  }).filter((d) => /potrace|imagetracer|vtracer|vectorize/i.test(d));
  const files = (await readdir("src", { recursive: true })).filter((f) =>
    /\.(ts|tsx)$/.test(f)
  );
  const moduli = [];
  for (const f of files) {
    const testo = await readFile(`src/${f}`, "utf8");
    if (/vectoriz|vettorializz|potrace|imagetracer/i.test(testo)) {
      moduli.push(`src/${f}`);
    }
  }
  if (dipendenze.length > 0 || moduli.length > 0) {
    return {
      esito: "verde",
      prova: `dipendenze: ${dipendenze.join(", ") || "nessuna"}; moduli: ${moduli.slice(0, 3).join(", ") || "nessuno"}`,
    };
  }
  return {
    esito: "rosso",
    prova: `package.json: zero dipendenze di tracciamento (potrace/imagetracer/vtracer); ${files.length} file .ts/.tsx scanditi: zero occorrenze di vectoriz/vettorializz — da un PNG non esce un SVG, il pulsante che chi arriva da Illustrator cerca non c'e'`,
  };
};
