// ─────────────────────────────────────────────────────────────────────────────
// RICOLORA L'AREA MASCHERATA (voce 113, incarico 302) — motore LOCALE.
//
// DENTRO la pennellata: la TINTA e la SATURAZIONE diventano quelle del
// colore scelto; la LUMINANZA di ogni pixel resta — luci e ombre sopravvivono
// al ricolor (quello che la voce chiede: «cambia colore senza toccare la
// forma»). Fuori dalla pennellata: nessun pixel cambia.
//
// Limite dichiarato: i pixel quasi neri o quasi bianchi (V≈0/1) non cambiano
// in modo percettibile — è la natura di una tinta a luminanza fissa.
// ─────────────────────────────────────────────────────────────────────────────

/** "#rrggbb" → [hue 0..360, saturation 0..1, value 0..1] */
export const hexToHsv = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error("colore non valido: atteso #rrggbb");
  const intero = parseInt(m[1], 16);
  const r = ((intero >> 16) & 255) / 255;
  const g = ((intero >> 8) & 255) / 255;
  const b = (intero & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = (60 * ((g - b) / delta) + 360) % 360;
    else if (max === g) hue = 60 * ((b - r) / delta) + 120;
    else hue = 60 * ((r - g) / delta) + 240;
  }
  return [hue, max === 0 ? 0 : delta / max, max];
};

/** [hue 0..360, sat 0..1, val 0..1] → [r, g, b] 0..255 */
export const hsvToRgb = (
  hue: number,
  sat: number,
  val: number,
): [number, number, number] => {
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let rgb: [number, number, number];
  if (hue < 60) rgb = [c, x, 0];
  else if (hue < 120) rgb = [x, c, 0];
  else if (hue < 180) rgb = [0, c, x];
  else if (hue < 240) rgb = [0, x, c];
  else if (hue < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const canale = (v: number) => Math.round((v + m) * 255);
  return [canale(rgb[0]), canale(rgb[1]), canale(rgb[2])];
};

const valorePixel = (r: number, g: number, b: number): number =>
  Math.max(r, g, b) / 255;

/**
 * Ricostruisce l'immagine con l'area mascherata ricolorata: la maschera
 * ( pennellata semitrasparente del pannello ) viene scalata alla tela
 * naturale e i pixel DENTRO (alpha ≥ 128) cambiano tinta tenendo la propria
 * luminanza. Ritorna il data URL PNG pronto per `setSrc`.
 */
export const ricoloraMascherato = (
  el: HTMLImageElement | HTMLCanvasElement,
  maschera: HTMLCanvasElement,
  colore: string,
): string => {
  const nw =
    (el as HTMLImageElement).naturalWidth || (el as HTMLCanvasElement).width;
  const nh =
    (el as HTMLImageElement).naturalHeight || (el as HTMLCanvasElement).height;
  if (!nw || !nh) throw new Error("immagine non ancora decodificata");

  const [hue, sat] = hexToHsv(colore);

  const tela = document.createElement("canvas");
  tela.width = nw;
  tela.height = nh;
  const ctx = tela.getContext("2d");
  if (!ctx) throw new Error("canvas 2d non disponibile");
  ctx.drawImage(el, 0, 0, nw, nh);

  const velo = document.createElement("canvas");
  velo.width = nw;
  velo.height = nh;
  const vctx = velo.getContext("2d");
  if (!vctx) throw new Error("canvas 2d non disponibile");
  vctx.drawImage(maschera, 0, 0, nw, nh);
  const md = vctx.getImageData(0, 0, nw, nh).data;

  let pixelMascherati = 0;
  const img = ctx.getImageData(0, 0, nw, nh);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (md[i + 3] < 128) continue;
    pixelMascherati++;
    const v = valorePixel(d[i], d[i + 1], d[i + 2]);
    const [r, g, b] = hsvToRgb(hue, sat, v);
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  console.log("[ricolor] pixel mascherati:", pixelMascherati, "su", nw * nh);
  ctx.putImageData(img, 0, 0);
  return tela.toDataURL("image/png");
};
