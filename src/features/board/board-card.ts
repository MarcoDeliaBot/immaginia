// ─────────────────────────────────────────────────────────────────────────────
// IL CORPO DELLA SCHEDA (30/7 — «nella bacheca manca praticamente tutto»).
//
// ── PERCHÉ QUESTE COSE STANNO QUI E NON NEL COMPONENTE ──
// Etichette, scadenze e liste di spunta sembrano dati passivi, ma ognuna porta
// una regola che si sbaglia in silenzio: un'etichetta inventata che finisce nel
// database e poi non si disegna, una scadenza «fra due giorni» calcolata con
// l'orologio sbagliato, una barra di avanzamento che dice 100% su una lista
// vuota. Sono tutte cose che non danno errore — danno una bacheca che mente.
//
// Qui sono pure, quindi misurabili. Il componente disegna e basta.
//
// ── LE ETICHETTE SONO SEI, E SONO UN ELENCO CHIUSO ──
// Non si scelgono i colori a mano. Sei bastano per organizzare un lavoro e
// restano riconoscibili a colpo d'occhio; venti tonalità libere diventano venti
// grigi diversi che nessuno ricorda. È la stessa scelta di Trello, ed è quella
// giusta per la ragione detta: l'etichetta serve a *distinguere in un colpo*.
// ─────────────────────────────────────────────────────────────────────────────

export interface EtichettaBacheca {
  id: string;
  nome: string;
  /** Sfondo della pastiglia. */
  bg: string;
  /** Testo sopra lo sfondo: scritto, non calcolato, così è leggibile davvero. */
  fg: string;
}

export const ETICHETTE: EtichettaBacheca[] = [
  { id: "verde", nome: "Pronto", bg: "#16a34a", fg: "#ffffff" },
  { id: "giallo", nome: "In attesa", bg: "#eab308", fg: "#1c1917" },
  { id: "arancio", nome: "Urgente", bg: "#ea580c", fg: "#ffffff" },
  { id: "rosso", nome: "Bloccato", bg: "#dc2626", fg: "#ffffff" },
  { id: "viola", nome: "Da rivedere", bg: "#7c3aed", fg: "#ffffff" },
  { id: "blu", nome: "Cliente", bg: "#2563eb", fg: "#ffffff" },
];

const ETICHETTE_VALIDE = new Set(ETICHETTE.map((e) => e.id));

/**
 * Da stringa salvata a elenco di etichette vere.
 *
 * Scarta ciò che non riconosce invece di disegnarlo: un'etichetta arrivata da
 * una versione futura, o da qualcuno che ha scritto nel database a mano, non
 * deve diventare una pastiglia senza colore né nome.
 */
export const leggiEtichette = (grezzo: unknown): string[] => {
  if (typeof grezzo !== "string" || !grezzo.trim()) return [];
  const viste = new Set<string>();
  return grezzo
    .split(",")
    .map((s) => s.trim())
    .filter((s) => {
      if (!ETICHETTE_VALIDE.has(s) || viste.has(s)) return false;
      viste.add(s);
      return true;
    });
};

/** L'inverso: l'ordine è quello dell'elenco, non quello dei clic. */
export const scriviEtichette = (ids: unknown): string =>
  ETICHETTE.filter((e) => Array.isArray(ids) && ids.includes(e.id))
    .map((e) => e.id)
    .join(",");

/** Accende o spegne un'etichetta. */
export const commutaEtichetta = (attuali: string[], id: string): string[] =>
  attuali.includes(id) ? attuali.filter((x) => x !== id) : [...attuali, id];

export const etichettaPerId = (id: string): EtichettaBacheca | undefined =>
  ETICHETTE.find((e) => e.id === id);

// ═══ I COLORI DI COPERTINA ════════════════════════════════════════════════
// Una scheda colorata si trova con l'occhio, senza leggere. Sono gli stessi
// sei più «nessuno», così non ci sono due tavolozze da tenere d'accordo.

export const COPERTINE = ["", ...ETICHETTE.map((e) => e.id)] as const;

export const copertinaValida = (v: unknown): string | null => {
  const s = typeof v === "string" ? v.trim() : "";
  return s && ETICHETTE_VALIDE.has(s) ? s : null;
};

// ═══ GLI SFONDI DELLA BACHECA ═════════════════════════════════════════════
// Sfumature, non immagini: un'immagine di sfondo vorrebbe dire un file da
// caricare, da servire e da pagare in trasferimento — per una decorazione.

export interface SfondoBacheca {
  id: string;
  nome: string;
  css: string;
  /** `true` se sopra questo sfondo il testo va scritto in chiaro. */
  scuro: boolean;
}

export const SFONDI: SfondoBacheca[] = [
  { id: "grigio", nome: "Grigio", css: "linear-gradient(160deg,#f8fafc,#e2e8f0)", scuro: false },
  { id: "blu", nome: "Blu", css: "linear-gradient(160deg,#1d4ed8,#0c4a6e)", scuro: true },
  { id: "viola", nome: "Viola", css: "linear-gradient(160deg,#6d28d9,#4c1d95)", scuro: true },
  { id: "verde", nome: "Verde", css: "linear-gradient(160deg,#047857,#064e3b)", scuro: true },
  { id: "tramonto", nome: "Tramonto", css: "linear-gradient(160deg,#f97316,#be123c)", scuro: true },
  { id: "notte", nome: "Notte", css: "linear-gradient(160deg,#1e293b,#020617)", scuro: true },
];

export const sfondoPerId = (id: unknown): SfondoBacheca =>
  SFONDI.find((s) => s.id === id) ?? SFONDI[0];

// ═══ LE COSE DA SPUNTARE ══════════════════════════════════════════════════

export interface VoceCheck {
  id: string;
  testo: string;
  fatta: boolean;
  posizione: number;
}

/**
 * A che punto è la lista.
 *
 * Su una lista **vuota** torna zero, non cento: «0/0 · 100%» direbbe che una
 * cosa mai iniziata è finita, ed è il tipo di bugia che porta a chiudere un
 * lavoro che nessuno ha fatto.
 */
export const avanzamento = (voci: VoceCheck[]): { fatte: number; totale: number; perc: number } => {
  const totale = voci.length;
  const fatte = voci.filter((v) => v.fatta).length;
  return { fatte, totale, perc: totale ? Math.round((fatte / totale) * 100) : 0 };
};

// ═══ LA SCADENZA ══════════════════════════════════════════════════════════

export type StatoScadenza = "nessuna" | "lontana" | "vicina" | "oggi" | "scaduta" | "completata";

const GIORNO = 24 * 60 * 60 * 1000;

/**
 * Come si deve mostrare una scadenza.
 *
 * `completata` vince su `scaduta`: una cosa finita in ritardo è **finita**, e
 * lasciarla rossa in eterno insegna a ignorare il rosso.
 *
 * `adesso` si passa da fuori — mai `Date.now()` qui dentro. Una data calcolata
 * durante il disegno è il difetto #418 pagato tre volte in un giorno, e per una
 * funzione pura è anche l'unico modo di poterla misurare.
 */
export const statoScadenza = (
  scadenza: Date | null | undefined,
  completata: boolean,
  adesso: number,
): StatoScadenza => {
  if (completata) return "completata";
  if (!scadenza) return "nessuna";
  const t = scadenza.getTime();
  if (!Number.isFinite(t)) return "nessuna";
  const mancano = t - adesso;
  if (mancano < 0) return "scaduta";
  if (mancano < GIORNO) return "oggi";
  if (mancano < 3 * GIORNO) return "vicina";
  return "lontana";
};

/** I colori dello stato: uno solo per stato, in un posto solo. */
export const COLORE_SCADENZA: Record<StatoScadenza, string> = {
  nessuna: "",
  lontana: "bg-slate-100 text-slate-700",
  vicina: "bg-amber-100 text-amber-800",
  oggi: "bg-orange-100 text-orange-800",
  scaduta: "bg-red-100 text-red-700",
  completata: "bg-emerald-100 text-emerald-800",
};

/** Il testo di una scheda, ripulito. Vuoto = campo non impostato. */
export const testoValido = (v: unknown, max: number): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export const MAX_DESCRIZIONE = 4000;
export const MAX_COMMENTO = 2000;
export const MAX_VOCE = 200;
