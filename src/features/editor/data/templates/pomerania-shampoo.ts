const OX = 63.5;
const OY = -263.5;
const at = (x: number, y: number) => ({ left: OX + x, top: OY + y });

const rect = (objectId: string, label: string, x: number, y: number, width: number, height: number, fill: string, rx = 0, stroke: string | null = null, strokeWidth = 0, selectable = true) => ({
  type: "rect", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  width, height, fill, stroke, strokeWidth, rx, ry: rx, opacity: 1,
  selectable, hasControls: selectable, objectId, label,
});

const circle = (objectId: string, label: string, x: number, y: number, diameter: number, fill: string, stroke: string | null = null, strokeWidth = 0) => ({
  type: "circle", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  width: diameter, height: diameter, radius: diameter / 2, fill, stroke, strokeWidth,
  opacity: 1, selectable: true, hasControls: true, objectId, label,
});

const ellipse = (objectId: string, label: string, x: number, y: number, width: number, height: number, fill: string, opacity = 1) => ({
  type: "ellipse", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  width, height, rx: width / 2, ry: height / 2, fill, stroke: null, strokeWidth: 0,
  opacity, selectable: true, hasControls: true, objectId, label,
});

const text = (objectId: string, label: string, x: number, y: number, width: number, value: string, fontSize: number, fill: string, fontFamily = "Poppins", fontWeight: number | string = 400, textAlign = "left", lineHeight = 1.16, charSpacing = 0, angle = 0) => ({
  type: "textbox", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  width, fill, stroke: null, strokeWidth: 0, fontFamily, fontWeight, fontSize,
  text: value, textAlign, lineHeight, charSpacing, angle, editable: true,
  selectable: true, hasControls: true, objectId, label,
});

const rule = (objectId: string, label: string, x: number, y: number, width: number, stroke: string, strokeWidth = 2) => ({
  type: "line", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  x1: 0, y1: 0, x2: width, y2: 0, width, height: 0, fill: null, stroke,
  strokeWidth, strokeDashArray: null, selectable: true, hasControls: true,
  objectId, label,
});

const image = (objectId: string, label: string, x: number, y: number, width: number, height: number, src: string) => ({
  type: "image", version: "5.3.0", originX: "left", originY: "top", ...at(x, y),
  width, height, scaleX: 1, scaleY: 1, angle: 0, opacity: 1, src,
  crossOrigin: "anonymous", filters: [], selectable: true, hasControls: true,
  objectId, label, name: label,
});

const dog = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MDAiIGhlaWdodD0iNjUwIiB2aWV3Qm94PSIwIDAgNTAwIDY1MCI+CjxkZWZzPgogPHJhZGlhbEdyYWRpZW50IGlkPSJmdXIiIGN4PSI0NSUiIGN5PSIzMCUiIHI9IjcwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZkY2EzIi8+PHN0b3Agb2Zmc2V0PSIuNTgiIHN0b3AtY29sb3I9IiNlZmI3NmIiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNjOTgxM2QiLz48L3JhZGlhbEdyYWRpZW50PgogPHJhZGlhbEdyYWRpZW50IGlkPSJjcmVhbSIgY3g9IjUwJSIgY3k9IjMwJSIgcj0iNzAlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmY5ZTkiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmMGQzYTAiLz48L3JhZGlhbEdyYWRpZW50PgogPGZpbHRlciBpZD0ic2hhZG93Ij48ZmVEcm9wU2hhZG93IGR4PSIwIiBkeT0iOCIgc3RkRGV2aWF0aW9uPSI4IiBmbG9vZC1jb2xvcj0iIzVhMzQyMCIgZmxvb2Qtb3BhY2l0eT0iLjIyIi8+PC9maWx0ZXI+CjwvZGVmcz4KPGcgZmlsdGVyPSJ1cmwoI3NoYWRvdykiPgogPHBhdGggZD0iTTgwIDUwMEMyMCA0NDAgNDUgMzMwIDEyMCAzMDBjLTM1LTcwIDgtMTYwIDEwMC0xNjggNTUtMTAwIDIwNS04NSAyNDcgMjggNzYgNDAgNTggMTY1IDcgMjA1IDQwIDExMC0zMiAyMTAtMTUxIDIwMC03NCA0My0xODggMjUtMjQzLTY1eiIgZmlsbD0idXJsKCNmdXIpIi8+CiA8cGF0aCBkPSJNNTYgNDU1Qy0xMiA0MTUgMTAgMzI1IDkwIDMxMmMtMjIgNjAtOCAxMTIgNDIgMTU0LTIwIDI1LTQ4IDIzLTc2LTExeiIgZmlsbD0iI2Q4OGI0MyIvPgogPHBhdGggZD0iTTE0NSAxODBsLTM4LTkxIDkyIDQ4eiIgZmlsbD0iI2NjN2IzOSIvPjxwYXRoIGQ9Ik0zNTAgMTQwbDc5LTU1LTI0IDEwMXoiIGZpbGw9IiNjYzdiMzkiLz4KIDxlbGxpcHNlIGN4PSIyNjUiIGN5PSIyNTAiIHJ4PSIxNDUiIHJ5PSIxMzIiIGZpbGw9InVybCgjZnVyKSIvPgogPGVsbGlwc2UgY3g9IjI2NSIgY3k9IjMwMCIgcng9Ijk2IiByeT0iODIiIGZpbGw9InVybCgjY3JlYW0pIi8+CiA8ZWxsaXBzZSBjeD0iMjA0IiBjeT0iMjQyIiByeD0iMTciIHJ5PSIyMiIgZmlsbD0iIzI1MTcwZiIvPjxlbGxpcHNlIGN4PSIzMjciIGN5PSIyNDIiIHJ4PSIxNyIgcnk9IjIyIiBmaWxsPSIjMjUxNzBmIi8+CiA8Y2lyY2xlIGN4PSIxOTkiIGN5PSIyMzYiIHI9IjUiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIzMjIiIGN5PSIyMzYiIHI9IjUiIGZpbGw9IiNmZmYiLz4KIDxlbGxpcHNlIGN4PSIyNjUiIGN5PSIyODUiIHJ4PSIyNSIgcnk9IjE5IiBmaWxsPSIjMmIxYTEyIi8+CiA8cGF0aCBkPSJNMjQwIDMxNnEyNSAyOCA1MCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiM0YjI4MWEiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CiA8cGF0aCBkPSJNMjUwIDMyM3ExNSA0NCAzMSAwcS0xNSAxOC0zMSAweiIgZmlsbD0iI2U5NmY3NCIvPgogPGVsbGlwc2UgY3g9IjE2NyIgY3k9IjMwNiIgcng9IjIwIiByeT0iMTAiIGZpbGw9IiNlOTk2OGYiIG9wYWNpdHk9Ii41NSIvPjxlbGxpcHNlIGN4PSIzNjMiIGN5PSIzMDYiIHJ4PSIyMCIgcnk9IjEwIiBmaWxsPSIjZTk5NjhmIiBvcGFjaXR5PSIuNTUiLz4KIDxwYXRoIGQ9Ik0xNzggNDY2cTIwIDEwMCA2NiA4OXExOC01Mi01LTEwNXoiIGZpbGw9InVybCgjY3JlYW0pIi8+CiA8cGF0aCBkPSJNMzAwIDQ1MHEtMjQgMTEwIDMwIDEwOXEzNy01NCAxMy0xMTJ6IiBmaWxsPSJ1cmwoI2NyZWFtKSIvPgo8L2c+Cjwvc3ZnPg==";
const bottle = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNTAiIGhlaWdodD0iNTAwIiB2aWV3Qm94PSIwIDAgMjUwIDUwMCI+CjxkZWZzPgogPGxpbmVhckdyYWRpZW50IGlkPSJnbGFzcyIgeDE9IjAiIHgyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM1YjI2MGIiLz48c3RvcCBvZmZzZXQ9Ii4zNSIgc3RvcC1jb2xvcj0iI2I2NWUxOCIvPjxzdG9wIG9mZnNldD0iLjciIHN0b3AtY29sb3I9IiM3YjMzMGUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMzYzE3MDYiLz48L2xpbmVhckdyYWRpZW50PgogPGxpbmVhckdyYWRpZW50IGlkPSJjYXAiIHgxPSIwIiB4Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTAxMDEwIi8+PHN0b3Agb2Zmc2V0PSIuNSIgc3RvcC1jb2xvcj0iIzQyNDI0MiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzEyMTIxMiIvPjwvbGluZWFyR3JhZGllbnQ+CiA8ZmlsdGVyIGlkPSJzIj48ZmVEcm9wU2hhZG93IGR4PSIwIiBkeT0iNyIgc3RkRGV2aWF0aW9uPSI3IiBmbG9vZC1jb2xvcj0iIzRhMjUxMCIgZmxvb2Qtb3BhY2l0eT0iLjI4Ii8+PC9maWx0ZXI+CjwvZGVmcz4KPGcgZmlsdGVyPSJ1cmwoI3MpIj4KIDxyZWN0IHg9IjczIiB5PSIxNSIgd2lkdGg9IjEwNCIgaGVpZ2h0PSI4NCIgcng9IjE4IiBmaWxsPSJ1cmwoI2NhcCkiLz4KIDxwYXRoIGQ9Ik02MiA5MmgxMjZsMTcgNTh2Mjk0cTAgMzUtMzUgMzVIODBxLTM1IDAtMzUtMzVWMTUweiIgZmlsbD0idXJsKCNnbGFzcykiLz4KIDxwYXRoIGQ9Ik02OSAxMTZoMTEybDkgMzRINjB6IiBmaWxsPSIjZDc4MzJlIiBvcGFjaXR5PSIuNjUiLz4KIDxyZWN0IHg9IjU2IiB5PSIxOTAiIHdpZHRoPSIxMzgiIGhlaWdodD0iMjIwIiByeD0iMTYiIGZpbGw9IiNmZmY3ZTgiLz4KIDx0ZXh0IHg9IjEyNSIgeT0iMjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iR2VvcmdpYSIgZm9udC1zaXplPSIyNSIgZm9udC13ZWlnaHQ9IjcwMCIgZmlsbD0iIzQ5MzEyOCI+UEVUIEdMT1c8L3RleHQ+CiA8dGV4dCB4PSIxMjUiIHk9IjI2MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEzIiBmaWxsPSIjOWE2ZDVhIj5ERUxJQ0FURSBTSEFNUE9PPC90ZXh0PgogPGNpcmNsZSBjeD0iMTI1IiBjeT0iMzI1IiByPSI0OCIgZmlsbD0iI2YyYzc5YiIvPgogPGNpcmNsZSBjeD0iMTA1IiBjeT0iMzE1IiByPSIxMyIgZmlsbD0iI2E5NjYzMCIvPjxjaXJjbGUgY3g9IjE0NSIgY3k9IjMxNSIgcj0iMTMiIGZpbGw9IiNhOTY2MzAiLz4KIDxlbGxpcHNlIGN4PSIxMjUiIGN5PSIzMzMiIHJ4PSIzMSIgcnk9IjI1IiBmaWxsPSIjZmZmMWQ0Ii8+CiA8Y2lyY2xlIGN4PSIxMTQiIGN5PSIzMjYiIHI9IjQiIGZpbGw9IiMyYjFhMTIiLz48Y2lyY2xlIGN4PSIxMzYiIGN5PSIzMjYiIHI9IjQiIGZpbGw9IiMyYjFhMTIiLz4KIDxlbGxpcHNlIGN4PSIxMjUiIGN5PSIzMzgiIHJ4PSI3IiByeT0iNSIgZmlsbD0iIzJiMWExMiIvPgogPHRleHQgeD0iMTI1IiB5PSIzOTAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiIgZm9udC13ZWlnaHQ9IjcwMCIgZmlsbD0iIzZlNGEzYSI+Rk9SIFBPTUVSQU5JQU5TPC90ZXh0PgogPHBhdGggZD0iTTc4IDEyNnEyMC0yMiA0Mi0yMCIgc3Ryb2tlPSIjZmZkM2EwIiBzdHJva2Utd2lkdGg9IjgiIG9wYWNpdHk9Ii4zNSIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CjwvZz48L3N2Zz4=";

const objects = [
  { ...rect("workspace", "Foglio", 0, 0, 1080, 1350, "#FBF4EA", 0, null, 0, false), name: "clip" },
  ellipse("shape_peach", "Forma pesca", 600, -20, 610, 780, "#F3D3C4"),
  ellipse("shape_green", "Forma verde", 860, 975, 370, 330, "#DCE8D2", 0.9),
  circle("brand_mark", "Simbolo logo", 68, 55, 44, "#EBA08E"),
  text("brand_name", "Nome brand", 125, 58, 250, "PET GLOW", 26, "#3F332E", "Poppins", 700),
  text("brand_sub", "Sottotitolo brand", 125, 92, 250, "CARE LAB", 15, "#8F786E", "Poppins", 500),
  rule("brand_rule", "Linea brand", 70, 132, 400, "#D9C7BA"),
  text("title1", "Titolo Shampoo", 70, 188, 520, "Shampoo", 78, "#3F332E", "Cormorant Garamond", 700, "left", 1),
  text("title2", "Titolo Pomerania", 70, 278, 560, "per Pomerania", 68, "#D77B67", "Cormorant Garamond", 700, "left", 1),
  text("title_heart", "Cuore titolo", 500, 286, 70, "♥", 31, "#D77B67", "Poppins", 700, "center", 1, 0, -8),
  text("description", "Descrizione", 72, 400, 500, "Delicato sulla cute, ideale per un manto soffice, luminoso e naturalmente profumato.", 27, "#6C5A51", "Poppins", 400, "left", 1.3),
  rule("desc_rule", "Linea descrizione", 72, 500, 420, "#D9C7BA"),
  circle("b1_circle", "Benefit 1 cerchio", 72, 560, 72, "#F4C9BD"),
  text("b1_icon", "Benefit 1 icona", 90, 578, 36, "1", 27, "#B85F51", "Poppins", 700, "center", 1),
  text("b1_title", "Benefit 1 titolo", 165, 558, 360, "Pelo morbido", 31, "#3F332E", "Cormorant Garamond", 700),
  text("b1_desc", "Benefit 1 descrizione", 165, 605, 365, "Dona setosità e volume senza appesantire il manto.", 20, "#78675E", "Poppins", 400, "left", 1.25),
  rule("b1_rule", "Benefit 1 separatore", 165, 685, 320, "#DDCFC5", 1),
  circle("b2_circle", "Benefit 2 cerchio", 72, 725, 72, "#F4C9BD"),
  text("b2_icon", "Benefit 2 icona", 90, 743, 36, "2", 27, "#B85F51", "Poppins", 700, "center", 1),
  text("b2_title", "Benefit 2 titolo", 165, 723, 360, "Formula delicata", 31, "#3F332E", "Cormorant Garamond", 700),
  text("b2_desc", "Benefit 2 descrizione", 165, 770, 365, "Rispetta la cute sensibile dei cani di piccola taglia.", 20, "#78675E", "Poppins", 400, "left", 1.25),
  rule("b2_rule", "Benefit 2 separatore", 165, 850, 320, "#DDCFC5", 1),
  circle("b3_circle", "Benefit 3 cerchio", 72, 890, 72, "#F4C9BD"),
  text("b3_icon", "Benefit 3 icona", 90, 908, 36, "3", 27, "#B85F51", "Poppins", 700, "center", 1),
  text("b3_title", "Benefit 3 titolo", 165, 888, 360, "Profumo fresco", 31, "#3F332E", "Cormorant Garamond", 700),
  text("b3_desc", "Benefit 3 descrizione", 165, 935, 365, "Una fragranza leggera, pulita e mai invadente.", 20, "#78675E", "Poppins", 400, "left", 1.25),
  rect("info_bg", "Box informativo", 65, 1050, 455, 112, "#FFFDF9", 24, "#E3CDBF", 2),
  text("info_1", "Testo box riga 1", 88, 1074, 405, "Perfetto per la cura quotidiana", 24, "#3F332E", "Poppins", 700),
  text("info_2", "Testo box riga 2", 88, 1111, 405, "del tuo Pomerania", 26, "#D77B67", "Cormorant Garamond", 700),
  rect("cta_bg", "Pulsante CTA", 65, 1194, 340, 92, "#D97763", 46),
  circle("cta_dot", "Punto CTA", 106, 1232, 10, "#FFFFFF"),
  text("cta_text", "Testo CTA", 145, 1217, 190, "ACQUISTA ORA", 25, "#FFFFFF", "Poppins", 700),
  text("cta_arrow", "Freccia CTA", 340, 1214, 50, "→", 35, "#FFFFFF", "Poppins", 500, "center"),
  text("footer", "Recapiti", 70, 1310, 430, "[SITO WEB]   •   [SOCIAL]", 15, "#988078", "Poppins", 500, "left", 1.16, 35),
  circle("badge_outer", "Badge sconto", 790, 70, 220, "#78956B"),
  circle("badge_inner", "Bordo badge", 808, 88, 184, "rgba(0,0,0,0)", "#FFF8EE", 3),
  text("badge_discount", "Percentuale", 814, 120, 170, "-20%", 60, "#FFFFFF", "Poppins", 800, "center", 1),
  text("badge_label", "Testo badge", 820, 200, 160, "OFFERTA\nSPECIALE", 21, "#FFFFFF", "Poppins", 700, "center", 1.05),
  text("badge_heart", "Cuore badge", 866, 255, 70, "♥", 24, "#F7B7AA", "Poppins", 700, "center"),
  ellipse("pedestal_shadow", "Ombra pedana", 535, 1118, 470, 80, "#B49473", 0.25),
  ellipse("pedestal", "Pedana", 515, 1066, 505, 92, "#E5C08E"),
  image("dog_image", "Pomerania sostituibile", 525, 415, 500, 650, dog),
  image("product_image", "Shampoo sostituibile", 785, 675, 250, 500, bottle),
  rect("decor_leaf_1", "Foglia geometrica 1", 660, 350, 22, 48, "rgba(0,0,0,0)", 4, "#75946E", 3),
  rect("decor_leaf_2", "Foglia geometrica 2", 980, 465, 22, 48, "rgba(0,0,0,0)", 4, "#75946E", 3),
  circle("flower_petal_1", "Fiore petalo 1", 930, 900, 34, "#ED9D9B"),
  circle("flower_petal_2", "Fiore petalo 2", 956, 900, 34, "#ED9D9B"),
  circle("flower_petal_3", "Fiore petalo 3", 943, 882, 34, "#ED9D9B"),
  circle("flower_center", "Fiore centro", 947, 902, 22, "#F7D159"),
];

const template = {
  version: "5.3.0",
  objects,
  clipPath: rect("clip_path", "Ritaglio", 0, 0, 1080, 1350, "#FFFFFF"),
};

export default template;
