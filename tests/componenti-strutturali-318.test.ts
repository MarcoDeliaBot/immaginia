import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 155 — COMPONENTI RIUSABILI: CREA → ISTANZIA → OVERRIDE → SOPRAVVIVENZA.
//
// Il nucleo è `utils/griglie-guide.ts` (ATTENZIONE: NON `grid-guides.ts`, che
// è il motore della voce 138). La prova percorre il ciclo intero che il
// criterio chiede, più le guide d'aggancio a margini/colonne:
//   · crea un componente da una definizione;
//   · lo istanzia DUE volte, una con override di testo;
//   · AGGIORNA la definizione (versione+1): l'istanza senza override vede il
//     pezzo nuovo, quella con override CONSERVA il suo;
//   · le guide di margine e lo snap per bordo più vicino fanno il loro dovere.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("la superficie esiste, importa il nucleo giusto e NON il motore della voce 138", () => {
  const pannello = LEGGI("src/features/editor/components/pannello-componenti-tela.tsx");
  assert.ok(
    pannello.includes(`from "@/features/editor/utils/griglie-guide"`),
    "il pannello deve importare griglie-guide (nucleo voce 155)",
  );
  assert.ok(
    !pannello.includes("grid-guides"),
    "il pannello non deve toccare il motore vecchio della voce 138",
  );
  assert.ok(pannello.includes("creaComponente("), "crea");
  assert.ok(pannello.includes("istanzia("), "istanzia");
  assert.ok(pannello.includes("risolvi("), "risolvi");
  // e il pannello è montato in una superficie vera (navbar)
  const navbar = LEGGI("src/features/editor/components/navbar.tsx");
  assert.ok(navbar.includes("pannello-componenti-tela"), "il pannello è montato nel menu File");
});

test("ciclo completo: crea → istanzia → override → aggiornamento → sopravvivenza", async () => {
  const g = await import("../src/features/editor/utils/griglie-guide");

  // CREA: due pezzi relativi all'ancora
  const componente = g.creaComponente("Banner Promo", [
    { id: "titolo", tipo: "titolo", dx: 0, dy: 0, larghezza: 400, altezza: 60, testo: "SALDI", dimensioneFont: 48 },
    { id: "sottotitolo", tipo: "sottotitolo", dx: 0, dy: 70, larghezza: 400, altezza: 30, testo: "fino a domenica", dimensioneFont: 20 },
  ]);
  assert.equal(componente.id, "comp-banner-promo");
  assert.equal(componente.versione, 1);

  // ISTANZIA: due ancore diverse, la seconda personalizza il sottotitolo
  const pulita = g.istanzia(componente, 200, 300);
  const personalizzata = g.istanzia(componente, 600, 300, { sottotitolo: "solo oggi" });

  const vistaPulita = g.risolvi(pulita, componente);
  assert.equal(vistaPulita.versione, 1);
  assert.equal(vistaPulita.oggetti[0]!.x, 200, "l'ancora posizione il pezzo");
  assert.equal(vistaPulita.oggetti[0]!.testo, "SALDI");

  const vistaPersonale = g.risolvi(personalizzata, componente);
  assert.equal(vistaPersonale.oggetti[1]!.testo, "solo oggi", "l'override è suo");

  // AGGIORNA la definizione: il titolo diventa «SUPER SALDI» (versione 2)
  const aggiornato = g.aggiornaComponente(componente, [
    { id: "titolo", tipo: "titolo", dx: 0, dy: 0, larghezza: 400, altezza: 60, testo: "SUPER SALDI", dimensioneFont: 48 },
    { id: "sottotitolo", tipo: "sottotitolo", dx: 0, dy: 70, larghezza: 400, altezza: 30, testo: "solo questo weekend", dimensioneFont: 20 },
  ]);
  assert.equal(aggiornato.versione, 2);

  // SOPRAVVIVENZA: l'istanza personalizzata mantiene «solo oggi» (il SUO
  // override) e riceve il titolo nuovo; l'istanza pulita segue tutto
  const dopoPersonale = g.risolvi(personalizzata, aggiornato);
  assert.equal(dopoPersonale.oggetti[0]!.testo, "SUPER SALDI", "il pezzo senza override segue l'aggiornamento");
  assert.equal(dopoPersonale.oggetti[1]!.testo, "solo oggi", "l'override sopravvive all'aggiornamento");
  assert.equal(dopoPersonale.versione, 2, "la versione usata si dice");

  const dopoPulita = g.risolvi(pulita, aggiornato);
  assert.equal(dopoPulita.oggetti[1]!.testo, "solo questo weekend");

  // e l'istanza di un ALTRO componente è un errore, non un silenzio
  assert.throws(() => g.risolvi(personalizzata, { ...aggiornato, id: "comp-altro" }), /non è di questo componente/);
});

test("guide d'aggancio: margini, colonne e snap del bordo più vicino", async () => {
  const g = await import("../src/features/editor/utils/griglie-guide");
  const formato = { larghezza: 1920, altezza: 1080 };

  const guide = g.guideMargine(formato);
  assert.equal(guide.length, 6, "4 margini + 2 centri");
  assert.equal(guide.find((x) => x.id === "margine-sinistra")?.posizione, 115); // 6% di 1920
  assert.equal(guide.find((x) => x.id === "centro-y")?.posizione, 540);

  const colonne = g.grigliaColonne(formato, 12);
  assert.equal(colonne.length, 24, "un bordo inizio e uno fine per colonna");
  assert.equal(colonne[0]!.origine, "colonna");

  // snap: un oggetto a 3px dal margine sinistro finisce SUL margine
  const agganciato = g.agganciaOggetto(
    { x: 112, y: 200, larghezza: 300, altezza: 100 },
    guide,
    8,
  );
  assert.equal(agganciato.x, 115);
  assert.ok(agganciato.guideSeguite.includes("margine-sinistra"));

  // lontano da ogni guida: resta dov'è
  const libero = g.agganciaOggetto(
    { x: 800, y: 500, larghezza: 100, altezza: 50 },
    guide,
    8,
  );
  assert.equal(libero.x, 800);
  assert.equal(libero.guideSeguite.length, 0);
});
