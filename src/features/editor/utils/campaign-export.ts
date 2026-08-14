// ─────────────────────────────────────────────────────────────────────────────
// CAMPAGNE MULTI-FORMATO (voce 1b, 29/7).
//
// ── IL PROBLEMA VERO ──
// Chi fa un volantino per un'attività non ne fa uno: ne fa lo stesso in quattro
// misure. Il post quadrato per la bacheca, la storia verticale, la copertina
// larga, il foglio A4 da stampare. Oggi la strada è: cambia formato, aspetta,
// scarica, cambia formato, aspetta, scarica... quattro volte, ricordandosi ogni
// volta di rimettere la misura di partenza. Chi si dimentica l'ultimo passaggio
// si ritrova il progetto salvato nella misura sbagliata.
//
// Qui si sceglie una volta e si scaricano tutti.
//
// ── LA COSA CHE NON PUÒ ANDARE STORTA ──
// Il disegno dell'utente DEVE tornare come prima. Questa funzione cambia la
// misura del foglio per ogni formato: se un errore a metà strada lasciasse il
// progetto in formato «storia», l'utente si troverebbe il lavoro deformato —
// un danno peggiore del non avere la funzione. Per questo il ripristino sta in
// un `finally`: vale anche se un export fallisce, anche se il browser rifiuta
// un download, anche se qualcosa lancia un'eccezione che non ho previsto.
//
// ── E PERCHÉ SI ASPETTA FRA UN FORMATO E L'ALTRO ──
// `changeSizeMagic` riposiziona gli oggetti e Fabric ridisegna al fotogramma
// successivo. Esportare subito produrrebbe l'immagine del formato PRECEDENTE
// con il nome di quello nuovo: file plausibili e sbagliati, il tipo di difetto
// che si scopre quando è già stato pubblicato.
// ─────────────────────────────────────────────────────────────────────────────
import type { Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";

export interface FormatoCampagna {
  /** Chiave breve, finisce nel nome del file. */
  k: string;
  w: number;
  h: number;
}

/** I formati che servono davvero a chi pubblica: gli stessi del cambio formato. */
export const FORMATI_CAMPAGNA: FormatoCampagna[] = [
  { k: "post", w: 1080, h: 1080 },
  { k: "story", w: 1080, h: 1920 },
  { k: "card", w: 1200, h: 628 },
  { k: "a4", w: 794, h: 1123 },
];

const respiro = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface EsitoCampagna {
  fatti: string[];
  falliti: string[];
  /** La misura di partenza è stata ripristinata? Se no, c'è un problema serio. */
  ripristinato: boolean;
}

/**
 * Esporta lo stesso disegno in più formati, poi rimette tutto com'era.
 *
 * `attesa` è iniettabile perché una prova non può permettersi di aspettare
 * mezzo secondo per formato — ma la logica che si verifica deve essere la
 * stessa che gira in produzione, non una copia semplificata.
 */
export const esportaCampagna = async (
  editor: Editor,
  formati: FormatoCampagna[] = FORMATI_CAMPAGNA,
  attesa = 450,
): Promise<EsitoCampagna> => {
  const esito: EsitoCampagna = { fatti: [], falliti: [], ripristinato: false };
  // ── ⚠️ SI FERMA ALL'INGRESSO, NON A META' (voce 105) ───────────────────
  // Lasciarla entrare avrebbe fatto due danni: il foglio veniva
  // ridimensionato cinque volte per produrre zero file, e ogni `savePng`
  // bloccato non solleva niente — quindi finiva in `fatti`, e la campagna
  // annunciava «quattro formati esportati» con la cartella vuota.
  if (bloccaInDemo("esporta")) return esito;
  const ws = editor.getWorkspace();
  const partenza = { width: ws?.width ?? 1080, height: ws?.height ?? 1080 };

  try {
    for (const f of formati) {
      try {
        editor.changeSizeMagic({ width: f.w, height: f.h });
        await respiro(attesa);
        await editor.savePng(`campagna-${f.k}`);
        esito.fatti.push(f.k);
      } catch {
        // Un formato che fallisce non ferma gli altri: chi ne ha chiesti
        // quattro preferisce tre file e un avviso a zero file.
        esito.falliti.push(f.k);
      }
    }
  } finally {
    editor.changeSizeMagic(partenza);
    await respiro(attesa);
    const dopo = editor.getWorkspace();
    esito.ripristinato =
      Math.round(dopo?.width ?? 0) === Math.round(partenza.width) &&
      Math.round(dopo?.height ?? 0) === Math.round(partenza.height);
  }

  return esito;
};
