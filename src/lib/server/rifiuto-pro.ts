// ─────────────────────────────────────────────────────────────────────────────
// IL RIFIUTO DEL SERVER PER GLI OGGETTI PRO (voce 293 — incarico 159, 128-bis
// SENZA migrazione: la bandierina `immaginiaPro` è già nel json salvato, 114).
//
// Il browser blocca move/resize/ruota/testo/cancellazione sugli oggetti Pro
// (`applicaVincoliPro`, elementi-pro.ts — tranche 0). Ma il salvataggio è una
// PATCH che accetta il json: chi aggira il browser (strumenti sviluppatore o
// una richiesta a mano) salva un oggetto Pro spostato, modificato o cancellato.
// Qui il server confronta il json che ARRIVA con quello SALVATO e rifiuta.
//
// ── COSA È UNA VIOLAZIONE ── un oggetto Pro presente nel salvato e (a) sparito
// nell'arrivo → «rimosso»; (b) cambiato in una delle proprietà che i vincoli
// del browser bloccano — la lista è COPIATA da `applicaVincoliPro` (114):
// movimento (left/top), scala (scaleX/scaleY), rotazione (angle) e il testo
// (editable=false) — → «modificato». Gli oggetti Pro NUOVI nell'arrivo sono
// leciti: applicare un template Pro è lecito per chiunque — è modificarlo che
// non lo è. Il riempimento NON è nella lista dei vincoli tranche 0.
//
// ── LA CHIAVE ── `objectId`, l'identità stabile che serialization-keys porta
// in ogni oggetto («assegnata automaticamente anche ai vecchi progetti al
// primo caricamento»). Per un progetto mai riaperto da quella cura fa da
// chiave l'impronta deterministica type+left+top+width+height+text della
// lettera: due oggetti diversi con la stessa impronta si scambiano per uno —
// è il difetto massimo accettato e dichiarato.
//
// ── ZERO COSTO PER CHI PUÒ USARE IL PRO ── il confronto parte solo se
// `puoUsareIlPro` ha detto no (la chiamata sta nella rotta, prima della
// lettura del json salvato).
// ─────────────────────────────────────────────────────────────────────────────
import { CHIAVE_PRO } from "@/features/editor/utils/elementi-pro";

type OggettoJson = Record<string, unknown>;

export type ViolazionePro = { id: string; tipo: "rimosso" | "modificato" };

/** Le proprietà che i vincoli del BROWSER bloccano su un oggetto Pro: la
 * lista è copiata da `applicaVincoliPro` (114) — lockMovementX/Y → left/top,
 * lockScalingX/Y → scaleX/scaleY, lockRotation → angle, editable=false → il
 * contenuto del testo. Il riempimento NON è tra i vincoli tranche 0. */
const PROPRIETA_BLOCCATE = ["left", "top", "scaleX", "scaleY", "angle", "text"] as const;

const ePro = (o: OggettoJson): boolean => o[CHIAVE_PRO] === true;

/** L'identità stabile: `objectId`; in mancanza (progetto mai riaperto dal
 * 114), l'impronta deterministica della lettera. */
const chiaveDi = (o: OggettoJson): string => {
  const id = o.objectId;
  if (typeof id === "string" && id) return `id:${id}`;
  return `impronta:${[o.type, o.left, o.top, o.width, o.height, o.text]
    .map((v) => (v === undefined ? "~" : String(v)))
    .join("|")}`;
};

/** Raccoglie gli oggetti Pro del documento: radice e pagine multi-pagina
 * (#35), le stesse superfici che passa `applicaVincoliPro`. */
const raccogliPro = (documento: unknown): Map<string, OggettoJson> => {
  const dentro = new Map<string, OggettoJson>();
  const passa = (lista: unknown): void => {
    if (!Array.isArray(lista)) return;
    for (const voce of lista) {
      if (!voce || typeof voce !== "object") continue;
      const o = voce as OggettoJson;
      if (ePro(o)) dentro.set(chiaveDi(o), o);
    }
  };
  if (!documento || typeof documento !== "object") return dentro;
  const doc = documento as { objects?: unknown; pages?: unknown };
  passa(doc.objects);
  if (Array.isArray(doc.pages)) {
    for (const pagina of doc.pages) passa((pagina as { objects?: unknown })?.objects);
  }
  return dentro;
};

export const oggettiPro = (json: string): Map<string, OggettoJson> => {
  try {
    return raccogliPro(JSON.parse(json));
  } catch {
    // json marcio: mappa vuota — il carica lo rifiuterà da sé (114)
    return dentro_vuota();
  }
};

const dentro_vuota = (): Map<string, OggettoJson> => new Map();

/** Le violazioni del muro: un oggetto Pro del salvato che nell'arrivo è
 * sparito («rimosso») o è cambiato in una proprietà bloccata («modificato»).
 * Un json che non si riesce a leggere non produce violazioni — qui non si
 * finge un confronto che non c'è. */
export const violazioniPro = (jsonSalvato: string, jsonInArrivo: string): ViolazionePro[] => {
  // Se UNO dei due json non si riesce a leggere, il confronto non c'è: qui non
  // si finge né il verde (una violazione fantasma) né il rosso (rimosso finto).
  let documentoSalvato: unknown;
  let documentoArrivo: unknown;
  try {
    documentoSalvato = JSON.parse(jsonSalvato);
    documentoArrivo = JSON.parse(jsonInArrivo);
  } catch {
    return [];
  }
  const salvati = raccogliPro(documentoSalvato);
  const arrivati = raccogliPro(documentoArrivo);
  const violazioni: ViolazionePro[] = [];
  for (const [chiave, oggetto] of salvati) {
    const nuovo = arrivati.get(chiave);
    if (!nuovo) {
      violazioni.push({ id: chiave, tipo: "rimosso" });
      continue;
    }
    for (const proprieta of PROPRIETA_BLOCCATE) {
      if (oggetto[proprieta] !== nuovo[proprieta]) {
        violazioni.push({ id: chiave, tipo: "modificato" });
        break;
      }
    }
  }
  return violazioni;
};
