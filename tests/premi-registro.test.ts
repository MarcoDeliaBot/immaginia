import assert from "node:assert/strict";
import test from "node:test";

import {
  ePagante,
  eTipoEvento,
  statoDiUnInvito,
  vaScritto,
} from "../src/features/premi/registro";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DEGLI INVITI (blocco L6, 8/8)
//
// Fino all'8/8 lo stato di un invito era una colonna booleana riscritta in
// posto. Adesso è **l'ultimo fatto** di un elenco che si scrive solo in coda.
// Le prove qui sotto coprono le tre cose che, sbagliate, si vedono solo mesi
// dopo e in forma di reclamo:
//
//   · un fatto riconsegnato da Stripe non deve contare due volte né essere
//     rifiutato (il webhook ritenterebbe);
//   · un rimborso deve poter togliere un premio senza cancellare la traccia;
//   · l'ordine lo dà la SEQUENZA, non la data — due fatti nello stesso
//     millisecondo esistono, e ordinati per data escono a caso.
// ─────────────────────────────────────────────────────────────────────────────

test("i tipi ammessi sono tre, e nient'altro passa", () => {
  for (const buono of ["usato", "pagato", "annullato"]) assert.ok(eTipoEvento(buono));
  for (const brutto of ["", "PAGATO", "rimborsato", null, 3, undefined, {}]) {
    assert.ok(!eTipoEvento(brutto), String(brutto));
  }
});

test("il primo fatto di un invito può essere solo «usato»", () => {
  assert.ok(vaScritto(null, "usato"));
  // Un «pagato» su un invito che non esiste vuol dire che qualcuno ha pagato
  // senza aver mai usato un codice: è un dato sbagliato, non un premio.
  assert.ok(!vaScritto(null, "pagato"));
  assert.ok(!vaScritto(null, "annullato"));
});

test("un fatto ripetuto non si riscrive, e non è un errore", () => {
  // ⚠️ Stripe riconsegna gli eventi. Se un «pagato» ripetuto venisse
  // RIFIUTATO, il webhook risponderebbe male e Stripe ritenterebbe ancora:
  // il modo giusto di trattarlo è «non c'è niente da fare».
  assert.ok(!vaScritto("pagato", "pagato"));
  assert.ok(!vaScritto("usato", "usato"));
  assert.ok(!vaScritto("annullato", "annullato"));
});

test("un rimborso toglie il premio, e ci si può tornare", () => {
  assert.ok(vaScritto("usato", "pagato"));
  assert.ok(vaScritto("pagato", "annullato"));
  // Chi paga di nuovo dopo una contestazione risolta torna a contare.
  assert.ok(vaScritto("annullato", "pagato"));
  // E un uso revocato prima ancora di pagare è possibile (frode scoperta).
  assert.ok(vaScritto("usato", "annullato"));
});

test("conta solo l'ultimo fatto: è lui a dire se l'invito è pagante", () => {
  assert.ok(ePagante("pagato"));
  assert.ok(!ePagante("usato"));
  assert.ok(!ePagante("annullato"));
  assert.ok(!ePagante(null));
});

test("⚠️ l'ordine lo dà la sequenza, non l'ordine in cui arrivano le righe", () => {
  // Il database può restituire le righe come gli pare: la regola non deve
  // dipendere da quello.
  const eventi = [
    { tipo: "annullato" as const, seq: 30 },
    { tipo: "usato" as const, seq: 10 },
    { tipo: "pagato" as const, seq: 20 },
  ];
  assert.equal(statoDiUnInvito(eventi), "annullato");
  assert.equal(statoDiUnInvito([...eventi].reverse()), "annullato");
  assert.ok(!ePagante(statoDiUnInvito(eventi)));
});

test("un invito senza fatti non esiste, e non conta", () => {
  assert.equal(statoDiUnInvito([]), null);
  assert.ok(!ePagante(statoDiUnInvito([])));
});

test("la storia completa di un invito che vale un mese", () => {
  // Il giro vero, come lo scrive il webhook: usato → pagato.
  const storia: { tipo: "usato" | "pagato" | "annullato"; seq: number }[] = [];
  let seq = 0;
  const prova = (tipo: "usato" | "pagato" | "annullato") => {
    const precedente = statoDiUnInvito(storia);
    if (vaScritto(precedente, tipo)) storia.push({ tipo, seq: ++seq });
  };
  prova("pagato"); // arriva prima dell'uso: si ignora
  assert.equal(storia.length, 0);
  prova("usato");
  prova("usato"); // riconsegna
  prova("pagato");
  prova("pagato"); // riconsegna
  assert.equal(storia.length, 2);
  assert.ok(ePagante(statoDiUnInvito(storia)));
  prova("annullato"); // rimborso
  assert.equal(storia.length, 3);
  assert.ok(!ePagante(statoDiUnInvito(storia)));
  // ⚠️ E la traccia del pagamento è ancora lì: è tutto il punto del registro.
  assert.ok(storia.some((e) => e.tipo === "pagato"));
});
