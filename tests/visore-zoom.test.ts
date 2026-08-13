// ─────────────────────────────────────────────────────────────────────────────
// LA MATEMATICA DEL VISORE, PROVATA (voce 111, 13/8).
//
// ── PERCHÉ QUESTE PROVE, E NON UNO SGUARDO IN BROWSER ──
// I due difetti che questo file esiste per prendere sono **invisibili a
// occhio**, ed è tutto il punto:
//
//  1. **L'ancora.** «Ingrandisci dove sto puntando» e «ingrandisci al centro»
//     differiscono di un termine. Aprendo un browser al centro dello schermo si
//     comportano IDENTICAMENTE, e la differenza cresce verso i bordi: si vede
//     solo se sai già cosa cercare, e sparisce dallo sguardo di chi rilegge il
//     codice fra un mese.
//  2. **Il pizzico che scivola.** Un'implementazione incrementale (moltiplica
//     la scala corrente a ogni fotogramma) sembra giusta e lo è quasi: l'errore
//     è di frazioni di percento per passo. Su un gesto vero, che sono decine di
//     `pointermove`, si accumula — e riportando le dita dove erano non si torna
//     alla scala di prima. Un occhio non lo distingue da «ho mosso il dito».
//
// ── OGNI PROVA PORTA LA SUA CONTROPROVA ──
// Un'asserzione che non può fallire è peggio di nessuna asserzione, perché
// occupa il posto. Qui, dove la cosa ha senso, accanto al controllo c'è il
// calcolo di **come si comporterebbe la versione sbagliata**, e si verifica che
// dia un risultato DIVERSO: è la prova che il metro misura qualcosa.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PASSO_ROTELLA,
  ZOOM_MAX,
  ZOOM_MIN,
  type Punto,
  centroFra,
  distanzaFra,
  limitaScala,
  scalaCheAdatta,
  scalaDelPizzico,
  versoIlCentro,
  zoomAncorato,
} from "../src/lib/visore-zoom";

/**
 * Dove finisce, sullo schermo, il punto dell'immagine che adesso si trova in
 * `posizione`. Entrambe misurate dal centro della zona.
 *
 * È il modello del layout vero: l'immagine è centrata, larga `larghezza ·
 * scala`, e spostata di `scostamento`. Un punto a distanza `d` dal centro
 * dell'immagine sta quindi a `scostamento + d · scala`.
 */
const doveFinisce = (
  puntoDellImmagine: Punto,
  scala: number,
  scostamento: Punto,
): Punto => ({
  x: scostamento.x + puntoDellImmagine.x * scala,
  y: scostamento.y + puntoDellImmagine.y * scala,
});

/** Il punto dell'immagine che adesso si trova sotto `ancora`. */
const cosaCeSotto = (
  ancora: Punto,
  scala: number,
  scostamento: Punto,
): Punto => ({
  x: (ancora.x - scostamento.x) / scala,
  y: (ancora.y - scostamento.y) / scala,
});

const distanzaFraPunti = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.y - a.y);

describe("lo zoom è ancorato: il punto puntato non si muove", () => {
  it("tiene fermo il pixel sotto il cursore, lontano dal centro", () => {
    const scala = 0.5;
    const scostamento = { x: 30, y: -12 };
    // Un punto ben lontano dal centro: è lì che i due modi divergono.
    const ancora = { x: 280, y: -190 };

    const sotto = cosaCeSotto(ancora, scala, scostamento);
    const esito = zoomAncorato(scala, scala * PASSO_ROTELLA, scostamento, ancora);
    const dopo = doveFinisce(sotto, esito.scala, esito.scostamento);

    assert.ok(
      distanzaFraPunti(ancora, dopo) < 1e-9,
      `il pixel puntato si è spostato di ${distanzaFraPunti(ancora, dopo)} px`,
    );

    // ── CONTROPROVA ──
    // Lo stesso ingrandimento SENZA ancora (cioè al centro, che è il difetto)
    // porta via lo stesso pixel di parecchi pixel. Se un giorno questo numero
    // diventasse zero vorrebbe dire che il controllo qui sopra non distingue
    // più le due implementazioni, ed è verde per il motivo sbagliato.
    const alCentro = zoomAncorato(scala, scala * PASSO_ROTELLA, scostamento);
    const dopoAlCentro = doveFinisce(sotto, alCentro.scala, alCentro.scostamento);
    assert.ok(
      distanzaFraPunti(ancora, dopoAlCentro) > 20,
      `la controprova non distingue le due versioni (${distanzaFraPunti(ancora, dopoAlCentro)} px)`,
    );
  });

  it("vale anche riducendo, e su una catena di passi", () => {
    const ancora = { x: -210, y: 155 };
    let scala = 1;
    let scostamento: Punto = { x: 0, y: 0 };
    const sotto = cosaCeSotto(ancora, scala, scostamento);

    // Dieci passi indietro e dieci avanti, tutti ancorati allo stesso punto.
    for (let i = 0; i < 10; i += 1) {
      const e = zoomAncorato(scala, scala / PASSO_ROTELLA, scostamento, ancora);
      scala = e.scala;
      scostamento = e.scostamento;
    }
    for (let i = 0; i < 10; i += 1) {
      const e = zoomAncorato(scala, scala * PASSO_ROTELLA, scostamento, ancora);
      scala = e.scala;
      scostamento = e.scostamento;
    }

    const dopo = doveFinisce(sotto, scala, scostamento);
    assert.ok(
      distanzaFraPunti(ancora, dopo) < 1e-6,
      `dopo venti passi il punto è scivolato di ${distanzaFraPunti(ancora, dopo)} px`,
    );
  });

  it("con scala zero — la misura non è ancora arrivata — non produce infiniti", () => {
    const esito = zoomAncorato(0, 0.8, { x: 5, y: 5 }, { x: 100, y: 100 });
    assert.equal(esito.scala, 0.8);
    assert.ok(Number.isFinite(esito.scostamento.x));
    assert.ok(Number.isFinite(esito.scostamento.y));
  });
});

describe("il pizzico si misura dall'inizio del gesto, non dall'ultimo fotogramma", () => {
  it("riportando le dita dove erano si torna ESATTAMENTE alla scala di partenza", () => {
    const partenza = 0.75;
    const distanzaIniziale = 120;

    // Il gesto vero: si allarga a poco a poco e si richiude fino alla distanza
    // di partenza.
    const passi = [130, 150, 180, 220, 260, 220, 180, 150, 130, 120];
    let scala = partenza;
    for (const d of passi) scala = scalaDelPizzico(partenza, distanzaIniziale, d);

    assert.equal(
      scala,
      partenza,
      `tornando alla distanza iniziale la scala è ${scala} invece di ${partenza}`,
    );
  });

  it("⚠️ e ci torna ANCHE dopo aver sfondato il tetto: è la ragione vera", () => {
    // ── IL CASO CHE SEPARA LE DUE IMPLEMENTAZIONI ──
    // Un gesto che allarga oltre il 1600 % e poi richiude fino a dov'era. È
    // facilissimo da fare per sbaglio su un telefono, ed è l'unico in cui la
    // differenza si VEDE (l'errore di arrotondamento, da solo, vale 4·10⁻¹⁵ su
    // 400 mosse: nessuno lo noterebbe mai).
    const partenza = 2;
    const distanzaIniziale = 120;
    const passi = [200, 400, 800, 1600, 2400, 1600, 800, 400, 200, 120];

    let scala = partenza;
    for (const d of passi) scala = scalaDelPizzico(partenza, distanzaIniziale, d);
    assert.equal(
      scala,
      partenza,
      `dopo aver sfondato il tetto e richiuso, la scala è ${scala} invece di ${partenza}`,
    );
    // E in mezzo il tetto ha davvero morso, altrimenti la prova non
    // starebbe verificando quello che dice.
    const alMassimo = scalaDelPizzico(partenza, distanzaIniziale, 2400);
    assert.equal(alMassimo, ZOOM_MAX, "il gesto non ha mai raggiunto il tetto");

    // ── CONTROPROVA: la versione incrementale, quella che sembra giusta ──
    // Moltiplica la scala CORRENTE per il rapporto fra due fotogrammi
    // consecutivi, applicando il limite a ogni passo — cioè esattamente ciò
    // che scriverebbe chi tiene lo stato dentro il gestore. La salita si ferma
    // a 16, ma la discesa riparte da lì: la strada del ritorno è più corta di
    // quella dell'andata.
    let incrementale = partenza;
    let precedente = distanzaIniziale;
    for (const d of passi) {
      incrementale = limitaScala(incrementale * (d / precedente));
      precedente = d;
    }
    assert.ok(
      Math.abs(incrementale - partenza) > 1,
      `la controprova non sbaglia abbastanza (${incrementale}): il controllo qui sopra non distinguerebbe le due versioni`,
    );
    // Documentato col numero misurato: finisce a 0,8 invece di 2.
    assert.ok(incrementale < 1, `la versione incrementale finisce a ${incrementale}`);
  });

  it("le dita che si allontanano del doppio raddoppiano la scala", () => {
    assert.equal(scalaDelPizzico(1, 100, 200), 2);
    assert.equal(scalaDelPizzico(0.5, 200, 100), 0.25);
  });

  it("due dita sovrapposte non fanno esplodere niente", () => {
    assert.equal(scalaDelPizzico(1.5, 0, 80), 1.5);
  });

  it("resta dentro i limiti anche con un gesto esagerato", () => {
    assert.equal(scalaDelPizzico(1, 10, 100_000), ZOOM_MAX);
    assert.equal(scalaDelPizzico(1, 100_000, 1), ZOOM_MIN);
  });
});

describe("i limiti della scala", () => {
  it("non scende sotto il minimo né sale sopra il massimo", () => {
    assert.equal(limitaScala(0), ZOOM_MIN);
    assert.equal(limitaScala(-3), ZOOM_MIN);
    assert.equal(limitaScala(9999), ZOOM_MAX);
    assert.equal(limitaScala(1), 1);
  });

  it("un NaN non diventa una scala NaN", () => {
    assert.equal(limitaScala(Number.NaN), ZOOM_MIN);
    assert.equal(limitaScala(Number.POSITIVE_INFINITY), ZOOM_MAX);
  });
});

describe("adattare alla finestra", () => {
  it("non ingrandisce mai per riempire: una miniatura resta piccola", () => {
    // Zona enorme, immagine minuscola: la scala resta 1, non 8.
    assert.equal(scalaCheAdatta({ width: 1600, height: 1200 }, 200, 150), 1);
  });

  it("su un'immagine NON quadrata comanda il lato che sta più stretto", () => {
    // 1232 × 688 in una zona 800 × 800: vincola la larghezza.
    const s = scalaCheAdatta({ width: 800, height: 800 }, 1232, 688);
    assert.ok(s < 1, "un'immagine più larga della zona deve rimpicciolirsi");
    // Entra tutta, in tutti e due i sensi — la definizione di «adattata».
    assert.ok(1232 * s <= 800, `la larghezza sborda: ${1232 * s}`);
    assert.ok(688 * s <= 800, `l'altezza sborda: ${688 * s}`);
    // E il lato stretto è quello che decide: con l'altra scelta darebbe di più.
    assert.ok(s <= (800 - 48) / 1232 + 1e-9);
  });

  it("una zona più piccola del margine non produce una scala negativa", () => {
    assert.equal(scalaCheAdatta({ width: 10, height: 10 }, 1000, 1000), 1);
    assert.equal(scalaCheAdatta({ width: 0, height: 0 }, 1000, 1000), 1);
  });
});

describe("le coordinate: tutto è misurato dal CENTRO della zona", () => {
  const zona = { left: 100, top: 50, width: 800, height: 600 };
  // Il centro della zona in coordinate di finestra: (500, 350).

  it("il centro della zona è l'origine", () => {
    assert.deepEqual(versoIlCentro({ x: 500, y: 350 }, zona), { x: 0, y: 0 });
  });

  it("un punto in alto a sinistra ha coordinate negative", () => {
    assert.deepEqual(versoIlCentro({ x: 100, y: 50 }, zona), { x: -400, y: -300 });
  });

  it("il punto di mezzo fra due dita è il centro del pizzico", () => {
    const a = { x: 400, y: 300 };
    const b = { x: 600, y: 400 };
    // Mezzo: (500, 350) — cioè esattamente il centro della zona.
    assert.deepEqual(centroFra(a, b, zona), { x: 0, y: 0 });
  });

  it("la distanza fra due dita è quella euclidea", () => {
    assert.equal(distanzaFra({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
    // Simmetrica: chi è «primo» dipende dall'ordine della mappa dei puntatori,
    // che non è garantito.
    assert.equal(
      distanzaFra({ x: 3, y: 4 }, { x: 0, y: 0 }),
      distanzaFra({ x: 0, y: 0 }, { x: 3, y: 4 }),
    );
  });
});
