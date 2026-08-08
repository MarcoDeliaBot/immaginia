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
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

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

  await p.screenshot({ path: "e2e/_forme-testo.png" });
  console.log("screenshot: e2e/_forme-testo.png");
} catch (e) {
  check(false, `eccezione: ${e?.message || e}`);
}

await b.close();
console.log(ok ? "\nForme del testo: tutte le verifiche superate" : "\nForme del testo: FALLITA");
process.exit(ok ? 0 : 1);
