"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO: IL BANCO DI MISURA DEI LIVELLI MAGICI V2 (voce 250 — F0).
// In produzione risponde 404, come /dev/tema.
//
// ── CHE COSA FA ──
// Carica la foto del tavolo (CC0, GT annotata a mano in tavolo-gt.json), esegue
// il BRACCIO BROWSER della pipeline (OWLv2 → per ogni box SlimSAM → maschera),
// calcola le metriche contro la verità a terra e le mostra: istanze trovate /
// mancate / falsi positivi, IoU medio, sovrapposizioni fra maschere (il futuro
// grafo di occlusione), tempi per stadio e byte di modello scaricati.
//
// ── IL BRACCIO SERVER ──
// Grounded-SAM2 gira su GPU che non abbiamo: se `NEXT_PUBLIC_BANCO_SAM_ENDPOINT`
// è configurato il banco gli passa la stessa foto e le stesse query (protocollo
// identico, vedi docs/BANCO-LIVELLI-V2-F0.md); senza endpoint lo stato è
// «non misurabile» — dichiarato, non finto.
//
// ── COME SI LEGGE ──
// Playwright legge `window.__bancoLivelli` (hook stabile): è lo stesso oggetto
// mostrato in pagina, così i numeri del documento e quelli della pagina non
// possono divergere.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useRef, useState } from "react";
import { notFound } from "next/navigation";

import {
  abbinaConGt,
  sovrapposizioni,
  type Rilevazione,
  type VeritaTerra,
} from "@/lib/livelli-v2/banco-metriche";
import { caricaRilevatore, caricaSam } from "@/lib/livelli-v2/banco-browser";

interface GtManifest {
  fonte: string;
  larghezza: number;
  altezza: number;
  query: string[];
  gt: { etichetta: string; box: [number, number, number, number] }[];
}

interface Metriche {
  braccio: "browser";
  foto: string;
  istanzeAttese: number;
  istanzeTrovate: number;
  mancate: string[];
  falsoPositivi: { etichetta: string; punteggio: number }[];
  iouMedio: number;
  iouPerIstanza: { etichetta: string; iou: number }[];
  sovrapposizioni: { i: string; j: string; coperta: number }[];
  tempi: {
    rilevazioneMs: number;
    segmentazioneMs: number;
    totaleMs: number;
  };
  byteModelli: number;
  server: { stato: "non-configurato" | "errore" | "ok"; dettaglio?: string };
}

const SOGLIA_MATCH = 0.5;

export default function BancoLivelliV2() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const [fase, setFase] = useState<"idle" | "caricamento" | "rilevazione" | "segmentazione" | "fatto" | "errore">("idle");
  const [messaggio, setMessaggio] = useState("");
  const [metriche, setMetriche] = useState<Metriche | null>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);

  const esegui = useCallback(async () => {
    setFase("caricamento");
    setMessaggio("Carico la foto e la verità a terra…");
    try {
      const gtManifest: GtManifest = await fetch("/livelli-v2/tavolo-gt.json").then((r) => r.json());
      const inizioTotale = performance.now();

      // ── 1) DETECTION ──
      setFase("rilevazione");
      setMessaggio("OWLv2: scarico il modello e rilevo (la prima volta sono decine di MB)…");
      const inizioRilevazione = performance.now();
      const { rileva } = await caricaRilevatore();
      const rilevate: Rilevazione[] = await rileva("/livelli-v2/tavolo.jpg", gtManifest.query);
      const rilevazioneMs = performance.now() - inizioRilevazione;

      // ── 2) SEGMENTAZIONE per box ──
      setFase("segmentazione");
      const { mascheraDaBox } = await caricaSam();
      const inizioSegmentazione = performance.now();
      const maschere: { etichetta: string; rilevazione: Rilevazione; maschera: Uint8Array }[] = [];
      for (const r of rilevate) {
        const m = await mascheraDaBox("/livelli-v2/tavolo.jpg", r.box);
        maschere.push({ etichetta: r.etichetta, rilevazione: r, maschera: m.maschera });
      }
      const segmentazioneMs = performance.now() - inizioSegmentazione;

      // ── 3) METRICHE ──
      // le maschere sono alla misura dell'immagine: il confronto fra loro è
      // diretto; le GT sono box.
      // ⚠️ Le box della GT arrivano dal JSON come ARRAY [x1,y1,x2,y2]: la
      // metrica vuole l'oggetto Box — senza conversione l'IoU è NaN e ogni
      // match muore in silenzio (trovato al vivo, F0).
      const gt = gtManifest.gt.map((g) => ({
        etichetta: g.etichetta,
        box: { x1: g.box[0], y1: g.box[1], x2: g.box[2], y2: g.box[3] },
      }));
      const confronto = abbinaConGt(rilevate, gt, SOGLIA_MATCH);
      const sovra = sovrapposizioni(
        maschere.map((m) => m.maschera),
        0.05,
      ).map((s) => ({
        i: maschere[s.i]?.etichetta ?? String(s.i),
        j: maschere[s.j]?.etichetta ?? String(s.j),
        coperta: Number(s.coperta.toFixed(2)),
      }));

      // byte di modello scaricati (risposte del CDN viste dalla pagina)
      const byteModelli = performance
        .getEntriesByType("resource")
        .filter((e) => /huggingface|hf\.co/.test(e.name))
        .reduce((s, e) => s + (e as PerformanceResourceTiming).transferSize, 0);

      const metriche: Metriche = {
        braccio: "browser",
        foto: "public/livelli-v2/tavolo.jpg (CC0, StockSnap)",
        istanzeAttese: gtManifest.gt.length,
        istanzeTrovate: confronto.trovate.length,
        mancate: confronto.mancate.map((m) => m.etichetta),
        falsoPositivi: confronto.falsoPositivi.map((f) => ({ etichetta: f.etichetta, punteggio: Number(f.punteggio.toFixed(2)), box: [Math.round(f.box.x1), Math.round(f.box.y1), Math.round(f.box.x2), Math.round(f.box.y2)] })),
        iouMedio: Number(confronto.iouMedio.toFixed(3)),
        iouPerIstanza: confronto.trovate.map((t) => ({
          etichetta: t.gt.etichetta,
          iou: Number(t.iou.toFixed(3)),
        })),
        sovrapposizioni: sovra,
        tempi: {
          rilevazioneMs: Math.round(rilevazioneMs),
          segmentazioneMs: Math.round(segmentazioneMs),
          totaleMs: Math.round(performance.now() - inizioTotale),
        },
        byteModelli,
        server: endpointSam()
          ? { stato: "errore", dettaglio: "endpoint configurato ma il braccio server del F0 gira solo dietro richiesta esplicita (GPU)" }
          : { stato: "non-configurato", dettaglio: "imposta NEXT_PUBLIC_BANCO_SAM_ENDPOINT per abilitarlo" },
      };

      // overlay: GT in verde, rilevazioni in ciano, maschere in trasparenza
      await disegnaOverlay(gtManifest, rilevate, maschere);

      setMetriche(metriche);
      (window as unknown as { __bancoLivelli?: Metriche }).__bancoLivelli = metriche;
      setFase("fatto");
      setMessaggio("");
    } catch (errore) {
      setFase("errore");
      const righe = errore instanceof Error ? (errore.stack ?? "").split("\n") : [];
      setMessaggio(
        errore instanceof Error ? `${errore.message} || ${righe[1] ?? ""}` : String(errore),
      );
    }
  }, []);

  const disegnaOverlay = async (
    gt: GtManifest,
    rilevate: Rilevazione[],
    maschere: { etichetta: string; maschera: Uint8Array }[],
  ): Promise<void> => {
    const tela = overlayRef.current;
    if (!tela) return;
    tela.width = gt.larghezza;
    tela.height = gt.altezza;
    const ctx = tela.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(await imagenCaricata("/livelli-v2/tavolo.jpg"), 0, 0, gt.larghezza, gt.altezza);
    // maschere in trasparenza: putImageData non compone, quindi passano da un
    // canvas di lavoro con l'alfa insito nei pixel
    ctx.globalAlpha = 0.35;
    maschere.forEach((m, i) => {
      const lavoro = document.createElement("canvas");
      lavoro.width = gt.larghezza;
      lavoro.height = gt.altezza;
      const lctx = lavoro.getContext("2d");
      if (!lctx) return;
      const colore = COLORI[i % COLORI.length];
      lctx.putImageData(
        new ImageData(mascheraARgba(m.maschera, colore), gt.larghezza, gt.altezza),
        0,
        0,
      );
      ctx.drawImage(lavoro, 0, 0);
    });
    ctx.globalAlpha = 1;
    // GT in verde
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2;
    for (const g of gt.gt) {
      const [x1, y1, x2, y2] = g.box;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }
    // rilevazioni in ciano
    ctx.strokeStyle = "#06b6d4";
    for (const r of rilevate) {
      ctx.strokeRect(r.box.x1 + 3, r.box.y1 + 3, r.box.x2 - r.box.x1 - 6, r.box.y2 - r.box.y1 - 6);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 text-foreground">
      <h1 className="text-2xl font-bold">Banco Livelli Magici V2 — F0 (voce 250)</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">
        Braccio browser: OWLv2 (detection open-vocabulary) → SlimSAM (maschera per box).
        Foto CC0 con 6 istanze annotate a mano. I numeri finiscono in
        <code className="mx-1 rounded bg-muted px-1">docs/BANCO-LIVELLI-V2-F0.md</code>
        via <code className="rounded bg-muted px-1">window.__bancoLivelli</code>.
      </p>
      <button
        type="button"
        data-testid="banco-esegui"
        onClick={() => void esegui()}
        disabled={fase !== "idle" && fase !== "errore" && fase !== "fatto"}
        className="mt-4 rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-primary-foreground disabled:opacity-50"
      >
        {fase === "idle" || fase === "errore" || fase === "fatto" ? "Esegui la misura" : "Misura in corso…"}
      </button>
      {messaggio && (
        <p data-testid="banco-messaggio" className="mt-3 text-[13px] text-muted-foreground">
          {messaggio}
        </p>
      )}
      <canvas ref={overlayRef} className="mt-4 max-w-full rounded-lg border border-border" />
      {metriche && (
        <pre
          data-testid="banco-metriche"
          className="mt-4 max-w-full overflow-x-auto rounded-lg bg-superficie p-4 text-[12px] leading-5"
        >
          {JSON.stringify(metriche, null, 2)}
        </pre>
      )}
    </div>
  );
}

// ── helper di disegno (fuori dal componente: nulla di stato) ──
const COLORI = ["#7c3aed", "#06b6d4", "#f59e0b", "#ef4444", "#22c55e", "#ec4899", "#8b5cf6", "#14b8a6"];

const imagenCaricata = async (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`foto non caricata: ${url}`));
    img.src = url;
  });

const mascheraARgba = (
  maschera: Uint8Array,
  colore: string,
): Uint8ClampedArray => {
  const r = parseInt(colore.slice(1, 3), 16);
  const g = parseInt(colore.slice(3, 5), 16);
  const b = parseInt(colore.slice(5, 7), 16);
  const out = new Uint8ClampedArray(maschera.length * 4);
  for (let i = 0; i < maschera.length; i += 1) {
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = maschera[i] > 0 ? 140 : 0;
  }
  return out;
};

const endpointSam = (): string | null =>
  process.env.NEXT_PUBLIC_BANCO_SAM_ENDPOINT ?? null;
