// ─────────────────────────────────────────────────────────────────────────────
// LA COPERTINA DI UN ARTICOLO, DISEGNATA DA NOI (13/8, voce 74).
//
// ── PERCHÉ UN GENERATORE E NON UN'IMMAGINE E BASTA ──
// La copertina che ne esce è un PNG committato: questo script non gira né in
// build né in produzione. Esiste per una ragione sola, e vale la riga in più:
// **la fonte del disegno resta nel repository**. Un PNG arrivato da chissà dove
// non si può correggere (un refuso nel nome di un formato vuole di nuovo lo
// strumento con cui è stato fatto) e soprattutto non si può *dimostrare*.
// Qui la provenienza è leggibile: forme, gradienti e testo scritti sotto, con i
// nostri font, senza una sola immagine di terzi — quindi nessuna licenza da
// verificare e niente da attribuire.
//
// È lo stesso mestiere di `gen-brand-assets.mjs`, che disegna `og.png` e le
// icone PWA, e ne segue il modo: comporre in HTML, fotografare con Playwright.
//
// ── I FONT SONO QUELLI IN `public/font`, LETTI DAL DISCO ──
// `gen-brand-assets.mjs` va a prendere Fraunces da Google Fonts: comodo, ma
// vuol dire che il disegno cambia se cambia la rete — e su una macchina senza
// uscita non parte affatto. Qui i due Inter già nel repository si incorporano
// come `data:` URI, quindi la corsa è **riproducibile**: stessi byte in
// ingresso, stessa immagine in uscita.
//
// Uso: node scripts/gen-blog-cover.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";
import { chromium } from "playwright";

const LARGHEZZA = 1200;
const ALTEZZA = 630;
const USCITA = "public/blog/png-jpg-webp-svg.png";
/** Quanto si impagina piu' grande del dovuto. Il perche' e' piu' sotto. */
const SCALA = 2;

/** Il marchio: la stessa spark di `gen-brand-assets.mjs`, non una seconda. */
const SPARK =
  "M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z";

const font = (file) =>
  `data:font/woff;base64,${readFileSync(`public/font/${file}`).toString("base64")}`;

// ── LE QUATTRO SCHEDE ────────────────────────────────────────────────────────
// Ognuna mostra **la natura del formato**, non una sua icona: il senso della
// figura è che si capisca la differenza guardandola.
// · PNG  — la scacchiera della trasparenza sotto una tinta piatta;
// · JPG  — una sfumatura da fotografia, cioè ciò per cui il formato è nato;
// · WebP — la STESSA sfumatura di JPG, identica di proposito: il punto
//          dell'articolo è che si vede uguale e pesa meno;
// · SVG  — forme nette con i punti di ancoraggio in vista: è un disegno, non
//          una griglia di pixel.
const SCHEDE = [
  { nome: "PNG", nota: "senza perdita", classe: "png", ruota: -5, su: 12 },
  { nome: "JPG", nota: "per le foto", classe: "jpg", ruota: -1.8, su: -8 },
  { nome: "WebP", nota: "stessa resa, meno peso", classe: "webp", ruota: 1.8, su: -8 },
  { nome: "SVG", nota: "vettoriale", classe: "svg", ruota: 5, su: 12 },
];

const scheda = (s) => `
  <figure class="carta ${s.classe}" style="transform:rotate(${s.ruota}deg) translateY(${s.su}px)">
    <div class="anteprima">
      ${s.classe === "png" ? '<div class="tinta"></div>' : ""}
      ${
        s.classe === "svg"
          ? `<svg viewBox="0 0 200 176" class="vettore">
               <path d="M28 132 C 66 40, 134 40, 172 132" fill="none" stroke="#7C3AED" stroke-width="9" stroke-linecap="round"/>
               <circle cx="100" cy="72" r="26" fill="#fbcfe8"/>
               <rect x="20" y="124" width="16" height="16" fill="#fff" stroke="#7C3AED" stroke-width="4"/>
               <rect x="164" y="124" width="16" height="16" fill="#fff" stroke="#7C3AED" stroke-width="4"/>
               <rect x="92" y="34" width="16" height="16" fill="#fff" stroke="#c026d3" stroke-width="4"/>
             </svg>`
          : ""
      }
    </div>
    <figcaption>
      <span class="nome">${s.nome}</span>
      <span class="nota">${s.nota}</span>
    </figcaption>
  </figure>`;

const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>
  @font-face{font-family:'InterLocale';src:url('${font("inter-400.woff")}') format('woff');font-weight:400;font-style:normal}
  @font-face{font-family:'InterLocale';src:url('${font("inter-900.woff")}') format('woff');font-weight:900;font-style:normal}
  *{margin:0;padding:0;box-sizing:border-box}
  /* zoom e non transform:scale(): il secondo ingrandisce un disegno gia'
     impaginato, questo impagina piu' grande. Vedi la nota nello script. */
  body{zoom:${SCALA};width:${LARGHEZZA}px;height:${ALTEZZA}px;overflow:hidden;position:relative;
    font-family:'InterLocale',system-ui,sans-serif;
    background:#f8f6fd}

  /* ⚠️ TINTE PIATTE, E NON PER GUSTO (13/8) — vedi la nota in testa al file.
     Qui c'erano tre macchie sfocate come in og.png: belle, e il modo piu' caro
     possibile di riempire uno sfondo in un formato senza perdita. Sostituite da
     cerchi a tinta unita, che il PNG descrive quasi gratis. La copertina
     dell'articolo sui formati e' cosi' diventata un esempio di cio' che
     l'articolo consiglia, invece della sua eccezione. */
  .macchia{position:absolute;border-radius:50%}
  .m1{width:560px;height:560px;right:-170px;top:-210px;background:#ece5fb}
  .m2{width:430px;height:430px;right:120px;bottom:-250px;background:#fbe8f4}
  .m3{width:330px;height:330px;left:-140px;bottom:-150px;background:#fdeee0}

  .fila{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:26px}

  .carta{width:224px;height:310px;background:#fff;border:1px solid #ece7f8;border-radius:24px;
    padding:16px;display:flex;flex-direction:column;gap:14px;
    box-shadow:0 18px 40px rgba(46,32,84,.10)}
  .anteprima{height:176px;border-radius:16px;overflow:hidden;position:relative;background:#f8fafc}

  /* PNG: la scacchiera che ogni editor usa per dire «qui non c'e' niente». */
  .png .anteprima{
    background-color:#fff;
    background-image:
      linear-gradient(45deg,#e6e2f0 25%,transparent 25%),
      linear-gradient(-45deg,#e6e2f0 25%,transparent 25%),
      linear-gradient(45deg,transparent 75%,#e6e2f0 75%),
      linear-gradient(-45deg,transparent 75%,#e6e2f0 75%);
    background-size:22px 22px;
    background-position:0 0,0 11px,11px -11px,-11px 0}
  .tinta{position:absolute;left:38px;top:38px;width:108px;height:108px;border-radius:26px;
    background:#7C3AED}

  /* JPG e WebP: la STESSA sfumatura, e non e' pigrizia — e' la tesi. */
  .jpg .anteprima,.webp .anteprima{
    background:
      radial-gradient(circle at 22% 26%,#fda4af 0%,transparent 55%),
      radial-gradient(circle at 78% 20%,#fdba74 0%,transparent 52%),
      radial-gradient(circle at 62% 82%,#a78bfa 0%,transparent 58%),
      linear-gradient(140deg,#fef3c7 0%,#e9d5ff 100%)}

  .vettore{width:100%;height:100%}

  figcaption{display:flex;flex-direction:column;gap:3px;padding-left:4px}
  .nome{font-weight:900;font-size:35px;letter-spacing:-.02em;color:#1e1b2e;line-height:1.1}
  .nota{font-weight:400;font-size:16.5px;color:#6b6580;line-height:1.35}

  .firma{position:absolute;left:56px;bottom:40px;display:flex;align-items:center;gap:11px;
    font-weight:900;font-size:25px;letter-spacing:-.02em;color:#1e1b2e}
  .firma i{font-style:normal;color:#7C3AED}
</style></head><body>
  <div class="macchia m1"></div><div class="macchia m2"></div><div class="macchia m3"></div>
  <div class="fila">${SCHEDE.map(scheda).join("")}</div>
  <div class="firma">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="#7C3AED"><path d="${SPARK}"/></svg>
    <span>immag<i>i</i>nia</span>
  </div>
</body></html>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
// ── ⚠️ SI IMPAGINA AL DOPPIO E SI RIMPICCIOLISCE, E NON È VEZZO ────────────
// Il primo scatto era a scala 1, e le righe piccole sotto i nomi uscivano
// **spaziate a caso**: «per le f oto», «st essa resa», «vett oriale». Il font
// non c'entra — a 28px lo stesso file compone perfettamente, provato con un
// provino apposta. C'entra l'arrotondamento delle larghezze a 16px, dove la
// frazione di pixel che avanza dopo le lettere strette (t, f) non ha dove
// andare e diventa un buco.
//
// ⚠️ E NON BASTA `deviceScaleFactor`: quello alza la risoluzione del **rullo**,
// mentre l'impaginazione resta a 16px — infatti al doppio il difetto restava.
// Serve che il testo venga *impaginato* grande, ed è ciò che fa `zoom`, che
// moltiplica le lunghezze calcolate invece di ingrandire un disegno già fatto.
// Il testo nasce a 33px, dove la frazione non c'è, e la riduzione finale con
// Lanczos media i bordi invece di inventarli.
const pagina = await browser.newPage({
  viewport: { width: LARGHEZZA * SCALA, height: ALTEZZA * SCALA },
  deviceScaleFactor: 1,
});
await pagina.setContent(html, { waitUntil: "load" });
// I font sono incorporati, quindi `document.fonts.ready` non aspetta la rete:
// aspetta che il motore li abbia decodificati. Senza, il primo scatto puo'
// uscire con il ripiego di sistema — e le lettere si spostano.
await pagina.evaluate(() => document.fonts.ready);
const grezzo = await pagina.screenshot({
  clip: { x: 0, y: 0, width: LARGHEZZA * SCALA, height: ALTEZZA * SCALA },
});
await browser.close();

// ── ⚠️ PNG, E LA RAGIONE NON È ESTETICA: SATORI NON APRE I WEBP (13/8) ─────
// La prima versione consegnava un WebP da 27 kB — quattro volte più leggero
// del PNG, e la scelta che l'articolo stesso consiglia per il web. Non si può:
// `blog/[slug]/og-image` disegna con Satori, e Satori sui WebP si ferma.
// Misurato passando lo **stesso** disegno come `data:` URI nei tre formati,
// così la rete non c'entra: PNG ed entropia 4,07 · JPEG 4,20 · WebP
// `u2 is not iterable`. Con un WebP l'anteprima social resterebbe vuota.
//
// ⚠️ Da NON confondere con l'altro sintomo, che mi ha ingannato per un giro:
// in locale l'anteprima esce a tinta unita con qualunque formato, perché la
// rotta risolve l'indirizzo su `CANONICAL_ORIGIN` e una copertina non ancora
// pubblicata lì è una 404. Due cause diverse, lo stesso rettangolo piatto.
//
// Quindi qui si consegna un PNG. E siccome il PNG paga le sfumature, lo sfondo
// è stato ridisegnato a tinte piatte: la copertina è passata da 373 kB di
// scatto a un file che il PNG descrive quasi gratis, ed è diventata un esempio
// di ciò che l'articolo consiglia invece della sua eccezione.
//
// La limitazione di Satori resta, ed è più larga di questa copertina: una foto
// WebP caricata dal pannello produrrebbe la stessa anteprima nera. Sta in
// ROADMAP come difetto da correggere nella rotta, non qui.
mkdirSync("public/blog", { recursive: true });
const finale = sharp(grezzo).resize(LARGHEZZA, ALTEZZA, {
  fit: "fill",
  kernel: "lanczos3",
});
await finale.png({ compressionLevel: 9, effort: 10 }).toFile(USCITA);
// Il confronto si stampa a ogni corsa: i numeri che l'articolo cita vengono da
// qui, e devono poter essere rifatti da chiunque in un comando.
const jpeg = await finale.jpeg({ quality: 92 }).toBuffer();
const webp = await finale.webp({ quality: 90 }).toBuffer();
console.log(
  `creata ${USCITA} (${LARGHEZZA}×${ALTEZZA})
` +
    `  PNG consegnato ${statSync(USCITA).size} B
` +
    `  stesso in JPEG ${jpeg.length} B
` +
    `  stesso in WebP ${webp.length} B  (non consegnabile: Satori non lo legge)`,
);
