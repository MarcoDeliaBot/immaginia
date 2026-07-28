// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA — la logica (28/7, blocco 1d).
//
// L'ultima voce del riferimento che non esisteva. La roadmap diceva «i dati ci
// sono già nella telemetria, serve la pagina»: verificato, è vero — impressioni
// in galleria, aperture, riusi e cuori vengono registrati da mesi e finora li
// guardava soltanto il pannello Admin, cioè Marco, in forma aggregata su tutto
// il prodotto. Chi pubblica non ha mai visto i propri.
//
// ── LA DOMANDA A CUI RISPONDE ──
// Non «quanto traffico fa Immaginia» — quello è l'Admin. Qui la domanda è:
// **quali dei miei lavori vengono guardati, riusati e apprezzati, e quali no.**
// Il «quali no» conta quanto l'altro: un design pubblicato che nessuno apre è
// un'informazione, e nasconderlo dietro un elenco ordinato per successo
// significherebbe mostrare solo le buone notizie.
//
// ── LA DISTINZIONE CHE NON SI PUÒ SBAGLIARE ──
// **«Zero» e «non misurato» sono cose diverse**, ed è lo stesso principio del
// Controllo qualità: uno zero vero dice «nessuno l'ha aperto», un dato mancante
// dice «non lo sappiamo». Confonderli farebbe leggere un guasto della
// telemetria come un fallimento del proprio lavoro — la lettura più scoraggiante
// possibile, e falsa. Per questo `disponibile` è un campo esplicito e non si
// deduce dai numeri a zero.
//
// ── COSA NON C'È, E VA DETTO IN PAGINA ──
// I progetti **privati** non hanno numeri: le visualizzazioni esistono solo per
// ciò che è pubblicato in galleria. Non è un limite tecnico da nascondere, è la
// definizione stessa del dato — e chi apre la pagina deve saperlo subito,
// altrimenti conclude che i suoi progetti «non funzionano».
// ─────────────────────────────────────────────────────────────────────────────

/** Le finestre offerte. Poche e nette: un selettore con otto scelte si chiude. */
export const PERIODI = [7, 30] as const;
export type Periodo = (typeof PERIODI)[number];

export const periodoValido = (grezzo: unknown): Periodo =>
  PERIODI.includes(Number(grezzo) as Periodo) ? (Number(grezzo) as Periodo) : 30;

export interface RigaDesign {
  id: string;
  titolo: string;
  thumbnailUrl: string | null;
  impressioni: number;
  aperture: number;
  riusi: number;
  cuori: number;
  pubblicatoIl: string | null;
}

export interface AnalisiCreatore {
  /** `false` quando la telemetria non è interrogabile: NON è uno zero. */
  disponibile: boolean;
  periodo: Periodo;
  pubblicati: number;
  totali: {
    impressioni: number;
    aperture: number;
    riusi: number;
    cuori: number;
    esportazioni: number;
  };
  perDesign: RigaDesign[];
}

export const ANALISI_VUOTA: AnalisiCreatore = {
  disponibile: false,
  periodo: 30,
  pubblicati: 0,
  totali: { impressioni: 0, aperture: 0, riusi: 0, cuori: 0, esportazioni: 0 },
  perDesign: [],
};

/**
 * Quante volte, su cento apparizioni in galleria, qualcuno ha aperto.
 *
 * Torna `null` — non zero — quando le impressioni sono zero: «nessuno l'ha
 * visto passare» non è «lo vedono e non lo aprono», e sono due problemi con due
 * rimedi diversi (farsi trovare / farsi scegliere).
 */
export const tassoApertura = (impressioni: number, aperture: number): number | null => {
  if (!impressioni) return null;
  return Math.round((aperture / impressioni) * 1000) / 10;
};

/**
 * L'ordine dell'elenco: prima ciò che viene aperto di più.
 *
 * A parità, vince il più recente — fra due lavori mai aperti interessa l'ultimo
 * pubblicato, perché è quello su cui si può ancora fare qualcosa.
 */
export const ordinaPerAperture = (righe: RigaDesign[]): RigaDesign[] =>
  [...righe].sort((a, b) => {
    if (b.aperture !== a.aperture) return b.aperture - a.aperture;
    if (b.impressioni !== a.impressioni) return b.impressioni - a.impressioni;
    return (b.pubblicatoIl ?? "").localeCompare(a.pubblicatoIl ?? "");
  });

/**
 * I lavori pubblicati che **nessuno ha aperto** nel periodo.
 *
 * È la parte che un cruscotto ottimista non mostrerebbe, ed è quella che serve:
 * dice dove il lavoro fatto non sta arrivando a nessuno.
 */
export const maiAperti = (righe: RigaDesign[]): RigaDesign[] =>
  righe.filter((r) => r.aperture === 0);

/**
 * Una riga di database → una riga di elenco. Non lancia: un valore strano
 * diventa zero, perché una pagina di numeri non deve morire per un numero.
 */
export const daRigaDesign = (riga: Record<string, unknown>): RigaDesign => {
  const numero = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  const testo = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    id: testo(riga.id),
    titolo: testo(riga.title) || testo(riga.titolo),
    thumbnailUrl: typeof riga.thumbnailUrl === "string" ? riga.thumbnailUrl : null,
    impressioni: numero(riga.impressioni),
    aperture: numero(riga.aperture),
    riusi: numero(riga.riusi),
    cuori: numero(riga.cuori),
    pubblicatoIl:
      typeof riga.pubblicatoIl === "string"
        ? riga.pubblicatoIl
        : riga.pubblicatoIl instanceof Date
          ? riga.pubblicatoIl.toISOString()
          : null,
  };
};
