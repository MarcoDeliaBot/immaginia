// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DEL FILTRO DELLA PAGINA PUBBLICA DEI LAVORI (25/8)
//
// La regola pericolosa è UNA: un difetto di sicurezza APERTO non deve
// comparire su una pagina pubblica — è un invito. La voce 215 (24/8, una rotta
// che si lascia usare senza il ruolo giusto) è il caso reale: qui c'è sia il
// suo clone sintetico sia il controllo sul ROADMAP.md vero.
// ⚠️ Questa prova è stata VISTA ROSSA prima che verde: eseguita con il
// segnale «sicurezza» spento, fallisce esattamente sui casi 215. Una prova
// mai vista fallire non protegge niente.
// ─────────────────────────────────────────────────────────────────────────────
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  estraiVoci,
  filtraVociPubblicabili,
  pulisciTitolo,
  dataDallaProva,
} from "./lavori-pubblici-lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const attiva = (id, titolo, stato = "NON INIZIATA", contesto = "—") => ({
  id, stato, chi: "", titolo, contesto,
});
const completata = (id, titolo, prova = "Chiusa il 20/8.") => ({
  id, titolo, prova, data: dataDallaProva(prova),
});
const filtra = (attive = [], completate = []) =>
  filtraVociPubblicabili({ attive, completate });
const idPubblicati = (esito) =>
  [...esito.consegnate, ...esito.inLavorazione, ...esito.inArrivo].map((v) => v.id);

// ── LA REGOLA CHE NON SI NEGOZIA: la falla aperta resta fuori ────────────────
test("un difetto di sicurezza APERTO non si pubblica (il clone della 215)", () => {
  const esito = filtra([
    attiva("215", "la chiave MCP si crea ancora senza essere amministratore"),
  ]);
  assert.ok(!idPubblicati(esito).includes("215"), "la 215 è uscita sulla pagina pubblica");
  assert.equal(esito.escluse.find((e) => e.id === "215")?.motivo, "sicurezza");
});

test("un difetto di sicurezza RIPARATO invece si pubblica (registro che ripara)", () => {
  const esito = filtra([], [
    completata("212", "la chiave personale non regala più i poteri da amministratore", "Chiusa il 23/8."),
  ]);
  assert.deepEqual(esito.consegnate.map((v) => v.id), ["212"]);
});

// ── Gli altri motivi di esclusione, uno per caso ─────────────────────────────
test("una voce bloccata da una decisione non si pubblica", () => {
  const esito = filtra([
    attiva("73", "un lavoro fermo", "BLOCCATA"),
    attiva("128", "il seller kit", "NON INIZIATA", "Definire con un legale la licenza commerciale"),
  ]);
  assert.equal(idPubblicati(esito).length, 0);
  assert.equal(esito.escluse.find((e) => e.id === "73")?.motivo, "bloccata");
  assert.equal(esito.escluse.find((e) => e.id === "128")?.motivo, "decisione");
});

test("nomi di persone e agenti non si pubblicano, nemmeno nelle consegne", () => {
  const esito = filtra(
    [attiva("33", "la Template Factory che piace a Marco", "PARZIALE")],
    [completata("50", "la barra chiesta da Marco")],
  );
  assert.equal(idPubblicati(esito).length, 0);
  for (const e of esito.escluse) assert.equal(e.motivo, "persone");
});

test("dati economici e hash di commit restano fuori", () => {
  const esito = filtra(
    [attiva("100", "i costi del primo anno", "PARZIALE")],
    [completata("144", "pubblicata con d3f9de96")],
  );
  assert.equal(idPubblicati(esito).length, 0);
  assert.equal(esito.escluse.find((e) => e.id === "100")?.motivo, "economia");
  assert.equal(esito.escluse.find((e) => e.id === "144")?.motivo, "hash");
});

test("una voce chiusa come doppione non è una consegna (la 104)", () => {
  const esito = filtra([], [
    completata("104", "le icone tecniche per i diagrammi", "CHIUSA IL 10/8 COME DOPPIONE."),
  ]);
  assert.equal(esito.consegnate.length, 0);
  assert.equal(esito.escluse[0]?.motivo, "nonConsegnata");
});

test("una riga di diario senza numero di voce non si pubblica", () => {
  const esito = filtra([], [
    completata("le foto si vedono anche senza account", "le foto si vedono anche senza account"),
  ]);
  assert.equal(esito.consegnate.length, 0);
  assert.equal(esito.escluse[0]?.motivo, "diario");
});

// ── Il controllo positivo: il filtro non mangia tutto ────────────────────────
test("una consegna pulita passa, con la sua data", () => {
  const esito = filtra(
    [attiva("91", "La timeline dello Studio Video a più tracce", "PARZIALE", "Tracce separate per video, audio e testo")],
    [completata("166", "condividere su WhatsApp", "Chiusa il 24/8, pubblicata.")],
  );
  assert.deepEqual(esito.consegnate, [{ id: "166", titolo: "condividere su WhatsApp", data: "2026-08-24" }]);
  assert.deepEqual(esito.inLavorazione.map((v) => v.id), ["91"]);
});

test("pulisciTitolo toglie le icone di stato e le note, non il contenuto", () => {
  assert.equal(pulisciTitolo("🟡 La dashboard pesa il doppio dell'editor"), "La dashboard pesa il doppio dell'editor");
  assert.equal(pulisciTitolo("**Upscale V2** — *entrata in coda il 4/8*"), "Upscale V2");
});

// ── E poi il ROADMAP.md VERO: il sintetico non basta ─────────────────────────
test("sul ROADMAP.md di oggi la 215 non esce e le consegne vere sì", () => {
  const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");
  const esito = filtraVociPubblicabili(estraiVoci(roadmap));
  const ids = idPubblicati(esito);
  assert.ok(!ids.includes("215"), "la voce 215 (sicurezza, aperta) è uscita dal filtro");
  assert.ok(ids.includes("166"), "controllo positivo: la 166 (WhatsApp, consegnata) deve esserci");
  const tuttoIlTesto = [...esito.consegnate, ...esito.inLavorazione, ...esito.inArrivo]
    .map((v) => v.titolo)
    .join("\n");
  assert.ok(!/\b(marco|zcode|qwen|claude|codex)\b/i.test(tuttoIlTesto), "un nome è uscito dal filtro");
  assert.ok(!/\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/.test(tuttoIlTesto), "un hash è uscito dal filtro");
  assert.ok(!/€/.test(tuttoIlTesto), "un importo è uscito dal filtro");
});
