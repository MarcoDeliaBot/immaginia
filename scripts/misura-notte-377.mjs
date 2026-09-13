// MISURA 377 — i rapporti di contrasto della palette notturna candidata.
// Stessa formula della sonda (WCAG 2.x su RGB), usata in fase di progetto:
// ogni coppia «testo / superficie effettiva» delle sezioni landing deve fare
// ≥ 4,5 (o ≥ 3,0 se grande). Le superfici composte (topnav al 82%, velature
// soft) vengono composte qui come le compone la tela della sonda.
const L = (hex) => {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  const f = (x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const mix = (sopra, sotto, alfa) => {
  const p = (h) => [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16));
  const a = p(sopra), b = p(sotto);
  return "#" + a.map((v, i) => Math.round(v * alfa + b[i] * (1 - alfa)).toString(16).padStart(2, "0")).join("").toUpperCase();
};
const rapporto = (testo, fondo) => {
  const [a, b] = [L(testo), L(fondo)].sort((x, y) => y - x);
  return +((a + 0.05) / (b + 0.05)).toFixed(2);
};
const hsl = (h, s, l) => {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(255 * x).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`.toUpperCase();
};

// ── LA PALETTE NOTTURA CANDIDATA (allineata alla notte dell'app) ──
const notte = {
  bg: hsl(250, 42, 11),        // la --background dell'app (250 42% 11%)
  surface: hsl(250, 40, 14),   // la --card dell'app (250 40% 14%)
  surface2: hsl(250, 30, 18),
  fg: hsl(260, 20, 96),        // la --foreground dell'app
  muted: hsl(255, 16, 76),
  faint: hsl(255, 14, 67),
  border: hsl(255, 25, 24),    // la --border dell'app
  border2: hsl(255, 22, 30),
  magiaTesto: hsl(262, 83, 76), // la --marchio-testo dell'app (misurata 7,21)
  scintilla: "#FFB13D",
  scintillaNotte: hsl(36, 100, 68),
  em1: hsl(258, 100, 71),      // il gradiente .em di notte (era #6C3BFF)
  em2: hsl(293, 74, 63),       // (era #C026D3)
};
const giorno = {
  bg: "#FAF8F5", surface: "#FFFFFF", surface2: "#F5F2FB", fg: "#1A1533",
  muted: "#6E6A85", faint: "#6F6B86", magia: "#7C3AED", em1: "#6C3BFF", em2: "#C026D3",
};
console.log("hex notturni:", JSON.stringify(notte, null, 1));

const righe = [];
const coppia = (sezione, cosa, testo, fondo, minimo = 4.5) => {
  const r = rapporto(testo, fondo);
  righe.push({ sezione, cosa, testo, fondo, r, minimo, ok: r >= minimo });
};

// ── superfici composte ──
const topnavNotte = mix(notte.bg, notte.bg, 0.82); // carta 82% su bg: stessa carta
const pillMagiaNotte = mix("#7C3AED", notte.surface, 0.10);
const pillScintillaNotte = mix("#FFB13D", notte.surface, 0.18);

// topnav + hero + sezioni: testo/superficie
for (const [nome, sup] of [["bg", notte.bg], ["surface", notte.surface], ["surface-2", notte.surface2], ["topnav", topnavNotte]]) {
  coppia("generico", `fg su ${nome}`, notte.fg, sup);
  coppia("generico", `muted su ${nome}`, notte.muted, sup);
  coppia("generico", `faint su ${nome}`, notte.faint, sup);
  coppia("generico", `magia-testo su ${nome}`, notte.magiaTesto, sup);
}
coppia("hero", "h1 (fg) su bg", notte.fg, notte.bg);
coppia("hero", "h1 .em estremo 1 su bg", notte.em1, notte.bg);
coppia("hero", "h1 .em estremo 2 su bg", notte.em2, notte.bg);
coppia("hero", "lead (muted) su bg", notte.muted, notte.bg);
coppia("hero", "nota (muted) su bg", notte.muted, notte.bg);
coppia("hero", "badge: #39218D su #F0EAFF (chip fisso)", "#39218D", "#F0EAFF");
coppia("hero", "play: fg su surface", notte.fg, notte.surface);
coppia("eyebrow", "magia-testo su bg", notte.magiaTesto, notte.bg);
coppia("bottoni", "bianco su gradiente magia (estremo scuro #7C3AED)", "#FFFFFF", "#7C3AED");
coppia("bottoni", "bianco su gradiente magia (estremo chiaro #C026D3)", "#FFFFFF", "#C026D3");
coppia("bottoni", "btn-solid notte: fg su surface", notte.fg, notte.surface);
coppia("pill", "magia-testo su velatura magia/surface", notte.magiaTesto, pillMagiaNotte);
coppia("pill", "scintilla-notte su velatura scintilla/surface", notte.scintillaNotte, pillScintillaNotte);
coppia("benefits", "h4 (fg) su strip (surface)", notte.fg, notte.surface);
coppia("benefits", "p (muted) su strip (surface)", notte.muted, notte.surface);
coppia("mockup", "TESTA PINNATA: #1A1533 su #FFFFFF", "#1A1533", "#FFFFFF");
coppia("mockup", "TESTA PINNATA: #6E6A85 su #FFFFFF", "#6E6A85", "#FFFFFF");
coppia("mockup", "TESTA PINNATA: #6F6B86 su #FFFFFF", "#6F6B86", "#FFFFFF");
coppia("free-card", "h3 (fg) su surface", notte.fg, notte.surface);
coppia("free-card", "p (muted) su surface", notte.muted, notte.surface);
coppia("free-card", "lnk (magia-testo) su surface", notte.magiaTesto, notte.surface);
coppia("fmt", "magia-testo su surface (8px)", notte.magiaTesto, notte.surface);
coppia("template", "cap (muted) su surface", notte.muted, notte.surface);
coppia("template", "cap span (fg) su surface", notte.fg, notte.surface);
coppia("pricing", "h3 (muted) su surface", notte.muted, notte.surface);
coppia("pricing", "prezzo (fg) su surface", notte.fg, notte.surface);
coppia("pricing", "li (fg) su surface", notte.fg, notte.surface);
coppia("pricing", "plan.pro: #EDE9F6 su #1A1533 (fisso)", "#EDE9F6", "#1A1533");
coppia("pricing", "plan.pro: #C9BEEB su #1A1533 (fisso)", "#C9BEEB", "#1A1533");
coppia("pricing", "plan.pro: #B7ACD9 su #1A1533 (fisso)", "#B7ACD9", "#1A1533");
coppia("close-cta", "bianco su #1A1533 (fisso)", "#FFFFFF", "#1A1533");
coppia("close-cta", "#C9C0E4 su #1A1533 (fisso)", "#C9C0E4", "#1A1533");
coppia("footer", "#C9C4DD su #1A1533 (fisso)", "#C9C4DD", "#1A1533");
coppia("footer", "h4 #8B84A8 su #1A1533 (fisso)", "#8B84A8", "#1A1533");
coppia("footer", "#9A93B8 su #1A1533 (fisso)", "#9A93B8", "#1A1533");
coppia("notte-tailwind", "muted-foreground #94A3B8 su bg (briciole ecc.)", "#94A3B8", notte.bg);
coppia("giorno (intatto)", "muted su carta", giorno.muted, giorno.bg);
coppia("giorno (intatto)", "magia su carta", giorno.magia, giorno.bg);

let ko = 0;
for (const r of righe) {
  const esito = r.ok ? "OK " : "❌ ";
  if (!r.ok) ko += 1;
  console.log(`${esito} ${String(r.r).padStart(5)} (≥${r.minimo})  ${r.sezione} · ${r.cosa}  [${r.testo} su ${r.fondo}]`);
}
console.log(`\n${righe.length - ko}/${righe.length} coppie sopra soglia`);
