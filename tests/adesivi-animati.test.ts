import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  ADESIVI_ANIMATI,
  adesiviConProvenienza,
  EXPORT_CON_MOVIMENTO,
  EXPORT_FERMI,
  matriceExport,
  type AdesivoAnimato,
} from "../src/features/editor/data/adesivi-animati";
import {
  ELENCO_LICENZE_STICKER,
  PROVENIENZA_STICKER,
  STICKERS,
} from "../src/features/editor/data/stickers";
import {
  presetEffettivo,
  velocitaConsentita,
  VELOCITA,
  RECENT_MAX,
  FAV_MAX,
} from "../src/features/editor/utils/sticker-preferiti";
import { DURATA_MIN, DURATA_MAX } from "../src/features/editor/utils/animation";

// ─────────────────────────────────────────────────────────────────────────────
// ADESIVI ANIMATI (#140) — la collezione non può mentire sulla provenienza.
//
// Le promesse della voce 140 sono tre, e ognuna ha una prova qui:
//   1. Nessun asset nuovo: ogni voce riusa UN file SVG già in public/stickers/
//      (quindi già verificato MIT il 16/7/2026), mai un Lottie esterno.
//   2. La licenza è sempre presente e leggibile: token SPDX, sorgente, URL.
//   3. I preset sono valori validi del modello temporale del documento:
//      loop ∈ { nessuno, pulsa, ondeggia, ruota }, durata realistica.
// ─────────────────────────────────────────────────────────────────────────────

const ROOT = join(process.cwd(), "public", "stickers");
const LOOP_VALIDI = new Set(["nessuno", "pulsa", "ondeggia", "ruota"]);

describe("adesivi animati (#140)", () => {
  it("ogni voce riusa un file pubblico già presente, mai inventato", () => {
    assert.ok(ADESIVI_ANIMATI.length >= 1, "la collezione non è vuota");
    for (const a of ADESIVI_ANIMATI) {
      const path = join(ROOT, a.file);
      assert.ok(existsSync(path), `file mancante: ${a.file}`);
      const svg = readFileSync(path, "utf8");
      assert.ok(svg.includes("<svg"), `${a.file} non è un SVG`);
    }
  });

  it("ogni voce esiste già nel catalogo sticker (sorgente MIT unica)", () => {
    for (const a of ADESIVI_ANIMATI) {
      const trovato = STICKERS.some((s) => s.file === a.file);
      assert.ok(trovato, `${a.file} non è nel catalogo stickers.ts`);
    }
  });

  it("la licenza è sempre presente, con token SPDX, sorgente e URL", () => {
    for (const a of ADESIVI_ANIMATI) {
      assert.ok(a.license, `${a.id} senza licenza`);
      assert.ok(typeof a.license.spdx === "string" && a.license.spdx.length > 0, `${a.id}: spdx mancante`);
      assert.ok(typeof a.license.source === "string" && a.license.source.length > 0, `${a.id}: sorgente mancante`);
      assert.ok(String(a.license.url).startsWith("http"), `${a.id}: url sorgente non valido`);
      if (a.license.requiresAttribution) {
        assert.ok(a.license.attributionText, `${a.id}: licenza BY senza testo attribuzione`);
      }
    }
  });

  it("i preset sono valori validi e durate realistiche", () => {
    for (const a of ADESIVI_ANIMATI) {
      assert.ok(LOOP_VALIDI.has(a.preset.loop), `${a.id}: loop invalido ${a.preset.loop}`);
      assert.ok(a.preset.duration >= 0.5 && a.preset.duration <= 10, `${a.id}: durata irrealistica`);
      assert.ok(a.preset.speed >= 0.25 && a.preset.speed <= 4, `${a.id}: velocità irrealistica`);
    }
  });

  it("gli id sono stabili e univoci", () => {
    const ids = ADESIVI_ANIMATI.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, "id duplicati nella collezione");
    for (const id of ids) {
      assert.ok(/^anim-[a-z0-9-]+$/.test(id), `id fuori convenzione: ${id}`);
    }
  });

  it("la matrice export mira esplicitamente agli export che conservano il movimento", () => {
    // La promessa della voce: «una matrice esplicita che dica prima quali
    // export mantengono il movimento». Qui si verifica che la funzione di
    // consultazione della matrice esista e copra ogni voce.
    const matrice = matriceExport(ADESIVI_ANIMATI);
    for (const a of ADESIVI_ANIMATI) {
      const riga = matrice[a.id];
      assert.ok(riga, `matrice senza riga per ${a.id}`);
      assert.ok(typeof riga.video === "boolean", `${a.id}: video non booleano`);
      assert.ok(typeof riga.gif === "boolean", `${a.id}: gif non booleano`);
      assert.ok(typeof riga.pdf === "boolean", `${a.id}: pdf non booleano`);
      assert.ok(typeof riga.staticFallback === "boolean", `${a.id}: fallback non booleano`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TERZA TRANCHE (#140) — preferiti, recenti, velocità e «riduci movimento».
//
// La regola vive in utils/sticker-preferiti.ts come funzione pura apposta:
// qui si verifica per intero, senza aprire un browser.
// ─────────────────────────────────────────────────────────────────────────────
describe("adesivi animati, terza tranche: velocità e movimento ridotto (#140)", () => {
  it("la velocità divide la durata del preset e resta nei limiti del modello temporale", () => {
    for (const a of ADESIVI_ANIMATI) {
      for (const v of VELOCITA) {
        const effetto = presetEffettivo(a.preset, v, false);
        assert.ok(effetto, `${a.id} @ ${v}×: preset mancante`);
        assert.equal(effetto.loop, a.preset.loop, `${a.id} @ ${v}×: loop cambiato`);
        const durata = effetto.duration;
        assert.ok(
          durata !== undefined && durata >= DURATA_MIN && durata <= DURATA_MAX,
          `${a.id} @ ${v}×: durata ${effetto.duration} fuori da [${DURATA_MIN}, ${DURATA_MAX}]`,
        );
      }
    }
  });

  it("2× significa ciclo della metà, 0.5× ciclo del doppio", () => {
    const a = ADESIVI_ANIMATI[0];
    const normale = presetEffettivo(a.preset, 1, false)?.duration ?? 0;
    assert.ok(
      Math.abs((presetEffettivo(a.preset, 2, false)?.duration ?? 0) - normale / 2) < 1e-9,
      "2× non dimezza la durata",
    );
    assert.ok(
      Math.abs((presetEffettivo(a.preset, 0.5, false)?.duration ?? 0) - normale * 2) < 1e-9,
      "0.5× non raddoppia la durata",
    );
  });

  it("«riduci movimento» restituisce il fallback statico, mai un'animazione forzata", () => {
    for (const a of ADESIVI_ANIMATI) {
      for (const v of VELOCITA) {
        assert.equal(
          presetEffettivo(a.preset, v, true),
          undefined,
          `${a.id} @ ${v}×: animazione non tolta col movimento ridotto`,
        );
      }
    }
    assert.equal(presetEffettivo(undefined, 1, false), undefined, "sticker fermo con preset assente");
  });

  it("una velocità sporca dal localStorage torna a 1, non a un moltiplicatore a caso", () => {
    assert.equal(velocitaConsentita(7), 1);
    assert.equal(velocitaConsentita(null), 1);
    assert.equal(velocitaConsentita(Number.NaN), 1);
    assert.equal(velocitaConsentita("2"), 2);
    assert.equal(velocitaConsentita(1.5), 1.5);
  });

  it("i confini delle liste sono dichiarati nel modulo, non indovinati nel pannello", () => {
    assert.equal(RECENT_MAX, 10);
    assert.equal(FAV_MAX, 50);
  });

  it("le sette chiavi della tranche esistono tradotte in tutte le lingue, mai più «TODO»", () => {
    const CHIAVI = [
      "stickers.favorites",
      "stickers.recents",
      "stickers.all",
      "stickers.addFavorite",
      "stickers.removeFavorite",
      "stickers.speed",
      "stickers.reducedMotion",
    ];
    const dir = join(process.cwd(), "src", "lib", "i18n");
    // en.ts è il dizionario base, senza le chiavi dell'editor: le 36 attese
    // sono i 35 paesi + en-editor.ts (dove sta l'inglese dell'editor).
    const dizionari = readdirSync(dir).filter(
      (f) => f === "en-editor.ts" || (/^[a-z]{2}\.ts$/.test(f) && f !== "en.ts"),
    );
    assert.ok(dizionari.length >= 36, `attesi almeno 36 dizionari, trovati ${dizionari.length}`);
    for (const f of dizionari) {
      const testo = readFileSync(join(dir, f), "utf8");
      for (const k of CHIAVI) {
        const riga = testo.split("\n").find((r) => r.includes(`"${k}":`));
        assert.ok(riga, `${f}: chiave ${k} mancante`);
        const valore = /: "((?:[^"\\]|\\.)*)"/.exec(riga)?.[1] ?? "";
        assert.ok(valore.length > 0, `${f}: ${k} vuota`);
        assert.notEqual(valore, "TODO", `${f}: ${k} ancora segnaposto`);
      }
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// MATRICE EXPORT (#140) — dice PRIMA quali uscite conservano il movimento.
//
// Video e GIF conservano il loop; SVG/PNG/PDF la congelano. Le pause con
// «riduci movimento» attivo ricadono sul fallback statico (lo stesso SVG del
// primo fotogramma), mai su un'animazione forzata.
// ─────────────────────────────────────────────────────────────────────────────
// (voce 140, incarico 208: la matrice export vive ora in src/features/editor/data/adesivi-animati.ts)

// ── INCARICO 208: LA COPERTURA DELLA MATRICE ── ogni uscita del pannello
// Scarica (png, pngt, jpg, webp, svg, gif, pdf) è dichiarata o in movimento o
// ferma: `pngt` conta come `png` (trasparente è comunque raster fermo).
const scarica = readFileSync(
  join("src/features/editor/components/pannello-scarica.tsx"),
  "utf8",
);
const idExport = [...scarica.matchAll(/scarica-fmt-([a-z]+)/g)].map((m) => m[1]);

describe("matrice export — copertura del pannello Scarica (incarico 208)", () => {
  it("movimento e fermi sono disgiunti", () => {
    for (const v of EXPORT_FERMI) assert.ok(!EXPORT_CON_MOVIMENTO.has(v), v);
  });

  it("ogni uscita del pannello Scarica è coperta dalla matrice", () => {
    const unici = new Set(idExport.map((id) => (id === "pngt" ? "png" : id)));
    for (const id of unici) {
      assert.ok(
        EXPORT_CON_MOVIMENTO.has(id) || EXPORT_FERMI.includes(id as never),
        `uscita non coperta: ${id}`,
      );
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 63 — LA PROVENIENZA SI VEDE, E CHI NON CE L'HA NON ENTRA.
//   1. La provenienza degli statici è DATO dichiarato (PROVENIENZA_STICKER),
//      non solo un commento d'intestazione;
//   2. un adesivo animato senza licenza completa NON entra in libreria:
//      adesiviConProvenienza lo scarta (prova con voce difettosa finta);
//   3. l'elenco che il pannello mostra porta autore e token SPDX.
// ─────────────────────────────────────────────────────────────────────────────
describe("la provenienza si vede (incarico 63, voci 138+140)", () => {
  it("la provenienza degli statici è DATO: SPDX, autore e URL non vuoti", () => {
    assert.equal(PROVENIENZA_STICKER.spdx, "MIT");
    assert.ok(PROVENIENZA_STICKER.source.includes("Vijay Verma"));
    assert.ok(PROVENIENZA_STICKER.url.startsWith("https://"));
  });

  it("un adesivo animato senza provenienza completa NON entra nella libreria", () => {
    const difettoso = {
      ...ADESIVI_ANIMATI[0],
      id: "anim-senza-licenza",
      license: { spdx: "", source: "", url: "" },
    } as unknown as AdesivoAnimato;
    const garantiti = adesiviConProvenienza([difettoso, ...ADESIVI_ANIMATI]);
    assert.ok(
      !garantiti.some((a) => a.id === "anim-senza-licenza"),
      "la voce senza provenienza è entrata in libreria",
    );
    assert.equal(garantiti.length, ADESIVI_ANIMATI.length);
  });

  it("tutti gli adesivi del catalogo vero passano la guardia", () => {
    assert.equal(adesiviConProvenienza().length, ADESIVI_ANIMATI.length);
  });

  it("l'elenco che il pannello mostra porta autore e token SPDX", () => {
    assert.ok(ELENCO_LICENZE_STICKER.includes("Vijay Verma"), ELENCO_LICENZE_STICKER);
    assert.ok(ELENCO_LICENZE_STICKER.includes("MIT"), ELENCO_LICENZE_STICKER);
  });
});
