// ─────────────────────────────────────────────────────────────────────────────
// IL RACCOGLITORE (8/8)
//
// ── COSA RACCOGLIE ──
// Le prenotazioni rimaste indietro. Quando una scrittura su R2 non arriva in
// fondo — il processo muore, la rete cade, la risposta si perde — la riga resta
// viva e i suoi byte restano **prenotati**. Nessuno li libera, ed e' voluto:
// liberarli su un'ipotesi significherebbe dichiarare libero uno spazio che
// potrebbe essere occupato. Questo processo va a vedere com'e' andata davvero.
//
// ── ⚠️ LE DUE COSE CHE NON PUO' FARE, E NON SONO PRUDENZA ECCESSIVA ──
//
// 1. **Non cancella niente da R2.** Rimandato per decisione di Marco.
// 2. **Non annulla una prenotazione perche' non trova l'oggetto.** «Non lo
//    vedo» non significa «non arrivera' piu'»: un PUT in volo puo' atterrare un
//    secondo dopo, e allora i byte liberati coprirebbero un oggetto che esiste,
//    pagato e invisibile. `verdettoRaccoglitore` non ha proprio una via verso
//    l'annullamento, ed e' provato in `tests/storage-tetto.test.ts`.
//
// ── L'UNICA LIBERAZIONE AUTOMATICA, E PERCHE' E' DIMOSTRABILE ──
// Una riga scaduta, ancora `prenotato`, con **`inviata_il IS NULL`**: quella
// colonna viene scritta e confermata *prima* della chiamata di rete, quindi se
// e' vuota la richiesta non e' mai partita. Non e' un'osservazione su R2 — e'
// un fatto scritto nel nostro database. `annulla()` ricontrolla la condizione
// sotto lock prima di toccare i contatori.
// ⚠️ E' l'unico caso, e va tenuto separato nella testa da quello sopra: li'
// si guarda il bucket e non si conclude niente, qui si guarda un dato nostro.
//
// ── QUANTO COSTA ──
// **Una operazione Class B per prenotazione guardata, zero Class A.** Il tetto
// per corsa e' `MASSIME_PER_CORSA`. Con una corsa al giorno sono 6.000
// operazioni al mese contro un milione di riserva: irrilevante. ⚠️ Non usa
// `elenca()` di proposito: un elenco costerebbe Class A, che e' la classe
// scarsa (1 M contro 10 M).
//
// ── L'AFFAMAMENTO, E COME SI EVITA ──
// Alcune prenotazioni sono **indecidibili per sempre**: gli oggetti caricati
// prima dell'8/8 non hanno lo sha256 nei metadati. Se la coda fosse ordinata per
// eta', quelle — che sono le piu' vecchie — occuperebbero tutti i posti a ogni
// corsa e le prenotazioni nuove non verrebbero guardate mai. Per questo ogni
// riga porta `riguarda_dopo` (attesa che raddoppia) e `controlli`: dopo
// `CONTROLLI_PRIMA_DI_ARRENDERSI` la riga **esce dalla coda** e passa a una
// persona.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { getDbTx } from "@/db/drizzle-tx";
import {
  CONTROLLI_PRIMA_DI_ARRENDERSI,
  MASSIME_PER_CORSA,
  quandoRiguardare,
  quanteNeGuardo,
  verdettoRaccoglitore,
} from "@/features/storage/prenotazione-logica";
import { rowsOf } from "@/lib/server/sql-rows";
import { annulla, conferma } from "@/lib/server/storage-guard";
import { getStorage } from "@/lib/storage";

export type InnescoRaccolta = "cron" | "pannello" | "prova";

export interface EsitoRaccolta {
  ok: boolean;
  /**
   * Perche' non ha girato — oppure perche' si e' fermata a meta'.
   *
   * ⚠️ `tempo-scaduto` non vuol dire «fallita»: vuol dire che il lavoro fatto
   * e' scritto e il resto aspetta la corsa dopo. Un troncamento silenzioso si
   * legge come «ho finito», ed e' il modo in cui una coda cresce senza che
   * nessuno se ne accorga.
   */
  motivo?: "gia-in-corso" | "storage-assente" | "budget-finito" | "tempo-scaduto";
  guardate: number;
  confermate: number;
  annullate: number;
  lasciateAmbigue: number;
  allarmi: number;
  classBSpese: number;
  /** Quante hanno esaurito i tentativi e aspettano una persona. */
  inQuarantena: number;
}

const VUOTO = {
  guardate: 0, confermate: 0, annullate: 0,
  lasciateAmbigue: 0, allarmi: 0, classBSpese: 0, inQuarantena: 0,
};

/**
 * Quanto puo' durare una corsa prima che si consideri morta e la si sblocchi.
 * ⚠️ Deve stare COMODAMENTE sopra `maxDuration` della rotta: se fosse piu'
 * corto, una corsa lenta ma viva verrebbe dichiarata morta mentre lavora e una
 * seconda partirebbe accanto.
 */
const MINUTI_PRIMA_DI_DARLA_PER_MORTA = 15;

/**
 * ⚠️ IL TEMPO DELLA CORSA, E PERCHE' E' NATO INSIEME ALLE DUE CODE (10/8).
 *
 * Separare il lavoro gratis da quello a pagamento ha tolto uno stallo e ne ha
 * creato un altro, piu' banale: prima il tetto per corsa era `MASSIME_PER_CORSA`
 * operazioni **in tutto**, adesso possono essere fino a duecento annullamenti
 * **piu'** duecento HEAD. E ogni annullamento e' una transazione a se', con un
 * `SELECT ... FOR UPDATE` sulla riga globale: quattro o cinque viaggi verso
 * Neon. La rotta del cron ha `maxDuration = 60`, e il commento che ci sta
 * accanto dice gia' che «duecento prenotazioni con una HEAD ciascuna non stanno
 * in dieci secondi».
 *
 * Senza una scadenza la corsa verrebbe **uccisa a meta'**: il lavoro gia' fatto
 * resta (ogni annullamento chiude la sua transazione da se'), ma il ciclo a
 * pagamento non partirebbe mai e il record della corsa resterebbe aperto fino
 * allo sblocco dei quindici minuti.
 *
 * ⚠️ Il margine e' largo di proposito: dentro i 60 secondi ci stanno anche
 * l'avvio della funzione, l'ultima operazione gia' partita e la chiusura del
 * posto, che deve riuscire in ogni caso.
 */
const MILLISECONDI_PER_CORSA = 40_000;

// ── LA CLAUSOLA DELLA CORSA ────────────────────────────────────────────────

/**
 * Prende il posto, se e' libero. Torna l'id della corsa oppure `null` se ce
 * n'e' gia' una viva.
 *
 * ⚠️ Non c'e' nessun `WHERE NOT EXISTS`: quello **non e' atomico** e due corse
 * simultanee passerebbero entrambe. Il posto lo assegna l'indice unico
 * parziale `una_sola_raccolta_viva`, e la seconda INSERT fallisce.
 */
const prendiIlPosto = async (innesco: InnescoRaccolta): Promise<string | null> => {
  const tx = await getDbTx();

  // Prima si sblocca chi e' morto senza chiudere. ⚠️ Idempotente e senza corse:
  // due esecuzioni simultanee scrivono lo stesso valore sulle stesse righe.
  await tx.execute(sql`
    UPDATE "storage_raccolta"
       SET "finita_il" = now(), "esito" = 'interrotta'
     WHERE "finita_il" IS NULL
       AND "iniziata_il" < now() - (${MINUTI_PRIMA_DI_DARLA_PER_MORTA} * interval '1 minute')
  `);

  try {
    const r = rowsOf(
      await tx.execute(sql`
        INSERT INTO "storage_raccolta" ("innescata_da") VALUES (${innesco})
        RETURNING "id"
      `),
    )[0];
    return r?.id ? String(r.id) : null;
  } catch {
    // L'indice unico ha detto di no: c'e' gia' una corsa viva. Non e' un
    // guasto, e' esattamente il comportamento voluto.
    return null;
  }
};

const chiudiIlPosto = async (id: string, e: EsitoRaccolta) => {
  const tx = await getDbTx();
  await tx.execute(sql`
    UPDATE "storage_raccolta"
       SET "finita_il" = now(),
           "guardate" = ${e.guardate},
           "confermate" = ${e.confermate},
           "lasciate_ambigue" = ${e.lasciateAmbigue},
           "allarmi" = ${e.allarmi},
           "class_b_spese" = ${e.classBSpese},
           "esito" = ${e.motivo ?? "ok"}
     WHERE "id" = ${id}::uuid
  `);
};

// ── LA CODA ────────────────────────────────────────────────────────────────

interface Candidata {
  id: string;
  chiave: string;
  pesoAtteso: number;
  sha256Atteso: string;
  stato: string;
  inviataIl: Date | null;
  controlli: number;
}

const COLONNE = sql`"id","chiave","peso_atteso","sha256_atteso","stato","inviata_il","controlli"`;

/**
 * ⚠️ IL PEZZO DI CODA CHE NON COSTA NIENTE (10/8).
 *
 * Una riga ancora `prenotato` con `inviata_il IS NULL` si chiude **senza
 * toccare R2**: la prova che la richiesta non e' mai partita sta in una colonna
 * nostra, e `annulla()` la ricontrolla sotto lock. Zero operazioni Class B,
 * zero soldi.
 *
 * Prima queste righe stavano nella stessa coda delle altre e passavano dallo
 * stesso cancello del budget. Conseguenza: **con il contatore Class B pieno il
 * raccoglitore non faceva piu' niente**, nemmeno il lavoro gratis — e quel
 * lavoro e' l'unico che libera byte in automatico. Uno stallo che si
 * auto-alimenta: i byte restano prenotati, lo spazio non torna, e l'unica cosa
 * che potrebbe rimetterlo a posto e' spenta dal contatore fino al giorno 16.
 * ⚠️ E non e' teoria: il 9/8 il contatore delle letture segnava 700 con il
 * registro ancora vuoto. Un contatore che si gonfia da solo esiste gia'.
 */
const daLiberareGratis = async (quante: number): Promise<Candidata[]> => {
  const tx = await getDbTx();
  const righe = rowsOf(
    await tx.execute(sql`
      SELECT ${COLONNE}
        FROM "storage_reservation"
       WHERE "stato" = 'prenotato'
         AND "inviata_il" IS NULL
         AND "scade_il" < now()
         AND ("riguarda_dopo" IS NULL OR "riguarda_dopo" <= now())
         AND "controlli" < ${CONTROLLI_PRIMA_DI_ARRENDERSI}
       ORDER BY "scade_il" ASC
       LIMIT ${quante}
    `),
  );
  return righe.map(inCandidata);
};

/**
 * Le prenotazioni da GUARDARE su R2, cioe' quelle che costano una Class B.
 *
 * ⚠️ L'ordine e' `riguarda_dopo` con i NULL per primi: una riga mai guardata
 * viene prima di una gia' rimandata. Ed e' la ragione per cui le indecidibili
 * non affamano la coda — a ogni giro finiscono piu' in la'.
 *
 * ⚠️ Le gratuite sono ESCLUSE da qui: le prende `daLiberareGratis`, e se
 * restassero anche in questa coda occuperebbero posti del budget per un lavoro
 * che il budget non lo tocca.
 */
const daGuardare = async (quante: number): Promise<Candidata[]> => {
  const tx = await getDbTx();
  const righe = rowsOf(
    await tx.execute(sql`
      SELECT ${COLONNE}
        FROM "storage_reservation"
       WHERE "stato" IN ('prenotato','ambiguo')
         AND "scade_il" < now()
         AND ("riguarda_dopo" IS NULL OR "riguarda_dopo" <= now())
         AND "controlli" < ${CONTROLLI_PRIMA_DI_ARRENDERSI}
         AND NOT ("stato" = 'prenotato' AND "inviata_il" IS NULL)
       ORDER BY "riguarda_dopo" ASC NULLS FIRST, "scade_il" ASC
       LIMIT ${quante}
    `),
  );
  return righe.map(inCandidata);
};

const inCandidata = (r: Record<string, unknown>): Candidata => ({
  id: String(r.id),
  chiave: String(r.chiave),
  pesoAtteso: Number(r.peso_atteso),
  sha256Atteso: String(r.sha256_atteso ?? ""),
  stato: String(r.stato),
  inviataIl: r.inviata_il ? new Date(String(r.inviata_il)) : null,
  controlli: Number(r.controlli ?? 0),
});

/** Rimanda la riga, registrando cosa si e' visto. */
const rimanda = async (c: Candidata, nota: string) => {
  const tx = await getDbTx();
  const controlli = c.controlli + 1;
  const quando = quandoRiguardare(controlli, new Date());
  await tx.execute(sql`
    UPDATE "storage_reservation"
       SET "controlli" = ${controlli},
           "controllato_il" = now(),
           "riguarda_dopo" = ${quando ? quando.toISOString() : null},
           "nota" = ${nota},
           "stato" = CASE WHEN "stato" = 'prenotato' THEN 'ambiguo' ELSE "stato" END
     WHERE "id" = ${c.id}::uuid
       AND "stato" IN ('prenotato','ambiguo')
  `);
};

// ── LA CORSA ───────────────────────────────────────────────────────────────

export const raccogli = async (innesco: InnescoRaccolta): Promise<EsitoRaccolta> => {
  const storage = getStorage();
  if (!storage.isConfigured() || !storage.head) {
    return { ok: false, motivo: "storage-assente", ...VUOTO };
  }

  const idCorsa = await prendiIlPosto(innesco);
  if (!idCorsa) return { ok: false, motivo: "gia-in-corso", ...VUOTO };

  const esito: EsitoRaccolta = { ok: true, ...VUOTO };
  // ⚠️ La scadenza si fissa QUI, non dentro i cicli: un `Date.now()` letto a
  // ogni giro misurerebbe il tempo dall'inizio del giro, non della corsa.
  const finePrevista = Date.now() + MILLISECONDI_PER_CORSA;
  const scaduto = () => Date.now() >= finePrevista;
  try {
    const tx = await getDbTx();
    const b = rowsOf(
      await tx.execute(sql`SELECT "class_b_periodo" FROM "storage_budget" WHERE "id" = 'globale'`),
    )[0];
    // ⚠️ Nessuna riga di budget = tetto non inizializzato. Si esce senza
    // guardare niente: un raccoglitore che spende operazioni senza sapere
    // quante ne restano e' il contrario di un tetto.
    if (!b) {
      esito.ok = false;
      esito.motivo = "budget-finito";
      return esito;
    }

    // ── PRIMA IL LAVORO GRATIS, E FUORI DA OGNI CANCELLO DEL BUDGET (10/8).
    //    La richiesta non e' mai partita: `annulla()` ricontrolla da se'
    //    `stato='prenotato' AND inviata_il IS NULL` sotto lock, quindi se la
    //    riga e' cambiata sotto non tocca niente. Nessuna Class B spesa, quindi
    //    nessuna ragione perche' un contatore pieno lo impedisca — ed e'
    //    l'unico lavoro che libera byte in automatico.
    for (const c of await daLiberareGratis(MASSIME_PER_CORSA)) {
      if (scaduto()) {
        esito.motivo = "tempo-scaduto";
        return esito;
      }
      await annulla(c.id);
      esito.annullate += 1;
      esito.guardate += 1;
    }

    // ── POI IL LAVORO CHE COSTA: una HEAD a testa, cioe' una Class B.
    const candidate = await daGuardare(MASSIME_PER_CORSA);
    const quante = quanteNeGuardo({
      classBUsate: Number(b.class_b_periodo ?? 0),
      massimoPerCorsa: MASSIME_PER_CORSA,
      candidate: candidate.length,
    });
    if (quante === 0 && candidate.length > 0) {
      // ⚠️ Si DICE che il budget ha fermato la parte a pagamento, ma non si
      // torna indietro sulle liberazioni gia' fatte qui sopra: sono scritte nel
      // database e sono vere. Prima questo `return` stava PRIMA di loro, e con
      // il contatore pieno il raccoglitore non liberava piu' niente.
      esito.ok = false;
      esito.motivo = "budget-finito";
      return esito;
    }

    for (const c of candidate.slice(0, quante)) {
      if (scaduto()) {
        esito.motivo = "tempo-scaduto";
        return esito;
      }
      let trovato: { peso: number; sha256: string | null } | null = null;
      let raggiungibile = true;
      try {
        const m = await storage.head(c.chiave);
        trovato = m ? { peso: m.peso, sha256: m.sha256 } : null;
      } catch {
        // ⚠️ «Non lo so» non e' «non c'e'». Un guasto di rete NON deve
        // diventare un verdetto: la riga si rimanda e basta.
        raggiungibile = false;
      }
      esito.classBSpese += 1;
      esito.guardate += 1;
      await segnaLetturaClassB();

      const v = verdettoRaccoglitore({
        trovato,
        pesoAtteso: c.pesoAtteso,
        sha256Atteso: c.sha256Atteso,
        r2Raggiungibile: raggiungibile,
      });

      if (v.azione === "conferma") {
        // ⚠️ `conferma()` rilegge lo stato sotto `FOR UPDATE` ed esce se non e'
        // piu' 'prenotato'/'ambiguo': se qualcuno l'ha risolta mentre facevamo
        // la HEAD, non si conta due volte. La doppia conferma e' impossibile
        // qui, e non per attenzione nostra — per costruzione di `conferma`.
        await conferma(c.id, null);
        esito.confermate += 1;
      } else if (v.azione === "allarme") {
        await rimanda(c, `ALLARME: ${v.motivo}`);
        esito.allarmi += 1;
      } else {
        await rimanda(c, v.motivo);
        esito.lasciateAmbigue += 1;
        if (c.controlli + 1 >= CONTROLLI_PRIMA_DI_ARRENDERSI) esito.inQuarantena += 1;
      }
    }

    return esito;
  } finally {
    // ⚠️ SEMPRE. Una corsa che muore senza chiudere il proprio posto bloccherebbe
    // tutte le successive per `MINUTI_PRIMA_DI_DARLA_PER_MORTA`.
    await chiudiIlPosto(idCorsa, esito).catch(() => {
      /* se non si riesce a chiudere, ci pensa lo sblocco della corsa dopo */
    });
  }
};

/**
 * Conta la HEAD appena fatta. ⚠️ Si conta **dopo**, e senza rifiutare: la
 * chiamata e' gia' partita e Cloudflare l'ha gia' contata. Rifiutare qui non
 * risparmierebbe niente e falserebbe soltanto il nostro registro.
 */
const segnaLetturaClassB = async () => {
  const tx = await getDbTx();
  await tx.execute(sql`
    UPDATE "storage_budget" SET "class_b_periodo" = "class_b_periodo" + 1
     WHERE "id" = 'globale'
  `);
};

/**
 * Le prenotazioni che aspettano una persona: tentativi esauriti, oppure un
 * allarme. ⚠️ Non le tocca — le mostra. Chi le risolve e' un essere umano.
 */
export const inQuarantena = async (max = 100) => {
  const tx = await getDbTx();
  return rowsOf(
    await tx.execute(sql`
      SELECT "id","chiave","user_id","peso_atteso","stato","controlli","nota","created_at"
        FROM "storage_reservation"
       WHERE "stato" IN ('prenotato','ambiguo')
         AND ("controlli" >= ${CONTROLLI_PRIMA_DI_ARRENDERSI} OR "nota" LIKE 'ALLARME%')
       ORDER BY "created_at" ASC
       LIMIT ${max}
    `),
  );
};
