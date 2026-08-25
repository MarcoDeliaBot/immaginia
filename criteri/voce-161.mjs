// Voce 161 — chi puo' regalare quota AI, e chi no (Marco, 17/8)
export const voce = 161;
export const titolo = "Chi puo' regalare quota AI, e chi no";
export const criterio =
  "la scrittura dei limiti dei piani distingue chi frena da chi regala: alzare una quota (che costa soldi veri) deve richiedere piu' del ruolo admin — oggi il PUT del pannello accetta chiunque apra il pannello";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const rotta = await readFile("src/app/api/[[...route]]/admin-limiti-piani.ts", "utf8");
  const auth = await readFile("src/lib/server/admin-auth.ts", "utf8");

  // il cancello superuser-solo esiste in casa (admin-auth.ts la chiama
  // ruoloCambiaIRuoli, «chi tira le leve che promuovono»), ma la rotta che
  // SCRIVE i limiti lo usa?
  const cancelloEsiste = auth.includes("ruoloCambiaIRuoli");
  const putRighe = rotta
    .split("\n")
    .map((r, i) => ({ r, n: i + 1 }))
    .filter(({ r }) => r.includes(".put(") || r.includes(".post("));
  const scritturaSoloSuper =
    /\.(put|post)\([\s\S]{0,200}?(allowSuperOnly|ruoloCambiaIRuoli|soloSuperuser)/.test(rotta);
  const scritturaConAdmin = /\.put\("\/",[\s\S]{0,200}?allowAdminSuper/.test(rotta);

  if (scritturaSoloSuper && !scritturaConAdmin) {
    return {
      esito: "verde",
      prova: "admin-limiti-piani.ts: la scrittura dei limiti passa da un cancello solo-superuser, distinto dalla lettura",
    };
  }
  return {
    esito: "rosso",
    prova:
      `il PUT che riscrive i limiti dei piani e' protetto da allowAdminSuper (admin-limiti-piani.ts:41), lo STESSO cancello della lettura (riga 37): ` +
      `chiunque apra il pannello — anche il solo ruolo admin — puo' alzare una quota, cioe' regalare soldi veri; ` +
      `il cancello piu' alto esiste gia' in casa (ruoloCambiaIRuoli, admin-auth.ts:77, solo superuser: ${cancelloEsiste}) ma questa rotta non lo usa (${putRighe.length} rotte di scrittura, nessuna solo-super)`,
  };
};
