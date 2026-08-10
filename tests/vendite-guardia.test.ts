// Prove della guardia che apre la cassa (10/8).
//
// Perché contano più della media: questa è la funzione che, sbagliata, **non dà
// nessun errore**. Non rompe una pagina, non fa cadere una prova, non scrive
// niente nei registri: apre una cassa viva a qualcuno che non doveva aprirla, e
// ce ne accorgiamo dall'estratto conto. Per questo le combinazioni sono provate
// tutte invece che a campione — tre modalità × quattro tipi di persona × due
// piani — e per questo la regola è **pura**: senza server e senza database si
// può girare per intero.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { puoAprireLaCassa } from "@/lib/server/vendite-guardia";
import {
  MODALITA_VENDITE,
  ULTRA_ACQUISTABILE,
  pianiVendibili,
  venditeAlPubblico,
  type ModalitaVendite,
} from "@/features/prezzi/listino";

const MODI: ModalitaVendite[] = ["spente", "collaudo", "aperte"];
const PERSONE = [null, "user", "admin", "superuser"];

const apre = (modo: ModalitaVendite, ruolo: string | null, piano: "pro" | "ultra" = "pro") =>
  puoAprireLaCassa({ modo, piano, ruolo }).ok;

describe("⛔ vendite spente: non si compra, e non c'è nessuna eccezione", () => {
  it("nessuno passa, nemmeno il superuser", () => {
    for (const ruolo of PERSONE) {
      assert.equal(apre("spente", ruolo), false, `pro / ${ruolo}`);
      assert.equal(apre("spente", ruolo, "ultra"), false, `ultra / ${ruolo}`);
    }
  });

  it("e il motivo è «spente», non un rifiuto generico", () => {
    const e = puoAprireLaCassa({ modo: "spente", piano: "pro", ruolo: "superuser" });
    assert.equal(e.ok, false);
    assert.equal(e.ok === false && e.motivo, "spente");
  });
});

describe("⚠️ collaudo: la cassa si apre SOLO per il superuser", () => {
  it("il superuser compra il Pro", () => {
    // Il controllo positivo di tutto il gruppo: senza questa riga «chiuso» per
    // tutti sarebbe una risposta che vale sempre, e le prove qui sotto non
    // direbbero niente.
    assert.equal(apre("collaudo", "superuser"), true);
  });

  it("l'anonimo no", () => assert.equal(apre("collaudo", null), false));
  it("un utente qualunque no", () => assert.equal(apre("collaudo", "user"), false));

  it("⚠️ e nemmeno un `admin`: «il mio account amministratore» è uno solo", () => {
    // Non è pignoleria: il collaudo apre una cassa **live**. Il ruolo `admin`
    // si può assegnare dal pannello, il `superuser` no — lo mette solo la
    // migrazione, all'email di Marco.
    assert.equal(apre("collaudo", "admin"), false);
  });

  it("un ruolo inventato non vale", () => {
    for (const finto of ["Superuser", "SUPERUSER", "super", "superuser ", "owner", ""]) {
      assert.equal(apre("collaudo", finto), false, finto);
    }
  });

  it("e il motivo distingue «non è per te» da «è tutto chiuso»", () => {
    const e = puoAprireLaCassa({ modo: "collaudo", piano: "pro", ruolo: "user" });
    assert.equal(e.ok === false && e.motivo, "solo-collaudo");
  });
});

describe("vendite aperte: compra chiunque", () => {
  it("anche l'anonimo — il nome glielo chiede la cassa, non questa regola", () => {
    for (const ruolo of PERSONE) assert.equal(apre("aperte", ruolo), true, String(ruolo));
  });
});

describe("⛔ l'Ultra non si vende, e non dipende dalla modalità", () => {
  it("in nessuna modalità e per nessuno", () => {
    for (const modo of MODI) {
      for (const ruolo of PERSONE) {
        assert.equal(apre(modo, ruolo, "ultra"), false, `${modo} / ${ruolo}`);
      }
    }
  });

  it("e nell'elenco dei vendibili non c'è mai", () => {
    assert.equal(ULTRA_ACQUISTABILE, false);
    for (const modo of MODI) assert.equal(pianiVendibili(modo).includes("ultra"), false, modo);
  });

  it("⚠️ ma il Pro sì, o l'elenco sarebbe vuoto per il motivo sbagliato", () => {
    assert.deepEqual([...pianiVendibili("collaudo")], ["pro"]);
    assert.deepEqual([...pianiVendibili("aperte")], ["pro"]);
    assert.deepEqual([...pianiVendibili("spente")], []);
  });

  it("il rifiuto dell'Ultra a cassa aperta dice che è il PIANO, non la modalità", () => {
    const e = puoAprireLaCassa({ modo: "aperte", piano: "ultra", ruolo: null });
    assert.equal(e.ok === false && e.motivo, "piano-non-vendibile");
  });
});

describe("⚠️ il pubblico vede la cassa aperta solo quando lo è davvero", () => {
  it("in collaudo il sito pubblico si comporta come a vendite spente", () => {
    assert.equal(venditeAlPubblico("collaudo"), false);
    assert.equal(venditeAlPubblico("spente"), false);
    assert.equal(venditeAlPubblico("aperte"), true);
  });

  it("il piano gratuito non è una cosa che si «compra»", () => {
    assert.equal(apre("aperte", "superuser", "gratis" as "pro"), false);
  });
});

describe("⛔ lo stato scritto nel codice", () => {
  it("è uno dei tre", () => assert.ok(MODI.includes(MODALITA_VENDITE), MODALITA_VENDITE));

  it("e NON è «aperte»: il pubblico non compra finché Marco non lo autorizza", () => {
    // ⚠️ È scritta come «non aperte» e non come «uguale a spente», di proposito.
    // Un'asserzione sul valore esatto costringerebbe a modificarla per fare un
    // collaudo — cioè a cambiare una prova per far passare una consegna, che è
    // il gesto da cui nascono le prove che non provano più niente. Quella che
    // conta è l'unica proprietà che Marco ha chiesto di tenere ferma: la cassa
    // non è aperta al pubblico. `collaudo` e `spente` la rispettano tutte e due;
    // `aperte` la rompe, ed è esattamente il giorno in cui questa riga deve
    // fermare la consegna e farsi togliere di proposito.
    assert.notEqual(MODALITA_VENDITE, "aperte");
    assert.equal(venditeAlPubblico(MODALITA_VENDITE), false);
  });
});
