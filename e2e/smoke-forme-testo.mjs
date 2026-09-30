// FORME DEL TESTO (voce 62, 8/8) — la prova in browser.
//
// Le unitarie (`tests/forme-testo.test.ts`) provano il CONTO: che la stringa
// del tracciato sia leggibile e cambi con forma e intensità. Non dicono niente
// su ciò che conta davvero — che premendo «Onda» il testo sullo schermo si
// deformi, e che riaprendo il progetto sia ancora a onda.
//
// È la lezione del timbro clone (27/7, tre consegne): typecheck pulito e
// unitarie verdi non dicono se un pulsante è collegato a qualcosa.
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
let ok = true;
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  if (!c) ok = false;
};

try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });

  // un testo vero sul foglio, selezionato
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addText("EFFETTI VERI", { fontSize: 64 });
    const c = ed.canvas;
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    if (t) c.setActiveObject(t);
    c.requestRenderAll();
  });
  await p.waitForTimeout(600);

  const leggi = () =>
    p.evaluate(() => {
      const c = window.__ed.canvas;
      const t = c.getObjects().filter((o) => o.type === "textbox").pop();
      return {
        shape: t?.textShape ?? null,
        curve: t?.curve ?? 0,
        // `path` è l'oggetto Fabric che porta la deformazione: se è nullo il
        // testo è dritto, comunque siano andate le chiamate.
        haPath: !!t?.path,
        d: t?.path?.path ? JSON.stringify(t.path.path).slice(0, 60) : null,
        // ⚠️ IL NUMERO CHE DICE SE SI LEGGE. Su un tracciato ogni riga
        // riparte dallo stesso punto: due righe finiscono una SOPRA l'altra e
        // la scritta diventa un groviglio. Le prime asserzioni di questa
        // suite erano tutte verdi mentre lo schermo era illeggibile, perché
        // guardavano l'esistenza del tracciato e non l'esito.
        righe: t?.textLines?.length ?? 0,
      };
    });

  // ── 1 · IL MOTORE: ogni forma applica un tracciato, e sono DIVERSI ────────
  const tracciati = new Map();
  for (const forma of ["arco", "onda", "bandiera", "cerchio"]) {
    await p.evaluate((f) => window.__ed.setTextShape(f), forma);
    await p.waitForTimeout(250);
    const s = await leggi();
    check(s.shape === forma, `«${forma}»: la forma è registrata sull'oggetto`);
    check(s.haPath, `«${forma}»: il testo ha davvero un tracciato`);
    check(s.curve !== 0, `«${forma}»: l'intensità si accende da sé (${s.curve})`);
    // il controllo che manda a monte il lavoro se la scritta non si legge
    check(s.righe === 1, `«${forma}»: la scritta sta su UNA riga, non si accavalla (${s.righe})`);
    tracciati.set(forma, s.d);
  }
  // ⚠️ Il controllo che smaschera «quattro pulsanti che fanno la stessa cosa»:
  // senza, quattro forme identiche passerebbero tutte le righe qui sopra.
  check(
    new Set([...tracciati.values()]).size === 4,
    `le quattro forme producono quattro tracciati diversi (${new Set([...tracciati.values()]).size}/4)`,
  );

  // ── 2 · L'INTERFACCIA: il pulsante è collegato ────────────────────────────
  // Fin qui si è chiamato il motore a mano. Questo è il pezzo che dice se una
  // persona che clicca ottiene qualcosa.
  await p.evaluate(() => window.__ed.setTextShape("arco"));
  await p.waitForTimeout(200);
  const bottone = p.locator('[data-testid="shape-onda"]');
  const visibile = await bottone.count();
  check(visibile > 0, "i pulsanti delle forme sono nel pannello proprietà");
  if (visibile > 0) {
    await bottone.first().click();
    await p.waitForTimeout(500);
    const dopo = await leggi();
    check(dopo.shape === "onda", `il clic su «Onda» cambia la forma (${dopo.shape})`);
    check(dopo.haPath, "e il testo resta deformato dopo il clic");
  }

  // ── 3 · IL CONFINE DELLA VOCE: si riapre e si modifica ────────────────────
  // «un effetto applicato si riapre e si modifica, non è un'immagine
  // appiattita». Qui si salva come fa l'app e si ricarica: se `textShape` non
  // fosse fra le chiavi salvate, il testo tornerebbe ad arco senza un errore.
  // ⚠️ LE CHIAVI SI PASSANO, e non è un dettaglio del test: `toJSON()` senza
  // elenco NON salva le proprietà nostre. Chiedendo il salvataggio a vuoto la
  // prova sarebbe passata per il motivo sbagliato — nessuna `curve` nel file,
  // quindi niente da perdere e niente da ricostruire. Sono le stesse due
  // chiavi che `JSON_KEYS` porta in `types.ts`.
  const salvato = await p.evaluate(() => {
    const ed = window.__ed;
    ed.setTextShape("bandiera");
    return JSON.stringify(ed.canvas.toJSON(["curve", "textShape"]));
  });
  check(/textShape/.test(salvato), "la forma entra nel progetto salvato");
  check(/bandiera/.test(salvato), "e ci entra col suo valore, non con un altro");

  // ⚠️ Si riapre col percorso VERO dell'app (`loadJson`), non con un
  // `loadFromJSON` scritto qui: è lì che l'8/8 è saltato fuori che un testo
  // deformato NON si riapriva affatto — «e.isNotVisible is not a function»,
  // difetto vivo dal #57. Una prova che si scrive un caricamento suo non
  // avrebbe mai toccato il codice che si rompe.
  const dopoRicarica = await p.evaluate(async (json) => {
    const ed = window.__ed;
    let errore = null;
    try {
      ed.loadJson(json);
    } catch (e) {
      errore = String(e.message).slice(0, 100);
    }
    await new Promise((r) => setTimeout(r, 1500));
    const t = ed.canvas.getObjects().filter((o) => o.type === "textbox").pop();
    return {
      errore,
      shape: t?.textShape ?? null,
      curve: t?.curve ?? 0,
      haPath: !!t?.path,
    };
  }, salvato);
  check(!dopoRicarica.errore, `il progetto si riapre senza errori (${dopoRicarica.errore ?? "nessuno"})`);
  check(dopoRicarica.haPath, "e il testo è ancora deformato, non tornato dritto");
  check(
    dopoRicarica.shape === "bandiera",
    `riaperto, il testo è ancora a bandiera (${dopoRicarica.shape})`,
  );
  check(dopoRicarica.curve !== 0, "e conserva la sua intensità");

  // ── 4 · SI TOGLIE ─────────────────────────────────────────────────────────
  // Un effetto che non si leva è una trappola, come lo sfondo bloccato senza
  // «togli la foto» (voce 84).
  // ⚠️ Si riseleziona PRIMA di azzerare, e la riga nasce da un rosso vero:
  // dopo `loadJson` il foglio è ricostruito e non c'è più niente di
  // selezionato, mentre `setTextCurve` lavora sugli oggetti ATTIVI. Senza
  // questa riga la prova falliva accusando il codice di non togliere la
  // deformazione, mentre il codice non aveva ricevuto nessun oggetto.
  await p.evaluate(() => {
    const c = window.__ed.canvas;
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    if (t) c.setActiveObject(t);
    window.__ed.setTextCurve(0);
  });
  await p.waitForTimeout(300);
  const spento = await leggi();
  check(!spento.haPath, "intensità a zero: il testo torna dritto");

  // ── 4b · SI TOGLIE ANCHE RIPREMENDO IL PULSANTE (voce 189, 20/8) ─────────
  // Segnalata da Marco: «negli effetti dei testi quando seleziono Arco Onda
  // Quadri Grana Bombata Prospett. non posso più deselezionarle».
  //
  // ⚠️ RIPRODOTTO IN BROWSER PRIMA DI TOCCARE UNA RIGA, ed erano DUE difetti,
  // non uno — e il secondo è il peggiore:
  //   (a) la fila delle FORME non aveva l'interruttore che le altre due file
  //       hanno da sempre: ripremere «Onda» la RIAPPLICAVA. Misurato il 20/8:
  //       secondo clic → stato identico al primo, stessa impronta di pixel,
  //       `aria-pressed` sempre `true`. Nessuna strada per tornare indietro.
  //   (b) applicando una forma il riquadro viene allargato apposta (poco più
  //       sotto, per togliere il ritorno a capo) e quell'allargamento non
  //       tornava MAI indietro: «ONDA VERA» a corpo 56 in un riquadro da 180
  //       diventava 330 su una riga, e riportando l'intensità a zero restava
  //       330 su una riga. Due righe perse per sempre, in silenzio.
  //
  // ⚠️ Texture e mesh invece funzionavano già: misurate, non supposte, e sono
  // qui sotto perché una correzione che le rompesse non deve passare.
  //
  // Si misura l'IMPRONTA DEI PIXEL DIPINTI e non le proprietà: è la lezione
  // della voce 168 — il pannello sa mentire, l'inchiostro no.
  const impronta = () =>
    p.evaluate(() => {
      const el = window.__ed.canvas.lowerCanvasEl;
      const d = el
        .getContext("2d", { willReadFrequently: true })
        .getImageData(0, 0, el.width, el.height).data;
      let dipinti = 0;
      let somma = 0;
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 10 && !(d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245)) {
          dipinti += 1;
          somma = (somma + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + i) % 2147483647;
        }
      return { dipinti, somma };
    });
  const premi = async (testid) => {
    await p.click(`[data-testid="${testid}"]`);
    await p.waitForTimeout(500);
  };
  const acceso = (testid) => p.getAttribute(`[data-testid="${testid}"]`, "aria-pressed");
  const riquadro = () =>
    p.evaluate(() => {
      const c = window.__ed.canvas;
      const t = c.getObjects().filter((o) => o.type === "textbox").pop();
      return {
        righe: t?.textLines?.length ?? 0,
        largh: Math.round(t?.width ?? 0),
        memoria: t?.textWidthBeforeShape ?? null,
      };
    });

  const dritto = await impronta();
  for (const forma of ["arco", "onda", "bandiera", "cerchio", "salita"]) {
    await premi(`shape-${forma}`);
    const acceso1 = await acceso(`shape-${forma}`);
    const conForma = await leggi();
    await premi(`shape-${forma}`);
    const acceso2 = await acceso(`shape-${forma}`);
    const senzaForma = await leggi();
    const adesso = await impronta();
    check(
      conForma.haPath && acceso1 === "true",
      `«${forma}»: il primo clic applica e accende il pulsante`,
    );
    check(
      !senzaForma.haPath && acceso2 === "false",
      `«${forma}»: il secondo clic la TOGLIE e spegne il pulsante`,
    );
    check(
      adesso.dipinti === dritto.dipinti && adesso.somma === dritto.somma,
      `«${forma}»: il foglio torna identico (${dritto.dipinti} → ${adesso.dipinti} pixel dipinti)`,
    );
  }

  // Il caso a DUE righe si fa su una scritta sua, e poi la si toglie di mezzo:
  // le sezioni qui sotto lavorano sull'ultima casella di testo del foglio.
  await p.evaluate(() =>
    window.__ed.addText("ONDA VERA", { left: 60, top: 700, fontSize: 56, width: 180 }),
  );
  await p.waitForTimeout(800);
  const dueRighePrima = await riquadro();
  const dueRigheInchiostro = await impronta();
  await premi("shape-onda");
  const dueRigheConForma = await riquadro();
  check(
    dueRigheConForma.righe === 1 && dueRigheConForma.largh > dueRighePrima.largh,
    `due righe: la forma allarga il riquadro e mette tutto su una riga (${dueRighePrima.largh} → ${dueRigheConForma.largh})`,
  );
  check(
    dueRigheConForma.memoria === dueRighePrima.largh,
    `e la larghezza vera viene ricordata (${dueRigheConForma.memoria})`,
  );
  await premi("shape-onda");
  const dueRigheDopo = await riquadro();
  const dueRigheDopoInchiostro = await impronta();
  check(
    dueRigheDopo.righe === dueRighePrima.righe && dueRigheDopo.largh === dueRighePrima.largh,
    `due righe: togliendo la forma il riquadro torna com'era (${dueRigheDopo.largh}, ${dueRigheDopo.righe} righe)`,
  );
  check(
    dueRigheDopoInchiostro.dipinti === dueRigheInchiostro.dipinti &&
      dueRigheDopoInchiostro.somma === dueRigheInchiostro.somma,
    `due righe: e il foglio torna identico (${dueRigheInchiostro.dipinti} → ${dueRigheDopoInchiostro.dipinti} pixel dipinti)`,
  );

  // Texture e mesh: funzionavano già, e devono continuare.
  for (const [fila, voce] of [
    ["texture", "quadretti"],
    ["texture", "grana"],
    ["mesh", "bombata"],
    ["mesh", "prospettiva"],
  ]) {
    const prima = await impronta();
    await premi(`${fila}-${voce}`);
    const acceso1 = await acceso(`${fila}-${voce}`);
    await premi(`${fila}-${voce}`);
    const acceso2 = await acceso(`${fila}-${voce}`);
    const dopo = await impronta();
    check(
      acceso1 === "true" && acceso2 === "false" && dopo.dipinti === prima.dipinti && dopo.somma === prima.somma,
      `«${voce}»: si accende, si spegne, e il foglio torna identico`,
    );
  }

  await p.evaluate(() => {
    const c = window.__ed.canvas;
    const finto = c.getObjects().filter((o) => o.type === "textbox").pop();
    if (finto) c.remove(finto);
    const prec = c.getObjects().filter((o) => o.type === "textbox").pop();
    if (prec) c.setActiveObject(prec);
    c.requestRenderAll();
  });
  await p.waitForTimeout(400);

  // ── 5 · LE OMBRE A BLOCCO E 3D (voce 62, 8/8) ────────────────────────────
  // ⚠️ Un'ombra si prova CONTANDO L'INCHIOSTRO, non leggendo una proprietà.
  // Queste due non passano da `fabric.Shadow`: sono copie della scritta
  // disegnate sotto, quindi «l'oggetto ha un'ombra» sarebbe falso e verde
  // insieme. Si misurano i pixel scuri sul canvas: con l'ombra devono essere
  // di più, e col 3D più che col blocco — sedici copie contro una.
  await p.evaluate(() => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects().filter((o) => o.type === "textbox").forEach((o) => c.remove(o));
    ed.addText("BLOCCO", { fontSize: 72 });
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    c.setActiveObject(t);
    c.requestRenderAll();
  });
  await p.waitForTimeout(500);

  const inchiostro = async (effetto) => {
    await p.evaluate((e) => window.__ed.setTextEffect(e), effetto);
    await p.waitForTimeout(700);
    return p.evaluate(() => {
      const el = document.querySelector("canvas");
      const ctx = el.getContext("2d");
      const d = ctx.getImageData(0, 0, el.width, el.height).data;
      let scuri = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 200 && d[i] < 200 && d[i + 1] < 200 && d[i + 2] < 200) scuri++;
      }
      return scuri;
    });
  };

  const senza = await inchiostro("none");
  const blocco = await inchiostro("blocco");
  const rilievo = await inchiostro("rilievo");
  check(blocco > senza, `«Block» aggiunge inchiostro sullo schermo (${senza} → ${blocco})`);
  check(rilievo > blocco, `«3D» estrude più del blocco (${blocco} → ${rilievo})`);
  // e si tolgono: un effetto che non si leva è una trappola
  const tolto = await inchiostro("none");
  check(
    Math.abs(tolto - senza) < senza * 0.05,
    `tornando a «Nessuno» l'inchiostro torna com'era (${senza} → ${tolto})`,
  );

  // ── 6 · LA TEXTURE DENTRO LE LETTERE (voce 62, 8/8) ──────────────────────
  // ⚠️ Si misura la VARIETÀ dei colori, non la presenza di un riempimento.
  // Un testo a tinta unita ha pochissimi colori distinti (il colore e i bordi
  // sfumati); con un motivo dentro, i colori distinti crescono. Chiedere
  // «il fill è un Pattern?» sarebbe verde anche con un motivo invisibile —
  // per esempio se il colore del motivo finisse identico al fondo.
  await p.evaluate(() => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects().filter((o) => o.type === "textbox").forEach((o) => c.remove(o));
    ed.setTextEffect("none");
    ed.addText("TEXTURE", { fontSize: 88 });
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    t.set({ fill: "#FFB13D" });
    c.setActiveObject(t);
    c.requestRenderAll();
  });
  await p.waitForTimeout(500);

  const coloriDistinti = () =>
    p.evaluate(() => {
      const el = document.querySelector("canvas");
      const ctx = el.getContext("2d");
      const d = ctx.getImageData(0, 0, el.width, el.height).data;
      const visti = new Set();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200) continue;
        visti.add(`${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`);
      }
      return visti.size;
    });

  const tintaUnita = await coloriDistinti();
  await p.evaluate(() => window.__ed.setTextTexture("righe"));
  await p.waitForTimeout(700);
  const conMotivo = await coloriDistinti();
  check(conMotivo > tintaUnita, `il motivo varia il riempimento (${tintaUnita} → ${conMotivo} colori)`);
  check(
    (await leggi()) && (await p.evaluate(() => window.__ed.getTextTexture())) === "righe",
    "la texture è registrata sull'oggetto",
  );

  // si toglie ripremendola: il pulsante è un interruttore, non una via a senso unico
  await p.evaluate(() => window.__ed.setTextTexture(null));
  await p.waitForTimeout(600);
  const tolta = await coloriDistinti();
  check(tolta <= tintaUnita + 2, `togliendola si torna alla tinta unita (${conMotivo} → ${tolta})`);

  // e sopravvive al salvataggio SENZA portarsi dietro l'immagine
  const salvatoConMotivo = await p.evaluate(() => {
    const ed = window.__ed;
    ed.setTextTexture("puntini");
    return JSON.stringify(ed.canvas.toJSON(["curve", "textShape", "textTexture"]));
  });
  check(/"textTexture":"puntini"/.test(salvatoConMotivo), "il NOME del motivo entra nel progetto");
  // ⚠️ il controllo che protegge il peso: un `Pattern` serializzato porterebbe
  // l'immagine in chiaro dentro OGNI salvataggio.
  check(
    !/data:image\/png;base64/.test(salvatoConMotivo),
    "e l'immagine del motivo NON ci entra",
  );

  // ── 6-bis · SALVA → CHIUDI → RIAPRI: la trama torna (voce 213, lettera 482)
  //
  // Il 22/8 Marco ha segnalato esattamente questo giro. Qui si percorre la
  // STRADA DELL'APERTURA VERA: il JSON del progetto entra da `loadJson`,
  // che passa per carica-pagina e chiude con `normalizzaFormeTesto` (voce
  // 222) — il ripristino del motivo è lì, ed è differito (`void
  // applyTextTexture`). Tre cose devono essere vere dopo la riapertura: il
  // NOME del motivo c'è ancora; il riempimento è di nuovo un MOTIVO e non
  // una tinta unita; e un salvataggio fatto SUBITO dopo contiene ancora il
  // motivo (il ridisegno non lo perde).
  await p.evaluate(() => {
    const ed = window.__ed;
    const t = ed.canvas.getObjects().filter((o) => o.type === "textbox").pop();
    ed.canvas.setActiveObject(t);
    ed.setTextTexture("puntini");
    ed.canvas.requestRenderAll();
  });
  await p.waitForTimeout(700);
  await p.screenshot({ path: "docs/prove/482/trama-prima-riapertura.png" });

  const jsonRiaperto = await p.evaluate(() => {
    const ed = window.__ed;
    return JSON.stringify(
      ed.canvas.toJSON(["curve", "textShape", "textTexture", "textMesh"]),
    );
  });
  await p.evaluate((j) => window.__ed.loadJson(j), jsonRiaperto);
  // il ripristino è differito di proposito: si dà il tempo al motivo di
  // arrivare, che è esattamente il comportamento documentato («compare a
  // tinta unita per un lampo e poi si riempie»)
  await p.waitForTimeout(1500);

  const riaperto = await p.evaluate(() => {
    const c = window.__ed.canvas;
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    return {
      nome: t?.textTexture ?? null,
      // ⚠️ Un Pattern di fabric non ha `.type`: la prova che il riempimento è
      // un motivo DISEGNATO è la sua `source` (la tela del motivo). Senza
      // ripristino il fill sarebbe la tinta unita salvata: una stringa.
      riempimento:
        t?.fill && typeof t.fill === "object" && Boolean(t.fill.source)
          ? "motivo"
          : typeof t.fill === "string"
            ? "tinta-unita"
            : "altro",
      risalvato: JSON.stringify(
        c.toJSON(["curve", "textShape", "textTexture"]),
      ),
    };
  });
  check(
    riaperto.nome === "puntini",
    `riaperto: il NOME del motivo c'è ancora (${riaperto.nome})`,
  );
  check(
    riaperto.riempimento === "pattern",
    `riaperto: il riempimento è di nuovo un MOTIVO, non una tinta unita (${riaperto.riempimento})`,
  );
  check(
    /"textTexture":"puntini"/.test(riaperto.risalvato),
    "riaperto: un salvataggio SUBITO dopo contiene ancora il motivo",
  );
  await p.screenshot({ path: "docs/prove/482/trama-dopo-riapertura.png" });

  // ── 7 · LA MESH: la lettera cambia FORMA (voce 62, 8/8) ──────────────────
  // ⚠️ Si misura l'ALTEZZA dell'inchiostro, non una proprietà: la mesh deforma
  // il disegno, quindi l'effetto è che la scritta occupa più righe di pixel di
  // prima. Un controllo su «l'oggetto ha una mesh?» sarebbe verde anche se il
  // disegno non cambiasse di un pixel — che è il difetto già visto oggi.
  await p.evaluate(() => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects().filter((o) => o.type === "textbox").forEach((o) => c.remove(o));
    ed.setTextTexture(null);
    ed.addText("MESH", { fontSize: 90 });
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    c.setActiveObject(t);
    c.requestRenderAll();
  });
  await p.waitForTimeout(500);

  const altezzaInchiostro = () =>
    p.evaluate(() => {
      const el = document.querySelector("canvas");
      const ctx = el.getContext("2d");
      const d = ctx.getImageData(0, 0, el.width, el.height).data;
      let alto = -1;
      let basso = -1;
      for (let y = 0; y < el.height; y++) {
        for (let x = 0; x < el.width; x++) {
          const i = (y * el.width + x) * 4;
          if (d[i + 3] > 200 && d[i] < 200 && d[i + 1] < 200 && d[i + 2] < 200) {
            if (alto < 0) alto = y;
            basso = y;
            break;
          }
        }
      }
      return basso - alto;
    });

  const piatta = await altezzaInchiostro();
  await p.evaluate(() => window.__ed.setTextMesh("bombata"));
  await p.waitForTimeout(700);
  const bombata = await altezzaInchiostro();
  check(bombata > piatta, `«Bombata» deforma davvero il disegno (${piatta} → ${bombata} px di altezza)`);
  check(
    (await p.evaluate(() => window.__ed.getTextMesh())) === "bombata",
    "la mesh è registrata sull'oggetto",
  );
  await p.evaluate(() => window.__ed.setTextMesh(null));
  await p.waitForTimeout(600);
  const tornata = await altezzaInchiostro();
  check(
    Math.abs(tornata - piatta) <= 3,
    `togliendola la scritta torna piatta (${bombata} → ${tornata}, era ${piatta})`,
  );

  // ── 8 · «Rise»: la quinta forma ──────────────────────────────────────────
  await p.evaluate(() => window.__ed.setTextShape("salita"));
  await p.waitForTimeout(500);
  const conSalita = await leggi();
  check(conSalita.shape === "salita", `«Rise» si applica (${conSalita.shape})`);
  check(conSalita.haPath, "e produce un tracciato");

  // ── 9 · VOCE 83: il colore scelto non deve tornare quello di prima ───────
  // ⚠️ Difetto segnalato da Marco il 3/8 («scrivo il titolo in bianco e poi
  // torna nero da solo») e riprodotto l'8/8. Non serviva aspettare: bastava
  // cambiare effetto dopo aver cambiato colore. `effectBaseFill` ricordava il
  // colore di PRIMA e vinceva sul colore attuale.
  //
  // Questa prova rifà esattamente quei quattro gesti. Col difetto dentro
  // diventa rossa — collaudata prima della correzione.
  const colore = await p.evaluate(() => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects().filter((o) => o.type === "textbox").forEach((o) => c.remove(o));
    ed.setTextMesh(null);
    ed.setTextTexture(null);
    ed.addText("TITOLO", { fontSize: 72 });
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    t.set({ fill: "#000000" });
    c.setActiveObject(t);
    ed.setTextEffect("ombra");        // 1. un effetto qualsiasi
    ed.changeFillColor("#ffffff");    // 2. e POI si sceglie il bianco
    const dopoIlBianco = t.fill;
    ed.setTextEffect("lift");         // 3. una qualunque azione sull'effetto
    return {
      dopoIlBianco: String(dopoIlBianco).toLowerCase(),
      adesso: String(t.fill).toLowerCase(),
      salvato: String(t.toObject(["effectBaseFill"]).fill).toLowerCase(),
    };
  });
  check(colore.dopoIlBianco === "#ffffff", `il bianco si applica (${colore.dopoIlBianco})`);
  check(
    colore.adesso === "#ffffff",
    `⚠️ voce 83 — il bianco RESTA dopo aver cambiato effetto (${colore.adesso})`,
  );
  check(
    colore.salvato === "#ffffff",
    `e finisce bianco anche nel progetto salvato (${colore.salvato})`,
  );

  await scattoDiagnostico(p, { path: "e2e/_forme-testo.png" });
  console.log("screenshot: e2e/_forme-testo.png");
} catch (e) {
  check(false, `eccezione: ${e?.message || e}`);
}

await b.close();
console.log(ok ? "\nForme del testo: tutte le verifiche superate" : "\nForme del testo: FALLITA");
process.exit(ok ? 0 : 1);
