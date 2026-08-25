// Voce 191 — 28 miniature di template su 35 sono rotte in produzione
export const voce = 191;
export const titolo = "28 miniature di template su 35 sono rotte in produzione";
export const criterio =
  "le miniature SVG hanno una strada nel codice: o la lettura le accetta in sicurezza o esiste una conversione in raster; oggi /api/img/template rifiuta tutto cio' che non e' png|jpeg|webp|gif e nessuno converte";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const rotta = await readFile("src/app/api/img/template/[id]/route.ts", "utf8");
  const regola = await readFile("src/lib/miniatura.ts", "utf8");
  // La strada di lettura: il 422 sulle miniature non-raster.
  const rifiuta = /png\|jpeg\|webp\|gif/.test(rotta) && !/svg/i.test(rotta);
  // La strada di scrittura: FORMATI senza svg (per scelta, documentata nel file).
  const bloccaInScrittura = /png\|jpeg\|webp/.test(regola) && !regola.match(/FORMATI.*svg/);
  // Una riparazione esisterebbe come conversione raster delle miniature esistenti.
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const grep = promisify(execFile);
  let riparazione = false;
  try {
    await grep("grep", ["-rlE", "svg.*(rasterizz|converti|png)|rasterizz.*miniatur", "src/app/api", "src/lib/server"]);
    riparazione = true;
  } catch {
    riparazione = false;
  }
  if (rifiuta && bloccaInScrittura && !riparazione) {
    return {
      esito: "rosso",
      prova:
        "src/app/api/img/template/[id]/route.ts:57 — la lettura accetta solo data:image/(png|jpeg|webp|gif);base64 e risponde 422 invalid-thumbnail al resto; miniatura.ts (FORMATI, senza svg per la ragione di sicurezza scritta in cima al file) blocca i nuovi SVG; nessuna conversione in raster esiste in src/app/api o src/lib/server: le 28 miniature SVG gia' in produzione restano un 422",
    };
  }
  return {
    esito: "verde",
    prova: `la catena e' cambiata: lettura-che-rifiuta=${rifiuta}, scrittura-che-blocca=${bloccaInScrittura}, conversione-trovata=${riparazione} — verificare che le miniature si vedano davvero`,
  };
};
