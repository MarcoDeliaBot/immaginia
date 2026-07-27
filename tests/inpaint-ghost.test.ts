import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  diffusionIterations,
  dilateMask,
  inpaintPixels,
  matteDilationRadius,
} from "../src/lib/inpaint";

// ─────────────────────────────────────────────────────────────────────────────
// IL FANTASMA DI GIOVE (segnalazione Marco, 27/7).
//
// «Quando viene ricostruito un livello, il livello deve essere coerente con la
// parte di SOTTO, non con la parte di SOPRA.» Nella sua schermata il livello
// «Sfondo (ricostruito)» conservava la sagoma del pianeta: il cerchio, più
// scuro, con dentro le bande orizzontali.
//
// ── PERCHÉ QUESTO TEST È COSTRUITO COSÌ ──
// Non basta guardare l'immagine e dire che sembra meglio: un fantasma è una
// VARIANZA che non dovrebbe esserci, e si conta. Qui si ricostruisce la
// situazione esatta — un soggetto a bande su fondo uniforme, e una maschera che
// (come la matte binarizzata) lascia fuori un alone di pixel del soggetto — e
// si misurano i pixel dentro il buco: se il riempimento ha ricopiato le bande,
// la varianza esplode; se ha capito che sotto c'è cielo, resta quasi zero.
//
// Il test fallisce sul codice PRIMA della correzione: è la sua unica ragione
// d'essere. Un test che passerebbe comunque non dimostrerebbe niente.
// ─────────────────────────────────────────────────────────────────────────────

const LATO = 160;
const CENTRO = LATO / 2;
const RAGGIO = 52;
/** Il cielo: uniforme, scuro, ed è ciò con cui il buco andrebbe riempito. */
const CIELO: [number, number, number] = [8, 10, 24];
/** Larghezza dell'alone di matte che la soglia binaria lascia fuori dal buco. */
const ALONE = 4;

/** Colore della banda di Giove all'altezza y: bande orizzontali ben distinte. */
const banda = (y: number): [number, number, number] => {
  const fascia = Math.floor(y / 7) % 3;
  if (fascia === 0) return [206, 160, 108];
  if (fascia === 1) return [148, 96, 58];
  return [232, 202, 166];
};

const dentroCerchio = (x: number, y: number, raggio: number) => {
  const dx = x - CENTRO;
  const dy = y - CENTRO;
  return dx * dx + dy * dy <= raggio * raggio;
};

/** Foto sintetica: pianeta a bande su cielo uniforme. */
const scena = () => {
  const d = new Uint8ClampedArray(LATO * LATO * 4);
  for (let y = 0; y < LATO; y++) {
    for (let x = 0; x < LATO; x++) {
      const i = (y * LATO + x) * 4;
      const [r, g, b] = dentroCerchio(x, y, RAGGIO) ? banda(y) : CIELO;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = 255;
    }
  }
  return d;
};

/**
 * La maschera come esce dalla soglia `alpha > 40` su una matte ingrandita:
 * copre il soggetto MENO l'alone sfumato, che resta nell'immagine.
 */
const mascheraConAlone = () => {
  const m = new Uint8Array(LATO * LATO);
  for (let y = 0; y < LATO; y++) {
    for (let x = 0; x < LATO; x++) {
      m[y * LATO + x] = dentroCerchio(x, y, RAGGIO - ALONE) ? 1 : 0;
    }
  }
  return m;
};

/**
 * Statistiche dei pixel dentro l'area che il soggetto occupava.
 *
 * ── LA VARIANZA SI MISURA PER CANALE, NON SUI TRE INSIEME ──
 * Prima questa funzione impastava R, G e B in un elenco solo. Ma un cielo
 * `[8, 10, 24]` non è grigio: mescolare i canali produce varianza 50 su un
 * riempimento PERFETTO, perché misura quanto il blu è diverso dal rosso — non
 * quanto l'immagine è disomogenea. È il tipo di prova che boccia il codice
 * giusto e fa allentare la soglia finché smette di servire.
 * Un fantasma è una variazione NELLO SPAZIO: si guarda un canale alla volta.
 */
const dentroIlBuco = (d: Uint8ClampedArray) => {
  const canali: number[][] = [[], [], []];
  for (let y = 0; y < LATO; y++) {
    for (let x = 0; x < LATO; x++) {
      if (!dentroCerchio(x, y, RAGGIO)) continue;
      const i = (y * LATO + x) * 4;
      for (let c = 0; c < 3; c++) canali[c].push(d[i + c]);
    }
  }
  const medie = canali.map((v) => v.reduce((a, b) => a + b, 0) / v.length);
  const varianze = canali.map(
    (v, c) => v.reduce((a, b) => a + (b - medie[c]) * (b - medie[c]), 0) / v.length,
  );
  return {
    /** La peggiore delle tre: se un canale ondeggia, il fantasma c'è. */
    varianza: Math.max(...varianze),
    /** Quanto il riempimento si discosta dal cielo, che è la risposta giusta. */
    distanzaDalCielo: Math.max(...medie.map((m, c) => Math.abs(m - CIELO[c]))),
  };
};

describe("lo sfondo ricostruito non conserva il soggetto", () => {
  it("con la maschera GREZZA il fantasma c'è — è il difetto segnalato", () => {
    const d = scena();
    inpaintPixels(d, mascheraConAlone(), LATO, LATO);
    const { varianza } = dentroIlBuco(d);
    // L'alone è fatto di pixel del pianeta: il riempimento li usa come bordo e
    // ridisegna le bande. Se un giorno questa riga diventasse falsa senza che
    // nessuno abbia cambiato il motore, il test starebbe misurando altro.
    assert.ok(
      varianza > 200,
      `senza allargare la maschera il buco dovrebbe restare disomogeneo, varianza=${varianza.toFixed(1)}`,
    );
  });

  it("allargando la maschera oltre l'alone il buco torna cielo", () => {
    const d = scena();
    const allargata = dilateMask(mascheraConAlone(), LATO, LATO, ALONE + 2);
    inpaintPixels(d, allargata, LATO, LATO);
    const { varianza, distanzaDalCielo } = dentroIlBuco(d);
    assert.ok(
      varianza < 1,
      `il buco deve essere uniforme come il cielo, varianza=${varianza.toFixed(2)}`,
    );
    assert.ok(
      distanzaDalCielo < 2,
      `il colore ricostruito deve stare vicino a quello del bordo, scarto=${distanzaDalCielo.toFixed(2)}`,
    );
  });

  it("i pixel FUORI dal buco non vengono toccati", () => {
    const prima = scena();
    const dopo = scena();
    inpaintPixels(dopo, dilateMask(mascheraConAlone(), LATO, LATO, ALONE + 2), LATO, LATO);
    // un angolo, lontano da tutto
    const i = (4 * LATO + 4) * 4;
    assert.equal(dopo[i], prima[i]);
    assert.equal(dopo[i + 1], prima[i + 1]);
    assert.equal(dopo[i + 2], prima[i + 2]);
  });
});

describe("allargare una maschera", () => {
  it("raggio 0 la lascia identica, senza restituire lo stesso oggetto", () => {
    const m = new Uint8Array([0, 1, 0, 0]);
    const out = dilateMask(m, 2, 2, 0);
    assert.deepEqual([...out], [0, 1, 0, 0]);
    assert.notEqual(out, m, "deve essere una copia: chi chiama non si aspetta un alias");
  });

  it("un solo pixel diventa un quadrato di lato 2r+1", () => {
    const m = new Uint8Array(25);
    m[12] = 1; // centro di una griglia 5×5
    const out = dilateMask(m, 5, 5, 1);
    assert.equal([...out].filter(Boolean).length, 9);
    assert.equal(out[6], 1);
    assert.equal(out[18], 1);
    assert.equal(out[0], 0, "l'angolo è a distanza 2: resta fuori");
  });

  it("non esce dai bordi dell'immagine", () => {
    const m = new Uint8Array(9);
    m[0] = 1;
    const out = dilateMask(m, 3, 3, 1);
    assert.equal([...out].filter(Boolean).length, 4, "un angolo si allarga solo verso l'interno");
  });

  it("una maschera vuota resta vuota", () => {
    const out = dilateMask(new Uint8Array(16), 4, 4, 3);
    assert.equal([...out].filter(Boolean).length, 0);
  });
});

describe("quanto allargare, e quante passate", () => {
  it("il raggio cresce con l'ingrandimento della matte", () => {
    // la matte è calcolata a 512: a 512 px non c'è ingrandimento, a 2048 è 4×
    assert.equal(matteDilationRadius(512, 512), 2);
    assert.ok(matteDilationRadius(2048, 2048) > matteDilationRadius(512, 512));
  });

  it("il raggio ha un minimo e un tetto: mai zero, mai una voragine", () => {
    assert.ok(matteDilationRadius(40, 40) >= 2, "sotto la taglia della matte serve comunque un margine");
    assert.ok(matteDilationRadius(12000, 12000) <= 16, "su una foto enorme il buco non deve mangiarsi la scena");
  });

  it("le passate crescono col buco invece di restare 96 fisse", () => {
    // Era il secondo difetto scritto nella roadmap: un numero fisso è troppo
    // poco per un buco grande, qualunque immagine sia.
    assert.equal(diffusionIterations(50, 50), 96, "su un buco piccolo il minimo storico basta");
    assert.ok(diffusionIterations(800, 800) > 96, "su un buco grande servono più passate");
    assert.ok(diffusionIterations(9000, 9000) <= 600, "con un tetto, perché ogni passata costa");
  });

  it("su una foto grande NON diventa più lento di prima", () => {
    // La correzione della lentezza non deve introdurre lentezza: ogni passata
    // attraversa tutta la regione, quindi scalare col solo lato farebbe
    // crescere il costo col cubo. Su un'immagine grande le passate devono
    // restare intorno al valore storico, non moltiplicarsi per sei.
    assert.ok(
      diffusionIterations(4000, 4000) <= 96,
      `su 4000×4000 le passate non devono superare le 96 storiche (${diffusionIterations(4000, 4000)})`,
    );
    // L'invariante non è «sempre sotto un budget assoluto»: le 96 passate sono
    // il PAVIMENTO storico e non si scende sotto, o si peggiorerebbe la resa
    // per guadagnare tempo. Quello che deve valere è: il lavoro non supera mai
    // né il costo storico né il budget — cioè non si aspetta mai più di prima.
    const visite = (w: number) => diffusionIterations(w, w) * w * w;
    for (const lato of [200, 500, 1000, 2000, 3000, 5000]) {
      assert.ok(
        visite(lato) <= Math.max(96 * lato * lato, 400_000_000),
        `a ${lato}px il lavoro non supera quello storico (${visite(lato)})`,
      );
    }
  });
});
