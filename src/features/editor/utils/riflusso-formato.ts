// ─────────────────────────────────────────────────────────────────────────────
// VOCE 152 — RIFLUSSO INTELLIGENTE DEL FORMATO.
//
// Il confine: cambiare formato non deve né tagliare testo né sovrapporre
// blocchi. Questo modulo è PURO e DETERMINISTICO: riceve gli oggetti della
// tela, il formato di partenza e quello di arrivo, e ricolloca ogni cosa —
// i TESTO si rifluisce (si rimestano le righe, non si stirano le lettere),
// le IMMAGINI si ripakkano a griglia, le FORME si scalano come sfondi che
// stanno dietro per costruzione. Mai rasterizzare, mai perdere un oggetto:
// l'undo è UNO — l'esito porta con sé la funzione che riporta tutto com'era.
// ─────────────────────────────────────────────────────────────────────────────

export interface Formato {
  readonly larghezza: number;
  readonly altezza: number;
}

export type TipoOggetto = "titolo" | "sottotitolo" | "corpo" | "immagine" | "forma";

export interface OggettoTela {
  readonly id: string;
  readonly tipo: TipoOggetto;
  readonly x: number;
  readonly y: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly testo?: string;
  readonly dimensioneFont?: number;
}

export interface EsitoRiflusso {
  /** Gli oggetti nello STESSO ordine di ingresso: l'editor applica la geometria e basta. */
  readonly oggetti: readonly OggettoTela[];
  /** UNA chiamata, UN undo: riporta la tela com'era, oggetto per oggetto. */
  readonly annulla: () => readonly OggettoTela[];
  /** Ciò che il riflusso ha dovuto decidere: si LEGGE, non si scopre. */
  readonly avvisi: readonly string[];
}

/** Il minimo leggibile: la regola del progetto dice righe ≥13px, e il riflusso non la rompe. */
export const MIN_FONT = 13;

// ── Le misure del testo: stima onesta, deterministica ────────────────────────

function righeDi(testo: string, larghezza: number, dimensione: number): number {
  const larghezzaCarattere = dimensione * 0.55;
  const perRiga = Math.max(8, Math.floor(larghezza / larghezzaCarattere));
  const parole = testo.split(/\s+/).filter((p) => p.length > 0);
  let righe = 1;
  let corrente = 0;
  for (const parola of parole) {
    const aggiunta = corrente === 0 ? parola.length : parola.length + 1;
    if (corrente + aggiunta > perRiga && corrente > 0) {
      righe += 1;
      corrente = parola.length;
    } else {
      corrente += aggiunta;
    }
  }
  return righe;
}

function altezzaTesto(testo: string, larghezza: number, dimensione: number, interlinea = 1.3): number {
  return righeDi(testo, larghezza, dimensione) * dimensione * interlinea;
}

function blocca(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

// ── Il controllo che i testi usano come verità: niente sovrapposizioni ──────

/**
 * Le FORME non contano: stanno dietro per costruzione (sono bande e sfondi),
 * e dire che «sovrapporgono» il titolo sarebbe come dire che il muro
 * sovrappone il quadro. I blocchi di CONTENUTO invece non possono toccarsi.
 */
export function nessunaSovrapposizione(oggetti: readonly OggettoTela[]): boolean {
  const contenuto = oggetti.filter((o) => o.tipo !== "forma");
  for (let i = 0; i < contenuto.length; i++) {
    for (let j = i + 1; j < contenuto.length; j++) {
      const a = contenuto[i]!;
      const b = contenuto[j]!;
      const siToccano =
        a.x < b.x + b.larghezza - 0.5 &&
        b.x < a.x + a.larghezza - 0.5 &&
        a.y < b.y + b.altezza - 0.5 &&
        b.y < a.y + a.altezza - 0.5;
      if (siToccano) return false;
    }
  }
  return true;
}

export function dentroIlFormato(oggetti: readonly OggettoTela[], formato: Formato): boolean {
  return oggetti.every(
    (o) =>
      o.x >= -0.5 &&
      o.y >= -0.5 &&
      o.x + o.larghezza <= formato.larghezza + 0.5 &&
      o.y + o.altezza <= formato.altezza + 0.5,
  );
}

// ── Il riflusso ──────────────────────────────────────────────────────────────

/**
 * Ricolloca gli oggetti nel formato di arrivo. L'ordine dei blocchi sulla
 * pagina segue la GERARCHIA che si legge: titolo, sottotitolo, immagini a
 * griglia, corpo. Ogni decisione di compressione è dichiarata negli avvisi:
 * il formato che non basta non si finge bastevole.
 */
export function rifluisci(
  oggetti: readonly OggettoTela[],
  da: Formato,
  a: Formato,
): EsitoRiflusso {
  const avvisi: string[] = [];
  const prima = oggetti.map((o) => ({ ...o }));

  const margine = blocca(Math.round(Math.min(a.larghezza, a.altezza) * 0.06), 16, 96);
  const larghezzaUtilizzabile = a.larghezza - margine * 2;
  const distacco = Math.round(margine * 0.6);

  const titolo = oggetti.find((o) => o.tipo === "titolo");
  const sottotitolo = oggetti.find((o) => o.tipo === "sottotitolo");
  const corpo = oggetti.find((o) => o.tipo === "corpo");
  const immagini = oggetti.filter((o) => o.tipo === "immagine");
  const forme = oggetti.filter((o) => o.tipo === "forma");

  // i font: proporzionati al formato di arrivo, mai sotto il minimo leggibile
  const fontTitolo = blocca(Math.round(a.larghezza * 0.07), 20, 72);
  const fontSotto = blocca(Math.round(fontTitolo * 0.5), 16, 32);
  let fontCorpo = blocca(Math.round(a.larghezza * 0.028), MIN_FONT, 18);

  // le immagini: quante colonne ci stanno con celle dignitose (≥110px)
  const celleMinime = 110;
  const colonne = immagini.length === 0
    ? 0
    : Math.min(Math.ceil(Math.sqrt(immagini.length)), Math.max(1, Math.floor(larghezzaUtilizzabile / (celleMinime + distacco))));
  const righeGriglia = colonne === 0 ? 0 : Math.ceil(immagini.length / colonne);

  const misuraTesto = (testo: string | undefined, dimensione: number) =>
    testo === undefined ? 0 : altezzaTesto(testo, larghezzaUtilizzabile, dimensione);

  let altezzaTitolo = misuraTesto(titolo?.testo, fontTitolo);
  let altezzaSotto = misuraTesto(sottotitolo?.testo, fontSotto);
  let altezzaCorpo = misuraTesto(corpo?.testo, fontCorpo);

  const cellaBase = () => {
    const perRiga = (larghezzaUtilizzabile - (colonne - 1) * distacco) / Math.max(1, colonne);
    return perRiga * 0.75;
  };
  let griglia = { altezza: righeGriglia === 0 ? 0 : righeGriglia * cellaBase() };

  // se non ci stiamo: prima si comprime la griglia, poi il corpo fino al
  // minimo leggibile — e se ancora non basta lo SI DICE, non si taglia
  const spazioNecessario = () =>
    margine * 2 +
    altezzaTitolo + (altezzaTitolo > 0 ? distacco : 0) +
    altezzaSotto + (altezzaSotto > 0 ? distacco : 0) +
    griglia.altezza + (griglia.altezza > 0 ? distacco : 0) +
    altezzaCorpo;

  if (spazioNecessario() > a.altezza && griglia.altezza > 0) {
    const eccedenza = spazioNecessario() - a.altezza;
    const ridotta = Math.max(griglia.altezza * 0.5, griglia.altezza - eccedenza);
    avvisi.push("le immagini sono state rimpicciolite per far posto al testo");
    griglia = { ...griglia, altezza: ridotta };
  }
  if (spazioNecessario() > a.altezza && corpo !== undefined) {
    let dimensione = fontCorpo;
    while (dimensione > MIN_FONT && spazioNecessario() > a.altezza) {
      dimensione -= 1;
      altezzaCorpo = misuraTesto(corpo.testo, dimensione);
    }
    if (dimensione !== fontCorpo) {
      avvisi.push(`il corpo è sceso a ${dimensione}px per stare nel formato`);
    }
    fontCorpo = dimensione;
  }
  if (spazioNecessario() > a.altezza) {
    avvisi.push("il testo non entra nemmeno al minimo leggibile: serve un formato più grande o meno testo");
  }

  // la colonna: si impila nell'ordine della gerarchia
  const posizioni = new Map<string, { x: number; y: number; larghezza: number; altezza: number; dimensioneFont?: number }>();
  let y = margine;
  const pila = (o: OggettoTela | undefined, h: number, dimensione?: number) => {
    if (!o || h <= 0) return;
    posizioni.set(o.id, { x: margine, y, larghezza: larghezzaUtilizzabile, altezza: h, dimensioneFont: dimensione });
    y += h + distacco;
  };
  pila(titolo, altezzaTitolo, titolo?.testo !== undefined ? fontTitolo : undefined);
  pila(sottotitolo, altezzaSotto, sottotitolo?.testo !== undefined ? fontSotto : undefined);
  if (immagini.length > 0 && griglia.altezza > 0) {
    const cella = { larghezza: larghezzaUtilizzabile / colonne, altezza: griglia.altezza / Math.max(1, righeGriglia) };
    immagini.forEach((img, i) => {
      const colonna = i % colonne;
      const riga = Math.floor(i / colonne);
      posizioni.set(img.id, {
        x: margine + colonna * (cella.larghezza + (colonne > 1 ? 0 : 0)),
        y: y + riga * cella.altezza,
        larghezza: cella.larghezza - (colonne > 1 ? distacco : 0),
        altezza: cella.altezza - (righeGriglia > 1 ? distacco : 0),
      });
    });
    y += griglia.altezza + distacco;
  }
  pila(corpo, altezzaCorpo, corpo?.testo !== undefined ? fontCorpo : undefined);

  // le forme si scalano come sfondi: stanno dietro, seguono il formato
  const scalaX = a.larghezza / da.larghezza;
  const scalaY = a.altezza / da.altezza;
  for (const f of forme) {
    posizioni.set(f.id, {
      x: Math.round(f.x * scalaX),
      y: Math.round(f.y * scalaY),
      larghezza: Math.round(f.larghezza * scalaX),
      altezza: Math.round(f.altezza * scalaY),
    });
  }

  const dopo = oggetti.map((o) => {
    const p = posizioni.get(o.id);
    if (!p) return o;
    const nuovo: OggettoTela = {
      ...o,
      x: Math.round(p.x),
      y: Math.round(p.y),
      larghezza: Math.round(p.larghezza),
      altezza: Math.round(p.altezza),
    };
    return p.dimensioneFont !== undefined ? { ...nuovo, dimensioneFont: p.dimensioneFont } : nuovo;
  });

  return {
    oggetti: dopo,
    annulla: () => prima.map((o) => ({ ...o })),
    avvisi,
  };
}
