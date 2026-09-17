import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  objectStateAt,
  statoSenzaMovimento,
  type ObjectAnimation,
} from "../src/features/editor/utils/animation";
import { VELOCITA_MOVIMENTO } from "../src/features/editor/components/shape-sidebar";
import { JSON_KEYS } from "../src/features/editor/serialization-keys";
import type { SvgAnimationOptions } from "../src/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 404 — LA VELOCITÀ DEGLI ADESIVI ANIMATI (voce 140).
//
// Due prove, come chiede la lettera:
//   1. scelgo veloce → salvo → riapro → è ancora veloce (il giro del DATO:
//      pannello → opzioni → `anim` sull'oggetto → whitelist «anim» → JSON);
//   2. «riduci movimento» vince QUALUNQUE sia la velocità — riusando
//      `statoSenzaMovimento` del motore, non duplicandolo.
// ─────────────────────────────────────────────────────────────────────────────

test("i passi di velocità sono tre: lenta, normale, veloce", () => {
  assert.equal(VELOCITA_MOVIMENTO.length, 3, "tre valori, non di più");
  assert.deepEqual(
    VELOCITA_MOVIMENTO.map((v) => v.value),
    [0.5, 1, 2],
    "lenta = 0,5 × tempo; normale = 1; veloce = 2",
  );
  // le etichette sono chiavi i18n vere, presenti nel dizionario inglese
  const en = readFileSync("src/lib/i18n/en-animate.ts", "utf8");
  for (const passo of VELOCITA_MOVIMENTO) {
    assert.ok(en.includes(`"${passo.label}":`), `la chiave ${passo.label} esiste`);
  }
});

test("scelgo veloce → salvo → riapro: la velocità è nel dato che sopravvive", () => {
  // il pannello costruisce le opzioni come `addIcon` le passa ad addSvg
  const opzioni: SvgAnimationOptions = {
    entry: "ingrandisci",
    exit: "dissolvenza",
    loop: "pulsa",
    duration: 0.6,
    velocita: 2,
  };
  // il deposito (creative-library-tools.addSvg) copia campo per campo dentro
  // `anim`; qui riproduciamo la riga che ci interessa con la stessa forma
  const animSullOggetto = {
    objectId: "icona-404",
    entry: opzioni.entry ?? "nessuna",
    exit: opzioni.exit ?? "nessuna",
    loop: opzioni.loop ?? "nessuno",
    delay: 0,
    duration: opzioni.duration ?? 0.6,
    velocita: opzioni.velocita ?? 1,
  };
  // SALVO: l'oggetto Fabric serializza `anim` perché la whitelist la porta
  assert.ok(JSON_KEYS.includes("anim"), "«anim» è nella whitelist del salvataggio");
  const salvato = JSON.stringify({ objects: [{ anim: animSullOggetto }] });
  // RIAPRO: la velocità c'è ancora, identica
  const riaperto = JSON.parse(salvato) as { objects: [{ anim: { velocita: number } }] };
  assert.equal(riaperto.objects[0].anim.velocita, 2, "dopo riapertura è ancora veloce");

  // e il controllo di viste del criterio: il pannello parla di velocità
  const pannello = readFileSync("src/features/editor/components/shape-sidebar.tsx", "utf8");
  assert.match(pannello, /VELOCITA_MOVIMENTO/);
  assert.match(pannello, /velocita: iconVelocita/, "il dato dell'oggetto riceve la velocità scelta");
});

test("«riduci movimento» vince qualunque sia la velocità — riusato, non duplicato", () => {
  const anim: ObjectAnimation & { velocita?: number } = {
    objectId: "icona-404",
    entry: "nessuna",
    exit: "nessuna",
    loop: "pulsa",
    delay: 0,
    duration: 0.6,
    velocita: 2, // VELICE: se il riduci-movimento non vincese, si vedrebbe
  };
  const t = 0.4;
  // senza «riduci movimento»: l'oggetto pulsa davvero (la prova morde)
  const libero = objectStateAt(anim, t, 4);
  assert.ok(Math.abs(libero.scale - 1) > 0.02, "a regime l'oggetto pulsa");

  // con «riduci movimento»: solo opacità — spostamento, scala e angolo a zero,
  // qualunque sia la velocità nel dato. È la STESSA funzione del motore
  // (`statoSenzaMovimento`) che il ponte applica: qui la riusiamo, in nessun
  // punto è stata riscritta.
  const ridotto = statoSenzaMovimento(objectStateAt(anim, t, 4));
  assert.equal(ridotto.dx, 0);
  assert.equal(ridotto.dy, 0);
  assert.equal(ridotto.scale, 1);
  assert.equal(ridotto.angle, 0);
  assert.equal(ridotto.opacity, libero.opacity);

  // e il guardo sul sorgente: il pannello NON ha una seconda strada per
  // fermare il movimento — il rispetto resta nell'unica casa del motore
  const motore = readFileSync("src/features/editor/utils/animation.ts", "utf8");
  assert.match(motore, /statoSenzaMovimento/);
  const ponte = readFileSync("src/features/editor/utils/editor-animation.ts", "utf8");
  assert.match(ponte, /prefers-reduced-motion: reduce/);
  const sidebar = readFileSync("src/features/editor/components/shape-sidebar.tsx", "utf8");
  assert.doesNotMatch(sidebar, /prefers-reduced-motion|statoSenzaMovimento/);
});
