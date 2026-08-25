// Voce 169 — una foto sotto un gruppo di cornici (18/8)
export const voce = 169;
export const titolo = "Una foto sotto un gruppo di cornici";
export const criterio =
  "una sola immagine in sottofondo si vede da tutti i buchi di un gruppo di cornici — oggi ogni cornice si riempie da sola con la propria foto (una URL per cella) e nessuna funzione condivide un'immagine fra piu' cornici";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");

  const utilsDir = "src/features/editor/utils";
  const fileCornici = (await readdir(utilsDir)).filter((f) => /frame|cornic/i.test(f));

  // esiste una funzione che mette UNA immagine sotto un GRUPPO di cornici?
  const hit = [];
  for (const f of fileCornici) {
    const testo = await readFile(`${utilsDir}/${f}`, "utf8");
    if (/sotto.*gruppo|gruppo di cornici|fotoSottoIlGruppo|immagine condivisa|sharedImage|underlay/i.test(testo)) {
      hit.push(f);
    }
  }

  // la controprova: com'e' fatto oggi il riempimento
  const fit = await readFile(`${utilsDir}/frame-fit.ts`, "utf8");
  const unaCorniceAllaVolta = fit.includes("export const fotoNellaCornice");
  const run = await readFile(`${utilsDir}/frame-fill-run.ts`, "utf8");
  const unaUrlPerCella = run.includes("riempiCelle");

  if (hit.length > 0) {
    return { esito: "verde", prova: `la foto condivisa sotto il gruppo esiste in ${hit.join(", ")}` };
  }
  return {
    esito: "rosso",
    prova:
      `nessuno dei ${fileCornici.length} moduli-cornice (${fileCornici.join(", ")}) contiene una foto condivisa sotto un gruppo: ` +
      `il riempimento e' per singola cella — fotoNellaCornice prende UNA cornice e UNA immagine (frame-fit.ts:204, presente: ${unaCorniceAllaVolta}) ` +
      `e riempiCelle assegna una URL diversa a ogni cella vuota (frame-fill-run.ts:55, presente: ${unaUrlPerCella}) — ` +
      `l'immagine unica vista da tutti i buchi del gruppo non ha ne' modello ne' montaggio`,
  };
};
