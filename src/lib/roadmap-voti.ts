// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DEL VOTO SULLA ROADMAP (2/8, voce 8 della coda).
//
// Il confine scritto in coda: *«`tickets` ha già `roadmapPublic` e
// `roadmapStatus`; accanto, nel codice, c'è scritto "regole di voto/moderazione:
// da definire". **Definirle è il lavoro**»*.
//
// Quindi il lavoro non è il pulsante. Il pulsante è mezz'ora. Il lavoro sono le
// sei righe qui sotto, e ognuna esiste per un difetto preciso.
//
// ── 1. VOTA CHI HA UN ACCOUNT, E UNA VOLTA SOLA ──
// Un voto anonimo non è un voto: è un contatore che chiunque può girare da un
// terminale. E il vincolo di unicità sta **nel database** (`UNIQUE(ticketId,
// userId)`), non in un `if`: due clic ravvicinati e due schede aperte sono modi
// normali di mandare due volte la stessa richiesta, e nessuno dei due produce
// un errore. È la stessa lezione del lucchetto sulle proposte (rel. 87).
//
// ── 2. ⚠️ IL VOTO ORDINA, NON PROMUOVE ──
// Questa è la regola che tutti si aspettano diversa, ed è la più importante.
// Nessuna soglia sposta una richiesta da «proposto» a «in arrivo» da sola.
//
// Una soglia automatica è **una promessa presa da un contatore**: cento persone
// votano, la riga diventa «in arrivo», e adesso c'è un impegno che nessuno ha
// deciso di prendere — su una cosa che magari costa tre mesi o dipende da un
// fornitore. Il voto dice *cosa interessa*, e l'ordine in cui interessa. Cosa
// si fa lo decide chi lo farà.
//
// ── 3. SI VOTA SOLO CIÒ CHE NON È ANCORA FATTO ──
// Votare una cosa già consegnata non ordina niente: il voto serve a decidere la
// coda, e da una cosa fatta non si torna indietro. Le fatte restano visibili —
// sparire sarebbe togliere la prova che il ciclo funziona — ma senza pulsante.
//
// ── 4. IL TITOLO PUBBLICO NON È IL SUBJECT DEL TICKET ──
// Fino a oggi la roadmap pubblica mostrava il `subject` **così com'è scritto
// dall'utente**. Bastava promuovere un ticket con un insulto, un nome proprio o
// un indirizzo email nell'oggetto per pubblicarlo sul sito. La moderazione vera
// di questa voce è qui: l'admin **riscrive** il titolo prima di promuovere, e
// finché non l'ha riscritto la richiesta non è pubblicabile.
//
// ── 5. MAI CHI HA CHIESTO, MAI CHI HA VOTATO ──
// Esce il titolo, lo stato e un numero. Non l'autore, non l'elenco dei votanti,
// non quanti voti ha dato una persona. Un elenco di chi ha votato cosa è un
// profilo di opinioni, e da qui non esce.
// ─────────────────────────────────────────────────────────────────────────────

/** Gli stati che una richiesta può avere sulla roadmap pubblica. */
export const STATI_RICHIESTA = ["proposto", "in-arrivo", "fatto"] as const;
export type StatoRichiesta = (typeof STATI_RICHIESTA)[number];

export interface RichiestaRoadmap {
  id: string;
  /** Il titolo RISCRITTO dall'admin, mai il subject grezzo del ticket. */
  titolo: string;
  stato: StatoRichiesta;
  voti: number;
  /** Se chi guarda l'ha già votata. `false` anche per chi non è entrato. */
  votata: boolean;
}

/** Su cosa si può votare: tutto tranne ciò che è già stato fatto. */
export const siPuoVotare = (stato: StatoRichiesta): boolean => stato !== "fatto";

/**
 * ⚠️ Il voto NON cambia lo stato. Questa funzione esiste per essere chiamata
 * dalle prove e per dare un posto dove leggere la regola: se un giorno
 * qualcuno cercherà «dove si promuove automaticamente», troverà questo.
 */
export const statoDopoIlVoto = (stato: StatoRichiesta): StatoRichiesta => stato;

/**
 * L'ordine della roadmap pubblica.
 *
 * Prima quello che sta arrivando, poi quello che è proposto, in fondo il fatto:
 * chi apre la pagina vuole sapere **cosa succede adesso**, non cosa è successo.
 * Dentro ogni gruppo comandano i voti — è tutto il senso della voce.
 *
 * A parità di voti l'ordine è **alfabetico** e non casuale: un ordine che
 * cambia a ogni caricamento fa credere che sia successo qualcosa.
 */
const PESO: Record<StatoRichiesta, number> = {
  "in-arrivo": 0,
  proposto: 1,
  fatto: 2,
};

export const ordinaRichieste = (richieste: RichiestaRoadmap[]): RichiestaRoadmap[] =>
  [...richieste].sort((a, b) => {
    if (PESO[a.stato] !== PESO[b.stato]) return PESO[a.stato] - PESO[b.stato];
    if (a.voti !== b.voti) return b.voti - a.voti;
    return a.titolo.localeCompare(b.titolo, "it");
  });

export type MotivoRifiuto =
  | "serve-accesso"
  | "gia-fatto"
  | "non-in-roadmap";

/**
 * Perché un voto non si può dare. `null` = si può.
 *
 * Torna il **motivo** e non un booleano perché le tre risposte vogliono tre
 * messaggi diversi: a chi non è entrato si offre di entrare, a chi vota una cosa
 * fatta si spiega che è già arrivata, e una richiesta che non è in roadmap non
 * dovrebbe nemmeno essere sullo schermo — se succede, è un difetto e va visto.
 */
export const perchePuoiNonVotare = ({
  autenticato,
  inRoadmap,
  stato,
}: {
  autenticato: boolean;
  inRoadmap: boolean;
  stato: StatoRichiesta;
}): MotivoRifiuto | null => {
  if (!autenticato) return "serve-accesso";
  if (!inRoadmap) return "non-in-roadmap";
  if (!siPuoVotare(stato)) return "gia-fatto";
  return null;
};

/**
 * Il titolo è pubblicabile? Serve a impedire che il subject grezzo di un
 * ticket finisca sul sito: senza un titolo riscritto, la richiesta non si
 * promuove.
 */
export const TITOLO_MIN = 3;
export const TITOLO_MAX = 120;

export const titoloPubblicabile = (titolo: string | null | undefined): boolean => {
  const t = (titolo ?? "").trim();
  return t.length >= TITOLO_MIN && t.length <= TITOLO_MAX;
};
