// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DEL GIORNO REGGE ANCHE QUANDO LE RICHIESTE ARRIVANO INSIEME
// (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// Il tetto di cinque al giorno era stato spostato dalla memoria al database, e
// quello risolveva metà del problema: il conteggio smetteva di essere per
// istanza. Restava l'altra metà, che non era stata guardata — il conteggio e la
// scrittura erano DUE operazioni separate:
//
//     SELECT COUNT(*) ...        ← tutte e sei leggono 0
//     if (conteggio >= 5) no     ← 0 >= 5 è falso sei volte
//     INSERT ...                 ← sei righe
//
// Sei richieste dello stesso mittente verso sei destinatari DIVERSI passavano
// tutte: l'indice unico parziale è su `(mittenteId, destinatarioId)`, quindi
// non ne ferma nessuna — non è il vincolo che difende questa regola.
//
// Misurato prima della correzione, con questo stesso file:
//     «scritte 6 righe con un tetto di 5»
//
// ── PERCHÉ IL FRENO IN MEMORIA NON COPRIVA IL BUCO ──
// Su UNA istanza sì: `consumaLimite` è sincrona e incrementa prima di qualunque
// `await`, quindi la raffica locale è davvero tappata. Ma il conteggio nel
// database esiste proprio per il caso di PIÙ istanze, e lì ogni contatore in
// memoria riparte da zero. Le prove qui sotto lo modellano così: il freno dice
// sempre sì, perché è quello che fa un'istanza appena avviata.
//
// ── COME SONO FATTE QUESTE PROVE ADESSO ──
// La correzione ha unito conteggio e scrittura in una dipendenza sola
// (`scriviSottoIlTetto`), il cui contratto dice: fra il conteggio e la
// scrittura non si infila nessun altro dello STESSO mittente. Il finto database
// qui sotto quel contratto lo rispetta con una fila per mittente — che è quello
// che in produzione fa `pg_advisory_xact_lock`.
//
// Quindi queste prove verificano che **la decisione non venga più presa in due
// tempi dal chiamante**: se `creaRichiestaContatto` tornasse a leggere un
// conteggio per conto suo e a decidere prima di scrivere, la prova 2 tornerebbe
// rossa esattamente com'era.
//
// ── ⚠️ LIMITE DICHIARATO ──
// Che PostgreSQL serializzi davvero i lock consultivi NON è provato qui, e non
// lo prova nessuna prova di questo progetto: servirebbe una corsa a due
// connessioni verso un database vero. Qui si prova il modello; che il lock
// venga davvero CHIESTO, con la chiave del mittente e prima del conteggio, lo
// prova `tests/contatti-quota.mock-test.ts` sul percorso di produzione.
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

/** Un cedimento: il punto in cui un'altra richiesta può infilarsi in mezzo. */
const cedi = () => new Promise((r) => setTimeout(r, 5));

/**
 * Un finto database CONDIVISO, con la serratura per mittente che in produzione
 * è il lock consultivo. Fra il conteggio e la scrittura c'è un cedimento
 * VOLUTO: senza, la prova sarebbe verde anche con una serratura finta.
 */
const database = () => {
  const righe: Array<{ mittenteId: string; destinatarioId: string; nata: number }> = [];
  const file = new Map<string, Promise<unknown>>();
  let dentroInsieme = 0;
  let massimoInsieme = 0;

  const inFila = async <T>(chiave: string, lavoro: () => Promise<T>): Promise<T> => {
    const precedente = file.get(chiave) ?? Promise.resolve();
    const mio = precedente.then(lavoro, lavoro);
    file.set(chiave, mio.catch(() => {}));
    return mio;
  };

  const scriviSottoIlTetto = async (
    dati: DatiRichiesta,
    tetto: { limite: number; ore: number },
  ): Promise<EsitoScrittura> =>
    inFila(dati.mittenteId, async () => {
      dentroInsieme += 1;
      massimoInsieme = Math.max(massimoInsieme, dentroInsieme);
      try {
        const mie = righe.filter((r) => r.mittenteId === dati.mittenteId);
        await cedi(); // il viaggio fra conteggio e scrittura
        if (mie.length >= tetto.limite) {
          // ⚠️ Anche qui l'attesa è CALCOLATA, non messa a caso: il contratto
          // dice che dal tetto esce sempre un numero strettamente positivo, e un
          // banco che ne inventasse uno nasconderebbe un ritorno dello zero.
          const piuVecchia = Math.min(...mie.map((r) => r.nata));
          const attesaSecondi = Math.max(
            1,
            Math.ceil((piuVecchia + tetto.ore * 3_600_000 - Date.now()) / 1_000),
          );
          return { esito: "tetto" as const, attesaSecondi };
        }
        righe.push({
          mittenteId: dati.mittenteId,
          destinatarioId: dati.destinatarioId,
          nata: Date.now(),
        });
        return { esito: "scritta" as const };
      } finally {
        dentroInsieme -= 1;
      }
    });

  const deps = (): DipendenzeInvio => ({
    preferenzaDi: async () => "tutti" as ChiPuoContattare,
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    // ⚠️ Sempre sì: è un'istanza appena avviata, col contatore in memoria a
    // zero. È il caso per cui il tetto nel database è stato introdotto.
    consumaLimite: async () => ({ allowed: true, retryAfter: 0 }),
    scriviSottoIlTetto,
    notifica: async () => {},
    registra: () => {},
  });

  return { righe, deps, quanteInsieme: () => massimoInsieme };
};

const invia = (deps: DipendenzeInvio, mittenteId: string, destinatarioId: string) =>
  creaRichiestaContatto(
    { mittenteId, destinatarioId, motivo: "lavoro", messaggio: MESSAGGIO },
    deps,
  );

const SEI = ["ada", "bruno", "carla", "dario", "elisa", "fabio"];

// ── 1 · IL CONTROLLO POSITIVO: IN FILA IL TETTO FUNZIONA ────────────────────
test("una alla volta: passano cinque e la sesta no", async () => {
  const { righe, deps } = database();
  const esiti = [];
  for (const destinatario of SEI) esiti.push(await invia(deps(), "cliente", destinatario));

  assert.equal(esiti.filter((e) => e.ok).length, LIMITE_GIORNALIERO);
  assert.equal(righe.length, LIMITE_GIORNALIERO);
  const ultima = esiti[esiti.length - 1];
  assert.equal(ultima.ok, false);
  if (!ultima.ok) {
    assert.equal(ultima.motivo, "limite-raggiunto");
    assert.ok(
      (ultima.retryAfter ?? 0) >= 1,
      "il rifiuto per tetto è uscito senza un'attesa utilizzabile",
    );
  }
  assert.equal(ORE_LIMITE_GIORNALIERO, 24);
});

// ── 2 · ⚠️ TUTTE INSIEME: È QUI CHE IL TETTO CEDEVA ─────────────────────────
test("sei simultanee verso sei persone diverse non scrivono più di cinque righe", async () => {
  const { righe, deps, quanteInsieme } = database();
  const esiti = await Promise.all(SEI.map((d) => invia(deps(), "cliente", d)));

  assert.ok(
    righe.length <= LIMITE_GIORNALIERO,
    `scritte ${righe.length} righe con un tetto di ${LIMITE_GIORNALIERO}: ` +
      "la decisione è stata presa in due tempi, e sei letture hanno visto zero",
  );
  assert.equal(righe.length, LIMITE_GIORNALIERO, "il tetto deve essere raggiunto, non solo rispettato");
  assert.equal(
    esiti.filter((e) => e.ok).length,
    righe.length,
    "il numero di sì non combacia con le righe scritte",
  );
  // ⚠️ Il controllo che la serratura sia servita a qualcosa: se il conteggio e
  // la scrittura fossero entrati insieme, questa sarebbe > 1.
  assert.equal(
    quanteInsieme(),
    1,
    "due richieste dello stesso mittente sono entrate insieme fra conteggio e scrittura",
  );
});

// ── 3 · E IL TETTO NON DEVE ESSERE DIVENTATO UN «MAI» ───────────────────────
test("il controesempio: sotto il tetto le simultanee passano tutte", async () => {
  // Una serratura messa male trasformerebbe la prova qui sopra in verde
  // rifiutando tutto. Quattro insieme, tetto cinque: devono passare tutte.
  const { righe, deps } = database();
  const quattro = SEI.slice(0, 4);
  const esiti = await Promise.all(quattro.map((d) => invia(deps(), "cliente", d)));

  assert.equal(
    esiti.filter((e) => e.ok).length,
    quattro.length,
    "sotto il tetto qualcuno è stato rifiutato lo stesso",
  );
  assert.equal(righe.length, quattro.length);
});

// ── 4 · LA CHIAVE È DEL MITTENTE, NON DEL SITO ──────────────────────────────
test("due mittenti diversi non si aspettano a vicenda", async () => {
  // ⚠️ Con una chiave costante il tetto «funzionerebbe» lo stesso e nessuna
  // delle prove sopra se ne accorgerebbe — ma tutto il sito starebbe in una
  // fila sola, e il tetto di uno conterebbe le richieste di un altro.
  const { righe, deps } = database();
  const coppie: Array<[string, string]> = [];
  // ⚠️ Due mittenti che NON compaiono fra i destinatari: con nomi presi da
  // `SEI` due delle otto richieste sarebbero state «a se stessi», rifiutate per
  // un motivo che non c'entra niente con il tetto — ed è l'errore che questa
  // prova ha fatto al primo giro, dando 6 su 8.
  for (const mittente of ["mittente-uno", "mittente-due"]) {
    for (const destinatario of SEI.slice(0, 4)) coppie.push([mittente, destinatario]);
  }
  const esiti = await Promise.all(coppie.map(([m, d]) => invia(deps(), m, d)));

  assert.equal(
    esiti.filter((e) => e.ok).length,
    coppie.length,
    "il tetto di un mittente ha contato le richieste di un altro",
  );
  assert.equal(righe.filter((r) => r.mittenteId === "mittente-uno").length, 4);
  assert.equal(righe.filter((r) => r.mittenteId === "mittente-due").length, 4);
});
