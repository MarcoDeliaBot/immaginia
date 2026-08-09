import assert from "node:assert/strict";
import test from "node:test";

import { offreIlCampo, scontoAllaCassa } from "../src/features/premi/sconti";
import { mesiTotali } from "../src/features/premi/premi";

// ─────────────────────────────────────────────────────────────────────────────
// CHE SCONTO ARRIVA ALLA CASSA (blocco L5, 8/8)
//
// Questa regola decide **quanto paga una persona**, e fino all'8/8 viveva
// dentro una rotta `server-only`: nessuna prova poteva importarla, quindi
// nessuna prova poteva vederla sbagliare. Le due cose che sbagliate costano
// soldi veri sono qui sotto, ognuna col suo caso:
//
//   · il premio in mesi applicato all'ANNUALE regalerebbe un anno intero per un
//     invito (il tetto dichiarato è 12 mesi, diventerebbe 12 ANNI);
//   · buono e campo insieme fanno **rifiutare la sessione da Stripe**, cioè un
//     pagamento che non si apre — e lo scopriremmo dal primo cliente.
// ─────────────────────────────────────────────────────────────────────────────

test("senza mesi maturati si offre il campo per il codice", () => {
  assert.deepEqual(scontoAllaCassa({ mesiMaturati: 0, periodicita: "mensile" }), {
    tipo: "campo",
  });
  assert.deepEqual(scontoAllaCassa({ mesiMaturati: 0, periodicita: "annuale" }), {
    tipo: "campo",
  });
});

test("con dei mesi maturati, sul mensile vince il premio", () => {
  assert.deepEqual(scontoAllaCassa({ mesiMaturati: 3, periodicita: "mensile" }), {
    tipo: "premio",
    mesi: 3,
  });
});

test("⚠️ sull'ANNUALE il premio in mesi non si applica MAI", () => {
  // Un buono al 100% copre la PRIMA FATTURA: su un annuale è un anno intero.
  // Con il tetto a 12 mesi, applicarlo qui varrebbe fino a dodici anni di Pro
  // regalati per degli inviti.
  for (const mesi of [1, 3, 12]) {
    assert.deepEqual(scontoAllaCassa({ mesiMaturati: mesi, periodicita: "annuale" }), {
      tipo: "campo",
    });
  }
});

test("e chi sceglie l'anno il campo del codice ce l'ha comunque", () => {
  // Corollario che rende la regola generosa invece che punitiva: proprio
  // perché il premio non si applica, l'annuale non resta senza niente.
  assert.ok(offreIlCampo(scontoAllaCassa({ mesiMaturati: 12, periodicita: "annuale" })));
});

test("il buono e il campo non capitano mai insieme", () => {
  // È il vincolo di Stripe, ed è quello che rende la funzione ESCLUSIVA invece
  // di restituire due booleani che qualcuno può mettere a `true` tutti e due.
  for (const mesi of [0, 1, 5, 12]) {
    for (const periodicita of ["mensile", "annuale"] as const) {
      const s = scontoAllaCassa({ mesiMaturati: mesi, periodicita });
      const conBuono = s.tipo === "premio";
      assert.notEqual(conBuono, offreIlCampo(s), `${mesi}/${periodicita}`);
    }
  }
});

test("un numero storto non produce un buono storto", () => {
  // Se `mesiTotali` un giorno tornasse qualcosa di strano, il danno non deve
  // essere un coupon con `duration_in_months` assurdo: deve essere nessun
  // coupon. Un buono sbagliato è un addebito sbagliato.
  for (const brutto of [-1, -12, Number.NaN, Number.POSITIVE_INFINITY, 0.4]) {
    assert.deepEqual(
      scontoAllaCassa({ mesiMaturati: brutto, periodicita: "mensile" }),
      { tipo: "campo" },
      String(brutto),
    );
  }
  // 2,9 mesi non esistono: si arrotonda per difetto, mai per eccesso — il
  // verso sbagliato regalerebbe un mese che nessuno ha guadagnato.
  assert.deepEqual(scontoAllaCassa({ mesiMaturati: 2.9, periodicita: "mensile" }), {
    tipo: "premio",
    mesi: 2,
  });
});

test("⚠️ il massimo che può arrivare qui è 24 mesi, e non è un refuso", () => {
  // Scritta cercando 12 e trovando 24. NON è un difetto: `mesiTotali` dichiara
  // che «i due programmi si sommano fra loro», quindi 12 di inviti + 12 di
  // segnalazioni. Ma i due tetti da 12 stanno scritti ognuno accanto al suo
  // programma e la SOMMA non sta scritta da nessuna parte — e 24 mesi di Pro
  // regalati fanno ~190 € a persona. Questa prova è il posto dove quel numero
  // esiste: se un giorno diventasse 36 senza che nessuno l'abbia deciso, si
  // vede qui invece che a fine anno.
  const tanti = mesiTotali(999, 999);
  assert.equal(tanti, 24);
  const s = scontoAllaCassa({ mesiMaturati: tanti, periodicita: "mensile" });
  assert.deepEqual(s, { tipo: "premio", mesi: 24 });
  // E la metà degli inviti da sola resta ai suoi dodici.
  assert.equal(mesiTotali(999, 0), 12);
});
