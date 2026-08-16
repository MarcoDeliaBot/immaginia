// ─────────────────────────────────────────────────────────────────────────────
// I TRE HERO DELLA VOCE 15 — COSTRUITI E RESI NELL'EDITOR VERO.
//
//   npx tsx scripts/renders-hero.mjs            (serve un server su BASE_URL)
//
// ── PERCHÉ QUESTO SCRIPT COSTRUISCE, E NON SI LIMITA A FOTOGRAFARE ──
// Un JSON fabric scritto a mano ha coordinate che nessuno ha mai visto rendere:
// il primo che apre il modello trova il testo fuori dal foglio. Qui il disegno
// nasce DENTRO l'editor vero (`/demo`, `window.__ed` + `window.__fabric`): il
// foglio è quello che crea l'editor, le misure del testo le calcola Fabric coi
// font veri caricati, e il JSON è letteralmente `canvas.toJSON(JSON_KEYS)` —
// la stessa serializzazione con cui l'editor salva i progetti delle persone.
// Quindi la sorgente di verità è il LAYOUT qui sotto, dichiarativo e
// rileggibile; i tre file JSON sono il suo prodotto, non un'opera d'arte da
// modificare a mano.
//
// ── E PERCHÉ CONTROLLA INVECE DI FIDARSI ──
// La versione precedente di questo script dichiarava «ok» guardando due
// numeri: quanti oggetti e quanti byte pesava la miniatura. Entrambi erano
// verdi mentre le miniature erano fotografie della finestra dell'editor —
// righelli, sfondo grigio e il pulsante tagliato a metà — e mentre il foglio e
// il disegno stavano in due sistemi di coordinate diversi. Un controllo che
// non può fallire non è un controllo. Qui si pretende, per ognuno:
//   · ogni oggetto dentro il foglio, con le misure VERE lette da Fabric;
//   · il ritaglio della miniatura preso dal foglio (`left/top/width/height`
//     del rettangolo "clip"), non dall'elemento canvas della pagina;
//   · il `clipPath` di canvas presente nel JSON — senza, Fabric alla riapertura
//     lo azzera e tutto ciò che esce dal foglio resta visibile;
//   · le proporzioni della miniatura uguali a quelle del foglio.
// Il resto delle promesse della voce (zone sicure, contrasto, gerarchia
// tipografica) lo pretende `tests/hero-templates.test.ts` sui file prodotti.
//
// ── LICENZE E DATI ──
// Nessun asset esterno: solo rettangoli, cerchi e testo, con i font già
// self-hostati nel repo (OFL/Apache via fontsource). L'unico spazio per una
// fotografia è una CORNICE VUOTA, che chi usa il modello riempie con la
// propria immagine. Niente indirizzi, nomi o recapiti reali: i contatti di
// esempio usano il dominio riservato `example.com` (RFC 2606).
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";
import { JSON_KEYS } from "../src/features/editor/serialization-keys.ts";

const LARGHEZZA = 1920;
const ALTEZZA = 1080;
/** 960×540: stessa taglia di miniatura degli altri built-in orizzontali. */
const SCALA_MINIATURA = 0.5;

const CARTELLA_JSON = "src/features/editor/data/templates";
const CARTELLA_PNG = "public/templates";

// ── I TRE LAYOUT ────────────────────────────────────────────────────────────
// Coordinate RELATIVE al foglio (0,0 = angolo in alto a sinistra del foglio).
// Lo script le somma all'origine vera del foglio creato dall'editor.
//
// La colonna di testo sta fra x=260 e x=1660 in tutti e tre, e non è un gusto:
// è la zona sicura di una hero "web" (`features/hero/zone-sicure.ts`), cioè la
// parte che sopravvive a tutti i ritagli previsti — 16:9, 3:2 e 4:3. Un titolo
// più a sinistra sparirebbe sullo schermo stretto senza che niente lo dica.
// Le decorazioni possono uscirne: se un cerchio viene tagliato non si perde
// nessuna informazione.

const heroLancio = {
  id: "hero-lancio",
  nome: "Hero lancio prodotto — web",
  livelli: [
    { tipo: "rect", nome: "Sfondo", x: 0, y: 0, w: LARGHEZZA, h: ALTEZZA, fill: "#0B1220" },
    { tipo: "circle", nome: "Alone", cx: 1500, cy: 300, r: 300, fill: "#12203A" },
    { tipo: "circle", nome: "Alone piccolo", cx: 1140, cy: 900, r: 140, fill: "#0F1B2E" },
    {
      tipo: "cornice",
      nome: "picture-frame",
      x: 1120, y: 250, w: 540, h: 580,
      rx: 18,
    },
    { tipo: "rect", nome: "Segno del logo", x: 300, y: 140, w: 48, h: 48, rx: 10, fill: "#22D3EE" },
    {
      tipo: "testo", nome: "Logo (segnaposto)",
      testo: "IL TUO LOGO",
      x: 368, y: 150, w: 400,
      corpo: 26, font: "Space Grotesk", peso: 700, spaziatura: 120,
      fill: "#E2E8F0",
    },
    { tipo: "rect", nome: "Barra accento", x: 260, y: 352, w: 8, h: 292, fill: "#22D3EE" },
    {
      tipo: "testo", nome: "Etichetta",
      testo: "NOVITÀ · DISPONIBILE ORA",
      x: 300, y: 258, w: 740,
      corpo: 26, font: "Space Grotesk", peso: 700, spaziatura: 300,
      fill: "#7DD3FC",
    },
    {
      tipo: "testo", nome: "Titolo",
      testo: "Il futuro\ndel design,\noggi.",
      x: 300, y: 340, w: 760,
      corpo: 92, font: "Anton", interlinea: 1.06,
      fill: "#F8FAFC",
    },
    {
      tipo: "testo", nome: "Sottotitolo",
      testo: "Crea come un professionista.\nSenza curva di apprendimento, senza costi.",
      x: 300, y: 690, w: 740,
      corpo: 30, font: "Space Grotesk", interlinea: 1.4,
      fill: "#CBD5E1",
    },
    { tipo: "rect", nome: "Pulsante", x: 300, y: 812, w: 404, h: 92, rx: 10, fill: "#22D3EE" },
    {
      tipo: "testo", nome: "Testo pulsante",
      testo: "INIZIA ORA — È GRATIS",
      x: 300, y: 841, w: 404,
      corpo: 28, font: "Space Grotesk", peso: 700, allineamento: "center",
      fill: "#06121F",
    },
    {
      tipo: "testo", nome: "Nota",
      testo: "Nessuna carta richiesta · Esportazione in alta risoluzione",
      x: 300, y: 952, w: 760,
      corpo: 24, font: "Poppins",
      fill: "#94A3B8",
    },
  ],
};

const heroConferenza = {
  id: "hero-conferenza",
  nome: "Hero evento — web",
  livelli: [
    { tipo: "rect", nome: "Sfondo", x: 0, y: 0, w: LARGHEZZA, h: ALTEZZA, fill: "#F6F1E7" },
    { tipo: "rect", nome: "Pannello", x: 0, y: 0, w: 900, h: ALTEZZA, fill: "#14213D" },
    { tipo: "rect", nome: "Filetto", x: 300, y: 250, w: 80, h: 3, fill: "#E8B75B" },
    {
      tipo: "testo", nome: "Etichetta",
      testo: "CONFERENZA · TERZA EDIZIONE",
      x: 300, y: 296, w: 570,
      corpo: 24, font: "Montserrat", peso: 700, spaziatura: 150,
      fill: "#E8B75B",
    },
    {
      tipo: "testo", nome: "Titolo",
      testo: "Creatività\nin scena.",
      x: 300, y: 372, w: 560,
      corpo: 86, font: "Playfair Display", peso: 700, interlinea: 1.1,
      fill: "#F8F5EF",
    },
    {
      tipo: "testo", nome: "Sottotitolo",
      testo: "Due giorni di design, colore e tipografia\nper chi fa le cose sul serio.",
      x: 300, y: 618, w: 520,
      corpo: 26, font: "Montserrat", interlinea: 1.45,
      fill: "#C9D2E6",
    },
    {
      tipo: "rect", nome: "Pulsante",
      x: 300, y: 766, w: 268, h: 74,
      fill: "transparent", stroke: "#E8B75B", strokeWidth: 2,
    },
    {
      tipo: "testo", nome: "Testo pulsante",
      testo: "BIGLIETTI",
      x: 300, y: 789, w: 268,
      corpo: 24, font: "Montserrat", peso: 700, spaziatura: 160, allineamento: "center",
      fill: "#E8B75B",
    },
    {
      tipo: "testo", nome: "Giorno",
      testo: "15",
      x: 1040, y: 236, w: 620,
      corpo: 260, font: "Oswald", peso: 700,
      fill: "#14213D",
    },
    {
      tipo: "testo", nome: "Mese",
      testo: "OTTOBRE 2026",
      x: 1040, y: 574, w: 620,
      corpo: 58, font: "Oswald", peso: 500, spaziatura: 90,
      fill: "#14213D",
    },
    { tipo: "rect", nome: "Filo", x: 1040, y: 688, w: 620, h: 3, fill: "#14213D" },
    {
      tipo: "testo", nome: "Dettagli",
      testo: "Teatro Comunale · ingresso dalle 9:00\nVenti relatori · otto laboratori\nBiglietti da 20 €",
      x: 1040, y: 730, w: 620,
      corpo: 26, font: "Montserrat", interlinea: 1.6,
      fill: "#3A3F51",
    },
    {
      tipo: "testo", nome: "Contatto",
      testo: "iscrizioni@example.com",
      x: 1040, y: 900, w: 620,
      corpo: 34, font: "Caveat", peso: 600,
      fill: "#6B4E10",
    },
  ],
};

const heroStudio = {
  id: "hero-studio",
  nome: "Hero studio creativo — web",
  livelli: [
    { tipo: "rect", nome: "Sfondo", x: 0, y: 0, w: LARGHEZZA, h: ALTEZZA, fill: "#FAFAF7" },
    // I quattro angoli: due filetti ciascuno, dentro la zona sicura. Il
    // riquadro che disegnano (150…930) è centrato sul foglio come il testo.
    { tipo: "rect", nome: "Angolo 1 orizzontale", x: 260, y: 150, w: 110, h: 3, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 1 verticale", x: 260, y: 150, w: 3, h: 110, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 2 orizzontale", x: 1550, y: 150, w: 110, h: 3, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 2 verticale", x: 1657, y: 150, w: 3, h: 110, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 3 orizzontale", x: 260, y: 927, w: 110, h: 3, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 3 verticale", x: 260, y: 820, w: 3, h: 110, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 4 orizzontale", x: 1550, y: 927, w: 110, h: 3, fill: "#111111" },
    { tipo: "rect", nome: "Angolo 4 verticale", x: 1657, y: 820, w: 3, h: 110, fill: "#111111" },
    {
      tipo: "testo", nome: "Titolo",
      testo: "STUDIO",
      x: 260, y: 250, w: 1400,
      corpo: 150, font: "Montserrat", peso: 900, spaziatura: 120, allineamento: "center",
      fill: "#111111",
    },
    {
      tipo: "testo", nome: "Firma",
      testo: "creativo",
      x: 260, y: 432, w: 1400,
      corpo: 108, font: "Caveat", peso: 600, allineamento: "center",
      fill: "#C2410C",
    },
    { tipo: "rect", nome: "Filo", x: 860, y: 604, w: 200, h: 3, fill: "#111111" },
    {
      tipo: "testo", nome: "Descrizione",
      testo: "Identità visive, editoriali e siti\nche restano addosso.",
      x: 460, y: 650, w: 1000,
      corpo: 30, font: "Poppins", interlinea: 1.5, allineamento: "center",
      fill: "#4B4B4B",
    },
    {
      tipo: "testo", nome: "Piede",
      testo: "DAL 2019 · ROMA E OVUNQUE",
      x: 460, y: 804, w: 1000,
      corpo: 24, font: "Poppins", spaziatura: 200, allineamento: "center",
      fill: "#6B6B6B",
    },
  ],
};

const HERO = [heroLancio, heroConferenza, heroStudio];

// ── LA COSTRUZIONE, DENTRO LA PAGINA ────────────────────────────────────────
// Vive come stringa passata a `page.evaluate`: gira nel browser, dove esistono
// `window.__ed` (l'editor vero) e `window.__fabric`.
const costruisci = async (page, hero, chiavi) =>
  page.evaluate(
    async ({ hero, chiavi, larghezza, altezza, scala }) => {
      const ed = window.__ed;
      const fabric = window.__fabric;
      const canvas = ed.canvas;
      const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

      // 1. I font PRIMA degli oggetti: Fabric misura il testo al momento in cui
      //    l'oggetto nasce. Con il font non ancora arrivato misurerebbe il
      //    ripiego, e il JSON porterebbe per sempre quelle misure sbagliate.
      const famiglie = new Set();
      for (const l of hero.livelli) {
        if (l.tipo === "testo") famiglie.add(`${l.peso || 400} ${l.corpo}px "${l.font}"`);
      }
      for (const f of famiglie) {
        try {
          await document.fonts.load(f);
        } catch {
          /* il controllo sui font lo fa il chiamante guardando l'esito */
        }
      }
      await document.fonts.ready;

      // 2. Il foglio: misura vera, e si legge da lui l'origine.
      ed.changeSize({ width: larghezza, height: altezza });
      ed.autoZoom();
      await attesa(300);
      const foglio = ed.getWorkspace();
      if (!foglio) return { errore: "nessun foglio sul canvas" };
      const ox = foglio.left ?? 0;
      const oy = foglio.top ?? 0;

      // 3. Tavola pulita: via tutto tranne il foglio.
      for (const o of [...canvas.getObjects()]) {
        if (o.name !== "clip") canvas.remove(o);
      }

      // 4. Gli oggetti, nell'ordine dichiarato (dal fondo alla cima).
      const creati = [];
      for (const l of hero.livelli) {
        let oggetto = null;
        if (l.tipo === "rect" || l.tipo === "cornice") {
          oggetto = new fabric.Rect({
            left: ox + l.x,
            top: oy + l.y,
            width: l.w,
            height: l.h,
            fill: l.tipo === "cornice" ? "#dbe1e6" : l.fill,
            rx: l.rx || 0,
            ry: l.rx || 0,
            stroke: l.stroke || null,
            strokeWidth: l.stroke ? l.strokeWidth || 1 : 0,
            name: l.nome,
          });
          if (l.tipo === "cornice") {
            Object.assign(oggetto, { isFrame: true, frameId: `hero-${hero.id}` });
          }
        } else if (l.tipo === "circle") {
          oggetto = new fabric.Circle({
            left: ox + l.cx - l.r,
            top: oy + l.cy - l.r,
            radius: l.r,
            fill: l.fill,
            name: l.nome,
          });
        } else if (l.tipo === "testo") {
          oggetto = new fabric.Textbox(l.testo, {
            left: ox + l.x,
            top: oy + l.y,
            width: l.w,
            fontSize: l.corpo,
            fontFamily: l.font,
            fontWeight: l.peso || 400,
            lineHeight: l.interlinea || 1.16,
            charSpacing: l.spaziatura || 0,
            textAlign: l.allineamento || "left",
            fill: l.fill,
            name: l.nome,
          });
          oggetto.initDimensions?.();
        }
        if (!oggetto) return { errore: `livello sconosciuto: ${l.tipo}` };
        canvas.add(oggetto);
        creati.push(oggetto);
      }
      foglio.sendToBack();
      canvas.discardActiveObject();
      canvas.renderAll();

      // 5. `autoZoom` riclona il foglio dentro `canvas.clipPath`: è quello che
      //    finisce nel JSON e che, alla riapertura, tiene il disegno dentro il
      //    foglio. Senza, Fabric azzera il clip e il modello «sborda».
      ed.autoZoom();
      await attesa(400);

      // 6. Le misure VERE, prese da Fabric dopo il render.
      const misure = creati.map((o, i) => {
        const r = o.getBoundingRect(true, true);
        return {
          nome: hero.livelli[i].nome,
          tipo: o.type,
          left: Math.round((r.left - ox) * 100) / 100,
          top: Math.round((r.top - oy) * 100) / 100,
          width: Math.round(r.width * 100) / 100,
          height: Math.round(r.height * 100) / 100,
          corpo: o.fontSize ?? null,
          font: o.fontFamily ?? null,
        };
      });

      // 7. Il JSON: la stessa serializzazione con cui l'editor salva davvero.
      //    Via gli `objectId`: sono UUID casuali, e lasciarli dentro renderebbe
      //    ogni ri-esecuzione dello script un diff diverso a disegno identico —
      //    cioè impossibile distinguere «ho cambiato il layout» da «ho
      //    rilanciato». L'editor li riassegna al caricamento
      //    (`ensureCanvasObjectIds`), quindi non si perde niente.
      const json = canvas.toJSON(chiavi);
      for (const o of json.objects) delete o.objectId;

      // 8. La miniatura: ritaglio sul FOGLIO, come fa «Salva PNG».
      const vptPrima = canvas.viewportTransform.slice();
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      const dataUrl = canvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier: scala,
        width: foglio.width,
        height: foglio.height,
        left: foglio.left,
        top: foglio.top,
      });
      canvas.setViewportTransform(vptPrima);
      canvas.requestRenderAll();

      return {
        json,
        dataUrl,
        misure,
        foglio: { left: foglio.left, top: foglio.top, width: foglio.width, height: foglio.height },
        fontMancanti: [...famiglie].filter((f) => !document.fonts.check(f)),
      };
    },
    { hero, chiavi, larghezza: LARGHEZZA, altezza: ALTEZZA, scala: SCALA_MINIATURA },
  );

// ── ESECUZIONE ──────────────────────────────────────────────────────────────
const problemi = [];
const segnala = (id, messaggio) => {
  problemi.push(`${id}: ${messaggio}`);
  console.error(`  ✗ ${id} — ${messaggio}`);
};

mkdirSync(CARTELLA_JSON, { recursive: true });
mkdirSync(CARTELLA_PNG, { recursive: true });

const browser = await chromium.launch(launchOptions);
try {
  for (const hero of HERO) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    try {
      await page.goto(`${BASE_URL}/demo`, {
        waitUntil: "domcontentloaded",
        timeout: 90_000,
      });
      await page.waitForFunction(() => !!window.__ed && !!window.__fabric, {
        timeout: 60_000,
      });
      // ⚠️ Il conto dei problemi PRIMA: se questo hero ne accumula anche uno
      // solo, i suoi file non si scrivono. Senza questa riga un controllo rosso
      // sovrascriverebbe comunque il JSON e la miniatura buoni con quelli
      // rotti, e l'unica difesa resterebbe il codice d'uscita — cioè si
      // perderebbe il lavoro buono proprio nel giro in cui qualcosa è andato
      // storto.
      const problemiPrima = problemi.length;

      const esito = await costruisci(page, hero, JSON_KEYS);
      if (esito?.errore) {
        segnala(hero.id, esito.errore);
        continue;
      }

      // ── I CONTROLLI CHE POSSONO FALLIRE ──
      if (esito.fontMancanti.length) {
        segnala(hero.id, `font non caricati: ${esito.fontMancanti.join(", ")}`);
      }
      if (esito.foglio.width !== LARGHEZZA || esito.foglio.height !== ALTEZZA) {
        segnala(
          hero.id,
          `foglio ${esito.foglio.width}×${esito.foglio.height}, atteso ${LARGHEZZA}×${ALTEZZA}`,
        );
      }
      for (const m of esito.misure) {
        const fuori =
          m.left < -0.5 ||
          m.top < -0.5 ||
          m.left + m.width > LARGHEZZA + 0.5 ||
          m.top + m.height > ALTEZZA + 0.5;
        if (fuori) {
          segnala(
            hero.id,
            `«${m.nome}» esce dal foglio: ${Math.round(m.left)},${Math.round(m.top)} ${Math.round(m.width)}×${Math.round(m.height)}`,
          );
        }
      }
      if (!esito.json.clipPath) {
        segnala(hero.id, "JSON senza clipPath: alla riapertura il disegno sborderebbe");
      }
      const clip = esito.json.objects.find((o) => o.name === "clip");
      if (!clip) {
        segnala(hero.id, "JSON senza il rettangolo «clip»");
      } else if (
        esito.json.clipPath &&
        (Math.abs(clip.left - esito.json.clipPath.left) > 0.5 ||
          Math.abs(clip.top - esito.json.clipPath.top) > 0.5)
      ) {
        segnala(hero.id, "clipPath e foglio in due posizioni diverse");
      }

      const png = Buffer.from(esito.dataUrl.split(",")[1], "base64");
      const larghezzaPng = png.readUInt32BE(16);
      const altezzaPng = png.readUInt32BE(20);
      const attesaW = Math.round(LARGHEZZA * SCALA_MINIATURA);
      const attesaH = Math.round(ALTEZZA * SCALA_MINIATURA);
      if (larghezzaPng !== attesaW || altezzaPng !== attesaH) {
        segnala(
          hero.id,
          `miniatura ${larghezzaPng}×${altezzaPng}, attesa ${attesaW}×${attesaH} (ritaglio sbagliato)`,
        );
      }

      if (problemi.length !== problemiPrima) {
        console.error(`  · ${hero.id}: file NON riscritti, quelli buoni restano al loro posto`);
        continue;
      }

      writeFileSync(`${CARTELLA_JSON}/${hero.id}.json`, `${JSON.stringify(esito.json, null, 1)}\n`);
      writeFileSync(`${CARTELLA_PNG}/${hero.id}.png`, png);

      console.log(
        `  ✓ ${hero.id} — ${esito.json.objects.length - 1} livelli, miniatura ${larghezzaPng}×${altezzaPng} (${png.length} B)`,
      );
      for (const m of esito.misure) {
        console.log(
          `      ${m.nome.padEnd(22)} ${String(Math.round(m.left)).padStart(5)},${String(Math.round(m.top)).padStart(5)}  ${String(Math.round(m.width)).padStart(5)}×${String(Math.round(m.height)).padStart(4)}${m.corpo ? `  ${m.font} ${m.corpo}` : ""}`,
        );
      }
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (problemi.length) {
  console.error(`\n✗ ${problemi.length} problemi:\n  - ${problemi.join("\n  - ")}\n`);
  process.exit(1);
}
console.log("\n✓ tre hero costruiti nell'editor vero, JSON e miniature aggiornati\n");
