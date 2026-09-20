// ─────────────────────────────────────────────────────────────────────────────
// LE FOTO DEI TEMPLATE (voce 258, 30/8) — il catalogo smette di mostrare tele
// grigie: i cinque template nati nel database (voce 233) ricevono UNA foto
// ciascuno, generata col NOSTRO generatore (FLUX.1-schnell sullo Space
// ufficiale — la stessa strada della rotta /generate-image, niente chiavi
// nuove, decisione di Marco del 29/8: opzione 3).
//
// ── IL TETTO ──
// Marco ha autorizzato AL MASSIMO 50 generazioni. Il contatore vive in
// scripts/foto-258-uso.json e sopravvive ai rilanci: al cinquantesimo lo
// script SI FERMA DA SOLO e chiede di riferire. Nessuna generazione parte
// fuori da questo script.
//
// ── LE TRE AZIONI ──
//   node scripts/foto-template-258.mjs genera    (~20 foto, 4 candidati per slot)
//   node scripts/foto-template-258.mjs completa  (solo 1 candidata per slot vuoto)
//   node scripts/foto-template-258.mjs applica   (1 foto a testa dentro i 5 JSON)
//   node scripts/foto-template-258.mjs report    (contatore e stato)
//
// ── PERCHÉ UNA FOTO SOLA PER MODELLO ──
// È la lezione della voce 227 (i tre della ristorazione): il tentativo con
// dieci slot foto non esisteva senza dieci ritagli. Qui uno slot = una foto,
// il resto resta testo modificabile.
//
// ── VIETATI DENTRO LE FOTO (capitolato della voce) ──
// testo, volti riconoscibili, loghi. I prompt sono scritti per evitarli e le
// miniature renderizzate nell'editor vero (scripts/renders-cinque.mjs) sono il
// controllo finale a occhio: quella che si vede si rifiuta.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";

import sharp from "sharp";

import {
  ATTESA_BASE_MS as ATTESA_BASE_PREDEFINITA,
  ATTESA_MAX_MS as ATTESA_MAX_PREDEFINITA,
  prossimaAttesa,
} from "./backoff-foto-258.mjs";

const CONTATORE = "scripts/foto-258-uso.json";
const CARTELLA_FOTO = "public/templates/foto";
const TETTO = 50; // la parola data a Marco: al limite STOP e report

// ── L'HOST DELLO SPACE, LETTO DALLA FONTE UNICA ─────────────────────────────
// La stringa non si copia: `fornitori-immagine.ts` è l'unica copia vera, e se
// un giorno cambia qui la lettura segue (avviso se il formato cambia).
const hostDellaFonte = () => {
  const t = readFileSync("src/lib/fornitori-immagine.ts", "utf-8");
  const blocco = t.slice(t.indexOf('id: "space-flux-schnell"'));
  const m = blocco.match(/modello:\s*"([^"]+)"/);
  if (!m) throw new Error("host dello Space non trovato in fornitori-immagine.ts");
  return m[1];
};

// ── IL MANIFESTO: 5 slot × 4 candidati = 20 foto ────────────────────────────
// Le proporzioni generate sono quelle del generatore (multipli di 16); lo slot
// nel template le ritaglia col cover (clipPath) — vedi `applica`.
// Lo stile è l'hint «Fotografia» dell'app (src/lib/image-prompt.ts), in coda
// come fa buildImagePrompt.
const STILE_FOTO = "photograph, natural light, sharp focus, 50mm";
const VIETATI = "no text, no letters, no logos, no watermarks, no faces";
const M = (slug, variante, ratio, prompt) => ({
  file: `${slug}-${variante}.jpg`,
  slot: slug,
  variante,
  width: ratio.width,
  height: ratio.height,
  prompt: `${prompt}, ${VIETATI}, ${STILE_FOTO}`,
});

const R = {
  orizzontale: { width: 1216, height: 688 },
  cartolina: { width: 1184, height: 896 },
};

const MANIFESTO = [
  // ⚠️ L'ORDINE È LA POLITICA DELLA QUOTA: la prima variante di OGNI slot
  // precede le candidate extra — la quota anonima dello Space arriva a
  // raffiche (3 al giro, misurato il 30/8), e con poco budget una foto per
  // slot vale più di quattro per il primo slot e zero per gli altri.
  M("storia-saldi-40", "a", R.cartolina, "flat lay of folded colorful sweaters on a dark purple background, soft studio light"),
  M("volantino-grande-apertura", "a", R.orizzontale, "kraft paper shopping bags and gift boxes on a wooden counter, warm morning light"),
  M("slide-pitch-16-9", "a", R.cartolina, "modern glass office building facade at sunrise, abstract geometry"),
  M("copertina-podcast", "a", R.orizzontale, "vintage studio microphone with warm rim light on dark background"),
  M("menu-del-giorno-a4", "a", R.orizzontale, "fresh tomatoes basil and olive oil on a rustic wooden table, top view"),
  // ── le candidate extra, una seconda variante per slot poi la terza … ──
  M("storia-saldi-40", "b", R.cartolina, "shopping bags in purple and gold paper on a dark background, elegant still life"),
  M("volantino-grande-apertura", "b", R.orizzontale, "green ribbon and scissors on a wooden table, grand opening still life"),
  M("slide-pitch-16-9", "b", R.cartolina, "minimal desk with closed laptop, notebook and pen, top view, morning light"),
  M("copertina-podcast", "b", R.orizzontale, "headphones on a dark table with dramatic purple lighting"),
  M("menu-del-giorno-a4", "b", R.orizzontale, "handmade pasta with flour and eggs on a wooden board, warm kitchen light"),
  M("storia-saldi-40", "c", R.cartolina, "rack of clothes with wooden hangers in a boutique, dark moody light"),
  M("volantino-grande-apertura", "c", R.orizzontale, "coffee cup and croissant on a counter by a bright window, cozy cafe"),
  M("slide-pitch-16-9", "c", R.cartolina, "abstract white staircase in a museum, minimal architecture"),
  M("copertina-podcast", "c", R.orizzontale, "audio mixing console faders close up in violet light"),
  M("menu-del-giorno-a4", "c", R.orizzontale, "artisan bread and olives on a rustic table, mediterranean still life"),
  M("storia-saldi-40", "d", R.cartolina, "sneakers and denim jacket flat lay on violet fabric, top view"),
  M("volantino-grande-apertura", "d", R.orizzontale, "open door of a bright shop with plants, sunlight streaming in"),
  M("slide-pitch-16-9", "d", R.cartolina, "white paper planes on a light background, minimal business concept"),
  M("copertina-podcast", "d", R.orizzontale, "retro radio dial glowing in the dark, close up"),
  M("menu-del-giorno-a4", "d", R.orizzontale, "rustic table with fresh bread herbs and a bowl of soup, hands outside frame"),
];

// ── il contatore, che sopravvive ai rilanci ─────────────────────────────────
const leggiUso = () =>
  existsSync(CONTATORE)
    ? JSON.parse(readFileSync(CONTATORE, "utf-8"))
    : { usate: 0, casi: [] };
const segnaUso = (uso, caso) => {
  uso.usate += 1;
  uso.casi.push({ quando: new Date().toISOString(), ...(caso ?? {}) });
  writeFileSync(CONTATORE, JSON.stringify(uso, null, 2));
  console.log(`  → generazioni usate: ${uso.usate}/${TETTO}`);
  if (uso.usate >= TETTO) {
    console.error(
      `TETTO RAGGIUNTO (${TETTO}/${TETTO}): mi fermo qui, come deciso con ` +
        `Marco. Le foto mancanti si riprendono in un secondo giro SOLO con ` +
        `una nuova autorizzazione.`,
    );
    process.exit(2);
  }
};

// ── LA CHIAMATA ALLO SPACE (stessa forma della rotta, senza token) ──────────
// Lo Space pubblico accetta la coda anonima (priorità bassa: può far aspettare
// o rifiutare nelle ore di punta — è la quota condivisa, il limite dichiarato
// anche nell'app). Il tetto di 50 è IL NOSTRO freno, non del servizio.
const generaUna = async (voce) => {
  const base = `https://${hostDellaFonte()}`;
  const invio = await fetch(`${base}/gradio_api/call/infer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [voce.prompt, 0, true, voce.width, voce.height, 4],
    }),
  });
  if (!invio.ok) throw new Error(`invio rifiutato (HTTP ${invio.status})`);
  const { event_id } = await invio.json();
  if (!event_id) throw new Error("invio senza evento: coda piena o addormentata");

  // il ritiro è un flusso SSE: l'ultima riga `data:` porta il file o l'errore
  const ritiro = await fetch(`${base}/gradio_api/call/infer/${event_id}`);
  const testo = await ritiro.text();
  const righe = testo.split("\n").filter((r) => r.startsWith("data:"));
  if (righe.length === 0) throw new Error(`ritiro senza dati: ${testo.slice(0, 120)}`);
  const ultimo = righe[righe.length - 1].slice(5).trim();
  const dato = JSON.parse(ultimo);
  if (!Array.isArray(dato) || !dato[0]?.url) {
    throw new Error(`flusso senza file: ${ultimo.slice(0, 160)}`);
  }
  const file = await fetch(dato[0].url);
  if (!file.ok) throw new Error(`scaricamento fallito (HTTP ${file.status})`);
  return Buffer.from(await file.arrayBuffer());
};

const genera = async (fermoAlPrimoGuasto = false, manifesto = MANIFESTO) => {
  mkdirSync(CARTELLA_FOTO, { recursive: true });
  const uso = leggiUso();
  console.log(`tetto ${uso.usate}/${TETTO} già usate; manifesto: ${manifesto.length} foto`);
  let fatte = 0;
  for (const voce of manifesto) {
    const destinazione = `${CARTELLA_FOTO}/${voce.file}`;
    if (existsSync(destinazione)) continue; // riprendibile: la fatta non si rifà
    if (uso.usate >= TETTO) {
      console.error(`tetto ${TETTO} raggiunto in un giro precedente: mi fermo prima di iniziare.`);
      process.exit(2);
    }
    process.stdout.write(`genero ${voce.file} … `);
    try {
      const png = await generaUna(voce);
      // lo Space torna PNG: il repo vuole JPEG leggeri (criterio 233: ~506px
      // per le miniature; qui le foto restano alla misura nativa, q80)
      const jpg = await sharp(png).jpeg({ quality: 80 }).toBuffer();
      writeFileSync(destinazione, jpg);
      segnaUso(uso, { file: voce.file, slot: voce.slot });
      fatte++;
      console.log(`ok (${(jpg.length / 1024).toFixed(0)} KB)`);
    } catch (e) {
      // un guasto NON consuma il tetto di proposito — ma si dice tutto:
      console.log(`FALLITA: ${String(e.message ?? e).slice(0, 140)}`);
      uso.casi.push({ quando: new Date().toISOString(), file: voce.file, errore: String(e.message ?? e).slice(0, 200) });
      writeFileSync(CONTATORE, JSON.stringify(uso, null, 2));
      if (fermoAlPrimoGuasto) return fatte;
    }
  }
  console.log(`\ngiro finito: ${fatte} foto nuove, contatore a ${leggiUso().usate}/${TETTO}`);
};

// ── RITENTA: i giri finché la quota anonima si ricarica ─────────────────────
// «data: null» nel ritiro è il segno della quota anonima esaurita per ora: la
// finestra si ricarica da sola, quindi si aspetta e si riprova. Le foto fatte
// non si rifanno (il giro è riprendibile), il tetto vale SEMPRE, e il numero
// di tentativi per foto è limitato: il report alla fine dice cosa è mancata.
//
// Il ritmo è un BACKOFF, non un metronomo (cura 192): attesa base 15', che
// raddoppia a ogni finestra chiusa di fila fino al tetto di 2 ore, e torna
// alla base al primo progresso. I numeri e il perché stanno in
// scripts/backoff-foto-258.mjs (la stessa funzione provata con orologio finto,
// non una copia scritta a mano che diverge).
const ritenta = async () => {
  const MAX_GIRI = Number(process.argv[3] ?? 60);
  const ATTESA_BASE_MS = Number(process.argv[4] ?? ATTESA_BASE_PREDEFINITA);
  const ATTESA_MAX_MS = Number(process.argv[5] ?? ATTESA_MAX_PREDEFINITA);
  let chiusi = 0;
  for (let giro = 1; giro <= MAX_GIRI; giro++) {
    const mancanti = MANIFESTO.filter((v) => !existsSync(`${CARTELLA_FOTO}/${v.file}`));
    if (mancanti.length === 0) break;
    if (leggiUso().usate >= TETTO) {
      console.error(`tetto ${TETTO} raggiunto: stop (report sotto)`);
      break;
    }
    console.log(`── giro ${giro}/${MAX_GIRI}: ${mancanti.length} foto mancanti ──`);
    // un tentativo per giro: se la quota è chiusa, inutili altre richieste;
    // se si apre, la foto prodotta è subito una vera del manifesto
    const prima = mancanti.length;
    await genera(true);
    const restano = MANIFESTO.filter((v) => !existsSync(`${CARTELLA_FOTO}/${v.file}`)).length;
    if (restano === 0 || giro >= MAX_GIRI) break;
    const passo = prossimaAttesa(prima, restano, chiusi, ATTESA_BASE_MS, ATTESA_MAX_MS);
    chiusi = passo.chiusi;
    console.log(`pausa ${passo.attesa / 1000}s prima del giro successivo (backoff: ${chiusi} finestre chiuse di fila, tetto ${ATTESA_MAX_MS / 1000}s)`);
    await new Promise((r) => setTimeout(r, passo.attesa));
  }
  report();
};

// ── APPLICA: una foto scelta dentro ogni template ───────────────────────────
// La scelta è CURATA (occhio, non caso): dopo `genera` si guarda a schermo e
// si scrive qui sotto il file scelto per ogni slot. `applica` compone l'oggetto
// fabric immagine col pattern della voce 227 (cover + clipPath rettangolare
// absolutePositioned) nelle coordinate degli slot decise con il render vero.
const SCELTE = {
  // valorizzato dopo il giro di generazione e la visione a schermo
  "storia-saldi-40": "storia-saldi-40-a.jpg",
  // La candidata nuova a ha una scritta inventata: scartata. Questa foto
  // e gia nostra (generazione FLUX del 30/8, compresa nelle prime 3/50).
  "volantino-grande-apertura": "storia-saldi-40-b.jpg",
  "slide-pitch-16-9": "slide-pitch-16-9-a.jpg",
  "copertina-podcast": "copertina-podcast-a.jpg",
  // Quota anonima chiusa dopo 3 successi l 8/9. Riuso della fotografia di
  // Marco gia consegnata nella voce 227 (a29de7e1), verificata a occhio:
  // niente testo, volti o loghi. Non e una nuova generazione della voce 258.
  "menu-del-giorno-a4": "spaghetti-pomodoro.jpg",
};

const SLOT = {
  "storia-saldi-40": { left: 90, top: 1080, width: 900, height: 560 },
  "volantino-grande-apertura": { left: 100, top: 880, width: 1040, height: 420 },
  "slide-pitch-16-9": { left: 1240, top: 580, width: 560, height: 370 },
  "copertina-podcast": { left: 90, top: 460, width: 900, height: 330 },
  "menu-del-giorno-a4": { left: 120, top: 1040, width: 1000, height: 400 },
};

const applica = async () => {
  if (Object.keys(SCELTE).length === 0) {
    console.error(
      "Nessuna scelta scritta in SCELTE: prima guarda le foto generate e " +
        "valorizza la mappa (slot → file), poi rilancia.",
    );
    process.exit(1);
  }
  for (const [slug, file] of Object.entries(SCELTE)) {
    const percorso = `src/features/editor/data/templates/${slug}.json`;
    const tela = JSON.parse(readFileSync(percorso, "utf-8"));
    if (tela.objects.some((o) => o.objectId === `obj_foto258-${slug}`)) {
      console.log(`${slug}: foto già presente, non si duplica`);
      continue;
    }
    const meta = await sharp(`${CARTELLA_FOTO}/${file}`).metadata();
    const slot = SLOT[slug];
    // cover: scala uniforme fino a coprire lo slot, poi il clipPath taglia
    const scala = Math.max(slot.width / meta.width, slot.height / meta.height);
    const viso = { w: meta.width * scala, h: meta.height * scala };
    const img = {
      version: "5.3.0",
      originX: "left",
      originY: "top",
      left: slot.left - (viso.w - slot.width) / 2,
      top: slot.top - (viso.h - slot.height) / 2,
      width: meta.width,
      height: meta.height,
      scaleX: scala,
      scaleY: scala,
      angle: 0,
      opacity: 1,
      visible: true,
      type: "image",
      // Il cerchio viola copre la parte sinistra del podcast: il microfono
      // va a destra, senza spostare i testi o deformare la fotografia.
      ...(slug === "copertina-podcast" ? { flipX: true } : {}),
      src: `/templates/foto/${file}`,
      crossOrigin: "anonymous",
      filters: [],
      objectId: `obj_foto258-${slug}`,
      selectable: true,
      hasControls: true,
      clipPath: {
        version: "5.3.0",
        originX: "left",
        originY: "top",
        type: "rect",
        left: slot.left,
        top: slot.top,
        width: slot.width,
        height: slot.height,
        radius: 0,
        fill: "#000000",
        stroke: null,
        strokeWidth: 1,
        strokeUniform: false,
        absolutePositioned: true,
        visible: true,
        selectable: true,
      },
    };
    // la foto sta SOTTO i testi: si inserisce sopra lo sfondo («clip»), non in coda
    const clipIdx = tela.objects.findIndex((o) => o.name === "clip");
    tela.objects.splice(clipIdx + 1, 0, img);
    // stesso formato dei file esistenti (export fabric: indentazione a 1),
    // altrimenti il diff della consegna sarebbe «tutto il file riscritto»
    writeFileSync(percorso, JSON.stringify(tela, null, 1));
    console.log(`${slug}: ${file} → slot ${slot.width}×${slot.height} @ ${slot.left},${slot.top}`);
  }
};

const report = () => {
  const uso = leggiUso();
  const ok = MANIFESTO.filter((v) => existsSync(`${CARTELLA_FOTO}/${v.file}`));
  console.log(`generazioni usate: ${uso.usate}/${TETTO}`);
  console.log(`foto sul disco: ${ok.length}/${MANIFESTO.length}`);
  console.log(`slot con foto scelta: ${Object.values(SCELTE).filter((f) => existsSync(`${CARTELLA_FOTO}/${f}`)).length}/${Object.keys(SLOT).length}`);
  for (const [slug, file] of Object.entries(SCELTE)) console.log(`  scelta ${slug}: ${file}`);
  for (const v of MANIFESTO) {
    const p = `${CARTELLA_FOTO}/${v.file}`;
    if (existsSync(p)) {
      const kb = (readFileSync(p).length / 1024).toFixed(0);
      const sha = createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 12);
      console.log(`  ✓ ${v.file} (${kb} KB, ${sha})`);
    } else {
      console.log(`  ✗ ${v.file} — manca`);
    }
  }
};

const azione = process.argv[2] ?? "report";
if (azione === "genera") await genera();
else if (azione === "completa") {
  // Prima tutti gli slot: nessuna candidata extra finché manca un modello.
  // Al primo rifiuto della quota ci si ferma e il rifiuto resta nel registro.
  const vuoti = MANIFESTO.filter((v) => v.variante === "a" &&
    !(SCELTE[v.slot] && existsSync(`${CARTELLA_FOTO}/${SCELTE[v.slot]}`)) &&
    !MANIFESTO.some((c) => c.slot === v.slot && existsSync(`${CARTELLA_FOTO}/${c.file}`)));
  await genera(true, vuoti);
  report();
  if (vuoti.some((v) => !existsSync(`${CARTELLA_FOTO}/${v.file}`))) process.exitCode = 1;
}
else if (azione === "ritenta") await ritenta();
else if (azione === "applica") await applica();
else report();
