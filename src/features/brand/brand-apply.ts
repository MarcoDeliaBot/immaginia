// ─────────────────────────────────────────────────────────────────────────────
// «PER IL TUO BRAND» — il template si apre già coi tuoi colori (30/7).
//
// ── LA VOCE, E COS'ERA RIMASTO ──
// Il Creative Cockpit (27/7) chiedeva tre sezioni di template, e la seconda era
// **«Per il tuo brand» (logo, colori, caratteri, contatti già dentro)**. La
// stessa cosa è tornata nella voce multi-brand: «più kit **e i template filtrati
// per il tuo brand»**. Il 30/7 ho consegnato i kit e ho scritto che il filtro
// restava fuori. Questo è quel pezzo.
//
// ── «FILTRATI» ERA LA PAROLA SBAGLIATA, E VALE LA PENA DIRLO ──
// Filtrare vorrebbe dire mostrare solo i template che *per caso* usano già i
// tuoi colori: su un catalogo di poche decine di modelli il risultato sarebbe
// quasi sempre **nessuno**, e una sezione vuota è peggio di una sezione assente.
// La frase originale del Cockpit era più giusta: «coi colori già dentro». Non si
// sceglie fra i template, si **applica** il brand a quello che scegli.
//
// ── QUARTA VOLTA IN UNA SETTIMANA CHE IL LAVORO È COLLEGARE ──
// Non c'è niente da inventare: `extractPalette` legge i colori di un disegno in
// ordine di quanto sono usati, `matchPalette` li abbina a una tavolozza nuova e
// `applyPalette` li sostituisce. Sono le tre funzioni della ricolorazione
// globale (voce C5, 27/7), pure e con quindici prove. Qui si aggiunge soltanto
// il fatto che la tavolozza nuova è **quella del Brand Kit attivo**, e che
// insieme ai colori viaggiano i caratteri.
//
// ── SI LAVORA SUL JSON, PRIMA CHE IL PROGETTO ESISTA ──
// Il template arriva come stringa JSON e diventa un progetto nuovo: applicare il
// brand **lì** significa che il progetto nasce già giusto. Applicarlo dopo,
// nell'editor, vorrebbe dire un passo di annulla che riporta a un disegno che
// l'utente non ha mai visto — e la prima cosa che vedrebbe è il template coi
// colori di qualcun altro.
//
// ── COSA NON FA, E PERCHÉ ──
// **Il logo non lo mette.** Sostituire i colori è reversibile e non sposta
// niente; infilare un logo vuol dire decidere dove, quanto grande e sopra cosa —
// cioè comporre al posto di chi disegna. Lo stesso vale per i contatti. Il
// Cockpit li elencava insieme ai colori, ma sono due cose diverse: una è una
// sostituzione, l'altra è una scelta di layout. Resta scritto invece che fatto
// a metà.
// ─────────────────────────────────────────────────────────────────────────────
import {
  applyPalette,
  extractPalette,
  matchPalette,
} from "@/features/editor/utils/palette-swap";

import type { BrandKit } from "./brand-kit";

export interface EsitoBrandApplicato {
  /** Il JSON con i colori (e i caratteri) del brand. */
  json: string;
  /** Quanti valori di colore sono stati sostituiti. Zero = niente da fare. */
  colori: number;
  /** Quanti testi hanno cambiato carattere. */
  caratteri: number;
}

/** Le chiavi in cui Fabric tiene il nome del carattere. */
const CHIAVI_FONT = ["fontFamily"];

/**
 * Sostituisce i caratteri dei testi con quelli del kit.
 *
 * Titoli e corpo si distinguono per **corpo del carattere**, non per un tipo di
 * oggetto: in Fabric un titolo e una didascalia sono lo stesso `textbox`. La
 * soglia è relativa al testo più grande del disegno — su un poster «grande» è
 * 90pt, su un biglietto da visita è 14 — perché un valore assoluto
 * classificherebbe tutto come corpo su un foglio piccolo e tutto come titolo su
 * un manifesto.
 */
const applicaCaratteri = (
  nodo: unknown,
  fontTitoli: string | null,
  fontTesto: string | null,
  soglia: number,
): number => {
  if (!fontTitoli && !fontTesto) return 0;
  let fatte = 0;
  const visita = (n: unknown) => {
    if (Array.isArray(n)) {
      for (const figlio of n) visita(figlio);
      return;
    }
    if (!n || typeof n !== "object") return;
    const oggetto = n as Record<string, unknown>;
    for (const chiave of CHIAVI_FONT) {
      if (typeof oggetto[chiave] !== "string") continue;
      const corpo = Number(oggetto.fontSize) || 0;
      const scelto = corpo >= soglia ? fontTitoli : fontTesto;
      // Il ripiego sull'altro non è pigrizia: chi ha impostato solo il carattere
      // dei titoli si aspetta che venga usato, non che metà disegno resti col
      // carattere del template.
      const finale = scelto ?? fontTitoli ?? fontTesto;
      if (finale && oggetto[chiave] !== finale) {
        oggetto[chiave] = finale;
        fatte += 1;
      }
    }
    for (const valore of Object.values(oggetto)) visita(valore);
  };
  visita(nodo);
  return fatte;
};

/** Il corpo del carattere sopra il quale un testo è un «titolo». */
export const sogliaTitolo = (albero: unknown): number => {
  let massimo = 0;
  const visita = (n: unknown) => {
    if (Array.isArray(n)) {
      for (const figlio of n) visita(figlio);
      return;
    }
    if (!n || typeof n !== "object") return;
    const oggetto = n as Record<string, unknown>;
    const corpo = Number(oggetto.fontSize);
    if (Number.isFinite(corpo) && corpo > massimo) massimo = corpo;
    for (const valore of Object.values(oggetto)) visita(valore);
  };
  visita(albero);
  // Il 60% del testo più grande: sotto ci sta il corpo, sopra i titoli. Con un
  // testo solo la soglia lo lascia titolo, che è la lettura giusta di un
  // template con una scritta sola.
  return massimo * 0.6;
};

/**
 * Il template, coi colori e i caratteri del brand.
 *
 * Non lancia mai: un JSON rotto o un kit vuoto tornano il JSON di partenza e
 * zero sostituzioni — «non ho potuto» è una risposta, e chi chiama la usa per
 * non promettere niente all'utente.
 */
export const applicaBrand = (json: string, kit: BrandKit | null | undefined): EsitoBrandApplicato => {
  const vuoto: EsitoBrandApplicato = { json, colori: 0, caratteri: 0 };
  if (!json || !kit) return vuoto;
  const tavolozza = kit.colori ?? [];
  if (!tavolozza.length && !kit.fontTitoli && !kit.fontTesto) return vuoto;

  let albero: unknown;
  try {
    albero = JSON.parse(json);
  } catch {
    return vuoto;
  }

  let colori = 0;
  if (tavolozza.length) {
    const attuale = extractPalette(albero);
    const mappa = matchPalette(attuale, tavolozza);
    colori = applyPalette(albero, mappa);
  }

  const caratteri = applicaCaratteri(
    albero,
    kit.fontTitoli ?? null,
    kit.fontTesto ?? null,
    sogliaTitolo(albero),
  );

  if (!colori && !caratteri) return vuoto;
  try {
    return { json: JSON.stringify(albero), colori, caratteri };
  } catch {
    // Un albero che non si riserializza (cicli) non deve far perdere il
    // template: si torna quello di partenza.
    return vuoto;
  }
};

/**
 * Vale la pena offrire «apri col mio brand»?
 *
 * Un kit senza colori né caratteri non cambierebbe niente, e un pulsante che
 * non fa niente è il difetto della release 50 — si preme, risponde, e non
 * succede nulla.
 */
export const brandApplicabile = (kit: BrandKit | null | undefined): boolean =>
  !!kit && ((kit.colori?.length ?? 0) > 0 || !!kit.fontTitoli || !!kit.fontTesto);
