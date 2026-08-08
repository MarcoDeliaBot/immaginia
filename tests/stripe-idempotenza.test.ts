import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { soggettoDi } from "../src/lib/server/stripe-idempotenza";

// ─────────────────────────────────────────────────────────────────────────────
// LO STESSO EVENTO DI STRIPE NON SI ELABORA DUE VOLTE (8/8, blocco 4)
//
// Fino a oggi il webhook non aveva **nessuna** protezione, e Stripe ritenta: un
// `checkout.session.completed` riconsegnato faceva un secondo `INSERT` nella
// tabella `subscription` — cioè una seconda riga per lo stesso abbonamento. E
// quella tabella è quella contata per i 500 posti promozionali, quindi una riga
// doppia ruba un posto a 5,90 a qualcuno che avrebbe pagato.
//
// ⚠️ Quello che qui si può provare davvero è `soggettoDi`, che è pura. Il resto
// parla col database e in questo ambiente il database non c'è (`.env.local` ha
// un segnaposto al posto di Neon, misurato il 7/8). Per la forma del webhook —
// l'ordine prenota → lavora → libera, che è la parte in cui si sbaglia — ci sono
// le prove sul sorgente in fondo a questo file, e i cancelli in
// `check-roadmap-consistency.mjs`.
// ─────────────────────────────────────────────────────────────────────────────

const ev = (type: string, object: unknown) => ({ type, data: { object } });

test("il soggetto si prende da tre posti diversi, uno per famiglia di eventi", () => {
  // ⚠️ È l'unica logica vera di questo pezzo, ed è quella dove si sbaglia senza
  // accorgersene: prendere il campo sbagliato non dà un errore, dà `null` —
  // cioè la guardia sull'ordine spenta in silenzio.
  assert.equal(
    soggettoDi(ev("checkout.session.completed", { subscription: "sub_1", id: "cs_1" })),
    "sub_1",
    "dalla sessione si prende l'abbonamento, non l'id della sessione",
  );
  assert.equal(soggettoDi(ev("invoice.payment_succeeded", { subscription: "sub_2" })), "sub_2");
  assert.equal(soggettoDi(ev("invoice.payment_failed", { subscription: "sub_3" })), "sub_3");
  assert.equal(
    soggettoDi(ev("customer.subscription.deleted", { id: "sub_4" })),
    "sub_4",
    "gli eventi dell'abbonamento SONO l'abbonamento: sta nel loro id",
  );
  assert.equal(soggettoDi(ev("customer.subscription.updated", { id: "sub_5" })), "sub_5");
});

test("quando il soggetto non c'è si dice null, non si inventa", () => {
  // Una fattura non legata a un abbonamento (un addebito una tantum) esiste
  // davvero, e il webhook la lascia passare senza fare niente. Qui deve venire
  // fuori `null`, non una stringa qualunque.
  assert.equal(soggettoDi(ev("invoice.payment_succeeded", {})), null);
  assert.equal(soggettoDi(ev("checkout.session.completed", { subscription: null })), null);
  assert.equal(soggettoDi(ev("customer.subscription.updated", {})), null);
  assert.equal(soggettoDi(ev("qualcosa.di.mai.visto", { id: "x" })), null);
  assert.equal(soggettoDi(ev("invoice.payment_succeeded", { subscription: 42 })), null);
});

test("⚠️ un oggetto espanso non passa per una stringa", () => {
  // Stripe, con certe chiamate, restituisce l'abbonamento **espanso** come
  // oggetto invece che come identificativo. In quel caso `o.subscription` è un
  // oggetto: prenderlo per buono metterebbe «[object Object]» nel registro, e
  // la guardia sull'ordine non troverebbe mai niente.
  assert.equal(
    soggettoDi(ev("invoice.payment_succeeded", { subscription: { id: "sub_espanso" } })),
    null,
  );
});

// ── LA FORMA DEL WEBHOOK ────────────────────────────────────────────────────
// Qui si guarda il sorgente, e si dichiara: sono prove sulla FORMA, non sul
// comportamento. Il comportamento vuole un database e Stripe, e si verifica in
// produzione. Servono a impedire il difetto di sequenza, che è quello che si
// sbaglia rileggendo il codice fra un mese.
const rotta = readFileSync(
  new URL("../src/app/api/[[...route]]/subscriptions.ts", import.meta.url),
  "utf8",
);

test("⚠️ si prenota DOPO aver verificato la firma", () => {
  // Prenotare prima vorrebbe dire scrivere nel registro qualunque cosa arrivi
  // all'indirizzo, firmata o no: chiunque potrebbe riempire la tabella e — molto
  // peggio — far scartare a noi gli eventi veri che portano lo stesso
  // identificativo.
  const firma = rotta.indexOf("constructEvent");
  const prenota = rotta.indexOf("await prenotaEvento");
  assert.ok(firma > 0 && prenota > 0);
  assert.ok(prenota > firma, "la prenotazione precede la verifica della firma");
});

test("⚠️ il lavoro NON si marca come fatto prima di farlo", () => {
  // È la trappola vera di questo pezzo. Se un errore lasciasse la prenotazione
  // scritta, il ritentativo di Stripe verrebbe scartato dalla deduplica e il
  // pagamento non sarebbe registrato **mai più**: si passerebbe da «una riga
  // doppia» a «un abbonamento pagato che non esiste nel database».
  assert.match(rotta, /catch \(errore\) \{/);
  assert.match(rotta, /arrenditi\("Elaborazione fallita, riprova", 503\)/);
  assert.match(rotta, /await liberaEvento\(event\.id\)/);
});

test("una riconsegna risponde bene, un database giù risponde 503", () => {
  // Rispondere male a una riconsegna farebbe ritentare Stripe all'infinito su
  // un evento già elaborato. Rispondere bene quando il registro non è
  // raggiungibile farebbe perdere l'evento per sempre.
  assert.match(rotta, /if \(presa === "gia-visto"\) return c\.json\(.*200\)/);
  assert.match(rotta, /if \(presa === "database-giu"\)/);
  assert.match(rotta, /503/);
});

test("⚠️ i due rami che spostano la scadenza in avanti hanno la guardia", () => {
  // `customer.subscription.deleted` porta la fine del periodo un giorno nel
  // passato per togliere l'accesso. I due rami che riscrivono quella data —
  // la fattura pagata e l'aggiornamento dell'abbonamento — consegnati DOPO
  // riporterebbero dentro chi ha disdetto. Sono eventi diversi: la deduplica
  // non li vede, e serve una guardia sull'ordine.
  const guardie = rotta.match(/await cancellazionePiuRecente\(/g) ?? [];
  assert.equal(guardie.length, 2, `guardie trovate: ${guardie.length}, ne servono 2`);
});
