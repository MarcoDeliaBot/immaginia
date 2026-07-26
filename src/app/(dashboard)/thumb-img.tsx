// ─────────────────────────────────────────────────────────────────────────────
// L'UNICO `<img>` grezzo della Dashboard (27/7).
//
// Le miniature dei progetti NON possono passare da `next/image`: sono `data:`
// URL o URL di storage arbitrarie, cioè esattamente i due casi che
// l'ottimizzatore di Next non gestisce senza configurare ogni host a mano. Il
// tag grezzo è la scelta giusta, e va disattivata la regola.
//
// Il punto è che la disattivazione stia in **un** posto. Erano due (griglia e
// lista dei progetti) e con il Cockpit sarebbero diventate tre: il budget
// bloccante di `scripts/check-quality-budgets.mjs` mi ha fermato al 48 su 47, e
// ha fatto bene. La regola del progetto è che una funzione nuova **paga il suo
// posto** invece di alzare il tetto — quindi le tre sono diventate una, e il
// tetto è sceso con lei.
// ─────────────────────────────────────────────────────────────────────────────

interface ThumbImgProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export const ThumbImg = ({ src, alt, className, style }: ThumbImgProps) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} className={className} style={style} loading="lazy" />
);
