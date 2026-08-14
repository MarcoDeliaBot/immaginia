import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  applicaMatrice,
  centroBarra,
  asseOpposto,
  asseUtile,
  invertiMatrice,
  limitaPosizione,
  MAX_LATO,
  misuraIstantanea,
  moltiplicaMatrici,
  passoTastiera,
  POSIZIONE_INIZIALE,
  ritaglioPrima,
  type Matrice,
} from "../src/features/editor/utils/editor-confronto";

// ─────────────────────────────────────────────────────────────────────────────
// LA MATEMATICA DEL CONFRONTO, PROVATA SENZA BROWSER (voce 114)
//
// Qui sta la parte che decide se le due immagini si SOVRAPPONGONO. È tutta
// funzione pura apposta: l'allineamento non è un'opinione estetica, è
// un'uguaglianza fra numeri, e provarla qui costa millisecondi invece di un
// browser. Quello che un browser deve dire — «e infatti si vede allineata» —
// lo dice `e2e/smoke-confronto.mjs`, che è una domanda diversa.
// ─────────────────────────────────────────────────────────────────────────────

const IDENTITA: Matrice = [1, 0, 0, 1, 0, 0];

test("la moltiplicazione delle matrici è quella di Fabric e del CSS", () => {
  const m: Matrice = [2, 0, 0, 3, 10, 20];
  assert.deepEqual(moltiplicaMatrici(IDENTITA, m), m);
  assert.deepEqual(moltiplicaMatrici(m, IDENTITA), m);

  // «Applica prima m2, poi m1»: sposta di (1,1) e POI scala di 2 → (2+2, 2+2).
  const scala: Matrice = [2, 0, 0, 2, 0, 0];
  const sposta: Matrice = [1, 0, 0, 1, 1, 1];
  const p = applicaMatrice(moltiplicaMatrici(scala, sposta), 1, 1);
  assert.deepEqual(p, { x: 4, y: 4 });

  // Nell'ordine opposto lo spostamento NON viene scalato: (2+1, 2+1).
  const q = applicaMatrice(moltiplicaMatrici(sposta, scala), 1, 1);
  assert.deepEqual(q, { x: 3, y: 3 });
});

test("una rotazione composta con la sua inversa torna al punto di partenza", () => {
  // 30°, scala 2,5, specchiata e spostata: valori non banali di proposito.
  // ⚠️ È il controllo che tiene in piedi il trascinamento su un'immagine
  // ruotata: il dito si muove a schermo, la posizione si misura nell'immagine.
  const a = Math.PI / 6;
  const m: Matrice = [
    Math.cos(a) * 2.5,
    Math.sin(a) * 2.5,
    -Math.sin(a) * -1.8,
    Math.cos(a) * -1.8,
    137.4,
    -62.9,
  ];
  const inv = invertiMatrice(m);
  assert.ok(inv, "una matrice con scala non nulla è invertibile");
  for (const [x, y] of [[0, 0], [12.5, -7.25], [-300, 411]] as const) {
    const andata = applicaMatrice(m, x, y);
    const ritorno = applicaMatrice(inv!, andata.x, andata.y);
    assert.ok(Math.abs(ritorno.x - x) < 1e-9, `x torna: ${ritorno.x} ≈ ${x}`);
    assert.ok(Math.abs(ritorno.y - y) < 1e-9, `y torna: ${ritorno.y} ≈ ${y}`);
  }
});

test("una matrice degenere non si inverte, e non fa dividere per zero", () => {
  assert.equal(invertiMatrice([0, 0, 0, 0, 5, 5]), null);
  // Scala zero su un asse: capita davvero, schiacciando un oggetto.
  assert.equal(invertiMatrice([3, 0, 0, 0, 0, 0]), null);
});

test("la posizione resta fra 0 e 100, e un numero non valido non la spacca", () => {
  assert.equal(limitaPosizione(-40), 0);
  assert.equal(limitaPosizione(180), 100);
  assert.equal(limitaPosizione(33.333), 33.3);
  assert.equal(limitaPosizione(Number.NaN), POSIZIONE_INIZIALE);
  assert.equal(limitaPosizione(Number.POSITIVE_INFINITY), POSIZIONE_INIZIALE);
});

test("l'asse utile attraversa il lato lungo", () => {
  // Una foto larga vuole una tenda che scorre in orizzontale: più corsa, quindi
  // regolazione più fine. Su una foto alta è il contrario.
  assert.equal(asseUtile(1600, 900), "verticale");
  assert.equal(asseUtile(900, 1600), "orizzontale");
  // Sul quadrato vince il verticale, che è il gesto atteso.
  assert.equal(asseUtile(800, 800), "verticale");
  assert.equal(asseOpposto("verticale"), "orizzontale");
  assert.equal(asseOpposto("orizzontale"), "verticale");
});

test("l'istantanea sta sotto il tetto e conserva le proporzioni", () => {
  // Piccola: non si tocca. Ingrandirla non aggiungerebbe un pixel di
  // informazione e costerebbe memoria.
  assert.deepEqual(misuraIstantanea(320, 200), { larghezza: 320, altezza: 200 });

  // Enorme: si riduce, e il rapporto resta lo stesso. ⚠️ Se le proporzioni si
  // perdessero qui, il «prima» apparirebbe stirato rispetto al «dopo» — cioè
  // proprio il difetto che questa voce esiste per evitare.
  const grande = misuraIstantanea(6000, 4000);
  assert.equal(Math.max(grande.larghezza, grande.altezza), MAX_LATO);
  assert.ok(
    Math.abs(grande.larghezza / grande.altezza - 6000 / 4000) < 0.005,
    `proporzione conservata: ${grande.larghezza}×${grande.altezza}`,
  );

  // Verticale estrema: il lato lungo è l'altezza, ed è quello che va limitato.
  const alta = misuraIstantanea(400, 9000);
  assert.equal(alta.altezza, MAX_LATO);
  assert.ok(alta.larghezza >= 1, "nessun lato scende a zero");

  // Degeneri: `drawImage` su un canvas di larghezza 0 fallisce senza dire perché.
  assert.deepEqual(misuraIstantanea(0, 0), { larghezza: 1, altezza: 1 });
  assert.ok(misuraIstantanea(1, 40000).larghezza >= 1);
});

test("il ritaglio scopre l'originale dal lato giusto", () => {
  // A 100 non si toglie niente: si vede tutto l'originale.
  assert.equal(ritaglioPrima(100, "verticale"), "inset(0 0% 0 0)");
  // A 0 si toglie tutto: resta il risultato, già disegnato sul canvas sotto.
  assert.equal(ritaglioPrima(0, "verticale"), "inset(0 100% 0 0)");
  assert.equal(ritaglioPrima(30, "verticale"), "inset(0 70% 0 0)");
  // Sull'altro asse la tenda scende dall'alto.
  assert.equal(ritaglioPrima(30, "orizzontale"), "inset(0 0 70% 0)");
  // Fuori scala non produce un `inset` assurdo.
  assert.equal(ritaglioPrima(500, "verticale"), "inset(0 0% 0 0)");
});

test("la tastiera muove il cursore, e i tasti non nostri passano oltre", () => {
  assert.equal(passoTastiera("ArrowRight", 50), 51);
  assert.equal(passoTastiera("ArrowLeft", 50), 49);
  // ⚠️ Quattro frecce, non due: su un confronto orizzontale chi prova Su/Giù
  // deve trovarle vive, o si convince che il comando non funzioni.
  assert.equal(passoTastiera("ArrowUp", 50), 51);
  assert.equal(passoTastiera("ArrowDown", 50), 49);
  assert.equal(passoTastiera("PageUp", 50), 60);
  assert.equal(passoTastiera("PageDown", 50), 40);
  assert.equal(passoTastiera("Home", 50), 0);
  assert.equal(passoTastiera("End", 50), 100);
  // Invio riporta al centro: è il gemello del doppio clic per chi usa il mouse.
  assert.equal(passoTastiera("Enter", 12), POSIZIONE_INIZIALE);
  // Ai bordi non si esce dall'intervallo.
  assert.equal(passoTastiera("ArrowLeft", 0), 0);
  assert.equal(passoTastiera("PageUp", 97), 100);
  // ⚠️ `null` e non un numero: Tab, Esc e le scorciatoie dell'editor devono
  // proseguire. Un cursore che mangia Tab chiude la strada a chi naviga da
  // tastiera, cioè proprio a chi questo comando doveva servire.
  assert.equal(passoTastiera("Tab", 50), null);
  assert.equal(passoTastiera("Escape", 50), null);
  assert.equal(passoTastiera("a", 50), null);
});

test("la barra resta dentro la finestra anche su uno schermo stretto", () => {
  // Al largo non si sposta niente: la barra sta sopra l'immagine, dov'è nata.
  assert.equal(centroBarra(600, 300, 1200), 600);
  // Immagine incollata al bordo sinistro: la barra rientra, o «Chiudi» finisce
  // fuori dallo schermo e il confronto diventa una trappola.
  assert.equal(centroBarra(20, 300, 390), 158);
  assert.equal(centroBarra(380, 300, 390), 232);
  // ⚠️ Barra più larga del contenitore: i due limiti si incrociano, e senza il
  // caso a parte `Math.min(Math.max(...))` restituirebbe un numero fuori da
  // entrambi. Succede davvero con un'etichetta lunga su un telefono stretto.
  assert.equal(centroBarra(50, 500, 390), 195);
});

// ─────────────────────────────────────────────────────────────────────────────
// IL CABLAGGIO — l'ELENCO delle operazioni, e nient'altro
//
// ── CHE COSA PROVA QUESTA PARTE, E CHE COSA NON PROVA ──
// Solo una cosa: che ogni operazione della voce 114 passi dall'imbuto. È una
// domanda sull'ELENCO — «ne manca una?» — e un elenco non ha un comportamento
// da eseguire: una quinta operazione che si dimentica del confronto non fa
// fallire nessuna prova, perché non c'è nessuna prova che la nomini.
//
// ⚠️ Il COMPORTAMENTO dell'imbuto NON si prova qui. Sta in
// `confronto-operazione.test.ts`, che esegue `conConfronto` davvero: cattura
// prima, errore, annullamento, conto dei `blob:`. La differenza non è teorica.
// Fino al 15/8 qui c'erano tre controlli che cercavano `preparaConfronto(` e
// `scartaIstantanea(` dentro il sorgente. Erano verdi, e non dicevano niente:
// una chiamata può esserci ed essere nel ramo mai raggiunto. La prova che i
// filtri PERDEVANO l'istantanea a ogni errore è che quei tre controlli sono
// rimasti verdi per tutto il tempo in cui il difetto c'era.
//
// Si legge il sorgente SENZA COMMENTI, perché commentando una chiamata il
// controllo resterebbe verde — successo davvero il 7/8 collaudando l'altro.
// ─────────────────────────────────────────────────────────────────────────────

const sorgente = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

/** Le quattro operazioni della voce 114, con il file che le esegue. */
const OPERAZIONI: Array<[string, string]> = [
  ["rimozione sfondo (pannello)", "../src/features/editor/components/remove-bg-sidebar.tsx"],
  ["rimozione sfondo (barra flottante)", "../src/features/editor/components/floating-toolbar.tsx"],
  ["ingrandimento", "../src/features/editor/components/properties/use-upscale.ts"],
  ["gomma magica", "../src/features/editor/components/magic-eraser-sidebar.tsx"],
  ["filtri", "../src/features/editor/components/filter-sidebar.tsx"],
];

test("ogni operazione della voce 114 passa dall'imbuto", () => {
  // ⚠️ Questo controlla l'ELENCO, non il comportamento: che `conConfronto`
  // compaia in tutti e cinque i punti di partenza. Quello che l'imbuto FA — il
  // «prima» preso prima, l'istantanea revocata su errore e su annullamento, una
  // sola copia viva — lo prova `confronto-operazione.test.ts` eseguendolo.
  //
  // ⚠️ E si pretende che le vecchie chiamate a mano NON ci siano più: due
  // strade per la stessa cosa vorrebbero dire che una delle due non ha le
  // protezioni dell'altra, ed è esattamente com'era prima del 15/8.
  const senza: string[] = [];
  const aMano: string[] = [];
  for (const [nome, file] of OPERAZIONI) {
    const src = sorgente(file);
    if (!/conConfronto\(/.test(src)) senza.push(`${nome} (${file})`);
    if (/preparaConfronto\(|mostraConfronto\(/.test(src)) aMano.push(`${nome} (${file})`);
  }
  assert.deepEqual(
    senza,
    [],
    "Un'operazione della voce 114 non passa da `conConfronto`:\n  " + senza.join("\n  "),
  );
  assert.deepEqual(
    aMano,
    [],
    "Un'operazione monta il confronto a mano, saltando le protezioni dell'imbuto:\n  " +
      aMano.join("\n  "),
  );
});

test("il confronto non entra nel documento salvato", () => {
  // ⚠️ Se una chiave del confronto finisse in `JSON_KEYS`, l'istantanea
  // verrebbe serializzata dentro OGNI passo di cronologia e dentro il progetto
  // sul server: un'immagine intera in base64 moltiplicata per cinquanta passi.
  // Il confronto è DOM apposta, e questa riga è ciò che impedisce di
  // dimenticarlo.
  const tipi = sorgente("../src/features/editor/types.ts");
  const blocco = tipi.slice(tipi.indexOf("JSON_KEYS"), tipi.indexOf("JSON_KEYS") + 4000);
  for (const proibita of ["confronto", "prima", "istantanea"]) {
    assert.ok(
      !new RegExp(`["']${proibita}["']`).test(blocco),
      `"${proibita}" è finita in JSON_KEYS: il confronto verrebbe salvato nel progetto`,
    );
  }
});

test("il livello del confronto non crea oggetti Fabric", () => {
  // Le tre ragioni sono scritte in testa al componente: un oggetto sopra la
  // foto ruba i clic, può finire in un export, e diventa un passo di Annulla.
  const src = sorgente("../src/features/editor/components/confronto-prima-dopo.tsx");
  for (const vietata of [/canvas\.add\(/, /new fabric\.[A-Z]/, /addToCanvas\(/]) {
    assert.ok(
      !vietata.test(src),
      `il livello del confronto tocca il canvas (${vietata}): deve restare solo DOM`,
    );
  }
});
