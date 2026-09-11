// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DI CINQUE AL GIORNO: LA SOGLIA, E COSA SUCCEDE QUANDO CEDE
// (voce 36, 15/8).
//
// ── DUE DIFETTI, IN DUE TEMPI ──
// 1. Il conteggio viveva in una mappa in memoria (`lib/rate-limit.ts`): in
//    serverless ogni istanza ha la sua, quindi «cinque al giorno» diventava
//    cinque al giorno PER ISTANZA. È stato portato nel database, che è uno solo.
// 2. E non bastava: contare e poi scrivere sono due gesti, e fra i due si
//    infila chiunque. Sei richieste simultanee scrivevano sei righe con un
//    tetto di cinque — misurato in `tests/contatti-quota-concorrenza.test.ts`.
//    Adesso conteggio e scrittura sono una dipendenza sola.
//
// ── COSA PROVA QUESTO FILE, E COSA NO ──
// Qui: la SOGLIA esatta, il fallimento chiuso, e che i due limiti restino due.
// La concorrenza sta nel file di fianco; che il lock venga chiesto davvero, in
// `tests/contatti-quota.mock-test.ts`.
//
// Il limitatore in memoria NON è stato tolto: resta come freno alla raffica —
// vede i tentativi che non diventano righe, e risponde senza toccare il
// database. I due guardano cose diverse e servono entrambi.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  LIMITE_GIORNALIERO,
  ORE_LIMITE_GIORNALIERO,
  type ChiPuoContattare,
} from "../src/lib/contatti";
import {
  creaRichiestaContatto,
  type DatiRichiesta,
  type DipendenzeInvio,
  type EsitoScrittura,
} from "../src/lib/server/contatti-store";

const MESSAGGIO = "Ciao, mi servirebbe una locandina per un concerto a maggio.";

const banco = (modifiche: Partial<DipendenzeInvio> = {}) => {
  const conteggi = { scritture: 0, notifiche: 0, registrazioni: 0, limiteMemoria: 0 };
  const visti: Array<{ dati: DatiRichiesta; tetto: { limite: number; ore: number } }> = [];
  const deps: DipendenzeInvio = {
    preferenzaDi: async () => "tutti" as ChiPuoContattare,
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    consumaLimite: async () => {
      conteggi.limiteMemoria += 1;
      return { allowed: true, retryAfter: 0 };
    },
    scriviSottoIlTetto: async (dati, tetto) => {
      conteggi.scritture += 1;
      visti.push({ dati, tetto });
      return { esito: "scritta" as const };
    },
    notifica: async () => {
      conteggi.notifiche += 1;
    },
    registra: () => {
      conteggi.registrazioni += 1;
    },
    ...modifiche,
  };
  return { deps, conteggi, visti };
};

const invia = (deps: DipendenzeInvio) =>
  creaRichiestaContatto(
    {
      mittenteId: "cliente",
      destinatarioId: "creator",
      motivo: "lavoro",
      messaggio: MESSAGGIO,
    },
    deps,
  );

// ── 1 · IL CONTROLLO POSITIVO ────────────────────────────────────────────────
test("il tetto viene passato all'operazione che scrive, con i suoi due numeri", async () => {
  const { deps, conteggi, visti } = banco();
  const esito = await invia(deps);

  assert.equal(esito.ok, true);
  assert.equal(conteggi.scritture, 1);
  assert.equal(conteggi.notifiche, 1);
  // Senza questa riga, un tetto che nessuno passa alla scrittura darebbe verde
  // a tutte le prove sotto: basterebbe non applicarlo mai.
  assert.deepEqual(
    visti[0]?.tetto,
    { limite: LIMITE_GIORNALIERO, ore: ORE_LIMITE_GIORNALIERO },
    "il tetto non è arrivato all'operazione che scrive",
  );
  assert.equal(LIMITE_GIORNALIERO, 5);
  assert.equal(ORE_LIMITE_GIORNALIERO, 24);
});

// ── 2 · LA SOGLIA ESATTA, SU UN'IMPLEMENTAZIONE DI RIFERIMENTO ──────────────
// ⚠️ Il tetto non lo decide più `creaRichiestaContatto`: lo decide chi scrive,
// perché è l'unico che può farlo con la serratura in mano. La soglia si prova
// quindi su un'implementazione del contratto — conta, confronta, scrive.
const conRighe = (gia: number) => {
  const righe = new Array(gia).fill(0).map((_, i) => ({ mittenteId: "cliente", n: i }));
  const scriviSottoIlTetto = async (
    dati: DatiRichiesta,
    tetto: { limite: number; ore: number },
  ): Promise<EsitoScrittura> => {
    const quante = righe.filter((r) => r.mittenteId === dati.mittenteId).length;
    if (quante >= tetto.limite) return { esito: "tetto", attesaSecondi: 900 };
    righe.push({ mittenteId: dati.mittenteId, n: righe.length });
    return { esito: "scritta" };
  };
  return { righe, scriviSottoIlTetto };
};

test("con quattro già mandate la quinta passa", async () => {
  const { righe, scriviSottoIlTetto } = conRighe(LIMITE_GIORNALIERO - 1);
  const { deps, conteggi } = banco({ scriviSottoIlTetto });
  const esito = await invia(deps);
  assert.equal(esito.ok, true);
  assert.equal(righe.length, LIMITE_GIORNALIERO);
  assert.equal(conteggi.notifiche, 1);
});

test("con cinque già mandate la sesta no, e non scrive né suona", async () => {
  const { righe, scriviSottoIlTetto } = conRighe(LIMITE_GIORNALIERO);
  const { deps, conteggi } = banco({ scriviSottoIlTetto });
  const esito = await invia(deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) {
    assert.equal(esito.motivo, "limite-raggiunto");
    // ⚠️ Non più `0`: l'implementazione di riferimento non calcola un'attesa
    // (non ha orologio), quindi qui si controlla solo che il campo esista e sia
    // strettamente positivo. Il calcolo vero sta nella sezione 2-bis.
    assert.ok((esito.retryAfter ?? 0) >= 1, "l'attesa è zero o assente");
  }
  assert.equal(righe.length, LIMITE_GIORNALIERO, "oltre il tetto è stata scritta una riga");
  assert.equal(conteggi.notifiche, 0, "oltre il tetto è partita una campanella");
  assert.equal(conteggi.registrazioni, 0);
});

test("molto oltre la soglia resta un no", async () => {
  const { deps, conteggi } = banco({
    scriviSottoIlTetto: async () => ({ esito: "tetto" as const, attesaSecondi: 900 }),
  });
  const esito = await invia(deps);
  assert.equal(esito.ok, false);
  assert.equal(conteggi.notifiche, 0);
});

// ── 2-bis · ⚠️ L'ATTESA È UN NUMERO VERO, NON UNO ZERO ──────────────────────
//
// Il rifiuto per tetto pieno restituiva `retryAfter: 0`. Nessuno se ne
// accorgeva perché la rotta serializza il campo solo se è di valore vero
// (`contatti.ts:203-209`), quindi lo `0` spariva e il 429 usciva senza
// indicazioni. Ma `0` non vuol dire «non lo so»: vuol dire «riprova adesso», ed
// è l'unica risposta certamente sbagliata. Si reggeva sul fatto che nessuno lo
// leggesse — una correzione ragionevole (`!== undefined`) avrebbe cominciato a
// dire «riprova subito» a chi ha appena esaurito un tetto di 24 ore.
//
// La finestra è MOBILE, quindi una risposta giusta esiste: il primo istante
// utile è quando la richiesta PIÙ VECCHIA ancora dentro la finestra ne esce.
//
// ⚠️ Le prove qui sotto fissano tre cose che è facile sbagliare in silenzio:
// che il numero venga dal record più VECCHIO e non dal più recente; che una
// finestra quasi scaduta dia 1 e mai 0; e che con età diverse non si prenda la
// media o la prima riga capitata.
const ADESSO = Date.parse("2026-08-15T12:00:00Z");
const ORA = 3_600_000;

/**
 * Un'implementazione di riferimento del contratto: conta le righe nella
 * finestra e, se il tetto è pieno, calcola quanto manca alla più vecchia.
 * Rispecchia quello che fa la SELECT di produzione, orologio compreso.
 */
const conEtà = (etàInSecondi: number[]) => {
  const nate = etàInSecondi.map((s) => ADESSO - s * 1_000);
  const scriviSottoIlTetto = async (
    _dati: DatiRichiesta,
    tetto: { limite: number; ore: number },
  ): Promise<EsitoScrittura> => {
    const finestra = tetto.ore * ORA;
    const dentro = nate.filter((t) => t > ADESSO - finestra);
    if (dentro.length >= tetto.limite) {
      const piuVecchia = Math.min(...dentro);
      const attesaSecondi = Math.max(
        1,
        Math.ceil((piuVecchia + finestra - ADESSO) / 1_000),
      );
      return { esito: "tetto", attesaSecondi };
    }
    return { esito: "scritta" };
  };
  return { scriviSottoIlTetto };
};

const attesaDi = async (etàInSecondi: number[]) => {
  const { scriviSottoIlTetto } = conEtà(etàInSecondi);
  const { deps } = banco({ scriviSottoIlTetto });
  const esito = await invia(deps);
  assert.equal(esito.ok, false, "il tetto doveva essere pieno");
  if (esito.ok) throw new Error("irraggiungibile");
  assert.equal(esito.motivo, "limite-raggiunto");
  return esito.retryAfter;
};

test("l'attesa viene dal record PIÙ VECCHIO ancora nella finestra", async () => {
  // Cinque richieste: la più vecchia di 23 ore, la più recente di un'ora.
  // La finestra è di 24: la più vecchia esce fra un'ora esatta.
  const attesa = await attesaDi([23 * 3600, 10 * 3600, 5 * 3600, 2 * 3600, 1 * 3600]);
  assert.equal(attesa, 3600, "l'attesa non è quella della richiesta più vecchia");
  // ⚠️ Il controesempio che rende la prova sopra non banale: se il calcolo
  // prendesse la più RECENTE uscirebbe 23 ore, che è un'attesa inventata.
  assert.notEqual(attesa, 23 * 3600, "l'attesa è stata presa dalla richiesta più recente");
});

test("finestra quasi scaduta: si arrotonda per eccesso, e il minimo è 1", async () => {
  // La più vecchia esce fra mezzo secondo: `ceil` dà 1, e 0 non deve uscire mai.
  const quasi = 24 * 3600 - 0.5;
  const attesa = await attesaDi([quasi, quasi, quasi, quasi, quasi]);
  assert.equal(attesa, 1, "mezzo secondo è stato arrotondato a zero");
  assert.ok((attesa ?? 0) > 0, "l'attesa non è strettamente positiva");
});

test("età diverse: nessuna media, nessuna riga a caso", async () => {
  const attesa = await attesaDi([
    20 * 3600,
    12 * 3600,
    6 * 3600,
    3 * 3600,
    30 * 60,
  ]);
  // La più vecchia ha 20 ore: esce fra 4.
  assert.equal(attesa, 4 * 3600);
});

test("in nessun caso l'attesa è zero o mancante", async () => {
  for (const età of [
    [23 * 3600, 23 * 3600, 23 * 3600, 23 * 3600, 23 * 3600],
    [1, 2, 3, 4, 5],
    [24 * 3600 - 1, 100, 50, 20, 10],
  ]) {
    const attesa = await attesaDi(età);
    assert.equal(typeof attesa, "number", "il campo dell'attesa manca del tutto");
    assert.ok(
      (attesa ?? 0) >= 1,
      `attesa non valida (${attesa}): zero vuol dire «riprova adesso»`,
    );
  }
});

// ── 3 · ⚠️ IL GUASTO CHIUDE, NON APRE ────────────────────────────────────────
test("se l'operazione non risponde, la richiesta NON parte", async () => {
  const { deps, conteggi } = banco({
    scriviSottoIlTetto: async () => {
      throw new Error("il database non ha risposto");
    },
  });
  const esito = await invia(deps);
  assert.equal(esito.ok, false, "un guasto ha lasciato passare la richiesta");
  assert.equal(conteggi.notifiche, 0, "guasto: non deve suonare niente");
  assert.equal(conteggi.registrazioni, 0);
  if (!esito.ok) {
    // ⚠️ Non `gia-in-attesa` e non `limite-raggiunto`: non sappiamo né che ce
    // ne sia una aperta né che il tetto fosse pieno. Vedi
    // `tests/contatti-esito-scrittura.test.ts`.
    assert.equal(esito.motivo, "non-disponibile");
  }
});

test("e lo stesso se risponde «guasto» invece di sollevare", async () => {
  const { deps, conteggi } = banco({
    scriviSottoIlTetto: async () => ({ esito: "guasto" as const }),
  });
  const esito = await invia(deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.motivo, "non-disponibile");
  assert.equal(conteggi.notifiche, 0);
});

// ── 4 · I DUE LIMITI SONO DUE, E NESSUNO SOSTITUISCE L'ALTRO ────────────────
test("il freno alla raffica in memoria vale per sé, e ferma prima di scrivere", async () => {
  const { deps, conteggi } = banco({
    consumaLimite: async () => ({ allowed: false, retryAfter: 42 }),
  });
  const esito = await invia(deps);
  assert.deepEqual(esito, {
    ok: false,
    motivo: "limite-raggiunto",
    retryAfter: 42,
  });
  // ⚠️ Il freno risponde senza toccare il database: se la scrittura fosse
  // stata chiamata lo stesso, il tetto locale non starebbe risparmiando nulla.
  assert.equal(conteggi.scritture, 0, "il freno in memoria non ha fermato la scrittura");
  assert.equal(conteggi.notifiche, 0);
});

test("il tetto condiviso vale anche quando quello in memoria è d'accordo", async () => {
  // ⚠️ È il cuore della correzione: l'istanza appena avviata ha il contatore in
  // memoria a zero e direbbe di sì a chiunque. Il database no.
  const { righe, scriviSottoIlTetto } = conRighe(LIMITE_GIORNALIERO);
  // ⚠️ `consumaLimite` NON viene sostituito: serve quello del banco, che conta
  // le chiamate. Sostituirlo con uno che dice sì e basta renderebbe muto il
  // controllo qui sotto — ed è l'errore che questa prova ha fatto al primo giro.
  const { deps, conteggi } = banco({ scriviSottoIlTetto });
  const esito = await invia(deps);
  assert.equal(esito.ok, false, "un'istanza nuova ha aggirato il tetto del giorno");
  assert.equal(conteggi.limiteMemoria, 1, "il freno in memoria non è stato nemmeno consultato");
  assert.equal(righe.length, LIMITE_GIORNALIERO);
});
