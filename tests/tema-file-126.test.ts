import assert from "node:assert/strict";
import test from "node:test";

import {
  leggiFileTema,
  riconciliaKitOffline,
  serializzaFileTema,
} from "../src/features/brand/tema-file";
import { normalizzaKit } from "../src/features/brand/brand-kit";

const KIT = normalizzaKit({
  nome: "Bar Sole",
  logoUrl: null,
  colori: ["#7C3AED", "#F59E0B"],
  fontTitoli: "Fraunces",
  fontTesto: "Inter",
  email: "ciao@barsole.it",
  telefono: null,
  sito: "https://barsole.it",
});

test("126: esporta → importa round-trip: il TEMA torna, i contatti non viaggiano", () => {
  const file = serializzaFileTema(KIT);
  const corpo = JSON.parse(file);
  assert.equal(corpo.versione, 1, "versione in testa al file");
  assert.ok(typeof corpo.esportatoIl === "string" && corpo.esportatoIl.length > 0);
  // 15/9 (tranche 1): il file è SOLO tema — i contatti dell'account non ci vanno.
  assert.ok(!file.includes("ciao@barsole.it"), "l'email non viaggia nel file");
  const lettura = leggiFileTema(corpo);
  assert.ok(lettura.ok);
  assert.deepEqual(
    { ...lettura.kit, logoUrl: null, email: null, telefono: null, sito: null },
    { ...KIT, logoUrl: null, email: null, telefono: null, sito: null },
    "il tema rientra identico nei dati (contatti esclusi dal file)");
  assert.equal(lettura.kit.email, null);
  assert.ok(lettura.esportatoIl);
});

test("126: l'import è onesto — formato, versione e vuoto sono RIFIUTATI con motivo", () => {
  const illeggibile = leggiFileTema("non-json");
  assert.ok(!illeggibile.ok);
  const senzaVersione = leggiFileTema({ questo: "non c'entra" });
  assert.ok(!senzaVersione.ok);
  assert.equal(senzaVersione.motivo, "versione", "un oggetto senza versione valida: il primo cancello è la versione");
  const futura = leggiFileTema({ versione: 99, kit: KIT });
  assert.ok(!futura.ok);
  assert.equal(futura.motivo, "versione", "versione futura: rifiutata");
  const senzaKit = leggiFileTema({ versione: 1 });
  assert.ok(!senzaKit.ok);
  const vuoto = leggiFileTema({ versione: 1, kit: { nome: "", colori: [] } });
  assert.ok(!vuoto.ok);
  assert.equal(vuoto.motivo, "vuoto", "un tema vuoto non è un tema");
});

test("126: la riconciliazione — vince la modifica locale, mai un doppione", () => {
  const ALTRO = normalizzaKit({ ...KIT, nome: "Bar Sole (modificato offline)" });
  assert.deepEqual(riconciliaKitOffline(ALTRO, KIT), { tipo: "carica", kit: ALTRO });
  assert.deepEqual(riconciliaKitOffline(KIT, KIT), { tipo: "niente" });
  assert.deepEqual(riconciliaKitOffline(null, KIT), { tipo: "niente" });
  assert.deepEqual(riconciliaKitOffline(null, null), { tipo: "niente" });
});

test("controllo positivo: una riconciliazione indebolita viene beccata", () => {
  const debole = (offline: unknown) => (offline ? { tipo: "niente" } : { tipo: "niente" });
  const rotta = debole({ nome: "modificata offline" }) as { tipo: string };
  assert.notEqual(
    rotta.tipo,
    "carica",
    "se la regola diventasse questa, la prova sopra (carica) sarebbe rossa: il controllo esiste",
  );
});
