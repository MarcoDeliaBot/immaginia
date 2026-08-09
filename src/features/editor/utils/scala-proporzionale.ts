import { fabric } from "fabric";

import { siScalaInProporzione } from "@/features/editor/utils/scala-regola";

// ─────────────────────────────────────────────────────────────────────────────
// UNA FOTO NON SI DEFORMA PIU' PER SBAGLIO (9/8)
//
// Marco: «se vado sui pallini bianchi centrali, l'immagine si deforma… cerchiamo
// di adattarci allo standard di Photoshop o Illustrator».
//
// ── I DUE PROGRAMMI NON DICONO LA STESSA COSA, E ADOBE HA CAMBIATO IDEA ──
// Illustrator e' rimasto alla convenzione vecchia: trascini e deformi, e lo
// Shift vincola la proporzione. **Photoshop dal 2019 fa l'opposto**: una foto
// si ingrandisce in proporzione da QUALUNQUE maniglia — angoli e pallini
// centrali — e lo Shift la libera. Forme e tracciati restano liberi.
// Adobe ha fatto quel cambio nel suo programma piu' usato, dopo anni di
// segnalazioni sulle deformazioni involontarie, e ha dovuto perfino aggiungere
// un'opzione «torna come prima» per chi non si adattava. Marco ha scelto quella
// direzione: «il programma non lo conosce nessuno, siamo ancora liberi».
//
// ── COSA FACEVAMO PRIMA, MISURATO ──
// Nessuno aveva mai configurato niente: eravamo sui valori predefiniti di
// Fabric — `uniformScaling: true`, `uniScaleKey: 'shiftKey'`. Quindi gli
// ANGOLI erano gia' come Photoshop 2019 (proporzionali, Shift libera), e i
// pallini CENTRALI usavano `scalingX`/`scalingY`, che scalano un asse solo
// **sempre**, e lo Shift li' non fa niente. Da qui la trappola.
//
// ⚠️ NON SI PUO' RIUSARE LA FUNZIONE DEGLI ANGOLI. Il calcolo uniforme di
// Fabric parte dalla **diagonale** (`|x| + |y|` diviso la diagonale
// originale). Su una maniglia laterale il mouse resta a meta' altezza, quindi
// la componente y vale circa zero e il rapporto verrebbe fuori sbagliato:
// l'immagine si rimpicciolirebbe invece di seguire il dito. Serve il calcolo a
// un asse — quello che Fabric fa gia' — e poi l'altro asse ricavato dal
// rapporto bloccato all'inizio del gesto.
//
// ⚠️ CONFINE DICHIARATO: sulle maniglie laterali di una foto sparisce il
// ribaltamento per trascinamento (tirare oltre il lato opposto non specchia
// piu' l'immagine, la fa ricrescere). E' voluto: specchiare una foto per
// sbaglio e' un difetto, e per farlo apposta c'e' il pulsante «Specchia» nella
// barra. Sugli ANGOLI il ribaltamento resta quello di Fabric, intatto.
// ─────────────────────────────────────────────────────────────────────────────

type Punto = { x: number; y: number };
type Bersaglio = fabric.Object & {
  _getTransformedDimensions: () => Punto;
  canvas?: { uniformScaling: boolean; uniScaleKey: string };
};
type Trasformazione = {
  target: Bersaglio;
  originX: string;
  originY: string;
  original: { scaleX: number; scaleY: number };
};
type Gestore = (e: MouseEvent, t: Trasformazione, x: number, y: number) => boolean;

// I pezzi di Fabric che i typings non dichiarano ma che la libreria esporta.
type Utils = {
  wrapWithFireEvent: (nome: string, g: Gestore) => Gestore;
  wrapWithFixedAnchor: (g: Gestore) => Gestore;
  getLocalPoint: (t: Trasformazione, ox: string, oy: string, x: number, y: number) => Punto;
};
const utils = (fabric as unknown as { controlsUtils: Utils }).controlsUtils;


/** Lo Shift INVERTE, come in Photoshop: tenuto premuto, libera la deformazione. */
const inProporzione = (e: MouseEvent, t: Bersaglio): boolean => {
  const c = t.canvas;
  if (!c) return true;
  const invertito = Boolean((e as unknown as Record<string, boolean>)[c.uniScaleKey]);
  return c.uniformScaling ? !invertito : invertito;
};

const gestoreLaterale = (asse: "x" | "y"): Gestore =>
  utils.wrapWithFireEvent(
    "scaling",
    utils.wrapWithFixedAnchor((e, transform, x, y) => {
      const t = transform.target;
      if (asse === "x" ? t.lockScalingX : t.lockScalingY) return false;
      const dim = t._getTransformedDimensions();
      const p = utils.getLocalPoint(transform, transform.originX, transform.originY, x, y);
      // scalando dal centro (Alt) il movimento vale il doppio: e' la stessa
      // correzione che fa Fabric, e senza l'immagine seguirebbe il dito a meta'
      const doppio = transform.originX === "center" && transform.originY === "center" ? 2 : 1;
      const nuovo =
        asse === "x"
          ? Math.abs((p.x * (t.scaleX ?? 1)) / dim.x) * doppio
          : Math.abs((p.y * (t.scaleY ?? 1)) / dim.y) * doppio;
      if (!Number.isFinite(nuovo) || nuovo <= 0) return false;

      const primaX = t.scaleX ?? 1;
      const primaY = t.scaleY ?? 1;
      // ⚠️ La regola la dice `siScalaInProporzione`, anche se questo gestore
      // oggi e' installato solo sulle foto e quindi il controllo sembra
      // ridondante. NON lo e': la stessa domanda («questa cosa mantiene le
      // proporzioni?») la fa anche il lucchetto del pannello, e due posti che
      // rispondono per conto loro prima o poi rispondono diverso. E' il difetto
      // trovato stamattina — due strade per la stessa cosa che divergono — e
      // qui costa una riga impedirlo.
      if (siScalaInProporzione(t) && inProporzione(e, t)) {
        // ⚠️ Il rapporto e' quello dell'INIZIO del gesto, non quello corrente:
        // ricavarlo a ogni fotogramma da `scaleX/scaleY` lo farebbe derivare,
        // perche' ogni passo userebbe il risultato arrotondato del passo prima.
        const rapporto = transform.original.scaleY / transform.original.scaleX;
        if (!Number.isFinite(rapporto) || rapporto <= 0) return false;
        if (asse === "x") t.set({ scaleX: nuovo, scaleY: nuovo * rapporto });
        else t.set({ scaleY: nuovo, scaleX: nuovo / rapporto });
      } else if (asse === "x") {
        t.set({ scaleX: nuovo });
      } else {
        t.set({ scaleY: nuovo });
      }
      return t.scaleX !== primaX || t.scaleY !== primaY;
    }),
  );

let gia = false;

/**
 * Da chiamare una volta sola all'avvio dell'editor.
 *
 * ⚠️ Si tocca `fabric.Image.prototype.controls`, NON quello di `fabric.Object`:
 * quest'ultimo e' condiviso da ogni tipo, e cambiarlo li' farebbe scalare in
 * proporzione anche rettangoli e caselle di testo — cioe' l'opposto della
 * regola. I comandi si copiano invece di essere modificati sul posto, per la
 * stessa ragione.
 */
export const attivaScalaProporzionaleSulleFoto = () => {
  if (gia) return;
  gia = true;
  const base = fabric.Object.prototype.controls as unknown as Record<string, fabric.Control>;
  const copiaCon = (nome: string, g: Gestore): fabric.Control => {
    const originale = base[nome];
    const copia = Object.assign(
      Object.create(Object.getPrototypeOf(originale)) as fabric.Control,
      originale,
    );
    (copia as unknown as { actionHandler: Gestore }).actionHandler = g;
    return copia;
  };
  (fabric.Image.prototype as unknown as { controls: Record<string, fabric.Control> }).controls = {
    ...base,
    ml: copiaCon("ml", gestoreLaterale("x")),
    mr: copiaCon("mr", gestoreLaterale("x")),
    mt: copiaCon("mt", gestoreLaterale("y")),
    mb: copiaCon("mb", gestoreLaterale("y")),
  };
};
