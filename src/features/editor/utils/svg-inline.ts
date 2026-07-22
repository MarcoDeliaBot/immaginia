// IMPORT SVG — rinforzo immagini esterne ([A13], 22/7).
// Gli SVG (spesso esportati da altri editor) possono referenziare immagini con
// URL ESTERNI (`<image href="https://…">`). Se le lasciamo così: (1) potrebbero
// non caricarsi, (2) "sporcano" la tela e bloccano l'export PNG, (3) spariscono
// se l'URL esterno muore. Qui le PRE-INCORPORIAMO in base64 (data URL) PRIMA di
// darle a fabric: diventano same-origin, sopravvivono al salvataggio e non
// tainano mai la tela. Chi non si riesce a scaricare (CORS/rete) viene contato
// e segnalato all'utente.

const XLINK_NS = "http://www.w3.org/1999/xlink";
const MAX_BYTES = 12_000_000; // 12MB per immagine: evita SVG "bomba"

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read-failed"));
    reader.readAsDataURL(blob);
  });

const fetchAsDataUrl = async (url: string, timeoutMs: number): Promise<string> => {
  const res = await fetch(url, { mode: "cors", signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  // accetta solo immagini (l'attributo <image> non deve tirare dentro altro)
  if (ct && !ct.startsWith("image/")) throw new Error("not-image");
  const blob = await res.blob();
  if (blob.size > MAX_BYTES) throw new Error("too-large");
  if (blob.type && !blob.type.startsWith("image/")) throw new Error("not-image");
  return blobToDataUrl(blob);
};

export interface SvgInlineResult {
  svg: string;
  external: number; // immagini con URL esterno trovate
  inlined: number; // quante siamo riusciti a incorporare
  failed: number; // quante NON siamo riusciti a incorporare (external - inlined)
  hrefs: string[]; // href FINALE di ogni <image> in ordine di documento
}

/**
 * Trova gli `<image>` con href http(s) e li sostituisce con data URL base64.
 * Non tocca gli href già `data:`/`blob:`/relativi. Non lancia mai: le immagini
 * che non si scaricano restano com'erano e vengono conteggiate in `failed`.
 */
export async function inlineSvgImages(
  svgText: string,
  timeoutMs = 8000,
): Promise<SvgInlineResult> {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  } catch {
    return { svg: svgText, external: 0, inlined: 0, failed: 0, hrefs: [] };
  }
  if (doc.querySelector("parsererror")) {
    return { svg: svgText, external: 0, inlined: 0, failed: 0, hrefs: [] };
  }

  const images = Array.from(doc.querySelectorAll("image"));
  let external = 0;
  let inlined = 0;

  await Promise.all(
    images.map(async (img) => {
      const href =
        img.getAttribute("href") || img.getAttributeNS(XLINK_NS, "href") || "";
      if (!/^https?:\/\//i.test(href)) return; // data:/blob:/relativi → lascia
      external += 1;
      try {
        const dataUrl = await fetchAsDataUrl(href, timeoutMs);
        img.setAttribute("href", dataUrl);
        // togli il vecchio xlink:href così fabric usa l'href incorporato
        try {
          img.removeAttributeNS(XLINK_NS, "href");
        } catch {}
        img.removeAttribute("xlink:href");
        inlined += 1;
      } catch {
        // download fallito: lascio l'href esterno (fabric proverà comunque)
      }
    }),
  );

  // href FINALE di ogni <image> (data URL se incorporata/già inline, altrimenti
  // l'URL esterno rimasto) in ordine di documento: serve a ri-idratare gli
  // elementi immagine dopo il parse SVG di fabric (che li lascia vuoti).
  const hrefs = images.map(
    (img) => img.getAttribute("href") || img.getAttributeNS(XLINK_NS, "href") || "",
  );

  const svg = external ? new XMLSerializer().serializeToString(doc) : svgText;
  return { svg, external, inlined, failed: external - inlined, hrefs };
}
