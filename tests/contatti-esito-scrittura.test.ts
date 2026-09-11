// ─────────────────────────────────────────────────────────────────────────────
// UN GUASTO IN SCRITTURA NON DEVE DIRE «NE HAI GIÀ UNA IN ATTESA»
// (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// `inserisci` rispondeva `boolean`. Dentro faceva `INSERT ... ON CONFLICT DO
// NOTHING RETURNING "id"` e restituiva «ha scritto una riga?». Ma il suo
// `catch` restituiva `false` allo stesso modo. Da fuori quel `false` era una
// cosa sola, e chi chiamava lo traduceva in `gia-in-attesa`:
//
//   · il database rifiuta per l'indice unico → «ne hai già una in attesa» ✔
//   · il database non risponde affatto       → «ne hai già una in attesa» ✘
//
// Il secondo è una bugia. Dice a chi scrive che esiste una richiesta che non
// esiste, con un 409 che vuol dire «c'è già» — e chi legge quella frase smette
// di riprovare, mentre l'unica cosa vera è che il servizio era muto. Un
// booleano non ha abbastanza posti per due risposte diverse.
//
// ── LA CORREZIONE ──
// Un risultato DISCRIMINATO: `scritta`, `duplicata`, `guasto`. Il primo va
// avanti, il secondo resta `gia-in-attesa` (409, che è vero), il terzo diventa
// una risposta neutra di servizio non disponibile (503) — e verso l'utente usa
// la frase generica, senza inventare uno stato che non c'è.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  motivoPubblico,
  statoHttpDelRifiuto,
  type ChiPuoContattare,
} from "../src/lib/contatti";
import {
  creaRichiestaContatto,
  type DipendenzeInvio,
  type EsitoScrittura,
} from "../src/lib/server/contatti-store";

const MESSAGGIO = "Ciao, mi servirebbe una locandina per un concerto a maggio.";

const banco = (scrittura: EsitoScrittura) => {
  const conteggi = { inserimenti: 0, notifiche: 0, registrazioni: 0 };
  const deps: DipendenzeInvio = {
    preferenzaDi: async () => "tutti" as ChiPuoContattare,
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    consumaLimite: async () => ({ allowed: true, retryAfter: 0 }),
    scriviSottoIlTetto: async () => {
      conteggi.inserimenti += 1;
      return scrittura;
    },
    notifica: async () => {
      conteggi.notifiche += 1;
    },
    registra: () => {
      conteggi.registrazioni += 1;
    },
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

// ── 1 · IL CONTROLLO POSITIVO: LA SCRITTURA RIUSCITA VA AVANTI ──────────────
test("scritta: la richiesta nasce e la campanella suona una volta", async () => {
  const { deps, conteggi } = banco({ esito: "scritta" });
  const esito = await invia(deps);
  assert.equal(esito.ok, true);
  assert.equal(conteggi.inserimenti, 1);
  assert.equal(conteggi.notifiche, 1);
  assert.equal(conteggi.registrazioni, 1);
});

// ── 2 · IL DUPLICATO RESTA QUELLO CHE ERA ───────────────────────────────────
test("duplicata: «ne hai già una in attesa» è la risposta VERA", async () => {
  const { deps, conteggi } = banco({ esito: "duplicata" });
  const esito = await invia(deps);
  assert.deepEqual(esito, { ok: false, motivo: "gia-in-attesa" });
  assert.equal(conteggi.notifiche, 0, "un duplicato non deve far suonare niente");
  assert.equal(conteggi.registrazioni, 0);
});

// ── 3 · ⚠️ IL GUASTO NON SI TRAVESTE DA DUPLICATO ──────────────────────────
test("guasto: NON dice «ne hai già una in attesa»", async () => {
  const { deps, conteggi } = banco({ esito: "guasto" });
  const esito = await invia(deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) {
    assert.notEqual(
      esito.motivo,
      "gia-in-attesa",
      "un guasto del database si è travestito da richiesta già aperta: è una bugia",
    );
    assert.equal(esito.motivo, "non-disponibile");
  }
  assert.equal(conteggi.notifiche, 0);
  assert.equal(conteggi.registrazioni, 0);
});

test("guasto: verso l'utente è 503 e una frase neutra, non un 409", () => {
  assert.equal(
    statoHttpDelRifiuto("non-disponibile"),
    503,
    "un servizio muto non è un conflitto: 409 direbbe «c'è già»",
  );
  assert.equal(statoHttpDelRifiuto("gia-in-attesa"), 409);
  assert.equal(
    motivoPubblico("non-disponibile"),
    "non-disponibile",
    "il codice pubblico non deve collassare sul duplicato",
  );
  assert.notEqual(motivoPubblico("non-disponibile"), motivoPubblico("gia-in-attesa"));
});

// ── 4 · I TRE ESITI SONO TRE, E SI DISTINGUONO ──────────────────────────────
test("i tre esiti danno tre risposte diverse", async () => {
  const risposte = [];
  for (const scrittura of [
    { esito: "scritta" } as const,
    { esito: "duplicata" } as const,
    { esito: "guasto" } as const,
  ]) {
    const { deps } = banco(scrittura);
    const esito = await invia(deps);
    risposte.push(esito.ok ? "ok" : esito.motivo);
  }
  assert.deepEqual(risposte, ["ok", "gia-in-attesa", "non-disponibile"]);
  assert.equal(new Set(risposte).size, 3, "due esiti diversi hanno dato la stessa risposta");
});
