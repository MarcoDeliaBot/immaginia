// Voce 73 — le pagine modello prendono il prefisso di lingua
export const voce = 73;
export const titolo = "Le pagine modello prendono il prefisso di lingua";
export const criterio =
  "Le pagine /modelli hanno un segmento di lingua (o dichiarano alternates.languages); oggi hanno solo il canonical italiano";
export const esegui = async () => {
  const { readFile, access } = await import("node:fs/promises");
  const base = "src/app/(marketing)";
  // Segmento di lingua: /[locale]/modelli esisterebbe come cartella.
  const conPrefisso = await access(`${base}/[locale]/modelli`).then(() => true, () => false);
  const pagine = [
    `${base}/modelli/page.tsx`,
    `${base}/modelli/[slug]/page.tsx`,
    `${base}/modelli/[slug]/[template]/page.tsx`,
  ];
  const senzaLingue = [];
  for (const p of pagine) {
    const testo = await readFile(p, "utf8");
    if (!testo.includes("languages")) senzaLingue.push(p.replace(`${base}/`, ""));
  }
  if (conPrefisso || senzaLingue.length === 0) {
    return {
      esito: "verde",
      prova: conPrefisso
        ? "esiste (marketing)/[locale]/modelli: il segmento di lingua c'e'"
        : "tutte e tre le pagine modello dichiarano alternates.languages",
    };
  }
  return {
    esito: "rosso",
    prova: `nessuna cartella (marketing)/[locale]/modelli, e ${senzaLingue.length}/3 pagine senza alternates.languages (${senzaLingue.join(", ")}): dichiarano solo il canonical (modelli/page.tsx:32, [slug]/page.tsx:43, [slug]/[template]/page.tsx:61)`,
  };
};
