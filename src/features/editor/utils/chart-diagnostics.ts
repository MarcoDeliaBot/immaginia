import {
  parseChartData,
  serieDelGrafico,
  type ChartData,
} from "@/features/editor/utils/charts";

// ─────────────────────────────────────────────────────────────────────────────
// DOVE HAI SBAGLIATO (#139, seconda tranche) — RIGA E COLONNA, NON «NON VALIDO»
//
// ── PERCHE' ESISTE ──
// `parseChartInput` dice SE la fonte è buona, e con quale famiglia di guasto
// («invalid», «length-mismatch»). Non dice DOVE, perché non è il suo mestiere:
// lavora sui dati già letti, e quando arriva alla conclusione il testo che la
// persona ha scritto non c'è più. Il risultato, per chi incolla ottanta righe
// di CSV da un foglio di calcolo, è un cartello rosso che dice «formato non
// valido» e lascia la caccia all'errore a lui.
//
// Questo modulo ripercorre la fonte GREZZA — con i suoi a capo veri, comprese
// le righe vuote, che nel conteggio contano perché contano nell'editor da cui
// il testo è stato copiato — e restituisce la PRIMA cella che non va, con
// numero di riga e di colonna a partire da 1.
//
// ── E' UNA DIAGNOSI, NON UNA SECONDA VALIDAZIONE ──
// ⚠️ Chi decide se la fonte è buona resta `parseChartInput`: qui non si
// accetta e non si rifiuta niente. Due giudici sullo stesso testo finirebbero
// prima o poi in disaccordo, e allora il pannello mostrerebbe un errore su un
// grafico che si costruisce (o nessun errore su uno che non si costruisce).
// Il pannello chiama prima il giudice, e SOLO se il giudice ha detto no viene
// qui a chiedere dove guardare. Se qui non si trova niente — succede: JSON
// esotici, guasti che non stanno in una cella — resta il messaggio generico,
// che è meno utile ma mai sbagliato.
//
// ── NON IMPORTA NE' REACT NE' LA i18n ──
// Come `charts.ts`: torna una struttura, e le frasi le scrive chi ha `t`.
// ─────────────────────────────────────────────────────────────────────────────

export type ChartCellProblem =
  /** In quella cella c'è qualcosa che non è un numero. */
  | { kind: "not-a-number"; row: number; column: number; cell: string }
  /** Quella riga è più corta delle altre: manca un valore. */
  | { kind: "missing-value"; row: number; column: number }
  /** Quella riga è più lunga delle altre: c'è un valore di troppo. */
  | { kind: "extra-value"; row: number; column: number }
  /** Manca il nome della categoria (prima colonna vuota). */
  | { kind: "empty-label"; row: number; column: number }
  /** Una virgoletta aperta e mai chiusa: da lì in poi il CSV è illeggibile. */
  | { kind: "unclosed-quote"; row: number; column: number }
  /** Il testo comincia come JSON ma JSON non è. */
  | { kind: "json-syntax"; row: number; column: number };

const NUMERO = /^-?\d+(?:[.,]\d+)?$/;

const eNumero = (valore: unknown): boolean => {
  if (typeof valore === "number") return Number.isFinite(valore);
  if (typeof valore !== "string") return false;
  return NUMERO.test(valore.trim());
};

/** Le righe con il loro numero VERO, saltando le vuote ma non contandole meno. */
const righeNumerate = (testo: string): { n: number; testo: string }[] =>
  testo
    .split("\n")
    .map((riga, indice) => ({ n: indice + 1, testo: riga.trim() }))
    .filter((riga) => riga.testo.length > 0);

/** Da un indice di carattere a riga e colonna, come le conta un editor. */
const posizioneDa = (testo: string, indice: number) => {
  const prima = testo.slice(0, Math.max(0, indice));
  const aCapo = prima.split("\n");
  return { row: aCapo.length, column: aCapo[aCapo.length - 1].length + 1 };
};

// ── CSV / TSV ───────────────────────────────────────────────────────────────
// Stessa scansione di `parseDelimitedLine` in charts.ts, ma invece di tornare
// null su una virgoletta aperta dice DOVE è rimasta aperta.
const celleConColonna = (
  riga: string,
  delimitatore: string,
): { celle: string[]; apertaA: number | null } => {
  const celle: string[] = [];
  let cella = "";
  let dentro = false;
  let apertaA: number | null = null;
  for (let i = 0; i < riga.length; i += 1) {
    const carattere = riga[i];
    if (carattere === '"') {
      if (dentro && riga[i + 1] === '"') {
        cella += '"';
        i += 1;
      } else {
        dentro = !dentro;
        apertaA = dentro ? i + 1 : null;
      }
    } else if (carattere === delimitatore && !dentro) {
      celle.push(cella.trim());
      cella = "";
    } else {
      cella += carattere;
    }
  }
  celle.push(cella.trim());
  return { celle, apertaA: dentro ? apertaA : null };
};

const delimitatoreDi = (riga: string): string | null => {
  for (const candidato of ["\t", ";", ","]) {
    if (celleConColonna(riga, candidato).celle.length > 1) return candidato;
  }
  return null;
};

/** Una barra verticale fuori dalle virgolette = formato rapido, non CSV. */
const barraFuoriDaiApici = (testo: string): boolean => {
  for (const riga of testo.split("\n")) {
    let dentro = false;
    for (let i = 0; i < riga.length; i += 1) {
      const codice = riga.charCodeAt(i);
      if (codice === 34) {
        if (dentro && riga.charCodeAt(i + 1) === 34) i += 1;
        else dentro = !dentro;
      } else if (codice === 124 && !dentro) {
        return true;
      }
    }
  }
  return false;
};

const diagnosiDelimitata = (testo: string): ChartCellProblem | null => {
  const righe = righeNumerate(testo);
  if (righe.length < 2) return null;
  const delimitatore = delimitatoreDi(righe[0].testo);
  if (!delimitatore) return null;

  const lette = righe.map((riga) => ({
    n: riga.n,
    ...celleConColonna(riga.testo, delimitatore),
  }));
  const aperta = lette.find((riga) => riga.apertaA !== null);
  if (aperta) {
    return {
      kind: "unclosed-quote",
      row: aperta.n,
      column: aperta.apertaA ?? 1,
    };
  }

  const larghezza = lette[0].celle.length;
  for (const riga of lette) {
    if (riga.celle.length < larghezza) {
      return { kind: "missing-value", row: riga.n, column: riga.celle.length + 1 };
    }
    if (riga.celle.length > larghezza) {
      return { kind: "extra-value", row: riga.n, column: larghezza + 1 };
    }
  }

  // La prima riga è un'intestazione se una qualunque delle sue celle di valore
  // non è un numero: identico a come lo decide `parseDelimitedData`, perché una
  // diagnosi che salta una riga diversa dal parser indicherebbe il posto
  // sbagliato.
  const intestata = lette[0].celle.slice(1).some((cella) => !eNumero(cella));
  const dati = intestata ? lette.slice(1) : lette;
  for (const riga of dati) {
    for (let colonna = 1; colonna < riga.celle.length; colonna += 1) {
      if (!eNumero(riga.celle[colonna])) {
        return {
          kind: "not-a-number",
          row: riga.n,
          column: colonna + 1,
          cell: riga.celle[colonna],
        };
      }
    }
  }
  return null;
};

// ── TESTO SEMPLICE (Gen: 40 · Nord: 40 | 25) ────────────────────────────────
const MULTI = /^(.*?)[\s:;]+(-?\d+(?:[.,]\d+)?(?:\s*\|\s*-?\d+(?:[.,]\d+)?)+)\s*$/;
const SINGOLO = /^(.*?)[\s:,;]+(-?\d+(?:[.,]\d+)?)\s*$/;

const diagnosiSemplice = (testo: string): ChartCellProblem | null => {
  const righe = righeNumerate(testo);
  if (!righe.length) return null;
  let quanti: number | null = null;
  for (const riga of righe) {
    const trovato = MULTI.exec(riga.testo) ?? SINGOLO.exec(riga.testo);
    if (!trovato) {
      // La riga non ha la forma «nome + numeri». Si spezza come farebbe una
      // persona che legge e si indica il primo pezzo che numero non è: dire
      // «riga 4» e basta lascia comunque a cercare su una riga lunga.
      const pezzi = riga.testo.split(/[\t;,:|]|\s+/).filter(Boolean);
      for (let i = 1; i < pezzi.length; i += 1) {
        if (!eNumero(pezzi[i])) {
          return {
            kind: "not-a-number",
            row: riga.n,
            column: i + 1,
            cell: pezzi[i],
          };
        }
      }
      return { kind: "missing-value", row: riga.n, column: 2 };
    }
    const numeri = trovato[2].split("|").length;
    if (quanti === null) quanti = numeri;
    else if (numeri < quanti) {
      return { kind: "missing-value", row: riga.n, column: numeri + 1 };
    } else if (numeri > quanti) {
      return { kind: "extra-value", row: riga.n, column: quanti + 1 };
    }
  }
  return null;
};

// ── JSON ────────────────────────────────────────────────────────────────────
// Le righe di un JSON non sono le righe del testo: qui «riga N» vuol dire
// l'N-esimo elemento dell'elenco, che è come una persona lo legge («la terza
// voce»). L'unica eccezione è la sintassi rotta, dove si torna al testo vero
// perché è lì che manca la virgola.
const posizioneDiSintassi = (
  testo: string,
  errore: unknown,
): ChartCellProblem => {
  const messaggio = errore instanceof Error ? errore.message : "";
  const trovato = /position (\d+)/.exec(messaggio);
  const { row, column } = trovato
    ? posizioneDa(testo, Number.parseInt(trovato[1], 10))
    : { row: 1, column: 1 };
  return { kind: "json-syntax", row, column };
};

const diagnosiMatrice = (matrice: unknown[][]): ChartCellProblem | null => {
  const larghezza = matrice[0]?.length ?? 0;
  for (let r = 0; r < matrice.length; r += 1) {
    if (matrice[r].length < larghezza) {
      return { kind: "missing-value", row: r + 1, column: matrice[r].length + 1 };
    }
    if (matrice[r].length > larghezza) {
      return { kind: "extra-value", row: r + 1, column: larghezza + 1 };
    }
  }
  const intestata = matrice[0]?.slice(1).some((cella) => !eNumero(cella));
  for (let r = intestata ? 1 : 0; r < matrice.length; r += 1) {
    const etichetta = matrice[r][0];
    if (etichetta === undefined || String(etichetta).trim() === "") {
      return { kind: "empty-label", row: r + 1, column: 1 };
    }
    for (let c = 1; c < matrice[r].length; c += 1) {
      if (!eNumero(matrice[r][c])) {
        return {
          kind: "not-a-number",
          row: r + 1,
          column: c + 1,
          cell: String(matrice[r][c]),
        };
      }
    }
  }
  return null;
};

const CHIAVI_ETICHETTA = ["label", "etichetta", "name", "nome"];

const diagnosiOggetti = (
  righe: Record<string, unknown>[],
): ChartCellProblem | null => {
  // Lo schema è l'UNIONE delle chiavi, come in `charts.ts`: una chiave che
  // manca in una riga è un buco, e va indicato come tale invece di sparire.
  const chiavi: string[] = [];
  for (const riga of righe) {
    for (const chiave of Object.keys(riga)) {
      if (!CHIAVI_ETICHETTA.includes(chiave) && !chiavi.includes(chiave)) {
        chiavi.push(chiave);
      }
    }
  }
  for (let r = 0; r < righe.length; r += 1) {
    for (let c = 0; c < chiavi.length; c += 1) {
      if (!(chiavi[c] in righe[r])) {
        return { kind: "missing-value", row: r + 1, column: c + 2 };
      }
      if (!eNumero(righe[r][chiavi[c]])) {
        return {
          kind: "not-a-number",
          row: r + 1,
          column: c + 2,
          cell: String(righe[r][chiavi[c]]),
        };
      }
    }
  }
  return null;
};

const diagnosiJson = (testo: string): ChartCellProblem | null => {
  let letto: unknown;
  try {
    letto = JSON.parse(testo);
  } catch (errore) {
    return posizioneDiSintassi(testo, errore);
  }
  if (Array.isArray(letto)) {
    if (letto.every((riga) => Array.isArray(riga))) {
      return diagnosiMatrice(letto as unknown[][]);
    }
    if (
      letto.length > 0 &&
      letto.every((riga) => riga && typeof riga === "object" && !Array.isArray(riga))
    ) {
      return diagnosiOggetti(letto as Record<string, unknown>[]);
    }
    return null;
  }
  if (letto && typeof letto === "object") {
    const oggetto = letto as Record<string, unknown>;
    if (!Array.isArray(oggetto.labels)) return null;
    const quante = oggetto.labels.length;
    const serie = Array.isArray(oggetto.series) ? oggetto.series : [oggetto.values];
    for (let c = 0; c < serie.length; c += 1) {
      const valori = serie[c];
      if (!Array.isArray(valori)) continue;
      if (valori.length < quante) {
        return { kind: "missing-value", row: valori.length + 1, column: c + 2 };
      }
      if (valori.length > quante) {
        return { kind: "extra-value", row: quante + 1, column: c + 2 };
      }
      for (let r = 0; r < valori.length; r += 1) {
        if (!eNumero(valori[r])) {
          return {
            kind: "not-a-number",
            row: r + 1,
            column: c + 2,
            cell: String(valori[r]),
          };
        }
      }
    }
    for (let r = 0; r < quante; r += 1) {
      const etichetta = oggetto.labels[r];
      if (etichetta === undefined || String(etichetta).trim() === "") {
        return { kind: "empty-label", row: r + 1, column: 1 };
      }
    }
    return null;
  }
  return null;
};

/**
 * La PRIMA cella che non va, con riga e colonna a partire da 1.
 *
 * Torna `null` quando il guasto non sta in una cella (fonte vuota, un tipo di
 * grafico che vuole due colonne e ne riceve una): lì il messaggio generico
 * dice già tutto, e inventare una posizione manderebbe a guardare nel posto
 * sbagliato.
 */
export const trovaCellaInvalida = (testo: string): ChartCellProblem | null => {
  const pulito = testo.trim();
  if (!pulito) return null;
  if (/^[[{]/.test(pulito)) return diagnosiJson(pulito);
  if (!barraFuoriDaiApici(pulito)) {
    const delimitata = diagnosiDelimitata(pulito);
    if (delimitata) return delimitata;
    // Se la fonte HA un delimitatore e le celle sono tutte a posto, il guasto
    // non è di cella: non si ricade sul lettore del testo semplice, che su un
    // CSV sano troverebbe guasti immaginari.
    const righe = righeNumerate(pulito);
    if (righe.length >= 2 && delimitatoreDi(righe[0].testo)) return null;
  }
  return diagnosiSemplice(pulito);
};

// ─────────────────────────────────────────────────────────────────────────────
// DAI DATI SALVATI AL TESTO CHE SI MODIFICA
//
// Il gruppo conserva `chartData` (etichette, serie, nomi delle colonne), non il
// testo che qualcuno aveva scritto: quello non esiste più dal primo
// salvataggio. Per rimetterlo in un campo modificabile lo si RISCRIVE, e va
// riscritto in un formato che `parseChartData` rilegge identico — altrimenti
// aprire il pannello e premere «aggiorna» senza toccare niente cambierebbe il
// grafico, che è il difetto peggiore di tutti perché sembra colpa di chi lo usa.
//
// Il formato scelto è il TSV: separa senza ambiguità (una tabulazione dentro un
// nome è rarissima, e comunque viene protetta), sopporta la virgola decimale e
// si incolla dentro e fuori da un foglio di calcolo.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ LA BARRA VERTICALE VA PROTETTA, e non è un dettaglio di stile. Una barra
// FUORI dalle virgolette dirotta `parseChartData` sul formato rapido
// multiserie: un'etichetta «Nord | Ovest» scritta nuda farebbe leggere tutto il
// TSV come un'altra cosa. Le virgolette la rendono di nuovo testo.
const daProteggere = /["\t\n|]/;

const cella = (valore: string): string =>
  daProteggere.test(valore) || valore !== valore.trim()
    ? `"${valore.replace(/"/g, '""')}"`
    : valore;

const comeTsv = (dati: ChartData): string => {
  const serie = serieDelGrafico(dati);
  const righe: string[] = [];
  if (dati.seriesLabels?.length) {
    // ⚠️ LA CELLA D'ANGOLO NON PUO' ESSERE VUOTA, e non è una questione di
    // bellezza: `parseDelimitedData` fa `.trim()` su ogni riga PRIMA di
    // spezzarla, quindi una tabulazione in testa sparisce e l'intestazione si
    // ritrova con una colonna in meno delle altre — fonte rifiutata in blocco.
    // Si usa il cancelletto, che è l'angolo convenzionale di una tabella, non è
    // un numero (così l'intestazione viene riconosciuta) e non è una parola di
    // nessuna lingua: il motore non deve inventare testo che qualcuno legge.
    righe.push(["#", ...dati.seriesLabels].map(cella).join("\t"));
  }
  dati.labels.forEach((etichetta, indice) => {
    righe.push(
      [
        cella(etichetta),
        ...serie.map((valori) => String(valori[indice] ?? 0)),
      ].join("\t"),
    );
  });
  return righe.join("\n");
};

// Il separatore è il carattere NUL perché è l'unico che non può trovarsi dentro
// un'etichetta scritta da una persona: con uno spazio, `["a b"]` e `["a", "b"]`
// si unirebbero nella stessa stringa e il giro «scrivi e rileggi» direbbe
// «identico» su due dati diversi.
// ⚠️ SI SCRIVE CON L'ESCAPE, MAI COL BYTE VERO. Con il byte crudo nel sorgente
// questo file diventa «binario» per gli strumenti che cercano nel testo: `grep`
// e `ripgrep` lo SALTANO IN SILENZIO — nessun errore, zero risultati — e `file`
// lo chiama «data». Non è teoria: cercare `chartDataToText` qui dentro non
// trovava niente, e il file sembrava non contenere quello che contiene.
// L'escape produce esattamente la stessa stringa a runtime.
const stessiDati = (a: ChartData, b: ChartData): boolean =>
  a.labels.join("\u0000") === b.labels.join("\u0000") &&
  (a.seriesLabels ?? []).join("\u0000") === (b.seriesLabels ?? []).join("\u0000") &&
  JSON.stringify(serieDelGrafico(a)) === JSON.stringify(serieDelGrafico(b));

/**
 * Il testo modificabile che corrisponde ai dati salvati.
 *
 * ⚠️ SI RILEGGE PRIMA DI CONSEGNARLO, e non è cerimonia. Il TSV va benissimo
 * quasi sempre, ma ha un punto cieco vero: se i nomi delle colonne sono
 * NUMERI — «2024», «2025», il caso più normale del mondo in un foglio di
 * calcolo — `parseChartData` non riconosce più la riga di intestazione e se la
 * mangia come se fosse un dato. Chi avesse aperto il pannello e premuto
 * «aggiorna» senza toccare niente si sarebbe ritrovato il grafico cambiato: il
 * difetto peggiore della famiglia, perché sembra colpa di chi lo usa.
 *
 * Invece di elencare i casi storti si prova il giro completo: si scrive, si
 * rilegge, e se ciò che torna non è identico si passa al JSON, che è più
 * verboso ma non ha ambiguità. Così un caso storto che oggi non ho previsto
 * degrada in un formato corretto invece che in dati sbagliati.
 */
export const chartDataToText = (dati: ChartData): string => {
  const tsv = comeTsv(dati);
  if (stessiDati(parseChartData(tsv), dati)) return tsv;
  return JSON.stringify(
    {
      labels: dati.labels,
      series: serieDelGrafico(dati),
      ...(dati.seriesLabels?.length ? { seriesLabels: dati.seriesLabels } : {}),
    },
    null,
    2,
  );
};
