// ─────────────────────────────────────────────────────────────────────────────
// LE RICHIESTE DI CONTATTO, LATO SERVER (voce 36).
//
// Le REGOLE stanno in `lib/contatti.ts` e sono pure. Qui c'è quello che tocca
// il database — e una cosa in più che vale la pena spiegare, perché è il motivo
// per cui questo file è fatto così.
//
// ── ⚠️ PERCHÉ L'INVIO PRENDE LE SUE DIPENDENZE DA FUORI ──
// `creaRichiestaContatto` non chiama il database: riceve un oggetto di funzioni
// e chiama quelle. In produzione gliele passa `dipendenzeReali()`, che sono le
// query vere; in prova gliene passa di finte.
//
// Non è un vezzo. Le cose che questa funzione deve garantire — «se il
// destinatario ha chiuso i contatti NON si scrive niente e NON parte nessuna
// notifica», «un duplicato non genera una campanella», «il limite non si aggira
// saltando l'interfaccia» — sono tutte NEGAZIONI, e una negazione non si prova
// guardando lo schermo: si prova contando le chiamate che *non* sono state
// fatte. Con il database vero, in un ambiente in cui il database non c'è
// (`.env.local` non punta a Neon), quelle prove non esisterebbero affatto.
//
// ── E LE LETTURE? ──
// Le letture sono resilienti alla maniera del resto del social: tabella non
// ancora migrata o database che tossisce → elenco vuoto, mai un 500. Una
// richiesta di contatto che non si carica non deve portarsi dietro il profilo.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
// ⚠️ La connessione con le transazioni vere. `db` è `neon-http`, che le
// istruzioni le manda una per volta: un lock preso lì sarebbe rilasciato prima
// della lettura successiva, cioè non servirebbe a niente. `getDbTx` apre il
// pool WebSocket, ed è la stessa strada che prende `planner-calendar-store`
// per la sua quota.
import { getDbTx } from "@/db/drizzle-tx";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";
import { consumeSocialMutation } from "@/lib/server/social-integrity";
import { ensureContattiTables } from "@/db/ensure-product-tables";
import {
  GIORNI_DOPO_RIFIUTO,
  GIORNI_DUPLICATO,
  LIMITE_GIORNALIERO,
  ORE_LIMITE_GIORNALIERO,
  PREDEFINITO_CONTATTI,
  attoreDellAzione,
  eChiPuoContattare,
  eStatoContatto,
  improntaRichiesta,
  statoDopo,
  valutaRelazione,
  validaRichiesta,
  type AzioneContatto,
  type ChiPuoContattare,
  type MotivoRifiuto,
  type StatoContatto,
} from "@/lib/contatti";

/**
 * Quello che di una richiesta può uscire dal server.
 *
 * ⚠️ **Questo tipo è la garanzia sulla posta elettronica.** Nessun campo qui
 * dentro è un indirizzo, e la funzione che lo costruisce (`formattaRichiesta`)
 * elenca i campi uno per uno invece di copiare la riga: una colonna nuova nel
 * database non finisce sullo schermo di nessuno per distrazione. La prova che
 * lo verifica passa una riga finta CON dentro delle email e controlla che
 * dall'altra parte non ne esca nessuna.
 */
export interface RichiestaPubblica {
  id: string;
  motivo: string;
  messaggio: string;
  stato: StatoContatto;
  letta: boolean;
  createdAt: string | null;
  /** Il verso: `ricevuta` = l'ho ricevuta io, `inviata` = l'ho scritta io. */
  verso: "ricevuta" | "inviata";
  /** L'altra persona, con i soli campi già pubblici sul suo profilo. */
  persona: {
    handle: string | null;
    name: string | null;
    image: string | null;
  };
}

/**
 * Da riga del database a risposta dell'API. Deliberatamente noiosa: campo per
 * campo, niente `...riga`.
 */
export const formattaRichiesta = (
  riga: SqlRow,
  verso: "ricevuta" | "inviata",
): RichiestaPubblica => {
  const stato = riga.stato;
  return {
    id: String(riga.id ?? ""),
    motivo: String(riga.motivo ?? "altro"),
    messaggio: String(riga.messaggio ?? ""),
    stato: eStatoContatto(stato) ? stato : "in_attesa",
    letta: riga.letta === true,
    createdAt: riga.createdAt ? String(riga.createdAt) : null,
    verso,
    persona: {
      handle: riga.handle == null ? null : String(riga.handle),
      name: riga.name == null ? null : String(riga.name),
      image: riga.image == null ? null : String(riga.image),
    },
  };
};

// ── ⚠️ DA QUI IN GIÙ LE LETTURE NON HANNO PIÙ UN `catch` PROPRIO ────────────
//
// Ce l'avevano, e restituiva `false`. Cioè: «il database non ha risposto» si
// traduceva in «non è bloccato», «non ha una richiesta in attesa», «non è un
// duplicato» — tutte e tre le risposte che fanno PASSARE. Una protezione che si
// spegne da sola quando la sua lettura fallisce è una protezione finché non
// serve, e un singhiozzo di mezzo secondo bastava a far arrivare la richiesta
// di chi era stato bloccato.
//
// Adesso l'errore risale, e chi ha il quadro completo — `creaRichiestaContatto`
// — lo legge per quello che è: **non lo so, quindi no**. La prova che lo tiene
// fermo sta in `tests/contatti-tenuta.test.ts` e fa guastare le sette letture
// una per una.
//
// `politicaContatto` più sotto ha il suo `catch`, e va bene così: lì la domanda
// è «che cosa disegno sul profilo», e la risposta prudente è un bottone spento.
//
// ⚠️ Ma vale SOLO perché le letture che chiama lasciano risalire l'errore fino
// a lei. `statoFraDue` un `catch` suo ce l'aveva, e rispondeva `null`: il
// `catch` esterno non vedeva mai niente, e un guasto di mezzo secondo accendeva
// il bottone «Contatta» sul profilo di chiunque. Chiuso il 15/8 — la prova che
// lo tiene fermo è `tests/contatti-politica.mock-test.ts`, e distingue apposta
// «nessuna richiesta» (elenco vuoto, bottone acceso) da «non ho potuto
// leggere» (guasto, bottone spento).

/**
 * L'impostazione di una persona, con il ripiego quando non ha mai scelto.
 *
 * ⚠️ Legge la tabella direttamente invece di passare da `leggiPreferenza`, che
 * un guasto lo inghiotte e risponde `null`. Qui `null` non è innocuo: ripiega
 * su `tutti`, cioè riapre i contatti di chi li aveva spenti. La tabella la
 * crea `ensureContattiTables`, quindi «non ancora migrata» non è un guasto.
 */
export const preferenzaContatti = async (
  userId: string,
): Promise<ChiPuoContattare> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT "valore" FROM "preferenza_utente"
    WHERE "userId" = ${userId} AND "chiave" = 'contatti' LIMIT 1
  `);
  const salvata = rowsOf(r)[0]?.valore;
  return eChiPuoContattare(salvata) ? salvata : PREDEFINITO_CONTATTI;
};

/** Il destinatario segue il mittente? (per l'impostazione «solo chi seguo»). */
const segue = async (chi: string, seguito: string): Promise<boolean> => {
  const r = await db.execute(sql`
    SELECT 1 FROM "follow"
    WHERE "followerId" = ${chi} AND "followingId" = ${seguito} LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

/** C'è una richiesta ancora aperta fra i due? */
const giaInAttesa = async (
  mittenteId: string,
  destinatarioId: string,
): Promise<boolean> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT 1 FROM "richiesta_contatto"
    WHERE "mittenteId" = ${mittenteId} AND "destinatarioId" = ${destinatarioId}
      AND "stato" = 'in_attesa' LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

const rifiutataDiRecente = async (
  mittenteId: string,
  destinatarioId: string,
  giorni: number,
): Promise<boolean> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT 1 FROM "richiesta_contatto"
    WHERE "mittenteId" = ${mittenteId} AND "destinatarioId" = ${destinatarioId}
      AND "stato" = 'rifiutata'
      AND "updatedAt" > now() - make_interval(days => ${giorni})
    LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

/**
 * Lo stesso testo già mandato di recente — **a chiunque**, non solo a questa
 * persona. È la differenza fra «ha riscritto» e «sta distribuendo volantini»,
 * e guardare la sola coppia non l'avrebbe mai vista.
 */
const duplicata = async (
  mittenteId: string,
  impronta: string,
  giorni: number,
): Promise<boolean> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT 1 FROM "richiesta_contatto"
    WHERE "mittenteId" = ${mittenteId} AND "impronta" = ${impronta}
      AND "createdAt" > now() - make_interval(days => ${giorni})
    LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

/** Blocco in un verso qualsiasi, con la stessa tabella del resto del social. */
const bloccatoFra = async (a: string, b: string): Promise<boolean> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT 1 FROM "user_safety"
    WHERE "kind" = 'block'
      AND (("userId" = ${a} AND "targetUserId" = ${b})
        OR ("userId" = ${b} AND "targetUserId" = ${a}))
    LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

/**
 * Che cosa è successo provando a scrivere la riga.
 *
 * ── ⚠️ ERA UN `boolean`, E NON BASTAVA ──
 * `inserisci` rispondeva `true`/`false`. Il `false` però usciva da due strade
 * diverse: l'indice unico che rifiuta la seconda richiesta aperta della stessa
 * coppia (**vero**: ce n'è già una), e il `catch` di un database che non ha
 * risposto (**ignoto**: non lo sappiamo). Chi chiamava traduceva tutti e due in
 * `gia-in-attesa`, cioè affermava l'esistenza di una richiesta che nessuno
 * aveva visto, con un 409 che vuol dire «c'è già». Chi legge quella frase
 * smette di riprovare, e l'unica cosa vera era che il servizio era muto.
 *
 * Un booleano non ha abbastanza posti per due risposte diverse: adesso ce ne
 * sono tre, e ognuna esce con la sua.
 */
export type EsitoScrittura =
  | { esito: "scritta" }
  | { esito: "duplicata" }
  /**
   * Il tetto del giorno era già pieno **quando il lock era in mano nostra**.
   *
   * ⚠️ `attesaSecondi` non è un ornamento: è il primo istante in cui la
   * richiesta più vecchia esce dalla finestra mobile, e senza di lui il rifiuto
   * usciva con uno `0` che vuol dire «riprova adesso». Si calcola dentro la
   * stessa transazione, con l'orologio del database — l'unico coerente con il
   * `now()` che decide la finestra.
   */
  | { esito: "tetto"; attesaSecondi: number }
  | { esito: "guasto" };

export interface DatiRichiesta {
  id: string;
  mittenteId: string;
  destinatarioId: string;
  motivo: string;
  messaggio: string;
  impronta: string;
}

/**
 * Le funzioni che l'invio usa. Ogni nome dice CHE COSA serve sapere, non come
 * si scopre: è il confine fra la decisione e il database.
 */
export interface DipendenzeInvio {
  preferenzaDi(userId: string): Promise<ChiPuoContattare>;
  bloccatoFra(a: string, b: string): Promise<boolean>;
  segue(chi: string, seguito: string): Promise<boolean>;
  giaInAttesa(mittenteId: string, destinatarioId: string): Promise<boolean>;
  giaAccettata(a: string, b: string): Promise<boolean>;
  rifiutataDiRecente(
    mittenteId: string,
    destinatarioId: string,
    giorni: number,
  ): Promise<boolean>;
  duplicata(
    mittenteId: string,
    impronta: string,
    giorni: number,
  ): Promise<boolean>;
  /** Il freno alla raffica, per istanza: vede anche i tentativi rifiutati. */
  consumaLimite(mittenteId: string): Promise<{ allowed: boolean; retryAfter: number }>;
  /**
   * ⚠️ **CONTA E SCRIVE IN UN GESTO SOLO**, e questa è tutta la firma.
   *
   * Prima erano due dipendenze — `inviateNelPeriodo` e `inserisci` — e il tetto
   * si decideva in mezzo. Misurato: sei richieste simultanee dello stesso
   * mittente verso sei destinatari DIVERSI leggevano tutte zero e scrivevano
   * tutte, perché l'indice unico è su `(mittente, destinatario)` e non ne
   * ferma nessuna. Sei righe con un tetto di cinque.
   *
   * Un controllo che legge e poi scrive non è un tetto: è un tetto finché
   * nessuno arriva in due. Chi implementa questa funzione deve garantire che
   * fra il conteggio e la scrittura non si infili nessun altro **dello stesso
   * mittente** — in produzione con un lock consultivo di transazione.
   */
  scriviSottoIlTetto(
    dati: DatiRichiesta,
    tetto: { limite: number; ore: number },
  ): Promise<EsitoScrittura>;
  notifica(dati: {
    destinatarioId: string;
    mittenteId: string;
    richiestaId: string;
  }): Promise<void>;
  /** Traccia l'azione. ⚠️ Riceve solo identificativi: mai il testo. */
  registra(mittenteId: string, destinatarioId: string): void;
}

export type EsitoInvio =
  | { ok: true; id: string }
  | { ok: false; motivo: MotivoRifiuto; retryAfter?: number };

/**
 * Apre una richiesta di contatto, o spiega perché no.
 *
 * ── ⚠️ L'ORDINE DEI PASSI È UNA DECISIONE ──
 * 1. **la forma** (gratis, nessuna query): un messaggio di tre lettere non
 *    merita nemmeno una lettura del database;
 * 2. **il freno alla raffica** subito dopo: consumarlo *prima* dei controlli
 *    sulla relazione è voluto — chi tenta a raffica sonda a proprio costo;
 * 3. **le letture** sulle due persone;
 * 4. **la relazione** (il verdetto sulle due persone);
 * 5. **il tetto del giorno E la scrittura, in un gesto solo**: contare prima e
 *    scrivere dopo lascia passare chi arriva in sei insieme, perché sei letture
 *    vedono zero e l'indice unico — che è su `(mittente, destinatario)` — non
 *    ferma sei destinatari diversi. In produzione la serratura è un lock
 *    consultivo di transazione sul mittente. ⚠️ E distingue le sue quattro
 *    risposte: scritta, duplicata, tetto, guasto — un guasto non si traveste né
 *    da duplicato né da tetto;
 * 6. **la notifica, solo se il punto 5 è andato**. È l'unica riga che manda la
 *    campanella, sta dentro il ramo del successo, e sotto c'è una prova che
 *    conta le notifiche in ognuno dei modi in cui questa funzione può dire no.
 */
export const creaRichiestaContatto = async (
  input: {
    mittenteId: string;
    destinatarioId: string;
    motivo: unknown;
    messaggio: unknown;
  },
  deps: DipendenzeInvio,
): Promise<EsitoInvio> => {
  const forma = validaRichiesta(input);
  if (!forma.ok) return { ok: false, motivo: forma.motivo };

  const messaggio = String(input.messaggio).trim();
  const motivo = String(input.motivo);

  const limite = await deps.consumaLimite(input.mittenteId);
  if (!limite.allowed) {
    return { ok: false, motivo: "limite-raggiunto", retryAfter: limite.retryAfter };
  }

  // Se stesso si scarta prima delle letture: è l'unico caso in cui la risposta
  // non dipende da niente che stia nel database.
  if (input.mittenteId === input.destinatarioId) {
    return { ok: false, motivo: "se-stesso" };
  }

  const impronta = improntaRichiesta(motivo, messaggio);
  // ── ⚠️ SE UNA DELLE SETTE LETTURE NON RISPONDE, LA RISPOSTA È NO ──────────
  //
  // È il punto in cui si decide che cosa vuol dire «non lo so». Prima ognuna di
  // queste letture aveva un `catch` che rispondeva `false`, ed è il valore che
  // fa passare: «non è bloccato», «non ce n'è già una», «non è un duplicato».
  // Un guasto del database diventava così un permesso — proprio per chi era
  // stato bloccato, che è l'unica persona per cui questa voce esiste.
  //
  // Il rifiuto esce come `contatti-chiusi`, che verso l'utente è la stessa
  // frase neutra del blocco e della porta chiusa: chi sonda non deve poter
  // riconoscere il guasto e riprovare quando passa.
  let letture: [
    ChiPuoContattare,
    boolean,
    boolean,
    boolean,
    boolean,
    boolean,
    boolean,
  ];
  try {
    letture = await Promise.all([
      deps.preferenzaDi(input.destinatarioId),
      deps.bloccatoFra(input.mittenteId, input.destinatarioId),
      deps.segue(input.destinatarioId, input.mittenteId),
      deps.giaInAttesa(input.mittenteId, input.destinatarioId),
      deps.giaAccettata(input.mittenteId, input.destinatarioId),
      deps.rifiutataDiRecente(
        input.mittenteId,
        input.destinatarioId,
        GIORNI_DOPO_RIFIUTO,
      ),
      deps.duplicata(input.mittenteId, impronta, GIORNI_DUPLICATO),
    ]);
  } catch {
    return { ok: false, motivo: "contatti-chiusi" };
  }
  const [
    preferenza,
    bloccato,
    destinatarioSegueMittente,
    attesa,
    accettata,
    rifiutata,
    doppia,
  ] = letture;

  const relazione = valutaRelazione({
    mittenteId: input.mittenteId,
    destinatarioId: input.destinatarioId,
    preferenza,
    bloccato,
    destinatarioSegueMittente,
    giaInAttesa: attesa,
    giaAccettata: accettata,
    rifiutataDiRecente: rifiutata,
    duplicata: doppia,
  });
  if (!relazione.ok) return { ok: false, motivo: relazione.motivo };

  const id = crypto.randomUUID();
  // ⚠️ Il conteggio del giorno e la scrittura succedono QUI DENTRO, insieme.
  // Un `try` intorno perché una dipendenza che solleva invece di rispondere
  // deve chiudere come tutte le altre letture: non scrivere e non suonare.
  let scritta: EsitoScrittura;
  try {
    scritta = await deps.scriviSottoIlTetto(
      {
        id,
        mittenteId: input.mittenteId,
        destinatarioId: input.destinatarioId,
        motivo,
        messaggio,
        impronta,
      },
      { limite: LIMITE_GIORNALIERO, ore: ORE_LIMITE_GIORNALIERO },
    );
  } catch {
    scritta = { esito: "guasto" };
  }
  // Il tetto era pieno mentre la serratura era in mano nostra: è un no vero,
  // non una stima presa un istante prima.
  if (scritta.esito === "tetto") {
    return {
      ok: false,
      motivo: "limite-raggiunto",
      retryAfter: scritta.attesaSecondi,
    };
  }
  // L'indice unico parziale ha rifiutato: c'è già una richiesta aperta fra i
  // due, arrivata nello stesso istante. Qui `gia-in-attesa` è vero.
  if (scritta.esito === "duplicata") return { ok: false, motivo: "gia-in-attesa" };
  // ⚠️ E qui NO: il database non ha risposto, e non sappiamo se quella
  // richiesta esista. Dirlo lo stesso sarebbe inventarsi uno stato.
  if (scritta.esito === "guasto") return { ok: false, motivo: "non-disponibile" };

  await deps.notifica({
    destinatarioId: input.destinatarioId,
    mittenteId: input.mittenteId,
    richiestaId: id,
  });
  deps.registra(input.mittenteId, input.destinatarioId);
  return { ok: true, id };
};

/** Le dipendenze vere: le query di questo file più il limitatore condiviso. */
export const dipendenzeReali = (
  notifica: DipendenzeInvio["notifica"],
  registra: DipendenzeInvio["registra"],
): DipendenzeInvio => ({
  preferenzaDi: preferenzaContatti,
  bloccatoFra,
  segue,
  giaInAttesa,
  giaAccettata: accettatoFra,
  rifiutataDiRecente,
  duplicata,
  consumaLimite: async (mittenteId) => {
    const esito = await consumeSocialMutation("contatto", mittenteId);
    return { allowed: esito.allowed, retryAfter: esito.retryAfter };
  },
  /**
   * ── ⚠️ TRE ISTRUZIONI, UNA TRANSAZIONE, E L'ORDINE NON È NEGOZIABILE ──
   *
   * 1. **il lock**, con la chiave derivata dal MITTENTE. Prima di leggere, non
   *    dopo: un lock preso dopo il conteggio non protegge il conteggio. È
   *    `pg_advisory_xact_lock`, quindi si rilascia da solo al commit o al
   *    rollback — non c'è una `unlock` che qualcuno possa dimenticare.
   * 2. **il conteggio**. Sta dopo il lock anche per una ragione di snapshot: in
   *    READ COMMITTED ogni istruzione ne prende uno nuovo, quindi questa vede
   *    le righe di chi ha appena rilasciato la serratura. Con tutto in una
   *    istruzione sola — un `WITH` che fa lock, conteggio e inserimento — lo
   *    snapshot sarebbe UNO, preso prima del lock, e la corsa resterebbe
   *    identica: è la ragione per cui questa non è una query sola.
   * 3. **la scrittura**, che resta l'arbitro sull'unicità della coppia.
   *
   * ⚠️ La chiave è del mittente: due mittenti diversi non si aspettano a
   * vicenda. Una chiave costante sarebbe una fila unica per tutto il sito.
   */
  scriviSottoIlTetto: async (dati, tetto) => {
    try {
      await ensureContattiTables();
      const connessione = await getDbTx();
      return await connessione.transaction(async (tx) => {
        await tx.execute(sql`
          SELECT pg_advisory_xact_lock(hashtext(${`contatti:${dati.mittenteId}`}))
        `);
        // ⚠️ UNA sola lettura, non due: il conteggio e l'attesa escono insieme.
        // `MIN("createdAt")` è la richiesta più vecchia ancora nella finestra, e
        // il primo istante utile è quando esce. `CEIL` arrotonda per eccesso e
        // `GREATEST(1, …)` tiene il minimo a un secondo: mezzo secondo che
        // diventa zero rimanderebbe qualcuno a riprovare subito.
        const riga = rowsOf(
          await tx.execute(sql`
            SELECT COUNT(*)::int AS "n",
                   GREATEST(1, CEIL(EXTRACT(EPOCH FROM
                     MIN("createdAt") + make_interval(hours => ${tetto.ore}) - now()
                   )))::int AS "attesa"
            FROM "richiesta_contatto"
            WHERE "mittenteId" = ${dati.mittenteId}
              AND "createdAt" > now() - make_interval(hours => ${tetto.ore})
          `),
        )[0];
        const quante = Number(riga?.n ?? 0);
        if (quante >= tetto.limite) {
          const attesaSecondi = Number(riga?.attesa ?? 0);
          // ⚠️ Col tetto pieno c'è almeno una riga, quindi l'attesa esiste
          // sempre. Se il database rispondesse comunque un valore inutilizzabile
          // la risposta onesta è «non ho potuto»: mettere un numero al suo posto
          // vorrebbe dire inventare un'istruzione di riprova.
          if (!Number.isFinite(attesaSecondi) || attesaSecondi < 1) {
            return { esito: "guasto" as const };
          }
          return { esito: "tetto" as const, attesaSecondi };
        }

        const r = await tx.execute(sql`
          INSERT INTO "richiesta_contatto"
            ("id", "mittenteId", "destinatarioId", "motivo", "messaggio", "impronta")
          VALUES (${dati.id}, ${dati.mittenteId}, ${dati.destinatarioId},
                  ${dati.motivo}, ${dati.messaggio}, ${dati.impronta})
          ON CONFLICT DO NOTHING
          RETURNING "id"
        `);
        // Zero righe con l'INSERT andato a buon fine vuol dire una cosa sola:
        // l'indice unico parziale ha rifiutato. Ed è un'informazione vera.
        return rowsOf(r).length > 0
          ? { esito: "scritta" as const }
          : { esito: "duplicata" as const };
      });
    } catch {
      // ⚠️ Qui non sappiamo niente: né che ci sia una richiesta aperta, né che
      // non ci sia, né se il tetto fosse pieno. L'unica risposta onesta è «non
      // ho potuto», e la transazione ha già fatto rollback da sola.
      return { esito: "guasto" };
    }
  },
  notifica,
  registra,
});

/** Che cosa può fare CHI GUARDA un profilo, riguardo al contatto. */
export interface PoliticaContatto {
  /** La persona riceve richieste (impostazione diversa da «nessuno»). */
  aperti: boolean;
  /** Chi sta guardando può aprirne una adesso. */
  puoi: boolean;
  /** Ne ha già una in attesa verso questa persona. */
  inAttesa: boolean;
  /** Ne ha già una accettata: da lì in poi si usa la chat. */
  accettata: boolean;
}

const POLITICA_CHIUSA: PoliticaContatto = {
  aperti: false,
  puoi: false,
  inAttesa: false,
  accettata: false,
};

/**
 * Che cosa mostrare sul profilo pubblico.
 *
 * ⚠️ Non dice MAI «sei bloccato»: chi è bloccato non arriva nemmeno qui (la
 * rotta del profilo risponde 404 prima), e in ogni caso il bottone spento è
 * l'unica informazione che esce. Il perché resta sul server.
 */
export const politicaContatto = async (
  destinatarioId: string,
  meId: string | null,
): Promise<PoliticaContatto> => {
  try {
    const preferenza = await preferenzaContatti(destinatarioId);
    const aperti = preferenza !== "nessuno";
    if (!meId || meId === destinatarioId) {
      return { ...POLITICA_CHIUSA, aperti };
    }
    const [stato, seguito] = await Promise.all([
      statoFraDue(meId, destinatarioId),
      preferenza === "seguo" ? segue(destinatarioId, meId) : Promise.resolve(true),
    ]);
    return {
      aperti,
      inAttesa: stato === "in_attesa",
      accettata: stato === "accettata",
      puoi: aperti && seguito && stato !== "in_attesa" && stato !== "accettata",
    };
  } catch {
    return { ...POLITICA_CHIUSA };
  }
};

/**
 * Lo stato dell'ultima richiesta fra due persone, in un verso solo.
 *
 * ⚠️ `null` qui vuol dire UNA cosa sola: «fra i due non c'è niente». Aveva un
 * `catch` che rispondeva `null` anche quando il database non aveva risposto, e
 * i due casi non sono lo stesso caso: il primo è un elenco vuoto e ACCENDE il
 * bottone «Contatta», il secondo è un guasto e lo deve spegnere. Adesso
 * l'errore risale, e a leggerlo è il `catch` di `politicaContatto` — l'unico
 * posto che sa che cosa farne.
 */
const statoFraDue = async (
  mittenteId: string,
  destinatarioId: string,
): Promise<StatoContatto | null> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT "stato" FROM "richiesta_contatto"
    WHERE "mittenteId" = ${mittenteId} AND "destinatarioId" = ${destinatarioId}
    ORDER BY "createdAt" DESC LIMIT 1
  `);
  const stato = rowsOf(r)[0]?.stato;
  return eStatoContatto(stato) ? stato : null;
};

/**
 * Esiste un contatto accettato fra i due, in un verso qualsiasi? È il permesso
 * che apre la chat a chi non è amico.
 */
const accettatoFra = async (a: string, b: string): Promise<boolean> => {
  await ensureContattiTables();
  const r = await db.execute(sql`
    SELECT 1 FROM "richiesta_contatto"
    WHERE "stato" = 'accettata'
      AND (("mittenteId" = ${a} AND "destinatarioId" = ${b})
        OR ("mittenteId" = ${b} AND "destinatarioId" = ${a}))
    LIMIT 1
  `);
  return rowsOf(r).length > 0;
};

/**
 * ⚠️ Le due facce della stessa domanda, e il `catch` sta solo su una.
 *
 * Qui il `false` di ripiego è la risposta PRUDENTE: chi chiama è il permesso
 * della chat, e «non lo so» deve voler dire «non si scrivono». Nell'invio di
 * una richiesta il ripiego prudente è l'opposto — «non lo so» deve voler dire
 * «non aprirne una nuova» — quindi lì si usa `accettatoFra`, che l'errore lo
 * lascia risalire.
 */
export const contattoAccettato = async (
  a: string,
  b: string,
): Promise<boolean> => {
  try {
    return await accettatoFra(a, b);
  } catch {
    return false;
  }
};

/** Le richieste ricevute e quelle inviate, già ripulite. */
export const richiesteDi = async (
  userId: string,
): Promise<{ ricevute: RichiestaPubblica[]; inviate: RichiestaPubblica[] }> => {
  try {
    await ensureContattiTables();
    const [ric, inv] = await Promise.all([
      db.execute(sql`
        SELECT r."id", r."motivo", r."messaggio", r."stato", r."letta",
               to_char(r."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               u."handle", u."name", u."image"
        FROM "richiesta_contatto" r
        LEFT JOIN "user" u ON u."id" = r."mittenteId"
        WHERE r."destinatarioId" = ${userId}
        ORDER BY r."createdAt" DESC LIMIT 100
      `),
      db.execute(sql`
        SELECT r."id", r."motivo", r."messaggio", r."stato", r."letta",
               to_char(r."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               u."handle", u."name", u."image"
        FROM "richiesta_contatto" r
        LEFT JOIN "user" u ON u."id" = r."destinatarioId"
        WHERE r."mittenteId" = ${userId}
        ORDER BY r."createdAt" DESC LIMIT 100
      `),
    ]);
    return {
      ricevute: rowsOf(ric).map((riga) => formattaRichiesta(riga, "ricevuta")),
      inviate: rowsOf(inv).map((riga) => formattaRichiesta(riga, "inviata")),
    };
  } catch {
    return { ricevute: [], inviate: [] };
  }
};

/** Quante richieste ricevute non ho ancora aperto (per il pallino). */
export const daLeggere = async (userId: string): Promise<number> => {
  try {
    await ensureContattiTables();
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "richiesta_contatto"
      WHERE "destinatarioId" = ${userId} AND "stato" = 'in_attesa'
        AND "letta" = false
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  } catch {
    return 0;
  }
};

/** Segna come lette le richieste ricevute. Non cambia lo stato: solo il pallino. */
export const segnaLette = async (userId: string): Promise<void> => {
  try {
    await ensureContattiTables();
    await db.execute(sql`
      UPDATE "richiesta_contatto" SET "letta" = true
      WHERE "destinatarioId" = ${userId} AND "letta" = false
    `);
  } catch {
    /* il pallino non è un'operazione critica */
  }
};

export type EsitoAzione =
  | {
      ok: true;
      stato: StatoContatto;
      altroId: string;
      /**
       * ⚠️ `false` quando la riga era GIÀ in quello stato: la richiesta è
       * andata a buon fine, ma non è successo niente di nuovo. Serve a chi
       * chiama per non far partire una seconda campanella a ogni doppio clic.
       */
      cambiata: boolean;
    }
  | { ok: false; errore: "non-trovata" | "stato-sbagliato" | "guasto" };

/**
 * Quello che serve per decidere su una richiesta. Stessa forma delle dipendenze
 * dell'invio, e per lo stesso motivo: le cose da provare qui sono «non tocca la
 * riga di un altro» e «la seconda volta non cambia niente», e sono due
 * negazioni che con il database vero — su una macchina in cui il database non
 * c'è — non si potrebbero provare affatto.
 */
export interface DipendenzeAzione {
  /** La richiesta, o `null` se non esiste. Un guasto RISALE. */
  leggi(richiestaId: string): Promise<{
    mittenteId: string;
    destinatarioId: string;
    stato: StatoContatto;
  } | null>;
  /** Cambia lo stato **solo se** è ancora `in_attesa`. `true` = riga cambiata. */
  aggiorna(richiestaId: string, nuovo: StatoContatto): Promise<boolean>;
}

export const dipendenzeAzioneReali: DipendenzeAzione = {
  leggi: async (richiestaId) => {
    await ensureContattiTables();
    const r = await db.execute(sql`
      SELECT "mittenteId", "destinatarioId", "stato" FROM "richiesta_contatto"
      WHERE "id" = ${richiestaId} LIMIT 1
    `);
    const riga = rowsOf(r)[0];
    if (!riga) return null;
    const stato = riga.stato;
    return {
      mittenteId: String(riga.mittenteId ?? ""),
      destinatarioId: String(riga.destinatarioId ?? ""),
      stato: eStatoContatto(stato) ? stato : "in_attesa",
    };
  },
  aggiorna: async (richiestaId, nuovo) => {
    const r = await db.execute(sql`
      UPDATE "richiesta_contatto"
      SET "stato" = ${nuovo}, "letta" = true, "updatedAt" = now()
      WHERE "id" = ${richiestaId} AND "stato" = 'in_attesa'
      RETURNING "id"
    `);
    return rowsOf(r).length > 0;
  },
};

/**
 * Accetta, rifiuta o ritira una richiesta.
 *
 * ⚠️ **L'aggiornamento porta le condizioni dentro il `WHERE`**, invece di
 * leggere prima e scrivere dopo. Due clic ravvicinati su «accetta» e «rifiuta»
 * altrimenti passerebbero entrambi il controllo e vincerebbe l'ultimo a
 * scrivere; così il secondo non aggiorna nessuna riga.
 *
 * ── ⚠️ E QUANDO NON AGGIORNA NIENTE, LA RISPOSTA NON È SEMPRE «NO» ──
 * Prima lo era, e trattava allo stesso modo due cose diverse. «Ho premuto
 * accetta due volte» e «tu ritiri una richiesta che l'altro ha già rifiutato»
 * finivano tutti e due in un 409 rosso sullo schermo. Il primo è **la stessa
 * azione arrivata due volte** — doppio clic, rete lenta, tasto indietro — e la
 * risposta onesta è che lo stato voluto c'è già. Il secondo resta un no.
 * La distinzione si fa rileggendo: se dopo il tentativo la riga è nello stato
 * che si voleva, è andata; se è in un altro, ha deciso qualcun altro.
 * `cambiata` dice quale dei due casi è stato, così la campanella parte una
 * volta sola.
 */
export const agisciSuRichiesta = async (
  richiestaId: string,
  userId: string,
  azione: AzioneContatto,
  deps: DipendenzeAzione = dipendenzeAzioneReali,
): Promise<EsitoAzione> => {
  const nuovo = statoDopo[azione];
  const chiAgisce = attoreDellAzione[azione];
  try {
    const riga = await deps.leggi(richiestaId);
    if (!riga) return { ok: false, errore: "non-trovata" };
    const attore =
      chiAgisce === "destinatario" ? riga.destinatarioId : riga.mittenteId;
    // ⚠️ Chi non c'entra riceve «non-trovata», non «non è tua»: rispondere in
    // modo diverso trasformerebbe questa rotta in un modo per scoprire quali
    // identificativi esistono.
    if (attore !== userId) return { ok: false, errore: "non-trovata" };

    const altroId =
      chiAgisce === "destinatario" ? riga.mittenteId : riga.destinatarioId;
    if (await deps.aggiorna(richiestaId, nuovo)) {
      return { ok: true, stato: nuovo, altroId, cambiata: true };
    }
    // Nessuna riga cambiata: o c'era già lo stato voluto, o ha deciso l'altro.
    const dopo = await deps.leggi(richiestaId);
    if (dopo && dopo.stato === nuovo) {
      return { ok: true, stato: nuovo, altroId, cambiata: false };
    }
    return { ok: false, errore: "stato-sbagliato" };
  } catch {
    return { ok: false, errore: "guasto" };
  }
};

/**
 * Il blocco chiude anche le richieste aperte fra i due, nei due versi.
 *
 * Senza, bloccare qualcuno lo toglieva dalla vista ma gli lasciava una
 * richiesta in attesa: cioè la cosa da cui uno si stava proteggendo.
 */
export const chiudiRichiesteFra = async (
  a: string,
  b: string,
): Promise<void> => {
  try {
    await ensureContattiTables();
    // ⚠️ SI CHIUDE **E** SI SVUOTA, e sono due cose diverse.
    //
    // Chiudere bastava a togliere la richiesta dalla vista di chi blocca. Non
    // bastava a smettere di conservare quello che l'altro aveva scritto: il
    // messaggio restava nella riga a tempo indeterminato, senza piu' nessuna
    // finalita' che lo tenesse in piedi — il rapporto e' finito proprio adesso.
    //
    // ⚠️ E si svuota anche `impronta`, che NON e' un digest: e'
    // `motivo|normalizzaTesto(messaggio)` (`src/lib/contatti.ts`), cioe' il
    // testo in minuscolo con gli spazi normalizzati. Pulire `messaggio` e
    // lasciare `impronta` sposterebbe il contenuto di colonna, non lo
    // toglierebbe. Le due si puliscono insieme.
    // (Svuotarla non indebolisce il controllo dei duplicati: quello confronta
    // un'impronta vera, che contiene sempre `motivo|`, e non puo' valere ''.)
    //
    // ⚠️ La condizione nomina ESATTAMENTE i due, nei due versi. Niente
    // «tutto cio' che riguarda una persona»: righe di terzi non si toccano.
    // Lo `stato` si sposta solo per le richieste ancora aperte — le altre
    // conservano la loro storia, senza il testo.
    await db.execute(sql`
      UPDATE "richiesta_contatto"
      SET "stato" = CASE WHEN "stato" = 'in_attesa' THEN 'rifiutata' ELSE "stato" END,
          "messaggio" = '',
          "impronta" = '',
          "updatedAt" = now()
      WHERE (("mittenteId" = ${a} AND "destinatarioId" = ${b})
          OR ("mittenteId" = ${b} AND "destinatarioId" = ${a}))
    `);
  } catch {
    /* il blocco resta valido anche se questa pulizia non riesce */
  }
};
