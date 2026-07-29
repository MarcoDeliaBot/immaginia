// ─────────────────────────────────────────────────────────────────────────────
// ADATTA IL RIQUADRO AL CONTENUTO (29/7 — Marco, dopo «Rimuovi sfondo»).
//
// ── IL PROBLEMA ──
// Togliendo lo sfondo, il file che esce ha le STESSE misure di prima: il
// soggetto resta al suo posto e tutto il resto diventa trasparente. Il riquadro
// di selezione continua quindi ad abbracciare anche l'aria: per spostare il
// fiore, allinearlo o ridimensionarlo ti trovi a maneggiare un rettangolo di
// cui i tre quarti sono vuoti — e gli allineamenti "al centro" centrano il
// vuoto, non il soggetto.
//
// ── LE DUE COSE CHE DECIDONO SE È UTILE O DANNOSO ──
// 1. LA SOGLIA. Un'ombra sfumata o un riflesso non sono trasparenti: sono
//    QUASI trasparenti. Tagliare a "alpha > 0" non stringerebbe quasi nulla;
//    tagliare a "alpha > 128" mangerebbe il riflesso del fiore. La soglia sta
//    bassa (10 su 255): via solo ciò che è praticamente invisibile.
// 2. IL SOGGETTO NON SI DEVE MUOVERE. Si cambia il riquadro, non la
//    composizione: dopo il ritaglio l'immagine resta esattamente dov'era sul
//    foglio, al pixel. Per questo lo spostamento calcolato viene RUOTATO
//    dell'angolo dell'oggetto — su un'immagine inclinata, sommarlo dritto la
//    farebbe scivolare di lato, e sarebbe un difetto che si nota solo dopo.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

/** Sotto questo valore di opacità un pixel è considerato vuoto. */
const SOGLIA_ALPHA = 10;

export interface RiquadroContenuto {
  x: number;
  y: number;
  larghezza: number;
  altezza: number;
}

/**
 * Il rettangolo minimo che contiene tutto ciò che non è trasparente.
 *
 * Torna `null` quando non c'è niente da stringere: immagine piena fino ai
 * bordi, oppure completamente vuota (che non è un caso da "ritagliare a zero" —
 * lasciarla com'è è l'unica cosa sensata).
 */
export const riquadroDelContenuto = (
  dati: Uint8ClampedArray,
  larghezza: number,
  altezza: number,
): RiquadroContenuto | null => {
  let minX = larghezza;
  let minY = altezza;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < altezza; y += 1) {
    for (let x = 0; x < larghezza; x += 1) {
      if (dati[(y * larghezza + x) * 4 + 3] <= SOGLIA_ALPHA) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < 0) return null; // tutto trasparente
  const riquadro = {
    x: minX,
    y: minY,
    larghezza: maxX - minX + 1,
    altezza: maxY - minY + 1,
  };
  // Già aderente: rifare l'immagine per guadagnare un pixel vorrebbe dire
  // ricomprimerla senza motivo.
  if (riquadro.larghezza >= larghezza && riquadro.altezza >= altezza) return null;
  return riquadro;
};

export interface EsitoAdatta {
  ok: boolean;
  motivo?: "non-immagine" | "niente-da-stringere" | "non-leggibile";
  /** Quanto si è ridotto il riquadro, in percentuale d'area. */
  guadagno?: number;
}

/**
 * Stringe il riquadro dell'immagine attiva sul contenuto visibile.
 *
 * L'originale NON viene sostituito nello spazio di archiviazione: si scrive un
 * nuovo contenuto sull'oggetto del disegno, quindi «Annulla» rimette
 * esattamente ciò che c'era — non una ricostruzione.
 */
export const adattaRiquadro = async (
  canvas: fabric.Canvas,
  oggetto: fabric.Object | undefined,
): Promise<EsitoAdatta> => {
  if (!oggetto || oggetto.type !== "image") return { ok: false, motivo: "non-immagine" };
  const immagine = oggetto as fabric.Image;
  const elemento = immagine.getElement() as HTMLImageElement | undefined;
  if (!elemento?.naturalWidth) return { ok: false, motivo: "non-leggibile" };

  const w = elemento.naturalWidth;
  const h = elemento.naturalHeight;
  const foglio = document.createElement("canvas");
  foglio.width = w;
  foglio.height = h;
  const ctx = foglio.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { ok: false, motivo: "non-leggibile" };
  ctx.drawImage(elemento, 0, 0);

  let pixel: ImageData;
  try {
    pixel = ctx.getImageData(0, 0, w, h);
  } catch {
    // Foglio "sporco": succede se l'immagine arriva da un dominio che non
    // concede la lettura. Da quando i file passano dal nostro dominio non
    // dovrebbe più capitare, ma un messaggio onesto è meglio di un errore.
    return { ok: false, motivo: "non-leggibile" };
  }

  const riquadro = riquadroDelContenuto(pixel.data, w, h);
  if (!riquadro) return { ok: false, motivo: "niente-da-stringere" };

  const ritagliato = document.createElement("canvas");
  ritagliato.width = riquadro.larghezza;
  ritagliato.height = riquadro.altezza;
  ritagliato
    .getContext("2d")
    ?.drawImage(
      elemento,
      riquadro.x,
      riquadro.y,
      riquadro.larghezza,
      riquadro.altezza,
      0,
      0,
      riquadro.larghezza,
      riquadro.altezza,
    );

  const scalaX = immagine.scaleX ?? 1;
  const scalaY = immagine.scaleY ?? 1;
  // Lo spostamento va ruotato come l'oggetto, o su un'immagine inclinata il
  // soggetto scivolerebbe di lato.
  const radianti = ((immagine.angle ?? 0) * Math.PI) / 180;
  const dx = riquadro.x * scalaX;
  const dy = riquadro.y * scalaY;
  const nuovoLeft = (immagine.left ?? 0) + dx * Math.cos(radianti) - dy * Math.sin(radianti);
  const nuovoTop = (immagine.top ?? 0) + dx * Math.sin(radianti) + dy * Math.cos(radianti);

  await new Promise<void>((risolvi) => {
    immagine.setSrc(
      ritagliato.toDataURL("image/png"),
      () => {
        immagine.set({
          left: nuovoLeft,
          top: nuovoTop,
          scaleX: scalaX,
          scaleY: scalaY,
        });
        immagine.setCoords();
        canvas.requestRenderAll();
        risolvi();
      },
      { crossOrigin: "anonymous" },
    );
  });

  const guadagno = Math.round(
    100 - ((riquadro.larghezza * riquadro.altezza) / (w * h)) * 100,
  );
  return { ok: true, guadagno };
};

/**
 * Come sopra, ma quando il browser non può leggere i pixel chiede al server.
 *
 * ── PERCHÉ SERVE UNA SECONDA STRADA ──
 * Un'immagine arrivata da un altro dominio non si può leggere nel browser:
 * disegnarla su una tela la "sporca" e ogni lettura fallisce. È la stessa regola
 * che nascondeva le anteprime dei livelli — lì bastava MOSTRARE l'immagine
 * senza leggerla, qui invece i pixel servono davvero.
 *
 * Sul server quella regola non esiste. Costa un viaggio in rete, quindi si
 * tenta prima in locale: quando l'immagine è già nostra — cioè da oggi in poi —
 * il ritaglio resta istantaneo.
 *
 * In più il risultato torna come immagine NOSTRA: da quel momento il livello è
 * same-origin, e tutto il resto (anteprime comprese) smette di essere in salita.
 */
export const adattaRiquadroAncheDalServer = async (
  canvas: fabric.Canvas,
  oggetto: fabric.Object | undefined,
): Promise<EsitoAdatta> => {
  const locale = await adattaRiquadro(canvas, oggetto);
  if (locale.ok || locale.motivo !== "non-leggibile") return locale;

  const immagine = oggetto as fabric.Image | undefined;
  const sorgente = immagine?.getSrc?.();
  if (!sorgente) return locale;

  const risposta = await fetch("/api/fit-box", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: sorgente }),
  }).catch(() => null);
  const esito = await risposta?.json().catch(() => null);
  if (!risposta?.ok || !esito?.ok || !esito.url) {
    return esito?.motivo === "niente-da-stringere"
      ? { ok: false, motivo: "niente-da-stringere" }
      : locale;
  }

  const scalaX = immagine!.scaleX ?? 1;
  const scalaY = immagine!.scaleY ?? 1;
  const radianti = ((immagine!.angle ?? 0) * Math.PI) / 180;
  // `dx`/`dy` arrivano dal server come ORIGINE del ritaglio in pixel
  // dell'immagine: quanti pixel sono stati tolti da sinistra e dall'alto.
  //
  // ── IL SEGNO (29/7, Marco: «l'immagine si e' spostata») ──
  // Qui c'era un `* -1` di troppo e l'immagine si muoveva al CONTRARIO. Il
  // ragionamento e' questo: togliendo 40 pixel a sinistra, il primo pixel
  // rimasto era il 40° — quindi per lasciare il soggetto dov'era, l'oggetto
  // va spostato in avanti di 40, non indietro. E' la stessa formula del giro
  // in locale, che infatti non sbagliava.
  const dx = (esito.dx ?? 0) * scalaX;
  const dy = (esito.dy ?? 0) * scalaY;
  const nuovoLeft = (immagine!.left ?? 0) + dx * Math.cos(radianti) - dy * Math.sin(radianti);
  const nuovoTop = (immagine!.top ?? 0) + dx * Math.sin(radianti) + dy * Math.cos(radianti);

  await new Promise<void>((risolvi) => {
    immagine!.setSrc(
      esito.url,
      () => {
        immagine!.set({ left: nuovoLeft, top: nuovoTop, scaleX: scalaX, scaleY: scalaY });
        immagine!.setCoords();
        canvas.requestRenderAll();
        risolvi();
      },
      { crossOrigin: "anonymous" },
    );
  });

  return { ok: true, guadagno: esito.guadagno };
};
