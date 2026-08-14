// ─────────────────────────────────────────────────────────────────────────────
// LE CONTROPROVE DEL BANCO «RENDER 3D» (voce 110).
//
// ⚠️ COME SI LEGGONO. Ogni prova qui dentro fa la stessa cosa due volte: dà
// alla guardia una copia **sana** e pretende un sì, poi le dà una copia
// **guasta** e pretende un no. La seconda metà è la prova vera: una guardia che
// non ha mai rifiutato niente non è una guardia, è una decorazione — e su
// questo progetto è già costata una sonda che rispondeva «assente» a tutto.
//
// ⚠️ Nessuna di queste prove guarda un'immagine, apre la rete o costruisce
// niente. Il giudizio estetico sul preset **non è qui e non può esserci**:
// servono la quota, due corse complete e un occhio umano. Qui c'è soltanto
// l'infrastruttura che rende quel giudizio confrontabile.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  BANCO_VERSIONE,
  CRITERI_RENDER_3D,
  CRITERI_UMANI,
  DIFFERENZE_CON_LA_PRODUZIONE,
  IMPRONTA_PILOTA,
  LINGUA_OBBLIGATORIA,
  NATURA_BANCO,
  SCENE_RENDER_3D,
  SEMI_BANCO,
  PROVENIENZA_RIFERIMENTO,
  SEMI_PILOTA,
  assiCorsa,
  nomeCartella,
  impronta,
  improntaAssi,
  validaAssi,
  validaCriteri,
  validaScene,
  validaSemi,
  validaVersione,
  type AssiCorsa,
  type CriterioBanco,
  type ScenaBanco,
} from "../src/lib/banco-render-3d";
import {
  INTESTAZIONE_VERDETTO,
  celleAttese,
  celleDaCompilare,
  confrontaCorse,
  confrontoVarianti,
  destinazioneCorsa,
  esitoDaManifesto,
  immaginiAttese,
  leggiVerdetto,
  serializzaVerdetto,
  verdettoCanonico,
  type CellaVerdetto,
  type CorsaDaConfrontare,
  type RigaCorsa,
  type VerdettoCanonico,
} from "../src/lib/banco-render-3d-esito";
import {
  STILE_IN_PROVA,
  SUGGERIMENTO_BASE_3D,
  SUGGERIMENTO_PROPOSTO_3D,
  VARIANTI,
  costruisciPromptBanco,
} from "../src/lib/banco-render-3d-proposta";
import {
  consolidaVerdetto,
  incoerenzeManifesto,
  leggiVerdettoCanonico,
  percorsiCorsa,
} from "../src/lib/banco-render-3d-archivio";
import { confrontaMisure, confrontaProporzioni } from "../src/lib/proporzioni-immagine";
import {
  indirizzoDaRegistrare,
  indirizzoFileSpazio,
  opzioniScarico,
  shaDaPayload,
  urlInfoModello,
  urlInfoSpazio,
  urlStatoSpazio,
} from "../src/lib/banco-render-3d-rete";
import { IMAGE_STYLES, buildImagePrompt, ratioSize } from "../src/lib/image-prompt";
import {
  ISOLAMENTO,
  PASSI_BANCO,
  STRADA_BANCO,
  ricettaInRiga,
  validaIsolamento,
} from "../src/lib/banco-render-3d-strada";
import { SPACE } from "../src/lib/fornitori-immagine";

const RADICE = fileURLToPath(new URL("../", import.meta.url));
const leggi = (percorso: string) => readFileSync(`${RADICE}${percorso}`, "utf8");

const assiPilota = (): AssiCorsa => assiCorsa({});
const guasta = <T>(elenco: readonly T[], indice: number, cambio: Partial<T>): T[] =>
  elenco.map((voce, i) => (i === indice ? { ...voce, ...cambio } : voce));

// ─────────────────────────────────────────────────────────────────────────────
// 1. LA PRODUZIONE È INTATTA — è la condizione di tutto il resto.
// ─────────────────────────────────────────────────────────────────────────────
describe("1 · il preset che ricevono le persone non è stato toccato", () => {
  /** I sette suggerimenti come stanno in produzione oggi. */
  const ATTESI: ReadonlyArray<readonly [string, string]> = [
    ["nessuno", ""],
    ["foto", "photograph, natural light, sharp focus, 50mm"],
    ["illustrazione", "flat vector illustration, clean shapes, bold colours"],
    ["acquerello", "watercolour painting, soft edges, paper texture"],
    ["3d", "3d render, soft studio lighting, subtle depth of field"],
    ["minimal", "minimalist, lots of negative space, two colours"],
    ["disegno", "pencil sketch, hatching, monochrome"],
  ];

  const differenze = (stili: ReadonlyArray<{ id: string; hint: string }>): string[] =>
    ATTESI.flatMap(([id, hint]) => {
      const trovato = stili.find((s) => s.id === id);
      if (!trovato) return [`manca lo stile ${id}`];
      return trovato.hint === hint ? [] : [`${id}: «${trovato.hint}» invece di «${hint}»`];
    });

  it("i sette suggerimenti sono quelli di sempre", () => {
    assert.deepEqual(differenze(IMAGE_STYLES), []);
  });

  it("…e il confronto sa accorgersene: una tabella manomessa viene rifiutata", () => {
    const manomessa = IMAGE_STYLES.map((s) =>
      s.id === "3d" ? { id: s.id, hint: SUGGERIMENTO_PROPOSTO_3D } : { id: s.id, hint: s.hint },
    );
    assert.equal(differenze(manomessa).length, 1);
  });

  it("`buildImagePrompt` non è stata insegnata a tacere: aggiunge il suggerimento anche quando il testo parla di luce", () => {
    // È la prova che la subordinazione **non** è finita in produzione: qui deve
    // esserci ancora il comportamento di prima, altrimenti la baseline che
    // stiamo per misurare non sarebbe la baseline.
    assert.match(buildImagePrompt("un faro su una scogliera al tramonto", "3d"), /soft studio lighting/);
    assert.match(buildImagePrompt("un ritratto con lo sfondo sfocato", "foto"), /sharp focus/);
    assert.match(buildImagePrompt("un manifesto in bianco e nero", "illustrazione"), /bold colours/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. L'ESPERIMENTO STA DENTRO IL BANCO, E RIGUARDA UN PRESET SOLO.
// ─────────────────────────────────────────────────────────────────────────────
describe("2 · la proposta vive solo nel banco e tocca solo il 3D", () => {
  it("lo stile in prova è uno, ed è il 3D", () => {
    assert.equal(STILE_IN_PROVA, "3d");
    assert.deepEqual(
      VARIANTI.map((v) => v.id),
      ["base", "proposta"],
    );
  });

  it("la variante «base» è il preset vero, letto dalla produzione e non ricopiato", () => {
    assert.equal(SUGGERIMENTO_BASE_3D, IMAGE_STYLES.find((s) => s.id === "3d")!.hint);
    const scena = SCENE_RENDER_3D[0].testo.it;
    assert.equal(costruisciPromptBanco(scena, "base"), buildImagePrompt(scena, "3d"));
  });

  it("la subordinazione toglie SOLO dal suggerimento, e solo quando il testo ha già deciso", () => {
    const conLuce = costruisciPromptBanco("un faro su una scogliera al tramonto", "proposta");
    assert.ok(conLuce.startsWith("un faro su una scogliera al tramonto"));
    assert.ok(!/illumination/.test(conLuce), conLuce);
    // Controllo positivo: senza la luce nel testo, il pezzo resta.
    assert.match(costruisciPromptBanco("un faro su una scogliera", "proposta"), /soft global illumination/);
  });

  it("funziona uguale in inglese: è lo stesso esperimento, non due", () => {
    assert.ok(!/illumination/.test(costruisciPromptBanco("a lighthouse on a cliff at sunset", "proposta")));
    assert.match(costruisciPromptBanco("a lighthouse on a cliff", "proposta"), /soft global illumination/);
  });

  it("la proposta non nomina nessun luogo: sarebbe scegliere al posto di chi scrive", () => {
    const luoghi = ["studio", "background", "table", "room", "sky", "city", "beach"];
    const dentro = luoghi.filter((p) => new RegExp(`\\b${p}\\b`).test(SUGGERIMENTO_PROPOSTO_3D));
    assert.deepEqual(dentro, []);
    // Controllo positivo: lo stesso metro trova «studio» nel suggerimento di oggi.
    assert.deepEqual(
      luoghi.filter((p) => new RegExp(`\\b${p}\\b`).test(SUGGERIMENTO_BASE_3D)),
      ["studio"],
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. L'IMPRONTA DEGLI ASSI VEDE TUTTO QUELLO CHE DEVE VEDERE.
// ─────────────────────────────────────────────────────────────────────────────
describe("3 · l'impronta cambia su ognuno degli assi", () => {
  it("il banco non è cambiato senza dichiararlo", () => {
    assert.equal(
      improntaAssi(assiPilota()),
      IMPRONTA_PILOTA,
      "assi cambiati: alza BANCO_VERSIONE e aggiorna IMPRONTA_PILOTA",
    );
  });

  it("…e sa dire di no: dodici copie guaste danno dodici impronte diverse", () => {
    const base = improntaAssi(assiPilota());
    const casi: ReadonlyArray<readonly [string, AssiCorsa]> = [
      ["insidia", { ...assiPilota(), scene: guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { insidia: "un'altra insidia, lunga abbastanza" }) }],
      ["ancore", { ...assiPilota(), scene: guasta<ScenaBanco>(SCENE_RENDER_3D, 1, { ancore: ["una sola ancora"] }) }],
      ["testo italiano", { ...assiPilota(), scene: guasta<ScenaBanco>(SCENE_RENDER_3D, 2, { testo: { it: "un altro testo italiano", en: SCENE_RENDER_3D[2].testo.en } }) }],
      ["testo inglese", { ...assiPilota(), scene: guasta<ScenaBanco>(SCENE_RENDER_3D, 3, { testo: { it: SCENE_RENDER_3D[3].testo.it, en: "another english text" } }) }],
      ["proporzione", { ...assiPilota(), scene: guasta<ScenaBanco>(SCENE_RENDER_3D, 4, { ratio: "cartolina" }) }],
      ["domanda di un criterio", { ...assiPilota(), criteri: guasta<CriterioBanco>(CRITERI_RENDER_3D, 0, { domanda: "Un'altra domanda?" }) }],
      ["giudice di un criterio", { ...assiPilota(), criteri: guasta<CriterioBanco>(CRITERI_RENDER_3D, 1, { giudice: "macchina" }) }],
      ["semi", { ...assiPilota(), semi: SEMI_BANCO }],
      ["lingue", { ...assiPilota(), lingue: ["it", "en"] }],
      ["testo di una variante", { ...assiPilota(), varianti: guasta(VARIANTI, 1, { testo: "3d render" }) }],
      ["versione", { ...assiPilota(), versione: "2.0.0" }],
      ["ricetta", { ...assiPilota(), ricetta: ricettaInRiga(SPACE, 8) }],
    ];
    for (const [nome, assi] of casi) {
      assert.notEqual(improntaAssi(assi), base, `cambiando «${nome}» l'impronta è rimasta uguale`);
    }
  });

  it("l'impronta è stabile e discrimina (controllo del conto stesso)", () => {
    assert.equal(impronta("una teiera"), impronta("una teiera"));
    assert.notEqual(impronta("una teiera"), impronta("una teiera blu"));
    assert.notEqual(impronta(""), impronta(" "));
  });

  it("la ricetta dentro l'impronta è derivata dal contratto canonico", () => {
    assert.equal(assiPilota().ricetta, ricettaInRiga());
    // …e il contratto è quello vero, non una copia nostra.
    assert.ok(assiPilota().ricetta.startsWith(`${SPACE.id}|${SPACE.modello}|`));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. LE VALIDAZIONI DEI DATI RIFIUTANO COPIE GUASTE.
// ─────────────────────────────────────────────────────────────────────────────
describe("4 · scene, semi, criteri e versione si validano", () => {
  it("il banco vero passa tutte le controprove", () => {
    assert.deepEqual(validaAssi(assiPilota()), []);
  });

  it("sette scene guaste vengono rifiutate, una per difetto", () => {
    const casi: ReadonlyArray<readonly [string, ScenaBanco[]]> = [
      ["inglese mancante", guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { testo: { it: SCENE_RENDER_3D[0].testo.it, en: "" } })],
      ["inglese uguale all'italiano", guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { testo: { it: SCENE_RENDER_3D[0].testo.it, en: SCENE_RENDER_3D[0].testo.it } })],
      ["proporzione inventata", guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { ratio: "panoramico" as ScenaBanco["ratio"] })],
      ["una sola ancora", guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { ancore: ["la teiera"] })],
      ["insidia assente", guasta<ScenaBanco>(SCENE_RENDER_3D, 0, { insidia: "boh" })],
      ["identificativo ripetuto", guasta<ScenaBanco>(SCENE_RENDER_3D, 1, { id: SCENE_RENDER_3D[0].id })],
      [
        "una scena che chiede una scritta dentro l'immagine",
        guasta<ScenaBanco>(SCENE_RENDER_3D, 0, {
          testo: {
            it: "una locandina con la scritta Buon compleanno in alto",
            en: "a poster with big lettering on top",
          },
        }),
      ],
    ];
    for (const [nome, scene] of casi) {
      assert.ok(validaScene(scene).length > 0, `«${nome}» è passata`);
    }
    assert.deepEqual(validaScene(SCENE_RENDER_3D), []);
  });

  it("i semi guasti vengono rifiutati", () => {
    assert.deepEqual(validaSemi(SEMI_BANCO), []);
    assert.deepEqual(validaSemi(SEMI_PILOTA), []);
    assert.ok(validaSemi([]).length > 0);
    assert.ok(validaSemi([7, 7]).length > 0);
    assert.ok(validaSemi([-1]).length > 0);
    assert.ok(validaSemi([1.5]).length > 0);
  });

  it("i criteri guasti vengono rifiutati", () => {
    assert.deepEqual(validaCriteri(CRITERI_RENDER_3D), []);
    assert.ok(validaCriteri(CRITERI_RENDER_3D.slice(1)).length > 0, "un criterio mancante è passato");
    assert.ok(
      validaCriteri(guasta<CriterioBanco>(CRITERI_RENDER_3D, 0, { giudice: "macchina" })).length > 0,
      "un secondo giudizio automatico è passato",
    );
    assert.ok(
      validaCriteri(guasta<CriterioBanco>(CRITERI_RENDER_3D, 0, { domanda: "Guarda la geometria." })).length > 0,
      "un criterio che non è una domanda è passato",
    );
  });

  it("la versione è semantica, e una non semantica viene rifiutata", () => {
    assert.deepEqual(validaVersione(BANCO_VERSIONE), []);
    assert.ok(validaVersione("1").length > 0);
    assert.ok(validaVersione("1.0").length > 0);
    assert.ok(validaVersione("uno").length > 0);
  });

  it("l'italiano è obbligatorio: una corsa di solo inglese viene rifiutata", () => {
    assert.equal(LINGUA_OBBLIGATORIA, "it");
    assert.ok(validaAssi({ ...assiPilota(), lingue: ["en"] }).length > 0);
    assert.deepEqual(validaAssi({ ...assiPilota(), lingue: ["it", "en"] }), []);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. LA CORSA È VERDE SOLO SE HA PRODOTTO E MISURATO TUTTO.
// ─────────────────────────────────────────────────────────────────────────────
describe("5 · l'esito di una corsa", () => {
  // ⚠️ Revisioni lette: qui si prova la **completezza**, e senza di loro ogni
  // corsa porterebbe anche il motivo della baseline mancante — un rumore che
  // renderebbe illeggibili le asserzioni di questo blocco. La baseline ha il suo.
  const assi = assiCorsa({
    scene: SCENE_RENDER_3D.slice(0, 1),
    semi: [110_001],
    provenienza: {
      ...PROVENIENZA_RIFERIMENTO,
      modelloSha: "a".repeat(40),
      spazioSha: "b".repeat(40),
    },
  });
  const attese = immaginiAttese(assi);
  const sana = (): RigaCorsa[] =>
    attese.map((c) => ({
      ...c,
      file: `${c.scena}-${c.variante}.webp`,
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: true,
      errore: null,
    }));

  it("due varianti per una scena e un seme fanno due immagini attese", () => {
    assert.equal(attese.length, 2);
  });

  it("tutto a posto: completa, uscita 0", () => {
    const esito = esitoDaManifesto({ righe: sana(), assi });
    assert.equal(esito.completa, true);
    assert.equal(esito.codice, 0);
    assert.deepEqual(esito.motivi, []);
  });

  it("una immagine mancante rende la corsa ROSSA e non completa", () => {
    const esito = esitoDaManifesto({ righe: sana().slice(0, 1), assi });
    assert.equal(esito.completa, false);
    assert.equal(esito.codice, 1);
    assert.equal(esito.motivi.length, 1);
  });

  it("una immagine non misurabile rende la corsa ROSSA", () => {
    const righe = sana();
    righe[0] = { ...righe[0], ricevute: null, misura: null };
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.codice, 1);
    assert.match(esito.motivi.join(" "), /non misurabile/);
  });

  it("⚠️ una proporzione sbagliata rende la corsa ROSSA (prima passava)", () => {
    const righe = sana();
    // ⚠️ Non basta l'etichetta: le dimensioni devono essere davvero diverse da
    // quelle che la scena chiede (quadrato 1024×1024), altrimenti il ricalcolo
    // direbbe «esatta» e avrebbe ragione lui.
    righe[1] = { ...righe[1], ricevute: { width: 1216, height: 688 }, misura: "forma-diversa" };
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.completa, false);
    assert.equal(esito.codice, 1);
    assert.match(esito.motivi.join(" "), /forma diversa/);
  });

  it("una riga che nessuno aveva chiesto è un difetto, non un di più", () => {
    const righe = [...sana(), { ...sana()[0], seme: 999 }];
    assert.equal(esitoDaManifesto({ righe, assi }).codice, 1);
  });

  it("`--consenti-parziale` lascia passare, ma la corsa resta NON completa", () => {
    const esito = esitoDaManifesto({ righe: sana().slice(0, 1), assi, consentiParziale: true });
    assert.equal(esito.codice, 0);
    assert.equal(esito.completa, false);
    assert.ok(esito.motivi.length > 0);
  });

  it("la corsa a secco non è mai completa", () => {
    const esito = esitoDaManifesto({ righe: [], assi, secco: true });
    assert.equal(esito.completa, false);
    assert.equal(esito.codice, 0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. LE CORSE FINISCONO DOVE GIT LE VUOLE.
// ─────────────────────────────────────────────────────────────────────────────
describe("6 · dove finisce una corsa, e che cosa entra nel repository", () => {
  it("secco e parziale in cartelle ignorate, completa in una committabile", () => {
    assert.equal(destinazioneCorsa({ secco: true, completa: false }), "banco/secco");
    assert.equal(destinazioneCorsa({ secco: false, completa: false }), "banco/parziali");
    assert.equal(destinazioneCorsa({ secco: false, completa: true }), "banco/corse");
  });

  it("e `.gitignore` copre davvero quelle cartelle e le immagini", () => {
    // ⚠️ Si guardano le REGOLE, non il testo del file. Alla prima stesura
    // questo controllo leggeva tutto `.gitignore` con un `includes`, e il mio
    // stesso commento — che nomina `banco/corse/` per spiegare perché NON è
    // ignorata — lo faceva fallire. Un file di configurazione si legge come
    // configurazione: le righe che cominciano per `#` non sono regole.
    const regole = leggi(".gitignore")
      .split("\n")
      .map((riga) => riga.trim())
      .filter((riga) => riga.length > 0 && !riga.startsWith("#"));
    for (const attesa of ["banco/secco/", "banco/parziali/", "banco/**/*.webp", "banco/**/revisione.html"]) {
      assert.ok(regole.includes(attesa), `manca da .gitignore: ${attesa}`);
    }
    // Controllo positivo: lo stesso metro dice di no a una regola che non c'è
    // — e che non deve esserci, perché le corse complete si committano.
    assert.ok(!regole.includes("banco/corse/"), "le corse complete non devono essere ignorate");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. IL VERDETTO: UNA CELLA PER IMMAGINE E PER CRITERIO.
// ─────────────────────────────────────────────────────────────────────────────
describe("7 · il verdetto umano si legge in modo rigido", () => {
  const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 2), semi: [110_001] });
  const attese = celleAttese(assi);
  const compilato = (verdetto: "si" | "no" = "si"): CellaVerdetto[] =>
    attese.map((c) => ({ ...c, verdetto }));

  it("il conto delle celle è scene × lingue × varianti × semi × criteri", () => {
    assert.equal(attese.length, 2 * 1 * 2 * 1 * CRITERI_RENDER_3D.length);
    assert.equal(celleDaCompilare(attese).length, 2 * 1 * 2 * 1 * CRITERI_UMANI.length);
  });

  it("un file sano si rilegge identico", () => {
    const lettura = leggiVerdetto(serializzaVerdetto(compilato()), attese);
    assert.deepEqual(lettura.errori, []);
    assert.equal(lettura.ok, true);
    assert.equal(lettura.celle.length, attese.length);
  });

  it("…e sette file guasti vengono rifiutati", () => {
    const sano = serializzaVerdetto(compilato());
    const righe = sano.split("\n").filter((r) => r.length > 0);
    const casi: ReadonlyArray<readonly [string, string]> = [
      ["intestazione cambiata", ["scena,lingua,variante,seme,criterio,verdetto", ...righe.slice(1)].join("\n")],
      ["una riga in meno", righe.slice(0, -1).join("\n")],
      ["una riga in più", [...righe, righe[1]].join("\n")],
      ["due righe scambiate", [righe[0], righe[2], righe[1], ...righe.slice(3)].join("\n")],
      ["un verdetto inventato", sano.replace(",si,", ",forse,")],
      ["una virgola dentro la nota", `${righe[0]}\n${righe[1]},con virgola\n${righe.slice(2).join("\n")}`],
      ["il file vuoto", ""],
    ];
    for (const [nome, testo] of casi) {
      assert.equal(leggiVerdetto(testo, attese).ok, false, `«${nome}» è passato`);
    }
  });

  it("un verdetto NON compilato non è un «sì»", () => {
    const meta = attese.map((c, i) => ({ ...c, verdetto: (i % 2 === 0 ? "si" : "") as "si" | "" }));
    const lettura = leggiVerdetto(serializzaVerdetto(meta), attese);
    // Il file è formalmente valido…
    assert.equal(lettura.ok, true);
    // …ma restano celle da guardare, e il confronto se ne accorgerà.
    assert.ok(celleDaCompilare(lettura.celle).length > 0);
  });

  it("l'intestazione è una sola, scritta in un posto solo", () => {
    assert.equal(INTESTAZIONE_VERDETTO.split(",").length, 8);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. IL CONFRONTO FRA DUE CORSE.
// ─────────────────────────────────────────────────────────────────────────────
describe("8 · il confronto rifiuta quello che non si può confrontare", () => {
  const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
  const attese = celleAttese(assi);
  const corsa = (
    nome: string,
    verdetti: "si" | "no",
    extra: Partial<CorsaDaConfrontare> = {},
  ): CorsaDaConfrontare => ({
    nome,
    versioneBanco: BANCO_VERSIONE,
    improntaAssi: improntaAssi(assi),
    assi,
    completa: true,
    baseline: true,
    verdetto: verdettoCanonico(
      { versioneBanco: BANCO_VERSIONE, improntaAssi: improntaAssi(assi), completa: true },
      attese.map((c) => ({ ...c, verdetto: verdetti })),
    ),
    ...extra,
  });

  it("due corse identiche e promosse: nessuna regressione", () => {
    const esito = confrontaCorse(corsa("prima", "si"), corsa("dopo", "si"));
    assert.equal(esito.ok, true);
    assert.deepEqual(esito.regressioni, []);
    assert.equal(esito.confrontate, attese.length);
  });

  it("⚠️ un criterio che passa da sì a no fa FALLIRE il confronto", () => {
    const esito = confrontaCorse(corsa("prima", "si"), corsa("dopo", "no"));
    assert.equal(esito.ok, false);
    assert.equal(esito.regressioni.length, attese.length);
  });

  it("da no a sì è una miglioria, non una regressione", () => {
    const esito = confrontaCorse(corsa("prima", "no"), corsa("dopo", "si"));
    assert.equal(esito.ok, true);
    assert.equal(esito.migliorie.length, attese.length);
  });

  it("assi diversi: si rifiuta invece di stimare", () => {
    const esito = confrontaCorse(corsa("prima", "si"), corsa("dopo", "si", { improntaAssi: "deadbeef" }));
    assert.equal(esito.ok, false);
    assert.match(esito.errori.join(" "), /assi diversi/);
  });

  it("una corsa non completa non può fare né da baseline né da confronto", () => {
    assert.equal(confrontaCorse(corsa("prima", "si", { completa: false }), corsa("dopo", "si")).ok, false);
    assert.equal(confrontaCorse(corsa("prima", "si"), corsa("dopo", "si", { completa: false })).ok, false);
  });

  it("un verdetto mancante o con celle vuote non si confronta", () => {
    assert.equal(confrontaCorse(corsa("prima", "si", { verdetto: null }), corsa("dopo", "si")).ok, false);
    const meta = verdettoCanonico(
      { versioneBanco: BANCO_VERSIONE, improntaAssi: improntaAssi(assi), completa: true },
      attese.map((c, i) => ({ ...c, verdetto: (i === 0 ? "" : "si") as "" | "si" })),
    );
    const esito = confrontaCorse(corsa("prima", "si"), corsa("dopo", "si", { verdetto: meta }));
    assert.equal(esito.ok, false);
    assert.match(esito.errori.join(" "), /non compilato/);
  });

  it("base contro proposta si legge come una tabella, non come un cancello", () => {
    const celle = attese.map((c) => ({
      ...c,
      verdetto: (c.variante === "proposta" ? "si" : "no") as "si" | "no",
    }));
    const tabella = confrontoVarianti(celle, CRITERI_RENDER_3D);
    assert.equal(tabella.length, CRITERI_RENDER_3D.length);
    for (const riga of tabella) {
      assert.equal(riga.base, 0);
      assert.equal(riga.proposta, 1);
      assert.equal(riga.totale, 1);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. IL BANCO È ISOLATO, E LO DICHIARA.
//
// ⚠️ Qui prima si provava che la rotta di produzione importasse la ricetta del
// banco. Era vero finché banco e rotta stavano sullo stesso commit; dal momento
// in cui la produzione è andata avanti (voce 106: fornitore nominato, misura
// nella sua lingua) quella prova sarebbe diventata una **bugia verde**. Adesso
// si prova il contrario: che il banco dica di essere una copia, da dove viene, e
// che **non** si sia infilato dentro la produzione.
// ─────────────────────────────────────────────────────────────────────────────
describe("9 · il banco è isolato e la copia è dichiarata", () => {
  const ROTTA = "src/app/api/[[...route]]/ai.ts";

  it("la dichiarazione di isolamento è completa", () => {
    assert.deepEqual(validaIsolamento(ISOLAMENTO), []);
    assert.equal(ISOLAMENTO.natura, "contratto-canonico");
    assert.notEqual(ISOLAMENTO.baseCommit, ISOLAMENTO.contrattoDa);
    // ⚠️ Il duplicato canonico è nominato, e le istruzioni di trapianto dicono
    // di ometterlo: è l'unico modo perché chi trapianta non se lo porti dietro
    // sovrascrivendo il file vero del main.
    assert.equal(ISOLAMENTO.duplicatoDaOmettere, "src/lib/fornitori-immagine.ts");
    assert.match(ISOLAMENTO.comeSiIntegra, /OMETTENDO src\/lib\/fornitori-immagine\.ts/);
  });

  it("…e quattro dichiarazioni guaste vengono rifiutate", () => {
    // ⚠️ Il tipo è quello che accetta la guardia, non `typeof ISOLAMENTO`:
    // quello è `as const`, quindi ogni campo è il proprio letterale e una copia
    // guasta non compilerebbe — cioè non si potrebbe provare che viene rifiutata.
    type Dichiarazione = Parameters<typeof validaIsolamento>[0];
    const sana: Dichiarazione = { ...ISOLAMENTO };
    const casi: ReadonlyArray<readonly [string, Dichiarazione]> = [
      ["natura inventata", { ...sana, natura: "ufficiale" }],
      ["commit troncato", { ...sana, baseCommit: "9503c27" }],
      ["base uguale al contratto", { ...sana, contrattoDa: sana.baseCommit }],
      ["non dice da dove viene il contratto", { ...sana, comeSiIntegra: "poi si vede" }],
      ["non nomina il duplicato da omettere", { ...sana, duplicatoDaOmettere: "" }],
      [
        "nomina il duplicato ma non dice di ometterlo",
        { ...sana, comeSiIntegra: "importare SPACE da @/lib/fornitori-immagine e via" },
      ],
    ];
    for (const [nome, dichiarazione] of casi) {
      assert.ok(validaIsolamento(dichiarazione).length > 0, `«${nome}» è passata`);
    }
  });

  it("⚠️ la rotta di produzione NON importa niente del banco", () => {
    // È il verso giusto del controllo: il banco può leggere quello che vuole,
    // ma non deve comparire dentro la produzione — e soprattutto non deve
    // sovrascriverla con la ricetta vecchia da cui è nato.
    const rotta = leggi(ROTTA);
    for (const nostro of ["banco-render-3d", "ricetta-immagini", "STRADA_BANCO"]) {
      assert.ok(!rotta.includes(nostro), `la rotta nomina «${nostro}»`);
    }
  });

  it("il banco si dichiara per quello che è: una variante seeded, non la rotta", () => {
    assert.equal(NATURA_BANCO, "variante-seeded");
    assert.ok(DIFFERENZE_CON_LA_PRODUZIONE.length >= 4);
    for (const differenza of DIFFERENZE_CON_LA_PRODUZIONE) {
      assert.ok(differenza.cosa.length > 20, differenza.cosa);
      assert.ok(differenza.perche.length > 20, differenza.perche);
    }
    assert.match(DIFFERENZE_CON_LA_PRODUZIONE[0].cosa, /seme/);
  });

  it("la strada del fornitore è rifiutata finché la ricetta è una copia", () => {
    // Manderebbe width/height generici, cioè la richiesta che la voce 106 ha
    // smesso di fare: misurarla vorrebbe dire misurare un prodotto che non c'è più.
    const conFornitore: AssiCorsa = {
      ...assiPilota(),
      provenienza: { ...PROVENIENZA_RIFERIMENTO, strada: "fornitore", provider: "hf-inference" },
    };
    const errori = validaAssi(conFornitore);
    assert.ok(errori.length > 0);
    assert.match(errori.join(" "), /strada del fornitore/);
    assert.deepEqual(validaAssi(assiPilota()), []);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. I NUMERI DELLA REVISIONE UMANA, DETTI PRIMA.
// ─────────────────────────────────────────────────────────────────────────────
describe("10 · quanto costa una corsa, in immagini e in decisioni umane", () => {
  const conto = (lingue: 1 | 2, semi: number) => {
    const assi = assiCorsa({
      lingue: lingue === 2 ? ["it", "en"] : ["it"],
      semi: SEMI_BANCO.slice(0, semi),
    });
    return {
      immagini: immaginiAttese(assi).length,
      decisioni: celleDaCompilare(celleAttese(assi)).length,
    };
  };

  it("il pilota obbligatorio: 20 immagini, 120 decisioni umane", () => {
    assert.deepEqual(conto(1, 1), { immagini: 20, decisioni: 120 });
  });

  it("la corsa italiana a tre semi: 60 immagini, 360 decisioni umane", () => {
    assert.deepEqual(conto(1, 3), { immagini: 60, decisioni: 360 });
  });

  it("⚠️ italiano + inglese a tre semi: 120 immagini e 720 decisioni umane", () => {
    // Il numero va detto prima e non dopo: non sono «120 giudizi», sono 120
    // immagini moltiplicate per i sei criteri che guarda una persona.
    assert.deepEqual(conto(2, 3), { immagini: 120, decisioni: 720 });
    assert.equal(CRITERI_UMANI.length, 6);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. P0 · IL TOKEN NON ESCE DALL'ORIGINE DELLA RICETTA.
//
// ⚠️ Il difetto vero, trovato dalla controrevisione: l'indirizzo del file
// arriva **dentro la risposta dello Space**, e il banco ci faceva un `fetch`
// con `Authorization: Bearer <HF_TOKEN>`. Bastava una risposta manomessa per
// spedire il token a chiunque.
// ─────────────────────────────────────────────────────────────────────────────
describe("11 · il token non esce dall'origine della ricetta", () => {
  const SPAZIO = STRADA_BANCO.base;

  it("stessa origine esatta: si scarica e ci si identifica", () => {
    const esito = indirizzoFileSpazio(
      { url: `${SPAZIO}/gradio_api/file=/tmp/gradio/abc/image.webp` },
      SPAZIO,
    );
    assert.ok(esito.url);
    assert.equal(esito.conToken, true);
  });

  it("…e nove indirizzi ostili vengono TUTTI rifiutati, senza token", () => {
    const casi: ReadonlyArray<readonly [string, unknown]> = [
      ["origine estranea", { url: "https://evil.example/gradio_api/file=/x.webp" }],
      ["credenziali nell'indirizzo", { url: `https://tizio:caio@black-forest-labs-flux-1-schnell.hf.space/gradio_api/file=/x.webp` }],
      ["host che finisce come il nostro", { url: "https://evil.black-forest-labs-flux-1-schnell.hf.space/gradio_api/file=/x.webp" }],
      ["host che comincia come il nostro", { url: "https://black-forest-labs-flux-1-schnell.hf.space.evil.example/gradio_api/file=/x.webp" }],
      ["http invece di https", { url: "http://black-forest-labs-flux-1-schnell.hf.space/gradio_api/file=/x.webp" }],
      ["porta diversa", { url: "https://black-forest-labs-flux-1-schnell.hf.space:8443/gradio_api/file=/x.webp" }],
      ["schema che non è web", { url: "file:///etc/passwd" }],
      ["percorso fuori dall'API", { url: `${SPAZIO}/settings/tokens` }],
      ["né url né percorso", {}],
    ];
    for (const [nome, file] of casi) {
      const esito = indirizzoFileSpazio(file as { url?: unknown }, SPAZIO);
      assert.equal(esito.url, null, `«${nome}» è stato accettato`);
      assert.equal(esito.conToken, false, `«${nome}» avrebbe ricevuto il token`);
      assert.ok(esito.motivo.length > 10, `«${nome}» non dice perché`);
    }
  });

  it("il percorso si codifica pezzo per pezzo, e non può spostare l'host", () => {
    // Un percorso con uno spazio e un punto interrogativo: deve restare dentro
    // il percorso, non diventare una query o un altro indirizzo.
    const conSpazio = indirizzoFileSpazio({ path: "/tmp/gradio/una cartella/img?x=1.webp" }, SPAZIO);
    assert.ok(conSpazio.url);
    assert.ok(!conSpazio.url!.includes(" "));
    assert.equal(new URL(conSpazio.url!).origin, new URL(SPAZIO).origin);
    assert.equal(new URL(conSpazio.url!).search, "");

    // Un percorso che prova a diventare un altro host resta un percorso.
    const finto = indirizzoFileSpazio({ path: "//evil.example/x.webp" }, SPAZIO);
    assert.ok(finto.url === null || new URL(finto.url).origin === new URL(SPAZIO).origin);
  });

  it("le opzioni dello scarico: niente Authorization fuori origine, e nessun redirect", () => {
    const dentro = opzioniScarico(true, "hf_finto");
    assert.equal(dentro.headers.Authorization, "Bearer hf_finto");
    assert.equal(dentro.redirect, "error");

    const fuori = opzioniScarico(false, "hf_finto");
    assert.deepEqual(fuori.headers, {});
    assert.equal(fuori.redirect, "error");

    // E senza token non si inventa un'intestazione vuota.
    assert.deepEqual(opzioniScarico(true, undefined).headers, {});
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. UNA CORSA, UNA STRADA SOLA — e sta negli assi.
// ─────────────────────────────────────────────────────────────────────────────
describe("12 · provenienza, strada e revisioni entrano negli assi", () => {
  it("cambiando strada, provider o revisione, l'impronta cambia", () => {
    const base = improntaAssi(assiPilota());
    const casi: ReadonlyArray<readonly [string, AssiCorsa]> = [
      ["strada", { ...assiPilota(), provenienza: { ...PROVENIENZA_RIFERIMENTO, strada: "fornitore" } }],
      ["provider", { ...assiPilota(), provenienza: { ...PROVENIENZA_RIFERIMENTO, provider: "altro" } }],
      ["revisione del modello", { ...assiPilota(), provenienza: { ...PROVENIENZA_RIFERIMENTO, modelloSha: "abc123" } }],
      ["revisione dello Space", { ...assiPilota(), provenienza: { ...PROVENIENZA_RIFERIMENTO, spazioSha: "def456" } }],
    ];
    for (const [nome, assi] of casi) {
      assert.notEqual(improntaAssi(assi), base, `cambiando «${nome}» l'impronta è rimasta uguale`);
    }
  });

  it("una corsa senza semi confermati è completa ma NON è una baseline", () => {
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const attese = immaginiAttese(assi);
    const righe: RigaCorsa[] = attese.map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: null, // il fornitore ufficiale non lo restituisce
      errore: null,
    }));
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.completa, true);
    assert.equal(esito.baseline, false);
    assert.match(esito.motivi.join(" "), /baseline/);
  });

  it("un seme DIVERSO da quello chiesto toglie la baseline", () => {
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const attese = immaginiAttese(assi);
    const righe: RigaCorsa[] = attese.map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: false,
      errore: null,
    }));
    assert.equal(esitoDaManifesto({ righe, assi }).baseline, false);
  });

  it("il confronto rifiuta una corsa che non è baseline", () => {
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const celle = celleAttese(assi).map((c) => ({ ...c, verdetto: "si" as const }));
    const corsa = (baseline: boolean): CorsaDaConfrontare => ({
      nome: baseline ? "buona" : "senza-semi",
      versioneBanco: BANCO_VERSIONE,
      improntaAssi: improntaAssi(assi),
      assi,
      completa: true,
      baseline,
      verdetto: verdettoCanonico(
        { versioneBanco: BANCO_VERSIONE, improntaAssi: improntaAssi(assi), completa: true },
        celle,
      ),
    });
    assert.equal(confrontaCorse(corsa(true), corsa(true)).ok, true);
    assert.equal(confrontaCorse(corsa(false), corsa(true)).ok, false);
    assert.match(confrontaCorse(corsa(false), corsa(true)).errori.join(" "), /baseline/);
  });

  it("un manifesto con l'impronta che non corrisponde ai suoi assi viene rifiutato", () => {
    // È il caso del file modificato a mano: gli assi dicono una cosa, l'impronta
    // scritta accanto ne dice un'altra. Prima nessuno le confrontava fra loro.
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const celle = celleAttese(assi).map((c) => ({ ...c, verdetto: "si" as const }));
    const buona: CorsaDaConfrontare = {
      nome: "buona",
      versioneBanco: BANCO_VERSIONE,
      improntaAssi: improntaAssi(assi),
      assi,
      completa: true,
      baseline: true,
      verdetto: verdettoCanonico(
        { versioneBanco: BANCO_VERSIONE, improntaAssi: improntaAssi(assi), completa: true },
        celle,
      ),
    };
    const manomessa: CorsaDaConfrontare = {
      ...buona,
      nome: "manomessa",
      // stessa impronta dichiarata, ma assi diversi da quelli che la producono
      assi: { ...assi, semi: [999] },
    };
    const esito = confrontaCorse(buona, manomessa);
    assert.equal(esito.ok, false);
    assert.match(esito.errori.join(" "), /non corrisponde/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 13. L'IMPRONTA È CRITTOGRAFICA, E VEDE ANCHE LE ISTRUZIONI AL REVISORE.
// ─────────────────────────────────────────────────────────────────────────────
describe("13 · impronta SHA-256", () => {
  it("è un SHA-256 esadecimale intero, non un numero a 32 bit", () => {
    const valore = impronta("qualcosa");
    assert.match(valore, /^[0-9a-f]{64}$/);
    assert.equal(IMPRONTA_PILOTA.length, 64);
  });

  it("cambia se cambia il TITOLO o il COME-SI-GUARDA di un criterio", () => {
    // Sono le parole che una persona legge prima di rispondere sì o no: due
    // corse giudicate con istruzioni diverse non sono confrontabili.
    const base = improntaAssi(assiPilota());
    const conTitolo = {
      ...assiPilota(),
      criteri: guasta<CriterioBanco>(CRITERI_RENDER_3D, 0, { titolo: "Geometrie" }),
    };
    const conComeSiGuarda = {
      ...assiPilota(),
      criteri: guasta<CriterioBanco>(CRITERI_RENDER_3D, 0, {
        comeSiGuarda: "Si guarda con più attenzione di prima, e si conta fino a dieci.",
      }),
    };
    assert.notEqual(improntaAssi(conTitolo), base);
    assert.notEqual(improntaAssi(conComeSiGuarda), base);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 14. LE CARTELLE NON SI SOVRASCRIVONO.
// ─────────────────────────────────────────────────────────────────────────────
describe("14 · il nome della cartella arriva ai millisecondi", () => {
  it("due istanti a un millisecondo di distanza danno due nomi diversi", () => {
    const a = nomeCartella("2026-08-14T01:23:45.678Z");
    const b = nomeCartella("2026-08-14T01:23:45.679Z");
    assert.notEqual(a, b);
    assert.match(a, /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}-\d{3}$/);
  });

  it("⚠️ al minuto sarebbero state la stessa cartella (il difetto di prima)", () => {
    const alMinuto = (iso: string) => iso.slice(0, 16).replace(/[:T]/g, "-");
    assert.equal(alMinuto("2026-08-14T01:23:45.678Z"), alMinuto("2026-08-14T01:23:59.999Z"));
    assert.notEqual(
      nomeCartella("2026-08-14T01:23:45.678Z"),
      nomeCartella("2026-08-14T01:23:59.999Z"),
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 15. DUPLICATI, GIUDICI INVENTATI, CRITERI IN PIÙ.
// ─────────────────────────────────────────────────────────────────────────────
describe("15 · l'esito e il lettore rifiutano le forme storte", () => {
  const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
  const attese = immaginiAttese(assi);
  const riga = (c: (typeof attese)[number]): RigaCorsa => ({
    ...c,
    file: "x.webp",
    ricevute: { width: 1024, height: 1024 },
    misura: "esatta" as const,
    semeConfermato: true,
    errore: null,
  });

  it("due righe per la stessa casella sono un difetto, non un di più", () => {
    const righe = [...attese.map(riga), riga(attese[0])];
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.completa, false);
    assert.match(esito.motivi.join(" "), /righe per la stessa casella/);
  });

  it("un giudice inventato fa cadere il verdetto", () => {
    const celle = celleAttese(assi).map((c) => ({ ...c, verdetto: "si" as const }));
    const sano = serializzaVerdetto(celle);
    const storto = sano.replace(",persona,", ",robot,");
    assert.equal(leggiVerdetto(sano, celleAttese(assi)).ok, true);
    const esito = leggiVerdetto(storto, celleAttese(assi));
    assert.equal(esito.ok, false);
    assert.match(esito.errori.join(" "), /giudice/);
  });

  it("un criterio in più o ripetuto viene rifiutato", () => {
    const extra = [...CRITERI_RENDER_3D, { ...CRITERI_RENDER_3D[0], id: "bellezza" }];
    assert.ok(validaCriteri(extra).length > 0, "un criterio non previsto è passato");
    const doppio = [...CRITERI_RENDER_3D, CRITERI_RENDER_3D[0]];
    assert.ok(validaCriteri(doppio).length > 0, "un criterio ripetuto è passato");
    assert.deepEqual(validaCriteri(CRITERI_RENDER_3D), []);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 16. L'ESITO SI CALCOLA QUANDO SI SCRIVE, NON QUANDO SI RILEGGE.
//
// ⚠️ Il difetto: la corsa calcolava completezza e baseline dalle sole righe, e
// una corsa **senza revisioni lette** finiva scritta `baseline: true`, spostata
// in `banco/corse/` e stampata come buona. La smentita arrivava — forse — a chi
// la rileggeva mesi dopo.
// ─────────────────────────────────────────────────────────────────────────────
describe("16 · completezza e baseline escono dagli stessi dati del manifesto", () => {
  const conRevisioni = (assi: AssiCorsa): AssiCorsa => ({
    ...assi,
    provenienza: {
      ...PROVENIENZA_RIFERIMENTO,
      modelloSha: "a".repeat(40),
      spazioSha: "b".repeat(40),
    },
  });
  const assiNudi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
  const righeSane = (assi: AssiCorsa): RigaCorsa[] =>
    immaginiAttese(assi).map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: true,
      errore: null,
    }));

  it("con le revisioni lette: completa e baseline", () => {
    const assi = conRevisioni(assiNudi);
    const esito = esitoDaManifesto({ righe: righeSane(assi), assi });
    assert.equal(esito.completa, true);
    assert.equal(esito.baseline, true);
    assert.deepEqual(esito.motivi, []);
  });

  it("⚠️ senza le revisioni: completa sì, baseline NO — e lo dice subito", () => {
    const esito = esitoDaManifesto({ righe: righeSane(assiNudi), assi: assiNudi });
    assert.equal(esito.completa, true);
    assert.equal(esito.baseline, false);
    assert.match(esito.motivi.join(" "), /revisioni/);
  });

  it("--consenti-parziale tocca SOLO l'uscita, non i due giudizi", () => {
    const assi = conRevisioni(assiNudi);
    const meta = righeSane(assi).slice(0, 1);
    const senza = esitoDaManifesto({ righe: meta, assi });
    const con = esitoDaManifesto({ righe: meta, assi, consentiParziale: true });
    assert.equal(senza.codice, 1);
    assert.equal(con.codice, 0);
    assert.equal(senza.completa, con.completa);
    assert.equal(senza.baseline, con.baseline);
    assert.equal(con.completa, false);
    assert.equal(con.baseline, false);
  });

  it("la corsa a secco non è né completa né baseline, con o senza revisioni", () => {
    for (const assi of [assiNudi, conRevisioni(assiNudi)]) {
      const esito = esitoDaManifesto({ righe: [], assi, secco: true });
      assert.equal(esito.completa, false);
      assert.equal(esito.baseline, false);
      assert.equal(esito.codice, 0);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 17. IL CONTRATTO È QUELLO CANONICO, NON UNA COPIA.
// ─────────────────────────────────────────────────────────────────────────────
describe("17 · identità e indirizzo derivano dal contratto dei fornitori", () => {
  it("l'identità della strada è SPACE.id, non una stringa nostra", () => {
    assert.equal(STRADA_BANCO.provider, SPACE.id);
    assert.equal(PROVENIENZA_RIFERIMENTO.provider, SPACE.id);
    // ⚠️ Se qualcuno riscrivesse a mano «hf-space», questa prova cadrebbe: era
    // il nome inventato dalla copia, e non è l'identità che usa la produzione.
    assert.notEqual(SPACE.id, "hf-space");
  });

  it("l'indirizzo di base è costruito dall'host del contratto", () => {
    assert.equal(STRADA_BANCO.base, `https://${SPACE.modello}`);
    assert.equal(new URL(STRADA_BANCO.base).host, SPACE.modello);
  });

  it("la misura si chiede al contratto, e il contratto sa dire di no", () => {
    assert.deepEqual(SPACE.misuraIn({ width: 1216, height: 688 }), { width: 1216, height: 688 });
    // Una misura impossibile: il contratto risponde `null`, e il banco si ferma
    // prima di spendere invece di scoprirlo misurando il file tornato indietro.
    assert.equal(SPACE.misuraIn({ width: 0, height: 688 }), null);
    assert.equal(SPACE.misuraIn({ width: 1216.5, height: 688 }), null);
  });

  it("i passi sono un parametro della corsa, dichiarato", () => {
    assert.equal(PASSI_BANCO, 4);
    assert.ok(ricettaInRiga().endsWith("|4"));
    assert.notEqual(ricettaInRiga(SPACE, 8), ricettaInRiga());
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 18. NEL MANIFESTO NON ENTRA NIENTE CHE ASSOMIGLI A UNA CHIAVE.
//
// ⚠️ Il difetto: il manifesto conservava l'indirizzo **intero** del file, e
// l'indirizzo di uno Space può portarsi dietro una firma nella query. Il
// manifesto è la parte che si committa e che si manda in giro.
// ─────────────────────────────────────────────────────────────────────────────
describe("18 · l'indirizzo scritto nel manifesto è origine + percorso, e basta", () => {
  it("di un indirizzo firmato resta solo origine e percorso", () => {
    const firmato =
      `${STRADA_BANCO.base}/gradio_api/file=/tmp/gradio/abc/img.webp` +
      "?X-Amz-Signature=deadbeefcafe&token=hf_segretissimo&expires=1760000000#frammento";
    const scritto = indirizzoDaRegistrare(firmato);
    assert.equal(scritto, `${STRADA_BANCO.base}/gradio_api/file=/tmp/gradio/abc/img.webp`);
    for (const spia of ["?", "#", "X-Amz-Signature", "token=", "hf_segretissimo", "expires"]) {
      assert.ok(!scritto!.includes(spia), `nel manifesto è finito «${spia}»`);
    }
  });

  it("e di uno con le credenziali dentro non resta la credenziale", () => {
    const conCredenziali = "https://tizio:caio@black-forest-labs-flux-1-schnell.hf.space/gradio_api/file=/x.webp";
    const scritto = indirizzoDaRegistrare(conCredenziali);
    assert.ok(!scritto!.includes("tizio"));
    assert.ok(!scritto!.includes("caio"));
    assert.ok(!scritto!.includes("@"));
  });

  it("un indirizzo illeggibile diventa un buco dichiarato, non una stringa a metà", () => {
    assert.equal(indirizzoDaRegistrare("non un indirizzo"), null);
    assert.equal(indirizzoDaRegistrare(null), null);
    assert.equal(indirizzoDaRegistrare(undefined), null);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 19. L'AIUTO DICE LA VERITÀ: NIENTE OPZIONI FANTASMA.
// ─────────────────────────────────────────────────────────────────────────────
describe("19 · quello che lo strumento promette è quello che accetta", () => {
  it("né lo script né il documento promettono una strada da scegliere", () => {
    const script = leggi("scripts/banco-render-3d.ts");
    const documento = leggi("docs/BANCO-RENDER-3D.md");
    // ⚠️ Si cerca l'opzione **offerta**, non la parola: lo script e il documento
    // parlano eccome della strada, ma per dire che è una sola.
    for (const [dove, testo] of [
      ["lo script", script],
      ["il documento", documento],
    ] as const) {
      assert.ok(!/--strada\s+(spazio|fornitore|<)/.test(testo), `${dove} promette ancora --strada`);
    }
    // E il controllo positivo: la promessa che invece C'È.
    assert.match(script, /--semi/);
    assert.match(documento, /--semi/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 20. LE REVISIONI SI CHIEDONO DOVE STANNO, E SI LEGGONO CON UN FILTRO.
//
// ⚠️ Il difetto: la revisione dello Space si chiedeva a `/runtime`, che esiste
// per dire stato e macchina. Il 13/8 quel campo c'era (misurato); il giorno in
// cui non ci fosse più, `spazioSha` resterebbe `null` e **nessuna corsa vera
// diventerebbe una baseline** — in silenzio, perché un dato mancante non è un
// errore.
// ─────────────────────────────────────────────────────────────────────────────
describe("20 · gli indirizzi delle revisioni e la lettura dello sha", () => {
  it("l'indirizzo della revisione è quello INFO, non quello dello stato", () => {
    assert.equal(
      urlInfoSpazio("black-forest-labs/FLUX.1-schnell"),
      "https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell",
    );
    assert.equal(
      urlInfoModello("black-forest-labs/FLUX.1-schnell"),
      "https://huggingface.co/api/models/black-forest-labs/FLUX.1-schnell",
    );
    // Lo stato resta un indirizzo a parte, e si vede che è un altro.
    assert.equal(
      urlStatoSpazio("black-forest-labs/FLUX.1-schnell"),
      "https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell/runtime",
    );
    assert.notEqual(urlInfoSpazio("x/y"), urlStatoSpazio("x/y"));
  });

  it("il nome valido resta esattamente nel percorso previsto, codificato", () => {
    const url = urlInfoSpazio("un utente/modello strano?x=1");
    // ⚠️ Si guarda il **percorso letto**, non la stringa: è l'unico modo di
    // vedere una normalizzazione, che avviene dopo.
    assert.equal(
      new URL(url).pathname,
      "/api/spaces/un%20utente/modello%20strano%3Fx%3D1",
    );
    assert.equal(new URL(url).search, "");
    // La barra fra proprietario e nome è struttura e non si codifica.
    assert.equal(new URL(url).pathname.split("/").length, 5);
    assert.equal(
      urlInfoSpazio("black-forest-labs/FLUX.1-schnell"),
      "https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell",
    );
  });

  it("⚠️ un nome che prova a risalire SOLLEVA, e non finisce in un indirizzo", () => {
    // La prova di prima era un falso verde: guardava se la stringa conteneva
    // «../». Misurato: `new URL("…/api/spaces/%2E%2E/%2E%2E/evil").pathname` è
    // «/evil», cioè l'indirizzo era già fuori dal recinto mentre la stringa
    // sembrava pulita. Qui il controllo positivo di quel fatto viene prima.
    assert.equal(new URL("https://huggingface.co/api/spaces/%2E%2E/%2E%2E/evil").pathname, "/evil");
    assert.ok(!"https://huggingface.co/api/spaces/%2E%2E/%2E%2E/evil".includes("../"));

    for (const cattivo of ["../../evil", "owner/..", "./repo", "owner/", "/repo", "owner//repo", "a/b/c", "senzabarra", ""]) {
      assert.throws(() => urlInfoSpazio(cattivo), `«${cattivo}» non ha sollevato`);
      assert.throws(() => urlInfoModello(cattivo), `«${cattivo}» non ha sollevato (modello)`);
      assert.throws(() => urlStatoSpazio(cattivo), `«${cattivo}» non ha sollevato (stato)`);
    }
  });

  it("lo sha si legge solo se ha la forma di uno sha", () => {
    assert.equal(shaDaPayload({ sha: "2569ee41266dd6d3a5e84c2a5ea3f4ad6e4ff25e" }), "2569ee41266dd6d3a5e84c2a5ea3f4ad6e4ff25e");
    assert.equal(shaDaPayload({ sha: "2569ee4" }), "2569ee4");
  });

  it("…e quattro risposte guaste danno null, non una finta revisione", () => {
    const casi: ReadonlyArray<readonly [string, unknown]> = [
      ["campo assente", { stage: "RUNNING", hardware: { current: "zero-a10g" } }],
      ["sha non stringa", { sha: 12345 }],
      ["sha che non è esadecimale", { sha: "unknown" }],
      ["payload che non è un oggetto", "2569ee41266dd6d3a5e84c2a5ea3f4ad6e4ff25e"],
    ];
    for (const [nome, payload] of casi) {
      assert.equal(shaDaPayload(payload), null, `«${nome}» è passato per una revisione`);
    }
    assert.equal(shaDaPayload(null), null);
    assert.equal(shaDaPayload(undefined), null);
  });

  it("⚠️ e senza revisione la corsa non diventa baseline: è la conseguenza che conta", () => {
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const righe: RigaCorsa[] = immaginiAttese(assi).map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: true,
      errore: null,
    }));
    // `shaDaPayload` su una risposta senza sha torna null → provenienza null →
    // niente baseline. Le due cose sono la stessa catena, e qui si vede intera.
    assert.equal(shaDaPayload({ stage: "RUNNING" }), null);
    assert.equal(esitoDaManifesto({ righe, assi }).baseline, false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 21. I PIXEL CHIESTI, SÌ O NO — la garanzia della voce 106 dentro il banco.
//
// ⚠️ Il banco misurava con `confrontaProporzioni`, cioè la sola FORMA. Due cose
// che nessuno vuole passavano: «Cartolina 4:3» chiesta 1184 × 896 e ricevuta
// 1024 × 768 (scarto 0,90 %, dentro la tolleranza, ~26 % di pixel in meno) e
// 592 × 448, la metà esatta, con scarto ZERO. Adesso si usa `confrontaMisure`,
// la stessa funzione della rotta.
// ─────────────────────────────────────────────────────────────────────────────
describe("21 · il banco pretende i pixel esatti, non solo la forma", () => {
  const CARTOLINA = { width: 1184, height: 896 };

  it("dimensioni esatte: verde", () => {
    assert.equal(confrontaMisure(CARTOLINA, { width: 1184, height: 896 }).stato, "esatta");
  });

  it("⚠️ rapporto uguale ma metà dimensioni: ROSSO, taglia diversa", () => {
    const esito = confrontaMisure(CARTOLINA, { width: 592, height: 448 });
    assert.equal(esito.stato, "taglia-diversa");
    // La prova che la sola forma non l'avrebbe visto: scarto zero.
    assert.equal(confrontaProporzioni(CARTOLINA, { width: 592, height: 448 }).ok, true);
  });

  it("⚠️ e nemmeno 1024×768, che stava dentro la tolleranza", () => {
    assert.equal(confrontaMisure(CARTOLINA, { width: 1024, height: 768 }).stato, "taglia-diversa");
    assert.equal(confrontaProporzioni(CARTOLINA, { width: 1024, height: 768 }).ok, true);
  });

  it("rapporto diverso: ROSSO, forma diversa", () => {
    assert.equal(confrontaMisure(CARTOLINA, { width: 1024, height: 1024 }).stato, "forma-diversa");
  });

  it("⚠️ un manifesto che DICE «esatta» su 592×448 non passa: si ricalcola dai pixel", () => {
    // L'etichetta non è una misura. Se ci si fidasse di `riga.misura`, la
    // garanzia della voce 106 si aggirerebbe scrivendo una parola nel file.
    const scena = SCENE_RENDER_3D.find((s) => s.ratio === "cartolina")!;
    const assi = assiCorsa({
      scene: [scena],
      semi: [110_001],
      provenienza: {
        ...PROVENIENZA_RIFERIMENTO,
        modelloSha: "a".repeat(40),
        spazioSha: "b".repeat(40),
      },
    });
    assert.deepEqual(
      { width: ratioSize(scena.ratio).width, height: ratioSize(scena.ratio).height },
      { width: 1184, height: 896 },
      "la scena scelta deve chiedere davvero 1184×896",
    );
    const righe: RigaCorsa[] = immaginiAttese(assi).map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 592, height: 448 },
      misura: "esatta" as const, // ← la bugia
      semeConfermato: true,
      errore: null,
    }));
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.completa, false);
    assert.equal(esito.baseline, false);
    assert.match(esito.motivi.join(" "), /TAGLIA diversa/);
    assert.match(esito.motivi.join(" "), /il manifesto dice «esatta» ma i pixel dicono «taglia-diversa»/);
  });

  it("una corsa con la taglia dimezzata non è completa", () => {
    const assi = assiCorsa({ scene: SCENE_RENDER_3D.slice(0, 1), semi: [110_001] });
    const attese = immaginiAttese(assi);
    const righe: RigaCorsa[] = attese.map((c, i) => ({
      ...c,
      file: "x.webp",
      ricevute: i === 0 ? { width: 512, height: 512 } : { width: 1024, height: 1024 },
      misura: i === 0 ? ("taglia-diversa" as const) : ("esatta" as const),
      semeConfermato: true,
      errore: null,
    }));
    const esito = esitoDaManifesto({ righe, assi });
    assert.equal(esito.completa, false);
    assert.match(esito.motivi.join(" "), /TAGLIA diversa/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 22. IL VERDETTO SU DISCO NON PUÒ RESTARE VECCHIO.
//
// ⚠️ Il difetto: `verdetto.json` veniva scritto **vuoto** dalla corsa, il CSV
// lo compilava una persona, e il confronto ricostruiva tutto in memoria. Sul
// disco restava un file che il documento chiamava «forma canonica» e che
// conteneva 120 celle vuote.
// ─────────────────────────────────────────────────────────────────────────────
describe("22 · consolidamento del verdetto, atomico e obbligatorio", () => {
  // ⚠️ Assi con le revisioni lette e righe complete: il manifesto finto deve
  // reggere lo stesso ricalcolo che fa lo strumento quando rilegge una corsa,
  // altrimenti la prova starebbe misurando una corsa che non potrebbe esistere.
  const assi = assiCorsa({
    scene: SCENE_RENDER_3D.slice(0, 1),
    semi: [110_001],
    provenienza: {
      ...PROVENIENZA_RIFERIMENTO,
      modelloSha: "a".repeat(40),
      spazioSha: "b".repeat(40),
    },
  });
  const righeComplete = () =>
    immaginiAttese(assi).map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: true,
      errore: null,
    }));

  /** Una corsa finta su disco: manifesto vero, CSV a scelta, JSON vuoto. */
  const corsaFinta = (verdetti: "si" | "no" | ""): string => {
    const cartella = mkdtempSync(join(tmpdir(), "banco110-"));
    const celle = celleAttese(assi).map((c) => ({
      ...c,
      verdetto: (c.giudice === "macchina" ? "si" : verdetti) as "si" | "no" | "",
    }));
    writeFileSync(
      percorsiCorsa(cartella).manifesto,
      JSON.stringify(
        {
          versioneBanco: BANCO_VERSIONE,
          improntaAssi: improntaAssi(assi),
          assi,
          completa: true,
          baseline: true,
          righe: righeComplete(),
        },
        null,
        2,
      ),
    );
    writeFileSync(percorsiCorsa(cartella).csv, serializzaVerdetto(celle));
    // il JSON com'era alla fine della corsa: celle umane vuote
    writeFileSync(
      percorsiCorsa(cartella).json,
      JSON.stringify(
        verdettoCanonico(
          { versioneBanco: BANCO_VERSIONE, improntaAssi: improntaAssi(assi), completa: true },
          celleAttese(assi),
        ),
        null,
        2,
      ),
    );
    return cartella;
  };

  it("⚠️ con il CSV compilato il JSON vecchio è STALE, e il consolidamento lo riscrive", () => {
    const cartella = corsaFinta("si");
    try {
      const prima = JSON.parse(readFileSync(percorsiCorsa(cartella).json, "utf8")) as {
        celle: { verdetto: string; giudice: string }[];
      };
      // Il file scritto dalla corsa ha le celle umane vuote: è il verdetto che
      // nessuno ha dato, ed è quello che il confronto leggeva.
      assert.ok(prima.celle.some((c) => c.giudice === "persona" && c.verdetto === ""));

      const esito = consolidaVerdetto(cartella);
      assert.deepEqual(esito.errori, []);
      assert.equal(esito.ok, true);
      assert.equal(esito.aggiornato, true);

      const dopo = JSON.parse(readFileSync(percorsiCorsa(cartella).json, "utf8")) as {
        celle: { verdetto: string; giudice: string }[];
      };
      assert.ok(dopo.celle.every((c) => c.verdetto === "si"));
      assert.equal(dopo.celle.length, prima.celle.length);

      // …e rifarlo non cambia più niente: il consolidamento è idempotente.
      assert.equal(consolidaVerdetto(cartella).aggiornato, false);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("con celle umane vuote NON scrive, e lascia il vecchio dov'era", () => {
    const cartella = corsaFinta("");
    try {
      const prima = readFileSync(percorsiCorsa(cartella).json, "utf8");
      const esito = consolidaVerdetto(cartella);
      assert.equal(esito.ok, false);
      assert.equal(esito.verdetto, null);
      assert.match(esito.errori.join(" "), /non compilate/);
      assert.equal(readFileSync(percorsiCorsa(cartella).json, "utf8"), prima, "ha riscritto lo stesso");
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("non lascia in giro il file temporaneo", () => {
    const cartella = corsaFinta("si");
    try {
      consolidaVerdetto(cartella);
      assert.throws(() => readFileSync(`${percorsiCorsa(cartella).json}.parziale`, "utf8"));
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("un manifesto con l'impronta ritoccata a mano non si consolida", () => {
    const cartella = corsaFinta("si");
    try {
      const percorso = percorsiCorsa(cartella).manifesto;
      const manomesso = JSON.parse(readFileSync(percorso, "utf8")) as { improntaAssi: string };
      manomesso.improntaAssi = "0".repeat(64);
      writeFileSync(percorso, JSON.stringify(manomesso, null, 2));
      const esito = consolidaVerdetto(cartella);
      assert.equal(esito.ok, false);
      assert.match(esito.errori.join(" "), /non corrisponde/);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("⚠️ --varianti rifiuta un giudizio incompleto e accetta quello completo", () => {
    // La prova dedicata: prima stampava base=0/proposta=0 su 120 celle vuote,
    // come se fosse un risultato.
    const tsx = join(RADICE, "node_modules/tsx/dist/cli.mjs");
    const script = join(RADICE, "scripts/banco-render-3d.ts");
    const lancia = (cartella: string) =>
      spawnSync(process.execPath, [tsx, script, "--varianti", cartella], {
        cwd: RADICE,
        encoding: "utf8",
      });

    const vuoto = corsaFinta("");
    const pieno = corsaFinta("si");
    try {
      const rosso = lancia(vuoto);
      const dettoRosso = `${rosso.stdout}${rosso.stderr}`;
      assert.equal(rosso.status, 1, dettoRosso);
      assert.match(dettoRosso, /non compilate|non è utilizzabile/);
      assert.ok(!/base   proposta/.test(dettoRosso), "ha stampato la tabella lo stesso");

      const verde = lancia(pieno);
      const dettoVerde = `${verde.stdout}${verde.stderr}`;
      assert.equal(verde.status, 0, dettoVerde);
      assert.match(dettoVerde, /base   proposta/);
    } finally {
      rmSync(vuoto, { recursive: true, force: true });
      rmSync(pieno, { recursive: true, force: true });
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 23. IL GIRO È CHIUSO: SI RILEGGE DAL DISCO, NON DALLA MEMORIA.
//
// ⚠️ La correzione precedente scriveva il JSON e poi restituiva **l'oggetto che
// aveva in mano**. Se la scrittura fosse andata altrove, o se il file dicesse
// altro, il confronto non se ne sarebbe accorto: stava confrontando la memoria.
// Un file che nessuno rilegge non è una forma canonica, è un effetto collaterale.
// ─────────────────────────────────────────────────────────────────────────────
describe("23 · il verdetto che si confronta viene dal file, non dall'oggetto", () => {
  const assi = assiCorsa({
    scene: SCENE_RENDER_3D.slice(0, 1),
    semi: [110_001],
    provenienza: {
      ...PROVENIENZA_RIFERIMENTO,
      modelloSha: "a".repeat(40),
      spazioSha: "b".repeat(40),
    },
  });
  const righeComplete = () =>
    immaginiAttese(assi).map((c) => ({
      ...c,
      file: "x.webp",
      ricevute: { width: 1024, height: 1024 },
      misura: "esatta" as const,
      semeConfermato: true,
      errore: null,
    }));

  const corsa = (opzioni: {
    umani?: "si" | "no" | "";
    macchina?: "si" | "";
    completaDichiarata?: boolean;
    righe?: unknown;
  } = {}): string => {
    const cartella = mkdtempSync(join(tmpdir(), "banco110-"));
    const celle = celleAttese(assi).map((c) => ({
      ...c,
      verdetto: (c.giudice === "macchina" ? (opzioni.macchina ?? "si") : (opzioni.umani ?? "si")) as
        | "si"
        | "no"
        | "",
    }));
    writeFileSync(
      percorsiCorsa(cartella).manifesto,
      JSON.stringify(
        {
          versioneBanco: BANCO_VERSIONE,
          improntaAssi: improntaAssi(assi),
          assi,
          completa: opzioni.completaDichiarata ?? true,
          baseline: true,
          righe: opzioni.righe ?? righeComplete(),
        },
        null,
        2,
      ),
    );
    writeFileSync(percorsiCorsa(cartella).csv, serializzaVerdetto(celle));
    return cartella;
  };

  it("⚠️ se il JSON su disco dice qualcosa di diverso dal CSV, il consumatore RIFIUTA", () => {
    // È la prova che il percorso è quello vero: se il consumatore usasse
    // l'oggetto in memoria, questa manomissione non la vedrebbe nessuno.
    const cartella = corsa();
    try {
      assert.equal(consolidaVerdetto(cartella).ok, true);
      const percorso = percorsiCorsa(cartella).json;
      const suDisco = JSON.parse(readFileSync(percorso, "utf8")) as {
        celle: { verdetto: string }[];
      };
      const umana = suDisco.celle.findIndex((c) => c.verdetto === "si");
      suDisco.celle[umana].verdetto = "no"; // valido, ma diverso dal CSV
      writeFileSync(percorso, JSON.stringify(suDisco, null, 2));

      const riletto = leggiVerdettoCanonico(cartella);
      assert.equal(riletto.verdetto, null);
      assert.match(riletto.errori.join(" "), /non corrisponde al CSV/);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("⚠️ e rifiuta anche giudice, nota o «completa» manomessi", () => {
    // Tre divergenze **valide** ma diverse: un lettore che guardasse solo la
    // coppia chiave/verdetto le lascerebbe passare tutte e tre.
    const casi: ReadonlyArray<readonly [string, (letto: Record<string, unknown>) => void, RegExp]> = [
      [
        "giudice scambiato",
        (letto) => {
          const celle = letto.celle as { giudice: string }[];
          const umana = celle.findIndex((c) => c.giudice === "persona");
          celle[umana].giudice = "macchina";
        },
        /giudice/,
      ],
      [
        "nota cambiata",
        (letto) => {
          const celle = letto.celle as { note: string }[];
          celle[0].note = "aggiunta a mano";
        },
        /nota/,
      ],
      [
        "«completa» manomesso",
        (letto) => {
          letto.completa = false;
        },
        /completa/,
      ],
    ];
    for (const [nome, manometti, atteso] of casi) {
      const cartella = corsa();
      try {
        assert.equal(consolidaVerdetto(cartella).ok, true, nome);
        const percorso = percorsiCorsa(cartella).json;
        const letto = JSON.parse(readFileSync(percorso, "utf8")) as Record<string, unknown>;
        manometti(letto);
        writeFileSync(percorso, JSON.stringify(letto, null, 2));
        const riletto = leggiVerdettoCanonico(cartella);
        assert.equal(riletto.verdetto, null, `«${nome}» è passato`);
        assert.match(riletto.errori.join(" "), atteso, nome);
      } finally {
        rmSync(cartella, { recursive: true, force: true });
      }
    }
  });

  it("un JSON troncato o assente non si consuma", () => {
    const cartella = corsa();
    try {
      consolidaVerdetto(cartella);
      writeFileSync(percorsiCorsa(cartella).json, '{"celle": [{"scena": ');
      assert.match(leggiVerdettoCanonico(cartella).errori.join(" "), /non si legge/);
      rmSync(percorsiCorsa(cartella).json);
      assert.match(leggiVerdettoCanonico(cartella).errori.join(" "), /manca/);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("dopo un consolidamento riuscito, il file riletto è quello che si confronta", () => {
    const cartella = corsa();
    try {
      const esito = consolidaVerdetto(cartella);
      assert.equal(esito.ok, true);
      const dalDisco = JSON.parse(readFileSync(percorsiCorsa(cartella).json, "utf8")) as VerdettoCanonico;
      assert.deepEqual(esito.verdetto, dalDisco);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("⚠️ una cella della MACCHINA vuota impedisce la canonizzazione", () => {
    // Non è «non ancora guardata»: vuol dire che quell'immagine non è stata
    // misurata, cioè che la corsa ha un buco.
    const cartella = corsa({ macchina: "" });
    try {
      const esito = consolidaVerdetto(cartella);
      assert.equal(esito.ok, false);
      assert.match(esito.errori.join(" "), /non compilate/);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("⚠️ un manifesto che dichiara completa:true su righe bucate viene rifiutato", () => {
    const bucate = righeComplete().map((r, i) => (i === 0 ? { ...r, file: null } : r));
    const cartella = corsa({ righe: bucate });
    try {
      const esito = consolidaVerdetto(cartella);
      assert.equal(esito.ok, false);
      assert.match(esito.errori.join(" "), /dichiara completa=true, ma le sue righe dicono false/);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });

  it("le incoerenze del manifesto si vedono anche da sole", () => {
    const sano = {
      versioneBanco: BANCO_VERSIONE,
      improntaAssi: improntaAssi(assi),
      assi,
      completa: true,
      baseline: true,
      righe: righeComplete(),
    };
    assert.deepEqual(incoerenzeManifesto(sano), []);
    assert.ok(incoerenzeManifesto({ ...sano, improntaAssi: "0".repeat(64) }).length > 0);
    assert.ok(incoerenzeManifesto({ ...sano, baseline: false }).length > 0);
    assert.ok(incoerenzeManifesto({ ...sano, righe: [] }).length > 0);
  });

  it("⚠️ e la CLI si ferma sullo stesso manifesto manomesso", () => {
    const bucate = righeComplete().map((r, i) => (i === 0 ? { ...r, file: null } : r));
    const cartella = corsa({ righe: bucate });
    try {
      const esito = spawnSync(
        process.execPath,
        [
          join(RADICE, "node_modules/tsx/dist/cli.mjs"),
          join(RADICE, "scripts/banco-render-3d.ts"),
          "--varianti",
          cartella,
        ],
        { cwd: RADICE, encoding: "utf8" },
      );
      const detto = `${esito.stdout}${esito.stderr}`;
      assert.equal(esito.status, 1, detto);
      assert.ok(!/base   proposta/.test(detto), "ha stampato la tabella lo stesso");
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });
});
