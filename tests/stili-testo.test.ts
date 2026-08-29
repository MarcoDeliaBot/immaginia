import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  contaSemina,
  idStileNuovo,
  nomeDuplicato,
  seminaStiliTesto,
  validaJsonStile,
} from "../src/lib/server/stili-testo";
import { unisciCataloghi } from "../src/features/editor/utils/stili-editor";
import { FONT_PAIRINGS } from "../src/features/editor/utils/font-pairings";
import { TEXT_PRESETS } from "../src/features/editor/utils/text-presets";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 245 — la logica degli stili su database, provata SENZA database.
//
// La semina e il merge sono funzioni pure: l'esecutore SQL entra come
// parametro, quindi qui sotto un collector finto conta le INSERT e ne legge
// il contenuto. Il numero giusto di righe della semina è il numero delle
// voci dei DUE cataloghi statici — 40 preset + 108 coppie — e non un numero
// scritto a mano che qualcuno dimentica di aggiornare.
// ─────────────────────────────────────────────────────────────────────────────

const collector = () => {
  const query: string[] = [];
  return {
    query,
    esegui: async (q: string) => {
      query.push(q);
      return { rows: [] };
    },
  };
};

describe("voce 245 — la semina dei built-in", () => {
  it("produce una INSERT per ogni voce dei due cataloghi", async () => {
    const { esegui, query } = collector();
    const righe = await seminaStiliTesto(esegui, TEXT_PRESETS, FONT_PAIRINGS);
    assert.equal(righe, TEXT_PRESETS.length + FONT_PAIRINGS.length);
    assert.equal(query.length, TEXT_PRESETS.length + FONT_PAIRINGS.length);
    const inserts = query.filter((q) => q.startsWith("INSERT INTO"));
    assert.equal(inserts.length, query.length, "tutte INSERT, niente altro");
  });

  it("ogni INSERT e' ON CONFLICT DO NOTHING: mai riscritture", async () => {
    const { esegui, query } = collector();
    await seminaStiliTesto(esegui, TEXT_PRESETS, FONT_PAIRINGS);
    for (const q of query) {
      assert.ok(q.includes("ON CONFLICT"), `manca ON CONFLICT in: ${q.slice(0, 60)}`);
    }
  });

  it("preset e coppie vanno nelle LORO tabelle, con origine builtin", async () => {
    const { esegui, query } = collector();
    await seminaStiliTesto(esegui, TEXT_PRESETS, FONT_PAIRINGS);
    const daPreset = query.filter((q) => q.includes('"text_style"'));
    const daCoppie = query.filter((q) => q.includes('"font_pairing_db"'));
    assert.equal(daPreset.length, TEXT_PRESETS.length);
    assert.equal(daCoppie.length, FONT_PAIRINGS.length);
    assert.ok(query[0].includes("'builtin'"), "la semina nasce builtin");
  });

  it("un apice nel testo non deve rompere l'SQL (le righe scappano)", async () => {
    const { esegui, query } = collector();
    await seminaStiliTesto(
      esegui,
      [{ ...(TEXT_PRESETS[0] as object), id: "l'apice", text: "l'offerta" }] as never,
      FONT_PAIRINGS,
    );
    const riga = query.find((q) => q.includes("l''apice"));
    assert.ok(riga, "l'apice e' raddoppiato, non grezzo");
    assert.ok(!query.some((q) => q.includes("'l'apice'")), "nessun apice nudo");
  });

  it("il numero dichiarato dal contatore combacia coi cataloghi veri", () => {
    assert.equal(contaSemina(TEXT_PRESETS, FONT_PAIRINGS), 148);
    assert.ok(TEXT_PRESETS.length >= 40, `preset: ${TEXT_PRESETS.length}`);
    assert.ok(FONT_PAIRINGS.length >= 108, `coppie: ${FONT_PAIRINGS.length}`);
  });
});

describe("voce 245 — il merge nell'editor", () => {
  const builtin = [
    { id: "a", nome: "built-in A" },
    { id: "b", nome: "built-in B" },
  ];

  it("database aggiunge: i nuovi id compaiono accanto ai built-in", () => {
    const merged = unisciCataloghi(builtin, [{ id: "admin-x", nome: "creata" }]);
    assert.equal(merged.length, 3);
    assert.ok(merged.some((m) => m.id === "admin-x"));
  });

  it("a parita' di id vince il database (l'Admin ha modificato quello built-in)", () => {
    const merged = unisciCataloghi(builtin, [{ id: "a", nome: "SOSTITUITA" }]);
    assert.equal(merged.length, 2);
    assert.equal(merged.find((m) => m.id === "a")?.nome, "SOSTITUITA");
  });

  it("senza database tornano i built-in: e' il ripiego, non un errore", () => {
    assert.deepEqual(unisciCataloghi(builtin, null), builtin);
    assert.deepEqual(unisciCataloghi(builtin, []), builtin);
    assert.deepEqual(unisciCataloghi(builtin, undefined), builtin);
  });
});

describe("voce 245 — le regole del CRUD", () => {
  it("il JSON valido e' un oggetto, non un array ne' uno scalare", () => {
    assert.ok(validaJsonStile('{"text":"SALDI"}'));
    assert.equal(validaJsonStile("[]"), null);
    assert.equal(validaJsonStile('"solo stringa"'), null);
    assert.equal(validaJsonStile("non-json"), null);
    assert.equal(validaJsonStile(""), null);
  });

  it("il nome della copia si accoda sempre", () => {
    assert.equal(nomeDuplicato("Saldi"), "Saldi — copia");
    assert.equal(nomeDuplicato("Saldi — copia"), "Saldi — copia — copia");
  });

  it("gli id generati sono prefissati admin e unici in sequenza", () => {
    const a = idStileNuovo();
    const b = idStileNuovo();
    assert.ok(a.startsWith("admin-"));
    assert.notEqual(a, b);
  });
});

// ── Il collegamento ai file veri: il test legge i sorgenti toccati ──
describe("voce 245 — i pezzi sono al loro posto", () => {
  it("la migrazione dichiara le due tabelle e la semina", () => {
    const mig = readFileSync(
      join(process.cwd(), "src", "lib", "server", "admin-migrations.ts"),
      "utf8",
    );
    assert.ok(mig.includes('"text_style"'));
    assert.ok(mig.includes('"font_pairing_db"'));
    assert.ok(mig.includes("await v66();"));
  });

  it("l'editor chiede il database al mount e ha il ripiego", () => {
    const sidebar = readFileSync(
      join(process.cwd(), "src", "features", "editor", "components", "text-sidebar.tsx"),
      "utf8",
    );
    assert.ok(sidebar.includes('fetch("/api/text-styles")'));
    assert.ok(sidebar.includes("unisciCataloghi"));
  });

  it("i monti delle rotte ci sono entrambi", () => {
    const route = readFileSync(
      join(process.cwd(), "src", "app", "api", "[[...route]]", "route.ts"),
      "utf8",
    );
    assert.ok(route.includes('"/admin/text-styles"'));
    assert.ok(route.includes('"/text-styles"'));
  });
});
