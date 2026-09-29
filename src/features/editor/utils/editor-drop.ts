// ─────────────────────────────────────────────────────────────────────────────
// TRASCINARE UNA FOTO DENTRO UNA CELLA (16/8, segnalazione di Marco).
//
// Parole sue: «Se trascino un'immagine nel box (esempio collage fotografico)
// predisposto, non riesco a mettere l'immagine nel box.»
//
// ── CHE COSA MANCAVA DAVVERO ──
// Non un calcolo sbagliato: **nessuno raccoglieva il rilascio**. In tutto
// `src/` non esisteva un solo `drop` sull'area del foglio.
//
// ⚠️ E il rilascio ARRIVAVA. È la parte che va scritta, perché è l'opposto di
// quello che si immagina: Fabric aggancia di suo un `dragover` sul canvas
// superiore e ci chiama `preventDefault` (`fabric.js`, `_onDragOver`), quindi
// il browser emette l'evento `drop` regolarmente. Misurato il 16/8 con un
// trascinamento vero: `dragstart` 1, `drop` **1**, rilasci accettati
// dall'applicazione **0**, celle riempite 0/4. Il gesto non veniva rifiutato:
// veniva ignorato — che è il motivo per cui non lasciava traccia da nessuna
// parte, né un errore né un messaggio.
//
// ⚠️ E il pannello Cornici lo PROMETTEVA per iscritto — `collage.hint`, in
// italiano: «Una griglia di cornici: trascini una foto in ogni cella». Le due
// vie che funzionavano (clic su una foto del pannello Immagini con la cella
// selezionata, e «Riempi con più foto») non sono quelle che la pagina insegna.
//
// ── PERCHE' UN FILE A PARTE ──
// Qui c'è la decisione — che cosa è stato trascinato, dove va a finire — e si
// legge senza avere in testa le milleseicento righe di `editor.tsx`, che si
// tiene le due righe di aggancio e il compressore. La geometria del
// riempimento resta dov'era (`frame-fit.ts`), il disegno anche
// (`editor-frames.ts`): questo modulo non calcola e non dipinge, sceglie.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { Editor } from "@/features/editor/types";
// LETTERA 463: i predicati arrivano dalla parte leggera delle cornici — il
// trascinamento deve sapere SUBITO se l'oggetto è (o può diventare) una cornice.
import { isPictureFrame, promuovibile } from "@/features/editor/utils/cornici-leggero";
import { contaCornici } from "@/features/editor/utils/gruppo-cornici-geometria";

/** Che cosa è stato lasciato cadere: un file dal computer, o un indirizzo. */
export type SorgenteTrascinata =
  | { tipo: "file"; file: File }
  | { tipo: "url"; url: string };

/**
 * I tipi che, **durante il sorvolo**, dicono «qui sotto c'è un'immagine».
 *
 * ⚠️ Nel sorvolo non si può leggere il contenuto: `dataTransfer.files` è vuoto
 * e `getData` torna stringa vuota per scelta del browser (modalità protetta).
 * L'unica cosa leggibile è l'elenco dei tipi, e la decisione va presa lì —
 * perché è lì che si accetta o si rifiuta il rilascio.
 *
 * `text/plain` NON è nell'elenco, ed è voluto: lo porta con sé qualunque
 * trascinamento di testo, comprese le righe del pannello Livelli e le
 * miniature delle pagine. Accettarlo vorrebbe dire prendersi rilasci che non
 * sono immagini per poi non farci niente.
 */
const TIPI_DI_IMMAGINE = ["Files", "text/uri-list", "text/html"];

/** Vale la pena accettare questo rilascio? Si guarda solo l'elenco dei tipi. */
export const trascinaUnImmagine = (tipi: readonly string[] | undefined): boolean =>
  Array.from(tipi ?? []).some((tipo) => TIPI_DI_IMMAGINE.includes(tipo));

/**
 * Indirizzi che una foto può davvero avere. Un `file:///…` trascinato da certi
 * gestori di file non è caricabile dalla pagina: escluderlo qui evita di
 * promettere un inserimento che finirebbe in un errore muto.
 */
const INDIRIZZO_DI_IMMAGINE = /^(data:image\/|blob:|https?:\/\/)/i;

/** L'indirizzo dell'immagine dentro un trascinamento, se c'è. */
export const urlTrascinato = (dt: DataTransfer | null | undefined): string | null => {
  if (!dt) return null;
  // `text/uri-list` è una LISTA, e le righe che iniziano per `#` sono commenti:
  // prendere la stringa intera funzionerebbe finché qualcuno non trascina da un
  // programma che ne manda due.
  const riga = (dt.getData("text/uri-list") || "")
    .split(/\r?\n/)
    .map((r) => r.trim())
    .find((r) => r && !r.startsWith("#"));
  if (riga && INDIRIZZO_DI_IMMAGINE.test(riga)) return riga;
  // Alcune sorgenti (Canva & co., e le gallerie che avvolgono la foto in un
  // link) mandano SOLO `text/html` con dentro l'`<img>`. È la stessa lettura
  // che fa l'incolla in `editor.tsx`.
  const trovato = (dt.getData("text/html") || "").match(
    /<img[^>]+src=["']([^"']+)["']/i,
  )?.[1];
  return trovato && INDIRIZZO_DI_IMMAGINE.test(trovato) ? trovato : null;
};

/** Che cosa si è trascinato. `null` = niente che sappiamo mettere sul foglio. */
export const sorgenteTrascinata = (
  dt: DataTransfer | null | undefined,
): SorgenteTrascinata | null => {
  if (!dt) return null;
  const file = Array.from(dt.files ?? []).find((f) => f.type.startsWith("image/"));
  if (file) return { tipo: "file", file };
  const url = urlTrascinato(dt);
  return url ? { tipo: "url", url } : null;
};

/**
 * Legge un file e **non fallisce mai**: `null` vuol dire «non si è potuto
 * leggere», ed è un esito come un altro.
 *
 * Stessa forma di `leggiDataUrl` nel pannello Cornici, e per la stessa ragione
 * scritta lì (voce 95): senza `onerror`/`onabort` un file illeggibile lascia la
 * promessa aperta per sempre, e con lei lo stato «sto lavorando».
 */
export const leggiFileTrascinato = (file: File): Promise<string | null> =>
  new Promise((risolvi) => {
    const lettore = new FileReader();
    lettore.onload = () =>
      risolvi(typeof lettore.result === "string" ? lettore.result : null);
    lettore.onerror = () => risolvi(null);
    lettore.onabort = () => risolvi(null);
    lettore.readAsDataURL(file);
  });

/** La cella porta-foto sotto il punto del rilascio, se ce n'è una. */
export const cellaSotto = (
  canvas: fabric.Canvas,
  evento: Event,
): fabric.Object | null => {
  const bersaglio = canvas.findTarget(evento as unknown as Event, false);
  return isPictureFrame(bersaglio) ? (bersaglio as fabric.Object) : null;
};

/**
 * Il GRUPPO di cornici sotto il punto del rilascio, se c'è (voce 169).
 *
 * Fabric, su un oggetto raggruppato, consegna il GRUPPO e non la cella: il
 * drop di una foto su un collage raggruppato finiva sul foglio come immagine
 * libera, perché `isPictureFrame` su un gruppo risponde no. Qui si conta
 * quante cornici contiene — con la geometria pura della voce 169 — e basta
 * una per parlare di gruppo cornici.
 */
export const gruppoCorniciSotto = (
  canvas: fabric.Canvas,
  evento: Event,
): fabric.Group | null => {
  const bersaglio = canvas.findTarget(evento as unknown as Event, false) as
    | (fabric.Group & { getObjects?: () => unknown[] })
    | undefined;
  if (!bersaglio || bersaglio.type !== "group") return null;
  const figli: Array<{ isFrame?: boolean }> =
    (bersaglio.getObjects?.() ?? []) as Array<{ isFrame?: boolean }>;
  return contaCornici(figli) > 0 ? bersaglio : null;
};

/**
 * La FORMA chiusa sotto il punto del rilascio, se ce n'è una (voce 302,
 * tranche 2 — lettera 276): chi la lascia lì sopra vuole una cornice.
 * Stessi rifiuti di `trasformaInCornice`: immagini, testi, il clip del
 * foglio, chi è già cornice, le forme aperte.
 */
export const formaSotto = (
  canvas: fabric.Canvas,
  evento: Event,
): fabric.Object | null => {
  const bersaglio = canvas.findTarget(evento as unknown as Event, false);
  if (!bersaglio) return null;
  const tipo = String((bersaglio as unknown as { type?: string }).type ?? "");
  if (!promuovibile(tipo)) return null;
  if (isPictureFrame(bersaglio)) return null;
  const nome = String((bersaglio as unknown as { name?: string }).name ?? "");
  if (nome === "clip") return null;
  return bersaglio;
};

/** Com'è finita: dove si è provato a mettere la foto, e se è entrata. */
export interface EsitoDeposito {
  // Dal 18/8 l'inserimento puo' tornare l'oggetto creato (voce 114): la
  // veridicita' resta quella di prima — l'oggetto e' dentro, null non e'.
  entrata: boolean | object | null;
  // "gruppo" dal 31/8 (voce 169): il rilascio su un gruppo di cornici.
  // "forma" dal 13/9 (voce 302, lettera 276): la forma promossa a cornice.
  dove: "cella" | "gruppo" | "forma" | "foglio";
}

/**
 * Mette la foto trascinata dove è stata lasciata: **nella cella se il rilascio
 * è sopra una cella**, altrimenti sul foglio.
 *
 * ⚠️ `entrata` è veritiera SOLO a foto davvero dentro: dal 18/8 (voce
 * 179) entrambe le porte risolvono `fabric.Image | null`, e l'oggetto —
 * come il `true` di prima — significa entrata. È il contratto di
 * `addImage` e di `fillFrameWithImage` (voce 95), e chi chiama lo usa per
 * decidere se dire che non è andata.
 *
 * ⚠️ LA CELLA SI CERCA PRIMA DI QUALUNQUE ATTESA. Dopo un `await` l'evento di
 * rilascio è morto: `dataTransfer` viene svuotato dal browser e le coordinate
 * non si possono più chiedere. Cercarla dopo la lettura del file vorrebbe dire
 * cercarla su un evento che non c'è più — e la foto finirebbe sul foglio,
 * accanto alla cella in cui l'utente l'ha lasciata cadere.
 */
export const depositaTrascinata = async (
  editor: Editor,
  evento: Event,
  sorgente: SorgenteTrascinata,
  comprimi: (dataUrl: string) => Promise<string>,
): Promise<EsitoDeposito> => {
  const cella = cellaSotto(editor.canvas, evento);
  // Il gruppo cornici si cerca SOLO se sotto non c'è una cella singola:
  // il rilascio su una cornice libera resta il percorso della voce 61.
  const gruppo = cella ? null : gruppoCorniciSotto(editor.canvas, evento);
  // VOCE 302, tranche 2 (lettera 276): la FORMA si cerca PRIMA di ogni
  // attesa, come le altre — dopo un await l'evento è morto e le coordinate
  // con lui.
  const forma = cella || gruppo ? null : formaSotto(editor.canvas, evento);
  const dove = cella ? "cella" : gruppo ? "gruppo" : forma ? "forma" : "foglio";
  console.log("[276-debug] smistamento:", JSON.stringify({ cella: Boolean(cella), gruppo: Boolean(gruppo), forma: Boolean(forma), dove }));

  let url: string | null = null;
  if (sorgente.tipo === "url") {
    url = sorgente.url;
  } else {
    const letto = await leggiFileTrascinato(sorgente.file);
    // La foto da telefono può pesare dodici mega: nel documento ci entra
    // alleggerita, come già succede incollandola.
    url = letto ? await comprimi(letto) : null;
  }
  if (!url) return { entrata: false, dove };

  // ⚠️ Un ramo per riga, e l'esito LEGATO A UN NOME. Scritto come ternario —
  // `cella ? await fill… : await add…` — funzionava identico ma il censimento
  // della voce 95 (`tests/elaborazione-manifesto.test.ts`) lo dichiarava
  // scoperto, e faceva bene a essere severo: la regola che protegge è «l'esito
  // si aspetta prima di annunciare», e una regola che si può scrivere in un
  // modo che il controllo non riconosce è una regola che prima o poi passa.
  if (cella) {
    const entrata = await editor.fillFrameWithImage(url, cella);
    return { entrata, dove };
  }
  if (gruppo) {
    // Voce 169: la foto si RIPARTE per geometria — porzioni diverse della
    // stessa sorgente, referenziata non duplicata.
    const riempite = await editor.riempiGruppoCornici(url, gruppo);
    return { entrata: riempite > 0, dove };
  }
  if (forma) {
    // VOCE 302, tranche 2 (lettera 276): la forma si promuove a cornice e la
    // foto ci entra SUBITO. ⚠️ La promozione entra con `salva: false` e il
    // salvataggio lo fa il riempimento: UN GESTO = UN PASSO DI ANNULLA (D1).
    // Se la promozione è rifiutata (non dovrebbe: formaSotto ha già filtrato),
    // la foto va sul foglio come sempre.
    // LETTERA 463: l'azione aspetta il motore (scaricato al primo gesto) e
    // poi agisce. Il flusso era già promessa-based ( sopra e sotto):
    // il gesto cambia solo di un attimo di caricamento, il comportamento no.
    const cornice = await editor.trasformaInCornice(forma, { salva: false });
    console.log("[276-debug] cornice:", cornice ? "ok" : "null");
    if (!cornice) {
      const entrata = await editor.addImage(url);
      return { entrata, dove: "foglio" };
    }
    const entrata = await editor.fillFrameWithImage(url, cornice);
    return { entrata, dove };
  }
  const entrata = await editor.addImage(url);
  return { entrata, dove };
};
