// ─────────────────────────────────────────────────────────────────────────────
// VOCE 136, prima tranche — LA CURAZIONE DELLE FOTOGRAFIE.
//
// Il confine della voce non è «un editor di pagine»: dopo l'upload, la prima
// esperienza deve essere una proposta già bella. Prima di quella proposta c'è
// un lavoro che nessuno vede ma tutti sentono: quali foto entrano, in che
// ordine, e perché. Questo modulo lo fa, in un file puro che non tocca né il
// DOM né Fabric né il filesystem: riceve i metadati e torna la selezione.
//
// Le tre domande a cui risponde:
//   1. QUALI: scarta i quasi-duplicati e le foto troppo piccole per la stampa.
//   2. IN CHE ORDINE: cronologico quando c'è la data; per aspetto quando non
//      c'è (alternando orizzontali e verticali, per non fare pagine tutte
//      uguali).
//   3. PERCHÉ: ogni scarto ha un motivo scritto, perché la persona deve poter
//      dire «no, quella tienila» e capire che cosa ha vinto e che cosa ha
//      perso.
// ─────────────────────────────────────────────────────────────────────────────

export interface FotoInput {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly timestamp?: number; // epoch ms, se noto
  readonly nome?: string;
}

export interface FotoScartata {
  readonly id: string;
  readonly motivo:
    | "duplicata" // quasi-identica a una già tenuta
    | "troppo-piccola" // sotto il minimo per la stampa
    | " illeggibile"; // zero pixel o dati inconsistenti
  readonly dettaglio: string;
}

export interface FotoCurata {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly timestamp?: number;
  readonly orizzontale: boolean;
  readonly posizione: number; // 1-based nella sequenza
}

export interface CurationEsito {
  readonly tenute: readonly FotoCurata[];
  readonly scartate: readonly FotoScartata[];
  readonly statistiche: {
    readonly ricevute: number;
    readonly tenute: number;
    readonly scartate: number;
    readonly orizzontali: number;
    readonly verticali: number;
    readonly quadrate: number;
  };
}

/** Il minimo lato lungo perché una foto regga in stampa senza pixelizzare. */
export const LATO_MINIMO_STAMPA = 800;

/** Due foto sono quasi-identiche se hanno le stesse dimensioni e dimensione file entro questa tolleranza. */
const TOLLERANZA_BYTES = 0.02; // 2%

const quasiIdentiche = (a: FotoInput, b: FotoInput): boolean => {
  if (a.width !== b.width || a.height !== b.height) return false;
  const diff = Math.abs(a.bytes - b.bytes) / Math.max(a.bytes, b.bytes, 1);
  return diff <= TOLLERANZA_BYTES;
};

const latoLungo = (f: FotoInput): number => Math.max(f.width, f.height);

/**
 * La curazione: riceve tutte le foto e torna la selezione con i motivi.
 * Le foto in ingresso non vengono modificate; l'ordine di ingresso non
 * conta, conta quello di uscita.
 */
export function curaFoto(foto: readonly FotoInput[]): CurationEsito {
  const scartate: FotoScartata[] = [];
  const valide: FotoInput[] = [];

  // passo 1: illeggibili e troppo piccole
  for (const f of foto) {
    if (f.width <= 0 || f.height <= 0 || f.bytes <= 0) {
      scartate.push({
        id: f.id,
        motivo: " illeggibile",
        dettaglio: `dimensioni ${f.width}×${f.height}, ${f.bytes} byte`,
      });
      continue;
    }
    if (latoLungo(f) < LATO_MINIMO_STAMPA) {
      scartate.push({
        id: f.id,
        motivo: "troppo-piccola",
        dettaglio: `il lato lungo è ${latoLungo(f)} pixel, minimo ${LATO_MINIMO_STAMPA} per la stampa`,
      });
      continue;
    }
    valide.push(f);
  }

  // passo 2: quasi-duplicati — si tiene la prima che arriva (o quella con più
  // byte, che di solito è la meno compressa)
  const viste: FotoInput[] = [];
  const senzaDuplicati: FotoInput[] = [];
  for (const f of valide) {
    const gemella = viste.find((v) => quasiIdentiche(v, f));
    if (gemella) {
      scartate.push({
        id: f.id,
        motivo: "duplicata",
        dettaglio: `quasi identica a ${gemella.nome ?? gemella.id} (${gemella.width}×${gemella.height})`,
      });
    } else {
      viste.push(f);
      senzaDuplicati.push(f);
    }
  }

  // passo 3: l'ordine — cronologico se tutte hanno il timestamp, altrimenti
  // si alternano orizzontali e verticali per dare ritmo alle pagine
  const tutteConTimestamp = senzaDuplicati.every((f) => typeof f.timestamp === "number");
  let ordinate: FotoInput[];
  if (tutteConTimestamp) {
    ordinate = [...senzaDuplicati].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  } else {
    const orizzontali = senzaDuplicati.filter((f) => f.width > f.height);
    const verticali = senzaDuplicati.filter((f) => f.width <= f.height);
    ordinate = [];
    let o = 0, v = 0;
    while (o < orizzontali.length || v < verticali.length) {
      if (o < orizzontali.length) ordinate.push(orizzontali[o++]);
      if (v < verticali.length) ordinate.push(verticali[v++]);
    }
  }

  const tenute: FotoCurata[] = ordinate.map((f, i) => ({
    id: f.id,
    width: f.width,
    height: f.height,
    bytes: f.bytes,
    timestamp: f.timestamp,
    orizzontale: f.width > f.height,
    posizione: i + 1,
  }));

  const orizzontali = tenute.filter((f) => f.orizzontale).length;
  const quadrate = tenute.filter((f) => f.width === f.height).length;

  return {
    tenute,
    scartate,
    statistiche: {
      ricevute: foto.length,
      tenute: tenute.length,
      scartate: scartate.length,
      orizzontali,
      verticali: tenute.length - orizzontali - quadrate,
      quadrate,
    },
  };
}
