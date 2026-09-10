// ─────────────────────────────────────────────────────────────────────────────
// INSERTORE DEL VETTORIALE AI (voce 60, incarico 150).
//
// La risposta del server arriva in DUE forme, e la cura regge in entrambe
// perché la pagina di fal NON dichiara il content-type con lo stile
// vettoriale: (a) `svg` → il percorso SVG di casa (`loadSVGFromString`,
// come `creative-library-tools`): le forme arrivano MODIFICABILI, che è
// «l'unica differenza che si vede» di Kittl; (b) `immagine` → si inserisce
// la bitmap e la metà «da immagine a vettoriale» già esistente
// (`use-vectorizza`) completa il lavoro dal pannello.
//
// Gli aiuti di fabric sono iniettabili: la prova passa dei finti e non monta
// canvas veri. Il gruppo entra centrato, al 60 % del lato minore (valore di
// prodotto, come le librerie di casa).
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

export interface RispostaVettoriale {
  tipo: "svg" | "immagine";
  svg?: string;
  dataUrl?: string;
}

export interface AiutiVettoriale {
  caricaGruppoSvg: (svg: string) => Promise<{ oggetti: unknown[]; gruppo: object } | null>;
  caricaImmagine: (dataUrl: string) => Promise<object | null>;
  scalaALatoMinore: (oggetto: { scaleToWidth: (w: number) => void }, lato: number) => void;
  centraEAggiungi: (canvas: unknown, oggetto: unknown) => void;
}

const aiutiFabric: AiutiVettoriale = {
  caricaGruppoSvg: (svg) =>
    new Promise((risolvi) => {
      fabric.loadSVGFromString(svg, (oggetti, opzioni) => {
        if (!oggetti?.length) return risolvi(null);
        return risolvi({ oggetti, gruppo: fabric.util.groupSVGElements(oggetti, opzioni) });
      });
    }),
  caricaImmagine: (dataUrl) =>
    new Promise((risolvi) => {
      fabric.Image.fromURL(dataUrl, (immagine) => risolvi(immagine ?? null), {
        crossOrigin: "anonymous",
      });
    }),
  scalaALatoMinore: (oggetto, lato) => oggetto.scaleToWidth(lato * 0.6),
  centraEAggiungi: (canvas, oggetto) => {
    const c = canvas as {
      add: (o: unknown) => void;
      centerObject: (o: unknown) => void;
      requestRenderAll?: () => void;
    };
    c.centerObject(oggetto);
    c.add(oggetto);
    c.requestRenderAll?.();
  },
};

const latoMinore = (canvas: unknown) => {
  const c = canvas as { width?: number; height?: number };
  return Math.min(c.width ?? 1000, c.height ?? 1000);
};

export const inserisciVettoriale = async (
  canvas: unknown,
  risposta: RispostaVettoriale,
  aiuti: AiutiVettoriale = aiutiFabric,
): Promise<{ tipo: "svg" | "immagine"; aggiunto: boolean }> => {
  if (risposta.tipo === "svg" && risposta.svg) {
    const caricato = await aiuti.caricaGruppoSvg(risposta.svg);
    if (!caricato) return { tipo: "svg", aggiunto: false };
    aiuti.scalaALatoMinore(caricato.gruppo as { scaleToWidth: (w: number) => void }, latoMinore(canvas));
    aiuti.centraEAggiungi(canvas, caricato.gruppo);
    return { tipo: "svg", aggiunto: true };
  }
  if (risposta.tipo === "immagine" && risposta.dataUrl) {
    const immagine = await aiuti.caricaImmagine(risposta.dataUrl);
    if (!immagine) return { tipo: "immagine", aggiunto: false };
    aiuti.scalaALatoMinore(immagine as { scaleToWidth: (w: number) => void }, latoMinore(canvas));
    aiuti.centraEAggiungi(canvas, immagine);
    return { tipo: "immagine", aggiunto: true };
  }
  return { tipo: risposta.tipo, aggiunto: false };
};
