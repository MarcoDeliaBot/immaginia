// ─────────────────────────────────────────────────────────────────────────────
// IL PULSANTE CHE CORREGGE (29/7 — voce 1 della coda autonoma).
//
// ── COSA C'ERA PRIMA ──
// Dal 28/7 (rel. 42) il Controllo qualità **misura** davvero: testo troppo
// piccolo, contrasto sotto la norma, tavolozza troppo larga, elementi fuori dal
// foglio, immagini ingrandite oltre i loro pixel. Trovava e taceva: sistemare
// restava a mano, ed è la metà con più valore.
//
// ── LA REGOLA CHE DECIDE COSA SI CORREGGE, E COSA NO ──
// La roadmap lo diceva in una riga: «spostare un testo è innocuo, riscrivere un
// refuso no». Qui è diventata un criterio: **si corregge solo ciò che è
// geometrico e reversibile**, cioè dove esiste una risposta giusta sola e chi
// guarda capisce subito cosa è cambiato.
//
// | Controllo dell'audit | Si corregge? | Perché |
// |---|---|---|
// | **margini** — elemento fuori dal foglio | **SÌ** | c'è una posizione giusta sola: dentro. Nessuna scelta di gusto |
// | **risoluzione** — immagine oltre i suoi pixel | **SÌ** | riportarla alla sua misura vera la rende nitida, e il centro non si sposta |
// | **testo** troppo piccolo | **NO** | ingrandirlo cambia gli andare a capo e può far uscire il blocco dal foglio: si correggerebbe un difetto creandone un altro |
// | **testo** con poco contrasto | **NO** | scegliere un colore al posto di chi disegna è una decisione di gusto travestita da correzione |
// | **colori** oltre sei tinte | **NO** | quale tinta si toglie? Non esiste una risposta giusta |
// | **brand** non applicato | **NO** | ricolorare il disegno di qualcun altro |
//
// Le quattro righe con «NO» non sono lavoro rimandato: sono il confine, e sta
// scritto qui perché la prossima persona non lo scopra provando.
//
// ── L'ORDINE CONTA ──
// Prima la scala, poi la posizione: un'immagine riportata alla sua misura è più
// piccola, e a quel punto potrebbe già essere rientrata nel foglio. Calcolando
// la posizione sulla misura vecchia si sposterebbe un oggetto che non ne aveva
// più bisogno.
//
// ── PURO DI PROPOSITO ──
// Nessun riferimento a Fabric: prende oggetti semplici e torna un elenco di
// numeri. Così la regola si prova con una tabella di casi invece che con un
// browser, ed è la stessa scelta di `design-audit.ts` — di cui questo modulo
// deve rispecchiare le soglie **esattamente**, altrimenti si corregge una cosa
// che l'audit non segnalava, o si lascia quella che segnalava.
// ─────────────────────────────────────────────────────────────────────────────

/** Gli stessi nomi riservati dell'audit: oggetti di servizio, non del disegno. */
const NOMI_TECNICI = new Set(["clip", "guide", "group", "table", "chart", "vignette"]);

/** Oltre questa scala un'immagine si sgrana. Identica a `design-audit.ts`. */
export const SCALA_MASSIMA_IMMAGINE = 1.3;

/** Il margine di rispetto: 2% del lato corto. Identico a `design-audit.ts`. */
export const FRAZIONE_MARGINE = 0.02;

export type MotivoCorrezione = "margine" | "risoluzione";

export interface Correzione {
  /** Posizione nell'elenco ricevuto: chi applica sa a quale oggetto tocca. */
  indice: number;
  /** Entrambi se un'immagine era sia ingrandita sia fuori dal foglio. */
  motivi: MotivoCorrezione[];
  left: number;
  top: number;
  scaleX: number;
  scaleY: number;
}

export interface EsitoCorrezioni {
  correzioni: Correzione[];
  /**
   * Quanti oggetti erano fuori dal foglio e **non si possono** rimettere
   * dentro: sono più larghi dello spazio utile, quindi spostarli non basterebbe
   * e rimpicciolirli sarebbe una scelta di composizione, non una correzione.
   * Si contano per poterlo DIRE, invece di far credere che sia tutto risolto.
   */
  nonRisolvibili: number;
}

const numero = (v: unknown, predefinito = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : predefinito;
};

export interface OpzioniCorrezione {
  larghezza: number;
  altezza: number;
}

/**
 * Le correzioni da applicare, nell'ordine degli oggetti ricevuti.
 *
 * Non tocca niente: torna soltanto i numeri nuovi. Applicarli è compito di chi
 * ha il canvas in mano, e deve farlo in **un solo** passo di annulla.
 */
export const correzioniDisegno = (
  oggetti: Record<string, unknown>[],
  opzioni: OpzioniCorrezione,
): EsitoCorrezioni => {
  const larghezza = Math.max(1, numero(opzioni.larghezza, 1));
  const altezza = Math.max(1, numero(opzioni.altezza, 1));
  const areaPagina = larghezza * altezza;
  const bordo = Math.min(larghezza, altezza) * FRAZIONE_MARGINE;

  const correzioni: Correzione[] = [];
  let nonRisolvibili = 0;

  oggetti.forEach((o, indice) => {
    if (!o || NOMI_TECNICI.has(String(o.name ?? ""))) return;

    const scalaX = numero(o.scaleX, 1) || 1;
    const scalaY = numero(o.scaleY, 1) || 1;
    const largo = numero(o.width) * scalaX;
    const alto = numero(o.height) * scalaY;

    // Uno sfondo a pagina piena esce dal foglio APPOSTA: è la ragione per cui
    // esiste. Stessa esclusione dell'audit, altrimenti la prima correzione
    // sarebbe rimpicciolire lo sfondo di ogni disegno.
    if (largo * alto >= areaPagina * 0.92) return;

    const motivi: MotivoCorrezione[] = [];
    let nuovaScalaX = scalaX;
    let nuovaScalaY = scalaY;

    // ── 1 · RISOLUZIONE ──
    // Solo le immagini: una forma vettoriale ingrandita non si sgrana, e
    // rimpicciolirla sarebbe una modifica senza motivo.
    if (String(o.type ?? "") === "image") {
      const massima = Math.max(scalaX, scalaY);
      if (massima > SCALA_MASSIMA_IMMAGINE) {
        // Si divide per lo stesso fattore su entrambi gli assi: cambiare la
        // proporzione «per correggere» deformerebbe la foto, cioè un difetto
        // molto più visibile di quello che si sta togliendo.
        const fattore = massima;
        nuovaScalaX = scalaX / fattore;
        nuovaScalaY = scalaY / fattore;
        motivi.push("risoluzione");
      }
    }

    const largoNuovo = numero(o.width) * nuovaScalaX;
    const altoNuovo = numero(o.height) * nuovaScalaY;

    // Il centro resta dov'era: un'immagine che si rimpicciolisce e nel farlo
    // salta in alto a sinistra sembra un guasto, non una correzione.
    const centroX = numero(o.left) + largo / 2;
    const centroY = numero(o.top) + alto / 2;
    let sinistra = motivi.length ? centroX - largoNuovo / 2 : numero(o.left);
    let alto2 = motivi.length ? centroY - altoNuovo / 2 : numero(o.top);

    // ── 2 · MARGINI, calcolati sulla misura NUOVA ──
    const limiteX = larghezza - bordo - largoNuovo;
    const limiteY = altezza - bordo - altoNuovo;
    const fuori =
      sinistra < bordo || alto2 < bordo || sinistra > limiteX || alto2 > limiteY;
    if (fuori) {
      if (limiteX < bordo || limiteY < bordo) {
        // Più largo (o più alto) dello spazio utile: spostarlo non basta.
        nonRisolvibili += 1;
      } else {
        sinistra = Math.min(Math.max(sinistra, bordo), limiteX);
        alto2 = Math.min(Math.max(alto2, bordo), limiteY);
        motivi.push("margine");
      }
    }

    if (motivi.length) {
      correzioni.push({
        indice,
        motivi,
        left: sinistra,
        top: alto2,
        scaleX: nuovaScalaX,
        scaleY: nuovaScalaY,
      });
    }
  });

  return { correzioni, nonRisolvibili };
};

/** Quante correzioni per motivo: serve a scrivere il messaggio, non il numero. */
export const contaPerMotivo = (correzioni: Correzione[]): Record<MotivoCorrezione, number> => {
  const conti: Record<MotivoCorrezione, number> = { margine: 0, risoluzione: 0 };
  for (const c of correzioni) for (const m of c.motivi) conti[m] += 1;
  return conti;
};
