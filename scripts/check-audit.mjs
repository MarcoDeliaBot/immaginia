#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// GLI AVVISI DI SICUREZZA DELLE DIPENDENZE (7/8)
//
// ── PERCHE' NON BASTA PIU' `npm audit` NUDO ──
// Il cancello era `npm audit --omit=dev --audit-level=high`, e ha fatto il suo
// lavoro: il 7/8 ha reso rosso `main` per due avvisi su `image-size` — lettori
// ICNS, JXL e HEIF che possono girare all'infinito. Il problema e' che
// **l'intervallo vulnerabile e' `*`**: ogni versione pubblicata, ultima
// compresa. Non c'e' niente a cui aggiornare, e il «rimedio» che npm propone e'
// retrocedere `pptxgenjs` da 4.0.1 a 1.1.5 — tre versioni maggiori indietro,
// per un difetto che non ci riguarda.
//
// Davanti a questo ci sono tre strade, e due sono sbagliate:
//   1. Abbassare la soglia a `critical`. ⛔ Cosi' si smette di guardare TUTTI
//      gli avvisi gravi, presenti e futuri, per non guardarne due.
//   2. Togliere il cancello finche' non passa. ⛔ Un cancello spento non e'
//      un cancello lento, e' un cancello che non c'e'.
//   3. Dire QUALI due avvisi si accettano, PERCHE', e far scadere da soli i
//      permessi. E' questa.
//
// ── LA REGOLA CHE RENDE ONESTO UN ELENCO DI ECCEZIONI ──
// ⚠️ **Un'eccezione si spegne da sola appena esiste un rimedio.** Se un giorno
// `image-size` pubblica una versione corretta, `npm audit` lo dira' e questo
// controllo tornera' ROSSO nonostante l'eccezione — perche' da quel momento la
// ragione per cui l'avevamo accettata non esiste piu'. Senza questa clausola un
// elenco di eccezioni marcisce: nessuno lo rilegge, e copre difetti veri per
// anni.
//
// E un'eccezione **non copre gli altri**: qualunque avviso grave che non stia
// qui sotto fa fallire il controllo, come prima.
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync } from "node:child_process";

let falliti = 0;
const check = (ok, testo) => {
  console.log(`  ${ok ? "OK" : "FAIL"} ${testo}`);
  if (!ok) falliti += 1;
};

/**
 * Gli avvisi che accettiamo, con il motivo scritto per esteso.
 *
 * La chiave e' il nome del pacchetto. `motivo` deve dire **perche' non ci
 * riguarda**, non «e' un falso positivo»: la differenza e' che il primo si puo'
 * controllare e il secondo no.
 */
const AMMESSI = {
  "image-size": {
    motivo:
      "I difetti stanno nei lettori ICNS, JXL e HEIF, e a noi `image-size` " +
      "arriva SOLO dentro `pptxgenjs`, che gira nel browser e riceve " +
      "esclusivamente immagini che produciamo noi: `sc.toDataURL()` in " +
      "`pptx-export.ts:116` restituisce PNG o JPEG. Nessuno di quei tre " +
      "formati entra mai in quel percorso, e non c'e' modo per chi usa " +
      "Immaginia di farcene entrare uno.",
    // ⚠️ Da rileggere se qualcuno fa una di queste due cose.
    quandoDecade:
      "se `pptxgenjs` comincia a ricevere immagini caricate dall'utente " +
      "invece delle nostre, o se `image-size` finisce in un percorso che " +
      "gira sul SERVER (li' un blocco infinito occupa una funzione, non una " +
      "scheda del browser).",
  },
  // ⚠️ NON e' un secondo difetto: `pptxgenjs` compare nell'elenco solo perche'
  // DIPENDE da `image-size`. Sta scritto a parte perche' npm lo elenca a
  // parte, e un'eccezione che copre due nomi senza dirlo nasconde quanti
  // rischi si stanno accettando davvero — qui sono uno, non due.
  pptxgenjs: {
    motivo:
      "Non ha un difetto suo: eredita quello di `image-size`, ed e' la stessa " +
      "cosa spiegata li' sopra. Il «rimedio» che npm propone e' scendere da " +
      "4.0.1 a 1.1.5, cioe' tre versioni maggiori indietro: romperebbe " +
      "l'esportazione in PowerPoint per un difetto che su di noi non si puo' " +
      "innescare. La 4.0.1 e' l'ultima pubblicata e dipende ancora da " +
      "`image-size ^1.2.1`, quindi non c'e' nemmeno una via d'uscita in avanti.",
    quandoDecade:
      "quando decade quella di `image-size`, oppure appena `pptxgenjs` " +
      "pubblica una versione che non usa piu' `image-size`.",
  },
};

console.log("\n▶ Avvisi di sicurezza delle dipendenze\n");

let dati;
try {
  // `npm audit` esce 1 quando trova qualcosa: e' il suo modo di rispondere,
  // non un guasto. Il verdetto lo diamo noi leggendo il JSON.
  dati = execFileSync("npm", ["audit", "--omit=dev", "--json"], {
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 32 * 1024 * 1024,
  });
} catch (errore) {
  dati = errore.stdout || "";
}

let rapporto;
try {
  rapporto = JSON.parse(dati);
} catch {
  // ⚠️ Un JSON illeggibile NON e' «nessun avviso». Senza questo ramo, un
  // cambio di formato di npm spegnerebbe il controllo lasciandolo verde.
  check(false, "la risposta di `npm audit` si legge (formato inatteso)");
  process.exit(1);
}

const vulnerabilita = rapporto.vulnerabilities ?? {};
check(
  typeof vulnerabilita === "object",
  `npm audit ha risposto (${Object.keys(vulnerabilita).length} pacchetti esaminati)`,
);

const GRAVI = new Set(["high", "critical"]);
const gravi = Object.entries(vulnerabilita).filter(([, v]) => GRAVI.has(v.severity));

const scoperti = [];
const coperti = [];
for (const [nome, v] of gravi) {
  const permesso = AMMESSI[nome];
  if (!permesso) {
    scoperti.push(`${nome} (${v.severity}, ${v.range})`);
    continue;
  }
  // ⚠️ QUI SCADE L'ECCEZIONE DA SOLA. `fixAvailable` diventa un oggetto o
  // `true` appena esiste una via d'uscita: da quel momento accettare l'avviso
  // non e' piu' una scelta motivata, e' una dimenticanza.
  //
  // ⚠️ Il caso `pptxgenjs` va escluso a mano: npm propone di retrocederlo di
  // tre versioni maggiori e lo chiama «rimedio». Un rimedio che rompe la
  // funzione non e' un rimedio, ed e' il motivo per cui non si guarda solo se
  // `fixAvailable` sia vero.
  const rimedio = v.fixAvailable;
  const rimedioVero =
    rimedio === true || (rimedio && rimedio.isSemVerMajor === false);
  if (rimedioVero) {
    scoperti.push(
      `${nome}: adesso ESISTE un rimedio (${JSON.stringify(rimedio)}) — l'eccezione decade, va applicato`,
    );
    continue;
  }
  coperti.push(nome);
}

check(
  scoperti.length === 0,
  `nessun avviso grave senza motivo scritto (${scoperti.join(" · ") || "nessuno"})`,
);

// ── Ogni eccezione porta il suo motivo, e il motivo dice qualcosa ──
// Stessa regola dell'elenco in `check-prove-tradotte.mjs`: senza una soglia
// sulla lunghezza si finisce per scrivere «ok» e chiamarlo motivo.
const senzaMotivo = Object.entries(AMMESSI).filter(
  ([, p]) => !p.motivo || p.motivo.length < 80 || !p.quandoDecade,
);
check(
  senzaMotivo.length === 0,
  `ogni eccezione dice perche' e quando decade (${senzaMotivo.map(([n]) => n).join(", ") || "tutte a posto"})`,
);

// ── Un'eccezione che non serve piu' se ne va ──
// Se `image-size` sparisce dalle dipendenze, la riga qui sopra resta a coprire
// un rischio che non corriamo: e la prossima volta che quel pacchetto rientra,
// rientra gia' perdonato senza che nessuno lo abbia deciso.
const inutili = Object.keys(AMMESSI).filter((n) => !gravi.some(([m]) => m === n));
check(
  inutili.length === 0,
  `nessuna eccezione avanzata (da togliere: ${inutili.join(", ") || "nessuna"})`,
);

if (coperti.length) {
  console.log(`\n  ⚠️ Accettati con motivo scritto: ${coperti.join(", ")}`);
  for (const n of coperti) console.log(`     ${n} — ${AMMESSI[n].motivo}`);
}

console.log(
  `\n${falliti ? "✗" : "✓"} avvisi dipendenze: ${4 - falliti}/4${falliti ? "" : ""}\n`,
);
process.exit(falliti ? 1 : 0);
