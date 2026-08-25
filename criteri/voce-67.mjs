// Voce 67 — le dieci schermate autenticate si verificano da telefono.
// La rotta di prova esiste (dev/dashboard-vera/[schermata]) ma il suo stesso
// commento dichiara: «Una sola monta contenuto reale (home, con ResumeCard)».
// Il criterio CONTA: quante varianti dell'elenco SCHERMATE montano un
// componente vero (rami `nome === "..."`) invece del solo involucro.
export const voce = 67;
export const titolo = "Le dieci schermate autenticate si verificano da telefono";
export const criterio =
  "in dev/dashboard-vera/[schermata] ogni schermata dell'elenco monta contenuto reale, non solo l'involucro";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const percorso = "src/app/dev/dashboard-vera/[schermata]/page.tsx";
  const testo = await readFile(percorso, "utf8");
  const blocco = testo.match(/const SCHERMATE = \[([\s\S]*?)\] as const/);
  if (!blocco) {
    return { esito: "rosso", prova: `${percorso}: l'elenco SCHERMATE non c'è più — la rotta di prova è cambiata forma` };
  }
  const schermate = [...blocco[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const conContenuto = [...testo.matchAll(/nome === "([^"]+)"/g)].map((m) => m[1]);
  const senza = schermate.filter((s) => !conContenuto.includes(s));
  if (senza.length === 0 && schermate.length >= 10) {
    return {
      esito: "verde",
      prova: `${percorso}: tutte le ${schermate.length} schermate montano contenuto reale (rami nome === "...")`,
    };
  }
  return {
    esito: "rosso",
    prova: `${percorso}: ${conContenuto.length} schermata/e su ${schermate.length} monta contenuto reale ([${conContenuto.join(", ")}]); le altre ${senza.length} provano solo l'involucro — lo dichiara il commento a riga 59 («Una sola monta contenuto reale»)`,
  };
};
