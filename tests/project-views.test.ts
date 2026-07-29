// Prove delle cinque viste e delle sezioni (voce 1, 29/7).
//
// Il difetto che queste prove esistono per non far tornare: le linguette
// c'erano, si accendevano, e NON filtravano. Un controllo che guarda solo se la
// linguette e' evidenziata sarebbe stato verde per tutto il tempo — quindi qui
// si guarda **quali progetti restano**, che e' l'unica cosa che l'utente vede.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  eRecente,
  filtraPerVista,
  sezioniDi,
  GIORNI_RECENTI,
} from "../src/features/dashboard/project-views";

const ORA = Date.UTC(2026, 6, 29, 12, 0, 0);
const giorniFa = (n: number) => new Date(ORA - n * 86_400_000).toISOString();

const p = (
  id: string,
  extra: Partial<{
    starred: boolean;
    isPublic: boolean;
    sharedWithMe: boolean;
    updatedAt: string;
  }> = {},
) => ({
  id,
  updatedAt: extra.updatedAt ?? giorniFa(1),
  starred: extra.starred,
  isPublic: extra.isPublic,
  sharedWithMe: extra.sharedWithMe,
});

const ELENCO = [
  p("recente"),
  p("vecchio", { updatedAt: giorniFa(40) }),
  p("preferito", { starred: true, updatedAt: giorniFa(40) }),
  p("pubblicato", { isPublic: true, updatedAt: giorniFa(40) }),
  p("condiviso", { sharedWithMe: true, updatedAt: giorniFa(40) }),
];

test("«Tutti» non toglie niente", () => {
  assert.equal(filtraPerVista(ELENCO, "all", ORA).length, ELENCO.length);
});

test("ogni vista mostra un elenco DIVERSO — era questo a non succedere", () => {
  const viste = ["all", "recent", "starred", "shared", "published"] as const;
  const impronte = viste.map((v) =>
    filtraPerVista(ELENCO, v, ORA)
      .map((x) => x.id)
      .join(","),
  );
  // Cinque viste, cinque risultati distinti. Prima erano cinque volte lo stesso.
  assert.equal(new Set(impronte).size, 5, `viste indistinguibili: ${impronte.join(" | ")}`);
});

test("«Preferiti», «Condivisi» e «Pubblicati» prendono solo i loro", () => {
  assert.deepEqual(filtraPerVista(ELENCO, "starred", ORA).map((x) => x.id), ["preferito"]);
  assert.deepEqual(filtraPerVista(ELENCO, "shared", ORA).map((x) => x.id), ["condiviso"]);
  assert.deepEqual(filtraPerVista(ELENCO, "published", ORA).map((x) => x.id), ["pubblicato"]);
});

test("«Recenti» e' una finestra di sette giorni, confini compresi", () => {
  assert.equal(eRecente(p("x", { updatedAt: giorniFa(GIORNI_RECENTI) }), ORA), true, "il settimo giorno e' dentro");
  assert.equal(eRecente(p("x", { updatedAt: giorniFa(GIORNI_RECENTI + 1) }), ORA), false, "l'ottavo e' fuori");
});

test("una data illeggibile non fa sparire il progetto per sbaglio", () => {
  // Non e' un caso di scuola: `updatedAt` arriva dal database come stringa, e
  // un valore corrotto ha gia' fatto cadere la dashboard una volta (22P02).
  const rotto = { id: "rotto", updatedAt: "non-una-data" };
  assert.equal(eRecente(rotto, ORA), false);
  assert.equal(filtraPerVista([rotto], "all", ORA).length, 1, "resta comunque in «Tutti»");
});

test("un progetto sta in UNA sezione sola, mai due", () => {
  const doppio = p("entrambi", { isPublic: true, sharedWithMe: true });
  const { sezioni } = sezioniDi([doppio], ORA);
  const volte = sezioni.flatMap((s) => s.progetti).filter((x) => x.id === "entrambi").length;
  assert.equal(volte, 1, "una scheda ripetuta si legge come un duplicato, cioe' come un difetto");
});

test("le sezioni vuote non si disegnano", () => {
  const { sezioni } = sezioniDi([p("solo-recente")], ORA);
  assert.deepEqual(sezioni.map((s) => s.id), ["resume"]);
});

test("NIENTE viene perso: quello che non entra in una sezione avanza", () => {
  const { sezioni, avanzano } = sezioniDi(ELENCO, ORA);
  const dentro = sezioni.flatMap((s) => s.progetti).map((x) => x.id);
  const tutti = [...dentro, ...avanzano.map((x) => x.id)].sort();
  assert.deepEqual(tutti, ELENCO.map((x) => x.id).sort());
  assert.deepEqual(avanzano.map((x) => x.id), ["vecchio", "preferito"]);
});

test("le sezioni usano le chiavi delle linguette: zero traduzioni nuove", () => {
  const { sezioni } = sezioniDi(ELENCO, ORA);
  for (const s of sezioni) assert.match(s.titolo, /^dash\.tab\./);
});

test("elenco vuoto: nessuna sezione, nessun avanzo, nessun errore", () => {
  const { sezioni, avanzano } = sezioniDi([], ORA);
  assert.deepEqual(sezioni, []);
  assert.deepEqual(avanzano, []);
});
