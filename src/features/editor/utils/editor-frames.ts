// ─────────────────────────────────────────────────────────────────────────────
// CORNICI PORTA-FOTO SUL CANVAS (26/7, punto 4).
//
// Fino a ieri le cornici erano un catalogo: sagome pronte in cui una foto
// finiva centrata e lì restava. Mancava la cosa che in Adobe si chiama frame e
// che rende lo strumento utile davvero:
//
//   1. **disegnare un contenitore vuoto** della misura che serve;
//   2. **metterci dentro una foto**, che si adatta da sola;
//   3. **spostare la foto DENTRO** senza muovere il contenitore;
//   4. **ridimensionare il contenitore e vedere la foto TAGLIATA**, non tirata.
//
// Il punto 4 è quello che distingue una cornice da un rettangolo colorato, ed è
// anche l'unico che richiede una contromossa contro Fabric: ridimensionando,
// Fabric non cambia larghezza e altezza dell'oggetto, cambia `scaleX`/`scaleY`
// — e siccome il riempimento a motivo viene disegnato dentro quella scala, la
// foto si allunga insieme al contenitore. Per questo, appena finito il
// ridimensionamento, la scala viene **incorporata** nelle misure vere
// (`width *= scaleX`, poi `scaleX = 1`) e il motivo ricalcolato. Da fuori
// sembra semplicemente che la cornice tagli.
//
// La geometria — quanto ingrandire, quanto spostare, dove fermarsi — sta in
// `frame-fit.ts`, pura e con quindici test. Qui c'è solo Fabric.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { t } from "@/lib/i18n";
// LETTERA 463-bis (difetto 1): questo modulo usa chiavi del pezzo `en-editor`
// (le etichette del segnaposto) ma dal 463 lo raggiunge SOLO un `import()` da
// `cornici-leggero.ts` — che a sua volta è importato da qui e da
// `forma-in-cornice.ts`: un giro chiuso per cui la regola di copertura dei
// dizionari non può più dichiarare nessuno dei tre coperto, e il cancello
// diventava rosso. La registrazione a solo effetto riapre il cerchio: il
// pezzo `en-editor` sta comunque nel conto (chunk 39956, importato da
// `editor.tsx` e `navbar.tsx`), qui non entra nessun byte nuovo.
import "@/lib/i18n/en-editor";

// LETTERA 463: i predicati vivono nella parte leggera (`cornici-leggero.ts`)
// — il menu contestuale e il trascinamento li chiamano senza scaricare questo
// modulo. `promuovibile`/`eGruppoSvgPromuovibile` sono usciti da
// `forma-in-cornice.ts` con lo stesso motivo.
import {
  eGruppoSvgPromuovibile,
  isPictureFrame,
  promuovibile,
} from "./cornici-leggero";
import {
  eChiusa,
  tracciatoDaPunti,
  unisciComandiSvg,
} from "./forma-in-cornice";
import { createFrameFillTools } from "@/features/editor/utils/editor-frame-fill";
import {
  SEGNAPOSTO_SFONDO,
  haSegnaposto,
  mettiSegnapostoFoto,
  togliSegnaposto,
} from "@/features/editor/utils/frame-placeholder";
import {
  applyFrame,
  getFrameName,
  type FrameName,
} from "@/features/editor/utils/frames";
// Lettera 464: chi scarica QUESTO modulo (già pesante) porta con sé anche il
// disegno del segnaposto — `caricaCornici()` lo consegna alle fabbriche, senza
// un caricatore nuovo e senza un chunk nuovo.
export { mettiSegnapostoFoto } from "./frame-placeholder";
import { copreGruppo } from "@/features/editor/utils/gruppo-cornici-geometria";
import { porzioneCornice } from "@/features/editor/utils/gruppo-cornici-porzioni";
import {
  DEFAULT_PLACEMENT,
  fotoNellaCornice,
  frameTransform,
  panPlacement,
  refitPlacement,
  zoomOf,
  zoomPlacement,
  type Box,
  type FramePlacement,
} from "@/features/editor/utils/frame-fit";

type FrameObject = fabric.Object & {
  objectId?: string;
  isFrame?: boolean;
  frameId?: string;
  frameImageSrc?: string;
  framePlacement?: FramePlacement;
  frameImageSize?: Box;
};

// Il predicato resta esportato da qui per chi lo importava dal motore (le
// prove, i vecchi import): la definizione è nella parte leggera.
export { isPictureFrame } from "./cornici-leggero";

/** Le misure vere della cornice, scala già inclusa. */
const frameBox = (frame: fabric.Object): Box => ({
  width: (frame.width ?? 1) * (frame.scaleX ?? 1),
  height: (frame.height ?? 1) * (frame.scaleY ?? 1),
});

/**
 * Ridisegna il motivo di una cornice a partire dai numeri salvati.
 *
 * Il motivo si costruisce sulle misure NON scalate, perché Fabric lo disegna
 * già dentro la trasformazione dell'oggetto: metterci dentro anche la scala
 * la applicherebbe due volte.
 */
const paint = (frame: FrameObject, image: HTMLImageElement): boolean => {
  const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
  const size: Box = { width: image.width, height: image.height };
  if (!size.width || !size.height) return false;

  const placement = refitPlacement(box, size, frame.framePlacement ?? DEFAULT_PLACEMENT);
  const { scale, tx, ty } = frameTransform(box, size, placement);
  frame.set({
    fill: new fabric.Pattern({
      source: image,
      repeat: "no-repeat",
      patternTransform: [scale, 0, 0, scale, tx, ty],
    }) as unknown as string,
    dirty: true,
  });
  togliSegnaposto(frame);
  frame.framePlacement = placement;
  frame.frameImageSize = size;
  return true;
};

/** Rilegge la foto dalla sorgente salvata e ridisegna. */
const repaint = (canvas: fabric.Canvas, frame: FrameObject, then?: () => void) => {
  const src = frame.frameImageSrc;
  if (!src) {
    then?.();
    return;
  }
  fabric.util.loadImage(
    src,
    (image: HTMLImageElement | null) => {
      if (image?.width) paint(frame, image);
      canvas.requestRenderAll();
      then?.();
    },
    null,
    "anonymous",
  );
};

/**
 * Un `fabric.Path` non ha davvero larghezza e altezza: ha una lista di comandi.
 * Larghezza e altezza sono soltanto il riquadro che le contiene, quello dove
 * Fabric appoggia le maniglie. Questi due tipi servono a raggiungere le due
 * cose che Fabric non dichiara ma espone: la lista dei comandi e il metodo che
 * la rimpiazza ricalcolando il riquadro.
 */
type TracciatoFabric = fabric.Object & {
  path: unknown[];
  _setPath: (path: unknown[], options?: Record<string, unknown>) => void;
};

const strumentiTracciato = fabric.util as unknown as {
  transformPath: (path: unknown[], transform: number[]) => unknown[];
};

/**
 * Incorpora la scala DOVE VIVE IL DISEGNO: moltiplica per (sx, sy) ogni
 * coordinata dei comandi, poi lascia che Fabric ricalcoli misure e
 * `pathOffset`. Per un tracciato e' l'equivalente esatto di `width *= scaleX`.
 */
const incorporaScalaNelTracciato = (
  frame: fabric.Object,
  sx: number,
  sy: number,
): void => {
  const tracciato = frame as TracciatoFabric;
  if (
    !Array.isArray(tracciato.path) ||
    typeof tracciato._setPath !== "function" ||
    typeof strumentiTracciato.transformPath !== "function"
  ) {
    // Non e' il tracciato che ci aspettiamo: meglio la vecchia strada che
    // un'eccezione in mano a chi sta solo trascinando una maniglia.
    frame.set({
      width: (frame.width ?? 1) * sx,
      height: (frame.height ?? 1) * sy,
    });
    return;
  }
  tracciato._setPath(
    strumentiTracciato.transformPath(tracciato.path, [sx, 0, 0, sy, 0, 0]),
  );
};

/**
 * Ridimensionamento finito: si incorpora la scala nelle misure e si ricalcola
 * il motivo. È la riga che fa «tagliare» invece di «tirare».
 *
 * Vive fuori dal set di attrezzi perché deve valere SEMPRE — anche col
 * pannello chiuso, anche trascinando una maniglia senza aver mai aperto le
 * cornici. Ci si aggancia chi ascolta `object:modified`.
 *
 * `done` viene chiamato quando il motivo è di nuovo giusto, e serve a salvare
 * DOPO il ridisegno: salvando prima, nel progetto finirebbe la trasformazione
 * vecchia e alla riapertura la foto tornerebbe stirata.
 */
export const bakeFrameResize = (
  canvas: fabric.Canvas,
  target: fabric.Object | undefined,
  done?: () => void,
): boolean => {
  const frame = target as FrameObject | undefined;
  if (!frame || !isPictureFrame(frame)) return false;
  const sx = frame.scaleX ?? 1;
  const sy = frame.scaleY ?? 1;
  if (Math.abs(sx - 1) < 1e-6 && Math.abs(sy - 1) < 1e-6) return false;

  const box = frameBox(frame);
  // Il centro DOPO il trascinamento e' gia' quello giusto: si annota qui perche'
  // rifondere le misure sposta l'oggetto, e va rimesso dove il dito l'ha lasciato.
  const centro = frame.getCenterPoint();

  if (frame.type === "path") {
    // -- 20/8, MISURATO: il tracciato non ascolta width/height --------------
    // Per un `fabric.Path` larghezza e altezza sono SOLO il riquadro delle
    // maniglie: `_renderPathCommands` disegna i comandi cosi' come stanno,
    // traslati di `-pathOffset`, senza scalarli mai. La vecchia riga
    // `width *= scaleX` spostava dunque le maniglie e lasciava il disegno
    // dov'era: al rilascio la sagoma tornava alla sua misura naturale -- 400
    // unita' di tela per tutto il catalogo -- qualunque cosa avesse fatto il dito.
    //
    // Misurato contando i PIXEL DIPINTI, non il riquadro: cuore trascinato a
    // 0,75 -> durante il gesto 200 px, dopo il rilascio 220 px, cioe' 400 unita'
    // di tela: la misura del tracciato appena nato. Chi rimpiccioliva vedeva la
    // cornice tornare indietro, e diceva giustamente «non si rimpicciolisce».
    //
    // Le prove precedenti erano verdi perche' misuravano `getScaledWidth()`,
    // cioe' il riquadro invisibile: l'unico numero che si muoveva davvero.
    // Da qui la prova nuova guarda l'inchiostro.
    incorporaScalaNelTracciato(frame, sx, sy);
  } else if (frame.type === "ellipse") {
    // Due raggi, due assi: ognuno segue la sua maniglia. E' la strada delle
    // cornici tonde nuove.
    const ellisse = frame as unknown as fabric.Ellipse;
    ellisse.set({ rx: (ellisse.rx ?? 1) * sx, ry: (ellisse.ry ?? 1) * sy });
  } else if (frame.type === "circle") {
    // I PROGETTI SALVATI PRIMA DEL 20/8. Le cornici tonde nuove nascono ellissi
    // (vedi `addEmptyFrame`), ma nei file gia' salvati c'e' un `fabric.Circle`
    // e va servito lo stesso: un raggio solo, che non puo' obbedire a due assi.
    // Si segue quello che il dito ha mosso di piu'. La media dei due -- com'era
    // prima -- dimezzava il gesto su una maniglia laterale, dove sy resta 1:
    // chiesto 0,50, ottenuto 0,75.
    const circle = frame as unknown as fabric.Circle;
    const asse = Math.abs(sx - 1) >= Math.abs(sy - 1) ? sx : sy;
    circle.set({ radius: (circle.radius ?? 1) * asse });
  } else {
    // Rettangoli e celle di collage: qui width/height sono il disegno davvero.
    frame.set({ width: box.width, height: box.height });
  }
  frame.set({ scaleX: 1, scaleY: 1, dirty: true });
  frame.setPositionByOrigin(centro, "center", "center");
  frame.setCoords();
  if (!frame.frameImageSrc) {
    // VOCE 187: il segnaposto e' un motivo alla misura della cornice: dopo il
    // ridimensionamento va rigenerato, o resterebbe quello di prima.
    if (haSegnaposto(frame)) {
      mettiSegnapostoFoto(frame, () => {
        canvas.requestRenderAll();
        done?.();
      }, {
  titolo: t("frame.dropTitle"),
  sotto: t("frame.dropSub"),
  clicca: t("frame.dropClick"),
});
      return true;
    }
    canvas.requestRenderAll();
    done?.();
    return true;
  }
  repaint(canvas, frame, done);
  return true;
};

/**
 * Una foto LASCIATA SOPRA UNA CELLA VUOTA ci entra (16/8, segnalazione Marco).
 *
 * È la seconda via del «trascino un'immagine nel box», ed è un meccanismo
 * completamente diverso dalla prima: qui non c'è nessun trascinamento HTML5 —
 * c'è Fabric che sposta un oggetto che sta già sul foglio. Rotte tutte e due,
 * ma per motivi diversi: là mancava il bersaglio di rilascio, qui mancava
 * proprio l'idea che una cornice potesse **prendersi** quello che le si lascia
 * sopra. `swapFrameImages` esiste dal 26/7 con scritto in cima «è il trascina
 * fra celle» e non l'ha mai chiamata nessuno: il gesto era immaginato, non
 * costruito.
 *
 * ── LE TRE DECISIONI ──
 * · **Solo le celle VUOTE si prendono la foto.** Una cella già piena la
 *   sostituirebbe, e nessuno vuole perdere una foto per aver fatto passare
 *   un'altra immagine sopra la cella sbagliata. Sostituire resta possibile dal
 *   di fuori, dove il gesto è esplicito: si trascina la foto nuova dal
 *   pannello, o si usa «Riempi la cornice».
 * · **Conta il CENTRO della foto, non il suo bordo.** Con il bordo, una foto
 *   grande appoggiata di fianco entrerebbe in una cella che sfiora appena.
 * · **Si salva SEMPRE, anche se la foto non entra.** Se il caricamento
 *   fallisce, lo spostamento è comunque avvenuto e va registrato: è la stessa
 *   ragione per cui `bakeFrameResize` passa `done` al ridisegno invece di
 *   salvare prima.
 */
export const assorbiFotoNellaCella = (
  canvas: fabric.Canvas,
  target: fabric.Object | undefined,
  save: (skip?: boolean) => void,
): boolean => {
  const foto = target as
    | (fabric.Image & { locked?: boolean; isPageBackground?: boolean })
    | undefined;
  if (!foto || foto.type !== "image" || foto.locked || foto.isPageBackground) {
    return false;
  }
  const src = typeof foto.getSrc === "function" ? foto.getSrc() : "";
  if (!src) return false;

  foto.setCoords();
  const centro = foto.getCenterPoint();
  const cella = canvas.getObjects().find((oggetto) => {
    if (oggetto === foto || !isPictureFrame(oggetto)) return false;
    if ((oggetto as FrameObject).frameImageSrc) return false;
    oggetto.setCoords();
    // ⚠️ `absolute = true`, TERZO argomento. Senza, `containsPoint` confronta
    // con `oCoords` — cioè le coordinate **a schermo**, zoom e scorrimento
    // compresi — mentre `getCenterPoint()` torna quelle del foglio. Le due
    // coincidono solo a zoom 1 e senza spostamenti: con lo zoom di partenza
    // (0,5525, misurato il 16/8) il centro cadeva sempre fuori, e la cella non
    // si prendeva mai la foto. Nessun errore, nessuna traccia: semplicemente
    // non succedeva niente — lo stesso sintomo del difetto da cui si parte.
    return oggetto.containsPoint(centro, null, true);
  }) as FrameObject | undefined;
  if (!cella) return false;

  fabric.util.loadImage(
    src,
    (immagine: HTMLImageElement | null) => {
      const dentro = Boolean(immagine?.width && immagine.height) && immagine !== null;
      if (dentro && immagine) {
        const box: Box = { width: cella.width ?? 1, height: cella.height ?? 1 };
        const esito = fotoNellaCornice(immagine, box);
        if (esito.entra) {
          cella.framePlacement = esito.placement;
          // `frameImageSrc` DOPO il disegno, come in `fillFrameWithImage`: una
          // sorgente salvata su una cella mai dipinta tornerebbe a ricaricare
          // la stessa foto rotta a ogni riapertura.
          if (paint(cella, immagine)) {
            cella.frameImageSrc = src;
            canvas.remove(foto);
          }
        }
      }
      canvas.requestRenderAll();
      save();
    },
    null,
    "anonymous",
  );
  return true;
};

/**
 * Doppio clic sulla cornice e la foto si sposta col mouse, DENTRO.
 *
 * È il gesto vero: le frecce del pannello vanno bene per un aggiustamento
 * fine, ma nessuno inquadra un viso a colpi di ventiquattro pixel.
 *
 * Le tre cose che lo fanno funzionare:
 *
 * · **La cornice si blocca mentre si sposta la foto.** Senza, il primo
 *   trascinamento muoverebbe il contenitore invece del contenuto — cioè
 *   esattamente il contrario di quello che si è appena chiesto. Il blocco è
 *   temporaneo e viene tolto all'uscita, anche se si esce in modo brusco.
 *
 * · **Si salva alla fine del trascinamento, non durante.** Altrimenti un
 *   aggiustamento di due secondi diventerebbe quaranta passi di annulla.
 *
 * · **Si esce con Esc, o cliccando fuori.** Una modalità in cui si entra e non
 *   si capisce come uscire è peggio della funzione che non c'è.
 */
export const attachFramePan = (
  canvas: fabric.Canvas,
  save: (skip?: boolean) => void,
): (() => void) => {
  let frame: FrameObject | null = null;
  let dragging = false;
  let last: { x: number; y: number } | null = null;
  let mosso = false;
  /** Com'erano i blocchi prima di entrare: si rimettono com'erano, non a falso. */
  let prima: { movementX?: boolean; movementY?: boolean } | null = null;

  const exit = (salva: boolean) => {
    if (frame && prima) {
      frame.set({
        lockMovementX: prima.movementX,
        lockMovementY: prima.movementY,
      });
    }
    if (salva && mosso) save();
    frame = null;
    prima = null;
    dragging = false;
    last = null;
    mosso = false;
    canvas.requestRenderAll();
  };

  const onDblClick = (event: fabric.IEvent) => {
    const target = event.target as FrameObject | undefined;
    if (!target || !isPictureFrame(target) || !target.frameImageSrc) return;

    if (frame === target) return;
    exit(true);
    frame = target;
    prima = { movementX: target.lockMovementX, movementY: target.lockMovementY };
    target.set({ lockMovementX: true, lockMovementY: true });
    canvas.setActiveObject(target);
    canvas.requestRenderAll();
  };

  const onDown = (event: fabric.IEvent) => {
    if (!frame) return;
    // Clic fuori dalla cornice: si esce. È l'uscita che si prova per prima.
    if (event.target !== frame) {
      exit(true);
      return;
    }
    dragging = true;
    last = canvas.getPointer(event.e as MouseEvent);
  };

  const onMove = (event: fabric.IEvent) => {
    if (!frame || !dragging || !last || !frame.frameImageSize) return;
    const point = canvas.getPointer(event.e as MouseEvent);
    const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
    frame.framePlacement = panPlacement(
      box,
      frame.frameImageSize,
      frame.framePlacement ?? DEFAULT_PLACEMENT,
      point.x - last.x,
      point.y - last.y,
    );
    last = point;
    mosso = true;
    repaint(canvas, frame);
  };

  const onUp = () => {
    if (!frame || !dragging) return;
    dragging = false;
    last = null;
    if (mosso) {
      // Un trascinamento = un annulla. Il ridisegno è già partito a ogni
      // movimento; qui si fissa soltanto il risultato.
      save();
      mosso = false;
    }
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") exit(true);
  };

  canvas.on("mouse:dblclick", onDblClick);
  canvas.on("mouse:down", onDown);
  canvas.on("mouse:move", onMove);
  canvas.on("mouse:up", onUp);
  window.addEventListener("keydown", onKey);

  return () => {
    exit(false);
    canvas.off("mouse:dblclick", onDblClick);
    canvas.off("mouse:down", onDown);
    canvas.off("mouse:move", onMove);
    canvas.off("mouse:up", onUp);
    window.removeEventListener("keydown", onKey);
  };
};

export const createFrameTools = ({
  canvas,
  save,
  isLocked,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  isLocked: (object: fabric.Object) => boolean;
}) => {
  const activeFrame = (): FrameObject | null => {
    const object = canvas.getActiveObject();
    return isPictureFrame(object) ? (object as FrameObject) : null;
  };

  return {
    isPictureFrame,

    /**
     * Un contenitore vuoto, della forma richiesta.
     *
     * Nasce grande abbastanza da essere afferrabile subito: un rettangolo di
     * dodici pixel sarebbe formalmente corretto e praticamente inutile.
     */
    addEmptyFrame: (
      kind: "rect" | "rounded" | "circle" = "rect",
      size = 420,
    ): fabric.Object => {
      const common = {
        left: 120,
        top: 120,
        // VOCE 187: il fondo chiaro del segnaposto, subito; il pittogramma
        // (sole e collina) arriva un istante dopo, quando l'SVG e' caricato.
        fill: SEGNAPOSTO_SFONDO,
        strokeWidth: 0,
        name: "picture-frame",
      };
      const object =
        kind === "circle"
          ? // Ellisse e non cerchio (20/8, misurato): un cerchio ha UN raggio,
            // e con la maniglia laterale il rilascio lo riportava tondo --
            // durante il gesto 137x229, dopo il rilascio 137x137: 92 px
            // ripresi da soli. L'ellisse ha rx e ry, uno per maniglia.
            new fabric.Ellipse({ ...common, rx: size / 2, ry: size / 2 })
          : new fabric.Rect({
              ...common,
              width: size,
              height: Math.round(size * 0.75),
              rx: kind === "rounded" ? 24 : 0,
              ry: kind === "rounded" ? 24 : 0,
            });
      mettiSegnapostoFoto(object, () => canvas.requestRenderAll(), {
  titolo: t("frame.dropTitle"),
  sotto: t("frame.dropSub"),
  clicca: t("frame.dropClick"),
});
      Object.assign(object, {
        isFrame: true,
        frameId: `empty-${kind}`,
        framePlacement: { ...DEFAULT_PLACEMENT },
      });
      canvas.add(object);
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      save();
      return object;
    },

    /**
     * Mette una foto nella cornice indicata (o in quella selezionata).
     *
     * ⚠️ TORNA UNA PROMESSA, E `true` VUOL DIRE «LA FOTO E' DENTRO» (voce 95).
     * Prima tornava `boolean` **subito dopo aver messo in coda** il
     * caricamento: `true` significava «c'è una cornice e ho cominciato», ma il
     * tipo diceva `boolean` e i due chiamanti lo leggevano come «fatto». Un
     * caricamento fallito faceva un `return` nudo dentro il callback — niente
     * disegno, niente salvataggio, nessun messaggio — e la cornice restava
     * vuota in silenzio. È lo stesso difetto chiuso su `addImage`, sulla
     * seconda strada con cui una foto entra nel documento.
     *
     * `false` = non è entrata, e i motivi sono tre: non c'è una cornice
     * porta-foto, il caricamento è fallito, oppure la foto non ha misure
     * utilizzabili. Non rifiuta mai: chi non l'aspetta non deve produrre
     * rifiuti non gestiti.
     *
     * Sostituisce la versione che stava dentro `use-editor.ts`: faceva gli
     * stessi conti ma non salvava dove la foto era finita, quindi al primo
     * ridimensionamento della cornice si stirava e al ricaricamento tornava
     * centrata.
     */
    // Voce 179: STESSO CONTRATTO DI addImage — Promise<fabric.Image | null>.
    // L'oggetto tornato e' il VALORE dell'immagine entrata, costruito
    // dall'elemento caricato: NON sta sul foglio (il disegno e' il pattern
    // della cornice) e serve a chi chiama per sapere che cosa e' entrato,
    // esattamente come il livello che addImage consegna. Null in ogni altro
    // caso: caricamento fallito, niente cornice, foto che non entra, disegno
    // rifiutato.
    fillFrameWithImage: (url: string, target?: fabric.Object): Promise<fabric.Image | null> =>
      new Promise<fabric.Image | null>((resolve) => {
        const frame = (target as FrameObject) ?? activeFrame();
        if (!frame || !isPictureFrame(frame)) return resolve(null);
        fabric.util.loadImage(
          url,
          (image: HTMLImageElement | null) => {
            const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
            const esito = fotoNellaCornice(image, box);
            if (!esito.entra || !image) return resolve(null);
            frame.framePlacement = esito.placement;
            // ⚠️ `frameImageSrc` DOPO il disegno: se `paint` rifiutasse, una
            // sorgente salvata su una cornice mai dipinta tornerebbe a
            // ricaricare la stessa foto rotta a ogni riapertura.
            if (!paint(frame, image)) return resolve(null);
            frame.frameImageSrc = url;
            canvas.requestRenderAll();
            save();
            resolve(new fabric.Image(image));
          },
          null,
          "anonymous",
        );
      }),

    /**
     * UNA foto lasciata su un GRUPPO di cornici (voce 169): la foto copre il
     * gruppo (cover fit, geometria pura `copreGruppo`) e ogni cornice riceve
     * la SUA porzione come pattern — lo stesso meccanismo della voce 61, con
     * la posa calcolata perché le finestre combacino.
     *
     * La foto è REFERENZIATA, non duplicata: `frameImageSrc` è la stessa
     * sorgente su tutte, la porzione è solo la posa del disegno.
     *
     * Un solo `save()` alla fine: l'annulla torna al gruppo vuoto in un
     * passo, non a metà del riempimento. Torna quante cornici hanno preso
     * la foto.
     */
    riempiGruppoCornici: (url: string, gruppo: fabric.Group): Promise<number> => {
      // Il riconoscimento resta qui (gratuito); il motore — caricare la foto,
      // chiedere la copertura alla geometria pura, posare le porzioni — è
      // peso da primo uso, non da apertura (voce 169, come la serie della 266).
      const cornici = (gruppo.getObjects?.() ?? []).filter(isPictureFrame);
      if (!cornici.length) return Promise.resolve(0);
      return import(
        "@/features/editor/utils/gruppo-cornici-riempimento"
      ).then((m) =>
        m.riempiGruppoCornici({
          canvas,
          save,
          cornici: cornici as FrameObject[],
          gruppo,
          url,
          paint,
        }),
      );
    },

    /**
     * VOCE 302, tranche 1 (incarico 240): una forma chiusa diventa cornice
     * porta-foto a tutti gli effetti. Rifiuta immagini, testi, il clip del
     * foglio, gli oggetti bloccati e chi è già cornice. Un `polygon` si
     * converte in `fabric.Path` (stesso posto, stessa veste, stesso indice
     * sulla tela); gli altri tipi promuovibili entrano com'è. Se il
     * riempimento porta già una foto — il meccanismo «Riempi con immagine» —
     * quella foto diventa la foto della cornice; altrimenti nasce il
     * segnaposto. `bakeFrameResize` incorpora la scala e ridipinge; `save`
     * una volta sola.
     */
    trasformaInCornice: (
      target?: fabric.Object,
      opzioni?: { salva?: boolean },
    ): fabric.Object | null => {
      const salvaQui = opzioni?.salva ?? true;
      const obj = (target ?? canvas.getActiveObject()) as FrameObject | undefined;
      if (!obj) return null;
      const tipo = String(
        (obj as unknown as { type?: string }).type ?? obj.get("type") ?? "",
      );
      let cornice: FrameObject = obj;

      // ── TRANCHE 3 (lettera 384): L'SVG CARICATO DALL'UTENTE ──
      // Un tracciato SINGOLO aperto (senza Z) è rifiutato con lo stesso
      // messaggio delle altre porte: null → il toast esistente lo dice.
      if (tipo === "path") {
        const comandi = (obj as fabric.Path).path as unknown as readonly (readonly (string | number)[])[];
        if (
          Array.isArray(comandi) &&
          !eChiusa(comandi.map((comando) => comando.join(" ")).join(" "))
        )
          return null;
      }

      // ── TRANCHE 3 (lettera 384): L'SVG CARICATO DALL'UTENTE ──
      // Un SVG caricato arriva come GRUPPO di tracciati figli. Si promuove
      // solo se TUTTI i figli sono tracciati puri e senza comandi d'arco
      // (testo, immagini e altre forme sono fuori portata: dichiarato, non
      // approssimato — eGruppoSvgPromuovibile lo decide). I comandi di ogni
      // figlio si trasformano con la SUA matrice composta e si uniscono in
      // un tracciato unico; se non è chiuso, il ritorno è null: il messaggio
      // resta quello che esiste già («Questa forma non è chiusa»).
      if (tipo === "group") {
        const figli =
          ((obj as unknown as { getObjects?: () => fabric.Object[] }).getObjects?.() ??
            []) as fabric.Path[];
        if (
          !eGruppoSvgPromuovibile(
            figli.map((f) => ({
              type: String(f.type ?? ""),
              path: (f as fabric.Path).path,
            })),
          )
        )
          return null;
        const d = unisciComandiSvg(
          figli.map((f) => ({
            comandi: (f as fabric.Path).path as unknown as readonly (readonly (string | number)[])[],
            matrice: f.calcTransformMatrix() as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
          })),
        );
        if (!eChiusa(d)) return null;
        const rettangolo = obj.getBoundingRect(true, true);
        const sostituto = new fabric.Path(d, {
          fill: ((figli[0] as fabric.Path).fill as string) || "#d9d4e3",
          originX: "left",
          originY: "top",
          selectable: obj.selectable,
          objectCaching: false,
        });
        // il tracciato naturale si mappa ESATTAMENTE sul rettangolo del
        // gruppo (larghezza e altezza per conto loro: le rotazioni dei
        // gruppi annidati gonfiano l'uno e non l'altro)
        const naturale = sostituto.getBoundingRect(true, true);
        sostituto.set({
          scaleX: rettangolo.width / (naturale.width || 1),
          scaleY: rettangolo.height / (naturale.height || 1),
          left: rettangolo.left,
          top: rettangolo.top,
        });
        const indice = canvas.getObjects().indexOf(obj);
        canvas.remove(obj);
        canvas.insertAt(sostituto, indice, false);
        canvas.setActiveObject(sostituto);
        cornice = sostituto as FrameObject;
      } else if (!promuovibile(tipo)) {
        return null;
      }
      if (obj.name === "clip") return null;
      if (isPictureFrame(obj)) return null;
      if (isLocked(obj)) return null;

      if (tipo === "polygon") {
        // Fabric conserva i punti come {x, y}: si normalizzano a coppie
        const punti = (
          (obj as unknown as { points?: readonly ({ x: number; y: number } | [number, number])[] })
            .points ?? []
        ).map((p): [number, number] => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y]));
        if (punti.length < 3) return null;
        const sostituto = new fabric.Path(tracciatoDaPunti(punti), {
          fill: obj.fill,
          stroke: obj.stroke,
          strokeWidth: obj.strokeWidth,
          strokeDashArray: obj.strokeDashArray,
          opacity: obj.opacity,
          angle: obj.angle,
          originX: obj.originX,
          originY: obj.originY,
          left: obj.left,
          top: obj.top,
          selectable: obj.selectable,
        });
        // stesso indice sulla tela: il z-order della scena non cambia
        const indice = canvas.getObjects().indexOf(obj);
        canvas.remove(obj);
        canvas.insertAt(sostituto, indice, false);
        canvas.setActiveObject(sostituto);
        cornice = sostituto as FrameObject;
      }

      Object.assign(cornice, {
        isFrame: true,
        frameId: `forma-${
          (cornice as unknown as { catalogId?: string }).catalogId ?? tipo
        }`,
        framePlacement: { ...DEFAULT_PLACEMENT },
        name: "picture-frame",
      });

      // La foto del «Riempi con immagine» (meccanismo C) diventa la foto
      // della cornice: il pattern esposta la sua sorgente, e da lì in poi
      // la foto viene TAGLIATA, non tirata (il difetto di C, che resta C
      // per chi non promuove).
      const riempimento = cornice.fill as unknown;
      if (
        typeof riempimento === "object" &&
        riempimento !== null &&
        "source" in (riempimento as Record<string, unknown>)
      ) {
        const src = (riempimento as { source?: { src?: string } }).source?.src;
        if (typeof src === "string" && src) cornice.frameImageSrc = src;
      }

      bakeFrameResize(canvas, cornice);
      if (!cornice.frameImageSrc) {
        mettiSegnapostoFoto(cornice, () => canvas.requestRenderAll(), {
          titolo: t("frame.dropTitle"),
          sotto: t("frame.dropSub"),
          clicca: t("frame.dropClick"),
        });
      }
      canvas.setActiveObject(cornice);
      if (salvaQui) save();
      return cornice;
    },

    /** Sposta la foto DENTRO la cornice: il contenitore non si muove. */
    panFrameImage: (dx: number, dy: number): boolean => {
      const frame = activeFrame();
      if (!frame?.frameImageSrc || !frame.frameImageSize) return false;
      const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
      frame.framePlacement = panPlacement(
        box,
        frame.frameImageSize,
        frame.framePlacement ?? DEFAULT_PLACEMENT,
        dx,
        dy,
      );
      repaint(canvas, frame, save);
      return true;
    },

    /** Ingrandisce la foto dentro la cornice. 1 = coperta esatta. */
    zoomFrameImage: (factor: number): boolean => {
      const frame = activeFrame();
      if (!frame?.frameImageSrc || !frame.frameImageSize) return false;
      const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
      frame.framePlacement = zoomPlacement(
        box,
        frame.frameImageSize,
        frame.framePlacement ?? DEFAULT_PLACEMENT,
        factor,
      );
      repaint(canvas, frame, save);
      return true;
    },

    /** Il valore da mostrare nel cursore della cornice selezionata. */
    getFrameZoom: (): number => {
      const frame = activeFrame();
      if (!frame?.frameImageSize) return 1;
      return zoomOf(
        { width: frame.width ?? 1, height: frame.height ?? 1 },
        frame.frameImageSize,
        frame.framePlacement ?? DEFAULT_PLACEMENT,
      );
    },

    /**
     * L'identità della cornice selezionata.
     *
     * Serve al pannello per rimontare il cursore dell'ingrandimento quando si
     * passa a un'altra cornice: senza, resterebbe fermo sul valore di quella
     * di prima e mostrerebbe un numero che non è quello vero.
     */
    getFrameKey: (): string => activeFrame()?.objectId ?? "",

    /** C'è una cornice selezionata, e ha già una foto dentro? */
    getFrameState: (): { frame: boolean; photo: boolean } => {
      const frame = activeFrame();
      return { frame: Boolean(frame), photo: Boolean(frame?.frameImageSrc) };
    },

    /** Toglie la foto e lascia il contenitore: non cancella la cornice. */
    clearFrameImage: (): boolean => {
      const frame = activeFrame();
      if (!frame?.frameImageSrc) return false;
      frame.frameImageSrc = undefined;
      frame.frameImageSize = undefined;
      frame.framePlacement = { ...DEFAULT_PLACEMENT };
      // VOCE 187: senza foto torna il pittogramma, non il grigio piatto. Il
      // salvataggio aspetta il ridisegno, come per le foto: salvando prima,
      // nel progetto finirebbe il fill vecchio.
      mettiSegnapostoFoto(frame, () => {
        canvas.requestRenderAll();
        save();
      }, {
  titolo: t("frame.dropTitle"),
  sotto: t("frame.dropSub"),
  clicca: t("frame.dropClick"),
});
      return true;
    },

    bakeFrameResize: (target: fabric.Object | undefined): boolean =>
      bakeFrameResize(canvas, target),
  };
};

/**
 * Tutto quello che riguarda le cornici, da una porta sola.
 *
 * Il riempimento del collage stava già in `editor-frame-fill.ts` e ci resta:
 * qui si uniscono soltanto, perché `use-editor.ts` è al suo tetto di righe e
 * ogni attrezzo agganciato direttamente gliene costa due. Il prossimo pezzo
 * sulle cornici va aggiunto qui, non là.
 */
/**
 * Cornici MASCHERANTI (#61): la maschera si applica alle immagini selezionate.
 * Stavano agganciate a mano in `use-editor.ts` e sono scese qui il 17/8, quando
 * la voce #139 ha portato il file grande a due righe sopra il suo tetto: il
 * tetto non si alza, si paga il posto. Nessun comportamento è cambiato —
 * `getImageFrame` continua a leggere la PRIMA delle selezionate, non l'oggetto
 * attivo del canvas, che nelle selezioni multiple non è la stessa cosa.
 */
const createMaskFrameTools = ({
  canvas,
  save,
  selectedObjects,
  isLocked,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  selectedObjects: fabric.Object[];
  isLocked: (object: fabric.Object) => boolean;
}) => ({
  setImageFrame: (name: FrameName) => {
    canvas.getActiveObjects().forEach((o) => {
      if (o.type === "image" && !isLocked(o)) {
        applyFrame(o as fabric.Image, name);
      }
    });
    canvas.requestRenderAll();
    save();
  },
  getImageFrame: () => getFrameName(selectedObjects[0]),
});

export const createAllFrameTools = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  selectedObjects: fabric.Object[];
  isLocked: (object: fabric.Object) => boolean;
}) => ({
  ...createFrameFillTools(opts),
  ...createFrameTools(opts),
  ...createMaskFrameTools(opts),
});
