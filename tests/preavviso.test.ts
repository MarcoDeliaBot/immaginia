import assert from "node:assert/strict";
import test from "node:test";

import { aumentoInArrivo, preavvisoAumento } from "../src/features/prezzi/preavviso";

const giorni = (n: number) => new Date(Date.UTC(2026, 8, 15 + n)); // base 15/9/2026

test("102: chi è ai primi 500 non vede nessun aumento — mai", () => {
  assert.equal(aumentoInArrivo({ piano: "pro", fase: "primi500" }), false);
  assert.equal(
    preavvisoAumento({ piano: "pro", periodicita: "mensile", fase: "primi500" }, giorni(60), giorni(0)),
    null,
  );
});

test("102: chi è al rinnovo non vede aumento — è già arrivato", () => {
  assert.equal(aumentoInArrivo({ piano: "pro", fase: "rinnovo" }), false);
  assert.equal(
    preavvisoAumento({ piano: "pro", periodicita: "annuale", fase: "rinnovo" }, giorni(365), giorni(0)),
    null,
  );
});

test("102: l'Ultra e il gratis non vedono aumento", () => {
  assert.equal(aumentoInArrivo({ piano: "ultra", fase: "rinnovo" }), false);
  assert.equal(aumentoInArrivo({ piano: "gratis", fase: "primi500" }), false);
});

test("102: il primo anno vede l'aumento, e il preavviso scatta a 30 giorni", () => {
  const esito = preavvisoAumento(
    { piano: "pro", periodicita: "mensile", fase: "primoAnno" },
    giorni(25),
    giorni(0),
  );
  assert.ok(esito, "primoAnno deve avere un preavviso");
  assert.equal(esito.attuale, 790);
  assert.equal(esito.prossimo, 890);
  assert.equal(esito.giorni, 25);
  assert.equal(esito.dovuto, true, "25 giorni ≤ 30: preavviso dovuto");
});

test("102: prima dei 30 giorni il preavviso non è ancora dovuto", () => {
  const esito = preavvisoAumento(
    { piano: "pro", periodicita: "annuale", fase: "primoAnno" },
    giorni(45),
    giorni(0),
  );
  assert.ok(esito);
  assert.equal(esito.giorni, 45);
  assert.equal(esito.dovuto, false, "45 giorni > 30: non ancora dovuto");
});

test("102: annuale: 79,00 → 89,00, e i centesimi sono quelli del listino", () => {
  const esito = preavvisoAumento(
    { piano: "pro", periodicita: "annuale", fase: "primoAnno" },
    giorni(20),
    giorni(0),
  );
  assert.equal(esito!.attuale, 7900);
  assert.equal(esito!.prossimo, 8900);
  assert.equal(esito!.dovuto, true);
});
