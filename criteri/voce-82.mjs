// Voce 82 — la dashboard pesava il doppio dell'editor. Le tre mosse dell'8/8
// si verificano nel codice, non nei ricordi: (1) date-fns FUORI dalla
// dashboard — caricava una lingua sola, 31 lingue su 32 leggevano le date in
// inglese — sostituito da Intl.RelativeTimeFormat; (2) Quest e Controllo
// qualità caricati dopo (ssr:false); (3) il menu dei formati social montato
// solo quando è aperto. Il peso in byte lo misura la CI col budget, non qui.
export const voce = 82;
export const titolo = "La dashboard pesa il doppio dell'editor";
export const criterio =
  "nessun import di date-fns sotto app/(dashboard) (le date relative le fa Intl.RelativeTimeFormat), Quest/Controllo qualità con ssr:false, SocialPicker che esce subito se chiuso";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const cartella = "src/app/(dashboard)";
  const file = (await readdir(cartella, { recursive: true })).filter(
    (f) => f.endsWith(".ts") || f.endsWith(".tsx"),
  );
  const conDateFns = [];
  for (const f of file) {
    const testo = await readFile(`${cartella}/${f}`, "utf8");
    if (/from ["']date-fns["']/.test(testo)) conDateFns.push(f);
  }
  const intl = (await readFile("src/lib/tempo-relativo.ts", "utf8")).includes(
    "Intl.RelativeTimeFormat",
  );
  const differiti = (
    await readFile(`${cartella}/dashboard-footer-row.tsx`, "utf8")
  ).includes("ssr: false");
  const picker = (await readFile(`${cartella}/social-picker.tsx`, "utf8")).includes(
    "if (!open) return null",
  );
  if (conDateFns.length === 0 && intl && differiti && picker) {
    return {
      esito: "verde",
      prova: `zero import di date-fns nei ${file.length} file di app/(dashboard); src/lib/tempo-relativo.ts (Intl.RelativeTimeFormat) + dashboard-footer-row.tsx:49 (ssr: false) + social-picker.tsx:59 (if (!open) return null)`,
    };
  }
  return {
    esito: "rosso",
    prova: `date-fns importato in: [${conDateFns.join(", ")}], Intl.RelativeTimeFormat in tempo-relativo.ts: ${intl}, ssr:false nel footer: ${differiti}, guardia di SocialPicker: ${picker}`,
  };
};
