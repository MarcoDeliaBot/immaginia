// ─────────────────────────────────────────────────────────────────────────────
// GLI ELEMENTI PRO RESTANO PRO — TRANCHE 0 (voce 293, incarico 114).
//
// Un oggetto nato dall'applicazione di un template Pro porta la bandierina
// `immaginiaPro`. Chi non ha `puoAprire` (proprietario free, ospite) lo vede
// ma non lo muove, non lo ridimensiona, non lo ruota, non lo modifica, non lo
// cancella. Chi può usare il Pro non nota nulla.
//
// ⚠️ TRANCHE 0 = SOLO CONTENUTI NUOVI, ZERO MIGRAZIONI: gli oggetti salvati
// prima della bandierina restano com'erano (modificabili). E ⚠️ IL VINCOLO È
// NEL BROWSER: chi manda un JSON manipolato può togliere la bandierina — il
// rifiuto server-side arriva con la tranche 1 (incarico 128) e qui non si finge.
// ─────────────────────────────────────────────────────────────────────────────

export const CHIAVE_PRO = "immaginiaPro";

type OggettoJson = Record<string, unknown>;

/** Applica i vincoli agli oggetti Pro dentro il JSON del documento
 *  (radice e pagine multi-pagina #35). Pura: si prova senza canvas. */
export const applicaVincoliPro = (
  json: string,
  puoAprire: boolean,
  daTemplatePro: boolean,
): string => {
  try {
    const doc = JSON.parse(json) as {
      objects?: OggettoJson[];
      pages?: { objects?: OggettoJson[] }[];
    };
    let toccati = false;
    const passa = (lista: OggettoJson[] | undefined): void => {
      if (!Array.isArray(lista)) return;
      for (const o of lista) {
        if (daTemplatePro) o[CHIAVE_PRO] = true;
        if (o[CHIAVE_PRO] === true && !puoAprire) {
          o.lockMovementX = true;
          o.lockMovementY = true;
          o.lockScalingX = true;
          o.lockScalingY = true;
          o.lockRotation = true;
          o.editable = false;
          o.hasControls = false;
          toccati = true;
        }
      }
    };
    passa(doc.objects);
    if (Array.isArray(doc.pages)) {
      for (const pagina of doc.pages) passa(pagina?.objects);
    }
    if (!toccati && !daTemplatePro) return json;
    return JSON.stringify(doc);
  } catch {
    return json; // json marcio: passa com'è, il carica lo rifiuterà da sé
  }
};

/** Il Canc (e ogni cancellazione) passa solo se il Pro lo permette. */
export const cancellazioneConsentita = (
  o: { immaginiaPro?: boolean },
  puoAprire: boolean,
): boolean => puoAprire || o.immaginiaPro !== true;
