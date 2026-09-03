import assert from "node:assert/strict";
import test, { after, before, beforeEach, describe } from "node:test";
import { sql } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";

import {
  apriBanco,
  chiudiBanco,
  conta,
  guarda,
  preparaSchemaPremi,
  seminaAmiciPaganti,
  svuotaPremi,
} from "./banco-tre-corse";

// ─────────────────────────────────────────────────
// LE TRE CORSE, CONTRO UN POSTGRES VERO (tranche 0 della voce 248, 3/9)
//
// Qui si misura l'unica cosa che nessuna finta puo' dire: se DUE TRANSAZIONI
// SIMULTANEE, col driver di produzione, sfondano il saldo. Ogni corsa ha tre
// tempi, e la ricevuta li riporta tutti e tre:
//   · IL ROSSO — la forma vecchia del codice, riprodotta qui sullo stesso
//     banco, che sfonda (e' un controllo positivo: se non sfondasse, il banco
//     non misurerebbe niente);
//   · IL VERDE — la funzione di PRODUZIONE, chiamata per davvero, che regge;
//   · LA CONTROPROVA — la stessa funzione col lucchetto tolto A MANO torna
//     rossa (non e' una manopola: si toglie la riga, si rilancia, si rimette;
//     l'esito sta nella ricevuta, non in questo file).
//
// ⚠️ La corsa e' vera perche' `Promise.all` apre N connessioni del pool e le
// lascia correre: `tests/collaborazione-simultanea-rotte.test.ts` si chiama
// «simultanea» e non ha un solo `Promise.all` — qui ce ne sono, ed e' il punto.
// ─────────────────────────────────────────────────

let banco: NeonDatabase<Record<string, never>>;
const PARALLELE = Number(process.env.PARALLELE_TRE_CORSE ?? 4);
const AMICI = 3;

type Premi = typeof import("../src/lib/server/premi");
type Puri = typeof import("../src/features/premi/premi");
type Sconti = typeof import("../src/features/premi/sconti");
let premi: Premi;
let puri: Puri;
let sconti: Sconti;

before(async () => {
  banco = await apriBanco();
  await preparaSchemaPremi(banco);
  // ⚠️ DOPO `apriBanco`: il driver di produzione (`getDbTx`) legge
  // `DATABASE_URL` e `neonConfig` alla prima chiamata, e il banco li ha appena
  // puntati su questo Postgres.
  premi = await import("../src/lib/server/premi");
  puri = await import("../src/features/premi/premi");
  sconti = await import("../src/features/premi/sconti");
});

beforeEach(async () => {
  await svuotaPremi(banco);
});

after(async () => {
  // Il pool di produzione aperto da `getDbTx()` tiene viva la corsa: si chiude.
  const tx = await import("../src/db/drizzle-tx");
  await tx.chiudiDbTx();
  await chiudiBanco();
});

/** I mesi spesi di una persona, letti dal database con una connessione pulita. */
const spesi = async (chi: string) =>
  Number(
    (
      await guarda<{ n: number }>(
        banco,
        sql`SELECT COALESCE(SUM("mesi"), 0)::int AS n FROM "premio_speso" WHERE "userId" = ${chi}`,
      )
    )[0]?.n ?? 0,
  );

/** Il saldo come lo legge il prodotto, ma con una connessione del banco. */
const saldoDelBanco = async (chi: string): Promise<number> => {
  const codice = (
    await guarda<{ codice: string }>(banco, sql`SELECT "codice" FROM "premio_codice" WHERE "userId" = ${chi}`)
  )[0]?.codice;
  const paganti = codice
    ? Number(
        (
          await guarda<{ n: number }>(
            banco,
            sql`
              SELECT COUNT(*)::int AS n FROM (
                SELECT DISTINCT ON (e."usoId") e."tipo" FROM "premio_evento" e
                JOIN "premio_uso" u ON u."id" = e."usoId"
                WHERE u."codice" = ${codice} ORDER BY e."usoId", e."seq" DESC
              ) AS ultimo WHERE ultimo."tipo" = 'pagato'
            `,
          )
        )[0]?.n ?? 0,
      )
    : 0;
  return puri.mesiDisponibili(paganti, 0, await spesi(chi));
};

/** La decisione della cassa, com'e' nel prodotto: `scontoAllaCassa` sul mensile. */
const decidiComeLaCassa = (saldo: { invitatiPaganti: number; segnalazioniAccettate: number; mesiSpesi: number }) => {
  const mesi = puri.mesiDisponibili(saldo.invitatiPaganti, saldo.segnalazioniAccettate, saldo.mesiSpesi);
  const d = sconti.scontoAllaCassa({ mesiMaturati: mesi, periodicita: "mensile" });
  return d.tipo === "premio" ? d.mesi : 0;
};

// ═══ CORSA 1 — I PREMI (voce 289) ═══════════════════════════════════════════

describe("corsa 1 · i premi alla cassa", () => {
  test("controllo positivo: il banco vede il saldo (tre amici = tre mesi)", async () => {
    await seminaAmiciPaganti(banco, "u-c1-controllo", AMICI);
    assert.equal(await saldoDelBanco("u-c1-controllo"), AMICI);
    assert.equal(await spesi("u-c1-controllo"), 0, "il banco e' sporco: risulta gia' speso qualcosa");
  });

  test("IL ROSSO, riprodotto: la forma vecchia (leggi, poi scrivi) sfonda il saldo in parallelo", async () => {
    // ⚠️ E' la forma ESATTA di subscriptions.ts prima della cura: la cassa legge
    // il saldo (fuori da ogni transazione), poi il webhook scrive la spesa con
    // un riferimento suo. Qui i due tempi sono attaccati; in produzione erano
    // separati da 24 ore, il che rende la corsa piu' facile, non piu' difficile.
    await seminaAmiciPaganti(banco, "u-c1-rosso", AMICI);
    // ⚠️ DUE TEMPI, COME NEL PRODOTTO: prima tutte le casse LEGGONO (e
    // ognuna crea il suo buono da quel numero), poi — un giorno dopo — i
    // webhook SCRIVONO. Attaccare lettura e scrittura nella stessa promessa
    // lascerebbe al pool la liberta' di serializzarle, e il rosso diventerebbe
    // verde per caso: misurato, `buoni=[3,0,0,0]`.
    const letture = await Promise.all(
      Array.from({ length: PARALLELE }, () => saldoDelBanco("u-c1-rosso")),
    );
    await Promise.all(
      letture.map((mesi, i) =>
        mesi > 0
          ? banco.execute(sql`
              INSERT INTO "premio_speso" ("userId", "mesi", "riferimento")
              VALUES (${"u-c1-rosso"}, ${mesi}, ${`sub_vecchio_${i}`})
              ON CONFLICT ("riferimento") DO NOTHING
            `)
          : Promise.resolve(),
      ),
    );
    const buoni = letture;
    const regalati = buoni.reduce((a, b) => a + b, 0);
    console.log(`[corsa 1] ROSSO riprodotto: parallele=${PARALLELE} saldo=${AMICI} buoni=[${buoni.join(",")}] regalati=${regalati}`);
    // Il banco DEVE saper riprodurre il difetto: altrimenti il verde qui sotto
    // non proverebbe niente.
    assert.ok(
      regalati > AMICI,
      `la forma vecchia doveva sfondare il saldo e non l'ha fatto (regalati ${regalati} su ${AMICI}): il banco non misura la corsa`,
    );
  });

  test(`IL VERDE: ${PARALLELE} casse insieme, con la funzione di PRODUZIONE, non superano mai il saldo`, async () => {
    await seminaAmiciPaganti(banco, "u-c1-verde", AMICI);
    const esiti = await Promise.all(
      Array.from({ length: PARALLELE }, () => premi.prenotaPremioAllaCassa("u-c1-verde", decidiComeLaCassa)),
    );
    const regalati = esiti.reduce((a, e) => a + e.mesi, 0);
    const righe = await conta(banco, "premio_speso");
    console.log(
      `[corsa 1] VERDE: parallele=${PARALLELE} saldo=${AMICI} buoni=[${esiti.map((e) => e.mesi).join(",")}] regalati=${regalati} righe=${righe}`,
    );
    assert.ok(regalati <= AMICI, `REGALATI ${regalati} MESI SU UN SALDO DI ${AMICI}: il lucchetto non tiene`);
    assert.equal(regalati, AMICI, "una cassa doveva prendere tutto il saldo, le altre niente");
    assert.equal(esiti.filter((e) => e.mesi > 0).length, 1, "un solo buono su N casse");
    assert.equal(await spesi("u-c1-verde"), AMICI, "i mesi prenotati sono scritti nel registro");
    assert.equal(righe, 1, "una riga sola in premio_speso");
    assert.match(esiti.find((e) => e.mesi > 0)?.riferimento ?? "", /^prenotazione:/);
  });

  test("dopo la prenotazione il saldo e' zero: una cassa successiva non trova niente", async () => {
    await seminaAmiciPaganti(banco, "u-c1-dopo", AMICI);
    const prima = await premi.prenotaPremioAllaCassa("u-c1-dopo", decidiComeLaCassa);
    const seconda = await premi.prenotaPremioAllaCassa("u-c1-dopo", decidiComeLaCassa);
    assert.equal(prima.mesi, AMICI);
    assert.equal(seconda.mesi, 0);
    assert.equal(seconda.riferimento, null);
  });

  test("il webhook CONFERMA: il riferimento diventa l'id dell'abbonamento, una volta sola", async () => {
    await seminaAmiciPaganti(banco, "u-c1-conferma", AMICI);
    const p = await premi.prenotaPremioAllaCassa("u-c1-conferma", decidiComeLaCassa);
    assert.equal(await premi.confermaPrenotazionePremio(p.riferimento, "sub_vero"), "confermata");
    assert.equal(await premi.confermaPrenotazionePremio(p.riferimento, "sub_vero"), "gia-confermata", "una riconsegna non fa niente");
    const righe = await guarda<{ riferimento: string; mesi: number }>(
      banco,
      sql`SELECT "riferimento", "mesi" FROM "premio_speso" WHERE "userId" = ${"u-c1-conferma"}`,
    );
    assert.deepEqual(righe, [{ riferimento: "sub_vero", mesi: AMICI }]);
    // E la `segnaSpeso` del webhook — rimasta al suo posto — e' un no-op.
    await premi.segnaSpeso("u-c1-conferma", AMICI, "sub_vero");
    assert.equal(await conta(banco, "premio_speso"), 1, "segnaSpeso dopo la conferma non duplica");
  });

  test("la cassa scade: la prenotazione si libera e i mesi tornano al saldo", async () => {
    await seminaAmiciPaganti(banco, "u-c1-scade", AMICI);
    const p = await premi.prenotaPremioAllaCassa("u-c1-scade", decidiComeLaCassa);
    assert.equal(await saldoDelBanco("u-c1-scade"), 0, "prenotato: il saldo e' a zero");
    assert.equal(await premi.annullaPrenotazionePremio(p.riferimento), true);
    assert.equal(await saldoDelBanco("u-c1-scade"), AMICI, "liberato: il saldo e' tornato");
    assert.equal(await premi.annullaPrenotazionePremio(p.riferimento), false, "una seconda scadenza non trova niente");
    // ⚠️ E una spesa CONFERMATA non si libera mai per sbaglio.
    const q = await premi.prenotaPremioAllaCassa("u-c1-scade", decidiComeLaCassa);
    await premi.confermaPrenotazionePremio(q.riferimento, "sub_pagato");
    assert.equal(await premi.annullaPrenotazionePremio("sub_pagato"), false, "un riferimento non provvisorio non si tocca");
    assert.equal(await conta(banco, "premio_speso"), 1);
  });

  test("il conto che il registro chiede: quanti premi al massimo, dopo la cura", async () => {
    // Il massimo maturabile: 12 mesi dagli inviti (TETTO_MESI_INVITI) piu' il
    // gradino piu' alto della scala beta. Ogni mese si spende UNA volta: il
    // tetto sulla vita di una persona e' questo numero, e mai piu' del saldo.
    const massimo = puri.mesiTotali(100, 100);
    console.log(`[corsa 1] massimo maturabile per persona: ${massimo} mesi (inviti ${puri.TETTO_MESI_INVITI} + beta ${massimo - puri.TETTO_MESI_INVITI})`);
    assert.equal(massimo, 24);
    await seminaAmiciPaganti(banco, "u-c1-tetto", 40);
    const esiti = await Promise.all(
      Array.from({ length: PARALLELE }, () => premi.prenotaPremioAllaCassa("u-c1-tetto", decidiComeLaCassa)),
    );
    assert.equal(esiti.reduce((a, e) => a + e.mesi, 0), puri.TETTO_MESI_INVITI, "quaranta amici valgono dodici mesi, non uno di piu'");
  });
});

// ═══ CORSA 2 — LO SCONTO D'INVITO (voce 95: cinque amici al mese per codice) ═══

describe("corsa 2 · lo sconto d'invito alla cassa", () => {
  const CODICE = "INVITOX";
  const TETTO = 5; // TETTO_INVITI_AL_MESE, letto dal modulo puro qui sotto

  /** Quattro sconti gia' concessi questo mese a quel codice: ne resta UNO. */
  const seminaQuattroGiaScontati = async () => {
    for (let i = 0; i < TETTO - 1; i += 1) {
      await banco.execute(sql`
        INSERT INTO "premio_sconto" ("id", "codice", "userId") VALUES (${`gia-${i}`}, ${CODICE}, ${`amico-gia-${i}`})
      `);
    }
  };
  const scontiDelMeseDalBanco = async () =>
    Number(
      (
        await guarda<{ n: number }>(
          banco,
          sql`SELECT COUNT(*)::int AS n FROM "premio_sconto" WHERE "codice" = ${CODICE} AND "at" >= date_trunc('month', now())`,
        )
      )[0]?.n ?? 0,
    );
  /** La decisione della cassa, com'e' nel prodotto: annuale, con uso, iscritto da 3 giorni. */
  const decidiComeLaCassa = (usati: number) =>
    sconti.scontoInvitoAnnuale({
      periodicita: "annuale",
      haUso: true,
      iscrittoDaGiorni: 3,
      scontiGiaUsatiQuestoMese: usati,
    }).tipo === "sconto";

  test("controllo positivo: il tetto e' cinque, e il banco ne vede quattro", async () => {
    await seminaQuattroGiaScontati();
    assert.equal(sconti.TETTO_INVITI_AL_MESE, TETTO);
    assert.equal(await scontiDelMeseDalBanco(), TETTO - 1);
    assert.equal(decidiComeLaCassa(TETTO - 1), true, "con quattro su cinque lo sconto va concesso");
    assert.equal(decidiComeLaCassa(TETTO), false, "con cinque su cinque no");
  });

  test("IL ROSSO, riprodotto: quattro amici leggono «4 su 5» insieme e passano tutti", async () => {
    await seminaQuattroGiaScontati();
    // Due tempi, come nel prodotto: prima tutte le casse LEGGONO il conteggio,
    // poi tutti i webhook SCRIVONO la riga (`registraScontoInvito`).
    const letture = await Promise.all(Array.from({ length: PARALLELE }, () => scontiDelMeseDalBanco()));
    const concessi = letture.map((usati) => decidiComeLaCassa(usati));
    await Promise.all(
      concessi.map((ok, i) =>
        ok
          ? banco.execute(sql`
              INSERT INTO "premio_sconto" ("id", "codice", "userId")
              VALUES (${`vecchio-${i}`}, ${CODICE}, ${`amico-nuovo-${i}`})
              ON CONFLICT ("userId") DO NOTHING
            `)
          : Promise.resolve(),
      ),
    );
    const totale = await scontiDelMeseDalBanco();
    console.log(`[corsa 2] ROSSO riprodotto: parallele=${PARALLELE} letture=[${letture.join(",")}] concessi=${concessi.filter(Boolean).length} totale_del_mese=${totale} (tetto ${TETTO})`);
    assert.ok(totale > TETTO, `la forma vecchia doveva sfondare il tetto e non l'ha fatto (${totale} su ${TETTO}): il banco non misura la corsa`);
  });

  test(`IL VERDE: ${PARALLELE} amici insieme, con la funzione di PRODUZIONE, uno solo passa`, async () => {
    await seminaQuattroGiaScontati();
    const esiti = await Promise.all(
      Array.from({ length: PARALLELE }, (_, i) =>
        premi.prenotaScontoInvito(CODICE, `amico-nuovo-${i}`, decidiComeLaCassa),
      ),
    );
    const concessi = esiti.filter((e) => e.concesso).length;
    const totale = await scontiDelMeseDalBanco();
    console.log(`[corsa 2] VERDE: parallele=${PARALLELE} concessi=${concessi} totale_del_mese=${totale} (tetto ${TETTO})`);
    assert.equal(concessi, 1, "un solo sconto: l'unico slot rimasto");
    assert.equal(totale, TETTO, "il mese chiude esattamente al tetto");
    assert.ok(esiti.find((e) => e.concesso)?.id, "la riga concessa ha il suo id per la scadenza");
  });

  test("uno sconto per persona, per sempre: l'indice unico decide anche sotto lucchetto", async () => {
    const primo = await premi.prenotaScontoInvito(CODICE, "amico-uno", decidiComeLaCassa);
    const secondo = await premi.prenotaScontoInvito(CODICE, "amico-uno", decidiComeLaCassa);
    assert.equal(primo.concesso, true);
    assert.equal(secondo.concesso, false, "la stessa persona non prende due sconti");
    assert.equal(await conta(banco, "premio_sconto"), 1);
  });

  test("la cassa scade: la riga si toglie e lo slot del mese torna al codice", async () => {
    await seminaQuattroGiaScontati();
    const p = await premi.prenotaScontoInvito(CODICE, "amico-che-ci-ripensa", decidiComeLaCassa);
    assert.equal(p.concesso, true);
    assert.equal(await scontiDelMeseDalBanco(), TETTO, "al tetto");
    assert.equal(await premi.annullaPrenotazioneSconto(p.id), true);
    assert.equal(await scontiDelMeseDalBanco(), TETTO - 1, "lo slot e' tornato");
    assert.equal(await premi.annullaPrenotazioneSconto(p.id), false, "una seconda scadenza non trova niente");
    // E il webhook che arriva DOPO la prenotazione (pagamento vero) non duplica.
    const q = await premi.prenotaScontoInvito(CODICE, "amico-che-paga", decidiComeLaCassa);
    assert.equal(q.concesso, true);
    await premi.registraScontoInvito(CODICE, "amico-che-paga");
    assert.equal(await scontiDelMeseDalBanco(), TETTO, "registraScontoInvito dopo la prenotazione e' un no-op");
  });
});
