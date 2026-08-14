// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA «SCOPRI», DALLA RICHIESTA ALLA PAGINA (voce 38, tranche cursore).
//
// ── L'ORDINE DEI CONTROLLI, CHE E' IL PUNTO ──
// 1. **Il segreto c'e'?** No → via storica. Senza segreto non si possono
//    firmare cursori, e inventarne uno per processo sarebbe peggio: su
//    serverless ogni istanza ne avrebbe uno diverso e la galleria si
//    comporterebbe in modo diverso a ogni richiesta.
// 2. **La firma del cursore**, che NON tocca il database. Un cursore inventato
//    viene buttato prima di costare una query.
// 3. **La riga della scorsa**, e solo allora il legame: identita' pseudonima,
//    `sort`, `limit`, impronta dei filtri, epoca.
//
// ── ⚠️ LA REGOLA CHE UNA REVISIONE HA DOVUTO INSEGNARMI ──
// Se una richiesta per la pagina 2 arriva con un cursore assente, falso,
// scaduto o legato a un'altra domanda, **non si puo' servire la pagina 2 di
// una scorsa appena nata**: sarebbero i lavori dal 25° al 48° di una fila che
// chi guarda non ha mai visto cominciare — un buco silenzioso di ventiquattro
// lavori. Si apre la fila nuova, si serve la **pagina 1**, e si dice
// `resetScorsa: true` perche' il browser SOSTITUISCA invece di accodare.
// Lo stesso vale quando si ripiega sulla via storica con un cursore in mano.
//
// ── E I BLOCCHI SI RIAPPLICANO A OGNI PAGINA ──
// Lo snapshot e' impersonale: contiene l'ordine, non sa chi guarda. Chi ha
// bloccato o silenziato qualcuno **dopo** aver aperto la fila non deve
// rivederlo alla pagina dopo. Il filtro gira su ogni pagina, e prima di
// `markLiked`, o si andrebbe a chiedere i «mi piace» di righe che poi si
// buttano.
//
// ── COSA NON C'E' ANCORA, DETTO INVECE CHE NASCOSTO ──
// Limite di lettura durevole, attestazione degli eventi e configurazione da
// pannello **non sono in questa tranche**: il rollout si legge dalle variabili
// d'ambiente e parte spento. Finche' `FEED_ACCESO` non e' `true`, questa
// funzione restituisce sempre un ripiego e il feed e' quello di prima.
// ─────────────────────────────────────────────────────────────────────────────

import { randomUUID } from "node:crypto";

import { sql, type SQL } from "drizzle-orm";

import { ensureFeedTables } from "@/db/ensure-product-tables";
import { assegnaVersione, configurazioneDaAmbiente } from "@/lib/feed/configurazione";
import {
  canonizzaFiltri,
  componiCursore,
  leggiCursore,
  legameCombacia,
  type LegameCursore,
} from "@/lib/feed/cursore";
import { componiFeed } from "@/lib/feed/ordina-feed";
import { REGOLE_FEED } from "@/lib/feed/regole-feed";
import {
  MUSA_RANKING_VERSION,
  MUSA_V2_RANKING_VERSION,
  RANKING_EXPERIMENT_ID,
  RANKING_VERSION,
} from "@/lib/product-events-shared";
import { assignRankingVariantV2 } from "@/lib/social-ranking";
import {
  leggiCandidatiFeed,
  leggiSchedeFeed,
  type CandidatoFeed,
} from "@/lib/server/feed-candidati";
import {
  POSTI_SALVATI,
  fettaDiScorsa,
  leggiScorsa,
  salvaScorsa,
  type Esecutore,
} from "@/lib/server/feed-scorsa";
import {
  creaFirma,
  improntaFiltri as improntaDeiFiltri,
  improntaIdentita,
  improntaNumerica,
  segretoFeed,
} from "@/lib/server/feed-segreto";
import { decorateRankedRows, rowsOf } from "@/lib/server/social-api-helpers";
import { getExploreRows, type ExploreSort } from "@/lib/server/social-explore";
import { filterHiddenAuthors, lightThumbs, markLiked } from "@/lib/server/social-graph";

/**
 * Perche' si e' finiti sulla via storica.
 *
 * ⚠️ `errore-feed` e' volutamente generico. La versione di prima etichettava
 * OGNI eccezione come «tabella-assente»: una diagnosi inventata, che sarebbe
 * finita nei log e avrebbe mandato a cercare la cosa sbagliata. E un motivo
 * dettagliato su una rotta pubblica racconta a chi guarda com'e' fatto il
 * database.
 */
export type MotivoRipiego =
  | "segreto-assente"
  | "spento"
  | "fuori-rollout"
  | "versione-storica"
  | "errore-feed";

/** Il filtro dei bloccati/silenziati, iniettabile: serve alle prove. */
export type FiltroNascosti = <T extends Record<string, unknown>>(
  righe: T[],
  visitatoreId: string | null,
) => Promise<T[]>;

export interface PaginaEsplora {
  ripiego: null;
  versione: string;
  cursore: string;
  righe: Record<string, unknown>[];
  /** La pagina EFFETTIVAMENTE servita: puo' essere 1 anche se ne era chiesta un'altra. */
  pagina: number;
  /** `true` = il browser deve sostituire la lista e adottare il cursore nuovo. */
  resetScorsa: boolean;
  paginaSuccessiva: number | null;
  diagnostica: {
    daScorsa: boolean;
    candidati: number;
    postiSalvati: number;
  };
}

export interface RipiegoEsplora {
  ripiego: MotivoRipiego;
  versioneStorica: string | null;
  /** `true` se la richiesta portava un cursore: la fila va ricominciata. */
  cursorePresente: boolean;
}

const nuovoId = () => randomUUID().replace(/-/g, "");

export const componiPaginaEsplora = async ({
  filtri,
  filtroSql,
  pagina,
  perPagina,
  identita,
  visitatoreId,
  cursoreTesto,
  ambiente,
  ora,
  esegui,
  filtraNascosti = filterHiddenAuthors as FiltroNascosti,
}: {
  filtri: { q?: string | null; kind?: string | null; tag?: string | null };
  filtroSql: SQL | null;
  pagina: number;
  perPagina: number;
  identita: string;
  visitatoreId: string | null;
  cursoreTesto: string | null;
  ambiente?: Record<string, string | undefined>;
  ora?: number;
  esegui?: Esecutore;
  filtraNascosti?: FiltroNascosti;
}): Promise<PaginaEsplora | RipiegoEsplora> => {
  const cursorePresente = Boolean(cursoreTesto);
  const segreto = segretoFeed(ambiente);
  if (!segreto) {
    return { ripiego: "segreto-assente", versioneStorica: null, cursorePresente };
  }

  const firma = creaFirma(segreto);
  const semePseudonimo = improntaIdentita(identita, segreto);
  const configurazione = configurazioneDaAmbiente(ambiente);
  const scelta = assegnaVersione(configurazione, improntaNumerica(semePseudonimo));
  if (!scelta.nuovo) {
    return {
      ripiego: scelta.motivo === "attivo" ? "fuori-rollout" : scelta.motivo,
      versioneStorica: scelta.versione,
      cursorePresente,
    };
  }
  const regole = REGOLE_FEED[scelta.versione ?? ""];
  if (!regole) {
    return { ripiego: "fuori-rollout", versioneStorica: null, cursorePresente };
  }

  const adesso = ora ?? Date.now();
  const legame: LegameCursore = {
    semePseudonimo,
    sort: "quality",
    limite: perPagina,
    improntaFiltri: improntaDeiFiltri(canonizzaFiltri(filtri), segreto),
    epoca: configurazione.epoca,
  };

  // ⚠️ La firma si verifica QUI, prima di qualunque accesso al database.
  const letto = leggiCursore(cursoreTesto, firma);

  try {
    // Con un esecutore iniettato lo schema lo prepara chi prova: chiamare
    // `ensure*` andrebbe comunque al database vero e la prova finirebbe nel
    // ripiego, verde senza aver provato niente.
    if (!esegui) await ensureFeedTables();

    if (letto) {
      const scorsa = await leggiScorsa(letto.id, adesso, esegui);
      const combacia =
        scorsa &&
        legameCombacia(
          letto.id,
          {
            semePseudonimo: scorsa.semePseudonimo,
            sort: scorsa.sort,
            limite: scorsa.limite,
            improntaFiltri: scorsa.improntaFiltri,
            epoca: scorsa.epoca,
          },
          legame,
          firma,
        );
      if (scorsa && combacia) {
        const { ids, altro } = fettaDiScorsa(scorsa, pagina, perPagina);
        const righe = await schedeInOrdine(ids, visitatoreId, filtraNascosti, esegui);
        return {
          ripiego: null,
          versione: scorsa.versione,
          cursore: componiCursore(letto.id, firma),
          righe,
          pagina,
          resetScorsa: false,
          // ⚠️ `altro` viene dall'ORDINE salvato, non dalle righe rimaste dopo
          // il filtro: una pagina accorciata dai blocchi non deve spegnere la
          // fila, o la galleria finirebbe in anticipo per chi ha silenziato
          // qualcuno.
          paginaSuccessiva: altro ? pagina + 1 : null,
          diagnostica: {
            daScorsa: true,
            candidati: scorsa.ordine.length,
            postiSalvati: POSTI_SALVATI,
          },
        };
      }
    }

    // ── Scorsa nuova ────────────────────────────────────────────────────────
    // Si arriva qui anche quando era stata chiesta la pagina 5: la fila e'
    // nuova, quindi si riparte dalla 1 e lo si DICE.
    const reset = pagina > 1;
    const candidati = await leggiCandidatiFeed({
      regole,
      istante: adesso,
      filtro: filtroSql,
      esegui,
    });
    const visibili = (await filtraNascosti(
      candidati.map((c) => ({ ...c, ownerId: c.autoreId })),
      visitatoreId,
    )) as unknown as CandidatoFeed[];

    const risultato = componiFeed({
      segnali: visibili,
      regole,
      parametri: { istante: adesso, seme: semePseudonimo, versione: regole.versione },
      pagina: 1,
      perPagina: POSTI_SALVATI,
    });
    const ordine = risultato.pagina.map((e) => e.id);

    const id = nuovoId();
    await salvaScorsa(
      { id, ...legame, versione: regole.versione, istante: adesso, ordine },
      adesso,
      esegui,
    );

    const ids = ordine.slice(0, perPagina);
    const righe = await schedeInOrdine(ids, visitatoreId, filtraNascosti, esegui);
    return {
      ripiego: null,
      versione: regole.versione,
      cursore: componiCursore(id, firma),
      righe,
      pagina: 1,
      resetScorsa: reset,
      paginaSuccessiva: ordine.length > perPagina ? 2 : null,
      diagnostica: {
        daScorsa: false,
        candidati: candidati.length,
        postiSalvati: POSTI_SALVATI,
      },
    };
  } catch {
    // Qualunque cosa sia andata storta, la galleria non deve svuotarsi: si
    // serve la via storica. Il motivo resta generico e vero — vedi MotivoRipiego.
    return { ripiego: "errore-feed", versioneStorica: null, cursorePresente };
  }
};

/**
 * I metadati dei soli id della pagina, rimessi nell'ordine della scorsa.
 *
 * ⚠️ Il filtro dei bloccati gira **prima** di `markLiked`: chiedere i «mi
 * piace» di righe che poi si buttano e' lavoro sprecato, e su una lista lunga
 * e' una query piu' grande per niente.
 */
const schedeInOrdine = async (
  ids: string[],
  visitatoreId: string | null,
  filtraNascosti: FiltroNascosti,
  esegui?: Esecutore,
): Promise<Record<string, unknown>[]> => {
  if (ids.length === 0) return [];
  const schede = await leggiSchedeFeed(ids, esegui);
  const perId = new Map(schede.map((s) => [String(s.id), s]));
  const ordinate = ids.flatMap((id) => {
    const scheda = perId.get(id);
    return scheda ? [scheda] : [];
  });
  const visibili = await filtraNascosti(ordinate, visitatoreId);
  return lightThumbs(await markLiked(visibili, visitatoreId));
};

// ─────────────────────────────────────────────────────────────────────────────
// LA VIA STORICA, E LA RISPOSTA COMPLETA DELLA ROTTA.
// ─────────────────────────────────────────────────────────────────────────────

const esploraStorica = async ({
  sort,
  where,
  page,
  limit,
  identita,
  visitatoreId,
  versioneImposta,
}: {
  sort: ExploreSort;
  where: SQL;
  page: number;
  limit: number;
  identita: string;
  visitatoreId: string | null;
  versioneImposta: string | null;
}) => {
  const variant = assignRankingVariantV2(identita);
  const rankingVersion =
    versioneImposta ??
    (sort === "quality"
      ? variant === "musa2"
        ? MUSA_V2_RANKING_VERSION
        : variant === "musa"
        ? MUSA_RANKING_VERSION
        : RANKING_VERSION
      : `${sort}-v1`);
  const righe = await getExploreRows({
    sort,
    where,
    page,
    limit,
    rankingVersion,
    identity: identita,
    viewerId: visitatoreId,
  });
  const visibili = await filterHiddenAuthors(rowsOf(righe), visitatoreId);
  const ordinate = decorateRankedRows(
    lightThumbs(await markLiked(visibili, visitatoreId)),
    page,
    limit,
    rankingVersion,
  );
  return {
    ...ordinate,
    nextPage: ordinate.data.length === limit ? page + 1 : null,
    // Nessun braccio dichiarato quando la versione e' imposta: non e' un
    // esperimento, e' una scelta.
    experiment:
      sort === "quality" && !versioneImposta
        ? { id: RANKING_EXPERIMENT_ID, variant }
        : null,
  };
};

/** La risposta della rotta. Un guasto non deve diventare una galleria vuota. */
export const esploraGalleria = async ({
  sort,
  condizioni,
  filtri,
  page,
  limit,
  identita,
  visitatoreId,
  cursoreTesto,
}: {
  sort: ExploreSort;
  condizioni: SQL[];
  filtri: { q?: string | null; kind?: string | null; tag?: string | null };
  page: number;
  limit: number;
  identita: string;
  visitatoreId: string | null;
  cursoreTesto: string | null;
}) => {
  const where = condizioni.length
    ? sql`WHERE ${sql.join(condizioni, sql` AND `)}`
    : sql``;

  if (sort === "quality") {
    const esito = await componiPaginaEsplora({
      filtri,
      filtroSql: condizioni.length
        ? sql`AND ${sql.join(condizioni, sql` AND `)}`
        : null,
      pagina: page,
      perPagina: limit,
      identita,
      visitatoreId,
      cursoreTesto,
    });
    if (esito.ripiego === null) {
      return {
        ...decorateRankedRows(esito.righe, esito.pagina, limit, esito.versione),
        nextPage: esito.paginaSuccessiva,
        cursore: esito.cursore,
        paginaServita: esito.pagina,
        resetScorsa: esito.resetScorsa,
        experiment: null,
      };
    }

    // ⚠️ Ripiego CON un cursore in mano: quel cursore non vale piu' niente, e
    // servire la pagina 5 della via storica sarebbe di nuovo un buco. Si
    // riparte dalla 1, si dice al browser di sostituire, e il cursore si
    // cancella. Senza cursore, invece, la fila storica continua normalmente.
    const ricomincia = esito.cursorePresente;
    const paginaStorica = ricomincia ? 1 : page;
    const storica = await esploraStorica({
      sort,
      where,
      page: paginaStorica,
      limit,
      identita,
      visitatoreId,
      versioneImposta: esito.versioneStorica,
    });
    return {
      ...storica,
      ripiegoFeed: esito.ripiego,
      paginaServita: paginaStorica,
      resetScorsa: ricomincia,
      cursore: null,
    };
  }

  return esploraStorica({
    sort,
    where,
    page,
    limit,
    identita,
    visitatoreId,
    versioneImposta: null,
  });
};
