import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-C — IL CARET STA DOVE STA IL GRAFEMA? (prova MISURATA, non a occhio)
//
// Non si guarda uno screenshot: si confrontano DUE NUMERI, nella stessa unita'.
//
//   ATTESO  = dove il browser DIPINGE il bordo sinistro del grafema n.
//   VERO    = dove Fabric DISEGNA il caret quando selectionStart = n.
//
// Perche' i due numeri possono divergere (e questo e' il cuore della voce):
//   · il disegno del testo normale passa dalla scorciatoia di `_renderChars`
//     (`shortCut`: nessuno stile per carattere, nessun charSpacing, nessun
//     tracciato) e in quel ramo Fabric fa **una sola `fillText` di tutta la
//     riga** — cioe' la posizione dei grafemi la decide il BROWSER, col font
//     VERO che nel frattempo e' arrivato;
//   · il caret invece legge `__charBounds[riga][n].left`, che viene dalla
//     cache GLOBALE `fabric.charWidthsCache[famiglia][stile_peso]` — misurata
//     una volta sola, e se in quell'istante l'`@font-face` non era ancora
//     scaricato quella misura e' quella del RIPIEGO di sistema, e non scade
//     mai piu'.
//
// Quindi ATTESO si ricalcola qui con `ctx.measureText` sul font VERO gia'
// caricato (la stessa domanda che si fa il browser dentro `fillText`), e VERO
// si legge da `_getCursorBoundaries()`, cioe' dalla funzione che disegna il
// caret davvero — non da una nostra copia della sua matematica.
//
// Lo scarto si riporta in PIXEL DELLO SCHERMO: scarto_oggetto × scaleX × zoom.
// E' quello che l'utente vede.
//
// ── LETTERA 380 (voce 144-C, 14/9): il caret segue il pixel ANCHE A TELA
// SPASTATA. Aggiunte in coda, stesso metodo: due condizioni con la
// viewportTransform spostata (G/H, zoom 50% e 200%) e lo SMOKE AL VIVO — il
// caret DISEGNATO viene cercato nei pixel del canvas superiore, prima e dopo
// un pan, a due zoom, contro la proiezione oggetto→schermo.
// ─────────────────────────────────────────────────────────────────────────────

const SOGLIA_PX = 1.0; // un caret fuori di 1 px sullo schermo si vede

const failures = [];
const misure = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const newEditorPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const pg = await ctx.newPage();
  await pg.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2027-01-01T00:00:00Z" }),
    }),
  );
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
  );
  await pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};

// ─────────────────────────────────────────────────────────────────────────────
// LA MISURA. Gira dentro la pagina; torna i due numeri e il contorno che serve
// a capirli (se la scorciatoia di disegno e' attiva, zoom, scala, font vero).
// ─────────────────────────────────────────────────────────────────────────────
const misura = (pg, indice) =>
  pg.evaluate((n) => {
    const canvas = window.__ed.canvas;
    const t = canvas.getActiveObject();
    if (!t || !/text/i.test(t.type || "")) return { errore: "nessun testo attivo" };

    // Il caret VERO: si entra in modifica e si chiede a Fabric la stessa
    // funzione che usa per disegnarlo. `cursorOffsetCache` va azzerata o
    // risponde con la posizione di prima.
    if (!t.isEditing) t.enterEditing();
    t.selectionStart = t.selectionEnd = n;
    t.cursorOffsetCache = {};
    const b = t._getCursorBoundaries(n);
    const caretOffset = b.leftOffset; // gia' comprensivo di _getLineLeftOffset

    // L'ATTESO: dove il browser mette il bordo sinistro del grafema n quando
    // dipinge tutta la riga in un colpo solo.
    const riga = t._textLines[0].join("");
    const prefisso = riga.slice(0, n);
    const stile = t.fontStyle && t.fontStyle !== "normal" ? t.fontStyle : "normal";
    const peso = t.fontWeight ?? "normal";
    const famiglia = t.fontFamily;
    const mis = document.createElement("canvas").getContext("2d");
    mis.font = `${stile} ${peso} ${t.fontSize}px "${famiglia}"`;
    const larghezzaVera = mis.measureText(prefisso).width;
    const attesoOffset = t._getLineLeftOffset(0) + larghezzaVera;

    // La scorciatoia e' attiva? Se NON lo fosse, Fabric disegnerebbe carattere
    // per carattere usando gli stessi __charBounds del caret: i due numeri
    // combacerebbero per costruzione e la prova non proverebbe niente.
    const scorciatoia =
      t.textAlign !== "justify" &&
      t.charSpacing === 0 &&
      t.isEmptyStyles(0) &&
      !t.path;

    const zoom = canvas.getZoom();
    const scala = t.scaleX ?? 1;
    const scartoOggetto = caretOffset - attesoOffset;

    return {
      n,
      riga,
      famiglia,
      peso,
      fontSize: t.fontSize,
      scorciatoia,
      zoom,
      scala,
      attesoOffset,
      caretOffset,
      scartoOggetto,
      scartoPx: scartoOggetto * scala * zoom,
      // il testimone diretto della cache avvelenata: la larghezza che Fabric
      // ha in cache per un carattere, contro quella vera di adesso
      cacheCarattere:
        (window.fabric?.charWidthsCache?.[String(famiglia).toLowerCase()]?.[
          `${stile}_${String(peso).toLowerCase()}`
        ] ?? {})[riga[0]] ?? null,
    };
  }, indice);

// Crea il testo come lo crea l'utente: prima il testo, poi la famiglia dalla
// barra laterale (`changeFontFamily`) — che e' il gesto reale.
const creaTesto = (pg, { testo, famiglia, peso, scala, zoom }) =>
  pg.evaluate(async (o) => {
    const ed = window.__ed;
    ed.addText(o.testo, {
      fontSize: 48,
      width: 900,
      left: 60,
      top: 60,
      textAlign: "left",
      ...(o.peso ? { fontWeight: o.peso } : {}),
    });
    if (o.peso) ed.changeFontWeight?.(o.peso);
    ed.changeFontFamily(o.famiglia);
    if (o.scala && o.scala !== 1) {
      const t = ed.canvas.getActiveObject();
      t.set({ scaleX: o.scala, scaleY: o.scala });
      ed.canvas.renderAll();
    }
    if (o.zoom) {
      ed.canvas.setZoom(o.zoom);
      ed.canvas.renderAll();
    }
  }, { testo, famiglia, peso, scala, zoom });

// ─────────────────────────────────────────────────────────────────────────────
// L'ATTESA: LO STESSO SEGNALE CHE ASPETTA LA CURA. UNA SOLA FONTE DI VERITA'.
//
// Questo e' il punto in cui la prima stesura di questa prova era BALLERINA, e
// il motivo e' istruttivo: la cura si sincronizzava su un evento
// (`document.fonts` `loadingdone`) e la prova su un'altra cosa
// (`document.fonts.load` + `fonts.ready` + due giri di disegno). Due segnali
// diversi = una corsa. E siccome l'ATTESO qui sotto si calcola con
// `ctx.measureText`, che dipende anch'esso dal font caricato, quando la corsa
// si perdeva sbagliavano **tutti e due i lati del confronto**, in direzioni
// diverse a ogni giro: ecco perche' il rosso cambiava posto (A, poi D3, poi B).
//
// Adesso la cura PUBBLICA il suo segnale — `window.__caretFontSync.pronte()`,
// che risolve quando nessuna famiglia ha piu' una rimisura in volo — e la prova
// attende ESATTAMENTE quella promessa, prima di leggere sia l'ATTESO sia il
// VERO. Nessun tempo, nessun `setTimeout`, nessun conteggio di frame.
//
// Se il segnale non c'e' (linea di base su `main`: la cura non e' installata),
// si ripiega sull'unico disponibile e lo si DICHIARA nella tavola. E' onesto:
// senza cura non esiste nessun altro segnale da attendere, ed e' proprio quella
// la differenza che la prova misura.
// ─────────────────────────────────────────────────────────────────────────────
const attendiSegnale = (pg, famiglia, peso) =>
  pg.evaluate(
    async (o) => {
      const sync = window.__caretFontSync;
      if (sync?.pronte) {
        // La stessa funzione che la cura chiama dai suoi punti d'uso, e la
        // stessa promessa che la cura attende prima di rimisurare.
        await sync.assicura?.(o.famiglia, o.peso);
        await sync.pronte();
        const facce = await document.fonts.load(`${o.peso} 48px "${o.famiglia}"`);
        return { nome: "cura", facce: facce.length };
      }
      try {
        await document.fonts.load(`${o.peso} 48px "${o.famiglia}"`);
        await document.fonts.ready;
      } catch {}
      return { nome: "ripiego", facce: 0 };
    },
    { famiglia, peso: peso ?? 400 },
  );

// Voce 37: un font precaricato deve avere anche il CSS, che ora arriva su
// richiesta. fonts.load da solo restituisce [] se la famiglia non e' nota.
const precaricaFont = (pg, famiglia) => pg.evaluate(async (nome) => {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `/fonts/${nome.toLowerCase().replace(/\s+/g, "-")}/400.css`;
  await new Promise((resolve, reject) => {
    link.onload = resolve;
    link.onerror = () => reject(new Error(`CSS del font ${nome} non caricato`));
    document.head.appendChild(link);
  });
  const facce = await document.fonts.load(`400 48px "${nome}"`);
  if (!facce.length) throw new Error(`Font ${nome} assente dopo il CSS`);
}, famiglia);

const riporta = (nome, m) => {
  misure.push({ nome, ...m });
  console.log(
    `  · ${nome}: atteso ${m.attesoOffset?.toFixed(2)} · caret ${m.caretOffset?.toFixed(2)} ` +
      `· scarto ${m.scartoOggetto?.toFixed(2)} u.oggetto = ${m.scartoPx?.toFixed(2)} px schermo ` +
      `(zoom ${m.zoom}, scala ${m.scala}, scorciatoia ${m.scorciatoia})`,
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// LE CONDIZIONI
// ─────────────────────────────────────────────────────────────────────────────
const TESTO = "Immaginia scrive";
const INDICE = 9; // dopo "Immaginia"

// Famiglie diverse per condizione: la cache di Fabric e' GLOBALE e non scade,
// quindi riusare la stessa famiglia in due condizioni della stessa pagina
// falserebbe la seconda.
const CONDIZIONI = [
  { nome: "A · font gia' caricato (controllo)",       famiglia: "Bangers",      preload: true },
  { nome: "B · font lazy, testo normale",             famiglia: "Lobster",      preload: false },
  { nome: "C · font lazy, GRASSETTO",                 famiglia: "Montserrat",   peso: 700, preload: false },
  { nome: "D1 · font lazy, zoom 25%",                 famiglia: "Pacifico",     preload: false, zoom: 0.25 },
  { nome: "D2 · font lazy, zoom 50%",                 famiglia: "Caveat",       peso: 600, preload: false, zoom: 0.5 },
  { nome: "D3 · font lazy, zoom 200%",                famiglia: "Abril Fatface", preload: false, zoom: 2 },
  { nome: "E · font lazy, oggetto ridimensionato x2", famiglia: "Oswald",       peso: 500, preload: false, scala: 2 },
];

for (const c of CONDIZIONI) {
  console.log(`\n[${c.nome}] famiglia ${c.famiglia}`);
  const { ctx, pg } = await newEditorPage();
  try {
    if (c.preload) {
      await precaricaFont(pg, c.famiglia);
    }
    await creaTesto(pg, {
      testo: TESTO,
      famiglia: c.famiglia,
      peso: c.peso,
      scala: c.scala,
      zoom: c.zoom,
    });
    const segnale = await attendiSegnale(pg, c.famiglia, c.peso);
    const m = await misura(pg, INDICE);
    m.segnale = segnale.nome;
    check(segnale.nome === "cura" && segnale.facce > 0,
      `${c.nome}: cura agganciata e font vero caricato (${segnale.facce} facce)`);
    if (m.errore) {
      check(false, `${c.nome}: ${m.errore}`);
      continue;
    }
    riporta(c.nome, m);
    check(
      m.scorciatoia === true,
      `${c.nome}: il disegno usa la scorciatoia di riga (altrimenti caret e grafemi combaciano per costruzione)`,
    );
    check(
      Math.abs(m.scartoPx) <= SOGLIA_PX,
      `${c.nome}: caret entro ${SOGLIA_PX} px dal grafema (scarto misurato ${m.scartoPx.toFixed(2)} px)`,
    );
  } finally {
    await ctx.close();
  }
}

// ── F · RIAPERTURA DEL PROGETTO ─────────────────────────────────────────────
// Il caso piu' vicino alla vita vera: il progetto e' gia' salvato con una
// famiglia pigra, e viene RIAPERTO in una pagina nuova dove quel font non e'
// ancora sceso. Fabric misura durante `loadFromJSON`, con il ripiego.
{
  const nome = "F · riapertura del progetto (font lazy)";
  console.log(`\n[${nome}] famiglia Cormorant Garamond`);
  const { ctx: c1, pg: p1 } = await newEditorPage();
  let json;
  try {
    await precaricaFont(p1, "Cormorant Garamond");
    await creaTesto(p1, { testo: TESTO, famiglia: "Cormorant Garamond" });
    await attendiSegnale(p1, "Cormorant Garamond", 400);
    json = await p1.evaluate(() =>
      JSON.stringify(window.__ed.canvas.toJSON(["name", "selectable", "hasControls"])),
    );
  } finally {
    await c1.close();
  }

  const { ctx: c2, pg: p2 } = await newEditorPage();
  try {
    await p2.evaluate(
      (j) =>
        new Promise((res) => {
          const c = window.__ed.canvas;
          c.loadFromJSON(JSON.parse(j), () => {
            c.renderAll();
            const t = c.getObjects().find((o) => /text/i.test(o.type || ""));
            if (t) c.setActiveObject(t);
            res();
          });
        }),
      json,
    );
    const segnale = await attendiSegnale(p2, "Cormorant Garamond", 400);
    const m = await misura(p2, INDICE);
    m.segnale = segnale.nome;
    check(segnale.nome === "cura" && segnale.facce > 0,
      `${nome}: cura agganciata e font vero caricato (${segnale.facce} facce)`);
    if (m.errore) check(false, `${nome}: ${m.errore}`);
    else {
      riporta(nome, m);
      check(m.scorciatoia === true, `${nome}: il disegno usa la scorciatoia di riga`);
      check(
        Math.abs(m.scartoPx) <= SOGLIA_PX,
        `${nome}: caret entro ${SOGLIA_PX} px dal grafema (scarto misurato ${m.scartoPx.toFixed(2)} px)`,
      );
    }
  } finally {
    await c2.close();
  }
}

// ── G/H · IL PAN (lettera 380): il caret segue il pixel anche a tela spostata
// La differenza caret↔grafema vive nello spazio dell'OGGETTO e la conversione
// in px schermo usa scala×zoom: sotto un pan il vettore di vista trasla
// caret e grafemi INSIEME, quindi il punto regge per costruzione — ma non va
// supposto: si misura, alle stesse condizioni D2/E della matrice, con la tela
// davvero spostata (viewportTransform con traslazione non nulla, come il gesto
// della mano) e la stessa soglia di un pixel.
const CON_PAN = [
  { nome: "G · pan +250,-120 a zoom 50%", famiglia: "Caveat", peso: 600, zoom: 0.5, pan: [250, -120] },
  { nome: "H · pan +90,+60 a zoom 200%", famiglia: "Abril Fatface", zoom: 2, pan: [90, 60] },
];

for (const c of CON_PAN) {
  console.log(`\n[${c.nome}] famiglia ${c.famiglia}`);
  const { ctx, pg } = await newEditorPage();
  try {
    await creaTesto(pg, { testo: TESTO, famiglia: c.famiglia, peso: c.peso, zoom: c.zoom });
    const segnale = await attendiSegnale(pg, c.famiglia, c.peso ?? 400);
    check(segnale.nome === "cura" && segnale.facce > 0,
      `${c.nome}: cura agganciata e font vero caricato (${segnale.facce} facce)`);
    // il pan: lo stesso gesto della mano — traslazione nella viewportTransform
    await pg.evaluate((pan) => {
      const canvas = window.__ed.canvas;
      const v = canvas.viewportTransform;
      canvas.setViewportTransform([v[0], v[1], v[2], v[3], v[4] + pan[0], v[5] + pan[1]]);
      canvas.renderAll();
    }, c.pan);
    const spostata = await pg.evaluate(() => {
      const v = window.__ed.canvas.viewportTransform;
      return v[4] !== 0 || v[5] !== 0;
    });
    check(spostata, `${c.nome}: la tela è davvero spostata (viewportTransform con offset)`);
    const m = await misura(pg, INDICE);
    if (m.errore) {
      check(false, `${c.nome}: ${m.errore}`);
      continue;
    }
    riporta(c.nome, m);
    check(m.scorciatoia === true, `${c.nome}: il disegno usa la scorciatoia di riga`);
    check(
      Math.abs(m.scartoPx) <= SOGLIA_PX,
      `${c.nome}: caret entro ${SOGLIA_PX} px dal grafema anche a tela spostata (scarto ${m.scartoPx.toFixed(2)} px)`,
    );
  } finally {
    await ctx.close();
  }
}

// ── LO SMOKE AL VIVO A DUE ZOOM (lettera 380) ────────────────────────────────
// La matematica regge, ma il caret DISEGNATO va visto nei pixel: a zoom 50% e
// 200%, col testo in modifica, si legge il profilo di scurità delle colonne
// del canvas superiore e si cerca la colonna del caret — che lampeggia, quindi
// tre profili a 0/300/600 ms e per ogni colonna il MASSIMO (il caret acceso
// sta in almeno un profilo, i glifi restano costanti). Atteso: la colonna
// proiettata oggetto→schermo (origine oggetto × zoom + traslazione della
// vista), entro ±3 px, PRIMA e DOPO un pan di +140,-80.
{
  console.log("\n[SMOKE AL VIVO · il caret disegnato, a zoom 50% e 200%, prima e dopo il pan]");
  const { ctx, pg } = await newEditorPage();
  try {
    const famiglia = "Bangers"; // il controllo della matrice: font già caricato
    await precaricaFont(pg, famiglia);
    await creaTesto(pg, { testo: TESTO, famiglia });
    await attendiSegnale(pg, famiglia, 400);
    // addText centra l'oggetto: lo porto in angolo con origine esplicita, così
    // ai due zoom il testo e il caret stanno dentro il canvas visibile
    await pg.evaluate(() => {
      const canvas = window.__ed.canvas;
      const t = canvas.getActiveObject();
      t.set({ originX: "left", originY: "top", left: 40, top: 40 });
      t.setCoords();
      canvas.renderAll();
    });

    // il profilo delle colonne attorno al punto atteso + il punto atteso stesso
    const profilo = (indice) =>
      pg.evaluate((idx) => {
        const canvas = window.__ed.canvas;
        const t = canvas.getActiveObject();
        if (!t.isEditing) t.enterEditing();
        t.selectionStart = t.selectionEnd = idx;
        t.cursorOffsetCache = {};
        const b = t._getCursorBoundaries(idx);
        const v = canvas.viewportTransform;
        const zoom = canvas.getZoom();
        // ⚠️ b.left è nell'ORIGINE CENTRO di Fabric (−larghezza/2): la barra del
        // caret disegnata sta a larghezza/2 + b.left + b.leftOffset dal bordo
        // sinistro dell'oggetto, in unità non scalate — poi scala e zoom.
        const atteso = Math.round(
          ((t.left ?? 0) +
            ((t.width ?? 0) / 2 + (b.left ?? 0) + (b.leftOffset ?? 0)) * (t.scaleX ?? 1)) *
            zoom +
            v[4],
        );
        const raggio = 14;
        const x0 = Math.max(0, atteso - raggio);
        const y0 = Math.max(0, Math.round((t.top ?? 0) * zoom + v[5]));
        const w = raggio * 2;
        const h = Math.max(10, Math.min(Math.round(50 * zoom), canvas.upperCanvasEl.height - y0 - 2));
        const leggiProfilo = () => {
          const dati = canvas.upperCanvasEl.getContext("2d").getImageData(x0, y0, w, h).data;
          const profilo = new Array(w).fill(0);
          for (let yy = 0; yy < h; yy++) {
            for (let xx = 0; xx < w; xx++) {
              const i = (yy * w + xx) * 4;
              const a = dati[i + 3];
              const l = Math.min(dati[i], dati[i + 1], dati[i + 2]);
              if (a > 10 && l < 230) profilo[xx] += 1;
            }
          }
          return profilo;
        };
        const p1 = leggiProfilo();
        return new Promise((risolvi) => {
          setTimeout(() => {
            const p2 = leggiProfilo();
            setTimeout(() => {
              const p3 = leggiProfilo();
              const massimo = new Array(w).fill(0);
              for (let xx = 0; xx < w; xx++) massimo[xx] = Math.max(p1[xx], p2[xx], p3[xx]);
              risolvi({ x0, atteso, massimo });
            }, 300);
          }, 300);
        });
      }, indice);

    let esiti = { ok: 0, ko: 0 };
    for (const zoom of [0.5, 2]) {
      await pg.evaluate((z) => {
        const canvas = window.__ed.canvas;
        canvas.setZoom(z);
        canvas.setViewportTransform([z, 0, 0, z, 60, 60]);
        canvas.renderAll();
      }, zoom);
      await pg.waitForTimeout(250);
      const avanti = async (etichetta) => {
        const r = await profilo(INDICE);
        let migliore = -1, colonna = -1;
        r.massimo.forEach((c, i) => { if (c > migliore) { migliore = c; colonna = r.x0 + i; } });
        const scarto = colonna - r.atteso;
        const passa = migliore >= 2 && Math.abs(scarto) <= 3;
        esiti[passa ? "ok" : "ko"] += 1;
        void esiti;
        check(passa, `${etichetta}: il caret disegnato sta a ${colonna} contro l'atteso ${r.atteso} (scarto ${scarto} px)`);
      };
      await avanti(`zoom ${Math.round(zoom * 100)}%`);
      // il pan al vivo: +140,-80 nella viewportTransform
      await pg.evaluate(() => {
        const canvas = window.__ed.canvas;
        const v = canvas.viewportTransform;
        canvas.setViewportTransform([v[0], v[1], v[2], v[3], v[4] + 140, v[5] - 80]);
        canvas.renderAll();
      });
      await pg.waitForTimeout(250);
      await avanti(`zoom ${Math.round(zoom * 100)}% dopo pan (+140,-80)`);
    }

  } finally {
    await ctx.close();
  }
}

await browser.close();

console.log("\n── TAVOLA DELLE MISURE ──────────────────────────────────────");
for (const m of misure) {
  console.log(
    `${m.nome.padEnd(40)} scarto ${String(m.scartoOggetto?.toFixed(3)).padStart(9)} u.ogg` +
      ` → ${String(m.scartoPx?.toFixed(3)).padStart(9)} px schermo   [segnale: ${m.segnale}]`,
  );
}
console.log(`\n${total - failures.length}/${total} verifiche`);
if (failures.length) {
  console.log("ROSSE:");
  for (const f of failures) console.log("  -", f);
  process.exit(1);
}
