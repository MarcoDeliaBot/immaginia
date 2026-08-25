// Voce 216 — i tre buchi che il ramo reconcile-15-131 copriva e main no
export const voce = 216;
export const titolo = "I tre buchi che reconcile-15-131 copriva e main no";
export const criterio =
  "tre comportamenti da rifare sull'architettura di main: (a) in immagini-generate.ts un registro dei piani che non risponde deve dare «errore», visibile e riprovabile, non «non-previsto» muto; (b) ai-sidebar.tsx deve leggere tenutaErrore come già fa /genera-immagini; (c) in abbonamento.ts la lettura della beta storica deve rispettare onUnavailable=\"throw\"";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const img = await readFile("src/lib/server/immagini-generate.ts", "utf8");
  const sidebar = await readFile("src/features/editor/components/ai-sidebar.tsx", "utf8");
  const abb = await readFile("src/lib/server/abbonamento.ts", "utf8");

  // (a) il piano si legge con una variante che distingue «ignoto» da «gratis»?
  // Oggi pianoPerLeQuote usa il fallback: database giù → pagante="gratis" →
  // la riga «if (piano === "gratis") return { stato: "non-previsto" }» tace.
  const aChiuso = /PianoNonDisponibileError|pianoDiAffidabile|"throw"/.test(img);

  // (b) l'editor legge l'esito della conservazione? Il campo nella risposta
  // c'è già (consegna-immagine.ts:169), ma lo consuma solo genera-client.tsx.
  const bChiuso = sidebar.includes("tenutaErrore");

  // (c) il catch attorno alla SELECT di betaStorico propaga quando chi chiama
  // ha chiesto "throw"? Si guarda SOLO quel blocco, non tutto il file.
  const inizio = abb.indexOf("let betaStorica");
  const fine = abb.indexOf("risolviPiano(", inizio);
  const blocco = inizio >= 0 && fine > inizio ? abb.slice(inizio, fine) : "";
  const cChiuso = blocco.includes("onUnavailable");

  if (aChiuso && bChiuso && cChiuso) {
    return {
      esito: "verde",
      prova:
        "immagini-generate.ts distingue il piano ignoto dal gratis, ai-sidebar.tsx legge tenutaErrore, e il catch della beta storica in abbonamento.ts rispetta onUnavailable",
    };
  }
  const buchi = [];
  if (!aChiuso)
    buchi.push(
      "(a) immagini-generate.ts:153-154 — pianoPerLeQuote senza variante «throw»: col registro dei piani giù pianoDi torna pagante=«gratis» (abbonamento.ts:269) e la 154 lo traduce in «non-previsto», muto invece che «errore»",
    );
  if (!bChiuso)
    buchi.push(
      "(b) ai-sidebar.tsx — zero occorrenze di tenutaErrore: l'avviso di conservazione fallita lo legge solo genera-client.tsx:595, il campo nella risposta c'è già (consegna-immagine.ts:169)",
    );
  if (!cChiuso)
    buchi.push(
      "(c) abbonamento.ts:285 — il catch della beta storica è nudo: anche con onUnavailable=\"throw\" l'errore si inghiotte e la risposta diventa «non storica»",
    );
  return { esito: "rosso", prova: buchi.join("; ") };
};
