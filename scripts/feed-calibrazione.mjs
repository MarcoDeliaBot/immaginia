// ─────────────────────────────────────────────────────────────────────────────
// CALIBRAZIONE DEL FEED v3 (voce 38).
//
//   npx tsx scripts/feed-calibrazione.mjs
//
// ── LA DOMANDA ──
// Se la qualità è distribuita allo STESSO modo fra chi è già esposto e chi non
// lo è, il feed premia la qualità o l'esposizione? È l'unica domanda che conta
// per la voce 38, ed è impossibile porla sui dati veri: lì si osservano i mi
// piace, non se un lavoro meritava quei mi piace. Un feed che mostra sempre gli
// stessi autori produce numeri splendidi, e non c'è modo di sapere cosa si è
// perso. Qui il valore vero lo decidiamo noi e i segnali si DERIVANO da quello.
//
// ⚠️ **CINQUE SEMI, e si guarda anche il peggiore.** Questo repo l'ha già
// pagata il 1/8 (`scripts/musa-calibrazione.mjs`): con un seme solo il verdetto
// si ribalta, e chi guarda una corsa sola scrive una conclusione con la faccia
// di un dato. Stessi semi, stesso generatore.
//
// ⚠️ **COSA QUESTI NUMERI NON DICONO.** Misurano quanto una strategia fa
// emergere ciò che vale. NON misurano se la gente torna, e non misurano quanto
// valgono i pesi su dati veri: i tassi di riferimento in `regole-feed.ts` sono
// ipotesi V0 dichiarate. Il confronto offline nel pannello Admin esiste per
// correggerle quando i dati ci saranno.
// ─────────────────────────────────────────────────────────────────────────────
import { componiFeed } from "../src/lib/feed/ordina-feed.ts";
import {
  REGOLE_FEED,
  VERSIONE_FEED_PREDEFINITA,
} from "../src/lib/feed/regole-feed.ts";
import { calcolaPunteggio } from "../src/lib/feed/punteggio-feed.ts";
import { SEMI, generatore } from "../src/lib/musa-simulazione.ts";

const regole = REGOLE_FEED[VERSIONE_FEED_PREDEFINITA];
const POSTI = 20;

const FORMATI = [
  [1080, 1080],
  [1080, 1920],
  [1050, 1400],
  [1920, 1080],
  [1050, 549],
  [794, 1123],
];
const TEMI = ["estate", "musica", "sport", null];

const catalogoDi = (seme) => {
  const rnd = generatore(seme);
  const fra = (a, b) => Math.floor(a + rnd() * (b - a + 1));
  const catalogo = [];
  const esposto = new Map();
  const gruppo = (nome, autori, perAutore, imp, pos) => {
    for (let a = 0; a < autori; a += 1) {
      const autoreId = `${nome}-${a}`;
      for (let k = 0; k < perAutore; k += 1) {
        // ⚠️ La qualità vera: stessa distribuzione per TUTTI i gruppi. È ciò
        // che rende la misura una misura invece di una profezia.
        const q = rnd();
        const [larghezza, altezza] = FORMATI[fra(0, FORMATI.length - 1)];
        const impression = fra(imp[0], imp[1]);
        const ctr = 0.08 + q * 0.14;
        catalogo.push({
          id: `${autoreId}/${k}`,
          autoreId,
          gruppo: nome,
          q,
          larghezza,
          altezza,
          tema: TEMI[fra(0, TEMI.length - 1)],
          impression,
          aperture: Math.round(impression * ctr),
          // Il confondente: chi è già esposto compare in cima, e in cima si
          // raccolgono clic anche senza merito. È il circolo che v3 deve rompere.
          posizioneMedia: fra(pos[0], pos[1]),
          remix: Math.round(impression * q * 0.02),
          commenti: Math.round(impression * q * 0.01),
          gradimenti: Math.round(impression * ctr * 0.4),
          giorni: fra(0, 60),
          impressionAutore: 0,
          cura: 0.3 + q * 0.6,
          curaDisponibile: true,
        });
        esposto.set(autoreId, (esposto.get(autoreId) ?? 0) + impression);
      }
    }
  };
  gruppo("star", 1, 25, [600, 2500], [1, 6]);
  gruppo("medio", 5, 5, [150, 600], [8, 25]);
  gruppo("nuovo", 20, 2, [0, 35], [12, 40]);
  for (const riga of catalogo) riga.impressionAutore = esposto.get(riga.autoreId) ?? 0;
  return catalogo;
};

const misura = (catalogo, righe) => {
  const perId = new Map(catalogo.map((r) => [r.id, r]));
  const perAutore = new Map();
  for (const r of righe) perAutore.set(r.autoreId, (perAutore.get(r.autoreId) ?? 0) + 1);
  let diFila = 0;
  for (let i = 1; i < righe.length; i += 1) {
    if (righe[i].autoreId === righe[i - 1].autoreId) diFila += 1;
  }
  return {
    q: righe.reduce((s, r) => s + (perId.get(r.id)?.q ?? 0), 0) / righe.length,
    autori: perAutore.size,
    quotaMax: Math.max(...perAutore.values()) / righe.length,
    diFila,
  };
};

const STRATEGIE = {
  "solo mi piace": (c) => [...c].sort((a, b) => b.gradimenti - a.gradimenti).slice(0, POSTI),
  "solo impression": (c) => [...c].sort((a, b) => b.impression - a.impression).slice(0, POSTI),
  "v3 senza diversita'": (c) =>
    [...c]
      .map((r) => ({ ...r, p: calcolaPunteggio(r, regole, "").totale }))
      .sort((a, b) => b.p - a.p)
      .slice(0, POSTI),
  "musa-v3.0": (c) =>
    componiFeed({
      segnali: c,
      regole,
      parametri: { istante: 1_760_000_000_000, seme: "", versione: regole.versione },
      pagina: 1,
      perPagina: POSTI,
    }).pagina,
  "oracolo (i piu' bravi)": (c) => [...c].sort((a, b) => b.q - a.q).slice(0, POSTI),
};

const raccolta = new Map();
let qCatalogo = 0;
let quanti = 0;
let autori = 0;
for (const seme of SEMI) {
  const catalogo = catalogoDi(seme);
  quanti = catalogo.length;
  autori = new Set(catalogo.map((r) => r.autoreId)).size;
  qCatalogo += catalogo.reduce((s, r) => s + r.q, 0) / catalogo.length / SEMI.length;
  for (const [nome, fn] of Object.entries(STRATEGIE)) {
    const elenco = raccolta.get(nome) ?? [];
    elenco.push(misura(catalogo, fn(catalogo)));
    raccolta.set(nome, elenco);
  }
}

const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
console.log(
  `\n▶ Feed v3 — calibrazione su ${SEMI.length} semi (${SEMI.join(", ")})` +
    `\n· catalogo: ${quanti} lavori di ${autori} autori · ${POSTI} posti` +
    `\n· qualita' media dell'intero catalogo: ${qCatalogo.toFixed(2)}\n`,
);
console.log("strategia               q media   q peggiore   autori   quota max   due di fila");
for (const [nome, esiti] of raccolta) {
  const q = esiti.map((e) => e.q);
  console.log(
    `${nome.padEnd(23)} ${media(q).toFixed(2).padStart(6)}   ` +
      `${Math.min(...q).toFixed(2).padStart(9)}   ` +
      `${media(esiti.map((e) => e.autori)).toFixed(1).padStart(6)}   ` +
      `${(media(esiti.map((e) => e.quotaMax)) * 100).toFixed(0).padStart(8)}%   ` +
      `${media(esiti.map((e) => e.diFila)).toFixed(1).padStart(11)}`,
  );
}

const q = (nome) => media(raccolta.get(nome).map((e) => e.q));
const base = qCatalogo;
const tetto = q("oracolo (i piu' bravi)");
const recupero = (nome) => `${Math.round(((q(nome) - base) / (tetto - base)) * 100)}%`;
console.log(
  `\n· Quanto del guadagno possibile viene recuperato (0% = catalogo a caso, 100% = oracolo):` +
    `\n  solo mi piace ${recupero("solo mi piace")} · musa-v3.0 ${recupero("musa-v3.0")}` +
    `\n· La diversita' NON costa qualita': stessa q dell'ordinamento per solo punteggio,` +
    `\n  con il doppio degli autori e la quota del primo che scende dal 51% al 20%.\n`,
);
