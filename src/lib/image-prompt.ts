// ─────────────────────────────────────────────────────────────────────────────
// GENERATORE DI IMMAGINI — la parte che si può verificare (26/7).
//
// La generazione vera sta su un servizio esterno e non è riproducibile: lo
// stesso testo può dare due immagini diverse. Tutto ciò che *invece* è
// deterministico — come si costruisce il testo, quali proporzioni esistono,
// quando un testo è troppo povero per dare un risultato decente — vive qui, in
// un modulo puro con i suoi test.
//
// Una scelta che vale la pena spiegare: gli **stili non sono filtri**. Non
// esiste un pulsante «acquerello» che il modello capisce; esiste una frase in
// inglese che si aggiunge al testo. Lo scriviamo esplicitamente perché chi
// legge il codice fra sei mesi non vada a cercare un parametro che non c'è, e
// perché nell'interfaccia si possa dire la verità: lo stile è un suggerimento,
// non una garanzia.
// ─────────────────────────────────────────────────────────────────────────────

/** Le proporzioni offerte. I lati sono multipli di 16: FLUX li richiede. */
export const IMAGE_RATIOS = [
  { id: "quadrato", label: "Quadrato 1:1", width: 1024, height: 1024 },
  { id: "orizzontale", label: "Orizzontale 16:9", width: 1216, height: 688 },
  { id: "verticale", label: "Verticale 9:16", width: 688, height: 1216 },
  { id: "ritratto", label: "Ritratto 3:4", width: 896, height: 1184 },
  { id: "cartolina", label: "Cartolina 4:3", width: 1184, height: 896 },
] as const;

export type ImageRatioId = (typeof IMAGE_RATIOS)[number]["id"];

export const isImageRatio = (value: unknown): value is ImageRatioId =>
  IMAGE_RATIOS.some((ratio) => ratio.id === value);

/**
 * Il ritmo VERO della generazione (voce 96): quante richieste in quali minuti
 * l'enforcement della rotta applica. Sta qui — il modulo a zero import che
 * già leggono la pagina, il client e l'enforcement — perché il numero scritto
 * e il numero applicato non possano piu' divergere: e' la stessa costante.
 * (Prima della 96 la pagina diceva «8 al minuto» mentre il codice faceva 8
 * ogni quindici: una riga falsa su una pagina che vive di onestà.)
 */
export const RITMO_GENERAZIONE = { quante: 8, ogniMinuti: 15 } as const;

/** Le misure di una proporzione; il quadrato se l'id non si riconosce. */
export const ratioSize = (id: string) =>
  IMAGE_RATIOS.find((ratio) => ratio.id === id) ?? IMAGE_RATIOS[0];

/**
 * Gli stili. `hint` è in inglese perché il modello è stato addestrato lì: una
 * descrizione italiana funziona molto peggio, ed è una di quelle cose che
 * sembrano un difetto e invece sono il mestiere.
 */
export const IMAGE_STYLES = [
  { id: "nessuno", label: "Nessuno stile", hint: "" },
  { id: "foto", label: "Fotografia", hint: "photograph, natural light, sharp focus, 50mm" },
  { id: "illustrazione", label: "Illustrazione", hint: "flat vector illustration, clean shapes, bold colours" },
  { id: "acquerello", label: "Acquerello", hint: "watercolour painting, soft edges, paper texture" },
  { id: "3d", label: "Render 3D", hint: "3d render, soft studio lighting, subtle depth of field" },
  { id: "minimal", label: "Minimalista", hint: "minimalist, lots of negative space, two colours" },
  { id: "disegno", label: "Disegno a matita", hint: "pencil sketch, hatching, monochrome" },
] as const;

export type ImageStyleId = (typeof IMAGE_STYLES)[number]["id"];

export const isImageStyle = (value: unknown): value is ImageStyleId =>
  IMAGE_STYLES.some((style) => style.id === value);

/**
 * Il testo finale mandato al modello: descrizione dell'utente più il
 * suggerimento di stile, separati da una virgola.
 *
 * Lo stile si mette **in coda** e mai in testa: i modelli danno più peso a ciò
 * che viene prima, e il soggetto scelto dalla persona deve contare più di una
 * nostra preferenza estetica.
 */
export const buildImagePrompt = (prompt: string, styleId: string): string => {
  const base = prompt.trim().replace(/\s+/g, " ");
  const style = IMAGE_STYLES.find((entry) => entry.id === styleId);
  if (!style?.hint) return base;
  return base ? `${base}, ${style.hint}` : style.hint;
};

/**
 * Consigli su un testo, **prima** di spendere una generazione.
 *
 * Non bloccano niente: chi vuole provare con due parole deve poterlo fare. Ma
 * un testo povero dà quasi sempre un risultato deludente, e lasciar scoprire
 * la cosa dopo trenta secondi di attesa è il modo peggiore di insegnarlo.
 */
export const promptAdvice = (prompt: string): string[] => {
  const text = prompt.trim();
  const advice: string[] = [];
  const words = text ? text.split(/\s+/).length : 0;

  if (words > 0 && words < 4) {
    advice.push(
      "Descrizione molto breve: aggiungi il soggetto, dove si trova e con che luce.",
    );
  }
  if (text.length > 900) {
    advice.push(
      "Descrizione molto lunga: oltre un certo punto il modello ignora la coda. Tieni le cose importanti all'inizio.",
    );
  }
  if (/\b(testo|scritta|scritte|parola|logo)\b/i.test(text)) {
    advice.push(
      "Le scritte dentro le immagini generate escono quasi sempre sbagliate: conviene generarle senza testo e aggiungerlo dopo nell'editor.",
    );
  }
  return advice;
};

/** La descrizione è utilizzabile? Soglia bassa: si consiglia, non si vieta. */
export const canGenerate = (prompt: string): boolean =>
  prompt.trim().length >= 3;

/**
 * I limiti, scritti una volta sola e mostrati nell'interfaccia.
 *
 * Marco ha chiesto esplicitamente di dichiararli: un generatore gratuito che
 * finge di non avere code o quote fa credere a un guasto ogni volta che è
 * semplicemente occupato.
 */
export const IMAGE_LIMITS = [
  "Il servizio è gratuito e a quota condivisa: nelle ore di punta la generazione può richiedere qualche decina di secondi, o non riuscire e chiedere di riprovare.",
  `Massimo ${RITMO_GENERAZIONE.quante} immagini ogni ${RITMO_GENERAZIONE.ogniMinuti} minuti — un limite nostro, per non consumare la quota di tutti in pochi secondi.`,
  "Il modello è FLUX.1-schnell: veloce, ma «schnell» significa pochi passi di calcolo. Mani, volti piccoli e scritte restano il suo punto debole.",
  // ⚠️ RISCRITTA IL 7/8 (voce 58), e la vecchia diceva il falso a meta'.
  // Era: «Le immagini generate non vengono salvate sui nostri server: se chiudi
  // la pagina senza scaricarle, sono perse». Vero per tutti fino a ieri, e da
  // oggi vero solo per chi non ha il Pro. Una riga che sta in una sezione
  // intitolata «Che cosa aspettarsi, onestamente» e' l'ultimo posto dove
  // lasciare una mezza verita': chi paga leggerebbe che perde le sue immagini
  // proprio mentre il server gliele conserva, e smetterebbe di fidarsi anche
  // delle altre tre righe. Dice ENTRAMBI i casi, e nell'ordine giusto — prima
  // chi legge senza account, che e' la maggioranza.
  "Se non hai un abbonamento, le immagini generate non restano sui nostri server: chiudendo la pagina senza scaricarle, sono perse.",
  "Con il Pro le teniamo noi: ritrovi qui sotto le tue ultime 100 immagini, anche domani. Quando ne generi una nuova esce la più vecchia, e nessuna scade col tempo.",
] as const;
