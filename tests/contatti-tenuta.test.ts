// ─────────────────────────────────────────────────────────────────────────────
// LA TENUTA DEL CONTATTO QUANDO IL DATABASE TOSSISCE, E LE TRANSIZIONI RIPETUTE
// (voce 36).
//
// ── PERCHÉ QUESTO FILE ESISTE ACCANTO AGLI ALTRI DUE ──
// `contatti.test.ts` prova le regole con dipendenze che rispondono. Ma una
// dipendenza può anche NON rispondere, e la domanda che nessuno stava facendo è
// che cosa succede allora. Un `catch` che restituisce «no, non è bloccato»
// trasforma un guasto di mezzo secondo in un permesso: chi era bloccato passa,
// chi aveva spento i contatti li ritrova accesi. Una protezione che si spegne
// da sola quando il database ha un singhiozzo non è una protezione — è una
// protezione **finché non serve**.
//
// ⚠️ E ATTENZIONE ALL'ALTRA META': una guardia che dice sempre no e' rotta
// quanto una che dice sempre si', e non si vede. Ogni prova negativa qui sotto
// ha accanto il caso sano che DEVE passare con le stesse dipendenze.
//
// ── LA SECONDA META': ACCETTA DUE VOLTE ──
// Un doppio clic, una connessione lenta, un ritorno indietro del browser: la
// stessa azione arriva due volte. La prima cambia lo stato, la seconda non
// trova più niente da cambiare — e non deve per questo diventare un errore
// rosso sullo schermo di chi ha solo premuto due volte il tasto giusto. Deve
// però restare un errore quando è l'ALTRA decisione ad arrivare seconda: chi ha
// rifiutato non ha ritirato, e le due parole non si scambiano.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { motivoPubblico, type StatoContatto } from "../src/lib/contatti";
import {
  agisciSuRichiesta,
  creaRichiestaContatto,
  type DipendenzeAzione,
  type DipendenzeInvio,
} from "../src/lib/server/contatti-store";

const MESSAGGIO = "Ciao, mi servirebbe una locandina per un concerto a maggio.";

/** Le dipendenze sane, più i contatori di quello che non deve succedere. */
const banco = (modifiche: Partial<DipendenzeInvio> = {}) => {
  const conteggi = { inserimenti: 0, notifiche: 0, registrazioni: 0 };
  const deps: DipendenzeInvio = {
    preferenzaDi: async () => "tutti",
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    consumaLimite: async () => ({ allowed: true, retryAfter: 0 }),
    scriviSottoIlTetto: async () => {
      conteggi.inserimenti += 1;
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
  return { deps, conteggi };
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

const guasto = () => Promise.reject(new Error("il database non ha risposto"));

// ── 1 · IL CONTROLLO POSITIVO ───────────────────────────────────────────────
test("con tutte le letture sane la richiesta passa, e scrive una riga sola", async () => {
  const { deps, conteggi } = banco();
  const esito = await invia(deps);
  assert.equal(esito.ok, true);
  assert.equal(conteggi.inserimenti, 1);
  assert.equal(conteggi.notifiche, 1);
});

// ── 2 · OGNI LETTURA CHE SI GUASTA CHIUDE LA PORTA, NON LA APRE ─────────────
//
// ⚠️ Le SETTE letture stanno in un `Promise.all`: basta che UNA non risponda
// perché la decisione sia presa senza sapere. La cosa da provare è che in quel
// caso la risposta sia «no» — e che sia lo stesso «no» neutro degli altri, per
// non regalare a chi sonda un modo di riconoscere il guasto.
//
// ⚠️ Ne erano diventate otto per qualche ora, il 15/8: il tetto del giorno era
// una lettura come le altre. Poi si è visto che leggere e scrivere in due
// tempi non è un tetto — sei richieste simultanee lo scavalcano — e il
// conteggio è finito DENTRO la scrittura, dove c'è la serratura. Non è una
// protezione tolta: è la stessa protezione spostata dove regge. Il guasto di
// quel percorso lo prova `tests/contatti-limite-giornaliero.test.ts`.
for (const lettura of [
  "bloccatoFra",
  "preferenzaDi",
  "segue",
  "giaInAttesa",
  "giaAccettata",
  "rifiutataDiRecente",
  "duplicata",
] as const) {
  test(`se «${lettura}» non risponde, la richiesta NON parte`, async () => {
    const { deps, conteggi } = banco({
      // La preferenza è l'unica che non torna un booleano: il guasto è lo
      // stesso, la firma no.
      [lettura]: guasto,
    } as Partial<DipendenzeInvio>);
    const esito = await invia(deps);
    assert.equal(
      esito.ok,
      false,
      `un guasto in «${lettura}» è diventato un permesso`,
    );
    assert.equal(conteggi.inserimenti, 0, "è stata scritta una riga lo stesso");
    assert.equal(conteggi.notifiche, 0, "è partita una campanella lo stesso");
    assert.equal(conteggi.registrazioni, 0);
    if (!esito.ok) {
      // Verso l'utente esce la stessa frase neutra della porta chiusa: chi
      // sonda non deve poter distinguere «bloccato» da «il database è giù».
      assert.equal(
        motivoPubblico(esito.motivo),
        "chiusi",
        `il guasto in «${lettura}» esce con un codice riconoscibile`,
      );
    }
  });
}

// ── 3 · LE TRANSIZIONI: BANCO CON UNA RIGA SOLA ─────────────────────────────
//
// Il banco tiene una riga in memoria e si comporta come il database vero:
// `aggiorna` cambia lo stato **solo se** è ancora `in_attesa`, ed è quello che
// rende la seconda chiamata diversa dalla prima.
const bancoRiga = (stato: StatoContatto = "in_attesa") => {
  const riga = { mittenteId: "cliente", destinatarioId: "creator", stato };
  const conteggi = { letture: 0, aggiornamenti: 0 };
  const deps: DipendenzeAzione = {
    leggi: async (id) => {
      conteggi.letture += 1;
      return id === "r1" ? { ...riga } : null;
    },
    aggiorna: async (id, nuovo) => {
      conteggi.aggiornamenti += 1;
      if (id !== "r1" || riga.stato !== "in_attesa") return false;
      riga.stato = nuovo;
      return true;
    },
  };
  return { deps, conteggi, riga };
};

test("accettare la prima volta cambia lo stato e lo dichiara", async () => {
  const { deps, conteggi, riga } = bancoRiga();
  const esito = await agisciSuRichiesta("r1", "creator", "accetta", deps);
  assert.equal(esito.ok, true);
  if (esito.ok) {
    assert.equal(esito.stato, "accettata");
    assert.equal(esito.altroId, "cliente");
    assert.equal(esito.cambiata, true, "la prima volta la riga è cambiata davvero");
  }
  assert.equal(riga.stato, "accettata");
  assert.equal(conteggi.aggiornamenti, 1);
});

test("accettare due volte non è un errore, ma la seconda NON cambia niente", async () => {
  // ⚠️ `cambiata: false` è la parte che conta: è quello che impedisce alla
  // seconda chiamata di far partire una seconda campanella verso chi ha
  // scritto. Senza, un doppio clic diventerebbe due notifiche.
  const { deps, riga } = bancoRiga();
  const primo = await agisciSuRichiesta("r1", "creator", "accetta", deps);
  const secondo = await agisciSuRichiesta("r1", "creator", "accetta", deps);
  assert.equal(primo.ok, true);
  assert.equal(secondo.ok, true, "la ripetizione ha risposto con un errore");
  if (primo.ok) assert.equal(primo.cambiata, true);
  if (secondo.ok) assert.equal(secondo.cambiata, false);
  assert.equal(riga.stato, "accettata");
});

test("dopo un rifiuto, «ritira» resta un no: le due parole non si scambiano", async () => {
  const { deps, riga } = bancoRiga("rifiutata");
  const esito = await agisciSuRichiesta("r1", "cliente", "ritira", deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.errore, "stato-sbagliato");
  assert.equal(riga.stato, "rifiutata", "lo stato è stato riscritto");
});

test("chi non c'entra riceve «non trovata», e non tocca nessuna riga", async () => {
  // ⚠️ Non «non-tua»: rispondere in modo diverso a chi indovina un
  // identificativo esistente sarebbe un modo per scoprire quali esistono.
  const { deps, conteggi, riga } = bancoRiga();
  const esito = await agisciSuRichiesta("r1", "estraneo", "accetta", deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.errore, "non-trovata");
  assert.equal(conteggi.aggiornamenti, 0, "ha provato ad aggiornare lo stesso");
  assert.equal(riga.stato, "in_attesa");
});

test("un identificativo che non esiste risponde come uno che non è tuo", async () => {
  const { deps } = bancoRiga();
  const esito = await agisciSuRichiesta("r9", "creator", "accetta", deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.errore, "non-trovata");
});

test("il mittente non può accettarsi la richiesta da solo", async () => {
  const { deps, riga } = bancoRiga();
  const esito = await agisciSuRichiesta("r1", "cliente", "accetta", deps);
  assert.equal(esito.ok, false);
  assert.equal(riga.stato, "in_attesa");
});

test("due «accetta» nello stesso istante: una sola scrittura, nessun errore", async () => {
  // La corsa vera: due chiamate partite insieme. Il banco fa quello che fa il
  // database — la seconda `UPDATE ... WHERE stato = 'in_attesa'` non trova
  // niente — e la funzione deve leggerlo come «c'è già», non come guasto.
  const { deps, riga } = bancoRiga();
  const [a, b] = await Promise.all([
    agisciSuRichiesta("r1", "creator", "accetta", deps),
    agisciSuRichiesta("r1", "creator", "accetta", deps),
  ]);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const cambiate = [a, b].filter((e) => e.ok && e.cambiata).length;
  assert.equal(cambiate, 1, "la riga risulta cambiata da tutte e due le corse");
  assert.equal(riga.stato, "accettata");
});

test("se la lettura si guasta, la risposta è «guasto» e non un permesso", async () => {
  const esito = await agisciSuRichiesta("r1", "creator", "accetta", {
    leggi: guasto as DipendenzeAzione["leggi"],
    aggiorna: async () => {
      assert.fail("ha aggiornato senza aver letto");
    },
  });
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.errore, "guasto");
});
