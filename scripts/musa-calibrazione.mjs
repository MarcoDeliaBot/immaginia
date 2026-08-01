// ─────────────────────────────────────────────────────────────────────────────
// CALIBRAZIONE DI MUSA V2 (1/8, voce 1 della coda).
//
//   node scripts/musa-calibrazione.mjs
//
// Stampa i tre bracci sullo stesso catalogo simulato e la spazzolata dei due
// tetti. Gli stessi semi danno le stesse identiche cifre su qualunque macchina:
// se due corse divergono, è cambiato il codice — non «il caso».
//
// ⚠️ SI MISURA SU CINQUE SEMI, non su uno. Con un seme solo il verdetto si
// ribalta: misurato il 1/8, su due semi su cinque il controllo batte MUSA V2 e
// su tre perde. Chi avesse guardato una corsa sola avrebbe scritto una
// conclusione con la faccia di un dato.
//
// ⚠️ COSA QUESTO NUMERO NON DICE. La simulazione misura quanto un braccio fa
// emergere ciò che VALE. Non misura se la gente torna. L'affinità personale
// serve a quello, e qui può solo apparire come un COSTO — perché in termini di
// qualità pura lo è. Chi legge la tabella deve saperlo, o concluderà che
// l'affinità va spenta, che è una decisione che questi numeri non autorizzano.
// ─────────────────────────────────────────────────────────────────────────────
import { simulaSuPiuSemi, calibra, SEMI, VINCOLI } from "../src/lib/musa-simulazione.ts";
import { MUSA_V2_GUARDRAILS } from "../src/lib/social-ranking.ts";

const opzioni = { progetti: 400, autori: 60, spettatori: 120 };

const n = (x) => x.toFixed(3);

console.log(`\n▶ MUSA V2 — calibrazione su dati simulati (semi ${SEMI.join(", ")})`);
console.log(
  `· catalogo: ${opzioni.progetti} progetti di ${opzioni.autori} autori · ${opzioni.spettatori} spettatori · 20 posti\n`,
);

console.log("── I TRE BRACCI, STESSO CATALOGO ──");
console.log("braccio   qualita  disp.  concentr  varieta  esordienti  sovrappos");
for (const m of simulaSuPiuSemi(opzioni)) {
  console.log(
    `${m.braccio.padEnd(9)} ${n(m.qualita).padStart(7)}  ${n(m.dispersioneQualita)}  ` +
      `${n(m.concentrazione).padStart(8)}  ${n(m.varieta).padStart(7)}  ` +
      `${n(m.esordienti).padStart(10)}  ${n(m.sovrapposizione).padStart(9)}`,
  );
}

console.log("\n── SPAZZOLATA DEI DUE TETTI (braccio musa2) ──");
const esito = calibra(opzioni);
console.log("craft  affinita  qualita  concentr  sovrappos  vincoli");
for (const p of esito.punti) {
  console.log(
    `${p.craft.toFixed(2).padStart(5)}  ${p.affinita.toFixed(2).padStart(8)}  ` +
      `${n(p.metriche.qualita).padStart(7)}  ${n(p.metriche.concentrazione).padStart(8)}  ` +
      `${n(p.metriche.sovrapposizione).padStart(9)}  ${p.rispettaVincoli ? "ok" : "NO"}`,
  );
}

console.log(
  `\nVincoli: sovrapposizione >= ${VINCOLI.sovrapposizioneMinima}, concentrazione <= ${VINCOLI.concentrazioneMassima}`,
);
console.log(
  `Oggi in produzione: craft ${MUSA_V2_GUARDRAILS.maxCraftContribution}, ` +
    `affinita ${MUSA_V2_GUARDRAILS.maxAffinityContribution} → qualita ${n(esito.attuale.metriche.qualita)}` +
    `${esito.attuale.rispettaVincoli ? "" : "  ⚠️ FUORI DAI VINCOLI"}`,
);
if (esito.migliore) {
  const delta = esito.migliore.metriche.qualita - esito.attuale.metriche.qualita;
  console.log(
    `Migliore ammesso:  craft ${esito.migliore.craft}, affinita ${esito.migliore.affinita} → ` +
      `qualita ${n(esito.migliore.metriche.qualita)} (${delta >= 0 ? "+" : ""}${n(delta)})`,
  );
} else {
  console.log(
    [
      "Migliore ammesso:  NESSUNO che vinca su TUTTI i semi.",
      "  Nessuna coppia della griglia batte quella di oggi su ogni catalogo. E'",
      "  una risposta, non un errore: cambiare una costante di produzione perche'",
      "  ha vinto in media, avendo perso su qualche seme, e' esattamente il modo",
      "  in cui una soglia a caso si traveste da soglia calibrata.",
    ].join("\n"),
  );
}
// ── ⚠️ DA COSA DIPENDE LA RISPOSTA ────────────────────────────────────────────
// Il numero consigliato qui sopra vale SE la cura del canvas dice del valore
// quanto ho supposto io (0,55). Quanto valga davvero e' una cosa misurabile sui
// dati veri e non ancora misurata. Senza questa tabella, il consiglio sembrerebbe
// una conclusione: e' invece una funzione di un'assunzione.
console.log("\n── SENSIBILITA': quanto conta l'assunzione su `craft` ──");
console.log("correlazione  craft consigliato  qualita  guadagno");
for (const correlazioneCraft of [0.1, 0.25, 0.55, 0.8]) {
  const e = calibra({ ...opzioni, correlazioneCraft });
  const riga = e.migliore
    ? `${String(e.migliore.craft).padStart(15)}  ${n(e.migliore.metriche.qualita).padStart(7)}  ` +
      `${n(e.migliore.metriche.qualita - e.attuale.metriche.qualita).padStart(8)}`
    : `${"nessuno".padStart(15)}  ${n(e.attuale.metriche.qualita).padStart(7)}  ${"—".padStart(8)}`;
  console.log(`${correlazioneCraft.toFixed(2).padStart(12)}  ${riga}`);
}

console.log(
  [
    "",
    "Nota: la qualita' qui e' NDCG sul valore vero, che esiste solo nella",
    "simulazione. Due limiti da tenere in mano leggendo i numeri:",
    "",
    "  1. l'affinita' personale non ha modo di mostrarsi utile in questa misura:",
    "     serve a far tornare le persone, e qui puo' solo costare;",
    "  2. il tetto consigliato su `craft` dipende quasi tutto dall'assunzione",
    "     su quanto la cura del canvas dica del valore. Prima di toccare la",
    "     costante in produzione va misurata sui dati veri: correlazione fra",
    "     `canvasCraftScore` e le aperture A PARITA' DI IMPRESSION.",
    "",
  ].join("\n"),
);
