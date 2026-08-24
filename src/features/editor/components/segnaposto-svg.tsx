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
  SEGNAPOSTO_INCHIOSTRO,
  SEGNAPOSTO_SFONDO,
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

  const lato = Math.max(24, Math.min(w, h) * 0.5);
  const x0 = (larghezza - lato) / 2;
  const y0 = (h - lato) / 2;
  const spessore = Math.max(2, lato / 24);
  const raggio = Math.max(2, lato / 12);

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
      </defs>
      <path
        d={path}
        fill={SEGNAPOSTO_SFONDO}
        transform={`translate(${(larghezza - w) / 2} 0)`}
      />
      <g
        clipPath={`url(#${idClip})`}
        stroke={SEGNAPOSTO_INCHIOSTRO}
        fill="none"
        strokeWidth={spessore}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x={x0} y={y0} width={lato} height={lato} rx={raggio} />
        <circle
          cx={x0 + lato * 0.3}
          cy={y0 + lato * 0.3}
          r={lato * 0.1}
          fill={SEGNAPOSTO_INCHIOSTRO}
          stroke="none"
        />
        <path
          d={
            `M ${x0 + lato * 0.12} ${y0 + lato * 0.74} ` +
            `L ${x0 + lato * 0.4} ${y0 + lato * 0.44} ` +
            `L ${x0 + lato * 0.58} ${y0 + lato * 0.6} ` +
            `L ${x0 + lato * 0.76} ${y0 + lato * 0.4} ` +
            `L ${x0 + lato * 0.88} ${y0 + lato * 0.6}`
          }
        />
      </g>
    </svg>
  );
};
