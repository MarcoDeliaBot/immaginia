// ─────────────────────────────────────────────────────────────────────────────
// IL CATALOGO LUNGO: 221.598 icone da 94 collezioni Iconify (censimento
// bucket 1 di docs/RICERCA-APPS.md — 28/8/2026).
//
// ── PERCHE' LA RETE, E PERCHE' QUESTA LISTA ──
// La libreria locale (12.294 icone in `icone-licenze.ts`) vive nei pacchetti
// npm: zero rete, ma cresce solo ricompilando. Iconify e` il contrario: un
// indice unico su ~150 collezioni open source, interrogabile al volo. Il
// pannello cerca su ENTRAMBI: la locale risponde sempre (anche offline),
// questa allunga il catalogo di un fattore ~18. L'allegato OFL del 29/8
// (voce 251) aggiunge 7 collezioni di nicchia sotto i 500 icone, esenti
// dalla soglia di proposito: il loro valore è proprio la nicchia (meteo,
// accademico, mappe).
//
// ⚠️ La ricerca NON copre Iconify tutto: copre QUESTA lista — sole collezioni
// con licenza aperta e permissiva (Apache-2.0 · CC0-1.0 · ISC · MIT · OFL-1.1), scartate quelle copy-left o
// "custom". Non e` pudore: e` lo stesso contratto di `icone-licenze.ts` —
// ogni icona che finisce su un foglio esporta in PNG/PDF, e chi la usa deve
// potere dire da dove viene e con che licenza, senza un parere legale a
// ricerca. La stessa regola del pannello: l'attribuzione e` un ELENCO, non una
// frase vaga.
//
// ── DA DOVE VENGONO I VALORI (letti nella fonte, non stimati) ──
// `https://api.iconify.design/collections` il 28/8/2026: per ogni collezione
// il `total` dichiarato dall'API e il token SPDX della sua licenza. Sono
// ammesse collezioni da 500 icone in su: sotto, set di nicchia che la
// ricerca copre poco e la tabella paga in byte. Il numero cresce da solo
// (le collezioni si aggiornano); il totale qui e` una FOTOGRAFIA — per
// aggiornarla si rigenera la tabella dalla stessa fonte, non si "aggiustano"
// i numeri a mano.
// ─────────────────────────────────────────────────────────────────────────────

export type CollezioneIconify = {
  /** Il prefisso Iconify (`mdi` in `mdi:cloud`). */
  prefisso: string;
  /** Il nome della collezione, come lo scrive l'API. */
  nome: string;
  /** Token SPDX, ESATTO: si mostra cosi', non si traduce e non si abbrevia. */
  licenza: string;
  /** Quante icone porta, dal `total` dell'API il 28/8/2026. */
  icone: number;
};

/** Le licenze ammesse: il filtro e` qui, a vista, non dentro una chiamata. */
export const LICENZE_PERMESSE: readonly string[] = [
  "MIT",
  "Apache-2.0",
  "CC0-1.0",
  "ISC",
  "Unlicense",
  // Voce 251: Marco ha confermato l'apertura alle collezioni di nicchia OFL.
  "OFL-1.1",
];

export const COLLEZIONI_ICONIFY: readonly CollezioneIconify[] = [
  { prefisso: "fluent", nome: "Fluent UI System Icons", licenza: "MIT", icone: 19757 },
  { prefisso: "material-symbols-light", nome: "Material Symbols Light", licenza: "Apache-2.0", icone: 15662 },
  { prefisso: "material-symbols", nome: "Material Symbols", licenza: "Apache-2.0", icone: 15597 },
  { prefisso: "ic", nome: "Google Material Icons", licenza: "Apache-2.0", icone: 10955 },
  { prefisso: "ph", nome: "Phosphor", licenza: "MIT", icone: 9072 },
  { prefisso: "mdi", nome: "Material Design Icons", licenza: "Apache-2.0", icone: 7447 },
  { prefisso: "reicon", nome: "Reicon", licenza: "MIT", icone: 6586 },
  { prefisso: "tabler", nome: "Tabler Icons", licenza: "MIT", icone: 6184 },
  { prefisso: "hugeicons", nome: "Huge Icons", licenza: "MIT", icone: 5065 },
  { prefisso: "thesvg-color", nome: "theSVG Color", licenza: "MIT", icone: 4845 },
  { prefisso: "token-branded", nome: "Web3 Icons Branded", licenza: "MIT", icone: 4077 },
  { prefisso: "boxicons", nome: "Boxicons", licenza: "MIT", icone: 3768 },
  { prefisso: "thesvg", nome: "theSVG", licenza: "MIT", icone: 3747 },
  { prefisso: "noto", nome: "Noto Emoji", licenza: "Apache-2.0", icone: 3710 },
  { prefisso: "simple-icons", nome: "Simple Icons", licenza: "CC0-1.0", icone: 3453 },
  { prefisso: "glyphs", nome: "Glyphs", licenza: "MIT", icone: 3452 },
  { prefisso: "mingcute", nome: "MingCute Icon", licenza: "Apache-2.0", icone: 3320 },
  { prefisso: "ri", nome: "Remix Icon", licenza: "Apache-2.0", icone: 3188 },
  { prefisso: "fluent-emoji-flat", nome: "Fluent Emoji Flat", licenza: "MIT", icone: 3145 },
  { prefisso: "fluent-emoji", nome: "Fluent Emoji", licenza: "MIT", icone: 3126 },
  { prefisso: "icon-park-outline", nome: "IconPark Outline", licenza: "Apache-2.0", icone: 2658 },
  { prefisso: "icon-park", nome: "IconPark", licenza: "Apache-2.0", icone: 2658 },
  { prefisso: "mynaui", nome: "Myna UI Icons", licenza: "MIT", icone: 2620 },
  { prefisso: "carbon", nome: "Carbon", licenza: "Apache-2.0", icone: 2590 },
  { prefisso: "pinhead", nome: "Pinhead Map Icons", licenza: "CC0-1.0", icone: 2550 },
  { prefisso: "tdesign", nome: "TDesign Icons", licenza: "MIT", icone: 2356 },
  { prefisso: "noto-v1", nome: "Noto Emoji (v1)", licenza: "Apache-2.0", icone: 2162 },
  { prefisso: "bi", nome: "Bootstrap Icons", licenza: "MIT", icone: 2078 },
  { prefisso: "healthicons", nome: "Health Icons", licenza: "MIT", icone: 2042 },
  { prefisso: "griddy-icons", nome: "Griddy Icons", licenza: "MIT", icone: 2010 },
  { prefisso: "icon-park-solid", nome: "IconPark Solid", licenza: "Apache-2.0", icone: 1947 },
  { prefisso: "icon-park-twotone", nome: "IconPark TwoTone", licenza: "Apache-2.0", icone: 1944 },
  { prefisso: "logos", nome: "SVG Logos", licenza: "CC0-1.0", icone: 1880 },
  { prefisso: "token", nome: "Web3 Icons", licenza: "MIT", icone: 1784 },
  { prefisso: "lucide", nome: "Lucide", licenza: "ISC", icone: 1780 },
  { prefisso: "fluent-mdl2", nome: "Fluent UI MDL2", licenza: "MIT", icone: 1735 },
  { prefisso: "iconoir", nome: "Iconoir", licenza: "MIT", icone: 1671 },
  { prefisso: "fluent-emoji-high-contrast", nome: "Fluent Emoji High Contrast", licenza: "MIT", icone: 1595 },
  { prefisso: "vscode-icons", nome: "VSCode Icons", licenza: "MIT", icone: 1580 },
  { prefisso: "la", nome: "Line Awesome", licenza: "Apache-2.0", icone: 1544 },
  { prefisso: "ix", nome: "Siemens Industrial Experience Icons", licenza: "MIT", icone: 1479 },
  { prefisso: "ion", nome: "IonIcons", licenza: "MIT", icone: 1357 },
  { prefisso: "famicons", nome: "Famicons", licenza: "MIT", icone: 1342 },
  { prefisso: "si", nome: "Sargam Icons", licenza: "MIT", icone: 1299 },
  { prefisso: "heroicons", nome: "HeroIcons", licenza: "MIT", icone: 1288 },
  { prefisso: "f7", nome: "Framework7 Icons", licenza: "MIT", icone: 1253 },
  { prefisso: "line-md", nome: "Material Line Icons", licenza: "MIT", icone: 1218 },
  { prefisso: "uil", nome: "Unicons", licenza: "Apache-2.0", icone: 1215 },
  { prefisso: "teenyicons", nome: "Teenyicons", licenza: "MIT", icone: 1200 },
  { prefisso: "dinkie-icons", nome: "Dinkie Icons", licenza: "MIT", icone: 1198 },
  { prefisso: "clarity", nome: "Clarity", licenza: "MIT", icone: 1103 },
  { prefisso: "mage", nome: "Mage Icons", licenza: "Apache-2.0", icone: 1042 },
  { prefisso: "pixelarticons", nome: "Pixelarticons", licenza: "MIT", icone: 1036 },
  { prefisso: "devicon", nome: "Devicon", licenza: "MIT", icone: 1036 },
  { prefisso: "fxemoji", nome: "Firefox OS Emoji", licenza: "Apache-2.0", icone: 1034 },
  { prefisso: "stash", nome: "Stash Icons", licenza: "MIT", icone: 982 },
  { prefisso: "jam", nome: "Jam Icons", licenza: "MIT", icone: 940 },
  { prefisso: "garden", nome: "Garden SVG Icons", licenza: "Apache-2.0", icone: 932 },
  { prefisso: "file-icons", nome: "File Icons", licenza: "ISC", icone: 930 },
  { prefisso: "qlementine-icons", nome: "Qlementine Icons", licenza: "MIT", icone: 905 },
  { prefisso: "material-icon-theme", nome: "Material Icon Theme", licenza: "MIT", icone: 904 },
  { prefisso: "fluent-color", nome: "Fluent UI System Color Icons", licenza: "MIT", icone: 890 },
  { prefisso: "glyphs-poly", nome: "Glyphs Poly", licenza: "MIT", icone: 863 },
  { prefisso: "ant-design", nome: "Ant Design Icons", licenza: "MIT", icone: 848 },
  { prefisso: "cib", nome: "CoreUI Brands", licenza: "CC0-1.0", icone: 830 },
  { prefisso: "bx", nome: "BoxIcons v2", licenza: "MIT", icone: 814 },
  { prefisso: "gravity-ui", nome: "Gravity UI Icons", licenza: "MIT", icone: 799 },
  { prefisso: "majesticons", nome: "Majesticons", licenza: "MIT", icone: 760 },
  { prefisso: "devicon-plain", nome: "Devicon Plain", licenza: "MIT", icone: 755 },
  { prefisso: "flowbite", nome: "Flowbite Icons", licenza: "MIT", icone: 751 },
  { prefisso: "octicon", nome: "Octicons", licenza: "MIT", icone: 743 },
  { prefisso: "lsicon", nome: "Lsicon", licenza: "MIT", icone: 716 },
  { prefisso: "gg", nome: "css.gg", licenza: "MIT", icone: 704 },
  { prefisso: "bxs", nome: "BoxIcons v2 Solid", licenza: "MIT", icone: 665 },
  { prefisso: "catppuccin", nome: "Catppuccin Icons", licenza: "MIT", icone: 656 },
  { prefisso: "memory", nome: "Memory Icons", licenza: "Apache-2.0", icone: 651 },
  { prefisso: "vaadin", nome: "Vaadin Icons", licenza: "Apache-2.0", icone: 636 },
  { prefisso: "grommet-icons", nome: "Grommet Icons", licenza: "Apache-2.0", icone: 636 },
  { prefisso: "circle-flags", nome: "Circle Flags", licenza: "MIT", icone: 634 },
  { prefisso: "at-icons", nome: "@icons", licenza: "MIT", icone: 618 },
  { prefisso: "fontisto", nome: "Fontisto", licenza: "MIT", icone: 615 },
  { prefisso: "lineicons", nome: "Lineicons", licenza: "MIT", icone: 606 },
  { prefisso: "marketeq", nome: "Marketeq", licenza: "MIT", icone: 590 },
  { prefisso: "temaki", nome: "Temaki", licenza: "CC0-1.0", icone: 557 },
  { prefisso: "proicons", nome: "ProIcons", licenza: "MIT", icone: 544 },
  { prefisso: "flag", nome: "Flag Icons", licenza: "MIT", icone: 542 },
  { prefisso: "vadivam", nome: "Vadivam", licenza: "MIT", icone: 508 },
  // ── Allegato OFL-1.1 (voce 251, decisione di Marco del 29/8/2026) ──
  // Sette collezioni, 2.634 icone: la fotografia API del 29/8/2026. Sotto la
  // soglia da 500 di proposito — vedi l'intestazione. Licenza OFL-1.1 ESATTA
  // come la scrive l'API (non "OFL"): il pannello mostra il token.
  { prefisso: "picon", nome: "Pico-icon", licenza: "OFL-1.1", icone: 824 },
  { prefisso: "fa", nome: "Font Awesome 4", licenza: "OFL-1.1", icone: 678 },
  { prefisso: "el", nome: "Elusive Icons", licenza: "OFL-1.1", icone: 304 },
  { prefisso: "mdi-light", nome: "Material Design Light", licenza: "OFL-1.1", icone: 284 },
  { prefisso: "wi", nome: "Weather Icons", licenza: "OFL-1.1", icone: 219 },
  { prefisso: "map", nome: "Map Icons", licenza: "OFL-1.1", icone: 167 },
  { prefisso: "academicons", nome: "Academicons", licenza: "OFL-1.1", icone: 158 },
];

/** La fotografia del catalogo, derivata dalla tabella invece che riscritta. */
export const TOTALE_ICONE_ICONIFY = COLLEZIONI_ICONIFY.reduce(
  (somma, c) => somma + c.icone,
  0,
);

/** I token SPDX distinti, per la nota licenze del pannello. */
export const LICENZE_DISTINTE_ICONIFY = Array.from(
  new Set(COLLEZIONI_ICONIFY.map((c) => c.licenza)),
).join(" · ");

const PER_PREFISSO = new Map(COLLEZIONI_ICONIFY.map((c) => [c.prefisso, c]));

const API_ICONIFY = "https://api.iconify.design";

/** Quante icone si chiedono (e si mostrano) per ricerca: come la libreria locale. */
export const LIMITE_RICERCA_ICONIFY = 48;

/**
 * L'URL di ricerca, con i prefissi ammessi gia` nell'API: il filtro licenze
 * NON puo` dipendere solo da come l'API risponde — ma chiederle tutte e
 * scartare dopo e` traffico sprecato. Si fa prima a non chiederle.
 */
export const urlRicercaIconify = (query: string): string =>
  `${API_ICONIFY}/search?query=${encodeURIComponent(query)}` +
  `&limit=${LIMITE_RICERCA_ICONIFY}` +
  `&prefixes=${COLLEZIONI_ICONIFY.map((c) => c.prefisso).join(",")}`;

/**
 * Solo id della forma `prefisso:nome` con prefisso ammesso. L'API non e` una
 * frontiera: la lista qui dentro e` il filtro vero (la ricerca con
 * `prefixes=` e` solo il risparmio di banda).
 */
export const filtraRisultatoIconify = (ids: readonly string[]): string[] =>
  ids.filter((id) => PER_PREFISSO.has(prefissoDi(id)));

/**
 * L'SVG dell'icona, col colore della tela gia` dentro: l'API sostituisce
 * `currentColor` cosi` il gruppo fabric nasce colorato come le altre icone
 * (`#1A1533`, lo stesso di `addIcon`). `null` se il prefisso non e` ammesso.
 */
export const urlSvgIconify = (
  id: string,
  colore = "#1A1533",
): string | null => {
  const prefisso = prefissoDi(id);
  if (!prefisso || !PER_PREFISSO.has(prefisso)) return null;
  const nome = id.slice(prefisso.length + 1);
  if (!/^[a-z0-9-]+$/i.test(nome)) return null;
  return (
    `${API_ICONIFY}/${prefisso}/${nome}.svg` +
    `?color=${encodeURIComponent(colore)}&height=140`
  );
};

/** L'anteprima nel pannello: grigio-viola come le tile accanto. */
export const coloreAnteprimaIconify = "#453F5C";

/** `prefisso · Nome · SPDX` — il titolo che dice da dove viene l'icona. */
export const descrizioneIconify = (id: string): string => {
  const c = PER_PREFISSO.get(prefissoDi(id));
  return c ? `${id} · ${c.nome} · ${c.licenza}` : id;
};

/** Il nome senza prefisso (`cloud` in `mdi:cloud`): l'etichetta dell'oggetto. */
export const nomeIconaIconify = (id: string): string =>
  id.slice(prefissoDi(id).length + 1);

/** Il prefisso di un id `prefisso:nome`, o stringa vuota se la forma non torna. */
const prefissoDi = (id: string): string => {
  const pos = id.indexOf(":");
  if (pos <= 0 || pos === id.length - 1) return "";
  return /^[a-z0-9-]+$/i.test(id.slice(0, pos)) ? id.slice(0, pos) : "";
};
