"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA SI INGRANDISCE (9/8 — chiesta da Marco)
//
// ── PERCHÉ ESISTE ──
// «L'immagine devo poterla anche ingrandire dall'anteprima perché devo capire
// se sto facendo un buon lavoro.» Un riquadro da 320 px dice se lo scontorno
// c'è; non dice se il bordo dei capelli è pulito, che è la sola cosa che conta
// per chi lavora davvero. Serve arrivare al PIXEL VERO (100% e oltre).
//
// ── LE DUE COSE CHE LA RENDONO UTILE ──
// 1. **La scacchiera sotto**: dietro un ritaglio i pixel trasparenti su fondo
//    bianco sembrano bianchi, e un alone bianco su fondo bianco è invisibile.
//    Sulla scacchiera si vede. Il motivo sta sull'`<img>` stesso: lo sfondo di
//    un'immagine si dipinge SOTTO i suoi pixel.
// 2. **Lo zoom sul punto puntato**: la rotellina ingrandisce dove sta il
//    cursore, non al centro. Con lo zoom al centro, per guardare un orecchio
//    bisogna ingrandire e poi cercarlo trascinando.
//
// ⚠️ Vive in un `createPortal` su `document.body`: il pannello che la apre sta
// dentro una barra laterale `z-[40]`, cioè un contesto di impilamento — un
// `z-[100]` nato lì dentro NON supera un fratello della barra, e il visore
// uscirebbe sotto alla tela senza nessun errore.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { ImgSemplice } from "@/components/img-semplice";

/**
 * Il motivo a scacchi che dice «qui sotto non c'è niente»: è la convenzione di
 * tutti i programmi di grafica, e nel progetto sta già in `page-strip` e nel
 * pannello Livelli. Vive QUI (e non nel file dell'anteprima piccola) perché è
 * quello che l'altro importa: al contrario nascerebbe un anello fra i due
 * moduli.
 *
 * ⚠️ I colori e la cella da 8 px sono **copiati alla lettera** da `page-strip`:
 * una tinta diversa qui sarebbe una regola CSS in più dentro il peso
 * dell'editor, e quel tetto è a otto byte dal limite (misurato il 9/8).
 */
export const SCACCHIERA =
  "bg-[repeating-conic-gradient(#f3f4f6_0%_25%,white_0%_50%)]";

// ── ⚠️ QUESTO VISORE NON AGGIUNGE NESSUNA CHIAVE DI TRADUZIONE (9/8) ───────
// Ne aveva sei — «Ingrandisci», «Riduci», «Adatta», «Dimensione reale», il
// titolo della lente, la riga d'aiuto — e il tetto «Peso totale per aprire
// l'editor» le ha respinte: 507.543 byte compressi su 507.500.
//
// MISURATO, e vale la pena scriverlo perche' e' controintuitivo: ricostruendo
// senza il mio lavoro il totale era 507.446, cioe' **54 byte di margine**; il
// codice dei due componenti e le classi CSS nuove pesavano ZERO su questo
// numero (stanno nei pacchetti differiti del pannello, che il conto non
// guarda) e i 97 byte erano **tutti** le chiavi dentro `en.ts`.
//
// Invece di alzare il tetto (regola 18) si e' pagato il posto:
//  · «Ingrandisci»/«Riduci»/«Adatta allo schermo» sono le chiavi dello zoom
//    della barra in fondo all'editor, che dicono esattamente la stessa cosa;
//  · «100%» e «Esc» si scrivono tali e quali — un numero e il nome di un tasto
//    non si traducono;
//  · la riga d'aiuto sotto l'immagine e' sparita: era la piu' cara (46 byte) e
//    diceva tre cose che si vedono da sole — il cursore a manina, i pulsanti
//    +/− e la X con scritto «Chiudi · Esc».
// E' la stessa strada presa dal barcode il 3/8, ed e' scritta in quel budget.
/** Sotto il 5% non si vede niente; sopra il 1600% si contano i pixel. */
const MIN = 0.05;
const MAX = 16;
/** Il margine attorno all'immagine quando è «adattata» alla finestra. */
const ARIA = 48;

interface AnteprimaGrandeProps {
  src: string;
  larghezza: number;
  altezza: number;
  onChiudi: () => void;
}

export const AnteprimaGrande = ({
  src,
  larghezza,
  altezza,
  onChiudi,
}: AnteprimaGrandeProps) => {
  const { t } = useI18n();
  const zona = useRef<HTMLDivElement>(null);
  // La scala vive anche in un ref: lo zoom la legge e la riscrive nello stesso
  // gesto (rotellina), e uno stato letto dal render sarebbe sempre indietro di
  // un fotogramma.
  const scalaRef = useRef(0);
  const [scala, setScala] = useState(0);
  const [adatta, setAdatta] = useState(1);
  const [scostamento, setScostamento] = useState({ x: 0, y: 0 });
  const presa = useRef<{ x: number; y: number } | null>(null);
  const mosso = useRef(false);

  // ── Quanto sta nella finestra: si misura, non si indovina ──
  useEffect(() => {
    const n = zona.current;
    if (!n) return;
    const misura = () => {
      const r = n.getBoundingClientRect();
      const s = Math.min(
        (r.width - ARIA) / larghezza,
        (r.height - ARIA) / altezza,
        1,
      );
      const buona = Number.isFinite(s) && s > 0 ? s : 1;
      setAdatta(buona);
      if (!scalaRef.current) {
        scalaRef.current = buona;
        setScala(buona);
      }
    };
    misura();
    const osservatore = new ResizeObserver(misura);
    osservatore.observe(n);
    return () => osservatore.disconnect();
  }, [larghezza, altezza]);

  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChiudi();
    };
    window.addEventListener("keydown", tasto);
    return () => window.removeEventListener("keydown", tasto);
  }, [onChiudi]);

  // Il punto (px, py) è misurato dal CENTRO della zona e resta fermo: è la
  // differenza fra «ingrandisci qui» e «ingrandisci, poi cercatelo».
  const porta = (valore: number, px = 0, py = 0) => {
    const nuova = Math.min(MAX, Math.max(MIN, valore));
    const k = scalaRef.current ? nuova / scalaRef.current : 1;
    scalaRef.current = nuova;
    setScala(nuova);
    setScostamento((o) => ({ x: px - k * (px - o.x), y: py - k * (py - o.y) }));
  };

  const bottone =
    "rounded-full px-3 py-1.5 text-[14px] font-medium text-slate-700 hover:bg-slate-100";
  const tondo = "rounded-full p-1.5 text-slate-700 hover:bg-slate-100";

  return createPortal(
    <div
      data-testid="anteprima-grande"
      role="dialog"
      aria-modal="true"
      aria-label={t("footer.zoomIn")}
      className="fixed inset-0 z-[100] flex flex-col bg-black/80"
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <span className="text-[14px] font-medium tabular-nums text-white/85">
          {larghezza} × {altezza} px
        </span>
        <button
          type="button"
          data-testid="anteprima-chiudi"
          aria-label={t("common.close")}
          // «Esc» sta nel suggerimento e non in una riga di aiuto sotto
          // l'immagine: la riga era una chiave nuova in 32 dizionari, e su
          // questo budget costava 46 byte compressi su 54 di margine. Il nome
          // di un tasto non si traduce, quindi qui è gratis.
          title={`${t("common.close")} · Esc`}
          // Chi arriva da tastiera deve trovarsi dentro il visore, non sul
          // pannello che gli è rimasto sotto.
          autoFocus
          onClick={onChiudi}
          className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="size-6" />
        </button>
      </div>

      <div
        ref={zona}
        className="relative grid flex-1 touch-none place-items-center overflow-hidden"
        onWheel={(e) => {
          const r = zona.current?.getBoundingClientRect();
          if (!r) return;
          porta(
            scalaRef.current * (e.deltaY < 0 ? 1.15 : 1 / 1.15),
            e.clientX - (r.left + r.width / 2),
            e.clientY - (r.top + r.height / 2),
          );
        }}
        onPointerDown={(e) => {
          presa.current = {
            x: e.clientX - scostamento.x,
            y: e.clientY - scostamento.y,
          };
          mosso.current = false;
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = presa.current;
          if (!p) return;
          const x = e.clientX - p.x;
          const y = e.clientY - p.y;
          if (Math.abs(x - scostamento.x) + Math.abs(y - scostamento.y) > 3) {
            mosso.current = true;
          }
          setScostamento({ x, y });
        }}
        onPointerUp={() => {
          presa.current = null;
        }}
        // Un clic a vuoto chiude, un trascinamento no: senza la distinzione
        // ogni spostamento dell'immagine chiuderebbe il visore.
        onClick={() => {
          if (!mosso.current) onChiudi();
        }}
      >
        <ImgSemplice
          src={src}
          alt={t("common.image")}
          testid="anteprima-grande-foto"
          draggable={false}
          style={{
            width: Math.max(1, Math.round(larghezza * scala)),
            height: Math.max(1, Math.round(altezza * scala)),
            transform: `translate(${scostamento.x}px, ${scostamento.y}px)`,
          }}
          className={`max-w-none cursor-grab select-none bg-[length:8px_8px] active:cursor-grabbing ${SCACCHIERA} ${
            scala ? "" : "invisible"
          }`}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2 px-4 pb-4">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full bg-white/95 px-2 py-1.5">
          <button
            type="button"
            data-testid="anteprima-zoom-meno"
            aria-label={t("footer.zoomOut")}
            title={t("footer.zoomOut")}
            onClick={() => porta(scalaRef.current / 1.25)}
            className={tondo}
          >
            <Minus className="size-4" />
          </button>
          <span
            data-testid="anteprima-percentuale"
            className="w-16 text-center text-[14px] font-semibold tabular-nums text-slate-900"
          >
            {Math.round(scala * 100)}%
          </span>
          <button
            type="button"
            data-testid="anteprima-zoom-piu"
            aria-label={t("footer.zoomIn")}
            title={t("footer.zoomIn")}
            onClick={() => porta(scalaRef.current * 1.25)}
            className={tondo}
          >
            <Plus className="size-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button
            type="button"
            data-testid="anteprima-adatta"
            onClick={() => {
              scalaRef.current = adatta;
              setScala(adatta);
              setScostamento({ x: 0, y: 0 });
            }}
            className={bottone}
          >
            {t("footer.zoomFit")}
          </button>
          <button
            type="button"
            data-testid="anteprima-reale"
            onClick={() => porta(1)}
            className={bottone}
          >
            100%
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
