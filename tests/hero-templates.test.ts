// ─────────────────────────────────────────────────────────────────────────────
// I TRE HERO DELLA VOCE 15, MISURATI SULLE PROMESSE DELLA VOCE.
//
// «Completamente modificabile» vuol dire LIVELLI VERI: un modello che è
// un'immagine sola è un placeholder col vestito buono. Ma «a livelli» non basta
// contarlo — un modello può avere quindici livelli e aprirsi con il titolo
// fuori dal foglio. Questa prova legge i JSON VERI che finiscono nel pacchetto
// e pretende, uno per uno, ciò che un modello professionale deve garantire.
//
// ── PERCHÉ OGNI CONTROLLO ESISTE ──
// Ognuno nasce da un modo preciso in cui un modello può essere rotto **senza
// che niente lo dica**, e i primi tre sono difetti che sono successi davvero,
// su questi tre file, prima di questa prova:
//
// 1. **Il `clipPath` del foglio.** Fabric, in `loadFromJSON`, quando il JSON
//    non porta `clipPath` **azzera** quello del canvas (`this.clipPath = null`).
//    Il modello si apre e tutto ciò che esce dal foglio resta visibile: il
//    fondo sborda, il disegno non è più contenuto in niente. Un JSON senza
//    `clipPath` sembra perfetto finché non lo si apre.
// 2. **Il foglio e il disegno nello stesso sistema di coordinate.** Il
//    rettangolo "clip" nasce dove lo mette `canvas.centerObject`, cioè a
//    coordinate qualunque (63,5 / −263,5). Se gli oggetti sono a 0,0 e il
//    foglio no, il disegno è **accanto** al foglio, non dentro. Qui si
//    pretende che ogni oggetto stia dentro il rettangolo del foglio, misurato
//    con le coordinate vere.
// 3. **Le miniature.** Devono essere il ritaglio del FOGLIO — stessa forma,
//    stesse proporzioni — non una fotografia della finestra dell'editor coi
//    righelli e il pulsante tagliato a metà. Si controllano le misure vere
//    lette dall'intestazione del PNG, non l'esistenza del file: un file c'è
//    anche quando dentro c'è la cosa sbagliata.
// 4. **La zona sicura.** Una hero non si vede come è stata disegnata: il tema
//    la ritaglia, e in modo diverso su schermi diversi (`hero/zone-sicure.ts`).
//    Un titolo fuori dalla zona sicura sparisce sul telefono senza un errore.
//    Si usa la funzione VERA del prodotto, non una copia della formula.
// 5. **Contrasto e corpo.** Stesse soglie che l'editor mostra a chi disegna
//    (`CONTRASTO_MINIMO_HERO`, `CORPO_MINIMO_HERO`): sarebbe assurdo che i
//    modelli ufficiali non passassero il controllo che il prodotto propone.
//    Il fondo non è dichiarato a mano: si **deduce** dal rettangolo pieno che
//    sta sotto al testo, quindi il controllo verifica anche l'impilamento.
// 6. **Niente dati veri e niente asset esterni.** Nessun recapito reale (i
//    contatti di esempio usano `example.com`, RFC 2606), nessun URL remoto,
//    nessuna immagine incorporata: solo forme e testo con i font già
//    self-hostati nel repo. È anche la risposta sulle licenze.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { contrasto } from "@/features/quality/design-audit";
import {
  CONTRASTO_MINIMO_HERO,
  CORPO_MINIMO_HERO,
  osservazioniLeggibilita,
  zonaSicura,
  type Riquadro,
} from "@/features/hero/zone-sicure";

const LARGHEZZA = 1920;
const ALTEZZA = 1080;
const MISURA = { w: LARGHEZZA, h: ALTEZZA };

const IDS = [
  "builtin-hero-lancio",
  "builtin-hero-conferenza",
  "builtin-hero-studio",
] as const;

type OggettoFabric = {
  type: string;
  name?: string;
  left: number;
  top: number;
  width: number;
  height: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  strokeWidth?: number;
  stroke?: string | null;
  fill?: unknown;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  selectable?: boolean;
  locked?: boolean;
  visible?: boolean;
  isFrame?: boolean;
  src?: string;
};

type FoglioFabric = {
  version: string;
  objects: OggettoFabric[];
  clipPath?: { left: number; top: number; width: number; height: number };
};

const modello = (id: string) => {
  const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
  assert.ok(t, `manca il template built-in ${id}`);
  return t!;
};

const foglioDi = (id: string): FoglioFabric => JSON.parse(modello(id).json);

const clipDi = (foglio: FoglioFabric): OggettoFabric => {
  const clip = foglio.objects.find((o) => o.name === "clip");
  assert.ok(clip, "il foglio non ha il rettangolo «clip»");
  return clip!;
};

/** Il riquadro dell'oggetto in coordinate del FOGLIO (0,0 = angolo del foglio). */
const riquadroDi = (o: OggettoFabric, clip: OggettoFabric): Riquadro => {
  // Il bordo si disegna a cavallo del contorno: metà dentro, metà fuori. Va
  // contata, altrimenti un pulsante bordato risulta più piccolo di com'è.
  const bordo = o.stroke ? (o.strokeWidth ?? 0) : 0;
  return {
    left: o.left - clip.left - bordo / 2,
    top: o.top - clip.top - bordo / 2,
    width: o.width * (o.scaleX ?? 1) + bordo,
    height: o.height * (o.scaleY ?? 1) + bordo,
  };
};

const ESA = /^#[0-9a-f]{6}$/i;

/**
 * Il fondo su cui il testo si legge davvero: il rettangolo PIENO più in alto
 * fra quelli che stanno **sotto** al testo nell'impilamento e lo contengono.
 * Non è una dichiarazione: è quello che si vede, quindi il controllo di
 * contrasto verifica anche che i livelli siano nell'ordine giusto.
 */
const fondoSotto = (
  foglio: FoglioFabric,
  indice: number,
  riquadro: Riquadro,
  clip: OggettoFabric,
): string | null => {
  for (let i = indice - 1; i >= 0; i--) {
    const sotto = foglio.objects[i];
    if (sotto.type !== "rect" || sotto.name === "clip") continue;
    if (typeof sotto.fill !== "string" || !ESA.test(sotto.fill)) continue;
    const r = riquadroDi(sotto, clip);
    if (
      riquadro.left >= r.left - 0.5 &&
      riquadro.top >= r.top - 0.5 &&
      riquadro.left + riquadro.width <= r.left + r.width + 0.5 &&
      riquadro.top + riquadro.height <= r.top + r.height + 0.5
    ) {
      return sotto.fill;
    }
  }
  return null;
};

// ── 1) La registrazione dice il vero ────────────────────────────────────────
test("i tre hero sono registrati con nome, misura e miniatura coerenti", () => {
  for (const id of IDS) {
    const t = modello(id);
    assert.match(t.name, /^Hero .+ — web$/, `${id}: nome fuori convenzione`);
    assert.equal(t.isPro, false, `${id}: in questa beta i built-in sono gratuiti`);
    assert.equal(t.width, LARGHEZZA, `${id}: larghezza dichiarata sbagliata`);
    assert.equal(t.height, ALTEZZA, `${id}: altezza dichiarata sbagliata`);
    assert.equal(
      t.thumbnailUrl,
      `/templates/${id.replace("builtin-", "")}.png`,
      `${id}: miniatura fuori convenzione`,
    );
  }
  const ids = BUILTIN_TEMPLATES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, "id duplicati nel catalogo built-in");
});

// ── 2) La misura DICHIARATA è quella del foglio VERO ────────────────────────
// Se divergono, la card mostra proporzioni che il disegno non ha: l'anteprima
// nel pannello è schiacciata e nessun errore lo dice.
test("la misura dichiarata è quella del foglio dentro il JSON", () => {
  for (const id of IDS) {
    const foglio = foglioDi(id);
    const clip = clipDi(foglio);
    assert.equal(clip.width * (clip.scaleX ?? 1), LARGHEZZA, `${id}: foglio largo diverso`);
    assert.equal(clip.height * (clip.scaleY ?? 1), ALTEZZA, `${id}: foglio alto diverso`);
  }
});

// ── 3) Il clip del canvas c'è, e coincide col foglio ────────────────────────
test("il JSON porta il clipPath del foglio: riaperto, il disegno non sborda", () => {
  for (const id of IDS) {
    const foglio = foglioDi(id);
    const clip = clipDi(foglio);
    assert.ok(
      foglio.clipPath,
      `${id}: JSON senza clipPath — Fabric lo azzera al caricamento e il modello sborda`,
    );
    assert.equal(foglio.clipPath!.left, clip.left, `${id}: clipPath spostato rispetto al foglio`);
    assert.equal(foglio.clipPath!.top, clip.top, `${id}: clipPath spostato rispetto al foglio`);
    assert.equal(foglio.clipPath!.width, clip.width, `${id}: clipPath di larghezza diversa`);
    assert.equal(foglio.clipPath!.height, clip.height, `${id}: clipPath di altezza diversa`);
  }
});

// ── 4) Livelli veri, con un nome, e tutti modificabili ──────────────────────
test("ogni hero è fatto di livelli veri, nominati e modificabili", () => {
  for (const id of IDS) {
    const foglio = foglioDi(id);
    const vivi = foglio.objects.filter((o) => o.name !== "clip");
    const testi = vivi.filter((o) => o.type === "textbox");

    assert.ok(vivi.length >= 8, `${id}: ${vivi.length} livelli, troppo pochi per dire «a livelli»`);
    assert.ok(testi.length >= 4, `${id}: ${testi.length} testi, manca la gerarchia tipografica`);

    // Un modello che è un'immagine sola è il difetto che la voce vieta.
    assert.equal(
      vivi.filter((o) => o.type === "image").length,
      0,
      `${id}: c'è un'immagine incorporata — il disegno dev'essere fatto di livelli`,
    );

    for (const o of vivi) {
      assert.ok(o.name && o.name.trim(), `${id}: un ${o.type} senza nome nel pannello livelli`);
      assert.notEqual(o.selectable, false, `${id}: «${o.name}» non è selezionabile`);
      assert.notEqual(o.locked, true, `${id}: «${o.name}» è bloccato`);
      assert.notEqual(o.visible, false, `${id}: «${o.name}» è invisibile`);
    }
    // Il pulsante è rettangolo + scritta separati: il colore si cambia senza
    // rifare il testo, e il testo si riscrive senza rifare il pulsante.
    const scritte = testi.map((o) => o.name);
    assert.ok(
      new Set(scritte).size === scritte.length,
      `${id}: due testi con lo stesso nome, il pannello livelli diventa illeggibile`,
    );
  }
});

// ── 5) Tutto dentro il foglio ───────────────────────────────────────────────
test("nessun livello esce dal foglio", () => {
  for (const id of IDS) {
    const foglio = foglioDi(id);
    const clip = clipDi(foglio);
    for (const o of foglio.objects) {
      if (o.name === "clip") continue;
      assert.equal(o.angle ?? 0, 0, `${id}: «${o.name}» ruotato, il riquadro qui non lo prevede`);
      const r = riquadroDi(o, clip);
      const dentro =
        r.left >= -0.5 &&
        r.top >= -0.5 &&
        r.left + r.width <= LARGHEZZA + 0.5 &&
        r.top + r.height <= ALTEZZA + 0.5;
      assert.ok(
        dentro,
        `${id}: «${o.name}» esce dal foglio (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`,
      );
    }
  }
});

// ── 6) Il testo sopravvive ai ritagli: zona sicura, contrasto, corpo ────────
test("il testo sta nella zona sicura della hero web, leggibile e abbastanza grande", () => {
  const zona = zonaSicura(MISURA, "web");
  for (const id of IDS) {
    const foglio = foglioDi(id);
    const clip = clipDi(foglio);

    let testiControllati = 0;
    foglio.objects.forEach((o, indice) => {
      if (o.type !== "textbox") return;
      testiControllati += 1;
      const riquadro = riquadroDi(o, clip);
      const fondo = fondoSotto(foglio, indice, riquadro, clip);
      assert.ok(
        fondo,
        `${id}: sotto «${o.name}» non c'è nessun rettangolo pieno che lo contenga — il contrasto non è verificabile`,
      );

      // Il controllo VERO del prodotto, non una copia della formula.
      const osservazioni = osservazioniLeggibilita(
        [
          {
            tipo: "testo",
            testo: o.text,
            colore: o.fill,
            corpo: (o.fontSize ?? 0) * (o.scaleY ?? 1),
            riquadro,
          },
        ],
        MISURA,
        "web",
        fondo,
      );
      assert.deepEqual(
        osservazioni,
        [],
        `${id}: «${o.name}» — ${osservazioni.map((x) => `${x.motivo}${x.valore !== undefined ? ` (${x.valore})` : ""}`).join(", ")}`,
      );

      // Le soglie della hero sono il minimo. Per il testo piccolo si pretende
      // il 4,5:1 di WCAG AA: sotto quel valore un paragrafo si legge male
      // anche senza ritaglio, e questi modelli sono l'esempio ufficiale.
      const corpo = (o.fontSize ?? 0) * (o.scaleY ?? 1);
      const rapporto = contrasto(o.fill, fondo);
      assert.ok(rapporto !== null, `${id}: «${o.name}» ha un colore non giudicabile`);
      const soglia = corpo >= 32 ? CONTRASTO_MINIMO_HERO : 4.5;
      assert.ok(
        rapporto! >= soglia,
        `${id}: «${o.name}» contrasto ${rapporto} su ${fondo}, serve ${soglia}`,
      );
      assert.ok(
        corpo >= CORPO_MINIMO_HERO,
        `${id}: «${o.name}» corpo ${corpo}, minimo ${CORPO_MINIMO_HERO}`,
      );
    });
    assert.ok(testiControllati >= 4, `${id}: solo ${testiControllati} testi controllati`);
    assert.ok(zona.width < LARGHEZZA, "la zona sicura web deve essere più stretta del foglio");
  }
});

// ── 7) Le miniature sono il ritaglio del foglio, non una fotografia ─────────
test("ogni miniatura esiste, è un PNG e ha le proporzioni del foglio", () => {
  for (const id of IDS) {
    const t = modello(id);
    const percorso = join(process.cwd(), "public", t.thumbnailUrl.replace(/^\//, ""));
    assert.ok(existsSync(percorso), `${id}: miniatura assente (${t.thumbnailUrl})`);

    const png = readFileSync(percorso);
    // Firma PNG + chunk IHDR: le misure stanno ai byte 16..23.
    assert.equal(
      png.subarray(0, 8).toString("hex"),
      "89504e470d0a1a0a",
      `${id}: la miniatura non è un PNG`,
    );
    const larghezza = png.readUInt32BE(16);
    const altezza = png.readUInt32BE(20);
    assert.equal(
      larghezza / altezza,
      LARGHEZZA / ALTEZZA,
      `${id}: miniatura ${larghezza}×${altezza}, proporzioni diverse dal foglio ${LARGHEZZA}×${ALTEZZA}`,
    );
    assert.ok(larghezza >= 600, `${id}: miniatura ${larghezza}px, troppo piccola per una card`);
    assert.ok(png.length > 10_000, `${id}: miniatura di ${png.length} byte, sospetta`);
  }
});

// ── 8) Niente dati veri, niente asset esterni ───────────────────────────────
test("nessun recapito reale, nessun URL remoto, nessuna immagine incorporata", () => {
  for (const id of IDS) {
    const grezzo = modello(id).json;
    assert.doesNotMatch(grezzo, /data:image\//, `${id}: immagine incorporata nel JSON`);
    assert.doesNotMatch(grezzo, /https?:\/\//, `${id}: URL remoto dentro il modello`);
    // Le email di esempio devono stare sul dominio riservato (RFC 2606).
    for (const indirizzo of grezzo.match(/[\w.+-]+@[\w.-]+\.\w+/g) ?? []) {
      assert.match(
        indirizzo,
        /@example\.(com|org|net)$/,
        `${id}: recapito non di esempio (${indirizzo})`,
      );
    }
    // Numeri lunghi che sembrano un telefono vero.
    const foglio = foglioDi(id);
    for (const o of foglio.objects) {
      if (typeof o.text !== "string") continue;
      assert.doesNotMatch(
        o.text,
        /(\+\d[\d\s.-]{7,})|(\b\d{3}[\s.-]?\d{6,}\b)/,
        `${id}: «${o.name}» contiene qualcosa che somiglia a un numero di telefono`,
      );
    }
  }
});
