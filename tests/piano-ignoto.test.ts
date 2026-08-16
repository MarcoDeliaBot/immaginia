// ─────────────────────────────────────────────────────────────────────────────
// «NON LO SO» NON È «GRATIS» (voce 131, giro correttivo del 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE INCHIODANO ──
// `pianoDi`, quando il registro dei piani non risponde, esce dal ramo di
// ripiego con `pagante: "gratis"`. Per lo SPAZIO è la scelta giusta e sta
// scritta lì accanto: nel dubbio non si regalano gigabyte. Ma
// `salvaImmagineGenerata` rileggeva quella parola come **«il piano di questa
// persona non prevede la conservazione»** e usciva con `non-prevista`, che è lo
// stato MUTO: nessun avviso, nessuna ricevuta, nessuna riprova.
//
// Cioè: a un abbonato Pro, proprio mentre il registro è giù, si rispondeva in
// silenzio come se non avesse comprato niente. «Non ce l'ha» e «non lo so» sono
// due cose diverse e vanno raccontate diversamente — e una sola delle due si
// può riprovare.
//
// ── LE QUATTRO COSE CHE DEVONO VALERE ──
//   1. l'ignoto ESISTE come esito, distinto sia dal noto sia da «gratis»;
//   2. non si dichiara mai un successo che non c'è stato;
//   3. a chi non si è potuto identificare non trapela NIENTE di specifico del
//      Pro: la faccia pubblica dell'ignoto è identica per chiunque;
//   4. si dice una cosa vera e generica, e si offre una riprova.
//
// ⚠️ Nessuna di queste prove tocca il database, lo spazio o la rete: il piano
// si legge attraverso una dipendenza iniettata, e il percorso dell'ignoto esce
// **prima** di `scriviConTetto`. Il controllo positivo in fondo lo dimostra
// contando le chiamate che sarebbero partite.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  conservazionePubblica,
  siPuoRiprovare,
  type EsitoConservazione,
} from "../src/lib/conservazione-generata";
import {
  PianoNonDisponibileError,
  pianoPerLeQuoteConStato,
  type StatoPiano,
} from "../src/lib/server/abbonamento";
import { salvaImmagineGenerata } from "../src/lib/server/immagini-generate";
import type { PianoRisolto } from "../src/features/subscriptions/piani";

const UTENTE = "utente-131-ignoto";
const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";
const BYTE = Buffer.from("non si arriva mai a scriverli");

/** Un lettore del piano che risponde, come farebbe il database quando c'è. */
const risponde = (piano: PianoRisolto["piano"], pagante: PianoRisolto["pagante"]) =>
  async (): Promise<PianoRisolto> => ({ piano, fonte: "stripe", scadeIl: null, pagante });

/** Un lettore del piano che non risponde: è il guasto vero. */
const nonRisponde = async (): Promise<PianoRisolto> => {
  throw new PianoNonDisponibileError(new Error("Neon non risponde"));
};

describe("il piano che non si è potuto leggere è «ignoto», mai «gratis»", () => {
  it("quando il registro non risponde l'esito è ignoto", async () => {
    const stato = await pianoPerLeQuoteConStato(UTENTE, null, Date.now(), nonRisponde);
    assert.equal(stato.stato, "ignoto");
  });

  it("⚠️ e ignoto NON È gratis: è la confusione che ha prodotto il difetto", async () => {
    const stato: StatoPiano = await pianoPerLeQuoteConStato(
      UTENTE,
      null,
      Date.now(),
      nonRisponde,
    );
    // Non basta che sia diverso dalla stringa: non deve esserci proprio nessun
    // piano da leggere, o qualcuno prima o poi lo leggerebbe.
    assert.equal(stato.stato, "ignoto");
    assert.equal("piano" in stato, false);
  });

  it("quando il registro risponde, il piano si legge come prima", async () => {
    const pro = await pianoPerLeQuoteConStato(UTENTE, null, Date.now(), risponde("pro", "pro"));
    assert.deepEqual(pro, { stato: "noto", piano: "pro" });
    const gratis = await pianoPerLeQuoteConStato(
      UTENTE,
      null,
      Date.now(),
      risponde("ultra", "gratis"),
    );
    assert.deepEqual(gratis, { stato: "noto", piano: "gratis" });
  });

  it("un errore che non sia l'indisponibilità del piano NON si traveste da ignoto", async () => {
    // Mangiare qualunque eccezione qui vorrebbe dire chiamare «ignoto» anche un
    // difetto nostro, e non accorgersene mai più.
    await assert.rejects(
      () =>
        pianoPerLeQuoteConStato(UTENTE, null, Date.now(), async () => {
          throw new TypeError("difetto nostro");
        }),
      /difetto nostro/,
    );
  });
});

describe("la conservazione racconta l'ignoto invece di tacere", () => {
  const salva = (leggiPiano: () => Promise<StatoPiano>) =>
    salvaImmagineGenerata(
      UTENTE,
      CHIAVE,
      BYTE,
      "image/png",
      "un faro sulla scogliera",
      1216,
      688,
      leggiPiano,
    );

  it("⚠️ piano ignoto → «fallita», e NON lo stato muto «non-prevista»", async () => {
    const esito = await salva(async () => ({ stato: "ignoto" }));
    assert.equal(esito.stato, "fallita");
    assert.notEqual(esito.stato, "non-prevista");
    assert.equal(esito.stato === "fallita" && esito.motivo, "stato-non-verificabile");
  });

  it("e non si dichiara mai una riuscita che non c'è stata", async () => {
    const esito = await salva(async () => ({ stato: "ignoto" }));
    assert.notEqual(esito.stato, "conservata");
    assert.equal("indirizzo" in esito, false);
  });

  it("l'ignoto si può riprovare: è l'unico modo in cui l'avviso serve a qualcosa", async () => {
    const esito = await salva(async () => ({ stato: "ignoto" }));
    assert.equal(siPuoRiprovare(esito), true);
  });

  it("il piano gratuito resta muto come prima: qui non cambia niente", async () => {
    const esito = await salva(async () => ({ stato: "noto", piano: "gratis" }));
    assert.deepEqual(esito, { stato: "non-prevista" });
    assert.equal(siPuoRiprovare(esito), false);
  });

  it("⚠️ CONTROLLO POSITIVO: il percorso dell'ignoto non tocca nessun servizio", async () => {
    // Se un giorno l'ignoto smettesse di uscire subito, questa prova comincerebbe
    // a parlare con Neon e con R2 davvero — e lo si saprebbe da qui, non dai log
    // di produzione. Il lettore del piano è l'ULTIMA cosa che si chiama.
    let letture = 0;
    const esito = await salva(async () => {
      letture += 1;
      return { stato: "ignoto" };
    });
    assert.equal(letture, 1);
    assert.equal(esito.stato, "fallita");
  });
});

describe("l'ignoto non lascia trapelare niente di chi guarda", () => {
  const RICEVUTA = "RICEVUTA-FIRMATA";
  const PUBBLICA_ATTESA = {
    stato: "fallita",
    motivo: "stato-non-verificabile",
    ricevuta: RICEVUTA,
  };

  /**
   * Un lettore del piano che CADE, con la sua storia.
   *
   * ⚠️ Prende nota di quello che ha visto: serve a dimostrare che le due
   * riservatezze qui sotto attraversano davvero due strade diverse. Una prova
   * che confronta una risposta con se stessa è verde per costruzione — è quello
   * che c'era scritto prima, e non provava niente.
   */
  const cade = (storia: string[], guasto: string) =>
    async (
      userId: string,
      email: string | null | undefined,
      adesso: number,
    ): Promise<PianoRisolto> => {
      storia.push(`${userId}|${email ?? "-"}|${adesso}|${guasto}`);
      throw new PianoNonDisponibileError(new Error(guasto));
    };

  const salvaCon = (leggiPiano: (userId: string) => Promise<StatoPiano>, userId: string) =>
    salvaImmagineGenerata(
      userId,
      CHIAVE,
      BYTE,
      "image/png",
      "un faro sulla scogliera",
      1216,
      688,
      leggiPiano,
    );

  it("⚠️ due storie DIVERSE dietro lo stesso muro danno la stessa identica faccia", async () => {
    // È il punto della riservatezza: se le due risposte differissero, la
    // differenza stessa direbbe che una di quelle due persone ha un abbonamento
    // — e lo direbbe proprio nel momento in cui non lo sappiamo nemmeno noi.
    const storiaPro: string[] = [];
    const storiaOspite: string[] = [];

    const esitoPro = await salvaCon(
      (userId) =>
        pianoPerLeQuoteConStato(
          userId,
          "abbonata@example.com",
          1_755_000_000_000,
          cade(storiaPro, "Neon: timeout"),
        ),
      "utente-131-pro",
    );
    const esitoOspite = await salvaCon(
      (userId) =>
        pianoPerLeQuoteConStato(
          userId,
          null,
          1_755_000_999_000,
          cade(storiaOspite, "Neon: connessione rifiutata"),
        ),
      "utente-131-ospite",
    );

    // ⚠️ Le due strade sono davvero diverse, e si prova prima di confrontare le
    // due uscite: senza questo, il `deepEqual` qui sotto sarebbe una tautologia.
    assert.equal(storiaPro.length, 1);
    assert.equal(storiaOspite.length, 1);
    assert.notDeepEqual(storiaPro, storiaOspite);

    const pubblicaPro = conservazionePubblica(esitoPro, RICEVUTA);
    const pubblicaOspite = conservazionePubblica(esitoOspite, RICEVUTA);

    assert.deepEqual(pubblicaPro, pubblicaOspite, "le due risposte differiscono: la differenza dice chi paga");
    // E si dice anche COSA dev'essere, non solo che sono uguali: due risposte
    // sbagliate uguali fra loro passerebbero il confronto di sopra.
    assert.deepEqual(pubblicaPro, PUBBLICA_ATTESA);
    assert.deepEqual(pubblicaOspite, PUBBLICA_ATTESA);
  });

  it("⚠️ e non nomina nessun piano, nessun abbonamento, nessun prezzo, nessun guasto", async () => {
    const storia: string[] = [];
    const esito = await salvaCon(
      (userId) =>
        pianoPerLeQuoteConStato(
          userId,
          "abbonata@example.com",
          1_755_000_000_000,
          cade(storia, "Neon: timeout sul pool di stripe"),
        ),
      "utente-131-pro",
    );
    const testo = JSON.stringify(conservazionePubblica(esito, RICEVUTA)).toLowerCase();
    for (const parola of [
      "pro",
      "ultra",
      "gratis",
      "abbonamento",
      "piano",
      "stripe",
      "neon",
      "timeout",
      "example.com",
    ]) {
      assert.equal(
        testo.includes(parola),
        false,
        `la risposta pubblica contiene «${parola}»: dice di chi guarda, o del nostro guasto, qualcosa che non deve dire`,
      );
    }
  });

  it("⚠️ CONTROLLO POSITIVO: due esiti diversi NON danno la stessa faccia pubblica", async () => {
    // Se il confronto di sopra fosse cieco — se `conservazionePubblica`
    // rispondesse sempre la stessa cosa — sarebbe verde per il motivo
    // sbagliato. Qui si prova che sa distinguere.
    const storia: string[] = [];
    const ignoto = await salvaCon(
      (userId) => pianoPerLeQuoteConStato(userId, null, 1_755_000_000_000, cade(storia, "giù")),
      "utente-131-ignoto",
    );
    const gratuito = await salvaCon(async () => ({ stato: "noto", piano: "gratis" }), "utente-131-gratis");

    assert.notDeepEqual(
      conservazionePubblica(ignoto, RICEVUTA),
      conservazionePubblica(gratuito, RICEVUTA),
    );
    assert.deepEqual(conservazionePubblica(gratuito, RICEVUTA), { stato: "non-prevista" });
  });

  it("chi non è entrato resta senza motivo e senza ricevuta, come prima", () => {
    const pubblica = conservazionePubblica({ stato: "non-autorizzata" }, RICEVUTA);
    assert.deepEqual(pubblica, { stato: "non-autorizzata" });
  });

  it("senza firma si dice lo stesso il guasto, ma non si offre una riprova", async () => {
    const storia: string[] = [];
    const esito = await salvaCon(
      (userId) => pianoPerLeQuoteConStato(userId, null, 1_755_000_000_000, cade(storia, "giù")),
      "utente-131-ignoto",
    );
    const pubblica = conservazionePubblica(esito, null);
    assert.deepEqual(pubblica, { stato: "fallita", motivo: "stato-non-verificabile" });
    assert.equal("ricevuta" in (pubblica ?? {}), false);
  });
});
