// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
// L'EXPORT ANIMATO IN GIF (voce 3 della coda, 29/7).
//
// ── PERCHE' NON BASTA CHE IL PULSANTE CI SIA ──
// La GIF e' stata in coda per giorni con una ragione scritta: «a meta' darebbe
// file che certi programmi aprono e altri no». Una prova che verifichi il
// pulsante, o anche solo che escano dei byte, sarebbe verde su un file corrotto.
//
// Quindi qui si prende il file e si CONTROLLA che sia una GIF: la firma, il
// terminatore, l'estensione NETSCAPE (senza la quale non ripete, cioe' non e'
// animata), e — la prova che conta — si chiede al BROWSER di decodificarla
// caricandola in un `<img>`. Se il flusso LZW fosse sfasato, l'immagine non si
// decodifica e `naturalWidth` resta 0.
//
// Il decodificatore dei byte, riga per riga, sta nelle prove unitarie
// (`tests/gif-encoder.test.ts`, giro completo compreso). Qui si verifica la
// filiera: dal foglio animato al file che si apre.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

try {
  const registroEditor = await apriEditorReale(pg);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // Un oggetto ANIMATO: senza animazione tutti i fotogrammi sarebbero identici e
  // la prova non distinguerebbe una GIF animata da una fissa.
  await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const F = window.__fabric;
    const r = new F.Rect({ left: 120, top: 120, width: 160, height: 160, fill: "#7c3aed" });
    c.add(r);
    c.setActiveObject(r);
    c.fire("selection:created", { selected: [r] });
    c.requestRenderAll();
    // Un'entrata in dissolvenza: cambia l'opacita' nel tempo, quindi i
    // fotogrammi sono diversi fra loro.
    await window.__ed.setAnimation({ enter: "fade" });
  });

  const esito = await pg.evaluate(async () => {
    // ── I BYTE SI CATTURANO, NON SI RISCARICANO ──
    // La prima versione faceva `fetch(r.url)` sul `blob:`. La Content-Security-
    // Policy del sito ha `connect-src 'self' https: wss:` e non ammette `blob:`,
    // quindi la prova cadeva con «Failed to fetch» — e NON e' un difetto del
    // prodotto: l'app non riscarica mai i propri blob, li passa a un `<a
    // download>`. Si intercetta `createObjectURL` e si legge il Blob con
    // `FileReader`, che non passa dalla rete.
    let catturato = null;
    const vero = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b) => {
      catturato = b;
      return vero(b);
    };
    const r = await window.__ed.animGifExport(1, { fps: 8, latoMax: 200 });
    URL.createObjectURL = vero;
    if (!r || !catturato) return null;
    const buf = new Uint8Array(await catturato.arrayBuffer());
    return {
      bytes: r.bytes,
      fotogrammi: r.fotogrammi,
      testa: Array.from(buf.slice(0, 6)),
      coda: buf[buf.length - 1],
      // NETSCAPE in chiaro dentro al file: e' l'unico modo di dire «ripeti».
      netscape: new TextDecoder("latin1").decode(buf.slice(0, 400)).includes("NETSCAPE2.0"),
      // Quante estensioni di controllo grafico: una per fotogramma.
      controlli: (() => {
        let n = 0;
        for (let i = 0; i < buf.length - 2; i += 1) {
          if (buf[i] === 0x21 && buf[i + 1] === 0xf9) n += 1;
        }
        return n;
      })(),
      url: r.url,
    };
  });

  check(Boolean(esito), "l'export GIF risponde con un file");
  if (esito) {
    check(esito.bytes > 200, `il file non e' vuoto (${esito.bytes} byte)`);
    check(
      String.fromCharCode(...esito.testa) === "GIF89a",
      `la firma e' GIF89a (${String.fromCharCode(...esito.testa)})`,
    );
    check(esito.coda === 0x3b, `finisce col terminatore (0x${esito.coda?.toString(16)})`);
    check(esito.netscape, "c'e' l'estensione NETSCAPE: senza, non ripete");
    check(
      esito.fotogrammi === 8 && esito.controlli === 8,
      `un secondo a 8 fps fa 8 fotogrammi, e nel file ce ne sono 8 (${esito.fotogrammi}/${esito.controlli})`,
    );

    // ── LA PROVA CHE CONTA: il browser la decodifica ──
    // Se il flusso LZW fosse sfasato di un bit, `naturalWidth` resterebbe 0 —
    // ed e' esattamente il difetto che la roadmap temeva.
    const decodificata = await pg.evaluate(async (url) => {
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        return { w: 0, h: 0 };
      }
      return { w: img.naturalWidth, h: img.naturalHeight };
    }, esito.url);
    check(
      decodificata.w === 200 && decodificata.h > 0,
      `il browser la DECODIFICA, alla misura chiesta (${decodificata.w}×${decodificata.h})`,
    );

    // ── E il disegno torna com'era: l'animazione non deve restare applicata ──
    const opacita = await pg.evaluate(
      () => window.__ed.canvas.getObjects().find((o) => o.fill === "#7c3aed")?.opacity,
    );
    check(
      opacita === 1,
      `dopo l'export il disegno e' tornato com'era (opacita ${opacita})`,
    );
  }

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nGIF: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nGIF: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
