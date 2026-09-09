// ─────────────────────────────────────────────────────────────────────────────
// IL GENERATORE DELLA PAGINA PUBBLICA DEI LAVORI (25/8)
//
// Legge ROADMAP.md (via `estraiVoci`+`filtraVociPubblicabili`) e il dizionario
// dei testi pubblici (`lavori-testi.json`, inglese canonico) e scrive DUE
// bersagli:
//   · src/lib/lavori-pubblici.generato.ts — le consegne datate;
//   · le liste `inCorso`/`prossimi` e la riga `dataAggiornamento` DENTRO
//     src/app/(marketing)/roadmap/contenuti.ts, per `en` e `it` insieme.
// Il secondo bersaglio si scrive «dentro» apposta: il gate di coerenza già
// conta quegli array letterali e passa la superficie intera allo scanner dei
// dati riservati — riusarlo vale più di un file nuovo che nessuno guarda.
//
// ⚠️ La COPERTURA è un errore, non un avviso: una voce pubblicabile senza
// testo, o un testo che punta a una voce che non è più in quello stato, ferma
// la corsa e dice esattamente che cosa sistemare. È il meccanismo che
// impedisce alla pagina di raccontare ieri (il difetto della release 49).
//
// ⚠️ Scrive SOLO se eseguito, non importato: il cancello
// (check-lavori-pubblici.mjs) importa le funzioni pure e rigenera in memoria —
// senza la guardia riscriverebbe il file che sta confrontando.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { estraiVoci, filtraVociPubblicabili } from "./lavori-pubblici-lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const PERCORSO_GENERATO = "src/lib/lavori-pubblici.generato.ts";
export const PERCORSO_CONTENUTI = "src/app/(marketing)/roadmap/contenuti.ts";
export const PERCORSO_TESTI = "src/app/(marketing)/roadmap/lavori-testi.json";

const MESI = {
  en: ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"],
  it: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio",
    "agosto", "settembre", "ottobre", "novembre", "dicembre"],
};

const dataLeggibile = (iso, lingua) => {
  const [anno, mese, giorno] = String(iso).split("-").map(Number);
  return lingua === "it"
    ? `${giorno} ${MESI.it[mese - 1]} ${anno}`
    : `${giorno} ${MESI.en[mese - 1]} ${anno}`;
};

/**
 * Applica il dizionario alle voci filtrate. Pura; rompe con un messaggio
 * operativo se la copertura non è esatta, in una direzione o nell'altra.
 */
export const costruisciLavoriPubblici = (roadmap, dizionario) => {
  const { consegnate, inLavorazione, inArrivo } = filtraVociPubblicabili(estraiVoci(roadmap));

  const consegnateIds = new Set(consegnate.map((v) => v.id));
  const senzaTesto = [...consegnateIds].filter((id) => !dizionario.consegnate[id]?.en);
  if (senzaTesto.length) {
    throw new Error(
      `consegne pubblicabili SENZA testo pubblico: ${senzaTesto.join(", ")} — ` +
        `aggiungile a ${PERCORSO_TESTI} (prima l'inglese, poi l'italiano)`,
    );
  }
  const testiOrfani = Object.keys(dizionario.consegnate).filter((id) => !consegnateIds.has(id));
  if (testiOrfani.length) {
    throw new Error(
      `testi di consegna che non corrispondono più a una voce consegnata e pubblicabile: ` +
        `${testiOrfani.join(", ")} — toglili da ${PERCORSO_TESTI} o correggi la voce`,
    );
  }

  const copri = (nomeSezione, righe, vociAttese) => {
    const attesi = new Set(vociAttese.map((v) => v.id));
    const coperti = new Map();
    for (const riga of righe) {
      for (const id of riga.voci) {
        if (coperti.has(id)) throw new Error(`${nomeSezione}: la voce ${id} è coperta da due righe`);
        if (!attesi.has(id)) {
          throw new Error(
            `${nomeSezione}: la riga «${riga.en?.title ?? riga.en}» cita la voce ${id}, ` +
              `che non è più in quello stato — aggiorna ${PERCORSO_TESTI}`,
          );
        }
        coperti.set(id, riga);
      }
    }
    const scoperti = [...attesi].filter((id) => !coperti.has(id));
    if (scoperti.length) {
      throw new Error(
        `${nomeSezione}: voci pubblicabili senza una riga pubblica: ${scoperti.join(", ")} — ` +
          `aggiungile (anche a una riga esistente) in ${PERCORSO_TESTI}`,
      );
    }
  };
  copri("inCorso", dizionario.inCorso, inLavorazione);
  copri("prossimi", dizionario.prossimi, inArrivo);

  const consegne = consegnate
    .map((v) => ({
      id: v.id,
      data: v.data,
      en: dizionario.consegnate[v.id].en,
      it: dizionario.consegnate[v.id].it ?? v.titolo,
    }))
    .sort((a, b) =>
      (b.data ?? "").localeCompare(a.data ?? "") || String(a.id).localeCompare(String(b.id)),
    );

  // La data pubblicata è quella CANONICA del registro (voce 304,
  // autorizzata da Marco il 9/9): prima si usava l'ultima consegna e la riga
  // invecchiava da sola nei giorni senza chiusure — il gate ora lega
  // dataAggiornamento alla data di ROADMAP.md.
  const dataCanonica = readFileSync("ROADMAP.md", "utf8")
    .match(/Aggiornata: \*\*([\d]+ \w+ [\d]{4})\*\*/)?.[1];
  const partiCanonica = dataCanonica ? dataCanonica.split(" ") : null;
  const isoCanonica = partiCanonica
    ? (() => {
        const MESI_NUM = Object.fromEntries(
          MESI.it.map((m, i) => [m, String(i + 1).padStart(2, "0")]),
        );
        return `${partiCanonica[2]}-${MESI_NUM[partiCanonica[1]] ?? "01"}-${partiCanonica[0].padStart(2, "0")}`;
      })()
    : null;
  const ultima = consegne.find((c) => c.data)?.data;
  return {
    consegne,
    inCorso: {
      en: dizionario.inCorso.map((r) => r.en),
      it: dizionario.inCorso.map((r) => r.it),
    },
    prossimi: {
      en: dizionario.prossimi.map((r) => r.en),
      it: dizionario.prossimi.map((r) => r.it),
    },
    aggiornamento: isoCanonica
      ? { en: dataLeggibile(isoCanonica, "en"), it: dataLeggibile(isoCanonica, "it") }
      : ultima
        ? { en: dataLeggibile(ultima, "en"), it: dataLeggibile(ultima, "it") }
        : null,
  };
};

const stringaTs = (testo) => JSON.stringify(String(testo));

/** Il testo di src/lib/lavori-pubblici.generato.ts, per intero. */
export const testoFileGenerato = ({ consegne }) => {
  let out = `// ⛔ GENERATO da scripts/genera-lavori-pubblici.mjs leggendo ROADMAP.md.
// NON scrivere a mano: \`npm run lavori:pubblici\` lo rigenera, e il cancello
// \`test:lavori-pubblici\` lo rigenera IN MEMORIA e diventa rosso se è vecchio.
// Le voci sono passate dal filtro di scripts/lavori-pubblici-lib.mjs: niente
// difetti di sicurezza aperti, nomi, dati economici o infrastruttura.

export type ConsegnaPubblica = {
  id: string;
  /** ISO (2026-08-24), o null se la chiusura non porta una data leggibile. */
  data: string | null;
  en: string;
  it: string;
};

export const CONSEGNE_PUBBLICHE: ConsegnaPubblica[] = [
`;
  for (const c of consegne) {
    out += `  { id: ${stringaTs(c.id)}, data: ${c.data ? stringaTs(c.data) : "null"}, en: ${stringaTs(c.en)}, it: ${stringaTs(c.it)} },\n`;
  }
  out += `];\n`;
  return out;
};

const MARCATORE = "// ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)";

/** Sostituisce il contenuto di `  campo: [...]` dentro il blocco della lingua. */
const sostituisciCampo = (blocco, campo, corpo) => {
  const apertura = `  ${campo}: [`;
  const i = blocco.indexOf(apertura);
  if (i < 0) throw new Error(`contenuti.ts: campo «${campo}» non trovato nel blocco`);
  const fine = blocco.indexOf("\n  ],", i);
  if (fine < 0) throw new Error(`contenuti.ts: chiusura di «${campo}» non trovata`);
  return `${blocco.slice(0, i + apertura.length)}\n    ${MARCATORE}${corpo}${blocco.slice(fine)}`;
};

/** Il nuovo testo di contenuti.ts, con le liste generate per `en` e `it`. */
export const aggiornaContenuti = (contenutiTs, dati) => {
  let testo = contenutiTs;
  for (const lingua of ["en", "it"]) {
    const inizio = testo.indexOf(`const ${lingua}: ContenutiRoadmap`);
    if (inizio < 0) throw new Error(`contenuti.ts: blocco «${lingua}» non trovato`);
    const fine = testo.indexOf("\n};", inizio);
    let blocco = testo.slice(inizio, fine);

    const corpoInCorso = dati.inCorso[lingua]
      .map((r) => `\n    ${stringaTs(r)},`)
      .join("");
    blocco = sostituisciCampo(blocco, "inCorso", corpoInCorso);

    const corpoProssimi = dati.prossimi[lingua]
      .map((r) => `\n    {\n      title: ${stringaTs(r.title)},\n      text: ${stringaTs(r.text)},\n    },`)
      .join("");
    blocco = sostituisciCampo(blocco, "prossimi", corpoProssimi);

    if (dati.aggiornamento) {
      blocco = blocco.replace(
        /(dataAggiornamento: )"[^"]*"/,
        `$1${stringaTs(dati.aggiornamento[lingua])}`,
      );
    }
    testo = testo.slice(0, inizio) + blocco + testo.slice(fine);
  }
  return testo;
};

// ── Esecuzione: la scrittura sta dietro la guardia «mi hanno eseguito?» ─────
const eseguito = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (eseguito) {
  const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");
  const dizionario = JSON.parse(readFileSync(path.join(root, PERCORSO_TESTI), "utf8"));
  const dati = costruisciLavoriPubblici(roadmap, dizionario);
  writeFileSync(path.join(root, PERCORSO_GENERATO), testoFileGenerato(dati), "utf8");
  const contenuti = readFileSync(path.join(root, PERCORSO_CONTENUTI), "utf8");
  writeFileSync(path.join(root, PERCORSO_CONTENUTI), aggiornaContenuti(contenuti, dati), "utf8");
  console.log(
    `✓ ${PERCORSO_GENERATO} — ${dati.consegne.length} consegne datate\n` +
      `✓ ${PERCORSO_CONTENUTI} — ${dati.inCorso.en.length} in corso, ` +
      `${dati.prossimi.en.length} prossimi (en+it), aggiornata al ${dati.aggiornamento?.it ?? "—"}`,
  );
}
