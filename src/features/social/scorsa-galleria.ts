// ─────────────────────────────────────────────────────────────────────────────
// LA SCORSA DELLA GALLERIA, LATO BROWSER — E PERCHE' NON STA DENTRO LA PAGINA.
//
// Il difetto che chiude: la pagina chiedeva `page=2` e basta. Il cursore che il
// server restituiva non tornava indietro, quindi ogni pagina apriva una scorsa
// nuova e i doppioni tornavano — con un cursore che sembrava impedirli.
// Insieme a quello, tre cose che una galleria che si scorre deve fare e non
// faceva: azzerare tutto quando cambia la domanda, buttare le risposte vecchie
// arrivate tardi, e non accodare due volte lo stesso lavoro.
//
// Sta qui e non dentro `gallery/page.tsx` per un motivo pratico: cosi' si puo'
// provare senza un browser. Le prove del cablaggio vero (e2e) restano da fare;
// queste rendono almeno impossibile sbagliare la macchina a stati.
// ─────────────────────────────────────────────────────────────────────────────

export interface SchedaFeed {
  id: string;
  projectId: string;
  [chiave: string]: unknown;
}

export interface RispostaFeed {
  data?: SchedaFeed[];
  nextPage?: number | null;
  cursore?: string | null;
  /**
   * Il server ha ricominciato la fila: il cursore che avevamo non valeva piu'
   * (assente, falso, scaduto, o legato a un'altra domanda), oppure si e'
   * ripiegato sulla via storica. La lista va SOSTITUITA.
   */
  resetScorsa?: boolean;
  /** La pagina davvero servita: puo' essere 1 anche se ne era chiesta un'altra. */
  paginaServita?: number;
}

export interface StatoScorsa {
  /** Identifica la DOMANDA: se cambia, tutto si azzera. */
  chiave: string;
  /** Il cursore da rimandare, e solo per «Carica altro». */
  cursore: string | null;
  pagina: number;
  elementi: SchedaFeed[];
  paginaSuccessiva: number | null;
  /**
   * Cresce a ogni richiesta aperta. Una risposta che porta un gettone vecchio
   * viene buttata: e' cio' che impedisce a una ricerca annullata di accodare i
   * propri risultati dopo quella nuova.
   */
  gettone: number;
}

// Il byte NUL, scritto come ESCAPE. ⚠️ Non si scrive mai il carattere
// vero in un sorgente: e' invisibile a diff e revisione, e passa inosservato
// finche' non rompe qualcosa di lontano.
const SEPARATORE = "\u0000";

/** La domanda, in una stringa. Il separatore e' NUL: nessun filtro puo' contenerlo. */
export const chiaveScorsa = (
  tab: string,
  q: string | null,
  kind: string | null,
  tag: string | null,
): string =>
  [tab, (q ?? "").trim().toLowerCase(), kind ?? "", tag ?? ""].join(SEPARATORE);

export const scorsaIniziale = (chiave: string): StatoScorsa => ({
  chiave,
  cursore: null,
  pagina: 1,
  elementi: [],
  paginaSuccessiva: null,
  gettone: 0,
});

/**
 * L'indirizzo da chiamare.
 *
 * ⚠️ Il cursore parte **solo** su «Scopri» e **solo** dalla seconda pagina. La
 * prima pagina apre sempre una scorsa nuova: mandarcelo vorrebbe dire chiedere
 * al server di continuare una fila che l'utente ha appena ricominciato.
 * E le altre schede non hanno scorsa: Seguiti, Classifica e Salvati hanno una
 * rotta tutta loro e un cursore lì non significherebbe niente.
 */
export const urlScorsa = ({
  tab,
  pagina,
  q,
  kind,
  tag,
  cursore,
  perPagina = 24,
}: {
  tab: string;
  pagina: number;
  q?: string | null;
  kind?: string | null;
  tag?: string | null;
  cursore?: string | null;
  perPagina?: number;
}): string => {
  if (tab === "seguiti") return `/api/social/feed/following?page=${pagina}&limit=${perPagina}`;
  if (tab === "classifica") return `/api/social/leaderboard?page=${pagina}&limit=${perPagina}`;
  const scopri = tab === "scopri";
  const parti = [
    `sort=${scopri ? "quality" : "recent"}`,
    `page=${pagina}`,
    `limit=${perPagina}`,
  ];
  if (!scopri) {
    if (q) parti.push(`q=${encodeURIComponent(q)}`);
    if (kind) parti.push(`kind=${kind}`);
    if (tag) parti.push(`tag=${encodeURIComponent(tag)}`);
  }
  if (scopri && pagina > 1 && cursore) parti.push(`cursore=${encodeURIComponent(cursore)}`);
  return `/api/social/explore?${parti.join("&")}`;
};

/** Apre una richiesta: alza il gettone e lo restituisce a chi dovra' confrontarlo. */
export const apriRichiesta = (
  stato: StatoScorsa,
): { stato: StatoScorsa; gettone: number } => {
  const gettone = stato.gettone + 1;
  return { stato: { ...stato, gettone }, gettone };
};

/**
 * Accoda una risposta.
 *
 * Quattro regole, e ognuna chiude un difetto visto davvero:
 * · **gettone vecchio → si butta**, o una ricerca annullata accoda i suoi
 *   risultati sopra quelli della ricerca nuova;
 * · **`resetScorsa` → si sostituisce**, sempre, qualunque pagina fosse stata
 *   chiesta: il server ha ricominciato la fila e accodarla sotto la vecchia
 *   vorrebbe dire mostrare due volte gli stessi lavori con un cursore morto;
 * · **pagina 1 sostituisce, le altre accodano**;
 * · **niente doppioni per `projectId`** — non per `id`: lo stesso progetto puo'
 *   comparire con due id di pubblicazione diversi, ed e' lo stesso lavoro per
 *   chi guarda.
 */
export const accodaRisposta = (
  stato: StatoScorsa,
  gettone: number,
  pagina: number,
  risposta: RispostaFeed,
): StatoScorsa => {
  if (gettone !== stato.gettone) return stato;
  const reset = risposta.resetScorsa === true;
  const servita = reset ? 1 : risposta.paginaServita ?? pagina;
  // Qualunque PAGINA 1 e' un inizio, che sia stata dichiarata un reset o no:
  // il cursore diventa esattamente quello che arriva, anche se non arriva.
  const ricomincia = reset || servita === 1;
  const arrivati = Array.isArray(risposta.data) ? risposta.data : [];
  const precedenti = servita === 1 ? [] : stato.elementi;
  const visti = new Set(precedenti.map((e) => e.projectId));
  const nuovi = arrivati.filter((e) => {
    if (!e || visti.has(e.projectId)) return false;
    visti.add(e.projectId);
    return true;
  });
  return {
    ...stato,
    pagina: servita,
    elementi: [...precedenti, ...nuovi],
    paginaSuccessiva: risposta.nextPage ?? null,
    // ⚠️ Su una pagina 1 si ADOTTA quello che arriva, anche se e' `null`.
    // Tenersi il vecchio vorrebbe dire rimandare alla pagina 2 un cursore che
    // il server ha appena smesso di riconoscere — e succede senza reset: una
    // pagina 1 finita sulla via storica risponde `cursore: null` e
    // `resetScorsa: false`, perche' nessun cursore era stato mandato.
    // Si conserva SOLO nelle continuazioni vere.
    cursore: ricomincia ? risposta.cursore ?? null : risposta.cursore ?? stato.cursore,
  };
};

/**
 * La domanda e' cambiata? Allora si ricomincia da zero — cursore compreso.
 * Restituisce lo stato invariato se la chiave e' la stessa, cosi' chi chiama
 * puo' usarlo direttamente in un `useEffect` senza rimontare la lista.
 */
export const azzeraSeCambiata = (stato: StatoScorsa, chiave: string): StatoScorsa =>
  stato.chiave === chiave ? stato : { ...scorsaIniziale(chiave), gettone: stato.gettone };
