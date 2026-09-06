import { fabric } from "fabric";

type Campi = Record<string, unknown>;
type TestoVivo = fabric.Object & {
  isEditing?: boolean;
  _savedProps?: Campi;
};

const eTestoEditabile = (o: Campi) => o.type === "textbox" || o.type === "i-text";

// Fabric spegne questi campi durante enterEditing e li ripristina all'uscita.
// Sono stato dell'interazione, non una modifica del documento da sincronizzare.
const CAMPI_TEMPORANEI = [
  "selectable", "hasControls", "lockMovementX", "lockMovementY", "hoverCursor", "borderColor",
] as const;

/** Recupero conservativo della firma osservata sul testo «pippo» (6/9).
 * Solo testi autonomi editabili, senza vincoli o ruoli speciali. I figli dei
 * gruppi e i clipPath non passano da qui durante il caricamento del documento.
 */
export const recuperaInterazioneTesto = <T extends Campi>(o: T): T => {
  if (!eTestoEditabile(o) || o.editable !== true ||
      o.selectable !== false || o.hasControls !== false ||
      o.locked || o.immaginiaPro || o.isPageBackground || o.isWatermark ||
      o.excludeFromExport || o.evented === false || o.name || o.connector || o.attachedTo) return o;
  return { ...o, selectable: true, hasControls: true };
};

/** Normalizza una fotografia remota, lasciando intatta l'interazione live. */
export const campiInterazioneRemoti = (oggetto: fabric.Object, campi: Campi): Campi => {
  const copia = { ...campi };
  if ((oggetto as TestoVivo).isEditing) {
    for (const campo of CAMPI_TEMPORANEI) delete copia[campo];
  }
  return copia;
};

let installata = false;

/** Il punto comune di toJSON, toObject e clone: niente mutazioni del testo
 * live, niente uscita forzata dall'editing. Anche i testi nei gruppi passano
 * dal serializzatore base, senza alterare la catena callSuper di Fabric.
 */
export const installaSerializzazioneTesto = (): void => {
  if (installata) return;
  installata = true;
  const originale = fabric.Object.prototype.toObject;
  fabric.Object.prototype.toObject = function (this: TestoVivo, proprieta?: string[]) {
    const json = originale.call(this, proprieta) as Campi;
    if (eTestoEditabile(this as unknown as Campi) && this.isEditing && this._savedProps) {
      for (const campo of CAMPI_TEMPORANEI) {
        // Mantiene lo stesso insieme di proprietà richiesto dal chiamante.
        if (campo in json && campo in this._savedProps) json[campo] = this._savedProps[campo];
      }
    }
    return json;
  };
};
