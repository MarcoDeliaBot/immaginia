// ─────────────────────────────────────────────────────────────────────────────
// Presentazioni V2 — IMPORT PowerPoint (.pptx), l'altro verso della voce 115.
//
// L'export (`pptx-export.ts`) usa PptxGenJS, che sa SOLO SCRIVERE: un file
// .pptx però è uno ZIP di XML (OOXML), e per leggerlo il progetto ha GIÀ
// tutto — JSZip è una dipendenza esistente e DOMParser è nativo del browser.
// Zero pacchetti nuovi: il peso dell'import è un `import()` dinamico, pagato
// solo da chi importa, come pptxgenjs per l'export.
//
// ── COSA CONVERTE (e cosa scarta, contandolo) ──
//   · testo: caselle `p:sp` con `p:txBody` → oggetti `textbox` fabric
//     (testo unito, corpo pt → px, bold/italic/underline, colore pieno,
//     font dichiarato, allineamento del primo paragrafo);
//   · forme semplici: `prstGeom` rect / roundRect / ellipse con riempimento
//     pieno → `rect` / `rect` con rx / `ellipse`;
//   · immagini: `p:pic` con `blip` raster → `image` con src data-URL;
//   · SCARTATO CON CONTEGGIO (mai silenzio, mai crash): gruppi, tabelle,
//     grafici nativi, geometrie libere/personalizzate, connettori, riempimenti
//     non-colore (gradienti/pattern), placeholder vuoti.
//
// ── LE UNITÀ ── OOXML misura in EMU: 914400 per pollice, quindi 9525 EMU per
// pixel a 96 dpi — lo stesso `PX_PER_INCH = 96` dell'export, letto al contrario.
//
// Il modulo è PURO: niente fabric, niente canvas — restituisce slide
// strutturate in coordinate SLIDE; la conversione in pagine del progetto
// (scala, centraggio, foglio "clip") spetta a chi importa, che conosce le
// dimensioni del proprio foglio.
// ─────────────────────────────────────────────────────────────────────────────

const EMU_PER_PX = 9525;

export interface OggettoSlidePptx {
  tipo: "testo" | "forma" | "immagine";
  x: number;
  y: number;
  w: number;
  h: number;
  // testo
  testo?: string;
  corpoPx?: number;
  grassetto?: boolean;
  corsivo?: boolean;
  sottolineato?: boolean;
  colore?: string;
  font?: string;
  allineamento?: "left" | "center" | "right";
  // forma
  forma?: "rettangolo" | "rettangoloRotondo" | "ellisse";
  riempimento?: string;
  // immagine
  src?: string;
}

export interface SlidePptx {
  larghezzaPx: number;
  altezzaPx: number;
  oggetti: OggettoSlidePptx[];
  /** Quanti elementi di QUESTA slide non sono convertibili. */
  scartati: number;
}

export interface EsitoImportaPptx {
  slide: SlidePptx[];
  scartati: number;
  avvisi: string[];
}

const emuAPx = (v: string | null | undefined): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n / EMU_PER_PX) : 0;
};

/** "#RRGGBB" dal riempimento pieno; assente/tema/gradiente → null. */
const coloreFisso = (spPr: Element | null): string | null => {
  const nodo = spPr?.getElementsByTagName("a:solidFill")[0]?.getElementsByTagName("a:srgbClr")[0];
  const val = nodo?.getAttribute("val");
  return val ? `#${val.toLowerCase()}` : null;
};

const testoDellaSlideShape = (sp: Element): string => {
  const runs = Array.from(sp.getElementsByTagName("a:t"));
  return runs
    .map((r) => r.textContent ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim();
};

/** Lo stile dal primo run che dichiara qualcosa (i vuoti non parlano). */
const stileDelTesto = (sp: Element) => {
  const primoRun = sp.getElementsByTagName("a:r")[0] ?? null;
  const rPr = primoRun?.getElementsByTagName("a:rPr")[0] ?? null;
  const colore =
    rPr?.getElementsByTagName("a:srgbClr")[0]?.getAttribute("val") ?? null;
  const font =
    rPr?.getElementsByTagName("a:latin")[0]?.getAttribute("typeface") ?? null;
  const corpoPt = rPr?.getAttribute("sz") ? Number(rPr.getAttribute("sz")) / 100 : 18;
  const allineamento = sp
    .getElementsByTagName("a:pPr")[0]
    ?.getAttribute("algn");
  return {
    corpoPx: Math.max(6, Math.round(corpoPt * (96 / 72))),
    grassetto: rPr?.getAttribute("b") === "1",
    corsivo: rPr?.getAttribute("i") === "1",
    sottolineato: rPr?.getAttribute("u") === "sng",
    colore: colore ? `#${colore.toLowerCase()}` : "#000000",
    font: font ?? undefined,
    allineamento:
      allineamento === "ctr" ? "center" : allineamento === "r" ? "right" : "left",
  } as const;
};

const geometricaMappabile = (
  prst: string,
): "rettangolo" | "rettangoloRotondo" | "ellisse" | null => {
  if (prst === "rect") return "rettangolo";
  if (prst === "roundRect") return "rettangoloRotondo";
  if (prst === "ellipse") return "ellisse";
  return null;
};

const parserXml = (testo: string): Document => {
  // DOMParser è nativo nel browser; nei test lo fornisce jsdom (vedi prova).
  const doc = new DOMParser().parseFromString(testo, "text/xml");
  const errore = doc.getElementsByTagName("parsererror")[0];
  if (errore) throw new Error("xml-non-leggibile");
  return doc;
};

const LEGGI = async (zip: import("jszip"), percorso: string): Promise<Document> => {
  const raw = await zip.file(percorso)?.async("string");
  if (!raw) throw new Error(`manca-${percorso}`);
  return parserXml(raw);
};

export const importaPptx = async (
  file: File | ArrayBuffer | Uint8Array,
): Promise<EsitoImportaPptx> => {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(file);

  // ── l'ORDINE delle slide è nel rels della presentazione, non nei nomi file
  const presentazione = await LEGGI(zip, "ppt/presentation.xml");
  const relsPresentazione = await LEGGI(zip, "ppt/_rels/presentation.xml.rels");
  const bersagli = new Map<string, string>();
  Array.from(relsPresentazione.getElementsByTagName("Relationship")).forEach(
    (r) => bersagli.set(r.getAttribute("Id") ?? "", r.getAttribute("Target") ?? ""),
  );
  const idSlide = Array.from(
    presentazione.getElementsByTagName("p:sldId"),
  ).map((s) => bersagli.get(s.getAttribute("r:id") ?? "") ?? "");

  const percorsiSlide = idSlide
    .filter((t) => t.includes("slide"))
    .map((t) => `ppt/${t.replace(/^\.\.\//, "").replace(/^slides\//, "slides/")}`)
    .filter((t) => zip.file(t));

  const slide: SlidePptx[] = [];
  const avvisi: string[] = [];
  let scartati = 0;

  for (const percorso of percorsiSlide) {
    const doc = await LEGGI(zip, percorso);
    const albero = doc.getElementsByTagName("p:cSld")[0];
    const spTree = albero?.getElementsByTagName("p:spTree")[0];
    if (!spTree) continue;

    // ── dimensioni slide (una per presentazione, in presentation.xml)
    //    lette una volta fuori dal ciclo; qui servono solo i rapporti.

    // rels DELLA SLIDE: le immagini vivono in ppt/media, il bersaglio è relativo
    const nomeSlide = percorso.split("/").pop() ?? "";
    const percorsiRels = percorso.replace("slides/", "slides/_rels/") + ".rels";
    const immagini = new Map<string, string>();
    if (zip.file(percorsiRels)) {
      const rels = await LEGGI(zip, percorsiRels);
      for (const r of Array.from(rels.getElementsByTagName("Relationship"))) {
        const id = r.getAttribute("Id") ?? "";
        const bersaglio = r.getAttribute("Target") ?? "";
        if (bersaglio.includes("../media/")) {
          immagini.set(id, `ppt/media/${bersaglio.split("../media/")[1]}`);
        }
      }
    }

    const oggetti: OggettoSlidePptx[] = [];
    let scartatiSlide = 0;

    // figli DIRETTI di spTree: tutto ciò che sta dentro un gruppo, per questa
    // tranche non sale (il gruppo viene contato come UN elemento scartato)
    for (const nodo of Array.from(spTree.children)) {
      const tag = nodo.tagName;

      // la struttura standard di spTree (nvGrpSpPr, grpSpPr) non è contenuto:
      // si salta senza contarla, altrimenti ogni slide nasce con 2 scarti finti
      if (tag === "p:nvGrpSpPr" || tag === "p:grpSpPr") continue;

      if (tag === "p:grpSp" || tag === "p:graphicFrame" || tag === "p:cxnSp") {
        scartatiSlide += 1;
        continue;
      }
      if (tag !== "p:sp" && tag !== "p:pic") {
        scartatiSlide += 1;
        continue;
      }

      const xfrm = nodo
        .getElementsByTagName("p:spPr")[0]
        ?.getElementsByTagName("a:xfrm")[0];
      const spento =
        nodo.getElementsByTagName("p:nvSpPr")[0]?.getElementsByTagName("p:cNvPr")[0]
          ?.getAttribute("hidden") === "1";
      if (!xfrm || spento) {
        scartatiSlide += 1;
        continue;
      }
      const off = xfrm.getElementsByTagName("a:off")[0];
      const ext = xfrm.getElementsByTagName("a:ext")[0];
      const x = emuAPx(off?.getAttribute("x"));
      const y = emuAPx(off?.getAttribute("y"));
      const w = emuAPx(ext?.getAttribute("cx"));
      const h = emuAPx(ext?.getAttribute("cy"));
      if (w <= 0 || h <= 0) {
        scartatiSlide += 1;
        continue;
      }

      const spPr = nodo.getElementsByTagName("p:spPr")[0] ?? null;

      if (tag === "p:pic") {
        const embed =
          nodo
            .getElementsByTagName("a:blip")[0]
            ?.getAttribute("r:embed") ?? "";
        const percorsoMedia = immagini.get(embed);
        if (!percorsoMedia || !zip.file(percorsoMedia)) {
          scartatiSlide += 1;
          continue;
        }
        const estensione = percorsoMedia.split(".").pop()?.toLowerCase() ?? "png";
        const mime =
          estensione === "jpg" || estensione === "jpeg"
            ? "image/jpeg"
            : estensione === "gif"
              ? "image/gif"
              : estensione === "webp"
                ? "image/webp"
                : "image/png";
        const dati = await zip.file(percorsoMedia)!.async("base64");
        oggetti.push({
          tipo: "immagine",
          x, y, w, h,
          src: `data:${mime};base64,${dati}`,
        });
        continue;
      }

      // ── p:sp: testo se ha un txBody con parole, altrimenti forma
      const txBody = nodo.getElementsByTagName("p:txBody")[0];
      const testo = txBody ? testoDellaSlideShape(nodo) : "";
      const haCorpoTesto = !!txBody?.getElementsByTagName("a:t").length;

      if (haCorpoTesto && testo) {
        const stile = stileDelTesto(nodo);
        oggetti.push({
          tipo: "testo",
          x, y, w, h,
          testo,
          ...stile,
        });
        continue;
      }

      const prst =
        spPr
          ?.getElementsByTagName("a:prstGeom")[0]
          ?.getAttribute("prst") ?? "";
      const forma = geometricaMappabile(prst);
      const riempimento = coloreFisso(spPr);
      if (!forma) {
        scartatiSlide += 1;
        continue;
      }
      if (!riempimento) {
        // forma senza colore pieno (gradiente/tema/nessuno): rasterizzarla qui
        // è impossibile e indovinarne il colore sarebbe inventare
        scartatiSlide += 1;
        continue;
      }
      oggetti.push({
        tipo: "forma",
        forma,
        x, y, w, h,
        riempimento,
      });
    }

    scartati += scartatiSlide;
    slide.push({
      larghezzaPx: 0,
      altezzaPx: 0,
      oggetti,
      scartati: scartatiSlide,
    });
  }

  // ── le dimensioni del foglio: UNA per tutto il file
  const sldSz = presentazione.getElementsByTagName("p:sldSz")[0];
  const larghezzaPx = emuAPx(sldSz?.getAttribute("cx"));
  const altezzaPx = emuAPx(sldSz?.getAttribute("cy"));
  slide.forEach((s) => {
    s.larghezzaPx = larghezzaPx;
    s.altezzaPx = altezzaPx;
  });

  if (scartati > 0) {
    avvisi.push(`${scartati} elementi non supportati, ignorati`);
  }
  if (!slide.length) {
    avvisi.push("nessuna slide leggibile nel file");
  }
  return { slide, scartati, avvisi };
};

// ─────────────────────────────────────────────────────────────────────────────
// DALLE SLIDE ALLE PAGINE DEL PROGETTO. L'export legge il foglio ("clip") e
// scrive pollici; l'import fa l'inverso: porta ogni slide nel foglio del
// progetto con la scala che preserva le proporzioni (fit) e il centraggio.
// Il JSON prodotto è fabric 5 alla mano — tipo minuscoli, come li scrive
// `canvas.toJSON` — cosi' chi carica non sa nemmeno che è nato da PowerPoint.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Dimensioni naturali dell'immagine, LETTE DALL'HEADER del file — niente
 * `<Image>` del browser né canvas: il modulo resta puro e la prova gira a
 * secco. PNG (IHDR), GIF (logical screen), JPEG (marcatori SOFn) e WebP
 * (casella VP8X / frame VP8 / VP8L) sono i formati che un .pptx porta.
 */
export const dimensioniImmagine = (
  dati: Uint8Array,
): { w: number; h: number } | null => {
  const u16 = (o: number) => (dati[o] << 8) | dati[o + 1];
  const u32 = (o: number) =>
    ((dati[o] << 24) | (dati[o + 1] << 16) | (dati[o + 2] << 8) | dati[o + 3]) >>> 0;
  // PNG: firma 8 byte + "IHDR" + larghezza/altezza a 16..24
  if (dati.length > 24 && u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a) {
    return { w: u32(16), h: u32(20) };
  }
  // GIF: "GIF8" + larghezza/altezza little-endian a 6..10
  if (dati.length > 10 && dati[0] === 0x47 && dati[1] === 0x49 && dati[2] === 0x46) {
    return { w: dati[6] | (dati[7] << 8), h: dati[8] | (dati[9] << 8) };
  }
  // JPEG: catena di marcatori, SOF0..SOF3 portano altezza/larghezza a +5/+7
  if (dati.length > 4 && dati[0] === 0xff && dati[1] === 0xd8) {
    let o = 2;
    while (o + 9 < dati.length) {
      if (dati[o] !== 0xff) {
        o += 1;
        continue;
      }
      const marcatore = dati[o + 1];
      const lunghezza = u16(o + 2);
      if (marcatore >= 0xc0 && marcatore <= 0xc3) {
        return { w: u16(o + 7), h: u16(o + 5) };
      }
      o += 2 + lunghezza;
    }
    return null;
  }
  // WebP: "RIFF....WEBP" + VP8X (dimensioni a 24..30, 24 bit - 1) o VP8/VP8L
  if (
    dati.length > 30 &&
    dati[8] === 0x57 && dati[9] === 0x45 && dati[10] === 0x42 && dati[11] === 0x50
  ) {
    const tipo = String.fromCharCode(dati[12], dati[13], dati[14], dati[15]);
    if (tipo === "VP8X") {
      const w = 1 + (dati[24] | (dati[25] << 8) | (dati[26] << 16));
      const h = 1 + (dati[27] | (dati[28] << 8) | (dati[29] << 16));
      return { w, h };
    }
  }
  return null;
};

export const slideAPaginaJson = async (
  slide: SlidePptx,
  foglioW: number,
  foglioH: number,
): Promise<string> => {
  const scala = Math.min(foglioW / slide.larghezzaPx, foglioH / slide.altezzaPx);
  const scartoX = (foglioW - slide.larghezzaPx * scala) / 2;
  const scartoY = (foglioH - slide.altezzaPx * scala) / 2;

  const oggetti: Record<string, unknown>[] = [
    {
      type: "rect",
      left: 0,
      top: 0,
      width: foglioW,
      height: foglioH,
      name: "clip",
      fill: "white",
      selectable: false,
      evented: false,
      hasControls: false,
    },
  ];

  for (const o of slide.oggetti) {
    const left = Math.round(o.x * scala + scartoX);
    const top = Math.round(o.y * scala + scartoY);

    if (o.tipo === "testo") {
      oggetti.push({
        type: "textbox",
        left,
        top,
        width: Math.max(8, Math.round(o.w * scala)),
        height: Math.max(8, Math.round(o.h * scala)),
        text: o.testo,
        fontSize: Math.max(6, Math.round((o.corpoPx ?? 18) * scala)),
        fill: o.colore ?? "#000000",
        fontWeight: o.grassetto ? "bold" : "normal",
        fontStyle: o.corsivo ? "italic" : "normal",
        underline: o.sottolineato ?? false,
        fontFamily: o.font ?? "Arial",
        textAlign: o.allineamento ?? "left",
        lineHeight: 1.16,
      });
      continue;
    }

    if (o.tipo === "forma") {
      if (o.forma === "ellisse") {
        oggetti.push({
          type: "ellipse",
          left,
          top,
          rx: (o.w * scala) / 2,
          ry: (o.h * scala) / 2,
          fill: o.riempimento,
        });
      } else {
        oggetti.push({
          type: "rect",
          left,
          top,
          width: Math.max(1, Math.round(o.w * scala)),
          height: Math.max(1, Math.round(o.h * scala)),
          rx: o.forma === "rettangoloRotondo" ? Math.round(Math.min(o.w, o.h) * scala * 0.1) : 0,
          ry: 0,
          fill: o.riempimento,
        });
      }
      continue;
    }

    // immagine: le dimensioni naturali servono a fabric per la resa — vengono
    // lette dall'header del file (il data URL ESISTE già qui, basta
    // decodificarlo: nessuna dipendenza dal browser, la prova gira a secco)
    if (o.tipo === "immagine" && o.src) {
      const base64 = o.src.split(",")[1] ?? "";
      const naturale = dimensioniImmagine(
        Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
      );
      if (naturale?.w && naturale?.h) {
        oggetti.push({
          type: "image",
          src: o.src,
          left,
          top,
          width: naturale.w,
          height: naturale.h,
          scaleX: (o.w * scala) / naturale.w,
          scaleY: (o.h * scala) / naturale.h,
        });
        continue;
      }
      // header non letto: l'immagine entra a grandezza naturale, onesto meglio
      // che invisibile
      oggetti.push({ type: "image", src: o.src, left, top });
    }
  }

  return JSON.stringify({ version: "5.3.0", objects: oggetti });
};
