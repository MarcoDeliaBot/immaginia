import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CORPO_MASSIMO,
  CORPO_MINIMO,
  RAPPORTI_PREDEFINITI,
  adattaCorpo,
  altezzaFormaPerTesto,
  direzioneDelTesto,
  larghezzaFormaPerTesto,
  rapportiDi,
  riquadroUtile,
} from "../src/features/editor/utils/testo-nella-forma";

// ─────────────────────────────────────────────────────────────────────────────
// Il conto che tiene il testo dentro la forma (voce 43).
//
// ⚠️ Un misuratore finto, ma MONOTONO come quello vero: la ricerca binaria è
// lecita solo se ingrandire il corpo non può far diventare il testo più basso.
// Se un giorno qualcuno passasse una misura non monotona, il risultato sarebbe
// plausibile e sbagliato — e queste prove non se ne accorgerebbero da sole,
// quindi la monotonia è verificata a parte, sotto.
// ─────────────────────────────────────────────────────────────────────────────
const misuratore = (testo: string, larghezza: number) => (corpo: number) => {
  const largCarattere = corpo * 0.55;
  const perRiga = Math.max(1, Math.floor(larghezza / largCarattere));
  const righe = Math.max(1, Math.ceil(testo.length / perRiga));
  const parolaPiuLunga = Math.max(...testo.split(" ").map((p) => p.length));
  return {
    altezza: righe * corpo * 1.16,
    // come Fabric: se una parola non ci sta, il riquadro si allarga da solo
    larghezza: Math.max(larghezza, parolaPiuLunga * largCarattere),
  };
};

describe("la zona scrivibile di una forma", () => {
  it("il rombo NON è il suo riquadro: ci sta dentro la metà", () => {
    // È la ragione per cui questo modulo esiste. Scrivendo nel riquadro
    // esterno, le parole escono dai due spigoli laterali pur essendo
    // «dentro» per il calcolo.
    const utile = riquadroUtile("decisione", 140, 100);
    assert.ok(utile.width <= 70, `larghezza ${utile.width} > metà`);
    assert.ok(utile.height <= 50, `altezza ${utile.height} > metà`);
  });

  it("nel cilindro si scrive più in basso, nel documento più in alto", () => {
    // L'ellisse in cima all'archivio non è scrivibile; l'onda in fondo al
    // documento nemmeno. Le due correzioni vanno in versi opposti.
    assert.ok(riquadroUtile("database", 130, 100).dy > 0);
    assert.ok(riquadroUtile("documento", 160, 90).dy < 0);
    assert.equal(riquadroUtile("processo", 160, 80).dy, 0);
  });

  it("una forma sconosciuta non cambia la larghezza che il codice usava già", () => {
    // ⚠️ Il ripiego è volutamente identico all'86% di prima: cambiare la
    // larghezza di ogni cerchio e ogni stella del progetto non è ciò che
    // chiede la voce 43, e si vedrebbe su tutti i progetti già salvati.
    assert.equal(RAPPORTI_PREDEFINITI.w, 0.86);
    assert.deepEqual(rapportiDi("stella-inventata"), RAPPORTI_PREDEFINITI);
    assert.deepEqual(rapportiDi(undefined), RAPPORTI_PREDEFINITI);
    assert.equal(riquadroUtile(null, 200, 100).width, 172);
  });

  it("una forma schiacciata non produce larghezze impossibili", () => {
    const utile = riquadroUtile("decisione", 0, 0);
    assert.ok(utile.width > 0 && Number.isFinite(utile.width));
    assert.ok(utile.height > 0 && Number.isFinite(utile.height));
  });
});

describe("la ricerca del corpo", () => {
  it("un testo corto resta grande: non si rimpicciolisce per abitudine", () => {
    const utile = { width: 300, height: 300 };
    const esito = adattaCorpo(misuratore("ok", 300), utile, { max: 40 });
    assert.equal(esito.corpo, 40);
    assert.equal(esito.sbordoAltezza, 0);
  });

  it("non supera MAI il corpo massimo chiesto", () => {
    // Il testo si adatta alla casella, ma non decide al posto dell'utente
    // quanto deve essere grande: due parole in una casella enorme restano
    // della misura scelta.
    const esito = adattaCorpo(misuratore("ok", 999), { width: 999, height: 999 }, { max: 22 });
    assert.equal(esito.corpo, 22);
  });

  it("un testo lungo si rimpicciolisce quanto basta, e non un punto di più", () => {
    const testo = "un processo lungo che descrive per esteso quello che succede";
    const utile = { width: 160, height: 90 };
    const esito = adattaCorpo(misuratore(testo, utile.width), utile, { max: CORPO_MASSIMO });
    const misura = misuratore(testo, utile.width);
    assert.ok(esito.corpo < CORPO_MASSIMO, "non si è rimpicciolito affatto");
    assert.ok(misura(esito.corpo).altezza <= utile.height, "il corpo scelto sborda");
    // il punto vero: UNO in più non ci starebbe
    assert.ok(
      misura(esito.corpo + 1).altezza > utile.height,
      `${esito.corpo + 1} ci sarebbe stato: rimpicciolito troppo`,
    );
  });

  it("sotto i 13px non si scende: è la regola 4 di CLAUDE.md, non un gusto", () => {
    const testo = "x".repeat(4000);
    const utile = { width: 100, height: 40 };
    const esito = adattaCorpo(misuratore(testo, utile.width), utile);
    assert.equal(esito.corpo, CORPO_MINIMO);
    assert.equal(CORPO_MINIMO, 13);
  });

  it("e quando nemmeno il minimo ci sta, LO DICE invece di far finta", () => {
    // Il numero che segue è quello che fa crescere la casella: senza, il testo
    // uscirebbe in silenzio.
    const testo = "x".repeat(4000);
    const utile = { width: 100, height: 40 };
    const esito = adattaCorpo(misuratore(testo, utile.width), utile);
    assert.ok(esito.sbordoAltezza > 0, "sborda ma dice di no");
    assert.ok(esito.misura.altezza > utile.height);
  });

  it("una parola più larga della casella si vede: è l'altro modo di uscire", () => {
    // ⚠️ Fabric ALLARGA il riquadro invece di spezzare la parola, quindi
    // l'altezza resta a posto e la scritta esce di lato. Guardando solo
    // l'altezza questo caso passerebbe inosservato.
    const utile = { width: 60, height: 400 };
    const esito = adattaCorpo(misuratore("Donaudampfschiffahrtsgesellschaft", 60), utile);
    assert.ok(esito.sbordoLarghezza > 0, "sborda di lato e nessuno se ne accorge");
  });

  it("il corpo scelto ci sta anche in LARGHEZZA, non solo in altezza", () => {
    // ⚠️ Questa riga nasce da un controllo di mutazione (15/8): togliendo la
    // larghezza dalla condizione di «ci sta», TUTTE le prove qui sopra
    // restavano verdi. Il motivo è che `sbordoLarghezza` è un RESOCONTO —
    // lo si calcola alla fine, comunque — e nessuno guardava il corpo che la
    // ricerca aveva scelto. In una casella alta e stretta la ricerca si deve
    // fermare sulla larghezza, altrimenti sceglie un corpo che esce di lato.
    const utile = { width: 60, height: 3000 };
    const misura = misuratore("parole normali ma tante", utile.width);
    const esito = adattaCorpo(misura, utile, { max: CORPO_MASSIMO });
    assert.ok(esito.corpo < CORPO_MASSIMO, "non ha cercato: ha preso il massimo");
    assert.ok(
      misura(esito.corpo).larghezza <= utile.width,
      `corpo ${esito.corpo}: la riga è larga ${misura(esito.corpo).larghezza} su ${utile.width}`,
    );
    assert.equal(esito.sbordoLarghezza, 0);
  });

  it("la misura si chiede poche volte: a ogni tasto premuto, non 52", () => {
    // ⚠️ Non è una prova di stile. La misura la fa Fabric rimandando a capo
    // tutto il testo: provarli tutti farebbe scattare la scrittura.
    let chiamate = 0;
    const testo = "una descrizione di media lunghezza per il nodo";
    const utile = { width: 150, height: 80 };
    adattaCorpo(
      (corpo) => {
        chiamate++;
        return misuratore(testo, utile.width)(corpo);
      },
      utile,
      { max: CORPO_MASSIMO },
    );
    assert.ok(chiamate <= 10, `${chiamate} misure: la ricerca non è binaria`);
    assert.ok(chiamate >= 3, `${chiamate} misure: non ha cercato niente`);
  });

  it("la misura finta è monotona, altrimenti tutte le prove qui sopra mentono", () => {
    // Il controllo positivo del banco di prova: la ricerca binaria è lecita
    // solo su una misura monotona, e questa riga lo verifica invece di
    // darlo per scontato.
    const misura = misuratore("una frase di prova con parole normali", 140);
    let precedente = 0;
    for (let corpo = 8; corpo <= 64; corpo++) {
      const h = misura(corpo).altezza;
      assert.ok(h >= precedente, `corpo ${corpo}: l'altezza è scesa (${precedente} → ${h})`);
      precedente = h;
    }
  });
});

describe("quanto deve crescere la casella", () => {
  it("è l'inverso esatto della zona scrivibile: si torna dove si era partiti", () => {
    for (const forma of ["processo", "decisione", "database", null]) {
      const altezzaTesto = riquadroUtile(forma, 200, 120).height;
      assert.ok(
        Math.abs(altezzaFormaPerTesto(altezzaTesto, forma) - 120) < 0.001,
        `${forma}: il giro di andata e ritorno non torna`,
      );
      const largTesto = riquadroUtile(forma, 200, 120).width;
      assert.ok(Math.abs(larghezzaFormaPerTesto(largTesto, forma) - 200) < 0.001, `${forma}: larghezza`);
    }
  });

  it("un rombo deve crescere il doppio di un rettangolo per la stessa scritta", () => {
    // Non è un dettaglio: è la differenza fra una casella che cresce di poco e
    // una scritta che esce dagli spigoli.
    assert.ok(altezzaFormaPerTesto(50, "decisione") > altezzaFormaPerTesto(50, "processo"));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// IL VERSO DELLA SCRITTA LO DECIDE IL TESTO, NON LA LINGUA DELL'INTERFACCIA.
//
// ⚠️ Non è `htmlDirFromPath` (`request-locale.ts`), e la differenza è il punto:
// quella decide il verso della CORNICE dalla lingua che l'utente ha scelto per
// l'app, ed è giusto così. Qui si decide il verso di un CONTENUTO che l'utente
// scrive: chi lavora in un'interfaccia italiana può scrivere in arabo dentro un
// rombo, e chi lavora in arabo può scrivere «OK». Legare il verso della scritta
// alla lingua del menù sbaglierebbe in tutti e due i versi.
//
// La regola è quella di `dir="auto"` dei browser (UAX #9, P2/P3): comanda il
// PRIMO carattere che ha un verso proprio.
// ─────────────────────────────────────────────────────────────────────────────
describe("il verso della scritta", () => {
  it("l'arabo si scrive da destra, l'italiano da sinistra", () => {
    assert.equal(direzioneDelTesto("نعم"), "rtl");
    assert.equal(direzioneDelTesto("sì, procedi"), "ltr");
  });

  it("comanda il primo carattere che HA un verso, non il primo carattere", () => {
    // ⚠️ È il caso che smaschera una ricerca ingenua del «primo carattere»:
    // «1. نعم» comincia con una cifra, e le cifre non hanno un verso proprio.
    // Guardando solo la prima lettera questa etichetta resterebbe da sinistra.
    assert.equal(direzioneDelTesto("1. نعم"), "rtl");
    assert.equal(direzioneDelTesto("« لا »"), "rtl");
    assert.equal(direzioneDelTesto("(3) yes"), "ltr");
  });

  it("l'ebraico conta quanto l'arabo", () => {
    // Il prodotto traduce il menù in arabo e basta, ma qui si guarda il
    // CONTENUTO: un diagramma scritto in ebraico non è meno da destra.
    assert.equal(direzioneDelTesto("כן"), "rtl");
  });

  it("una scritta senza lettere resta come l'interfaccia: da sinistra", () => {
    assert.equal(direzioneDelTesto(""), "ltr");
    assert.equal(direzioneDelTesto("   "), "ltr");
    assert.equal(direzioneDelTesto("123 + 456"), "ltr");
    assert.equal(direzioneDelTesto(null), "ltr");
    assert.equal(direzioneDelTesto(undefined), "ltr");
  });

  it("i caratteri fuori dal piano base non spostano il verso", () => {
    // Un'emoji è due unità UTF-16: chi scorre per indici legge mezza coppia
    // surrogata e risponde a caso. Si scorre per punti di codice.
    assert.equal(direzioneDelTesto("😀 ok"), "ltr");
    assert.equal(direzioneDelTesto("😀 نعم"), "rtl");
  });
});
