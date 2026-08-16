import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  catenaVideo,
  catenaVideoSemplice,
  type ClipFiltrabile,
} from "@/features/video/catena-filtri";
import { normalizzaInquadratura } from "@/features/video/inquadratura";

// ─────────────────────────────────────────────────────────────────────────────
// LA CATENA `-vf` DELL'ESPORTAZIONE, ESTRATTA E FISSATA.
//
// ── PERCHE' ESISTE QUESTO FILE ──
// Oggi la catena si costruisce dentro `exportMovie`, in una chiusura dentro un
// componente React di 2.490 righe: non e' importabile, quindi non e' provata.
// L'unica cosa che la sorveglia e' l'occhio di chi legge la diff. Il ritaglio
// deve entrare **in mezzo** a quella catena, in un punto preciso, e farlo su
// codice non provato significa scoprire gli effetti collaterali dall'MP4.
//
// ── LE PROVE QUI SOTTO SONO PRIMA DI TUTTO UNA RETE DI NON-REGRESSIONE ──
// Le stringhe attese NON sono inventate: sono quelle che `page.tsx` produce
// oggi, lette riga per riga (`vfBase`, `vfTail`, `rotFF`, `filtroSetpts`,
// `FILTERS`, `FADE_DUR`). Se l'estrazione cambiasse anche una virgola,
// transizioni, taglio, velocita', filtri colore e dissolvenza uscirebbero da
// una catena diversa da quella che li ha provati. Prima si fissa cio' che c'e',
// poi si aggiunge.
// ─────────────────────────────────────────────────────────────────────────────

const BASE_1080 =
  "scale=1920:1080:force_original_aspect_ratio=decrease," +
  "pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black";
const CODA = "fps=30,format=yuv420p";
const FRAME = { w: 1920, h: 1080 };

/** Le espressioni ffmpeg dei filtri colore, come stanno in `page.tsx`. */
const FX: Record<string, string> = {
  none: "",
  bw: "hue=s=0",
  blur: "boxblur=6:1",
};
const espressioneFiltro = (id: string) => FX[id] || null;

const clip = (p: Partial<ClipFiltrabile> = {}): ClipFiltrabile => ({
  kind: "video",
  rotate: 0,
  speed: 1,
  filter: "none",
  fade: false,
  durata: 5,
  sorgente: { larghezza: 1920, altezza: 1080 },
  ...p,
});

describe("catena filtri · cio' che gia' funziona non cambia", () => {
  it("clip semplice: scala, riempi, coda — identico a oggi", () => {
    assert.equal(catenaVideo(clip(), FRAME, espressioneFiltro), `${BASE_1080},${CODA}`);
  });

  it("la rotazione viene PRIMA della scala", () => {
    // «ruota PRIMA di scalare cosi' la cornice combacia»: invertendoli, un
    // video verticale ruotato finisce scalato sulla cornice sbagliata e poi
    // ruotato dentro le bande nere.
    assert.equal(
      catenaVideo(clip({ rotate: 90 }), FRAME, espressioneFiltro),
      `transpose=1,${BASE_1080},${CODA}`,
    );
    assert.equal(
      catenaVideo(clip({ rotate: 180 }), FRAME, espressioneFiltro),
      `transpose=1,transpose=1,${BASE_1080},${CODA}`,
    );
    assert.equal(
      catenaVideo(clip({ rotate: 270 }), FRAME, espressioneFiltro),
      `transpose=2,${BASE_1080},${CODA}`,
    );
  });

  it("la velocita' entra dopo la rotazione e prima della scala", () => {
    assert.equal(
      catenaVideo(clip({ speed: 2 }), FRAME, espressioneFiltro),
      `setpts=0.500000*PTS,${BASE_1080},${CODA}`,
    );
  });

  it("le immagini non prendono `setpts`", () => {
    // Un'immagine non ha tempi di presentazione da riscalare: la sua durata la
    // decide `-t`. `setpts` su un `-loop 1` allunga o accorcia il segmento e la
    // clip successiva scivola.
    assert.equal(
      catenaVideo(clip({ kind: "image", speed: 2 }), FRAME, espressioneFiltro),
      `${BASE_1080},${CODA}`,
    );
  });

  it("il filtro colore sta dopo la scala", () => {
    assert.equal(
      catenaVideo(clip({ filter: "bw" }), FRAME, espressioneFiltro),
      `${BASE_1080},hue=s=0,${CODA}`,
    );
  });

  it("la dissolvenza dal nero si limita a meta' clip", () => {
    // `FADE_DUR` vale 0,5 s ma su una clip da 0,6 s diventerebbe piu' lunga
    // della meta': entrata e uscita si sovrapporrebbero e il centro resterebbe
    // scuro.
    assert.equal(
      catenaVideo(clip({ fade: true, durata: 5 }), FRAME, espressioneFiltro),
      `${BASE_1080},fade=t=in:st=0:d=0.50,fade=t=out:st=4.50:d=0.50,${CODA}`,
    );
    assert.equal(
      catenaVideo(clip({ fade: true, durata: 0.6 }), FRAME, espressioneFiltro),
      `${BASE_1080},fade=t=in:st=0:d=0.30,fade=t=out:st=0.30:d=0.30,${CODA}`,
    );
  });

  it("il ripiego «sicuro» tiene rotazione e velocita', lascia cadere il resto", () => {
    // Toglier la velocita' dal ripiego renderebbe il segmento lungo quanto il
    // taglio intero mentre il montaggio lo conta accorciato: da li' ogni clip
    // successiva scivola, e il ripiego passerebbe per un successo.
    assert.equal(
      catenaVideoSemplice(clip({ rotate: 90, speed: 2, filter: "blur", fade: true }), FRAME),
      `transpose=1,setpts=0.500000*PTS,${BASE_1080},${CODA}`,
    );
  });
});

describe("catena filtri · il ritaglio entra qui", () => {
  it("senza ritaglio la catena e' BYTE PER BYTE quella di prima", () => {
    // La condizione perche' questa tranche non possa rompere niente: un
    // progetto che non usa il ritaglio deve esportare la stessa identica riga.
    const senza = catenaVideo(clip({ rotate: 90, speed: 2, filter: "bw", fade: true }), FRAME, espressioneFiltro);
    const pieno = catenaVideo(
      clip({ rotate: 90, speed: 2, filter: "bw", fade: true, inquadratura: normalizzaInquadratura(undefined) }),
      FRAME,
      espressioneFiltro,
    );
    assert.equal(pieno, senza);
  });

  it("il ritaglio sta DOPO la rotazione e PRIMA della scala", () => {
    // L'ordine non e' estetico. Dopo `scale`+`pad` si ritaglierebbe la cornice
    // con le bande nere invece dell'immagine: si vedrebbe il nero entrare nel
    // fotogramma. Prima di `transpose`, le coordinate sarebbero quelle della
    // sorgente NON ruotata e il rettangolo cadrebbe altrove.
    const c = catenaVideo(
      clip({ rotate: 90, inquadratura: { x: 0.25, y: 0, w: 0.5, h: 1 } }),
      FRAME,
      espressioneFiltro,
    );
    const iRot = c.indexOf("transpose=1");
    const iCrop = c.indexOf("crop=");
    const iScale = c.indexOf("scale=");
    assert.ok(iCrop >= 0, `nessun crop nella catena: ${c}`);
    assert.ok(iRot < iCrop, `crop prima della rotazione: ${c}`);
    assert.ok(iCrop < iScale, `crop dopo la scala: ${c}`);
  });

  it("con la rotazione a 90° il ritaglio misura la cornice RUOTATA", () => {
    // Dopo `transpose` larghezza e altezza si scambiano. Se il rettangolo si
    // calcolasse sulle dimensioni originali, un ritaglio «meta' sinistra»
    // diventerebbe «meta' alta» e uscirebbe dal fotogramma.
    const c = catenaVideo(
      clip({ rotate: 90, sorgente: { larghezza: 1920, altezza: 1080 }, inquadratura: { x: 0, y: 0, w: 1, h: 0.5 } }),
      FRAME,
      espressioneFiltro,
    );
    const m = /crop=(\d+):(\d+):(\d+):(\d+)/.exec(c);
    assert.ok(m, `nessun crop: ${c}`);
    assert.equal(Number(m![1]), 1080, "la larghezza dopo la rotazione dovrebbe essere 1080");
  });

  it("il ritaglio ANIMATO produce un'espressione col tempo, non un rettangolo fermo", () => {
    const c = catenaVideo(
      clip({
        keyframes: [
          { t: 0, v: { x: 0, y: 0, w: 0.5, h: 1 }, easing: "lineare" },
          { t: 2, v: { x: 0.5, y: 0, w: 0.5, h: 1 }, easing: "morbido" },
        ],
      }),
      FRAME,
      espressioneFiltro,
    );
    assert.match(c, /crop=w=/, `atteso un crop con espressioni: ${c}`);
    assert.ok(/[^a-z]t[^a-z]/.test(c), `l'espressione non dipende dal tempo: ${c}`);
  });

  it("i keyframe vincono sul ritaglio fermo, e non ne restano due", () => {
    // Se una clip avesse sia `inquadratura` sia `keyframes` e la catena
    // emettesse tutti e due i `crop`, il secondo ritaglierebbe il risultato del
    // primo: l'inquadratura si restringerebbe due volte.
    const c = catenaVideo(
      clip({
        inquadratura: { x: 0.25, y: 0, w: 0.5, h: 1 },
        keyframes: [
          { t: 0, v: { x: 0, y: 0, w: 0.5, h: 1 }, easing: "lineare" },
          { t: 2, v: { x: 0.5, y: 0, w: 0.5, h: 1 }, easing: "lineare" },
        ],
      }),
      FRAME,
      espressioneFiltro,
    );
    assert.equal((c.match(/crop=/g) || []).length, 1, `due crop nella stessa catena: ${c}`);
  });
});
