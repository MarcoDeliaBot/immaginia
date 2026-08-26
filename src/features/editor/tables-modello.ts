// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — TABELLE PROFESSIONALI, IL MODELLO DATI (17/8, prima tranche).
//
// Il modello nasce dallo studio di yft-design (MIT), riscritto per Fabric 5
// e per i nostri requisiti: ogni cella è un dato modificabile nel progetto,
// mai un'immagine; le intestazioni sono annunciate al lettore di schermo;
// colspan e rowspan funzionano; l'import da CSV/TSV produce la stessa
// struttura che l'editor disegna a mano.
//
// Questo file è PURO: nessun Fabric, nessun DOM, nessun canvas. Solo il
// modello e le regole che lo mantengono coerente. Il rendering sta altrove.
// ─────────────────────────────────────────────────────────────────────────────

/** Una colonna della tabella: larghezza indipendente in pixel logici. */
export interface ColonnaTabella {
  readonly id: string;
  /** Larghezza in pixel logici (a 96 DPI). */
  readonly larghezza: number;
  /** Se `true`, le celle di questa colonna sono intestazioni (annunciate). */
  readonly intestazione: boolean;
}

/** Una riga della tabella: altezza indipendente in pixel logici. */
export interface RigaTabella {
  readonly id: string;
  /** Altezza in pixel logici. */
  readonly altezza: number;
  /** Se `true`, le celle di questa riga sono intestazioni (annunciate). */
  readonly intestazione: boolean;
}

/**
 * Come si posa il testo dentro la cella. Non è un vezzo grafico: in una
 * tabella di numeri l'allineamento a destra è ciò che rende le cifre
 * confrontabili a colpo d'occhio, e allinearli a sinistra è un difetto di
 * leggibilità anche quando i dati sono giusti.
 */
export type AllineamentoCella = "sinistra" | "centro" | "destra";

export const ALLINEAMENTI: readonly AllineamentoCella[] = [
  "sinistra",
  "centro",
  "destra",
];

/** Una cella: può occupare più colonne (colspan) o più righe (rowspan). */
export interface CellulaTabella {
  readonly id: string;
  /** Il testo della cella, modificabile dall'editor. */
  readonly testo: string;
  /** Quante colonne occupa (default 1). */
  readonly colspan: number;
  /** Quante righe occupa (default 1). */
  readonly rowspan: number;
  /** Se `true`, è un'intestazione (th invece di td nel PDF). */
  readonly intestazione: boolean;
  /**
   * Dove sta il testo nella cella. ASSENTE vale «sinistra», ed è voluto: le
   * tabelle salvate prima che questa proprietà esistesse si riaprono
   * esattamente com'erano, senza una migrazione e senza un valore inventato.
   */
  readonly allineamento?: AllineamentoCella;
}

/**
 * I colori della tabella. Stanno nel MODELLO e non nel disegno perché
 * altrimenti un tema scelto oggi sarebbe perso alla prima modifica di una
 * cella: la tabella si ricostruisce da capo a ogni cambiamento, e ciò che non
 * è scritto qui non sopravvive a quel giro.
 */
export interface StileTabella {
  readonly intestazioneSfondo: string;
  readonly intestazioneTesto: string;
  readonly cellaSfondo: string;
  /** Il fondo delle righe pari, quando `zebra` è acceso. */
  readonly cellaAlterna: string;
  readonly cellaTesto: string;
  readonly bordo: string;
  /** Righe a bande alternate: si legge meglio una tabella lunga. */
  readonly zebra: boolean;
  /** I bordi che si disegnano: tutti, solo le righe, o nessuno. */
  readonly bordi: "tutti" | "orizzontali" | "nessuno";
}

/** La tabella completa, come vive nel progetto. */
export interface TabellaV1 {
  readonly versione: 1;
  readonly id: string;
  readonly colonne: readonly ColonnaTabella[];
  readonly righe: readonly RigaTabella[];
  /** Una matrice: righe[i] è l'array di celle visibili in quella riga. */
  readonly celle: readonly (readonly CellulaTabella[])[];
  /**
   * I colori. ASSENTE vale `STILE_PREDEFINITO` (`tables-stili.ts`): è come si
   * comportavano le tabelle prima che gli stili esistessero, quindi una
   * tabella salvata ieri si riapre identica.
   */
  readonly stile?: StileTabella;
}

/** La larghezza/altezza minima di una colonna/riga: sotto, non si legge. */
export const MIN_LARGHEZZA = 24;
export const MIN_ALTEZZA = 18;

/** Il tetto: sopra, la tabella non sta più nel foglio. */
export const MAX_LARGHEZZA_TOTALE = 1920;
export const MAX_ALTEZZA_TOTALE = 1080;

/**
 * Un'identità nuova per colonne, righe e celle.
 *
 * ⚠️ Esportata perché le OPERAZIONI (`tables-operazioni.ts`) creano celle
 * quando si aggiunge una riga o si divide un'unione: due generatori diversi
 * vorrebbero dire due formati di identità nello stesso modello, e la prima
 * cosa che si rompe sarebbe un confronto fatto per id.
 */
export const nuovoId = (): string => `tbl-${crypto.randomUUID().slice(0, 8)}`;

const id = nuovoId;

/**
 * Una tabella nuova: `colonne × righe` celle vuote, con la prima riga
 * come intestazione (la convenzione più comune nei dati).
 */
export function creaTabella(
  nColonne: number,
  nRighe: number,
  opzioni?: { intestazione?: boolean },
): TabellaV1 {
  const colonne: ColonnaTabella[] = Array.from({ length: nColonne }, () => ({
    id: id(),
    larghezza: 120,
    intestazione: false,
  }));
  const conIntestazione = opzioni?.intestazione ?? true;
  const righe: RigaTabella[] = Array.from({ length: nRighe }, (_, i) => ({
    id: id(),
    altezza: i === 0 && conIntestazione ? 32 : 28,
    intestazione: i === 0 && conIntestazione,
  }));
  const celle = righe.map((riga) =>
    colonne.map(() => ({
      id: id(),
      testo: "",
      colspan: 1,
      rowspan: 1,
      intestazione: riga.intestazione,
    })),
  );
  return { versione: 1 as const, id: id(), colonne, righe, celle };
}

/** La larghezza totale della tabella: la somma delle colonne. */
export const larghezzaTabella = (t: TabellaV1): number =>
  t.colonne.reduce((somma, c) => somma + c.larghezza, 0);

/** L'altezza totale della tabella: la somma delle righe. */
export const altezzaTabella = (t: TabellaV1): number =>
  t.righe.reduce((somma, r) => somma + r.altezza, 0);

/**
 * Valida una tabella: torna la lista dei problemi. Una tabella senza problemi
 * è disegnabile, salvabile e riapribile.
 */
export function validaTabella(t: TabellaV1): string[] {
  const problemi: string[] = [];
  if (t.colonne.length === 0) problemi.push("nessuna colonna");
  if (t.righe.length === 0) problemi.push("nessuna riga");
  if (t.celle.length !== t.righe.length) problemi.push("il numero di righe di celle non coincide con le righe dichiarate");

  for (const c of t.colonne) {
    if (c.larghezza < MIN_LARGHEZZA) problemi.push(`colonna ${c.id} troppo stretta (${c.larghezza}px, minimo ${MIN_LARGHEZZA})`);
  }
  for (const r of t.righe) {
    if (r.altezza < MIN_ALTEZZA) problemi.push(`riga ${r.id} troppo bassa (${r.altezza}px, minimo ${MIN_ALTEZZA})`);
  }

  if (larghezzaTabella(t) > MAX_LARGHEZZA_TOTALE) problemi.push(`larghezza totale ${larghezzaTabella(t)}px oltre il tetto di ${MAX_LARGHEZZA_TOTALE}px`);
  if (altezzaTabella(t) > MAX_ALTEZZA_TOTALE) problemi.push(`altezza totale ${altezzaTabella(t)}px oltre il tetto di ${MAX_ALTEZZA_TOTALE}px`);

  // colspan/rowspan: ogni riga di celle non può superare il numero di colonne
  for (let i = 0; i < t.celle.length; i++) {
    const somma = t.celle[i]!.reduce((acc, c) => acc + c.colspan, 0);
    if (somma > t.colonne.length) problemi.push(`riga ${i + 1}: la somma dei colspan (${somma}) supera le colonne (${t.colonne.length})`);
  }

  return problemi;
}

/**
 * La descrizione per il lettore di schermo: «Tabella 4x3. Intestazioni: Nome,
 * Prezzo, Data». Si DERIVA dal modello, non si chiede all'utente: una tabella
 * senza descrizione, per chi non la vede, è un rettangolo muto. Le intestazioni
 * vuote non si annunciano — «, , » sarebbe rumore, non informazione.
 */
export function descriviTabella(t: TabellaV1): string {
  const base = `Tabella ${t.righe.length}x${t.colonne.length}`;
  const primaRigaIntestazione = t.righe[0]?.intestazione
    ? t.celle[0] ?? []
    : [];
  const titoli = primaRigaIntestazione
    .map((c) => c.testo.trim())
    .filter((testo) => testo.length > 0);
  return titoli.length > 0 ? `${base}. Intestazioni: ${titoli.join(", ")}` : base;
}

/**
 * Import da CSV/TSV: ogni riga del file diventa una riga della tabella,
 * ogni campo una cella. La prima riga è l'intestazione (convenzione standard).
 */
export function tabellaDaCSV(
  testo: string,
  separatore?: string,
): TabellaV1 {
  const righe = testo.trim().split(/\r?\n/);
  if (righe.length === 0) return creaTabella(1, 1);

  const sep = separatore ?? (righe[0]!.includes("\t") ? "\t" : righe[0]!.includes(";") ? ";" : ",");
  const dati = righe.map((r) => dividiCSV(r, sep));

  const nColonne = Math.max(...dati.map((r) => r.length));
  const tabella = creaTabella(nColonne, dati.length, { intestazione: true });

  const celle = dati.map((riga, i) =>
    Array.from({ length: nColonne }, (_, j) => ({
      id: id(),
      testo: riga[j] ?? "",
      colspan: 1,
      rowspan: 1,
      intestazione: i === 0,
    })),
  );

  return { ...tabella, celle };
}


function dividiCSV(riga: string, separatore: string): string[] {
  const campi: string[] = [];
  let campo = "";
  let fraVirgolette = false;
  for (let i = 0; i < riga.length; i++) {
    const ch = riga[i]!;
    if (fraVirgolette) {
      if (ch === String.fromCharCode(34)) {
        if (riga[i + 1] === String.fromCharCode(34)) { campo += ch; i++; }
        else fraVirgolette = false;
      } else campo += ch;
    } else if (ch === String.fromCharCode(34)) fraVirgolette = true;
    else if (ch === separatore) { campi.push(campo.trim()); campo = ""; }
    else campo += ch;
  }
  campi.push(campo.trim());
  return campi;
}

/**
 * Export in CSV: l'inverso di tabellaDaCSV. Le celle con colspan occupano
 * più colonne e vengono ripetute (il modo standard di esportare).
 */
export function tabellaInCSV(t: TabellaV1, separatore: string = ","): string {
  return t.celle
    .map((riga) =>
      riga
        .map((c) => {
          const testo = c.testo.includes(separatore) || c.testo.includes('"')
            ? `"${c.testo.replace(/"/g, '""')}"`
            : c.testo;
          return Array(c.colspan).fill(testo).join(separatore);
        })
        .join(separatore),
    )
    .join("\n");
}

// ─────────────────────────────────────────────────────────────────────────────
// LA GRIGLIA VERA — DOVE CADE OGNI CELLA (voce 154, terza tranche)
//
// `celle[i]` è l'elenco delle celle VISIBILI della riga i, non delle sue
// colonne: con un'unione, la riga sotto ne ha una in meno e le posizioni si
// spostano. Chi disegna, chi unisce e chi aggiunge una colonna hanno tutti
// bisogno della stessa risposta — «questa cella dove comincia?» — e finché la
// calcolavano ognuno per conto proprio potevano darsi risposte diverse: il
// disegno con l'unione al posto giusto e l'operazione che ne tocca un'altra.
// Da qui in poi la domanda si fa in un posto solo.
// ─────────────────────────────────────────────────────────────────────────────

/** Una cella con la posizione che occupa DAVVERO nella griglia. */
export interface AncoraCella extends CellulaTabella {
  /** La riga in cui comincia. */
  readonly riga: number;
  /** La colonna in cui comincia. */
  readonly colonna: number;
}

/**
 * Le celle con la loro posizione, nell'ordine in cui si leggono.
 *
 * Gli span sono TAGLIATI ai confini della tabella: una cella dichiarata su tre
 * colonne quando ne restano due vale due. Il modello sporco lo segnala
 * `validaTabella`; qui si legge quello che si vede, perché il disegno e le
 * operazioni devono essere d'accordo anche su una tabella imperfetta.
 */
export function ancoreTabella(t: TabellaV1): AncoraCella[] {
  const nRighe = t.righe.length;
  const nColonne = t.colonne.length;
  const occupata: boolean[][] = Array.from({ length: nRighe }, () =>
    Array.from({ length: nColonne }, () => false),
  );
  const fuori: AncoraCella[] = [];

  for (let i = 0; i < Math.min(t.celle.length, nRighe); i++) {
    let colonna = 0;
    for (const cella of t.celle[i]!) {
      while (colonna < nColonne && occupata[i]![colonna]) colonna++;
      if (colonna >= nColonne) break; // riga piena: `validaTabella` lo dice
      const colspan = Math.min(Math.max(cella.colspan, 1), nColonne - colonna);
      const rowspan = Math.min(Math.max(cella.rowspan, 1), nRighe - i);
      for (let r = i; r < i + rowspan; r++)
        for (let c = colonna; c < colonna + colspan; c++) occupata[r]![c] = true;
      fuori.push({ ...cella, colspan, rowspan, riga: i, colonna });
      colonna += colspan;
    }
  }
  return fuori;
}

/**
 * L'inverso: dalle celle con posizione alla matrice del modello.
 *
 * ⚠️ I BUCHI SI RIEMPIONO, e non è una gentilezza. Togliere una colonna che
 * conteneva metà di un'unione lascia posizioni scoperte: una tabella con un
 * buco si disegna con un rettangolo bianco senza bordo — cioè sembra un
 * difetto grafico, e nessun errore lo dice. Riempirli qui vuol dire che
 * nessuna operazione può produrre una tabella incoerente, per costruzione.
 */
export function daAncore(
  base: TabellaV1,
  colonne: readonly ColonnaTabella[],
  righe: readonly RigaTabella[],
  ancore: readonly AncoraCella[],
): TabellaV1 {
  const nRighe = righe.length;
  const nColonne = colonne.length;
  const occupata: boolean[][] = Array.from({ length: nRighe }, () =>
    Array.from({ length: nColonne }, () => false),
  );
  const vive: AncoraCella[] = [];

  for (const a of ancore) {
    if (a.riga < 0 || a.riga >= nRighe || a.colonna < 0 || a.colonna >= nColonne) continue;
    const colspan = Math.min(Math.max(a.colspan, 1), nColonne - a.colonna);
    const rowspan = Math.min(Math.max(a.rowspan, 1), nRighe - a.riga);
    let libera = true;
    for (let r = a.riga; r < a.riga + rowspan && libera; r++)
      for (let c = a.colonna; c < a.colonna + colspan && libera; c++)
        if (occupata[r]![c]) libera = false;
    if (!libera) continue; // due celle sulla stessa posizione: vince la prima
    for (let r = a.riga; r < a.riga + rowspan; r++)
      for (let c = a.colonna; c < a.colonna + colspan; c++) occupata[r]![c] = true;
    vive.push({ ...a, colspan, rowspan });
  }

  for (let r = 0; r < nRighe; r++) {
    for (let c = 0; c < nColonne; c++) {
      if (occupata[r]![c]) continue;
      occupata[r]![c] = true;
      vive.push({
        id: nuovoId(),
        testo: "",
        colspan: 1,
        rowspan: 1,
        intestazione: righe[r]!.intestazione || colonne[c]!.intestazione,
        riga: r,
        colonna: c,
      });
    }
  }

  const celle: CellulaTabella[][] = Array.from({ length: nRighe }, () => []);
  for (const a of vive.slice().sort((x, y) => x.riga - y.riga || x.colonna - y.colonna)) {
    const { riga: _r, colonna: _c, ...cella } = a;
    celle[a.riga]!.push(cella);
  }

  return { ...base, colonne, righe, celle };
}
