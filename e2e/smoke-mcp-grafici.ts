// ─────────────────────────────────────────────────────────────────────────────
// TORTA, LINEA E QR — LA PROVA IN BROWSER (31/7, voce 18).
//
// ── PERCHE' LE PROVE UNITARIE NON BASTANO, QUI ──
// Le 28 prove pure verificano la geometria che ho CALCOLATO io. Ma il numero
// che conta — `left` e `top` di un figlio dentro un gruppo — non e' una mia
// scelta: e' la traduzione fra il mio sistema di coordinate e quello di Fabric,
// e su quella si puo' avere ragione a tavolino e torto sullo schermo. Il difetto
// tipico e' un grafico che si apre SCOMPOSTO: nessun errore, JSON validissimo,
// e i pezzi sparsi.
//
// Quindi qui il JSON del compilatore vero viene dato a un Fabric vero, dentro un
// browser vero, e poi si guardano i PIXEL:
//   · la torta: si campiona un cerchio dentro gli spicchi e si controlla che non
//     compaia il colore del foglio, cioe' che non ci siano fessure;
//   · il QR: si ricostruisce la matrice leggendo il centro di ogni modulo e la
//     si confronta con quella attesa, modulo per modulo. E' una lettura vera,
//     non una somiglianza;
//   · la linea: la polilinea deve restare un tratto, non chiudersi in una
//     macchia.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { compilaProgetto, type ProgettoCompleto } from "../src/features/mcp/progetto-completo";
import { matriceQr, MARGINE_QR } from "../src/features/mcp/qr-mcp";

const fallite: string[] = [];
const check = (c: boolean, m: string) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

/** Un verde che non compare in nessuna delle grafiche: una fessura si vede. */
const SFONDO_SPIA = "#00FF00";

const paginaDi = (spec: ProgettoCompleto) => {
  const esito = compilaProgetto(spec, [], "p1");
  return { json: JSON.parse(esito.json).pages[0].json as string, esito };
};

const LARG = 900;
const ALT = 600;

const torta = paginaDi({
  nome: "Torta",
  larghezza: LARG,
  altezza: ALT,
  sfondo: SFONDO_SPIA,
  livelli: [
    {
      tipo: "grafico",
      stile: "torta",
      x: 40,
      y: 40,
      larghezza: 600,
      altezza: 400,
      dati: [
        { etichetta: "Uno", valore: 40 },
        { etichetta: "Due", valore: 35 },
        { etichetta: "Tre", valore: 25 },
      ],
      colori: ["#FF0000", "#0000FF", "#000000"],
    },
  ],
});

const linea = paginaDi({
  nome: "Linea",
  larghezza: LARG,
  altezza: ALT,
  sfondo: SFONDO_SPIA,
  livelli: [
    {
      tipo: "grafico",
      stile: "linea",
      x: 40,
      y: 40,
      larghezza: 600,
      altezza: 400,
      dati: [
        { etichetta: "Gen", valore: 10 },
        { etichetta: "Feb", valore: 80 },
        { etichetta: "Mar", valore: 30 },
        { etichetta: "Apr", valore: 60 },
      ],
    },
  ],
});

const TESTO_QR = "https://www.immaginia.com";
const LATO_QR = 420;
const qr = paginaDi({
  nome: "QR",
  larghezza: LARG,
  altezza: ALT,
  sfondo: SFONDO_SPIA,
  livelli: [
    { tipo: "qr", x: 60, y: 60, lato: LATO_QR, testo: TESTO_QR, correzione: "M" },
  ],
});

const attesa = matriceQr(TESTO_QR, "M");

const errori: string[] = [];

// Racchiuso in una funzione e non lasciato in cima: `tsx` compila questi file
// come CommonJS, dove l'`await` a livello di file non esiste.
const main = async () => {
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

try {
  const pg = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
  await pg.setContent(
    `<body style="margin:0"><canvas id="c" width="${LARG}" height="${ALT}"></canvas></body>`,
  );
  // Il Fabric del prodotto, non uno di passaggio: la stessa versione che gira
  // nell'editor. Una prova contro un'altra versione non prova questo prodotto.
  await pg.addScriptTag({ path: "node_modules/fabric/dist/fabric.js" });
  check(
    await pg.evaluate(() => typeof (window as any).fabric?.StaticCanvas === "function"),
    "Fabric e' davvero caricato nella pagina",
  );

  /** Carica una pagina compilata e torna il riquadro degli oggetti che contano. */
  const carica = (json: string) =>
    pg.evaluate(async (documento) => {
      const f = (window as any).fabric;
      const el = document.getElementById("c") as HTMLCanvasElement;
      el.getContext("2d")!.clearRect(0, 0, el.width, el.height);
      const canvas = new f.StaticCanvas("c", { renderOnAddRemove: false });
      await new Promise<void>((ok) => canvas.loadFromJSON(documento, () => ok()));
      canvas.renderAll();
      return canvas
        .getObjects()
        .filter((o: any) => o.name !== "clip")
        .map((o: any) => {
          const r = o.getBoundingRect(true, true);
          return {
            tipo: o.type,
            figli: o._objects ? o._objects.length : 0,
            left: r.left,
            top: r.top,
            width: r.width,
            height: r.height,
          };
        });
    }, json);

  /** I pixel della tela vera, in RGB. */
  const pixel = (punti: { x: number; y: number }[]) =>
    pg.evaluate((ps) => {
      const el = document.getElementById("c") as HTMLCanvasElement;
      const ctx = el.getContext("2d")!;
      return ps.map((p) => {
        const d = ctx.getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
        return `${d[0]},${d[1]},${d[2]}`;
      });
    }, punti);

  // ── LA TORTA ───────────────────────────────────────────────────────────────
  console.log("\n— la torta —");
  const oggTorta = await carica(torta.json);
  check(oggTorta.length === 1 && oggTorta[0].tipo === "group", "la torta e' un gruppo solo");
  check(
    Math.abs(oggTorta[0].left - 40) <= 1 && Math.abs(oggTorta[0].top - 40) <= 1,
    `il gruppo e' dove e' stato chiesto (40,40) — misurato ${oggTorta[0].left},${oggTorta[0].top}`,
  );
  check(
    Math.abs(oggTorta[0].width - 600) <= 2 && Math.abs(oggTorta[0].height - 400) <= 2,
    `il gruppo misura 600×400 — misurato ${oggTorta[0].width}×${oggTorta[0].height}`,
  );

  // Il cerchio dentro gli spicchi. Legenda a 240 px → torta larga 360, raggio
  // 174, centro a (40+180, 40+200).
  const cx = 40 + 180;
  const cy = 40 + 200;
  const campioni = Array.from({ length: 360 }, (_, g) => {
    const a = (g * Math.PI) / 180;
    return { x: cx + Math.cos(a) * 100, y: cy + Math.sin(a) * 100 };
  });
  const colori = await pixel(campioni);
  const verdi = colori.filter((c) => c === "0,255,0").length;
  check(verdi === 0, `⚠️ nessuna fessura fra gli spicchi (trovati ${verdi} pixel di sfondo)`);
  for (const [nome, rgb] of [
    ["rosso", "255,0,0"],
    ["blu", "0,0,255"],
    ["nero", "0,0,0"],
  ] as const) {
    check(colori.includes(rgb), `lo spicchio ${nome} e' sul foglio`);
  }
  // Il verso: partendo dalle 12 e girando in orario, il primo spicchio e' il
  // rosso. Una torta che gira al contrario racconta gli stessi numeri in un
  // ordine che nessuno si aspetta.
  check(colori[280] === "255,0,0", "la torta parte dalle 12 e gira in orario");

  // ── LA LINEA ───────────────────────────────────────────────────────────────
  console.log("\n— la linea —");
  const oggLinea = await carica(linea.json);
  check(
    oggLinea.length === 1 && Math.abs(oggLinea[0].left - 40) <= 1,
    "il grafico a linea sta dove e' stato chiesto",
  );
  // Una polilinea con il riempimento si chiude e diventa una macchia: il colore
  // del tratto coprirebbe una fetta enorme del riquadro. Si contano i pixel.
  const griglia: { x: number; y: number }[] = [];
  for (let x = 45; x < 635; x += 10) for (let y = 45; y < 435; y += 10) griglia.push({ x, y });
  const tinte = await pixel(griglia);
  const viola = tinte.filter((c) => c === "124,58,237").length;
  check(
    viola < griglia.length * 0.12,
    `⚠️ la polilinea e' un tratto, non una macchia (${viola} pixel su ${griglia.length})`,
  );
  check(viola > 0, "il tratto della linea si vede davvero");

  // ── IL QR ──────────────────────────────────────────────────────────────────
  console.log("\n— il QR —");
  const oggQr = await carica(qr.json);
  check(oggQr.length === 1 && oggQr[0].figli > 50, "il QR e' un gruppo di rettangoli veri");
  check(
    Math.abs(oggQr[0].width - LATO_QR) <= 2 && Math.abs(oggQr[0].height - LATO_QR) <= 2,
    `il QR misura ${LATO_QR}×${LATO_QR} — misurato ${oggQr[0].width}×${oggQr[0].height}`,
  );

  // ⚠️ LA LETTURA VERA: si campiona il centro di ogni modulo e si ricostruisce
  // la matrice. Se una corsa fosse unita male, o il passo fosse sbagliato di
  // mezzo modulo, qui viene fuori — mentre a occhio il quadrato sembra giusto.
  const passo = LATO_QR / (attesa.lato + MARGINE_QR * 2);
  const centri: { x: number; y: number }[] = [];
  for (let r = 0; r < attesa.lato; r++) {
    for (let c = 0; c < attesa.lato; c++) {
      centri.push({
        x: 60 + passo * (MARGINE_QR + c) + passo / 2,
        y: 60 + passo * (MARGINE_QR + r) + passo / 2,
      });
    }
  }
  const letti = await pixel(centri);
  let sbagliati = 0;
  for (let i = 0; i < centri.length; i++) {
    const scuro = letti[i] === "26,21,51";
    if (scuro !== attesa.scuri[Math.floor(i / attesa.lato)][i % attesa.lato]) sbagliati++;
  }
  check(
    sbagliati === 0,
    `⚠️ il QR disegnato rilegge esattamente la matrice attesa (${sbagliati} moduli su ${centri.length} sbagliati)`,
  );

  // La zona di silenzio dev'essere BIANCA, non il verde del foglio: e' il
  // bordo che lo scanner cerca, e senza il codice non si aggancia.
  const margini = await pixel([
    { x: 60 + 2, y: 60 + 2 },
    { x: 60 + LATO_QR - 3, y: 60 + 2 },
    { x: 60 + 2, y: 60 + LATO_QR - 3 },
  ]);
  check(
    margini.every((c) => c === "255,255,255"),
    `la zona di silenzio e' bianca su tutti i lati (${margini.join(" · ")})`,
  );

  check(errori.length === 0, `nessun errore JavaScript (${errori.join(" | ") || "nessuno"})`);
} finally {
  await browser.close();
}
};

main().then(() => {
  console.log(
    `\nGrafici e QR MCP: ${fallite.length === 0 ? "tutte le verifiche superate" : `${fallite.length} FALLITE`}`,
  );
  if (fallite.length) {
    for (const f of fallite) console.log(" ·", f);
    process.exit(1);
  }
});
