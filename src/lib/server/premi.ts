// ─────────────────────────────────────────────────────────────────────────────
// I PREMI, LATO DATABASE (v31, 30/7).
//
// Come le bacheche: SQL grezzo, tabelle fuori dallo schema drizzle, e ogni
// funzione col suo `catch` che torna un valore vuoto. Finche' la migrazione
// non e' passata, la pagina dei premi mostra zero — non una schermata rotta.
//
// ── IL TOTALE SI RICALCOLA, NON SI ACCUMULA ──
// Nessuna colonna «mesi guadagnati» da incrementare. I mesi si contano dalle
// righe a ogni lettura: un contatore che si incrementa e' un contatore che
// prima o poi diverge, e quando diverge non c'e' modo di sapere di quanto.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { getDbTx } from "@/db/drizzle-tx";
import { codiceDaByte, mesiDisponibili, normalizzaCodice } from "@/features/premi/premi";
import { eTipoEvento, vaScritto, type TipoEvento } from "@/features/premi/registro";

const nuovoId = () => crypto.randomUUID();

/** L'invito di una persona: ce n'è al massimo uno (`userId` è unico). */
const usoDi = async (userId: string): Promise<string | null> => {
  const r = await db.execute(sql`
    SELECT "id" FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
  `);
  const id = rowsOf(r)[0]?.id;
  return id ? String(id) : null;
};

/** L'ultimo fatto scritto su un invito, o `null` se non ce n'è nessuno. */
const ultimoFatto = async (usoId: string): Promise<TipoEvento | null> => {
  const r = await db.execute(sql`
    SELECT "tipo" FROM "premio_evento"
    WHERE "usoId" = ${usoId} ORDER BY "seq" DESC LIMIT 1
  `);
  const t = rowsOf(r)[0]?.tipo;
  return eTipoEvento(t) ? t : null;
};

/**
 * Scrive un fatto in coda al registro, se vale la pena (blocco L6, 8/8).
 *
 * ⚠️ **Non aggiorna e non cancella mai niente**: è l'intera ragione per cui
 * questa tabella esiste. Se un fatto non cambia lo stato — un `pagato`
 * riconsegnato da Stripe, che succede — non si scrive e non si sbaglia: la
 * decisione sta in `vaScritto`, che è pura e ha le sue unitarie.
 */
const scriviFatto = async (usoId: string, tipo: TipoEvento): Promise<void> => {
  const precedente = await ultimoFatto(usoId);
  if (!vaScritto(precedente, tipo)) return;
  await db.execute(sql`
    INSERT INTO "premio_evento" ("usoId", "tipo") VALUES (${usoId}, ${tipo})
  `);
};

/** Il codice di una persona. Se non ce l'ha, si crea qui. */
export const codicePersonale = async (userId: string): Promise<string | null> => {
  try {
    const gia = await db.execute(sql`
      SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
    `);
    const trovato = rowsOf(gia)[0]?.codice;
    if (trovato) return String(trovato);

    // Qualche tentativo: il codice e' corto, e due persone possono pescarne
    // uno uguale. `ON CONFLICT DO NOTHING` fa fallire in silenzio, quindi si
    // rilegge per sapere com'e' andata davvero.
    for (let i = 0; i < 5; i++) {
      const codice = codiceDaByte(crypto.getRandomValues(new Uint8Array(8)));
      await db.execute(sql`
        INSERT INTO "premio_codice" ("userId", "codice") VALUES (${userId}, ${codice})
        ON CONFLICT DO NOTHING
      `);
      const r = await db.execute(sql`
        SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
      `);
      const c = rowsOf(r)[0]?.codice;
      if (c) return String(c);
    }
    return null;
  } catch {
    return null;
  }
};

/** Di chi e' questo codice? `null` se non esiste. */
export const proprietarioDiCodice = async (codice: unknown): Promise<string | null> => {
  const c = normalizzaCodice(codice);
  if (!c) return null;
  try {
    const r = await db.execute(sql`
      SELECT "userId" FROM "premio_codice" WHERE "codice" = ${c} LIMIT 1
    `);
    const u = rowsOf(r)[0]?.userId;
    return u ? String(u) : null;
  } catch {
    return null;
  }
};

/**
 * Quanti inviti di questo codice hanno **pagato adesso**.
 *
 * ⚠️ IL RIPIEGO SULLA VECCHIA COLONNA E' UNA RAMPA, NON UNA SECONDA VERITA'.
 * Fra il momento in cui questo codice va online e quello in cui Marco preme
 * «Esegui la migrazione» la tabella `premio_evento` **non esiste**, e in quella
 * finestra la query alza. Rispondere zero vorrebbe dire azzerare i mesi
 * maturati di tutti — cioè togliere a delle persone un premio che hanno.
 * Quindi in quel caso, e solo in quel caso, si legge la colonna di prima.
 * Quando la migrazione e' passata, il registro contiene gia' la stessa storia
 * (la v43 la ricopia) e questo ramo non si percorre mai piu'.
 */
const contaPaganti = async (codice: string): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM (
        SELECT DISTINCT ON (e."usoId") e."tipo"
        FROM "premio_evento" e
        JOIN "premio_uso" u ON u."id" = e."usoId"
        WHERE u."codice" = ${codice}
        ORDER BY e."usoId", e."seq" DESC
      ) AS ultimo
      WHERE ultimo."tipo" = 'pagato'
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  } catch {
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "premio_uso"
      WHERE "codice" = ${codice} AND "pagato"
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  }
};

/**
 * Quanti mesi questa persona ha **gia' incassato** in buoni.
 *
 * ⚠️ Zero anche quando la tabella non c'e' (v50 non ancora eseguita), e qui il
 * ripiego e' dalla parte giusta: rispondere zero vuol dire «non risulta che tu
 * abbia speso niente», cioe' il saldo pieno. Sbagliare al contrario —
 * inventare una spesa — toglierebbe a delle persone dei mesi che hanno.
 * Nella finestra fra il deploy e il pulsante «Esegui la migrazione» nessuno ha
 * ancora speso niente, perche' e' questo stesso codice a scrivere le righe.
 */
const contaSpesi = async (userId: string): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("mesi"), 0)::int AS "n"
      FROM "premio_speso" WHERE "userId" = ${userId}
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  } catch {
    return 0;
  }
};

export interface StatoPremi {
  codice: string | null;
  invitati: number;
  invitatiPaganti: number;
  segnalazioniAccettate: number;
  haUsatoUnCodice: boolean;
  /** Mesi gia' trasformati in buoni. Si sottraggono dal maturato. */
  mesiSpesi: number;
}

export const statoPremi = async (userId: string): Promise<StatoPremi> => {
  const vuoto: StatoPremi = {
    codice: null,
    invitati: 0,
    invitatiPaganti: 0,
    segnalazioniAccettate: 0,
    haUsatoUnCodice: false,
    mesiSpesi: 0,
  };
  try {
    const codice = await codicePersonale(userId);
    if (!codice) return vuoto;
    const usi = await db.execute(sql`
      SELECT COUNT(*)::int AS "tot" FROM "premio_uso" WHERE "codice" = ${codice}
    `);
    const riga = rowsOf(usi)[0];
    // ── QUANTI HANNO PAGATO: LO DICE IL REGISTRO (blocco L6, 8/8) ───────────
    // `DISTINCT ON` prende **l'ultimo fatto di ogni invito**, e l'ordine è per
    // sequenza — non per data. Due fatti nello stesso millisecondo sono
    // possibili (il webhook di Stripe consegna in parallelo) e ordinandoli per
    // data uscirebbero a caso: lo stesso invito conterebbe come pagante un
    // giorno sì e uno no. La stessa regola, in una funzione pura che si può
    // provare, sta in `features/premi/registro.ts`.
    const paganti = await contaPaganti(codice);
    let accettate = 0;
    try {
      const f = await db.execute(sql`
        SELECT COUNT(*)::int AS "tot" FROM "feedback"
        WHERE "userId" = ${userId} AND "accettato"
      `);
      accettate = Number(rowsOf(f)[0]?.tot ?? 0);
    } catch {}
    const mio = await db.execute(sql`
      SELECT 1 FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
    `);
    return {
      codice,
      invitati: Number(riga?.tot ?? 0),
      invitatiPaganti: paganti,
      segnalazioniAccettate: accettate,
      haUsatoUnCodice: rowsOf(mio).length > 0,
      mesiSpesi: await contaSpesi(userId),
    };
  } catch {
    return vuoto;
  }
};

/** Registra l'uso di un codice. `false` se qualcosa non torna. */
export const registraUso = async (codice: string, userId: string): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "premio_uso" ("id", "codice", "userId")
      VALUES (${nuovoId()}, ${normalizzaCodice(codice)}, ${userId})
      ON CONFLICT DO NOTHING
    `);
    // ⚠️ L'id si RILEGGE, non si riusa quello appena generato: con
    // `ON CONFLICT DO NOTHING` la riga può essere quella di prima, e scrivere
    // il fatto su un id mai inserito lo lascerebbe orfano — un evento che non
    // appartiene a nessun invito, cioè un premio che non si vedrà mai.
    try {
      const usoId = await usoDi(userId);
      if (usoId) await scriviFatto(usoId, "usato");
    } catch {
      // Il registro non c'è ancora (v43 non eseguita): l'invito è comunque
      // registrato, ed è quello che conta per non perdere il passaparola.
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Segna che chi ha usato un codice ha PAGATO.
 *
 * La chiama il webhook di Stripe al primo pagamento riuscito: e' il momento in
 * cui il premio matura davvero, e l'unico che non si puo' simulare creando
 * account.
 *
 * ⚠️ Dall'8/8 (blocco L6) **scrive un fatto in coda** invece di riscrivere una
 * colonna. Il perché sta in `features/premi/registro.ts`: un pagamento si può
 * rimborsare, e con un booleano l'unico modo di toglierlo è cancellare la
 * traccia che c'era stato.
 */
export const segnaPagato = async (userId: string): Promise<void> => {
  try {
    const usoId = await usoDi(userId);
    if (usoId) await scriviFatto(usoId, "pagato");
  } catch {}
};

/**
 * Segna che dei mesi maturati sono stati **incassati** (9/8).
 *
 * La chiama il webhook quando l'abbonamento nasce davvero, non la cassa quando
 * il buono viene creato: e' la stessa scelta gia' fatta due volte in questo
 * prodotto — il posto fra i primi 500 e il premio per l'invito si assegnano al
 * pagamento, non al carrello. Un carrello abbandonato non deve bruciare i mesi
 * di nessuno, e chi apre la cassa e ci ripensa deve ritrovare il suo saldo.
 *
 * ⚠️ **Non torna un esito, e non deve.** Chi la chiama sta gia' dentro un
 * pagamento incassato: se la scrittura fallisce, la cosa giusta e' che
 * l'abbonamento resti e che noi abbiamo regalato un mese in piu'. Il baratto
 * opposto — far cadere il webhook, che Stripe ritenta, che rifa l'INSERT
 * dell'abbonamento — costa una riga doppia in una tabella che conta i posti
 * promozionali.
 *
 * `mesi` si scarta se non e' un intero positivo: un buono da zero mesi non
 * esiste, e una riga da zero mesi confonderebbe soltanto chi legge il registro.
 */
export const segnaSpeso = async (
  userId: string,
  mesi: number,
  riferimento: string,
): Promise<void> => {
  if (!Number.isFinite(mesi) || Math.floor(mesi) < 1) return;
  if (!riferimento) return;
  try {
    await db.execute(sql`
      INSERT INTO "premio_speso" ("userId", "mesi", "riferimento")
      VALUES (${userId}, ${Math.floor(mesi)}, ${riferimento})
      ON CONFLICT ("riferimento") DO NOTHING
    `);
  } catch {}
};

// ─────────────────────────────────────────────────
// LA CASSA DEI PREMI SOTTO LUCCHETTO (voce 289, tranche 0 della 248, 3/9)
//
// ── IL DIFETTO, MISURATO ──
// La cassa leggeva il saldo (`statoPremi` → `mesiDisponibili`) e creava un
// buono Stripe da quel numero; la spesa la scriveva il webhook, DOPO il
// viaggio della persona su Stripe. Fra la lettura e la scrittura passava la
// vita di una sessione di checkout: 24 ORE. Due casse aperte insieme leggevano
// lo stesso saldo e ricevevano due buoni pieni — `tests/premi-corsa-289.mock-test.ts`
// lo stampa: `buoni=[3,3] regalati=6` su un saldo di 3. A listino sono 189,60 €
// a persona, ripetibili per ogni cassa aperta nella finestra.
//
// ── LA CURA: LEGGERE E SCRIVERE NELLO STESSO ISTANTE, SOTTO LUCCHETTO ──
// E' lo stesso idioma di `contatti-store.ts` (`scriviSottoIlTetto`,
// `pg_advisory_xact_lock`), e l'ordine non e' negoziabile:
//   1. il LOCK, con la chiave della PERSONA — prima di leggere, non dopo;
//   2. la LETTURA del saldo, dentro la stessa transazione (in READ COMMITTED
//      ogni istruzione prende uno snapshot nuovo: chi arriva secondo vede la
//      prenotazione di chi e' passato prima);
//   3. la SCRITTURA della prenotazione, nella stessa transazione: una riga di
//      `premio_speso` con un riferimento provvisorio.
// La decisione e la scrittura succedono nello stesso istante: la finestra di
// 24 ore diventa zero.
//
// ── PERCHE' UNA PRENOTAZIONE, E NON LA SPESA DEFINITIVA ──
// «Un carrello abbandonato non deve bruciare i mesi di nessuno» (9/8) resta
// vero. La riga scritta qui porta un riferimento `prenotazione:<uuid>`; il
// webhook, al pagamento, la CONFERMA riscrivendo il riferimento con l'id
// dell'abbonamento (e la sua `segnaSpeso` diventa un no-op, per l'indice
// unico); alla scadenza della sessione (`checkout.session.expired`, che Stripe
// manda dopo 24 h) la riga si LIBERA. Nessuna colonna nuova, nessuna migrazione:
// lo stato vive nel riferimento, e la tabella e' quella della v50.
//
// ── COSA NON STA DENTRO LA TRANSAZIONE ──
// Il buono di Stripe. Una chiamata HTTP a un fornitore dentro un lock di
// database e' una fila che aspetta un server altrui: la transazione si chiude
// PRIMA, e se poi il buono non nasce la prenotazione si libera subito
// (`annullaPrenotazionePremio`). Meglio un saldo intatto che un buono orfano.
// ─────────────────────────────────────────────────

const PREFISSO_PRENOTAZIONE = "prenotazione:";

/** La chiave del lucchetto e' della PERSONA: due persone non si aspettano a vicenda. */
const chiaveLucchettoPremi = (userId: string): string => `premi:${userId}`;

export interface PrenotazionePremio {
  /** I mesi prenotati: quelli del buono. Zero = nessun buono, nessuna riga. */
  mesi: number;
  /** Il riferimento provvisorio della riga, da mettere nei metadata della cassa. */
  riferimento: string | null;
}

/**
 * Legge il saldo e prenota la spesa nello stesso istante, sotto lucchetto.
 * Torna i mesi prenotati (quelli da mettere nel buono) e il riferimento della
 * riga. Un guasto qualsiasi → `{ mesi: 0, riferimento: null }`: la cassa parte
 * senza buono, come gia' faceva con le letture indulgenti — un regalo mancato
 * non blocca un pagamento, e la transazione ha fatto rollback da sola.
 *
 * ⚠️ `decidi` riceve il saldo e dice quanti mesi vanno nel buono (la regola e'
 * `scontoAllaCassa`, pura, in `features/premi/sconti.ts`): la decisione resta
 * dove ha le sue prove, ma viene PRESA dentro il lucchetto.
 */
export const prenotaPremioAllaCassa = async (
  userId: string,
  decidi: (saldo: StatoPremi) => number,
): Promise<PrenotazionePremio> => {
  try {
    const connessione = await getDbTx();
    return await connessione.transaction(async (tx) => {
      await tx.execute(sql`
        SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoPremi(userId)}))
      `);
      const saldo = await statoPremiIn(tx, userId);
      const mesi = Math.floor(decidi(saldo));
      if (!Number.isFinite(mesi) || mesi < 1) return { mesi: 0, riferimento: null };
      // ⚠️ Mai piu' del saldo, anche se `decidi` lo chiedesse: il lucchetto
      // protegge la lettura, questo protegge dalla regola.
      const disponibili = mesiDisponibiliDa(saldo);
      if (mesi > disponibili) return { mesi: 0, riferimento: null };
      const riferimento = `${PREFISSO_PRENOTAZIONE}${crypto.randomUUID()}`;
      const r = await tx.execute(sql`
        INSERT INTO "premio_speso" ("userId", "mesi", "riferimento")
        VALUES (${userId}, ${mesi}, ${riferimento})
        ON CONFLICT ("riferimento") DO NOTHING
        RETURNING "riferimento"
      `);
      return rowsOf(r).length > 0 ? { mesi, riferimento } : { mesi: 0, riferimento: null };
    });
  } catch {
    return { mesi: 0, riferimento: null };
  }
};

/**
 * Il pagamento e' vero: la prenotazione diventa la spesa definitiva, col
 * riferimento dell'abbonamento. Una istruzione sola, ripetibile: una riconsegna
 * del webhook trova il riferimento gia' riscritto e non tocca niente.
 * ⚠️ Se `subscriptionId` e' gia' in tabella (riconsegna dopo la riscrittura),
 * l'UPDATE alzerebbe per l'indice unico: si prova prima la lettura.
 */
export const confermaPrenotazionePremio = async (
  riferimento: string | null | undefined,
  subscriptionId: string,
): Promise<"confermata" | "gia-confermata" | "assente" | "guasto"> => {
  if (!riferimento || !riferimento.startsWith(PREFISSO_PRENOTAZIONE)) return "assente";
  try {
    // ⚠️ Sullo stesso driver della prenotazione (`getDbTx`), non su `db`:
    // il banco che prova la prenotazione deve poter provare anche questa.
    const connessione = await getDbTx();
    const gia = await connessione.execute(sql`
      SELECT 1 FROM "premio_speso" WHERE "riferimento" = ${subscriptionId} LIMIT 1
    `);
    if (rowsOf(gia).length > 0) return "gia-confermata";
    const r = await connessione.execute(sql`
      UPDATE "premio_speso" SET "riferimento" = ${subscriptionId}
      WHERE "riferimento" = ${riferimento}
      RETURNING "riferimento"
    `);
    return rowsOf(r).length > 0 ? "confermata" : "assente";
  } catch {
    return "guasto";
  }
};

/**
 * La cassa e' scaduta (Stripe: `checkout.session.expired`, dopo 24 h) o il
 * buono non e' nato: la prenotazione si libera e i mesi tornano al saldo.
 * Tocca SOLO le righe provvisorie: una spesa confermata ha un altro riferimento
 * e non puo' finire qui per sbaglio.
 */
export const annullaPrenotazionePremio = async (
  riferimento: string | null | undefined,
): Promise<boolean> => {
  if (!riferimento || !riferimento.startsWith(PREFISSO_PRENOTAZIONE)) return false;
  try {
    const connessione = await getDbTx();
    const r = await connessione.execute(sql`
      DELETE FROM "premio_speso" WHERE "riferimento" = ${riferimento}
      RETURNING "riferimento"
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

/** Il saldo spendibile, dalla stessa regola pura che usa la cassa. */
const mesiDisponibiliDa = (s: StatoPremi): number =>
  mesiDisponibili(s.invitatiPaganti, s.segnalazioniAccettate, s.mesiSpesi);

/**
 * `statoPremi`, ma sulla maniglia di una transazione. E' la stessa lettura di
 * `statoPremi` — stesse query, stessa forma — con una differenza che e' tutto
 * il punto: gira DENTRO il lucchetto, quindi vede le prenotazioni di chi e'
 * passato prima. Un `statoPremi` chiamato fuori dalla transazione leggerebbe
 * col `db` di neon-http, cioe' su un'altra connessione: il lock non varrebbe.
 */
const statoPremiIn = async (
  tx: { execute: (q: ReturnType<typeof sql>) => Promise<unknown> },
  userId: string,
): Promise<StatoPremi> => {
  const vuoto: StatoPremi = {
    codice: null,
    invitati: 0,
    invitatiPaganti: 0,
    segnalazioniAccettate: 0,
    haUsatoUnCodice: false,
    mesiSpesi: 0,
  };
  const codiceRiga = rowsOf(
    await tx.execute(sql`SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1`),
  )[0]?.codice;
  // Senza codice non ci sono inviti, ma le segnalazioni beta valgono lo stesso:
  // a differenza di `statoPremi`, qui il saldo si legge per intero anche a
  // codice assente, perche' un tester senza codice ha comunque dei mesi.
  const codice = codiceRiga ? String(codiceRiga) : null;
  let paganti = 0;
  let invitati = 0;
  if (codice) {
    invitati = Number(
      rowsOf(await tx.execute(sql`
        SELECT COUNT(*)::int AS "tot" FROM "premio_uso" WHERE "codice" = ${codice}
      `))[0]?.tot ?? 0,
    );
    try {
      paganti = Number(
        rowsOf(await tx.execute(sql`
          SELECT COUNT(*)::int AS "n" FROM (
            SELECT DISTINCT ON (e."usoId") e."tipo"
            FROM "premio_evento" e
            JOIN "premio_uso" u ON u."id" = e."usoId"
            WHERE u."codice" = ${codice}
            ORDER BY e."usoId", e."seq" DESC
          ) AS ultimo
          WHERE ultimo."tipo" = 'pagato'
        `))[0]?.n ?? 0,
      );
    } catch {
      // ⚠️ Dentro una transazione un errore la abortisce: qui NON si ripiega
      // sulla vecchia colonna come fa `contaPaganti`. Si lascia salire, e la
      // cassa parte senza buono — il caso «v43 non eseguita» in produzione non
      // esiste piu' dal 8/8.
      throw new Error("premio_evento non leggibile dentro la transazione");
    }
  }
  let accettate = 0;
  try {
    accettate = Number(
      rowsOf(await tx.execute(sql`
        SELECT COUNT(*)::int AS "tot" FROM "feedback" WHERE "userId" = ${userId} AND "accettato"
      `))[0]?.tot ?? 0,
    );
  } catch {
    throw new Error("feedback non leggibile dentro la transazione");
  }
  const mio = rowsOf(
    await tx.execute(sql`SELECT 1 FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1`),
  );
  const spesi = Number(
    rowsOf(await tx.execute(sql`
      SELECT COALESCE(SUM("mesi"), 0)::int AS "n" FROM "premio_speso" WHERE "userId" = ${userId}
    `))[0]?.n ?? 0,
  );
  return {
    ...vuoto,
    codice,
    invitati,
    invitatiPaganti: paganti,
    segnalazioniAccettate: accettate,
    haUsatoUnCodice: mio.length > 0,
    mesiSpesi: spesi,
  };
};

// ─────────────────────────────────────────────────
// LO SCONTO D'INVITO SOTTO LUCCHETTO (corsa 2 della tranche 0, 3/9)
//
// ── IL DIFETTO ──
// Stessa forma della corsa 1. La cassa leggeva `scontiDelMese(codice)` — quanti
// amici quel codice ha gia' scontato questo mese, tetto 5 — e creava il buono;
// la riga di `premio_sconto` la scriveva il webhook al pagamento. Fra i due,
// il viaggio su Stripe. Cinque amici alle casse insieme leggono tutti «4 su 5»
// e ricevono tutti lo sconto: il tetto mensile del codice non e' un tetto.
//
// ── LA CURA: LA STESSA MANO DELLA CORSA 1 ──
// Lock con la chiave del CODICE (e' il codice che ha il tetto, non la persona),
// conteggio del mese DENTRO la transazione, decisione, scrittura della riga
// nella stessa transazione. `premio_sconto.userId` e' UNIQUE — uno sconto per
// persona, per sempre — quindi la riga prenotata E' gia' la riga definitiva:
// il webhook (`registraScontoInvito`, che resta al suo posto) trova il
// conflitto e non fa niente. Alla scadenza della cassa la riga si toglie, e lo
// slot del mese torna al codice. Nessuna migrazione: la tabella e' la v64.
// ─────────────────────────────────────────────────

const chiaveLucchettoInvito = (codice: string): string => `premi:invito:${codice}`;

export interface PrenotazioneSconto {
  concesso: boolean;
  /** L'id della riga scritta, da mettere nei metadata: la scadenza lo usa per liberare. */
  id: string | null;
}

/**
 * Conta gli sconti del mese e scrive quello di questa persona nello stesso
 * istante, sotto il lucchetto del codice. `decidi` riceve il conteggio e dice
 * se lo sconto va concesso (la regola e' `scontoInvitoAnnuale`, pura): come
 * nella corsa 1, la decisione resta dove ha le prove ma viene presa dentro il
 * lucchetto. Guasto → niente sconto, niente riga.
 */
export const prenotaScontoInvito = async (
  codice: string,
  userId: string,
  decidi: (scontiGiaUsatiQuestoMese: number) => boolean,
): Promise<PrenotazioneSconto> => {
  const c = normalizzaCodice(codice);
  if (!c) return { concesso: false, id: null };
  try {
    const connessione = await getDbTx();
    return await connessione.transaction(async (tx) => {
      await tx.execute(sql`
        SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoInvito(c)}))
      `);
      const usati = Number(
        rowsOf(await tx.execute(sql`
          SELECT COUNT(*)::int AS "n" FROM "premio_sconto"
          WHERE "codice" = ${c}
            AND "at" >= date_trunc('month', now())
        `))[0]?.n ?? 0,
      );
      if (!decidi(usati)) return { concesso: false, id: null };
      const id = crypto.randomUUID();
      const r = await tx.execute(sql`
        INSERT INTO "premio_sconto" ("id", "codice", "userId")
        VALUES (${id}, ${c}, ${userId})
        ON CONFLICT ("userId") DO NOTHING
        RETURNING "id"
      `);
      // Zero righe: questa persona ha gia' avuto il suo sconto (indice unico).
      return rowsOf(r).length > 0 ? { concesso: true, id } : { concesso: false, id: null };
    });
  } catch {
    return { concesso: false, id: null };
  }
};

/**
 * La cassa e' scaduta o il buono non e' nato: la riga si toglie e lo slot del
 * mese torna al codice. Per id, cosi' non si puo' toccare la riga di un altro.
 */
export const annullaPrenotazioneSconto = async (
  id: string | null | undefined,
): Promise<boolean> => {
  if (!id) return false;
  try {
    const connessione = await getDbTx();
    const r = await connessione.execute(sql`
      DELETE FROM "premio_sconto" WHERE "id" = ${id} RETURNING "id"
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

/**
 * Toglie il premio quando il pagamento **torna indietro** — rimborso o
 * contestazione della carta.
 *
 * ⚠️ Questa è la metà che con una colonna booleana non si poteva scrivere. Non
 * cancella il `pagato`: gli mette accanto un `annullato`, quindi resta scritto
 * che quel mese era stato riconosciuto e **quando** è stato tolto. Se un domani
 * qualcuno contesta il proprio conteggio, c'è qualcosa da leggere invece che un
 * numero da difendere.
 */
export const annullaPremio = async (userId: string): Promise<void> => {
  try {
    const usoId = await usoDi(userId);
    if (usoId) await scriviFatto(usoId, "annullato");
  } catch {}
};

// ── LO SCONTO DELL'INVITO ALL'ANNUALE (voce 95, 28/8) ──────────────────────
// Tre letture e una scrittura, tutte indulgenti: finche' la migrazione v64
// non e' passata le query alzano, e alzare qui vuol dire «sconto non
// applicato» o «conteggio a zero» — mai un pagamento bloccato.

/** Il codice che questa persona ha collegato alla iscrizione, se c'e'. */
export const usoInvito = async (
  userId: string,
): Promise<{ codice: string } | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "codice" FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
    `);
    const c = rowsOf(r)[0]?.codice;
    return c ? { codice: String(c) } : null;
  } catch {
    return null;
  }
};

/** Giorni dall'iscrizione di una persona, o `null` se non si sa. */
export const giorniDiIscrizione = async (userId: string): Promise<number | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "createdAt" FROM "users" WHERE "id" = ${userId} LIMIT 1
    `);
    const at = rowsOf(r)[0]?.createdAt;
    if (!at) return null;
    const ms = at instanceof Date ? at.getTime() : new Date(String(at)).getTime();
    if (!Number.isFinite(ms)) return null;
    return Math.floor((Date.now() - ms) / 86_400_000);
  } catch {
    return null;
  }
};

/** Quanti sconti d'invito il codice ha gia' regalato in questo mese di calendario. */
export const scontiDelMese = async (codice: string): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "premio_sconto"
      WHERE "codice" = ${codice}
        AND "at" >= date_trunc('month', now())
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Segna che il codice ha scontato questa persona (lo chiama il webhook al
 * pagamento, non la cassa: un carrello abbandonato non brucia uno dei cinque).
 * Una persona una volta sola: lo sconto non si accumula.
 */
export const registraScontoInvito = async (
  codice: string,
  userId: string,
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "premio_sconto" ("id", "codice", "userId")
      VALUES (${crypto.randomUUID()}, ${normalizzaCodice(codice)}, ${userId})
      ON CONFLICT ("userId") DO NOTHING
    `);
  } catch {}
};
