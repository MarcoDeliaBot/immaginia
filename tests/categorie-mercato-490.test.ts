import assert from "node:assert/strict";
import test from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates.js";
import { slugCategoriaDi } from "../src/features/templates/categorie.js";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 490 — I MODELLI SUL RIPIEGO PRENDONO LA LORO CATEGORIA DI MERCATO
// (voce 261). La regola della 407 regge: il campo `categoriaMercato` quando
// il contenuto ci appartiene chiaramente, il formato come ripiego. Qui si
// fissa che:
//   · ogni valore di categoria è UNO dei sei nomi di Marco;
//   · i catalogati sono almeno i 14 della 407 più quelli aggiunti dalla 490;
//   · le famiglie chiare del catalogo 141b sono coperte (4 formati ciascuna);
//   · i generici e i temi senza mercato nelle sei categorie restano sul
//     ripiego: non si forza.
// ─────────────────────────────────────────────────────────────────────────────

const LE_SEI = new Set(["ristorazione", "palestra", "immobiliare", "bellezza", "eventi", "negozi"]);

test("490: ogni valore di categoria è uno dei sei nomi decisi da Marco", () => {
  for (const t of BUILTIN_TEMPLATES) {
    if (!t.categoriaMercato) continue;
    assert.ok(
      LE_SEI.has(t.categoriaMercato),
      `${t.id} porta la categoria non valida: ${t.categoriaMercato}`,
    );
  }
});

test("490: i catalogati sono almeno i 14 della 407 più le 16 famiglie chiare", () => {
  const con = BUILTIN_TEMPLATES.filter((t) => t.categoriaMercato);
  // 14 originali + 17 famiglie × 4 formati + 3 hero-modello + margherita + 2 UUID
  assert.ok(con.length >= 89, "i catalogati sono meno del previsto: " + con.length);
});

test("490: le famiglie chiare del catalogo 141b sono coperte su tutti e quattro i formati", () => {
  const famiglie: Record<string, string> = {
    trattoria: "ristorazione",
    pizzeria: "ristorazione",
    hamburgeria: "ristorazione",
    bistro: "ristorazione",
    "ristorante-pesce": "ristorazione",
    "palestra-quotes": "palestra",
    yoga: "palestra",
    pilates: "palestra",
    barbiere: "bellezza",
    parrucchiere: "bellezza",
    "conferenza-tech": "eventi",
    "baberse-songwriter": "eventi",
    "camerieri-eventi": "eventi",
    libreria: "negozi",
    fiorista: "negozi",
    panificio: "negozi",
    vivaio: "negozi",
  };
  const formati = ["post-instagram", "poster-a4", "slide-16-9", "storia-9-16"];
  for (const [famiglia, mercato] of Object.entries(famiglie)) {
    for (const formato of formati) {
      const t = BUILTIN_TEMPLATES.find((x) => x.id === `builtin-cat-${famiglia}-${formato}`);
      assert.ok(t, `manca il template builtin-cat-${famiglia}-${formato}`);
      assert.equal(
        t.categoriaMercato,
        mercato,
        `builtin-cat-${famiglia}-${formato} ha la categoria sbagliata`,
      );
    }
  }
});

test("490: il minimo-1 della 407 regge — un modello senza mercato chiara resta sul ripiego", () => {
  // il dentista non appartiene chiaramente a nessuna delle sei (la salute non
  // è una categoria di Marco): resta sul ripiego, non si forza
  const dentista = BUILTIN_TEMPLATES.find((t) => t.id.startsWith("builtin-cat-dentista-"));
  assert.ok(dentista, "il dentista esiste");
  assert.equal(dentista.categoriaMercato, undefined, "il dentista resta sul ripiego");
  // e il fallback dal formato continua a funzionare per chi non ha mercato
  const dalFormato = slugCategoriaDi(undefined, 1240, 1748);
  assert.ok(typeof dalFormato === "string", "il ripiego dal formato regge");
});

test("490: il costo al momento — i tre UUID della 191 col contenuto che parla", () => {
  // Storia · Saldi -40% e Volantino · Grande apertura = negozi;
  // Menù del giorno · A4 = ristorazione
  const attesi: Record<string, string> = {
    "d1c0317e-8d03-419b-9970-b2f11b8adae5": "negozi",
    "efc84cc3-3063-411c-b9eb-8e1151f8c5dd": "negozi",
    "505b555e-7481-4618-ad53-1586371aca75": "ristorazione",
  };
  for (const [id, mercato] of Object.entries(attesi)) {
    const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
    assert.ok(t, "manca " + id);
    assert.equal(t.categoriaMercato, mercato, id + " ha la categoria sbagliata");
  }
  // i due UUID senza mercato nelle sei restano sul ripiego
  const pitch = BUILTIN_TEMPLATES.find((t) => t.id === "18cf1245-12c5-45f1-ba60-898f6691530d");
  assert.equal(pitch?.categoriaMercato, undefined, "il pitch non ha un mercato nelle sei: ripiego");
  const podcast = BUILTIN_TEMPLATES.find((t) => t.id === "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1");
  assert.equal(podcast?.categoriaMercato, undefined, "il podcast non ha un mercato nelle sei: ripiego");
});
