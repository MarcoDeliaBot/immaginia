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
  MODALITA_AMMESSE,
  leggiModalita,
  ULTRA_ACQUISTABILE,
  pianiVendibili,
  diagnosiModalitaDa,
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

describe("⛔ la modalità arriva dall'ambiente, e nel dubbio è CHIUSA", () => {
  // ⚠️ Dal 10/8 lo stato non è più scritto nel codice: è la variabile
  // `MODALITA_VENDITE`, solo lato server. Questa è la funzione che la legge, e
  // l'unico errore che non può fare è **aprire per sbaglio**: un refuso in un
  // pannello di configurazione non deve poter mettere in vendita un prodotto.
  const STORTI = [
    undefined,
    null,
    "",
    "   ",
    "Aperte",
    "APERTE",
    " aperte",
    "aperte ",
    "aperto",
    "open",
    "true",
    "1",
    "si",
    "collaudo?",
    "spente;aperte",
    0,
    1,
    true,
    {},
    [],
    ["aperte"],
  ];

  it("i tre valori giusti si leggono", () => {
    // Controllo positivo del gruppo: senza, «spente» sarebbe una risposta che
    // vale per tutto e le prove qui sotto non direbbero niente.
    for (const m of MODALITA_AMMESSE) assert.equal(leggiModalita(m), m, m);
  });

  it("⚠️ e TUTTO il resto è «spente»", () => {
    for (const v of STORTI) {
      assert.equal(leggiModalita(v), "spente", JSON.stringify(v) ?? String(v));
    }
  });

  it("⚠️ quindi il pubblico non compra mai per un valore storto", () => {
    for (const v of STORTI) {
      assert.equal(venditeAlPubblico(leggiModalita(v)), false, String(v));
      assert.deepEqual([...pianiVendibili(leggiModalita(v))], [], String(v));
      assert.equal(
        puoAprireLaCassa({ modo: leggiModalita(v), piano: "pro", ruolo: "superuser" }).ok,
        false,
        String(v),
      );
    }
  });

  it("solo «aperte» apre al pubblico", () => {
    assert.equal(venditeAlPubblico(leggiModalita("aperte")), true);
    assert.equal(venditeAlPubblico(leggiModalita("collaudo")), false);
    assert.equal(venditeAlPubblico(leggiModalita("spente")), false);
  });

  it("la diagnosi distingue «non impostata» da «scritta male»", () => {
    // Si comportano allo stesso modo e sono opposte per chi deve capire perché
    // la cassa non si apre: un pannello che le confonde manda a cercare nel
    // posto sbagliato.
    assert.deepEqual(diagnosiModalitaDa(undefined), {
      effettiva: "spente",
      assente: true,
      ripiegata: false,
    });
    assert.deepEqual(diagnosiModalitaDa("   "), {
      effettiva: "spente",
      assente: true,
      ripiegata: false,
    });
    assert.deepEqual(diagnosiModalitaDa("Aperte"), {
      effettiva: "spente",
      assente: false,
      ripiegata: true,
    });
    assert.deepEqual(diagnosiModalitaDa("collaudo"), {
      effettiva: "collaudo",
      assente: false,
      ripiegata: false,
    });
  });
});
