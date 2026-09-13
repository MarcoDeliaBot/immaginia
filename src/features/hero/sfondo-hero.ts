// ─────────────────────────────────────────────────────────────────────────────
// LO SFONDO DELL'HERO LO FA L'AI, I TESTI RESTANO OGGETTI
// (voce 12, tranche 1 — incarico 232).
//
// La regola della voce 12 è netta: «titolo, sottotitolo, pulsante e logo non
// si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare».
// Quindi il generatore produce SOLO lo sfondo — il divieto di scritte viaggia
// nel prompt — e i testi restano Textbox sul foglio.
//
// Puro e senza import: si prova senza canvas, senza rete e senza AI
// (tests/sfondo-hero-232.test.ts).
// ─────────────────────────────────────────────────────────────────────────────

/** Il divieto che viaggia in OGNI richiesta: stesso idioma della copertina
 *  deck («No text, no letters», ai-sidebar). In inglese perché i generatori
 *  rispondono meglio, e nessuno lo vede mai: non è copy, è un vincolo. */
export const SUFFISSO_SOLO_SFONDO =
  "Background only. No text, no letters, no words, no logos, no watermark, no UI.";

/** Il prompt per il generatore: il tema di chi scrive + il divieto. Un punto
 *  finale del tema non si duplica («scena.. Background» è il modo più rapido
 *  di dire alla macchina che non sei un essere umano). */
export const promptSfondo = (tema: string): string => {
  const base = tema.trim().replace(/\.$/, "");
  return base ? `${base}. ${SUFFISSO_SOLO_SFONDO}` : SUFFISSO_SOLO_SFONDO;
};

/** Ciò che `trovaSfondo` deve leggere: basta a un JSON di template e a un
 *  oggetto Fabric live, senza importare fabric qui. */
export type OggettoHero = {
  name?: string;
  type?: string;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
};

/** Il fondo dell'hero è il RETTANGOLO pieno largo e alto quanto il foglio
 *  (nei tre modelli della voce 15 è l'oggetto 1: `hero-lancio.json:43-51`).
 *  Torna il suo INDICE, o `null` se non c'è: senza fondo il bottone è
 *  disabilitato — nessuna magia su fogli qualsiasi (decisione D2). ⚠️ Il clip
 *  del foglio è un rect grande quanto il foglio: si salta SEMPRE, o la cura
 *  cancellerebbe il foglio stesso. */
export const trovaSfondo = (
  oggetti: readonly OggettoHero[],
  foglio: { width: number; height: number },
): number | null => {
  for (let i = 0; i < oggetti.length; i += 1) {
    const o = oggetti[i];
    if (o.name === "clip") continue;
    if (o.type !== "rect") continue;
    const larghezza = (o.width ?? 0) * (o.scaleX ?? 1);
    const altezza = (o.height ?? 0) * (o.scaleY ?? 1);
    if (larghezza >= foglio.width - 1 && altezza >= foglio.height - 1) {
      return i;
    }
  }
  return null;
};

// ── VOCE 12, incarico 280 — L'IMMAGINE DELL'HERO, PRONTA PER I LIVELLI. ──
// `sostituisciSfondo` posa l'immagine dell'hero UN PASSO sopra il clip
// (indice 1): è la prima `image` dal fondo dello stack. Il pannello Livelli
// Magici la sa scomporre (SAM 2 + FLUX Fill con un solo Annulla): manca solo
// trovarla e selezionarla — questo è il raccordo.
export const immagineHero = (
  oggetti: readonly { type?: string }[],
): { indice: number } | null => {
  const indice = oggetti.findIndex((o) => o.type === "image");
  return indice === -1 ? null : { indice };
};
