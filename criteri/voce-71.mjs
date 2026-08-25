// Voce 71 — il video si pubblica direttamente sulle reti (28/7: «manca la
// possibilità di pubblicare su Instagram, Facebook, Youtube»).
// Il ponte esiste: navigator.share col file vero (src/features/video/share.ts,
// puoCondividere) — ma apre il foglio del SISTEMA, quindi funziona solo da
// telefono. La pubblicazione DIRETTA vorrebbe connettori server-side (OAuth,
// upload API di Meta/Google): il criterio li cerca fra le rotte API.
export const voce = 71;
export const titolo = "Il video si pubblica direttamente sulle reti";
export const criterio =
  "esiste una rotta API server-side che pubblica il video su Instagram/Facebook/YouTube; il ponte navigator.share (solo telefono) non basta";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const base = "src/app/api";
  const file = (await readdir(base, { recursive: true })).filter(
    (f) => f.endsWith(".ts") || f.endsWith(".tsx"),
  );
  const conConnettore = [];
  for (const f of file) {
    const testo = await readFile(`${base}/${f}`, "utf8");
    if (/youtube|graph\.facebook|instagram/i.test(testo)) conConnettore.push(f);
  }
  const ponte = (await readFile("src/features/video/share.ts", "utf8")).includes(
    "puoCondividere",
  );
  if (conConnettore.length > 0) {
    return {
      esito: "verde",
      prova: `connettori per le reti nelle rotte API: ${conConnettore.join(", ")} (ponte navigator.share presente: ${ponte})`,
    };
  }
  return {
    esito: "rosso",
    prova: `nessuna delle ${file.length} rotte in src/app/api nomina YouTube/Instagram/graph.facebook; esiste solo il ponte navigator.share (src/features/video/share.ts:45, puoCondividere), che apre il foglio del sistema e quindi funziona solo da telefono`,
  };
};
