// ─────────────────────────────────────────────────────────────────────────────
// LA RIPROVA SI PUÒ INTERROMPERE (voce 131, giro correttivo del 15/8).
//
// ── IL DIFETTO ──
// Le due riprove — quella di `/genera-immagini` e quella della barra
// dell'editor — scartavano la risposta tardiva con un contatore di tentativi,
// e quel contatore funzionava. Ma la richiesta HTTP precedente **restava in
// volo**: un data URL da megabyte che continua a salire mentre nessuno aspetta
// più la risposta. E su un componente smontato non c'era nemmeno lo scarto:
// nessuno azzerava il contatore quando la pagina se ne andava, quindi la
// risposta tardiva chiamava `setState` su una cosa che non c'è più.
//
// ── PERCHÉ UN MODULO SOLO, E NON DUE CORREZIONI GEMELLE ──
// La logica era scritta due volte, e il commento accanto lo diceva già: «due
// copie divergono al primo difetto corretto in una sola». Questo È quel
// difetto. La correzione vive in un posto solo, e quel posto è una funzione
// pura — senza React e senza DOM — così si può provare davvero invece che
// guardarla da lontano.
//
// ── COME SI PROVA, IN DUE MODI DIVERSI ──
// 1. **Il gestore, eseguito per intero** con un `invia` finto che rispetta il
//    segnale: interruzione, sostituzione, smontaggio, risposta tardiva.
// 2. **Il cablaggio dei due consumatori, letto con il COMPILATORE** TypeScript
//    e non con una `grep`: si cerca la `CallExpression` verso `fetch` con
//    quella rotta e si pretende che porti un `signal`. Una ricerca testuale
//    direbbe di sì anche per un commento, per una riga morta o per il file
//    sbagliato — ed è esattamente lo scambio che qui si vuole cogliere.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import ts from "typescript";

import {
  applicaSeStessaTenuta,
  creaGestoreRiprove,
  creaScattoRiprove,
  eInterruzione,
  type FaseRiprova,
  type RichiestaRiprova,
  type RispostaRiprova,
} from "../src/lib/riprova-tenuta-client";

const ID = "immagine-1";
const RICHIESTA: RichiestaRiprova = {
  ricevuta: "RICEVUTA-FIRMATA",
  data: "data:image/png;base64,AAAA",
  prompt: "un faro sulla scogliera",
};

const erroreInterruzione = () => {
  const e = new Error("The operation was aborted.");
  e.name = "AbortError";
  return e;
};

/** Registra ogni aggiornamento chiesto al componente. */
const banco = () => {
  const fasi: Array<{ id: string; fase: FaseRiprova }> = [];
  const recuperi: string[] = [];
  return {
    fasi,
    recuperi,
    aggiorna: (id: string, fase: FaseRiprova) => void fasi.push({ id, fase }),
    suRecupero: (id: string) => void recuperi.push(id),
  };
};

/**
 * Un `invia` che resta appeso e **rispetta il segnale**, come `fetch`.
 * Tiene i segnali ricevuti e la leva per far rispondere ogni tentativo.
 */
const inviaSospeso = () => {
  const segnali: AbortSignal[] = [];
  const rispondi: Array<(r: RispostaRiprova) => void> = [];
  const invia = (_r: RichiestaRiprova, segnale: AbortSignal): Promise<RispostaRiprova> => {
    segnali.push(segnale);
    return new Promise<RispostaRiprova>((risolvi, rifiuta) => {
      rispondi.push(risolvi);
      if (segnale.aborted) {
        rifiuta(erroreInterruzione());
        return;
      }
      segnale.addEventListener("abort", () => rifiuta(erroreInterruzione()));
    });
  };
  return { invia, segnali, rispondi };
};

/**
 * Un `invia` che IGNORA il segnale e risponde comunque.
 *
 * ⚠️ Serve a separare due cose che altrimenti si coprirebbero a vicenda:
 * l'interruzione e la proprietà del tentativo. Anche se la richiesta non si
 * fermasse, una risposta di un tentativo superato non deve toccare lo stato.
 */
const inviaSordo = () => {
  const rispondi: Array<(r: RispostaRiprova) => void> = [];
  const invia = (): Promise<RispostaRiprova> =>
    new Promise<RispostaRiprova>((risolvi) => void rispondi.push(risolvi));
  return { invia, rispondi };
};

/** Lascia girare le micro-attività in sospeso. */
const respiro = () => new Promise((r) => setTimeout(r, 0));

describe("il gestore della riprova crea e passa un segnale", () => {
  it("chi invia riceve un AbortSignal, e all'inizio non è interrotto", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();

    assert.equal(rete.segnali.length, 1);
    assert.ok(rete.segnali[0] instanceof AbortSignal);
    assert.equal(rete.segnali[0].aborted, false);
    assert.deepEqual(b.fasi, [{ id: ID, fase: "in-corso" }]);
  });

  it("⚠️ un tentativo nuovo INTERROMPE quello di prima", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    void gestore.riprova(ID, RICHIESTA);
    await respiro();

    assert.equal(rete.segnali.length, 2);
    assert.equal(rete.segnali[0].aborted, true, "la prima richiesta è rimasta in volo");
    assert.equal(rete.segnali[1].aborted, false);
    // L'invariante che va conservata: mai due richieste vive sulla stessa immagine.
    assert.equal(gestore.attive, 1);
  });

  it("⚠️ lo smontaggio interrompe quello che sta ancora viaggiando", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    gestore.smonta();
    await respiro();

    assert.equal(rete.segnali[0].aborted, true);
    assert.equal(gestore.attive, 0);
  });

  it("l'interruzione esplicita di una sola immagine non tocca le altre", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova("a", RICHIESTA);
    void gestore.riprova("b", RICHIESTA);
    await respiro();
    gestore.interrompi("a");
    await respiro();

    assert.equal(rete.segnali[0].aborted, true);
    assert.equal(rete.segnali[1].aborted, false);
    assert.equal(gestore.inCorso("a"), false);
    assert.equal(gestore.inCorso("b"), true);
  });
});

describe("un'interruzione non è un guasto, e una risposta superata non è il presente", () => {
  it("⚠️ l'AbortError NON diventa un errore da mostrare", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    gestore.smonta();
    await respiro();

    // Se l'interruzione passasse per il ramo dell'errore, qui ci sarebbe un
    // «da-riprovare»: un cartello di guasto per una cosa che abbiamo deciso noi.
    assert.deepEqual(b.fasi, [{ id: ID, fase: "in-corso" }]);
  });

  it("`eInterruzione` riconosce l'annullamento e non si beve gli altri errori", () => {
    assert.equal(eInterruzione(erroreInterruzione()), true);
    assert.equal(eInterruzione(new Error("rete giù")), false);
    assert.equal(eInterruzione(new TypeError("difetto nostro")), false);
    assert.equal(eInterruzione(null), false);
  });

  it("⚠️ una risposta tardiva non può riscrivere lo stato, nemmeno se dice «riuscita»", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    void gestore.riprova(ID, RICHIESTA); // il tentativo 2 prende possesso
    await respiro();

    // Adesso risponde il PRIMO, e dice che è andata bene: è il caso peggiore,
    // perché un successo tardivo cancellerebbe dallo schermo il presente vero.
    rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await respiro();

    assert.deepEqual(b.recuperi, [], "un tentativo superato ha avvisato di un recupero");
    assert.deepEqual(
      b.fasi.map((f) => f.fase),
      ["in-corso", "in-corso"],
      "un tentativo superato ha riscritto lo stato",
    );
  });

  it("dopo lo smontaggio non parte e non aggiorna più niente", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    gestore.smonta();
    await gestore.riprova(ID, RICHIESTA);

    assert.deepEqual(b.fasi, []);
    assert.equal(rete.rispondi.length, 0);
  });
});

describe("la riprova che riesce, e quella che non riesce", () => {
  it("la riuscita porta a «recuperata» e avvisa una volta sola", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    const corsa = gestore.riprova(ID, RICHIESTA);
    await respiro();
    rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await corsa;

    assert.deepEqual(
      b.fasi.map((f) => f.fase),
      ["in-corso", "recuperata"],
    );
    assert.deepEqual(b.recuperi, [ID]);
    assert.equal(gestore.attive, 0);
  });

  it("un secondo no torna a offrire la riprova, invece di lasciare a mani vuote", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    const corsa = gestore.riprova(ID, RICHIESTA);
    await respiro();
    rete.rispondi[0]({ ok: false, corpo: { ok: false } });
    await corsa;

    assert.deepEqual(
      b.fasi.map((f) => f.fase),
      ["in-corso", "da-riprovare"],
    );
    assert.deepEqual(b.recuperi, []);
  });

  it("un 200 con `ok:false` non è una riuscita: «non prevista» arriva così", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    const corsa = gestore.riprova(ID, RICHIESTA);
    await respiro();
    rete.rispondi[0]({ ok: true, corpo: { ok: false } });
    await corsa;

    assert.equal(b.fasi.at(-1)?.fase, "da-riprovare");
    assert.deepEqual(b.recuperi, []);
  });
});


// ═══════════════════════════════════════════════════════════════════════════
// IL CANCELLO DEL PULSANTE: UNA PRESSIONE PER VOLTA, PER IMMAGINE
//
// ⚠️ IL DIFETTO BLOCCANTE CHE QUESTE PROVE INCHIODANO (giro correttivo 15/8).
// Portando la riprova nel modulo condiviso, la guardia sincrona che i due
// consumatori avevano — un `Set` e un `ref` letti nell'istante del clic — è
// stata tolta e sostituita dall'annullamento: «la seconda pressione annulla la
// prima, quindi resta al massimo una richiesta viva». È vero, e non basta.
//
// `abort()` chiude la richiesta DAL LATO DEL BROWSER, e la chiude **dopo** che
// è partita: due pressioni dentro lo stesso fotogramma mandano due richieste al
// server, e il server le vede tutte e due. La prova in browser lo misura da lì
// — conta le richieste che arrivano alla rotta — e pretende che sia UNA. Chi ci
// mette le mani dopo di noi lo capisce meglio da qui: la proprietà che si
// promette a chi usa il prodotto non è «una connessione viva», è **una
// richiesta**.
// ═══════════════════════════════════════════════════════════════════════════

describe("due pressioni nello stesso fotogramma sono UNA richiesta sola", () => {
  it("⚠️ il doppio clic manda una richiesta, non due annullate a vicenda", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });
    const scatto = creaScattoRiprove(gestore);

    // ⚠️ NESSUN `await` in mezzo: è esattamente il doppio clic vero. React non
    // ha ancora ridisegnato, `disabled` non è ancora effettivo, e le due
    // pressioni leggono lo stesso stato.
    scatto.premi(ID, RICHIESTA);
    scatto.premi(ID, RICHIESTA);
    await respiro();

    assert.equal(
      rete.segnali.length,
      1,
      "sono partite due richieste: il server ne conta due, e annullarne una dopo non la disfa",
    );
    assert.equal(rete.segnali[0].aborted, false, "l'unica richiesta partita è stata annullata");
    assert.equal(gestore.attive, 1);
    assert.deepEqual(b.fasi, [{ id: ID, fase: "in-corso" }]);
  });

  it("la seconda pressione lo dice: `premi` torna `false` invece di tacere", () => {
    const b = banco();
    const rete = inviaSospeso();
    const scatto = creaScattoRiprove(creaGestoreRiprove({ invia: rete.invia, ...b }));

    assert.equal(scatto.premi(ID, RICHIESTA), true);
    assert.equal(scatto.premi(ID, RICHIESTA), false);
    assert.equal(scatto.inVolo(ID), true);
  });

  it("⚠️ il cancello è PER IMMAGINE: due immagini diverse partono tutte e due", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const scatto = creaScattoRiprove(creaGestoreRiprove({ invia: rete.invia, ...b }));

    scatto.premi("a", RICHIESTA);
    scatto.premi("b", RICHIESTA);
    await respiro();

    // Un cancello globale sarebbe una regressione silenziosa su
    // `/genera-immagini`, dove le immagini in elenco sono tante.
    assert.equal(rete.segnali.length, 2, "il cancello ha fermato un'immagine diversa");
    assert.equal(scatto.inVolo("a"), true);
    assert.equal(scatto.inVolo("b"), true);
  });

  it("finita la prima, si può premere ancora: il cancello non si incastra", async () => {
    const b = banco();
    const rete = inviaSordo();
    const scatto = creaScattoRiprove(creaGestoreRiprove({ invia: rete.invia, ...b }));

    scatto.premi(ID, RICHIESTA);
    await respiro();
    rete.rispondi[0]({ ok: false, corpo: { ok: false } });
    await respiro();

    assert.equal(scatto.inVolo(ID), false, "il cancello è rimasto chiuso dopo la risposta");
    assert.equal(scatto.premi(ID, RICHIESTA), true);
    await respiro();
    assert.equal(rete.rispondi.length, 2);
  });

  it("e si riapre anche quando il tentativo viene annullato", async () => {
    const b = banco();
    const rete = inviaSospeso();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });
    const scatto = creaScattoRiprove(gestore);

    scatto.premi(ID, RICHIESTA);
    await respiro();
    gestore.interrompi(ID);
    await respiro();

    // Un cancello che non si riapre dopo un annullamento spegnerebbe la
    // riprova per sempre, e in silenzio: è il modo peggiore di rompersi.
    assert.equal(scatto.inVolo(ID), false);
    assert.equal(scatto.premi(ID, RICHIESTA), true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// INTERROMPERE REVOCA LA PROPRIETÀ, NON SOLO LA CONNESSIONE
//
// ⚠️ `interrompi` chiudeva il controllore e lo toglieva dalla mappa, ma
// lasciava intatto il NUMERO del tentativo. Con un `invia` che rispetta il
// segnale non si vede: la promessa viene rifiutata e non arriva mai al fondo.
// Ma `abort()` non è una garanzia che ci arrivi qualcun altro — un `invia`
// scritto senza segnale, o una risposta già letta, risolvono lo stesso — e a
// quel punto il tentativo annullato si ritrovava ancora **corrente**, e
// scriveva sullo schermo dopo che qualcuno l'aveva chiuso.
// ═══════════════════════════════════════════════════════════════════════════

describe("un tentativo interrotto non è più il tentativo corrente", () => {
  it("⚠️ un `invia` sordo al segnale non aggiorna più niente dopo `interrompi`", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    gestore.interrompi(ID);
    // Il caso peggiore: torna e dice che è andata benissimo.
    rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await respiro();

    assert.deepEqual(b.recuperi, [], "un tentativo annullato ha avvisato di un recupero");
    assert.deepEqual(
      b.fasi.map((f) => f.fase),
      ["in-corso"],
      "un tentativo annullato ha riscritto lo stato dopo essere stato chiuso",
    );
  });

  it("e nemmeno un guasto postumo: nessun cartello rosso dopo l'annullamento", async () => {
    const b = banco();
    const rifiuta: Array<(e: unknown) => void> = [];
    const gestore = creaGestoreRiprove({
      // Sordo al segnale, e finisce male: il rifiuto NON è un AbortError.
      invia: () => new Promise<RispostaRiprova>((_r, no) => void rifiuta.push(no)),
      ...b,
    });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    gestore.interrompi(ID);
    rifiuta[0](new Error("rete giù"));
    await respiro();

    assert.deepEqual(
      b.fasi.map((f) => f.fase),
      ["in-corso"],
      "un tentativo annullato ha mostrato il proprio guasto",
    );
  });

  it("CONTROLLO POSITIVO: senza annullamento quella stessa risposta aggiorna eccome", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    const corsa = gestore.riprova(ID, RICHIESTA);
    await respiro();
    rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await corsa;

    // Se questa fosse muta come le due di sopra, quelle non proverebbero
    // niente: sarebbero verdi perché non arriva mai niente, non perché
    // qualcuno ferma quello che arriva.
    assert.deepEqual(b.fasi.map((f) => f.fase), ["in-corso", "recuperata"]);
    assert.deepEqual(b.recuperi, [ID]);
  });

  it("dopo un'interruzione si riparte, e il tentativo nuovo aggiorna", async () => {
    const b = banco();
    const rete = inviaSordo();
    const gestore = creaGestoreRiprove({ invia: rete.invia, ...b });

    void gestore.riprova(ID, RICHIESTA);
    await respiro();
    gestore.interrompi(ID);
    const seconda = gestore.riprova(ID, RICHIESTA);
    await respiro();
    rete.rispondi[1]({ ok: true, corpo: { ok: true } });
    await seconda;

    assert.equal(b.fasi.at(-1)?.fase, "recuperata");
    assert.deepEqual(b.recuperi, [ID]);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// LA BARRA DELL'EDITOR: IL RISULTATO DI A NON ENTRA NELLO STATO DI B
//
// ⚠️ IL DIFETTO. Lì lo stato è uno solo — l'ultima immagine generata — e la
// riprova era registrata sotto una CHIAVE COSTANTE. Bastava questo: la riprova
// dell'immagine A ancora in volo, si genera l'immagine B, B non riesce a
// salvarsi, A torna dicendo «riuscita» — e il gestore, non avendo modo di
// sapere che lo schermo mostra un'altra immagine, scriveva «recuperata» su B.
// A chi guarda si diceva che B è al sicuro. B non è al sicuro.
//
// La proprietà si ricava dalla RICEVUTA FIRMATA, che è ciò che identifica
// davvero quella conservazione — non da un contatore nostro e non da una
// costante.
// ═══════════════════════════════════════════════════════════════════════════

/** Il cablaggio della barra, ridotto all'osso: uno stato solo, il gestore vero. */
const barraEditor = () => {
  type Tenuta = { readonly ricevuta: string; readonly fase: FaseRiprova };
  let tenuta: Tenuta | null = null;
  const rete = inviaSordo();
  const gestore = creaGestoreRiprove({
    invia: rete.invia,
    aggiorna: (id, fase) => {
      tenuta = applicaSeStessaTenuta(tenuta, id, fase);
    },
  });
  const scatto = creaScattoRiprove(gestore);
  return {
    rete,
    gestore,
    /** Arriva un'immagine nuova: la precedente esce di scena, e con lei il suo tentativo. */
    genera: (ricevuta: string) => {
      const uscente = tenuta?.ricevuta ?? null;
      if (uscente) gestore.interrompi(uscente);
      tenuta = { ricevuta, fase: "da-riprovare" };
    },
    premi: () => {
      if (tenuta?.fase !== "da-riprovare") return;
      scatto.premi(tenuta.ricevuta, RICHIESTA);
    },
    stato: () => tenuta as Tenuta | null,
  };
};

describe("la riprova di un'immagine non tocca lo stato di un'altra", () => {
  it("⚠️ A in volo, arriva B, A risponde «riuscita»: B NON diventa salvata", async () => {
    const barra = barraEditor();
    barra.genera("RICEVUTA-A");
    barra.premi();
    await respiro();

    barra.genera("RICEVUTA-B");
    // Il caso peggiore, di nuovo: A torna e dice che è andata bene.
    barra.rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await respiro();

    assert.equal(barra.stato()?.ricevuta, "RICEVUTA-B");
    assert.equal(
      barra.stato()?.fase,
      "da-riprovare",
      "il risultato della riprova di A ha dichiarato salvata l'immagine B",
    );
  });

  it("e nemmeno il guasto di A si traveste da guasto di B", async () => {
    const barra = barraEditor();
    barra.genera("RICEVUTA-A");
    barra.premi();
    await respiro();
    barra.genera("RICEVUTA-B");
    barra.rete.rispondi[0]({ ok: false, corpo: { ok: false } });
    await respiro();

    assert.equal(barra.stato()?.ricevuta, "RICEVUTA-B");
    assert.equal(barra.stato()?.fase, "da-riprovare");
  });

  it("CONTROLLO POSITIVO: se B non arriva, A aggiorna la SUA immagine", async () => {
    const barra = barraEditor();
    barra.genera("RICEVUTA-A");
    barra.premi();
    await respiro();
    barra.rete.rispondi[0]({ ok: true, corpo: { ok: true } });
    await respiro();

    assert.deepEqual(barra.stato(), { ricevuta: "RICEVUTA-A", fase: "recuperata" });
  });

  it("`applicaSeStessaTenuta` guarda la ricevuta, e nient'altro", () => {
    const a = { ricevuta: "A", fase: "da-riprovare" as FaseRiprova, prompt: "un faro" };
    assert.deepEqual(applicaSeStessaTenuta(a, "A", "recuperata"), {
      ricevuta: "A",
      fase: "recuperata",
      prompt: "un faro",
    });
    assert.equal(applicaSeStessaTenuta(a, "B", "recuperata"), a);
    assert.equal(applicaSeStessaTenuta(null, "A", "recuperata"), null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// IL CABLAGGIO DEI DUE CONSUMATORI, LETTO DAL COMPILATORE
//
// ⚠️ PERCHÉ QUESTE PROVE SONO STATE IRRIGIDITE (giro correttivo del 15/8).
// La prima versione accettava troppo, e un controllo che accetta troppo è un
// bollino verde che non dice niente:
//   · «fra le opzioni c'è un `signal`» passava anche con `signal: undefined`,
//     o col segnale di un controllore che non annulla niente;
//   · «da qualche parte nel file si legge `.smonta`» passava anche se lo
//     smontaggio fosse stato in un altro effetto o in una riga morta;
//   · «esiste un `useEffect` che crea il gestore» passava anche con un SECONDO
//     gestore creato altrove — cioè col difetto che l'effetto esiste per
//     evitare.
// Adesso si pretende il LEGAME: quel `signal` è il parametro di `invia`, quel
// `smonta()` è la pulizia di quell'effetto, e il gestore è uno solo.
// ═══════════════════════════════════════════════════════════════════════════

const CONSUMATORI = [
  "src/app/(marketing)/genera-immagini/genera-client.tsx",
  "src/features/editor/components/ai-sidebar.tsx",
] as const;

const albero = (percorso: string) =>
  ts.createSourceFile(
    percorso,
    readFileSync(percorso, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

const visita = (nodo: ts.Node, f: (n: ts.Node) => void): void => {
  f(nodo);
  nodo.forEachChild((figlio) => visita(figlio, f));
};

/** Le chiamate a `fetch` dirette alla rotta della riprova, e nient'altro. */
const chiamateAllaRiprova = (nodo: ts.Node): ts.CallExpression[] => {
  const trovate: ts.CallExpression[] = [];
  visita(nodo, (n) => {
    if (!ts.isCallExpression(n)) return;
    if (!ts.isIdentifier(n.expression) || n.expression.text !== "fetch") return;
    const primo = n.arguments[0];
    if (
      primo &&
      ts.isStringLiteral(primo) &&
      primo.text.includes("/api/ai/immagini/riprova")
    ) {
      trovate.push(n);
    }
  });
  return trovate;
};

/** Tutte le chiamate a quella funzione: `nome(...)`. */
const chiamateA = (nodo: ts.Node, nome: string): ts.CallExpression[] => {
  const trovate: ts.CallExpression[] = [];
  visita(nodo, (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === nome) {
      trovate.push(n);
    }
  });
  return trovate;
};

/** Tutte le chiamate a un METODO con quel nome: `qualcosa.nome(...)`. */
const chiamateAlMetodo = (nodo: ts.Node, nome: string): ts.CallExpression[] => {
  const trovate: ts.CallExpression[] = [];
  visita(nodo, (n) => {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.name.text === nome
    ) {
      trovate.push(n);
    }
  });
  return trovate;
};

/** Gli `useEffect` che costruiscono il gestore. Ne deve esistere uno. */
const effettiCheCreanoIlGestore = (sf: ts.SourceFile): ts.CallExpression[] =>
  chiamateA(sf, "useEffect").filter(
    (e) => e.arguments[0] && chiamateA(e.arguments[0], "creaGestoreRiprove").length > 0,
  );

/**
 * ⚠️ IL CANCELLO NON BASTA: CONTA LA CHIAVE CON CUI SI PREME (giro del 15/8).
 *
 * «Esiste una chiamata a `premi`» passava anche con la chiave costante. Ma la
 * costante NON fa il danno che qui si raccontava: «il ritorno della prima
 * riprova si prende lo stato della seconda» è il difetto **già chiuso** — la
 * storia scritta accanto ad `applicaSeStessaTenuta`, di quando l'aggiornamento
 * non guardava la ricevuta. Adesso la guardia c'è, e sotto una costante è LEI
 * a rifiutare: `corrente.ricevuta !== id` nella barra dell'editor, e in
 * `genera-client.tsx` nessuna immagine ha `x.id === "tenuta"`. Così non arriva
 * più NIENTE — né «in-corso», né «recuperata», né il ritorno a «da-riprovare».
 * La riprova parte davvero, ma resta MUTA: lo schermo tiene la fase vecchia e
 * chi guarda non sa che è successo qualcosa. Provato, non dedotto: col mutante
 * `premi("tenuta", …)` al posto della ricevuta, l'intera `test:unit` restava
 * verde, 3567 prove su 3567.
 *
 * Adesso si pretende la CHIAVE, e la si pretende NEL PUNTO GIUSTO: si parte dal
 * `data-testid` del pulsante, si legge il suo `onClick`, si trova la funzione
 * che quel gestore nomina, e solo lì dentro si cerca `premi`. Così una chiamata
 * giusta scritta altrove non salva più il file; e un commento non è un nodo
 * dell'albero, quindi non viene nemmeno visto.
 */
const CABLAGGIO_DEL_PULSANTE = {
  "src/app/(marketing)/genera-immagini/genera-client.tsx": {
    testid: "genera-tenuta-riprova",
    // Il RICEVITORE del cancello. `premi` conta solo se è questo oggetto a
    // riceverla: un `.premi()` di tutt'altra cosa non è il cancello della
    // riprova, e non deve né salvare il file né farlo rosso.
    cancello: ["scatto", "current"],
    // Qui il cancello è di TUTTA la pagina e le immagini sono molte: la chiave
    // è l'identità dell'immagine premuta. ⚠️ Correzione C: la RICEVUTA firmata,
    // non `image.id` (posizione+prompt), che collide dopo una rimozione o con
    // due prompt uguali — allora una risposta anche obsoleta aggiornerebbe più
    // immagini o quella sbagliata. Come nella barra dell'editor, l'identità è
    // la ricevuta.
    identita: ["image", "tenuta", "ricevuta"],
  },
  "src/features/editor/components/ai-sidebar.tsx": {
    testid: "ai-tenuta-riprova",
    cancello: ["scattoTenuta", "current"],
    // Qui l'immagine è una sola alla volta, ma non è sempre la stessa: la
    // chiave è la ricevuta firmata, non il posto che occupa.
    identita: ["tenuta", "ricevuta"],
  },
} as const;

/** Gli attributi degli elementi JSX che portano quel `data-testid`. */
const attributiColTestid = (sf: ts.SourceFile, testid: string): ts.JsxAttributes[] => {
  const trovati: ts.JsxAttributes[] = [];
  visita(sf, (n) => {
    if (!ts.isJsxSelfClosingElement(n) && !ts.isJsxOpeningElement(n)) return;
    for (const p of n.attributes.properties) {
      if (!ts.isJsxAttribute(p)) continue;
      if (!ts.isIdentifier(p.name) || p.name.text !== "data-testid") continue;
      const valore = p.initializer;
      if (valore && ts.isStringLiteral(valore) && valore.text === testid) {
        trovati.push(n.attributes);
      }
    }
  });
  return trovati;
};

/** I nomi delle funzioni che quell'`onClick` chiama. */
const gestoriDellOnClick = (attributi: ts.JsxAttributes): string[] => {
  const nomi: string[] = [];
  for (const p of attributi.properties) {
    if (!ts.isJsxAttribute(p)) continue;
    if (!ts.isIdentifier(p.name) || p.name.text !== "onClick") continue;
    const valore = p.initializer;
    if (!valore || !ts.isJsxExpression(valore) || !valore.expression) continue;
    visita(valore.expression, (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        nomi.push(n.expression.text);
      }
    });
  }
  return nomi;
};

/**
 * Le funzioni dichiarate con quel nome. `useCallback(fn, [])` non è la
 * funzione: la funzione è il suo primo argomento.
 */
const funzioniDichiarate = (sf: ts.SourceFile, nome: string): ts.Node[] => {
  const trovate: ts.Node[] = [];
  visita(sf, (n) => {
    if (!ts.isVariableDeclaration(n)) return;
    if (!ts.isIdentifier(n.name) || n.name.text !== nome) return;
    const valore = n.initializer;
    if (!valore) return;
    if (ts.isArrowFunction(valore) || ts.isFunctionExpression(valore)) {
      trovate.push(valore);
      return;
    }
    if (ts.isCallExpression(valore) && valore.arguments.length > 0) {
      trovate.push(valore.arguments[0]);
    }
  });
  return trovate;
};

/**
 * `a.b.c` letto come ["a", "b", "c"]. Torna `null` per tutto ciò che non è un
 * accesso a proprietà: una stringa costante, una chiamata, un numero.
 */
const percorsoDellAccesso = (n: ts.Expression): string[] | null => {
  if (ts.isIdentifier(n)) return [n.text];
  if (ts.isPropertyAccessExpression(n)) {
    const radice = percorsoDellAccesso(n.expression);
    return radice ? [...radice, n.name.text] : null;
  }
  return null;
};

/**
 * Le pressioni **di quel cancello**: `scatto.current?.premi(…)`, e non un
 * `.premi()` qualunque. Il ricevitore si legge come percorso, così l'`?.` non
 * cambia niente e un omonimo su un altro oggetto non entra nel conto.
 */
const pressioniDelCancello = (
  nodo: ts.Node,
  cancello: readonly string[],
): ts.CallExpression[] => {
  const trovate: ts.CallExpression[] = [];
  visita(nodo, (n) => {
    if (!ts.isCallExpression(n)) return;
    if (!ts.isPropertyAccessExpression(n.expression)) return;
    if (n.expression.name.text !== "premi") return;
    const ricevitore = percorsoDellAccesso(n.expression.expression);
    if (ricevitore === null || ricevitore.length !== cancello.length) return;
    if (!ricevitore.every((pezzo, i) => pezzo === cancello[i])) return;
    trovate.push(n);
  });
  return trovate;
};

describe("il cablaggio dei due consumatori, letto dal compilatore", () => {
  for (const percorso of CONSUMATORI) {
    it(`${percorso}: importa il modulo condiviso invece di riscriverlo`, () => {
      const sf = albero(percorso);
      let importa = false;
      visita(sf, (n) => {
        if (
          ts.isImportDeclaration(n) &&
          ts.isStringLiteral(n.moduleSpecifier) &&
          n.moduleSpecifier.text.includes("riprova-tenuta-client")
        ) {
          importa = true;
        }
      });
      assert.ok(importa, "non importa il gestore condiviso: la logica è di nuovo duplicata");
    });

    it(`${percorso}: UN SOLO gestore, in UN SOLO effetto, con dipendenze vuote`, () => {
      const sf = albero(percorso);

      // ⚠️ «Esiste un \`useEffect\` che crea il gestore» non basta: passerebbe
      // anche con un SECONDO gestore creato al primo render, cioè col difetto
      // che l'effetto esiste per evitare. Se ne pretende **uno**.
      const creazioni = chiamateA(sf, "creaGestoreRiprove");
      assert.equal(
        creazioni.length,
        1,
        `il file costruisce ${creazioni.length} gestori: ne serve esattamente uno`,
      );

      const effetti = effettiCheCreanoIlGestore(sf);
      assert.equal(
        effetti.length,
        1,
        "il gestore non nasce dentro un \`useEffect\`: al rimontaggio resterebbe quello già smontato",
      );
      assert.equal(
        chiamateA(effetti[0].arguments[0]!, "creaGestoreRiprove").length,
        1,
        "l'effetto costruisce più di un gestore",
      );
      // E il cancello del pulsante nasce lì, da QUEL gestore: uno creato altrove
      // guarderebbe le richieste di un gestore che non è quello che parte.
      assert.equal(
        chiamateA(effetti[0].arguments[0]!, "creaScattoRiprove").length,
        1,
        "il cancello del pulsante non nasce nello stesso effetto del gestore",
      );

      const dipendenze = effetti[0].arguments[1];
      assert.ok(
        dipendenze && ts.isArrayLiteralExpression(dipendenze),
        "l'effetto del gestore non dichiara un array di dipendenze",
      );
      assert.equal(
        dipendenze.elements.length,
        0,
        `le dipendenze dell'effetto non sono vuote (${dipendenze.elements.length}): il gestore si ricreerebbe, e con lui si perderebbe il tentativo in volo`,
      );
    });

    it(`${percorso}: \`smonta()\` sta nella PULIZIA di quell'effetto, non da qualche parte nel file`, () => {
      // ⚠️ La versione di prima cercava un accesso a \`.smonta\` ovunque nel
      // file: sarebbe passata con lo smontaggio in un altro effetto, in una
      // funzione mai chiamata, o in un ramo morto. Quello che conta è che sia
      // la pulizia **di questo** effetto, perché è l'unica che React esegue
      // quando la pagina se ne va.
      const sf = albero(percorso);
      const [effetto] = effettiCheCreanoIlGestore(sf);
      assert.ok(effetto, "nessun \`useEffect\` costruisce il gestore");

      const callback = effetto.arguments[0];
      assert.ok(
        callback &&
          (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) &&
          ts.isBlock(callback.body),
        "l'effetto del gestore non ha un corpo a blocco: la pulizia non si può leggere",
      );
      const corpo = (callback as ts.ArrowFunction).body as ts.Block;

      // Il \`return\` DIRETTO dell'effetto: uno annidato dentro un'altra
      // funzione non è la pulizia di niente.
      const ritorni = corpo.statements.filter(ts.isReturnStatement);
      assert.equal(
        ritorni.length,
        1,
        `l'effetto del gestore ha ${ritorni.length} \`return\` diretti: la pulizia dev'essere una sola`,
      );
      const pulizia = ritorni[0].expression;
      assert.ok(
        pulizia && (ts.isArrowFunction(pulizia) || ts.isFunctionExpression(pulizia)),
        "l'effetto del gestore non restituisce una funzione di pulizia",
      );
      assert.ok(
        chiamateAlMetodo(pulizia, "smonta").length >= 1,
        "la pulizia dell'effetto non CHIAMA \`smonta()\`: la richiesta sopravvive alla pagina che l'ha chiesta",
      );
    });

    it(`${percorso}: il \`signal\` della fetch È il parametro di \`invia\`, non un omonimo`, () => {
      // ⚠️ La versione di prima si accontentava di una proprietà CHIAMATA
      // \`signal\`: sarebbe passata con \`signal: undefined\`, con un
      // \`signal\` preso da un'altra variabile, o con quello di un controllore
      // che non annulla niente. Il legame che conta è uno: quel valore è il
      // segnale che il gestore consegna a chi invia.
      const sf = albero(percorso);
      const [creazione] = chiamateA(sf, "creaGestoreRiprove");
      assert.ok(creazione, "il file non costruisce nessun gestore");

      const dipendenze = creazione.arguments[0];
      assert.ok(
        dipendenze && ts.isObjectLiteralExpression(dipendenze),
        "\`creaGestoreRiprove\` non riceve un oggetto di dipendenze",
      );
      const invia = dipendenze.properties.find(
        (p): p is ts.PropertyAssignment =>
          ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === "invia",
      );
      assert.ok(invia, "le dipendenze del gestore non hanno un \`invia\`");

      const funzione = invia.initializer;
      assert.ok(
        ts.isArrowFunction(funzione) || ts.isFunctionExpression(funzione),
        "\`invia\` non è una funzione scritta lì: il legame col segnale non è leggibile",
      );
      const parametri = (funzione as ts.ArrowFunction).parameters;
      assert.equal(
        parametri.length,
        2,
        `\`invia\` prende ${parametri.length} parametri: il segnale è il secondo`,
      );
      const nome = parametri[1].name;
      assert.ok(ts.isIdentifier(nome), "il secondo parametro di \`invia\` non è un identificatore");
      const legame = nome.text;

      // ⚠️ E nessuno RICOPRE quel nome fra il parametro e la \`fetch\`: se lo
      // facesse, l'identificatore che si legge là sotto non sarebbe più questo.
      let dichiarazioni = 0;
      visita(funzione, (n) => {
        if (
          (ts.isParameter(n) || ts.isVariableDeclaration(n) || ts.isBindingElement(n)) &&
          ts.isIdentifier(n.name) &&
          n.name.text === legame
        ) {
          dichiarazioni += 1;
        }
      });
      assert.equal(
        dichiarazioni,
        1,
        `«${legame}» è dichiarato ${dichiarazioni} volte dentro \`invia\`: quello che arriva alla fetch potrebbe essere un altro`,
      );

      const dentro = chiamateAllaRiprova(funzione);
      assert.equal(
        dentro.length,
        1,
        `dentro \`invia\` ci sono ${dentro.length} chiamate alla rotta della riprova, e ne serve una`,
      );
      assert.equal(
        chiamateAllaRiprova(sf).length,
        1,
        "la rotta della riprova è chiamata anche fuori da \`invia\`: quella chiamata non ha nessun segnale",
      );

      const opzioni = dentro[0].arguments[1];
      assert.ok(
        opzioni && ts.isObjectLiteralExpression(opzioni),
        "la \`fetch\` della riprova non ha un oggetto di opzioni",
      );
      const segnale = opzioni.properties.find(
        (p) => p.name && ts.isIdentifier(p.name) && p.name.text === "signal",
      );
      assert.ok(segnale, "la \`fetch\` della riprova parte senza \`signal\`");

      if (ts.isShorthandPropertyAssignment(segnale)) {
        assert.equal(segnale.name.text, legame);
      } else {
        assert.ok(
          ts.isPropertyAssignment(segnale),
          "\`signal\` non è una proprietà con un valore leggibile",
        );
        const valore = segnale.initializer;
        assert.ok(
          ts.isIdentifier(valore),
          `\`signal\` non è un identificatore: vale \`${valore.getText()}\``,
        );
        assert.equal(
          valore.text,
          legame,
          `\`signal\` vale «${valore.text}», che non è il parametro «${legame}» di \`invia\``,
        );
      }
    });

    it(`${percorso}: il pulsante passa dal cancello, e con la chiave giusta`, () => {
      // Il doppio clic si ferma solo se la guardia è SINCRONA nell'istante del
      // clic. Chiamare \`riprova\` dal gestore dell'evento la salta.
      const sf = albero(percorso);
      const atteso = CABLAGGIO_DEL_PULSANTE[percorso];

      assert.equal(
        chiamateAlMetodo(sf, "riprova").length,
        0,
        "il consumatore chiama \`riprova\` direttamente, scavalcando il cancello del doppio clic",
      );

      // ── DAL PULSANTE ALLA CHIAMATA, SENZA SALTI ──
      // \`chiamateAlMetodo(sf, "premi").length >= 1\` accettava troppo: bastava
      // una pressione QUALSIASI, con QUALSIASI chiave, in QUALSIASI punto del
      // file. Qui il legame si percorre: pulsante → \`onClick\` → funzione.
      const pulsanti = attributiColTestid(sf, atteso.testid);
      assert.equal(
        pulsanti.length,
        1,
        `i pulsanti con data-testid="${atteso.testid}" sono ${pulsanti.length}: ne serve esattamente uno`,
      );

      const nominati = gestoriDellOnClick(pulsanti[0]);
      assert.equal(
        nominati.length,
        1,
        `l'\`onClick\` del pulsante chiama ${nominati.length} funzioni: ne serve esattamente una`,
      );

      const gestori = funzioniDichiarate(sf, nominati[0]);
      assert.equal(
        gestori.length,
        1,
        `\`${nominati[0]}\` non è dichiarata una volta sola: non si sa quale funzione premerebbe`,
      );

      // ⚠️ NON «UNA SOLA \`premi\` IN TUTTO IL FILE» (rifinitura del 15/8).
      //
      // La versione di prima contava \`chiamateAlMetodo(sf, "premi")\` e ne
      // pretendeva UNA. Ma quella non è l'invariante: un secondo pulsante di
      // riprova legittimo — stesso cancello, stessa identità — o un \`.premi()\`
      // di tutt'altro oggetto la facevano rossa senza che niente fosse rotto.
      // Provato prima di toccarla: tre varianti legittime, tre rossi.
      //
      // Quello che conta è un'altra cosa, e sono due: il gestore DI QUESTO
      // pulsante arriva al cancello, e OGNI pressione di quel cancello porta
      // l'identità giusta. Il ricevitore fa da filtro, così un \`.premi()\`
      // estraneo non è né una salvezza né una condanna.
      const pressioni = pressioniDelCancello(gestori[0], atteso.cancello);
      assert.ok(
        pressioni.length >= 1,
        `\`${nominati[0]}\` non preme mai \`${atteso.cancello.join(".")}.premi\`: dal pulsante non si arriva al cancello`,
      );

      // ── E LA CHIAVE È L'IDENTITÀ, NON UNA COSTANTE ──
      // Su TUTTE le pressioni del cancello, non solo su quella del pulsante:
      // una seconda pressione è ammessa, sbagliarle la chiave no.
      const tutte = pressioniDelCancello(sf, atteso.cancello);
      assert.ok(
        tutte.length >= 1,
        `il file non preme mai \`${atteso.cancello.join(".")}.premi\``,
      );
      for (const pressione of tutte) {
        const argomenti = pressione.arguments;
        assert.ok(argomenti.length >= 1, "\`premi\` è chiamata senza chiave");
        const chiave = argomenti[0];
        const percorsoChiave = percorsoDellAccesso(chiave);
        const letta = percorsoChiave === null ? chiave.getText() : percorsoChiave.join(".");
        assert.deepEqual(
          percorsoChiave,
          [...atteso.identita],
          `la chiave di \`premi\` è \`${letta}\` invece di \`${atteso.identita.join(".")}\`: con una chiave che non è l'identità l'aggiornamento non riconosce più nessuno — \`corrente.ricevuta !== id\` — e la riprova parte ma resta MUTA, con lo schermo fermo sulla fase vecchia`,
        );
      }
    });
  }
});
