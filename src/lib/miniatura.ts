// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA PUÒ ESSERE UNA MINIATURA — UN POSTO SOLO (voce 193, 20/8).
//
// ── LA CATENA CHE QUESTO FILE CHIUDE ──
// Seguita nel codice il 20/8, passo per passo:
//
//   1. `PATCH /api/projects/:id` validava con `projectsInsertSchema`, dove
//      `thumbnailUrl` è **una stringa qualunque**: nessun controllo di formato.
//      Chi salva un progetto poteva scriverci dentro quello che voleva.
//   2. La rotta admin che pubblica il template controllava **una cosa sola**:
//      che la miniatura non fosse vuota. Poi accendeva `isTemplate`.
//   3. Da lì in poi quella miniatura la serve `www.immaginia.com`, a tutti.
//
// L'unica cosa che interrompeva la catena era il controllo in **lettura**
// (`/api/img/template/:id`), che accetta solo `png|jpeg|webp|gif` in base64 —
// lo stesso controllo che oggi fa apparire 28 miniature rotte (voce 191).
// Cioè: quel 422 era insieme un difetto e una difesa, e la difesa era **una
// porta sola**.
//
// ── PERCHÉ UN SVG NON PUÒ ENTRARE ──
// Un JPEG è un elenco di puntini. Un SVG è un foglio di istruzioni che il
// browser **esegue**, e può contenere uno `<script>`. Servito dal nostro
// dominio avrebbe i diritti del nostro dominio: i cookie di chi è connesso e
// le nostre API. È il terreno della voce 54 («pagine ingannevoli»).
//
// ── LE DUE REGOLE, E PERCHÉ SONO DIVERSE ──
// **In SALVATAGGIO si scarta il campo, non si rifiuta il lavoro.** È la stessa
// scelta già presa il 18/7 per le dimensioni assurde: «il campo malato viene
// semplicemente ignorato, il resto passa». Far fallire un salvataggio per una
// miniatura vorrebbe dire **perdere il disegno di una persona** per colpa di
// un'anteprima, e nessuna anteprima vale il lavoro di qualcuno.
// **In PUBBLICAZIONE si rifiuta e si dice perché.** Lì è un gesto esplicito di
// un amministratore, non un salvataggio automatico: un rifiuto con il motivo è
// un'informazione, non una perdita.
// ─────────────────────────────────────────────────────────────────────────────

/** Perché una miniatura non è accettabile. Serve al messaggio, non solo al no. */
export type MotivoMiniatura =
  | "vuota"
  | "formato-non-ammesso"
  | "non-base64"
  | "troppo-grande"
  | "indirizzo-non-ammesso";

export type EsitoMiniatura =
  | { ok: true }
  | { ok: false; motivo: MotivoMiniatura };

/**
 * Il tetto è in CARATTERI base64, non in byte, perché è la stessa unità con cui
 * lo misura chi legge (`/api/img/template/:id`): due tetti in unità diverse
 * sarebbero due tetti diversi. 4.000.000 di caratteri ≈ 3 MB di immagine.
 */
export const TETTO_BASE64 = 4_000_000;

/** I formati che una miniatura può avere. Niente SVG: vedi il commento in cima. */
const FORMATI = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;

/**
 * Dice se un valore può finire in `thumbnailUrl`. Funzione **pura**: si prova
 * senza un database e senza un browser, ed è il motivo per cui esiste da sola.
 */
export const miniaturaAccettabile = (valore: unknown): EsitoMiniatura => {
  if (typeof valore !== "string" || !valore.trim()) {
    return { ok: false, motivo: "vuota" };
  }
  const v = valore.trim();

  // Un indirizzo nostro (la miniatura spostata su storage) o un https esterno.
  if (v.startsWith("/")) {
    // ⚠️ `//` non è un percorso nostro: è un indirizzo senza schema, e porta
    // fuori. Sembra interno e non lo è — esattamente il tipo di scambio che
    // questo file esiste per impedire.
    return v.startsWith("//")
      ? { ok: false, motivo: "indirizzo-non-ammesso" }
      : { ok: true };
  }
  if (/^https:\/\//i.test(v)) return { ok: true };
  if (/^https?:\/\//i.test(v)) {
    // http in chiaro: no. Una miniatura in chiaro dentro una pagina sicura
    // viene bloccata dal browser, quindi sarebbe comunque un'immagine morta.
    return { ok: false, motivo: "indirizzo-non-ammesso" };
  }

  if (!v.startsWith("data:")) return { ok: false, motivo: "formato-non-ammesso" };

  const m = v.match(FORMATI);
  if (!m) {
    // Si distingue il «formato sbagliato» dal «non è base64» perché sono due
    // difetti diversi e chi legge il messaggio deve sapere quale dei due ha.
    return /^data:image\/(png|jpeg|webp)[;,]/i.test(v)
      ? { ok: false, motivo: "non-base64" }
      : { ok: false, motivo: "formato-non-ammesso" };
  }
  if (m[2].length > TETTO_BASE64) return { ok: false, motivo: "troppo-grande" };
  return { ok: true };
};

// ── LA LETTURA, NELLO STESSO POSTO (voci 191/228, 26/8) ──────────────────────
// Le due strade che SERVONO una miniatura (`/api/img/template/:id` e
// `/template-previews/:id`) portavano ciascuna una copia scritta a mano di
// questa regola: due copie che si tenevano allineate a mano, ed erano le
// ultime due — la scrittura era già stata unificata qui sopra il 20/8.
// Da oggi leggono entrambe da qui.
//
// La lettura NON è la scrittura, e la differenza è dichiarata invece che
// nascosta: in lettura si tollera anche il GIF (righe storiche: la scrittura
// non lo accetta più, ma rifiutarlo in lettura spegnerebbe miniature che oggi
// funzionano). Ciò che NON cambia è il punto di sicurezza: mai SVG servito
// dal nostro dominio — un SVG è un foglio di istruzioni che il browser
// esegue, non un elenco di puntini (vedi il commento in cima al file).
const FORMATI_LETTURA = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

export type MiniaturaServita =
  | { esito: "redirect"; url: string }
  | { esito: "inline"; contentType: string; base64: string }
  | { esito: "invalida" };

/**
 * Che cosa farne di un `thumbnailUrl` letto dal database. Pura come la
 * gemella di scrittura: si prova senza database e senza browser.
 *
 * ⚠️ `//host/x` NON è un redirect: è un indirizzo senza schema e porta fuori
 * dal nostro dominio. Le vecchie copie lo lasciavano passare come «percorso»;
 * la regola di scrittura l'ha sempre rifiutato, e ora lettura e scrittura
 * dicono la stessa cosa.
 */
export const interpretaMiniaturaServita = (valore: string): MiniaturaServita => {
  const v = valore.trim();
  if (!v) return { esito: "invalida" };
  if (/^https?:\/\//i.test(v)) return { esito: "redirect", url: v };
  if (v.startsWith("/") && !v.startsWith("//")) return { esito: "redirect", url: v };
  const m = v.match(FORMATI_LETTURA);
  if (!m || m[2].length > TETTO_BASE64) return { esito: "invalida" };
  return { esito: "inline", contentType: m[1], base64: m[2] };
};

/** Il motivo, detto a una persona e non a un programma. */
export const spiegaMiniatura = (motivo: MotivoMiniatura): string =>
  ({
    vuota: "la miniatura è vuota",
    "formato-non-ammesso":
      "la miniatura deve essere PNG, JPEG o WebP: gli SVG non sono ammessi",
    "non-base64": "la miniatura è nel formato giusto ma non è codificata in base64",
    "troppo-grande": "la miniatura supera il limite di 3 MB",
    "indirizzo-non-ammesso":
      "l'indirizzo della miniatura deve essere https, oppure un percorso nostro",
  })[motivo];
