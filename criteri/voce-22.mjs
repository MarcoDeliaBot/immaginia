// Voce 22 — anima una foto: scegliere il modello e aprire la spesa
export const voce = 22;
export const titolo = "Anima una foto";
export const criterio =
  "Esiste nel server un modello image-to-video scelto e chiamabile (fornitore esterno); oggi c'e' solo la promessa sulla pagina roadmap";
export const esegui = async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  // Si cerca in TUTTO src/lib/server: un modello i2v avrebbe il suo modulo o
  // starebbe accanto alle altre chiamate Replicate.
  const dir = "src/lib/server";
  const nomi = await readdir(dir);
  const firme = /stable-video|kling|luma|runway|wan2|img2vid|image-to-video|i2v/i;
  const colpiti = [];
  for (const nome of nomi) {
    if (!nome.endsWith(".ts")) continue;
    const testo = await readFile(`${dir}/${nome}`, "utf8");
    if (firme.test(testo)) colpiti.push(nome);
  }
  if (colpiti.length > 0) {
    return { esito: "verde", prova: `modello i2v trovato in ${colpiti.join(", ")}` };
  }
  return {
    esito: "rosso",
    prova:
      "nessun file di src/lib/server nomina un modello image-to-video (stable-video/kling/luma/runway/wan2/i2v); l'unica traccia e' la promessa in app/(marketing)/roadmap/page.tsx:536 («passera' da un fornitore esterno»)",
  };
};
