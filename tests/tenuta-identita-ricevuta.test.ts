// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE C (voce 131): il ritorno di una riprova si applica alla SOLA
// immagine la cui tenuta mostra ancora QUELLA ricevuta firmata — non a un id
// derivato da lista+prompt, che collide dopo una rimozione o con prompt uguali.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applicaFaseARicevuta, type StatoTenuta } from "../src/lib/tenuta-immagini-client";

type Img = { id: string; tenuta: StatoTenuta };

describe("C — la risposta del retry si applica per RICEVUTA, non per id", () => {
  it("due card con id COLLIDENTE ma ricevute diverse: si aggiorna solo quella giusta", () => {
    const immagini: Img[] = [
      { id: "0-gatto", tenuta: { fase: "da-riprovare", ricevuta: "RIC-A" } },
      { id: "0-gatto", tenuta: { fase: "da-riprovare", ricevuta: "RIC-B" } },
    ];
    const dopo = applicaFaseARicevuta(immagini, "RIC-B", "recuperata");
    assert.deepEqual(dopo[0].tenuta, { fase: "da-riprovare", ricevuta: "RIC-A" }, "la card A non cambia");
    assert.deepEqual(dopo[1].tenuta, { fase: "recuperata" }, "solo la card con RIC-B e' recuperata");
  });

  it("una sola card viene toccata, mai due", () => {
    const immagini: Img[] = [
      { id: "x", tenuta: { fase: "da-riprovare", ricevuta: "R1" } },
      { id: "x", tenuta: { fase: "da-riprovare", ricevuta: "R2" } },
      { id: "x", tenuta: { fase: "da-riprovare", ricevuta: "R3" } },
    ];
    const dopo = applicaFaseARicevuta(immagini, "R2", "in-corso");
    const inCorso = dopo.filter((i) => i.tenuta.fase === "in-corso");
    assert.equal(inCorso.length, 1);
    assert.equal((inCorso[0].tenuta as { ricevuta?: string }).ricevuta, "R2");
  });

  it("una ricevuta OBSOLETA (nessuna card la mostra piu') non aggiorna niente", () => {
    const immagini: Img[] = [
      { id: "a", tenuta: { fase: "da-riprovare", ricevuta: "R1" } },
      { id: "b", tenuta: { fase: "recuperata" } },
      { id: "c", tenuta: { fase: "non-salvata" } },
    ];
    const dopo = applicaFaseARicevuta(immagini, "R-VECCHIA", "recuperata");
    assert.deepEqual(dopo, immagini, "una risposta tardiva su una ricevuta sparita e' inerte");
  });

  it("un rifiuto definitivo ('non-ripetibile') diventa 'non-salvata' sulla card giusta", () => {
    const immagini: Img[] = [
      { id: "a", tenuta: { fase: "da-riprovare", ricevuta: "R1" } },
      { id: "b", tenuta: { fase: "da-riprovare", ricevuta: "R2" } },
    ];
    const dopo = applicaFaseARicevuta(immagini, "R1", "non-ripetibile");
    assert.deepEqual(dopo[0].tenuta, { fase: "non-salvata" }, "avviso resta, riprova via");
    assert.deepEqual(dopo[1].tenuta, { fase: "da-riprovare", ricevuta: "R2" }, "l'altra non si tocca");
  });
});
