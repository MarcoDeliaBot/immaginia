import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  INQUADRATURA_PIENA,
  LATO_MINIMO,
  eInquadraturaPiena,
  filtroCrop,
  normalizzaInquadratura,
  rettangoloSorgente,
  type Inquadratura,
} from "@/features/video/inquadratura";

// ─────────────────────────────────────────────────────────────────────────────
// IL RITAGLIO DELL'INQUADRATURA (voce 6).
//
// ── PERCHE' UN MODULO PURO, E NON DUE PEZZI DI CODICE ──
// Il ritaglio deve succedere in due posti che non si parlano: l'anteprima lo
// disegna con `drawImage(sorgente, sx,sy,sw,sh, …)` e l'esportazione lo scrive
// come `crop=w:h:x:y` dentro la riga di ffmpeg. Se i due rettangoli li calcola
// ognuno per conto suo, prima o poi divergono — ed e' esattamente il difetto
// che questa voce ha gia' pagato due volte: «l'anteprima promette una cosa e il
// file ne consegna un'altra». Qui il rettangolo si calcola UNA volta e i due
// lo leggono; la prova che conta e' l'ultima di questo file.
//
// ── PERCHE' LE FRAZIONI ──
// Come per `TextOverlay`, il rettangolo vive in frazioni 0..1 della sorgente:
// cambiando formato del progetto (16:9 → 9:16) il ritaglio resta dov'era. In
// pixel andrebbe riconvertito a ogni cambio, cioe' un altro modo di sbagliare.
// ─────────────────────────────────────────────────────────────────────────────

const inq = (x: number, y: number, w: number, h: number): Inquadratura => ({ x, y, w, h });

describe("inquadratura · normalizzazione", () => {
  it("un valore assente e' il fotogramma intero", () => {
    assert.deepEqual(normalizzaInquadratura(undefined), INQUADRATURA_PIENA);
    assert.deepEqual(normalizzaInquadratura(null), INQUADRATURA_PIENA);
  });

  it("i progetti salvati prima non hanno il campo, e devono aprirsi lo stesso", () => {
    // Il campo e' facoltativo per la stessa ragione di `speed` e `transition`:
    // un progetto vecchio deve riaprirsi, non rifiutarsi.
    assert.deepEqual(normalizzaInquadratura({}), INQUADRATURA_PIENA);
  });

  it("NaN e valori non numerici non passano", () => {
    // Un NaN che arriva fino a `crop=` produce una riga di ffmpeg che fallisce
    // in silenzio, e il ripiego consegna la clip INTERA: il ritaglio sparisce
    // senza dirlo. Si ferma qui.
    assert.deepEqual(normalizzaInquadratura(inq(NaN, 0, 1, 1)), INQUADRATURA_PIENA);
    assert.deepEqual(normalizzaInquadratura({ x: "0", y: 0, w: 1, h: 1 }), INQUADRATURA_PIENA);
  });

  it("il rettangolo resta dentro il fotogramma", () => {
    const n = normalizzaInquadratura(inq(0.8, 0.9, 0.5, 0.5));
    assert.ok(n.x >= 0 && n.y >= 0);
    assert.ok(n.x + n.w <= 1 + 1e-9, `esce a destra: ${n.x}+${n.w}`);
    assert.ok(n.y + n.h <= 1 + 1e-9, `esce in basso: ${n.y}+${n.h}`);
  });

  it("le coordinate negative si riportano dentro", () => {
    const n = normalizzaInquadratura(inq(-0.3, -0.2, 0.5, 0.5));
    assert.equal(n.x, 0);
    assert.equal(n.y, 0);
  });

  it("non si puo' ritagliare fino a niente", () => {
    // Un rettangolo di lato zero non e' un'inquadratura stretta: e' un
    // fotogramma nero che nessuno ha chiesto, e da cui non si torna indietro
    // con un gesto. Si stringe fino al minimo, come la durata di una
    // transizione si stringe invece di rifiutarsi.
    const n = normalizzaInquadratura(inq(0.5, 0.5, 0, 0));
    assert.ok(n.w >= LATO_MINIMO, `larghezza ${n.w} sotto il minimo`);
    assert.ok(n.h >= LATO_MINIMO, `altezza ${n.h} sotto il minimo`);
  });

  it("normalizzare due volte non cambia niente", () => {
    // Idempotenza: il valore passa da qui a ogni disegno e a ogni salvataggio.
    // Se ogni passaggio lo spostasse di poco, un progetto riaperto dieci volte
    // avrebbe un ritaglio diverso da quello salvato.
    const una = normalizzaInquadratura(inq(0.9, 0.9, 0.4, 0.4));
    assert.deepEqual(normalizzaInquadratura(una), una);
  });

  it("riconosce il fotogramma intero", () => {
    assert.equal(eInquadraturaPiena(INQUADRATURA_PIENA), true);
    assert.equal(eInquadraturaPiena(inq(0, 0, 0.5, 1)), false);
  });
});

describe("inquadratura · rettangolo in pixel", () => {
  it("il fotogramma intero e' la sorgente intera, senza arrotondamenti", () => {
    const r = rettangoloSorgente(INQUADRATURA_PIENA, 1920, 1080);
    assert.deepEqual(r, { sx: 0, sy: 0, sw: 1920, sh: 1080 });
  });

  it("larghezza e altezza sono PARI", () => {
    // libx264 rifiuta le dimensioni dispari con «width not divisible by 2», e
    // il ripiego di `page.tsx` consegnerebbe la clip senza ritaglio invece di
    // fermarsi. L'arrotondamento si fa qui, una volta, per tutti e due i lati.
    for (const larghezza of [1920, 1081, 640]) {
      for (const frazione of [0.333, 0.5, 0.777]) {
        const r = rettangoloSorgente(normalizzaInquadratura(inq(0.1, 0.1, frazione, frazione)), larghezza, 1080);
        assert.equal(r.sw % 2, 0, `sw dispari: ${r.sw} (larghezza ${larghezza}, frazione ${frazione})`);
        assert.equal(r.sh % 2, 0, `sh dispari: ${r.sh}`);
      }
    }
  });

  it("il rettangolo non esce mai dalla sorgente", () => {
    // Dopo aver reso pari le dimensioni e' facile sforare di un pixel: ffmpeg
    // risponde «Invalid too big or non positive size» e il ritaglio sparisce.
    for (const frazione of [0.999, 0.5, 0.05]) {
      const r = rettangoloSorgente(normalizzaInquadratura(inq(0.99, 0.99, frazione, frazione)), 1920, 1080);
      assert.ok(r.sx + r.sw <= 1920, `esce a destra: ${r.sx}+${r.sw}`);
      assert.ok(r.sy + r.sh <= 1080, `esce in basso: ${r.sy}+${r.sh}`);
      assert.ok(r.sw > 0 && r.sh > 0, "rettangolo vuoto");
    }
  });
});

describe("inquadratura · espressione per ffmpeg", () => {
  it("il fotogramma intero non produce nessun filtro", () => {
    // ⚠️ E' la garanzia di non regressione della voce: senza ritaglio la riga
    // di ffmpeg deve restare IDENTICA a quella di oggi, altrimenti transizioni,
    // taglio, velocita' e filtri colore verrebbero riesportati da una catena
    // diversa da quella che li ha provati.
    assert.equal(filtroCrop(INQUADRATURA_PIENA, 1920, 1080), null);
  });

  it("un ritaglio vero produce `crop=w:h:x:y` con numeri interi", () => {
    const f = filtroCrop(normalizzaInquadratura(inq(0.25, 0, 0.5, 1)), 1920, 1080);
    assert.ok(f, "nessun filtro prodotto");
    assert.match(f!, /^crop=\d+:\d+:\d+:\d+$/, `forma inattesa: ${f}`);
  });

  it("ANTEPRIMA ED ESPORTAZIONE DESCRIVONO LO STESSO RETTANGOLO", () => {
    // La prova che regge tutta la voce. `rettangoloSorgente` e' quello che
    // disegna il canvas; `filtroCrop` e' quello che finisce nel file. Se questi
    // due numeri divergono, l'anteprima mente — e non se ne accorge nessuno
    // finche' qualcuno non apre l'MP4.
    for (const caso of [inq(0, 0, 0.5, 1), inq(0.25, 0.1, 0.5, 0.8), inq(0.7, 0.6, 0.3, 0.4)]) {
      const n = normalizzaInquadratura(caso);
      const r = rettangoloSorgente(n, 1920, 1080);
      const f = filtroCrop(n, 1920, 1080);
      assert.ok(f, `nessun filtro per ${JSON.stringify(caso)}`);
      const [w, h, x, y] = f!.replace("crop=", "").split(":").map(Number);
      assert.deepEqual(
        { sx: x, sy: y, sw: w, sh: h },
        r,
        `anteprima ed export non combaciano su ${JSON.stringify(caso)}`,
      );
    }
  });
});
