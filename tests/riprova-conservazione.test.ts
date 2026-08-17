// ─────────────────────────────────────────────────────────────────────────────
// LA RIPROVA RIPETE **SOLO** IL SALVATAGGIO (voce 131, 13/8).
//
// ── CHE COSA PROVA QUESTO FILE, E CHE COSA NO ──
// Prova la decisione: che si rimisuri il file invece di credere ai numeri che
// arrivano da fuori, che la chiave del primo tentativo arrivi intatta a chi
// scrive, e che i quattro esiti escano con il codice giusto.
//
// **Non** prova che R2 non scriva due volte: quello lo garantisce la chiave —
// da lei discende il nome dell'oggetto, e `scriviConTetto` trova la riga già
// confermata e salta il `PUT`. Qui si prova che la chiave non venga cambiata
// per strada, che è la parte che questo codice può rompere.
//
// ── ⚠️ E PROVA UNA COSA CHE SI DIMOSTRA CONTANDO I PARAMETRI ──
// «Nessun secondo addebito» non è una promessa scritta in un commento: è che
// `DipendenzeRiprova` **non ha un contatore**. La prova in fondo lo verifica
// sull'oggetto vero, così il giorno in cui qualcuno ce lo aggiunge — magari per
// simmetria con `consegnaImmagine`, che ce l'ha per una buona ragione sua —
// diventa rossa invece di far pagare due volte una persona in silenzio.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { EsitoConservazione } from "../src/lib/conservazione-generata";
import type { Misura } from "../src/lib/proporzioni-immagine";
import {
  riprovaConservazione,
  type DipendenzeRiprova,
} from "../src/lib/server/riprova-conservazione";

const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";
const BYTE = Buffer.from("finti byte di un PNG", "utf8");

/** Il testimone: registra con che cosa è stato chiamato chi conserva. */
const testimone = (
  risposta: EsitoConservazione | ((n: number) => EsitoConservazione),
  misura: Misura | null = { width: 1232, height: 688 },
) => {
  const chiamate: Array<{ chiave: string; misura: Misura; byte: number; prompt: string }> = [];
  let misure = 0;
  const dip: DipendenzeRiprova = {
    misura: async () => {
      misure += 1;
      return misura;
    },
    conserva: async (r) => {
      chiamate.push({
        chiave: r.chiave,
        misura: r.misura,
        byte: r.dati.length,
        prompt: r.prompt,
      });
      return typeof risposta === "function" ? risposta(chiamate.length) : risposta;
    },
  };
  return { dip, chiamate, misure: () => misure };
};

const richiesta = (chiave = CHIAVE) => ({
  dati: BYTE,
  contentType: "image/png",
  prompt: "un faro sulla scogliera",
  chiave,
});

describe("la riprova salva la stessa immagine, con la stessa chiave", () => {
  it("riuscita: 200, l'indirizzo esce, e a conservare è arrivata LA chiave", async () => {
    const { dip, chiamate, misure } = testimone({
      stato: "conservata",
      indirizzo: "/api/files/generate/u1/x.png",
    });
    const esito = await riprovaConservazione(richiesta(), dip);

    assert.equal(esito.stato, "conservata");
    assert.equal(esito.codice, 200);
    assert.deepEqual(esito.corpo, { ok: true, tenuta: "/api/files/generate/u1/x.png" });
    assert.equal(chiamate.length, 1);
    assert.equal(chiamate[0].chiave, CHIAVE);
    assert.equal(chiamate[0].byte, BYTE.length);
    assert.equal(misure(), 1);
  });

  it("⚠️ le misure sono quelle LETTE sul file, non quelle dichiarate da fuori", async () => {
    // I byte tornano dal browser, e ciò che torna da fuori non è una fonte:
    // queste misure finiscono nella riga del database e domani l'elenco le
    // ripete. È la stessa regola della voce 106, applicata all'altra metà.
    const { dip, chiamate } = testimone(
      { stato: "conservata", indirizzo: "/x" },
      { width: 896, height: 1184 },
    );
    await riprovaConservazione(richiesta(), dip);
    assert.deepEqual(chiamate[0].misura, { width: 896, height: 1184 });
  });

  it("un file illeggibile non si conserva, e non lo si prova nemmeno", async () => {
    const { dip, chiamate } = testimone({ stato: "conservata", indirizzo: "/x" }, null);
    const esito = await riprovaConservazione(richiesta(), dip);
    assert.equal(esito.stato, "non-misurabile");
    assert.equal(esito.codice, 422);
    // ⚠️ Zero chiamate: conservare qualcosa che non si è potuto leggere
    // vorrebbe dire mettere nell'elenco un file che nessuno sa che cos'è.
    assert.equal(chiamate.length, 0);
  });
});

describe("gli esiti che non sono una riuscita", () => {
  it("fallita: 503, con il motivo — «non ce l'ho fatta» si vede anche nei registri", async () => {
    const { dip } = testimone({ stato: "fallita", motivo: "spazio-pieno" });
    const esito = await riprovaConservazione(richiesta(), dip);
    assert.equal(esito.codice, 503);
    assert.deepEqual(esito.corpo, {
      ok: false,
      error: "conservazione-fallita",
      motivo: "spazio-pieno",
    });
  });

  it("⚠️ non prevista: 200 e nessun allarme, non un errore", async () => {
    // Se nel frattempo il piano è cambiato, la risposta giusta non è un guasto:
    // è «questo piano non tiene le immagini». Un 503 qui manderebbe a riprovare
    // all'infinito una cosa che non succederà.
    for (const stato of ["non-prevista", "non-autorizzata"] as const) {
      const { dip } = testimone({ stato });
      const esito = await riprovaConservazione(richiesta(), dip);
      assert.equal(esito.codice, 200, stato);
      assert.equal(esito.stato, "non-prevista", stato);
      assert.equal(esito.corpo.ok, false, stato);
    }
  });
});

describe("riprovare due volte non raddoppia niente", () => {
  it("la seconda riprova manda la STESSA chiave, e riceve lo stesso indirizzo", async () => {
    // È il caso del doppio clic e della persona impaziente. La chiave non si
    // rigenera fra un tentativo e l'altro: se lo facesse, il secondo scriverebbe
    // un secondo file, prenoterebbe una seconda volta i byte e aggiungerebbe una
    // seconda riga all'elenco — cioè la stessa immagine due volte, e due posti
    // del tetto mangiati.
    const { dip, chiamate } = testimone({
      stato: "conservata",
      indirizzo: "/api/files/generate/u1/stessa.png",
    });
    const primo = await riprovaConservazione(richiesta(), dip);
    const secondo = await riprovaConservazione(richiesta(), dip);

    assert.deepEqual(primo.corpo, secondo.corpo);
    assert.equal(chiamate.length, 2);
    assert.equal(chiamate[0].chiave, chiamate[1].chiave);
    assert.equal(chiamate[1].chiave, CHIAVE);
  });

  it("e due riprove partite insieme finiscono sulla stessa chiave", async () => {
    const { dip, chiamate } = testimone({ stato: "conservata", indirizzo: "/x" });
    await Promise.all([
      riprovaConservazione(richiesta(), dip),
      riprovaConservazione(richiesta(), dip),
    ]);
    assert.equal(new Set(chiamate.map((c) => c.chiave)).size, 1);
  });

  it("una riprova dopo un fallimento riparte dalla stessa chiave e può riuscire", async () => {
    const { dip, chiamate } = testimone((n) =>
      n === 1
        ? { stato: "fallita", motivo: "spazio-non-risponde" }
        : { stato: "conservata", indirizzo: "/api/files/generate/u1/finalmente.png" },
    );
    const primo = await riprovaConservazione(richiesta(), dip);
    const secondo = await riprovaConservazione(richiesta(), dip);
    assert.equal(primo.codice, 503);
    assert.equal(secondo.codice, 200);
    assert.equal(chiamate[0].chiave, chiamate[1].chiave);
  });
});

describe("⚠️ quello che questa funzione NON PUÒ fare", () => {
  it("il tipo non ha un contatore: aggiungerlo obbligatorio non compila", () => {
    // Prima riga di difesa, ed è del compilatore: `DipendenzeRiprova` ha due
    // membri. `consegnaImmagine` ne ha tre — misura, conserva, **conta** —
    // perché lì il fornitore ha appena lavorato e il costo è già nostro. Qui
    // non ha lavorato nessuno: l'operazione è la stessa di prima.
    const { dip } = testimone({ stato: "conservata", indirizzo: "/x" });
    assert.deepEqual(Object.keys(dip).sort(), ["conserva", "misura"]);
  });

  it("⚠️ e se un contatore glielo si PASSA lo stesso, non lo chiama", async () => {
    // ── PERCHÉ LA PROVA QUI SOPRA NON BASTA (13/8, trovato rileggendo) ──
    // Quella conta i membri di un oggetto costruito **dalla prova**: resta
    // verde anche se qualcuno aggiunge al tipo un `conta?` FACOLTATIVO e lo
    // chiama. Cioè proteggeva la prova, non il modulo.
    //
    // Questa gliene passa uno vero, in più, e pretende che resti a zero: da
    // qui in avanti «nessun secondo addebito» è una cosa misurata sul
    // comportamento, non dedotta da una firma.
    let contato = 0;
    const { dip, chiamate } = testimone({ stato: "conservata", indirizzo: "/x" });
    const conSpia = {
      ...dip,
      conta: async () => {
        contato += 1;
      },
      // E gli stessi nomi che userebbe una generazione, per lo stesso motivo.
      principale: async () => {
        contato += 100;
      },
      ripiego: async () => {
        contato += 100;
      },
    };
    await riprovaConservazione(richiesta(), conSpia);
    assert.equal(contato, 0, "ha chiamato qualcosa che non doveva chiamare");
    // Controllo positivo: la spia è agganciata davvero e saprebbe contare.
    await conSpia.conta();
    assert.equal(contato, 1, "la spia è rotta: non conterebbe nemmeno un addebito vero");
    // E il lavoro vero l'ha fatto: non è rimasta a zero perché non ha fatto niente.
    assert.equal(chiamate.length, 1);
  });

  it("e non riceve nessuna fonte: non ha da dove partire una generazione", async () => {
    // Nessun fornitore, nessun ripiego, nessun testo per il modello: i byte
    // arrivano già fatti. Se un giorno qualcuno aggiungesse una fonte qui, la
    // riga sopra e questa cadrebbero insieme.
    const { dip, chiamate } = testimone({ stato: "conservata", indirizzo: "/x" });
    const r = richiesta();
    await riprovaConservazione(r, dip);
    // I byte conservati sono ESATTAMENTE quelli entrati: non ne è nato nessun altro.
    assert.equal(chiamate[0].byte, r.dati.length);
    assert.deepEqual(Object.keys(r).sort(), ["chiave", "contentType", "dati", "prompt"]);
  });
});
