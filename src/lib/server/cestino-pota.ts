// ─────────────────────────────────────────────────────────────────────────────
// LA CANCELLAZIONE VERA DEL CESTINO (voce 79, 7/8) — questa distrugge.
//
// Marco: «procedi con la cancellazione vera del cestino (Elimina
// definitivamente)». Dopo aver guardato il numero dell'anteprima: 21 progetti
// nel cestino, **zero scaduti**, il primo il 6 ottobre 2026.
//
// ── LE QUATTRO SCELTE CHE RENDONO SICURO UN CODICE CHE DISTRUGGE ──
//
// 1. **La selezione non e' scritta qui.** Arriva da `cestino-scadenza.ts`, la
//    stessa che usa l'anteprima. Due copie prima o poi divergono, e il giorno
//    in cui succede l'anteprima dice «non sparirebbe niente» mentre questa
//    porta via qualcosa. Una prova a vuoto che non descrive il vero e' peggio
//    di non averla, perche' la si guarda e ci si fida.
//
// 2. **Le righe di un progetto se ne vanno INSIEME, o non se ne va nessuna.**
//    Il driver `neon-http` non fa transazioni interattive, ma `db.batch()`
//    manda le istruzioni in una transazione sola lato server. Senza, un
//    guasto a meta' lascerebbe un progetto smembrato: le versioni cancellate e
//    la riga ancora li', o peggio il contrario.
//
// 3. **Prima i FILE, poi il database.** Sembra il contrario di quello che si
//    farebbe, ed e' voluto: se cancellassi le righe e poi lo spazio fallisse,
//    quei file resterebbero nel bucket **senza che nessuno sappia piu' che
//    esistono** — pagati per sempre e irraggiungibili. Al contrario, una riga
//    che punta a un file gia' sparito la ritrova il giro dopo e la ripulisce.
//    E' la stessa regola scritta in `immagini-generate.ts`.
//
// 4. **UN TETTO PER CORSA.** Venticinque progetti, non tutti. Se un giorno la
//    condizione di scadenza diventasse sbagliata — un fuso storto, un
//    `GREATEST` tolto per distrazione — il tetto trasforma «il database si
//    svuota» in «venticinque progetti spariti, e ce ne accorgiamo». Il resto
//    aspetta la corsa successiva, e nel frattempo qualcuno puo' fermarla.
//    ⚠️ Quando il tetto morde lo si DICE nel risultato: un limite silenzioso
//    farebbe leggere «fatto» a una corsa che ha fatto un quarto del lavoro.
//
// ── PERCHE' LA ROTTA E' IN POST, e non e' una formalita' ──
// L'anteprima che conta sta in GET perche' legge. Questa distrugge, e una
// rotta distruttiva in GET la esegue da sola un prefetch del browser,
// l'anteprima di un link in una chat, un crawler. Il metodo e' la prima
// difesa, prima ancora del permesso.
//
// ── L'ORDINE DENTRO IL LOTTO ──
// Dal fondo della catena verso la radice: le segnalazioni dei commenti, poi i
// commenti e le raccolte, poi le nove tabelle legate al progetto, poi le righe
// dei file, e **per ultima** la riga del progetto. Al contrario, un guasto a
// meta' lascerebbe orfani che nessuno sa piu' ritrovare, perche' il modo di
// ritrovarli e' proprio la riga del progetto.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { presaLiberaSql, progettiScadutiSql, scadenzaSql } from "@/lib/server/cestino-scadenza";
import { rowsOf } from "@/lib/server/sql-rows";
import { prenotaElenco } from "@/lib/server/storage-guard";
import { getStorage } from "@/lib/storage";

/** Quanti progetti al massimo per corsa. Vedi la scelta 4 in cima. */
export const TETTO_PER_CORSA = 25;

/** Le nove tabelle che puntano direttamente a un progetto. */
const LIVELLO_2 = [
  "board_card",
  "design_like",
  "project_member",
  "project_note",
  "project_review_state",
  "project_share_link",
  "project_version",
  "public_design",
  "review_comment",
] as const;

export interface EsitoPotatura {
  ok: boolean;
  errore?: string;
  /** Quanti progetti sono stati cancellati per davvero. */
  cancellati: number;
  /** Quanti file sono spariti dallo spazio, e quanti byte liberati. */
  file: { quanti: number; byte: number };
  /** `true` se il tetto ha fermato la corsa: ne restano altri. */
  troncato: boolean;
  /** Gli id che hanno dato problemi, cosi' si possono guardare. */
  falliti: string[];
  /**
   * Gli id NON toccati perche' qualcuno li ha ripristinati mentre la corsa
   * lavorava, o perche' un'altra corsa li aveva gia' presi.
   *
   * ⚠️ Tenuti separati dai falliti di proposito: non e' un guasto, e' il
   * comportamento voluto. Metterli insieme farebbe cercare un difetto dove c'e'
   * stata solo una persona che ha cambiato idea.
   */
  saltati: string[];
}

/**
 * Toglie dallo spazio i file di un progetto. Torna quanti e quanto pesavano, e
 * soprattutto **se il lavoro e' stato completo**.
 *
 * ⚠️ `completo: false` vuol dire «non so cosa e' rimasto su R2», e chi chiama
 * NON deve cancellare la riga del progetto: vedi `distruggiProgetto`.
 */
const cancellaFile = async (
  progettoId: string,
): Promise<{ quanti: number; byte: number; chiavi: string[]; completo: boolean }> => {
  const r = await db.execute(sql`
    SELECT "chiave", "peso" FROM "user_file"
    WHERE "chiave" LIKE ${`thumbs/${progettoId}%`}
       OR "chiave" LIKE ${`assets/${progettoId}/%`}
  `);
  const righe = rowsOf(r).map((x) => ({
    chiave: String(x.chiave),
    peso: Number(x.peso ?? 0),
  }));
  // ⚠️ NIENTE USCITA ANTICIPATA QUI (9/8). Prima, con zero righe nel registro,
  // si usciva subito - e con un registro vuoto voleva dire non cancellare
  // niente da R2. Il registro non e' piu' l'unica fonte: si guarda anche il
  // bucket, appena sotto.

  // ⚠️ E ANCHE QUELLO CHE STA SU R2 SENZA UNA RIGA (9/8).
  // Il registro `user_file` e' nato ieri: il 9/8 conteneva ZERO righe mentre nel
  // bucket c'erano 82 oggetti. Cercare i file solo nel registro voleva dire
  // cancellare la riga del progetto e lasciare i suoi file pagati per sempre,
  // senza piu' nessun modo di ritrovarli — il modo era proprio quella riga.
  // Quindi si guarda anche il bucket, sui due prefissi del progetto.
  // Costa due operazioni di elenco per progetto; su R2 la cancellazione e'
  // gratis, quindi il resto non aggiunge niente.
  const storage = getStorage();
  // ⚠️ SENZA SPAZIO CONFIGURATO IL LAVORO NON E' COMPLETO, ED E' IL CONTRARIO
  // DI QUELLO CHE AVEVO SCRITTO UN'ORA FA (10/8, secondo giro).
  //
  // Il magazzino finto che si usa quando manca la configurazione ha un
  // `delete()` che **non fa niente e riesce**. Quindi ogni chiave finiva fra
  // quelle «tolte», il lavoro si dichiarava completo, e il lotto piu' sotto
  // cancellava le righe di `user_file`, faceva scendere i contatori e portava
  // via la riga del progetto — mentre gli oggetti erano ancora su R2.
  //
  // ⚠️ E non serve un errore nostro: basta che UNA delle cinque variabili
  // `STORAGE_*` si svuoti su Vercel (rotazione delle chiavi, un refuso), ed e'
  // gia' successo il 28/7 con `STORAGE_PUBLIC_URL`. Da quel momento il bucket
  // e' pieno di oggetti veri e il codice crede di non averne nessuno.
  //
  // Un magazzino che non risponde deve FERMARE le operazioni distruttive, non
  // farle passare in silenzio. Il progetto resta scaduto e la corsa dopo
  // riprova; se la configurazione e' rotta, la si ripara.
  let completo = storage.isConfigured();
  if (storage.isConfigured()) {
    if (!storage.elenca) {
      // Configurato ma senza elenco: non c'e' modo di sapere cosa c'e' davvero
      // nel bucket, quindi non si dichiara completo.
      completo = false;
    } else {
      for (const prefisso of [`thumbs/${progettoId}`, `assets/${progettoId}/`]) {
        try {
          let proseguiDa: string | null = null;
          do {
            // ⚠️ E L'ELENCO SI PRENOTA (10/8). Su R2 un `ListObjects` e' una
            // operazione **Class A**, la classe scarsa: un milione al mese
            // contro dieci. Qui se ne spendono due per progetto, fino a
            // venticinque progetti per corsa — cinquanta operazioni che fino a
            // stamattina **non le contava nessuno**. Il commento che stava qui
            // diceva «su R2 la cancellazione e' gratis, quindi il resto non
            // aggiunge niente»: vero sulla cancellazione, falso sull'elenco,
            // che e' proprio la parte cara.
            await prenotaElenco("sistema");
            const pagina = await storage.elenca({ prefisso, max: 1000, proseguiDa });
            for (const o of pagina.oggetti) {
              if (!righe.some((r) => r.chiave === o.chiave)) {
                righe.push({ chiave: o.chiave, peso: o.peso });
              }
            }
            proseguiDa = pagina.proseguiDa;
          } while (proseguiDa);
        } catch (errore) {
          // ⚠️ ADESSO BLOCCA, E PRIMA NO (10/8, ed e' il difetto vero).
          // Il ramo di prima diceva «si cancella comunque quello che il
          // registro conosce» — ma il 9/8 il registro conteneva ZERO righe
          // contro 82 oggetti nel bucket. Con l'elenco fallito e il registro
          // muto, `righe` resta vuoto, la riga del progetto viene cancellata
          // lo stesso, e i suoi oggetti restano su R2 **pagati per sempre e
          // senza piu' nessun modo di ritrovarli**: il modo era proprio quella
          // riga. Un tetto Class A pieno produceva la stessa cosa in silenzio.
          console.error("[cestino] elenco R2 fallito, NON cancello il progetto:", prefisso, errore);
          completo = false;
        }
      }
    }
  }
  if (!righe.length) return { quanti: 0, byte: 0, chiavi: [], completo };

  const tolti: string[] = [];
  let byte = 0;
  for (const f of righe) {
    try {
      await storage.delete(f.chiave);
      tolti.push(f.chiave);
      byte += f.peso;
    } catch {
      // ⚠️ Un file che non si cancella lascia il lavoro INCOMPLETO, e la sua
      // riga RESTA: cosi' il giro dopo riprova. Ma il giro dopo esiste solo se
      // la riga del progetto e' ancora li' — cancellarla vorrebbe dire che
      // `cancellaFile(id)` non verra' chiamata mai piu' per questo progetto, e
      // quella riga di `user_file` resterebbe a togliere quota per sempre.
      // Su R2 la cancellazione non e' fatturata: ritentare non costa niente.
      completo = false;
    }
  }
  return { quanti: tolti.length, byte, chiavi: tolti, completo };
};

/**
 * Scrive nel registro che cosa e' successo.
 *
 * ⚠️ SI REGISTRA ANCHE A ZERO. «Quel giorno non c'era niente da cancellare» e
 * «quel giorno nessuno ha guardato» sono due fatti diversi, e senza traccia si
 * somigliano. Su un'operazione che distrugge, sapere quando NON ha fatto
 * niente vale quanto sapere quando ha fatto qualcosa.
 */
const registra = async (attore: string, esito: EsitoPotatura) => {
  // ⚠️ Un guasto nello SCRIVERE la traccia non deve diventare un guasto della
  // cancellazione. Senza questo `try`, un `import` fallito dopo aver cancellato
  // venti progetti farebbe tornare `ok: false` — e chi legge il pannello
  // concluderebbe che non e' successo niente, mentre i dati sono gia' spariti.
  // Sbagliare il resoconto di un'operazione irreversibile e' peggio che
  // perderne la traccia.
  try {
    const { logActivity } = await import("@/lib/activity");
    await logActivity(
      attore,
      "cestino.pota",
      undefined,
      JSON.stringify({
        cancellati: esito.cancellati,
        file: esito.file.quanti,
        falliti: esito.falliti.length,
        troncato: esito.troncato,
      }),
    );
  } catch (errore) {
    console.error("[cestino] traccia non scritta", errore);
  }
};

/**
 * DISTRUGGE UN PROGETTO: i file su R2, le righe collegate, i contatori, la riga.
 *
 * ⚠️ NON CONTROLLA I PERMESSI: lo fa chi chiama. Qui dentro non c'e' nessuna
 * condizione su chi sia il proprietario ne' su dove stia il progetto, perche'
 * i due chiamanti hanno regole diverse — la corsa notturna sceglie per
 * scadenza, la rotta sceglie per proprieta'.
 *
 * ⚠️ ESISTE PERCHE' LA ROTTA NON LA USAVA (9/8). «Elimina definitivamente» nel
 * cestino faceva `DELETE FROM project` e basta: gli oggetti restavano su R2
 * pagati per sempre, le righe di `user_file` continuavano a togliere quota a
 * quella persona, e la riga che permetteva di ritrovare i file spariva nello
 * stesso istante. Era lo stato che il commento in cima dichiara di voler
 * evitare, prodotto dalla porta accanto.
 */
export class ProgettoNonPreso extends Error {
  constructor(readonly perche: "ripristinato" | "gia-in-corso") {
    super(
      perche === "ripristinato"
        ? "Il progetto non e' piu' nel cestino: qualcuno l'ha ripristinato."
        : "Un'altra corsa sta gia' distruggendo questo progetto.",
    );
    this.name = "ProgettoNonPreso";
  }
}

/**
 * ⚠️ LA PRESA ATOMICA, PRIMA DI TOCCARE UN SOLO FILE (10/8).
 *
 * Il difetto che chiude: fra il momento in cui la potatura sceglie un progetto
 * scaduto e il momento in cui lo cancella passa tempo — togliere i file da R2
 * sono chiamate di rete — e in quel tempo la persona puo' premere
 * «Ripristina». Fino a stamattina le due cose non si vedevano: il ripristino
 * rimetteva `deletedAt` a NULL, la potatura proseguiva lo stesso, e restava un
 * progetto **vivo nella dashboard e senza piu' i suoi file**. Nessun errore,
 * nessuna traccia: solo un progetto rotto.
 *
 * ⚠️ E il contrario e' altrettanto brutto: due corse sovrapposte prendono lo
 * stesso progetto, tolgono gli stessi file e scalano **due volte** gli stessi
 * byte dai contatori.
 *
 * La presa e' un `UPDATE ... WHERE "in_distruzione_dal" IS NULL`: atomico per
 * costruzione, senza bisogno di una transazione interattiva. Se torna zero
 * righe, qualcun altro e' arrivato prima — o la persona ha ripristinato — e
 * **non si tocca niente**.
 *
 * `pretendiScaduto` distingue le due porte: la corsa notturna sceglie per
 * scadenza, il pulsante «Elimina definitivamente» sceglie per proprieta' e puo'
 * cancellare anche un progetto buttato ieri.
 */
const prendiIlProgetto = async (id: string, pretendiScaduto: boolean) => {
  const preso = rowsOf(
    await db.execute(sql`
      UPDATE "project"
         SET "in_distruzione_dal" = now()
       WHERE "id" = ${id}
         AND ${presaLiberaSql}
         ${pretendiScaduto ? sql`AND "deletedAt" IS NOT NULL AND ${scadenzaSql} <= now()` : sql``}
      RETURNING "id"
    `),
  );
  if (preso.length) return;
  // Zero righe: o la presa e' di qualcun altro, o la condizione non vale piu'.
  // Si guarda quale delle due, perche' sono due messaggi diversi per chi legge.
  const stato = rowsOf(
    await db.execute(sql`
      SELECT "in_distruzione_dal" IS NOT NULL AS "presa" FROM "project" WHERE "id" = ${id}
    `),
  )[0];
  throw new ProgettoNonPreso(stato?.presa ? "gia-in-corso" : "ripristinato");
};

export const distruggiProgetto = async (
  id: string,
  opzioni: { pretendiScaduto?: boolean } = {},
): Promise<{ quanti: number; byte: number }> => {
  // ── 0. LA PRESA, PRIMA DI OGNI ALTRA COSA ── vedi `prendiIlProgetto`.
  await prendiIlProgetto(id, opzioni.pretendiScaduto ?? false);

  // ── 1. POI I FILE ── vedi la scelta 3 in cima.
  const f = await cancellaFile(id);

  // ⚠️ E SE NON SI E' SICURI DI AVER TOLTO TUTTO, NON SI CANCELLA LA RIGA
  // (10/8). La scelta 3 in cima dice «prima i file, poi il database» proprio
  // per non lasciare oggetti pagati e irraggiungibili; ma «prima i file» vale
  // solo se i file sono stati DAVVERO tolti. Con l'elenco del bucket fallito —
  // o con il tetto degli elenchi pieno — il registro puo' essere vuoto e
  // sembrare che non ci fosse niente da togliere. Allora si rimanda: il
  // progetto resta scaduto, la corsa dopo riprova, e nel frattempo non e'
  // sparito niente. Un rinvio si vede, un orfano no.
  if (!f.completo) {
    // ⚠️ E SE NON E' STATO TOLTO NIENTE, LA PRESA SI RESTITUISCE (10/8).
    // Il progetto e' ancora intero: tenerlo «preso» lo renderebbe per sempre
    // non ripristinabile per un guasto che non lo ha nemmeno sfiorato — e con
    // una configurazione dello spazio rotta ogni corsa lo riprenderebbe e lo
    // rifallirebbe, lasciandolo bloccato senza motivo.
    // ⚠️ Se invece QUALCHE file e' gia' sparito, la presa RESTA: da quel
    // momento il progetto e' incompleto, e ridarlo indietro vuoto sarebbe una
    // bugia peggiore di un progetto che non torna.
    if (f.quanti === 0) {
      await db
        .execute(sql`UPDATE "project" SET "in_distruzione_dal" = NULL WHERE "id" = ${id}`)
        .catch(() => {
          /* se non si riesce, la presa scade da se' dopo MINUTI_PRESA_SCADUTA */
        });
    }
    throw new Error(
      "Lo spazio non ha confermato la cancellazione dei file: il progetto resta, si riprova alla corsa successiva.",
    );
  }

  // ── 2. POI IL DATABASE, TUTTO INSIEME ──
  const design = sql`SELECT "id" FROM "public_design" WHERE "projectId" = ${id}`;
  const istruzioni = [
    // ── LO ZERO: IL LOCK GLOBALE, PRIMA DI TUTTO (8/8) ──
    // ⚠️ Non serve a questa potatura, serve a NON far litigare questa
    // transazione con quelle del tetto. La regola di tutto il sistema e'
    // che la riga globale si blocca per prima; il decremento piu' sotto
    // tocca `user_file` e `storage_utente` in un ordine suo, e senza
    // questo lock due transazioni potrebbero aspettarsi a vicenda per
    // sempre. Bloccando qui, nessun'altra puo' essere dentro questa
    // regione insieme a noi: la riga globale e' il punto in cui tutto si
    // mette in fila.
    db.execute(sql`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`),
    // livello 4
    db.execute(sql`
      DELETE FROM "comment_report" WHERE "commentId" IN (
        SELECT "id" FROM "design_comment" WHERE "designId" IN (${design})
      )
    `),
    // livello 3 — puntano a `public_design.id`, non al progetto
    db.execute(
      sql`DELETE FROM "design_comment" WHERE "designId" IN (${design})`,
    ),
    db.execute(
      sql`DELETE FROM "collection_item" WHERE "designId" IN (${design})`,
    ),
    // livello 2
    ...LIVELLO_2.map((t) =>
      db.execute(
        sql`DELETE FROM ${sql.raw(`"${t}"`)} WHERE "projectId" = ${id}`,
      ),
    ),
    // le righe dei file gia' tolti dallo spazio
    // ⚠️ `sql.join` E NON UNA LISTA INTERPOLATA. Due motivi, e il secondo
    // conta piu' del primo: un array interpolato lo Drizzle lo espande
    // in `($1,$2)`, che per Postgres e' un costruttore di riga e non un
    // array — la query fallirebbe sempre (regola scritta nei budget, gia'
    // costata un pannello SMTP il 26/7). E costruire la lista con le
    // virgolette a mano vorrebbe dire mettere dentro una query dei dati
    // presi dal database: qui restano PARAMETRI, che e' l'unica forma che
    // non si puo' far scappare.
    // ⚠️ E IL CONTATORE SCENDE NELLA STESSA ISTRUZIONE (8/8).
    // Prima qui c'era la sola DELETE, e `byte_confermati` non scendeva
    // mai: dopo qualche mese il tetto si sarebbe chiuso su un bucket
    // mezzo vuoto, rifiutando ogni scrittura senza un solo byte vero
    // dietro. Le due cose devono stare insieme, o esiste lo stato «riga
    // tolta, contatore no» — che nessuno correggerebbe piu'.
    //
    // La DELETE e' il PERMESSO di sottrarre: se le righe sono gia'
    // sparite, `tolte` e' vuoto e le somme valgono zero. Rilanciare la
    // potatura non scala due volte.
    //
    // ⚠️ `giu_utente` non e' referenziata dalla query finale e va bene:
    // in PostgreSQL una CTE che modifica dati viene eseguita **una volta
    // e per intero**, che il risultato venga letto o no.
    ...(f.chiavi.length
      ? [
          db.execute(sql`
            WITH "tolte" AS (
              DELETE FROM "user_file" WHERE "chiave" IN (${sql.join(
                f.chiavi.map((c) => sql`${c}`),
                sql`, `,
              )})
              RETURNING "userId", "peso", "conteggiato_nel_budget"
            ), "per_utente" AS (
              -- ⚠️ SOLO LE RIGHE CHE ERANO NEL CONTO.
              -- Una riga storica (conteggiato_nel_budget = false) i suoi
              -- byte nel contatore non li ha mai messi: toglierli
              -- ruberebbe quelli di qualcun altro. E' il difetto trovato
              -- da Marco l'8/8, ed e' il motivo per cui questa colonna
              -- esiste.
              SELECT "userId", SUM("peso")::bigint AS "quanto"
                FROM "tolte" WHERE "conteggiato_nel_budget" GROUP BY "userId"
            ), "giu_utente" AS (
              UPDATE "storage_utente" u
                 SET "byte_confermati" = u."byte_confermati" - p."quanto"
                FROM "per_utente" p
               WHERE u."user_id" = p."userId"
              RETURNING 1
            )
            -- ⚠️ Niente GREATEST: se il totale andasse sotto zero il
            -- vincolo di non negativita' annulla il lotto e l'errore si
            -- vede. Un totale smussato sembrerebbe corretto e non lo e'.
            UPDATE "storage_budget"
               SET "byte_confermati" =
                     "byte_confermati" - COALESCE((SELECT SUM("quanto") FROM "per_utente"), 0)
             WHERE "id" = 'globale'
          `),
        ]
      : []),
    // ── E PER ULTIMA LA RIGA DEL PROGETTO ──
    // ⚠️ Se stesse per prima e il lotto fallisse a meta', gli orfani
    // resterebbero senza nessun modo di ritrovarli: il modo e' proprio
    // questa riga.
    db.execute(sql`DELETE FROM "project" WHERE "id" = ${id}`),
  ] as const;

  // ⚠️ `batch` manda le istruzioni in UNA transazione lato server: o se
  // ne vanno tutte insieme, o non se ne va nessuna. Senza, un guasto a
  // meta' lascerebbe un progetto smembrato.
  await db.batch(istruzioni);
  return { quanti: f.quanti, byte: f.byte };
};

/**
 * Cancella per davvero i progetti scaduti. **Non si annulla.**
 *
 * Torna sempre un esito, anche quando qualcosa va storto: chi la chiama deve
 * poter dire che cosa e' successo, non solo che e' fallita.
 */
export const potaCestino = async (
  attore: string,
  /**
   * Se presente, si guardano SOLO i progetti di questa persona.
   *
   * ⚠️ Serve all'automatismo: quando qualcuno butta qualcosa nel cestino, si
   * ripuliscono i SUOI scaduti e nessun altro. Una pulizia globale innescata
   * dal gesto di un utente farebbe sparire roba di estranei nel mezzo della
   * sua richiesta — lenta per lui, e imprevedibile per loro.
   */
  soloUtente?: string,
): Promise<EsitoPotatura> => {
  const esito: EsitoPotatura = {
    ok: true,
    cancellati: 0,
    file: { quanti: 0, byte: 0 },
    troncato: false,
    falliti: [],
    saltati: [],
  };

  try {
    // Si chiede UNO IN PIU' del tetto: se torna, vuol dire che ne restavano.
    const trovati = await db.execute(sql`
      SELECT s."id" FROM (${progettiScadutiSql}) AS s
      ${soloUtente ? sql`JOIN "project" p ON p."id" = s."id" AND p."userId" = ${soloUtente}` : sql``}
      LIMIT ${TETTO_PER_CORSA + 1}
    `);
    const ids = rowsOf(trovati).map((x) => String(x.id));
    esito.troncato = ids.length > TETTO_PER_CORSA;
    const daFare = ids.slice(0, TETTO_PER_CORSA);
    if (!daFare.length) {
      await registra(attore, esito);
      return esito;
    }

    for (const id of daFare) {
      try {
        // ⚠️ `pretendiScaduto` NON e' una formalita': la scadenza si rilegge
        // DENTRO la presa atomica, non solo nella query che ha scelto i
        // candidati. Fra le due cose passa tempo, e in quel tempo la persona
        // puo' ripristinare — che e' esattamente la corsa che questa presa
        // chiude.
        const f = await distruggiProgetto(id, { pretendiScaduto: true });

        esito.cancellati += 1;
        esito.file.quanti += f.quanti;
        esito.file.byte += f.byte;
      } catch (errore) {
        // ⚠️ «Ripristinato mentre lo guardavo» NON E' UN GUASTO: e' il
        // comportamento voluto, e contarlo fra i falliti farebbe cercare un
        // difetto dove c'e' stata solo una persona che ha cambiato idea.
        if (errore instanceof ProgettoNonPreso) {
          esito.saltati.push(id);
          continue;
        }
        // Un progetto che fallisce NON ferma gli altri, e il suo id si dice:
        // «tre falliti» senza sapere quali non fa guardare da nessuna parte.
        console.error("[cestino] progetto non cancellato", id, errore);
        esito.falliti.push(id);
      }
    }

    esito.ok = esito.falliti.length === 0;
    await registra(attore, esito);
    return esito;
  } catch (errore) {
    return {
      ...esito,
      ok: false,
      errore:
        errore instanceof Error
          ? errore.message.slice(0, 200)
          : "errore sconosciuto",
    };
  }
};
