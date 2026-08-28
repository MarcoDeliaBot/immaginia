// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNAPOSTO NELLE ANTEPRIME DEI PANNELLI (voce 187, criterio 2: «stesso
// disegno nell'anteprima e sul foglio: se vale in un posto solo e' peggio di
// non averlo»). Stesso pittogramma, stessi colori e stesse proporzioni del
// canvas che dipinge `frame-placeholder.ts`: chi apre il pannello Cornici vede
// esattamente cio' che cadra' sul foglio. Ritagliato dalla sagoma: su una
// stella il pittogramma non sborda dalle punte.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import { useId } from "react";

import {
  SEGNAPOSTO_BORDO,
  SEGNAPOSTO_PIU,
  SEGNAPOSTO_RIPIENO,
  SEGNAPOSTO_SFONDO_ALTO,
  SEGNAPOSTO_SFONDO_BASSO,
  SEGNAPOSTO_STELLA,
  SEGNAPOSTO_TESTO_MUTO,
} from "@/features/editor/utils/frame-placeholder";

export const SegnapostoSvg = ({
  path,
  w,
  h,
  riferimento,
}: {
  path: string;
  w: number;
  h: number;
  /** BUG 24/8: nei gruppi di lettere e cifre, la larghezza del glifo piu'
      largo della sezione. Confrontandosi tutti sulla stessa larghezza di
      riferimento, ogni glifo appare alla STESSA scala nella sua cella —
      la W non sembra piu' grande delle altre. */
  riferimento?: number;
}) => {
  const larghezza = riferimento && riferimento >= w ? riferimento : w;
  // l'id della clip deve essere unico per istanza: due anteprime nella stessa
  // pagina condividerebbero il riferimento e la prima sagoma ritaglierebbe tutti.
  const idClip = `segnaposto-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const lato = Math.max(24, Math.min(w, h) * 0.42);
  const gw = lato;
  const gh = lato * 0.875;
  const cx = larghezza / 2;
  const cy = h / 2;
  const idGrad = `grad-${idClip}`;
  const spessore = Math.max(1.2, lato / 70);

  const card = (
    x: number,
    y: number,
    cw: number,
    ch: number,
    r: number,
  ) =>
    `M ${x + r} ${y} A ${r} ${r} 0 0 1 ${x + cw - r} ${y} A ${r} ${r} 0 0 1 ${x + cw} ${y + r} L ${x + cw} ${y + ch - r} A ${r} ${r} 0 0 1 ${x + cw - r} ${y + ch} L ${x + r} ${y + ch} A ${r} ${r} 0 0 1 ${x} ${y + ch - r} L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;

  return (
    <svg
      viewBox={`-6 -6 ${larghezza + 12} ${h + 12}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={idClip}>
          <path d={path} transform={`translate(${(larghezza - w) / 2} 0)`} />
        </clipPath>
        <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={SEGNAPOSTO_SFONDO_ALTO} />
          <stop offset="100%" stopColor={SEGNAPOSTO_SFONDO_BASSO} />
        </linearGradient>
      </defs>
      <rect
        x={(larghezza - w) / 2}
        y={0}
        width={w}
        height={h}
        fill={`url(#${idGrad})`}
        transform={`translate(${(larghezza - w) / 2} 0)`}
      />
      <g
        clipPath={`url(#${idClip})`}
        transform={`translate(${cx - gw / 2} ${cy - gh / 2})`}
      >
        {/* la card dietro, ruotata: un segno grafico, non un foglio */}
        <g transform={`rotate(-6 ${gw * 0.46} ${gh * 0.34})`}>
          <path
            d={card(gw * 0.2, gh * 0.03, gw * 0.52, gh * 0.62, gw * 0.08)}
            fill="rgba(255,255,255,.55)"
            stroke="#B7D2FA"
            strokeWidth={spessore}
          />
        </g>
        {/* la card davanti, col paesaggio */}
        <g transform={`rotate(1 ${gw * 0.44} ${gh * 0.46})`}>
          <path
            d={card(gw * 0.15, gh * 0.11, gw * 0.58, gh * 0.7, gw * 0.08)}
            fill="rgba(255,255,255,.92)"
            stroke="#7EA9EF"
            strokeWidth={spessore}
          />
          <rect
            x={gw * 0.22}
            y={gh * 0.2}
            width={gw * 0.44}
            height={gh * 0.44}
            rx={gw * 0.05}
            fill={SEGNAPOSTO_RIPIENO}
          />
          <circle cx={gw * 0.32} cy={gh * 0.32} r={gw * 0.045} fill={SEGNAPOSTO_STELLA} />
          <path
            d={`M ${gw * 0.23} ${gh * 0.58} Q ${gw * 0.38} ${gh * 0.38} ${gw * 0.46} ${gh * 0.5} L ${gw * 0.6} ${gh * 0.62} L ${gw * 0.23} ${gh * 0.62} Z`}
            fill="#B9D4FC"
          />
        </g>
        {/* il bottone «+»: il blu della funzione aggiungi */}
        <circle
          cx={gw * 0.72}
          cy={gh * 0.72}
          r={lato * 0.16}
          fill="#F7FBFF"
          stroke="#B7D2FA"
          strokeWidth={spessore}
        />
        <path
          d={`M ${gw * 0.72 - lato * 0.07} ${gh * 0.72} H ${gw * 0.72 + lato * 0.07} M ${gw * 0.72} ${gh * 0.72 - lato * 0.07} V ${gh * 0.72 + lato * 0.07}`}
          stroke={SEGNAPOSTO_PIU}
          strokeWidth={Math.max(1.6, lato / 34)}
          strokeLinecap="round"
        />
        {/* le sparkle: tre, asimmetriche */}
        <path
          d={`M ${gw * 1.02} ${gh * 0.06} q 0 ${lato * 0.05} ${lato * 0.05} ${lato * 0.05} q ${-lato * 0.05} 0 ${-lato * 0.05} ${lato * 0.05} q 0 ${-lato * 0.05} ${-lato * 0.05} ${-lato * 0.05} q ${lato * 0.05} 0 ${lato * 0.05} ${-lato * 0.05} Z`}
          fill={SEGNAPOSTO_STELLA}
          opacity={0.8}
        />
        <circle cx={gw * 0.02} cy={gh * 0.55} r={lato * 0.025} fill={SEGNAPOSTO_STELLA} opacity={0.65} />
        <circle cx={gw * 0.9} cy={gh * 0.02} r={lato * 0.02} fill={SEGNAPOSTO_STELLA} opacity={0.55} />
      </g>
      {/* il bordo tratteggiato segue la sagoma, come sul foglio */}
      <path
        d={path}
        transform={`translate(${(larghezza - w) / 2} 0)`}
        fill="none"
        stroke={SEGNAPOSTO_BORDO}
        strokeWidth={Math.max(1.2, lato / 45)}
        strokeDasharray="7 6"
        strokeLinecap="round"
      />
      {/* il sussurro per chi non riconosce il pittogramma (solo anteprime alte) */}
      {h >= 120 && (
        <text
          x={larghezza / 2}
          y={h - 8}
          textAnchor="middle"
          fontSize={11}
          fill={SEGNAPOSTO_TESTO_MUTO}
          fontFamily="system-ui, sans-serif"
        >
          + Immagine
        </text>
      )}
    </svg>
  );
};
