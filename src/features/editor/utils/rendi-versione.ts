import { fabric } from "fabric";
import { FAMIGLIE_DI_SISTEMA } from "./famiglie-di-sistema";

// ─────────────────────────────────────────────────────────────────────────────
// DISEGNARE UNA PAGINA DI UNA VERSIONE SALVATA, SENZA APRIRE L'EDITOR (voce 41)
//
// ── PERCHE' NON BASTAVA `renderPageThumbnail` ──
// Quella fa miniature da 200 px per la striscia delle pagine, e va benissimo
// per quello: se un'immagine non arriva, lascia un riquadro vuoto e passa
// oltre. Qui il disegno E' la risposta — l'utente ci cerca dentro una
// differenza — quindi non basta ottenere un'immagine: bisogna anche sapere
// **quanto e' fedele**. Un carattere assente cambia larghezza alle righe, e
// una foto che non arriva lascia un buco: se non lo si dice, quel buco viene
// letto come «l'immagine e' stata tolta in questa versione», che e' falso e
// che e' esattamente il tipo di errore per cui si finisce a ripristinare per
// controllare.
//
// Quindi qui si disegna E si conta cosa manca. Chi mostra decide come dirlo.
//
// ── E PERCHE' STA IN UN MODULO A PARTE ──
// Perche' importa Fabric, che pesa. Chi lo usa lo carica con un `import()`
// solo quando l'utente apre davvero un confronto: la pagina della
// collaborazione — che di solito serve a copiare un link e basta — non paga
// niente. E' la stessa scelta gia' fatta per i pannelli dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

// Confine di caricamento DIFFERITO (voce 95): la reidratazione passa dal confine
// asincrono (strip dei filtri + revival non congelante) invece del `loadFromJSON`
// grezzo, raggiunto con import() a runtime — questo modulo e' gia' pigro, quindi
// il confine scende con lui e non entra nel budget d'apertura dell'editor.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

export interface RenderVersione {
  /** PNG come data URL. `""` quando non e' stato possibile disegnare. */
  url: string;
  /** Misura del foglio, nelle unita' del progetto: serve a chi sovrappone i segni. */
  larghezza: number;
  altezza: number;
  /** I caratteri nominati dal disegno che il browser non ha davvero. */
  fontiMancanti: string[];
  /** Quante immagini non sono arrivate. */
  immaginiMancanti: number;
  /** Il browser ha impedito di leggere la tela (immagini di un altro dominio). */
  bloccata: boolean;
}

const ATTESA_MS = 8_000;

/** Tempo massimo per i caratteri, PRIMA che parta quello del disegno. */
const ATTESA_FONT_MS = 4_000;

/** I caratteri nominati dal disegno, gruppi compresi. */
export const fontiDelDisegno = (json: string): string[] => {
  const trovate = new Set<string>();
  const scava = (nodo: unknown): void => {
    if (Array.isArray(nodo)) {
      nodo.forEach(scava);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    const famiglia = record.fontFamily;
    if (typeof famiglia === "string" && famiglia.trim()) trovate.add(famiglia.trim());
    if (Array.isArray(record.objects)) scava(record.objects);
  };
  try {
    scava(JSON.parse(json));
  } catch {
    // Un JSON illeggibile non ha caratteri da cercare: se ne accorge il
    // confronto, che lo dichiara non confrontabile.
  }
  return [...trovate];
};

/**
 * Famiglie che il browser risolve da se': non sono un carattere mancante.
 * ⚠️ L'elenco viveva QUI, copiato a mano. Dal 2/9 e' uno solo, condiviso col
 * caricatore dei font (`famiglie-di-sistema.ts`), che deve sapere le stesse
 * quindici per non andare a chiedere un CSS che non esiste. Due copie della
 * stessa verita' divergono: questa non puo' piu'.
 */
const GENERICHE = FAMIGLIE_DI_SISTEMA;

/**
 * I caratteri che il browser NON ha, fra quelli chiesti.
 *
 * ── ⚠️ PERCHE' NON BASTA `document.fonts.check()` ──
 * `check()` risponde **vero** anche per una famiglia che non esiste: dice se
 * il testo si puo' disegnare, e con un ripiego si puo' sempre. La prima
 * stesura si fidava di lui, quindi un progetto che chiede «MioFont» — assente
 * — veniva reso con un carattere diverso, con le righe di un'altra larghezza,
 * e l'avviso restava vuoto. Cioe' esattamente il caso per cui l'avviso esiste.
 *
 * La domanda giusta e' un'altra: quella famiglia e' **dichiarata** in questa
 * pagina? `document.fonts` e' l'elenco delle regole `@font-face` vere, e
 * `(dashboard)/layout.tsx` carica `fonts-design.css`, cioe' i caratteri dei
 * progetti. Chi non e' li' dentro e non e' una famiglia di sistema, manca.
 *
 * ⚠️ E il caricamento ha un tempo massimo: `document.fonts.load()` su una
 * famiglia irraggiungibile puo' non tornare mai, e questa funzione gira PRIMA
 * del tempo massimo del disegno — un carattere bloccato avrebbe lasciato il
 * confronto a caricare per sempre.
 */
const fontiAssenti = async (famiglie: string[]): Promise<string[]> => {
  if (typeof document === "undefined" || !document.fonts) return [];

  const dichiarate = new Set<string>();
  try {
    document.fonts.forEach((faccia) => {
      dichiarate.add(faccia.family.replace(/["']/g, "").trim().toLowerCase());
    });
  } catch {
    // Elenco non percorribile: meglio non dire niente che dire il falso.
    return [];
  }

  const assenti: string[] = [];
  const daCaricare: Promise<unknown>[] = [];
  for (const famiglia of famiglie) {
    const nome = famiglia.replace(/["']/g, "").trim().toLowerCase();
    if (GENERICHE.has(nome)) continue;
    if (!dichiarate.has(nome)) {
      assenti.push(famiglia);
      continue;
    }
    // Dichiarata: la si chiede, cosi' Fabric la trova gia' pronta.
    try {
      daCaricare.push(document.fonts.load(`16px "${famiglia.replace(/"/g, "")}"`));
    } catch {
      // Una richiesta rifiutata non cambia la risposta: la regola c'e'.
    }
  }

  await Promise.race([
    Promise.allSettled(daCaricare),
    new Promise((risolvi) => setTimeout(risolvi, ATTESA_FONT_MS)),
  ]);

  return assenti;
};

/** Il foglio bianco, ricreato come fa l'editor al primo montaggio. */
const creaFoglio = (canvas: fabric.StaticCanvas, larghezza: number, altezza: number) => {
  const foglio = new fabric.Rect({
    width: larghezza,
    height: altezza,
    name: "clip",
    fill: "white",
    selectable: false,
    hasControls: false,
  });
  canvas.add(foglio);
  canvas.centerObject(foglio);
  return foglio;
};

/** Quante immagini chiede il JSON, gruppi compresi. */
export const immaginiChieste = (json: string): number => {
  let quante = 0;
  const scava = (nodo: unknown): void => {
    if (Array.isArray(nodo)) {
      nodo.forEach(scava);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    if (record.type === "image") quante += 1;
    if (Array.isArray(record.objects)) scava(record.objects);
  };
  try {
    scava(JSON.parse(json));
  } catch {
    // JSON illeggibile: non c'e' niente da contare.
  }
  return quante;
};

/** Quante immagini sono arrivate sulla tela con dei pixel dentro. */
const immaginiArrivate = (canvas: fabric.StaticCanvas): number => {
  let arrivate = 0;
  const guarda = (oggetto: fabric.Object): void => {
    if (oggetto.type === "image") {
      const elemento = (oggetto as fabric.Image).getElement() as
        | HTMLImageElement
        | undefined;
      if (elemento && elemento.naturalWidth) arrivate += 1;
    }
    const dentro = (oggetto as unknown as { _objects?: fabric.Object[] })._objects;
    if (Array.isArray(dentro)) dentro.forEach(guarda);
  };
  canvas.getObjects().forEach(guarda);
  return arrivate;
};

/**
 * Disegna UNA pagina di UNA versione e dice quanto e' fedele.
 *
 * Non tocca niente: la tela vive fuori dal documento, non viene mai montata e
 * viene buttata alla fine. E' la promessa della voce 41 — guardare non cambia
 * il progetto — mantenuta anche qui dentro, dove sarebbe stato comodo
 * riusare la tela dell'editor.
 */
export async function rendiPaginaVersione(
  json: string,
  progetto: { width: number; height: number },
  opzioni: { latoMax?: number } = {},
): Promise<RenderVersione> {
  const latoMax = opzioni.latoMax ?? 900;
  const vuoto: RenderVersione = {
    url: "",
    larghezza: progetto.width,
    altezza: progetto.height,
    fontiMancanti: [],
    immaginiMancanti: 0,
    bloccata: false,
  };

  let canvas: fabric.StaticCanvas | null = null;
  try {
    canvas = new fabric.StaticCanvas(document.createElement("canvas"));
  } catch {
    return vuoto;
  }

  const chiudi = () => {
    try {
      canvas?.dispose();
    } catch {
      // gia' smontata: non c'e' niente da salvare
    }
  };

  const fontiMancanti = json ? await fontiAssenti(fontiDelDisegno(json)) : [];
  // ⚠️ SI CONTA QUELLO CHE IL JSON CHIEDE, NON QUELLO CHE E' RIMASTO SULLA
  // TELA. Fabric **butta via** un'immagine che non riesce a caricare: la
  // prima stesura guardava gli oggetti sopravvissuti e rispondeva «zero
  // mancanti» proprio quando ne mancava una. L'utente vedeva un buco nel
  // disegno senza nessun avviso, e la lettura piu' naturale di un buco e'
  // «l'hanno tolta in questa versione» — cioe' una differenza che non c'e'.
  const chieste = json ? immaginiChieste(json) : 0;

  const disegna = (foglio?: fabric.Object): RenderVersione => {
    const larghezza = Math.max(1, Math.round(foglio?.getScaledWidth?.() || progetto.width));
    const altezza = Math.max(1, Math.round(foglio?.getScaledHeight?.() || progetto.height));
    const moltiplicatore = Math.min(latoMax / larghezza, latoMax / altezza, 1);
    const base: RenderVersione = {
      ...vuoto,
      larghezza,
      altezza,
      fontiMancanti,
      immaginiMancanti: Math.max(0, chieste - (canvas ? immaginiArrivate(canvas) : 0)),
    };
    try {
      const url = canvas!.toDataURL({
        format: "png",
        multiplier: moltiplicatore,
        width: larghezza,
        height: altezza,
        left: foglio?.left ?? 0,
        top: foglio?.top ?? 0,
      } as Parameters<fabric.StaticCanvas["toDataURL"]>[0]);
      return { ...base, url };
    } catch {
      // Tela «sporcata» da un'immagine di un altro dominio: il browser
      // vieta di rileggerne i pixel. Non e' un difetto nostro e non e'
      // riparabile qui — si dice, e chi mostra offre l'elenco al posto del
      // disegno (`smoke-thumbs-tainted.mjs` sorveglia la stessa famiglia).
      return { ...base, bloccata: true };
    }
  };

  if (!json || !json.trim()) {
    const foglio = creaFoglio(canvas, progetto.width, progetto.height);
    canvas.renderAll();
    const esito = disegna(foglio);
    chiudi();
    return esito;
  }

  return new Promise<RenderVersione>((resolve) => {
    let finito = false;
    const finisci = (esito: RenderVersione) => {
      if (finito) return;
      finito = true;
      clearTimeout(scadenza);
      chiudi();
      resolve(esito);
    };
    // Una foto irraggiungibile non deve lasciare il confronto in attesa per
    // sempre: scaduto il tempo si mostra quello che c'e'.
    const scadenza = setTimeout(() => {
      try {
        const foglio = canvas
          ?.getObjects()
          .find((o) => o.name === "clip");
        canvas?.renderAll();
        finisci(disegna(foglio));
      } catch {
        finisci({ ...vuoto, fontiMancanti });
      }
    }, ATTESA_MS);

    try {
      // Stesso ordine e stesse garanzie di prima (timeout 8s, font/immagini
      // mancanti, cleanup, UN solo completamento nella gara timeout/Promise via
      // `finisci`): cambia solo la strada, ora dal confine asincrono di #95.
      void caricaJsonSenzaCongelare(canvas!, JSON.parse(json))
        .then(() => {
          if (finito || !canvas) return;
          canvas.renderAll();
          const foglio = canvas.getObjects().find((o) => o.name === "clip");
          finisci(disegna(foglio));
        })
        .catch(() => finisci({ ...vuoto, fontiMancanti }));
    } catch {
      finisci({ ...vuoto, fontiMancanti });
    }
  });
}
