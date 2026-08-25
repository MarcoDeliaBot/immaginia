// ─────────────────────────────────────────────────────────────────────────────
// IL CONFRONTO PRIMA/DOPO SI VEDE, E CADE DOVE DEVE (voce 114)
//
// ── CHE COSA CHIEDE QUESTA PROVA, E PERCHÉ NON BASTAVANO GLI UNITARI ──
// `tests/confronto-prima-dopo.test.ts` prova la matematica e il cablaggio: due
// domande vere, ma nessuna delle due dice che premendo un pulsante si veda
// qualcosa. È l'errore che questo progetto ha pagato tre volte col timbro
// clone — «tsc pulito, unitari verdi» e sullo schermo niente.
//
// ── E PERCHÉ QUATTRO OPERAZIONI E NON UNA ──
// Le quattro hanno quattro FORME diverse: lo sfondo crea un oggetto nuovo,
// l'ingrandimento raddoppia i pixel e dimezza la scala, la gomma riscrive la
// sorgente a parità di misura, il filtro non tocca la sorgente affatto. Provare
// solo la prima lascerebbe verdi le altre tre anche se rotte.
//
// L'allineamento non si guarda a occhio: si confronta il rettangolo del livello
// con quello che **Fabric** dichiara per l'oggetto. Se i due divergono, la tenda
// mostra l'originale spostato rispetto al risultato — cioè un confronto che
// mente proprio sulla cosa che deve dimostrare.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ⚠️ `launchOptions` e non un `executablePath` scritto a mano: su questa
// macchina la cache di Playwright non c'e' e il browser sta in
// `/usr/bin/google-chrome`. Scrivendolo qui la prova cadeva sul primo
// `launch()`, con un errore che parla della cache invece che del browser.
const browser = await chromium.launch(launchOptions);

// ⚠️ Il conteggio dei `blob:` si fa da FUORI, avvolgendo le due funzioni del
// browser: strumentare il prodotto per potersi misurare vorrebbe dire provare
// il contatore invece della cosa. Qui si contano le creazioni vere.
const SPIA_BLOB = `
  window.__blobVivi = new Set();
  const creaVero = URL.createObjectURL.bind(URL);
  const revocaVero = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (b) => { const u = creaVero(b); window.__blobVivi.add(u); return u; };
  URL.revokeObjectURL = (u) => { window.__blobVivi.delete(u); return revocaVero(u); };
`;

const OPERAZIONI = [
  ["op-sfondo", "rimozione sfondo (crea un oggetto nuovo)"],
  ["op-ingrandisci", "ingrandimento (doppio dei pixel, metà della scala)"],
  ["op-gomma", "gomma magica (stessa misura, sorgente riscritta)"],
  ["op-filtro", "filtro (la sorgente non si tocca)"],
];

/** Quanto il livello si scosta dal rettangolo che Fabric dichiara. */
const scostamento = async (pg) =>
  pg.evaluate(() => {
    const strato = document.querySelector('[data-testid="confronto-prima"]');
    const atteso = window.confrontoProva.riquadroOggetto();
    if (!strato || !atteso) return null;
    const r = strato.getBoundingClientRect();
    return {
      dx: Math.abs(r.left - atteso.left),
      dy: Math.abs(r.top - atteso.top),
      dl: Math.abs(r.width - atteso.width),
      da: Math.abs(r.height - atteso.height),
      largo: r.width,
      alto: r.height,
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️⚠️ LA FINESTRA SI DICHIARA SUL CONTESTO, NON SULLA PAGINA (15/8)
//
// `context.newPage()` NON accetta opzioni: Playwright le ignora in silenzio,
// senza un errore. Questa prova faceva `ctx.newPage({ viewport: {width: 390} })`
// e credeva di misurare un telefono — la pagina era larga **1280**.
//
// Quindi i due controlli «sul telefono la maniglia si prende col dito» e «sullo
// schermo stretto la barra resta dentro la finestra» erano VERDI senza aver mai
// visto uno schermo stretto: dicevano di misurare una cosa e ne misuravano
// un'altra. Il numero stampato lo diceva — «la barra sta dentro (632..1015 di
// 390)» — e nessuno l'aveva letto.
//
// La finestra si dichiara creando il CONTESTO, e subito dopo si CONTROLLA: un
// controllo positivo, perché una misura che non può fallire non è una misura.
// ─────────────────────────────────────────────────────────────────────────────
const contestoCon = (viewport, extra = {}) =>
  browser.newContext({ locale: "en-US", viewport, ...extra });

/** Gli errori di pagina, raccolti da tutte le finestre. Dichiarato QUI perche'
 *  `apri` ci scrive dentro prima ancora di navigare. */
const errori = [];

// ⚠️ L'ASCOLTO DEGLI ERRORI PRECEDE LA NAVIGAZIONE (15/8)
// Le tre pagine dell'anteprima agganciavano `pageerror` DOPO `apri()`, cioe'
// dopo la `goto`. Gli errori del caricamento — quelli che rompono la pagina per
// davvero, non quelli che scattano toccando un pulsante — non li vedeva
// nessuno, e i quattro controlli «nessun errore in pagina» erano verdi perche'
// guardavano dal minuto dopo. Adesso l'aggancio sta dentro `apri`, prima della
// `goto`, e il prefisso dice quale pagina ha parlato.
const apri = async (contesto, attesa, prefisso = "") => {
  const pagina = await contesto.newPage();
  pagina.on("pageerror", (e) => errori.push(prefisso + String(e).slice(0, 160)));
  await pagina.addInitScript(SPIA_BLOB);
  await pagina.goto(`${BASE_URL}/dev/confronto-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  // ⚠️ La misura si prende DOPO il caricamento, non su `about:blank`. In
  // emulazione telefono Chromium legge la larghezza dal `<meta viewport>` della
  // pagina: su una pagina vuota quel tag non c'e' ancora, e la finestra torna
  // 980 px — cioe' il controllo fallirebbe accusando il prodotto di un difetto
  // che sta nell'ordine delle righe di questa prova.
  const vera = await pagina.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  check(
    vera.w === attesa.width,
    `la finestra è davvero quella dichiarata (${vera.w}x${vera.h}, attesa ${attesa.width}x${attesa.height})`,
  );
  await pagina.waitForSelector('[data-testid="op-sfondo"]', { timeout: 30_000 });
  await pagina.waitForFunction(() => !!window.confrontoProva, { timeout: 30_000 });
  await pagina.waitForTimeout(400);
  return pagina;
};

const SCRIVANIA = { width: 1200, height: 900 };
const TELEFONO = { width: 390, height: 844 };
const EDITOR = { width: 1500, height: 950 };

try {
  const ctx = await contestoCon(SCRIVANIA);
  const pg = await apri(ctx, SCRIVANIA);

  const confronto = () => pg.locator('[data-testid="confronto-prima"]');
  const maniglia = () => pg.locator('[data-testid="confronto-maniglia"]');

  check((await confronto().count()) === 0, "a riposo non c'e' nessuna tenda");

  // ── 1. OGNI OPERAZIONE ACCENDE IL CONFRONTO, ALLINEATO ───────────────────
  for (const [id, nome] of OPERAZIONI) {
    await pg.reload({ waitUntil: "domcontentloaded" });
    await pg.waitForFunction(() => !!window.confrontoProva, { timeout: 30_000 });
    await pg.waitForTimeout(300);

    const primaDegliOggetti = await pg.evaluate(() => window.confrontoProva.contaOggetti());
    await pg.click(`[data-testid="${id}"]`);
    await pg.waitForSelector('[data-testid="confronto-prima"]', { timeout: 10_000 });

    const s = await scostamento(pg);
    // ⚠️ Si misurano i PIXEL, non l'esistenza: un livello 0x0 esisterebbe nel
    // DOM e non si vedrebbe. E' l'errore del riquadro «Da completare» del 27/7.
    check(
      Boolean(s) && s.largo > 20 && s.alto > 20,
      `${nome}: la tenda ha una dimensione vera (${s?.largo?.toFixed(0)}x${s?.alto?.toFixed(0)})`,
    );
    check(
      Boolean(s) && s.dx <= 1.5 && s.dy <= 1.5 && s.dl <= 1.5 && s.da <= 1.5,
      `${nome}: combacia col rettangolo di Fabric (scarti ${s?.dx?.toFixed(2)}, ${s?.dy?.toFixed(2)}, ${s?.dl?.toFixed(2)}, ${s?.da?.toFixed(2)} px)`,
    );

    // Il confronto non aggiunge NIENTE al foglio: quello che cambia il numero
    // di oggetti e' l'operazione (lo sfondo ne crea uno), non la tenda.
    const dopo = await pg.evaluate(() => window.confrontoProva.contaOggetti());
    const attesi = id === "op-sfondo" ? primaDegliOggetti + 1 : primaDegliOggetti;
    check(dopo === attesi, `${nome}: il confronto non aggiunge oggetti al foglio (${dopo}, attesi ${attesi})`);

    const json = await pg.evaluate(() => window.confrontoProva.json());
    check(
      !/confronto|istantanea|blob:/i.test(json),
      `${nome}: il documento salvato non porta traccia del confronto`,
    );
  }

  // ── 2. ALLINEATO ANCHE RUOTATO E SPECCHIATO ─────────────────────────────
  // E' il caso in cui il rettangolo allineato agli assi mentirebbe: su
  // un'immagine girata di 24 gradi e' piu' grande dell'immagine stessa.
  await pg.click('[data-testid="prova-ruota"]');
  await pg.waitForTimeout(200);
  const ruotato = await scostamento(pg);
  check(
    Boolean(ruotato) && ruotato.dx <= 1.5 && ruotato.dy <= 1.5 && ruotato.dl <= 1.5 && ruotato.da <= 1.5,
    `ruotata 24 gradi e ingrandita: resta allineata (scarti ${ruotato?.dx?.toFixed(2)}, ${ruotato?.dy?.toFixed(2)})`,
  );
  await pg.click('[data-testid="prova-specchia"]');
  await pg.waitForTimeout(200);
  const specchiato = await scostamento(pg);
  check(
    Boolean(specchiato) && specchiato.dx <= 1.5 && specchiato.dy <= 1.5,
    `specchiata: resta allineata (scarti ${specchiato?.dx?.toFixed(2)}, ${specchiato?.dy?.toFixed(2)})`,
  );

  // ── 3. IL CURSORE: MOUSE, TASTIERA, «AL CENTRO» ─────────────────────────
  const leggiPosizione = () =>
    pg.evaluate(() =>
      Number(document.querySelector('[data-testid="confronto"]').dataset.posizione),
    );

  check((await leggiPosizione()) === 50, "parte da meta': nessuno dei due stati e' privilegiato");

  // ⚠️ Non basta chiedere «si e' mosso?». Un difetto vero — l'ascolto del
  // puntatore che si rismonta a ogni cambio di stato — lascia passare il PRIMO
  // scatto e blocca tutti gli altri: il cursore si muove di un pixel e si
  // pianta, col dito ancora premuto. Una prova che guarda solo «diverso da 50»
  // resta verde su quel guasto. Quindi si guardano due cose:
  //   a) due movimenti SUCCESSIVI spostano entrambi il cursore;
  //   b) l'arrivo corrisponde ai pixel percorsi, non a una frazione.
  // Si torna prima a uno stato non ruotato, cosi' il conto e' quello semplice.
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => !!window.confrontoProva, { timeout: 30_000 });
  await pg.waitForTimeout(300);
  await pg.click('[data-testid="op-gomma"]');
  await pg.waitForSelector('[data-testid="confronto-maniglia"]', { timeout: 10_000 });

  const riquadro = await pg.evaluate(() => window.confrontoProva.riquadroOggetto());
  const box = await maniglia().boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await pg.mouse.move(cx, cy);
  await pg.mouse.down();
  await pg.mouse.move(cx - 20, cy, { steps: 4 });
  await pg.waitForTimeout(120);
  const primoScatto = await leggiPosizione();
  await pg.mouse.move(cx - 60, cy, { steps: 8 });
  await pg.waitForTimeout(120);
  const secondoScatto = await leggiPosizione();
  await pg.mouse.up();

  check(primoScatto < 50, `il primo movimento sposta il cursore (50 → ${primoScatto})`);
  check(
    secondoScatto < primoScatto - 5,
    `e il trascinamento CONTINUA a inseguire il dito (${primoScatto} → ${secondoScatto}), invece di piantarsi al primo scatto`,
  );
  // 60 px su un'immagine larga `riquadro.width` valgono questa percentuale.
  const atteso = 50 - (60 / riquadro.width) * 100;
  check(
    Math.abs(secondoScatto - atteso) <= 2,
    `e l'arrivo corrisponde ai pixel percorsi (${secondoScatto}, atteso ~${atteso.toFixed(1)})`,
  );

  await maniglia().focus();
  const primaDiFrecce = await leggiPosizione();
  await pg.keyboard.press("ArrowRight");
  await pg.keyboard.press("ArrowRight");
  const dopoFrecce = await leggiPosizione();
  check(
    dopoFrecce === Math.min(100, primaDiFrecce + 2),
    `le frecce muovono di un punto per volta (${primaDiFrecce} → ${dopoFrecce})`,
  );
  await pg.keyboard.press("Home");
  check((await leggiPosizione()) === 0, "Home porta tutto sul risultato");
  await pg.keyboard.press("End");
  check((await leggiPosizione()) === 100, "Fine porta tutto sull'originale");
  await pg.keyboard.press("PageDown");
  check((await leggiPosizione()) === 90, "Pagina giu' muove di dieci");

  await pg.click('[data-testid="confronto-centro"]');
  check((await leggiPosizione()) === 50, "«Al centro» riporta a meta'");

  // Il lettore di schermo deve sapere che cos'ha in mano e a che punto e'.
  const aria = await pg.evaluate(() => {
    const m = document.querySelector('[data-testid="confronto-maniglia"]');
    return {
      ruolo: m.getAttribute("role"),
      ora: m.getAttribute("aria-valuenow"),
      testo: m.getAttribute("aria-valuetext"),
      etichetta: m.getAttribute("aria-label"),
      grezza: /^[a-z]+\.[a-z.]+$/i.test(m.getAttribute("aria-label") || ""),
    };
  });
  check(aria.ruolo === "slider", `si annuncia come cursore (${aria.ruolo})`);
  check(aria.ora === "50" && Boolean(aria.testo), `dice a che punto e' (${aria.ora}, «${aria.testo}»)`);
  check(!aria.grezza && Boolean(aria.etichetta), `l'etichetta e' tradotta, non una chiave («${aria.etichetta}»)`);

  // ── 4. L'ESPORTAZIONE PORTA SOLO IL RISULTATO ───────────────────────────
  // ⚠️ E' il controllo che vale piu' di tutti: con la tenda aperta a meta', il
  // punto a sinistra sullo SCHERMO mostra l'originale. Se quel colore uscisse
  // nel PNG, l'originale finirebbe dentro un file che qualcuno pubblica.
  // Si campiona un pixel dentro l'immagine, dal lato scoperto.
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => !!window.confrontoProva, { timeout: 30_000 });
  await pg.waitForTimeout(300);
  const primaDelFiltro = await pg.evaluate(() => window.confrontoProva.pixelEsportato(0.28, 0.35));
  await pg.click('[data-testid="op-filtro"]');
  await pg.waitForSelector('[data-testid="confronto-prima"]', { timeout: 10_000 });
  await pg.keyboard.press("End"); // tutta la tenda aperta: si vede solo l'originale
  await pg.waitForTimeout(200);
  const dopoIlFiltro = await pg.evaluate(() => window.confrontoProva.pixelEsportato(0.28, 0.35));
  const diverso =
    Math.abs(primaDelFiltro[0] - dopoIlFiltro[0]) +
    Math.abs(primaDelFiltro[1] - dopoIlFiltro[1]) +
    Math.abs(primaDelFiltro[2] - dopoIlFiltro[2]);
  check(
    diverso > 60,
    `l'esportazione porta il RISULTATO anche con la tenda tutta aperta (scarto ${diverso})`,
  );

  // ── 5. ANNULLA E RIFAI ──────────────────────────────────────────────────
  // `undo()` non modifica gli oggetti: fa `clear()` e li ricostruisce. Il
  // confronto e' appeso a un oggetto che non esiste piu', e deve sparire.
  await pg.click('[data-testid="prova-annulla"]');
  await pg.waitForTimeout(500);
  check(
    (await confronto().count()) === 0,
    "Annulla spegne il confronto: era appeso a un oggetto che non c'e' piu'",
  );
  const dopoAnnulla = await pg.evaluate(() => window.__blobVivi.size);
  check(dopoAnnulla === 0, `e con lui se ne va l'istantanea (blob vivi: ${dopoAnnulla})`);

  await pg.click('[data-testid="prova-rifai"]');
  await pg.waitForTimeout(500);
  check(
    (await confronto().count()) === 0,
    "Rifai non resuscita un confronto vecchio: quell'operazione l'ha rifatta la cronologia, non l'utente",
  );

  // ── 6. OPERAZIONE FALLITA, NUOVA OPERAZIONE, NESSUNA PERDITA ────────────
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => !!window.confrontoProva, { timeout: 30_000 });
  await pg.waitForTimeout(300);

  await pg.click('[data-testid="op-fallita"]');
  await pg.waitForTimeout(400);
  check(
    (await confronto().count()) === 0,
    "un'operazione fallita non mostra un confronto senza «dopo»",
  );
  const dopoFallita = await pg.evaluate(() => window.__blobVivi.size);
  check(dopoFallita === 0, `e non lascia in memoria l'istantanea (blob vivi: ${dopoFallita})`);

  // Due operazioni di fila: la seconda sostituisce la prima, e la prima
  // istantanea viene revocata. Senza, ogni clic lascerebbe una copia.
  await pg.click('[data-testid="op-gomma"]');
  await pg.waitForSelector('[data-testid="confronto-prima"]', { timeout: 10_000 });
  await pg.click('[data-testid="op-filtro"]');
  await pg.waitForTimeout(600);
  const vivi = await pg.evaluate(() => window.__blobVivi.size);
  check(vivi === 1, `una nuova operazione tiene UNA sola istantanea viva (${vivi})`);
  check((await confronto().count()) === 1, "e una sola tenda, non due sovrapposte");

  await pg.click('[data-testid="confronto-chiudi"]');
  await pg.waitForTimeout(300);
  check((await confronto().count()) === 0, "il pulsante chiude il confronto");
  const dopoChiusura = await pg.evaluate(() => window.__blobVivi.size);
  check(dopoChiusura === 0, `chiudendo si revoca il blob (vivi: ${dopoChiusura})`);

  // Esc: la stessa uscita di ogni altra cosa temporanea dell'editor.
  await pg.click('[data-testid="op-gomma"]');
  await pg.waitForSelector('[data-testid="confronto-prima"]', { timeout: 10_000 });
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(300);
  check((await confronto().count()) === 0, "Esc chiude il confronto");

  check(errori.length === 0, `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`);
  await pg.close();

  // ── 7. SUL TELEFONO: DITO E MISURA DEL BERSAGLIO ────────────────────────
  const ctxTel = await contestoCon(TELEFONO, { hasTouch: true, isMobile: true });
  const tel = await apri(ctxTel, TELEFONO, "mobile: ");
  await tel.click('[data-testid="op-gomma"]');
  await tel.waitForSelector('[data-testid="confronto-maniglia"]', { timeout: 10_000 });

  const bersaglio = await tel.locator('[data-testid="confronto-maniglia"]').boundingBox();
  // 44px: sotto questa misura il dito manca il bersaglio. E' la stessa soglia
  // che il progetto applica ai campi dei pannelli.
  check(
    bersaglio.width >= 44 && bersaglio.height >= 44,
    `sul telefono la maniglia si prende col dito (${Math.round(bersaglio.width)}x${Math.round(bersaglio.height)} px)`,
  );

  const posizioneTel = () =>
    tel.evaluate(() => Number(document.querySelector('[data-testid="confronto"]').dataset.posizione));
  const partenza = await posizioneTel();
  // ── ⚠️ IL DITO E' VERO, NON UN `dispatchEvent` (16/8) ────────────────────
  // Qui prima si costruivano a mano dei `new PointerEvent(..., {pointerType:
  // "touch"})` e li si consegnava all'elemento. Quello NON e' un dito: e' un
  // evento sintetico, `isTrusted` falso, che salta tutto il percorso di input
  // del browser — la mappatura da tocco a puntatore, `touch-action`, la
  // cattura del puntatore, la scelta del bersaglio sotto le coordinate. Una
  // prova cosi' resta verde anche se il prodotto e' inservibile col dito vero:
  // basta che il gestore React sia agganciato. E' la stessa famiglia di «una
  // verifica che passa per il motivo sbagliato».
  //
  // `Input.dispatchTouchEvent` di CDP entra invece dal lato del BROWSER: gli
  // eventi nascono fidati, il browser li traduce lui in `pointer*` con
  // `pointerType: "touch"`, e `touch-action: none` sulla maniglia serve
  // davvero a impedire lo scorrimento invece di essere una riga decorativa.
  // Playwright non ha un gesto di trascinamento col dito (`touchscreen` fa
  // solo `tap`), quindi il gesto si compone dei tre passi qui sotto.
  const cdp = await ctxTel.newCDPSession(tel);
  const cxTel = bersaglio.x + bersaglio.width / 2;
  const cyTel = bersaglio.y + bersaglio.height / 2;
  const dito = (type, x) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y: cyTel, id: 7 }],
    });
  await dito("touchStart", cxTel);
  await dito("touchMove", cxTel - 25);
  await dito("touchMove", cxTel - 50);
  await tel.waitForTimeout(150);
  const arrivo = await posizioneTel();
  await dito("touchEnd", cxTel - 50);
  // Non basta «si e' mosso»: si chiede la DIREZIONE e la misura. Trascinando
  // verso sinistra la tenda si chiude, quindi il numero deve SCENDERE, e di
  // quanto lo dicono i pixel percorsi sulla larghezza dell'immagine.
  const riquadroTel = await tel.evaluate(() => window.confrontoProva.riquadroOggetto());
  const attesoTel = partenza - (50 / riquadroTel.width) * 100;
  check(arrivo < partenza, `il dito VERO trascina il cursore (${partenza} → ${arrivo})`);
  check(
    Math.abs(arrivo - attesoTel) <= 3,
    `e lo porta dove sono arrivati i pixel (${arrivo}, atteso ~${attesoTel.toFixed(1)})`,
  );

  // La barra non deve uscire dallo schermo stretto.
  const dentro = await tel.evaluate(() => {
    const b = document.querySelector('[data-testid="confronto-barra"]');
    if (!b) return false;
    const r = b.getBoundingClientRect();
    return r.left >= -1 && r.right <= window.innerWidth + 1 && r.top >= -1;
  });
  check(dentro, "sullo schermo stretto la barra resta dentro la finestra");
  // ── ⚠️ I TRE COMANDI DELLA BARRA, MISURATI SUL TELEFONO (16/8) ──────────
  // Fino a qui i 44 px erano provati in browser sulla SOLA maniglia; sui tre
  // pulsanti li garantiva la lettura del foglio di stile in
  // `confronto-integrazione.test.ts`. Leggere `min-height: 44px` nel CSS non
  // dice che il pulsante SIA alto 44 px a schermo: una regola più specifica,
  // un `flex` che comprime o una barra che trabocca lo smentiscono senza
  // toccare quella riga. E la misura di sopra non basta: guarda il riquadro
  // della BARRA, che `max-width` tiene dentro la finestra mentre il contenuto
  // in `white-space: nowrap` le esce — cioè resterebbe verde con «Chiudi»
  // fuori dallo schermo. Qui si misurano i pulsanti, uno per uno.
  const comandiTel = await tel.evaluate(() =>
    ["confronto-centro", "confronto-gira", "confronto-chiudi"].map((id) => {
      const e = document.querySelector(`[data-testid="${id}"]`);
      if (!e) return { id, largo: 0, alto: 0, dentro: false };
      const r = e.getBoundingClientRect();
      return {
        id,
        largo: Math.round(r.width),
        alto: Math.round(r.height),
        dentro: r.left >= -1 && r.right <= window.innerWidth + 1,
      };
    }),
  );
  const piccoli = comandiTel.filter((c) => c.largo < 44 || c.alto < 44);
  check(
    piccoli.length === 0,
    `sul telefono i tre comandi si prendono col dito (${comandiTel
      .map((c) => `${c.id} ${c.largo}x${c.alto}`)
      .join(", ")})`,
  );
  const fuori = comandiTel.filter((c) => !c.dentro);
  check(
    fuori.length === 0,
    `e restano dentro la finestra da 390 px (${fuori.map((c) => c.id).join(", ") || "tutti dentro"})`,
  );

  check(errori.length === 0, `nessun errore in pagina, telefono compreso (${errori.join(" · ") || "nessuno"})`);
  await tel.close();

  // ── 8. DA DESTRA A SINISTRA ─────────────────────────────────────────────
  // ⚠️ Gira alla misura della SCRIVANIA, non del telefono: la pagina di prova
  // ha una tela larga 700 px, e in `dir=rtl` a 390 px trabocca a sinistra —
  // Chromium allarga allora la finestra a 727 e la misura non e' piu' quella
  // che si e' dichiarata. E' un difetto dell'ATTREZZO, non del prodotto: il
  // caso «schermo stretto» resta coperto dalla sezione 7, che a 390 px ci gira
  // davvero. Qui si chiede l'altra meta': che in RTL la direzione si eredati,
  // i comandi restino raggiungibili e il gesto non si ribalti.
  //
  // ⚠️ La TENDA non si specchia, e non e' una dimenticanza: e' appesa
  // all'IMMAGINE, non al testo. In arabo la foto resta come e', quindi il
  // cursore a meta' deve restare a meta' e la maniglia deve seguire il dito
  // nello stesso verso. Specchiarla vorrebbe dire mostrare il confronto
  // ribaltato rispetto a quello che si vede sul foglio.
  //
  // Quello che INVECE cambia e' la barra: e' fatta di testo tradotto dentro un
  // `flex`, e in `dir=rtl` il browser ne inverte l'ordine. Su uno schermo
  // stretto e' il caso in cui «Chiudi» finisce fuori dalla finestra.
  const ctxRtl = await contestoCon(SCRIVANIA);
  const rtl = await apri(ctxRtl, SCRIVANIA, "rtl: ");
  await rtl.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "ar";
  });
  await rtl.click('[data-testid="op-gomma"]');
  await rtl.waitForSelector('[data-testid="confronto-maniglia"]', { timeout: 10_000 });

  const dentroRtl = await rtl.evaluate(() => {
    const b = document.querySelector('[data-testid="confronto-barra"]');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return {
      dentro: r.left >= -1 && r.right <= window.innerWidth + 1 && r.top >= -1,
      direzione: getComputedStyle(b).direction,
      left: Math.round(r.left),
      right: Math.round(r.right),
      finestra: window.innerWidth,
    };
  });
  check(
    Boolean(dentroRtl) && dentroRtl.dentro,
    `in RTL la barra resta dentro la finestra (${dentroRtl?.left}..${dentroRtl?.right} di ${dentroRtl?.finestra})`,
  );
  check(dentroRtl?.direzione === "rtl", `e la barra eredita davvero la direzione (${dentroRtl?.direzione})`);

  // I tre comandi restano raggiungibili col dito: e' il punto in cui l'ordine
  // invertito del `flex` puo' spingerne uno fuori.
  const bersagliRtl = await rtl.evaluate(() =>
    ["confronto-centro", "confronto-gira", "confronto-chiudi"].map((id) => {
      const e = document.querySelector(`[data-testid="${id}"]`);
      if (!e) return { id, ok: false };
      const r = e.getBoundingClientRect();
      return { id, ok: r.left >= -1 && r.right <= window.innerWidth + 1 && r.width > 0 };
    }),
  );
  check(
    bersagliRtl.every((b) => b.ok),
    `in RTL i comandi restano raggiungibili (${bersagliRtl.filter((b) => !b.ok).map((b) => b.id).join(", ") || "tutti"})`,
  );

  // ⚠️ Il controllo che conta: la maniglia segue il dito nello STESSO verso.
  // Se qualcuno «sistemasse» l'RTL invertendo le frecce o specchiando il
  // ritaglio, qui il cursore andrebbe dalla parte opposta al trascinamento.
  const posRtl = () =>
    rtl.evaluate(() => Number(document.querySelector('[data-testid="confronto"]').dataset.posizione));
  const partenzaRtl = await posRtl();
  const boxRtl = await rtl.locator('[data-testid="confronto-maniglia"]').boundingBox();
  await rtl.mouse.move(boxRtl.x + boxRtl.width / 2, boxRtl.y + boxRtl.height / 2);
  await rtl.mouse.down();
  await rtl.mouse.move(boxRtl.x + boxRtl.width / 2 - 40, boxRtl.y + boxRtl.height / 2, { steps: 6 });
  await rtl.waitForTimeout(150);
  const arrivoRtl = await posRtl();
  await rtl.mouse.up();
  check(
    arrivoRtl < partenzaRtl,
    `in RTL trascinando a sinistra il cursore scende come altrove (${partenzaRtl} → ${arrivoRtl})`,
  );

  await rtl.keyboard.press("ArrowRight");
  const dopoDestraRtl = await posRtl();
  check(
    dopoDestraRtl > arrivoRtl,
    `e la freccia destra muove la maniglia verso destra, come il dito (${arrivoRtl} → ${dopoDestraRtl})`,
  );
  check(errori.length === 0, `nessun errore in pagina, RTL compreso (${errori.join(" · ") || "nessuno"})`);
  await rtl.close();

  // ── 9. L'EDITOR VERO, NON L'ANTEPRIMA ───────────────────────────────────
  // ⚠️ Tutto quello che sta sopra gira su `/dev/confronto-preview`, che imita
  // le quattro operazioni senza i modelli. E' onesto e serve — ma non dice che
  // il PRODOTTO le abbia collegate: fino al 15/8 quella domanda era «provata»
  // cercando `preparaConfronto(` dentro il sorgente, che e' un modo elegante di
  // non provarla.
  //
  // Il filtro e' l'unica delle quattro che non pretende un modello da
  // centinaia di megabyte, quindi e' l'unica che si puo' far girare DAVVERO
  // qui: editor vero, `FilterSidebar` vera, `changeImageFilter` vero.
  const ctxVero = await contestoCon(EDITOR);
  const vero = await ctxVero.newPage();
  vero.on("pageerror", (e) => errori.push("editor: " + String(e).slice(0, 160)));
  await vero.addInitScript(SPIA_BLOB);
  const j = (x) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
  await vero.route("**/api/auth/session**", j({}));
  await vero.route("**/api/subscriptions/**", j({ data: { active: true } }));
  await vero.route("**/api/admin/me**", j({ role: "user" }));
  await vero.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await vero.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  // ── ⚠️ L'IMPRONTA DEL FOGLIO, PRESA PRIMA DELL'IMMAGINE (16/8, corretta 25/8)
  // Serve a provare la PROFONDITA' della cronologia senza indovinare.
  // `getHistoryIndex()` non è sul contratto pubblico `Editor` — sta in
  // `BuildEditorProps`, cioè dentro — quindi i passi si misurano per quello che
  // si vede sul foglio, che è comunque la domanda vera.
  // ⚠️ La prima stesura (dal ramo salvato il 18/8) pretendeva che UN solo
  // Annulla dal filtro riportasse a PRIMA dell'immagine. È una premessa falsa:
  // `object:added` salva (use-canvas-events), quindi aggiungere l'immagine è un
  // passo SUO, com'è giusto — due gesti, due passi. E l'impronta sola non
  // vedeva i filtri, cioè era cieca proprio sulla profondità che dichiarava di
  // misurare. Ora i filtri si contano a parte: un Annulla toglie IL FILTRO,
  // il secondo l'immagine — se il confronto infilasse un passo suo, il primo
  // Annulla lascerebbe il filtro acceso e si vedrebbe qui.
  const impronta = () =>
    vero.evaluate(() =>
      JSON.stringify({
        oggetti: window.__ed.canvas.getObjects().length,
        tipi: window.__ed.canvas.getObjects().map((o) => o.type),
        immagini: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
      }),
    );
  const filtriAttivi = () =>
    vero.evaluate(() =>
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.type === "image")
        .reduce((n, o) => n + (o.filters || []).length, 0),
    );
  const improntaVuota = await impronta();
  // Immagine disegnata in casa: il foglio resta "pulito", che e' la condizione
  // in cui l'istantanea si puo' leggere. (Su un foglio "sporco" il confronto
  // non compare, ed e' voluto — lo dice `catturaIstantanea`.)
  await vero.evaluate(
    () =>
      new Promise((ok) => {
        const c = window.__ed.canvas;
        const f = window.__fabric;
        const cv = document.createElement("canvas");
        cv.width = 240;
        cv.height = 160;
        const x = cv.getContext("2d");
        x.fillStyle = "#4c1d95";
        x.fillRect(0, 0, 240, 160);
        x.fillStyle = "#0ea5e9";
        x.fillRect(0, 0, 120, 80);
        f.Image.fromURL(cv.toDataURL("image/png"), (img) => {
          img.set({ left: 200, top: 150 });
          c.add(img);
          c.setActiveObject(img);
          c.fire("selection:created", { selected: [img] });
          c.requestRenderAll();
          ok(1);
        });
      }),
  );
  await vero.waitForTimeout(700);

  const oggettiPrima = await vero.evaluate(() => window.__ed.canvas.getObjects().length);
  const improntaConImmagine = await impronta();
  await vero.locator('[data-testid="ft-filters"]').click();
  await vero.waitForTimeout(800);
  // ⚠️ IL FILTRO SI SCEGLIE PER NOME, NON PER POSIZIONE (15/8)
  // Qui l'effetto si prendeva per POSIZIONE, l'undicesimo, con accanto un
  // commento che diceva «invert e' il dodicesimo della lista».
  // Oggi e' ancora vero — l'ho verificato su `types.ts` — ma e' un legame che
  // si rompe in SILENZIO: al primo riordino della lista la prova cambierebbe
  // bersaglio senza dirlo, e resterebbe verde misurando un effetto che non
  // c'entra. L'indice si ricava dalla lista VERA del prodotto, e se «invert»
  // non ci fosse piu' la prova lo dice invece di premere a caso.
  // Il pulsante porta la CHIAVE dell'effetto in un attributo suo
  // (`data-effetto`), che non e' testo tradotto e non e' una posizione: e' il
  // solo modo di chiedere «premi invert» e ottenere davvero invert.
  const EFFETTO = "invert";
  const bottone = vero.locator(`[data-effetto="${EFFETTO}"]`);
  const esiste = (await bottone.count()) === 1;
  check(esiste, `l'effetto «${EFFETTO}» esiste ancora, e una volta sola`);
  if (esiste) await bottone.click();

  let apparso = true;
  await vero
    .waitForSelector('[data-testid="confronto-prima"]', { timeout: 15_000 })
    .catch(() => {
      apparso = false;
    });
  check(apparso, "nell'EDITOR VERO un filtro accende il confronto (non solo nell'anteprima)");

  if (apparso) {
    const veroScarto = await vero.evaluate(() => {
      const strato = document.querySelector('[data-testid="confronto-prima"]');
      const obj = window.__ed.canvas.getActiveObject();
      const el = window.__ed.canvas.getElement();
      const rc = el.getBoundingClientRect();
      const b = obj.getBoundingRect();
      const r = strato.getBoundingClientRect();
      return {
        dx: Math.abs(r.left - (rc.left + b.left)),
        dy: Math.abs(r.top - (rc.top + b.top)),
        dl: Math.abs(r.width - b.width),
        da: Math.abs(r.height - b.height),
      };
    });
    check(
      veroScarto.dx <= 1.5 && veroScarto.dy <= 1.5 && veroScarto.dl <= 1.5 && veroScarto.da <= 1.5,
      `e ci sta sopra al pixel (scarti ${veroScarto.dx.toFixed(2)}, ${veroScarto.dy.toFixed(2)}, ${veroScarto.dl.toFixed(2)}, ${veroScarto.da.toFixed(2)})`,
    );
    const oggettiDopo = await vero.evaluate(() => window.__ed.canvas.getObjects().length);
    check(
      oggettiDopo === oggettiPrima,
      `e non aggiunge oggetti al foglio vero (${oggettiPrima} → ${oggettiDopo})`,
    );
    // ⚠️ La tenda che COMPARE non deve toccare il foglio: nessun oggetto in
    // più, nessuno di tipo diverso. È la prima metà di «non applica una
    // seconda modifica»; la seconda metà — la profondità della cronologia — è
    // in fondo alla sezione, dove un solo Annulla deve bastare.
    const improntaConTenda = await impronta();
    check(
      improntaConTenda === improntaConImmagine,
      `il confronto non modifica il foglio quando compare (${improntaConTenda})`,
    );
    // ⚠️ `textContent` e non `innerText`: `innerText` restituisce il testo
    // COME LO DIPINGE IL CSS, quindi con un `text-transform: uppercase` in
    // mezzo si confronterebbe una stringa che nel codice non esiste.
    const etichetta = (
      await vero.locator('[data-testid="confronto-barra"]').evaluate((e) => e.textContent)
    )
      .replace(/\s+/g, " ")
      .trim();
    check(
      Boolean(etichetta) && !/^[a-z]+\.[a-z.]+/i.test(etichetta),
      `e la barra mostra testo tradotto, non una chiave («${etichetta.slice(0, 60)}»)`,
    );
    await vero.locator('[data-testid="confronto-chiudi"]').click();
    await vero.waitForTimeout(300);
    const viviVero = await vero.evaluate(() => window.__blobVivi.size);
    check(viviVero === 0, `e chiudendo nell'editor vero il blob viene revocato (vivi: ${viviVero})`);
    const improntaChiusa = await impronta();
    check(
      improntaChiusa === improntaConImmagine,
      `e chiudere non applica una seconda modifica (${improntaChiusa})`,
    );

    // ── ⚠️ E OGNI GESTO VALE UN ANNULLA, NÉ UNO DI PIÙ NÉ UNO DI MENO ──────
    // È la prova di PROFONDITA', e non si può fare coi booleani: `canUndo()` è
    // già `true` prima del filtro, quindi un passo in più darebbe `true → true`
    // e resterebbe verde proprio sul difetto da trovare. Due gesti (immagine,
    // filtro), due passi: il PRIMO Annulla deve togliere il filtro e lasciare
    // l'immagine, il SECONDO l'immagine. Se il confronto (o la sua chiusura)
    // avesse infilato un passo suo, il primo Annulla lascerebbe il filtro
    // acceso — ed è il controllo sui filtri a vederlo, non l'impronta, che i
    // filtri non li conta.
    check((await filtriAttivi()) >= 1, "controllo positivo: il filtro è acceso prima dell'Annulla");
    await vero.evaluate(() => window.__ed.onUndo());
    await vero.waitForTimeout(700);
    const improntaAnnullata = await impronta();
    check(
      improntaAnnullata === improntaConImmagine && (await filtriAttivi()) === 0,
      `il primo Annulla toglie il filtro e lascia l'immagine (${improntaAnnullata}, filtri ${await filtriAttivi()})`,
    );
    check(
      (await vero.locator('[data-testid="confronto-prima"]').count()) === 0,
      "e nell'editor vero l'Annulla non lascia una tenda appesa nel vuoto",
    );
    await vero.evaluate(() => window.__ed.onUndo());
    await vero.waitForTimeout(700);
    const improntaAnnullata2 = await impronta();
    check(
      improntaAnnullata2 === improntaVuota,
      `il secondo Annulla riporta allo stato esatto di prima dell'immagine (${improntaAnnullata2} atteso ${improntaVuota})`,
    );
    await vero.evaluate(() => window.__ed.onRedo());
    await vero.waitForTimeout(700);
    const improntaRifatta = await impronta();
    check(
      improntaRifatta === improntaConImmagine && (await filtriAttivi()) === 0,
      `un Rifai rimette l'immagine, ancora senza filtro (${improntaRifatta})`,
    );
    await vero.evaluate(() => window.__ed.onRedo());
    await vero.waitForTimeout(700);
    check(
      (await impronta()) === improntaConImmagine && (await filtriAttivi()) >= 1,
      "e il secondo Rifai riaccende il filtro: la cronologia è tutta lì",
    );
  }
  check(errori.length === 0, `nessun errore nell'editor vero (${errori.join(" · ") || "nessuno"})`);
  await vero.close();
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 300));
} finally {
  await browser.close();
}

console.log("");
if (fallite.length) {
  console.log(`❌ ${fallite.length} controlli falliti`);
  fallite.forEach((f) => console.log("   ·", f));
  process.exit(1);
}
console.log("✅ CONFRONTO PRIMA/DOPO OK");
