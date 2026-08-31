// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE (voce 266) — la parte PURA.
//
// Un template con campi segnaposto («{{nome}}», «{{classe}}»… dentro i testi
// degli oggetti) + un CSV con una riga per copia = N file. Tutto ciò che si
// può decidere senza tela vive qui: lettura del CSV, campi usati dal modello,
// sostituzione. Il rendering è compito dell'editor (canvas), lo ZIP di JSZip.
//
// ── LA SOSTITUZIONE NON È UN REPLACE SULLA STRINGA JSON ──
// Un valore del CSV può contenere virgolette o a-capo: fare il replace sulla
// stringa JSON lo corromperebbe (una virgoletta non escapata rompe il file).
// Si parsa, si camminano gli OGGETTI e si sostituisce solo nei campi `testo`
// dei blocchi testo — ciò che è visibile e modificabile è ciò che si sostituisce.
// ─────────────────────────────────────────────────────────────────────────────

/** Il tetto dichiarato nell'interfaccia: 100 copie per giro. */
export const TETTO_RIGHE = 100;

/** `{{campo}}` — il nome può avere lettere, cifre, spazi, trattini e underscore. */
const RE_CAMPO = /\{\{\s*([^{}]{1,60}?)\s*\}\}/g;

/** I campi che il modello usa, in ordine di comparsa, senza doppioni. */
export const estraiCampi = (json: string): string[] => {
  const visti = new Set<string>();
  const fuori: string[] = [];
  for (const m of json.matchAll(RE_CAMPO)) {
    const nome = m[1].trim();
    if (!nome || visti.has(nome)) continue;
    visti.add(nome);
    fuori.push(nome);
  }
  return fuori;
};

/** Un campo usato dal modello manca nel CSV: si dice PRIMA di generare. */
export const campiMancanti = (
  campi: string[],
  intestazioni: string[],
): string[] => {
  const presenti = new Set(intestazioni.map((h) => h.trim().toLowerCase()));
  return campi.filter((c) => !presenti.has(c.trim().toLowerCase()));
};

/**
 * Il CSV: prima riga = intestazioni (nomi dei campi), poi le righe. Il
 * separatore si deduce dalla prima riga (`;` se ce ne sono più di `,` — i CSV
 * italiani usano il punto e virgola); le virgolette doppie proteggono virgole
 * e a-capo, `""` dentro le virgolette è una virgoletta letterale.
 */
export const leggiCsv = (
  testo: string,
): { intestazioni: string[]; righe: Record<string, string>[] } => {
  const righeGrezze: string[][] = [];
  let campo = "";
  let riga: string[] = [];
  let traVirgolette = false;
  const s = testo.replace(/^\uFEFF/, ""); // BOM: tre byte che rompono l'intestazione

  const chiudiCampo = () => {
    riga.push(campo);
    campo = "";
  };
  const chiudiRiga = () => {
    chiudiCampo();
    if (riga.some((v) => v !== "")) righeGrezze.push(riga);
    riga = [];
  };

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (traVirgolette) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          campo += '"';
          i++;
        } else traVirgolette = false;
      } else campo += c;
    } else if (c === '"') {
      traVirgolette = true;
    } else if (c === "," || c === ";") {
      chiudiCampo();
    } else if (c === "\n") {
      chiudiRiga();
    } else if (c === "\r") {
      // \r\n: il \n fa da caporiga; un \r isolato è contenuto
    } else {
      campo += c;
    }
  }
  if (campo !== "" || riga.length) chiudiRiga();

  if (righeGrezze.length === 0) return { intestazioni: [], righe: [] };
  const intestazioni = righeGrezze[0].map((h) => h.trim());
  const righe = righeGrezze.slice(1).map((valori) => {
    const r: Record<string, string> = {};
    intestazioni.forEach((h, i) => {
      r[h] = (valori[i] ?? "").trim();
    });
    return r;
  });
  return { intestazioni, righe };
};

/**
 * Applica UNA riga del CSV al JSON del modello: sostituisce `{{campo}}` nei
 * campi `testo` di tutti gli oggetti (ricorsivo, per gruppi e pagine). Il JSON
 * torna come stringa, pronto per `loadJson`.
 */
export const applicaRiga = (json: string, riga: Record<string, string>): string => {
  const sostituisci = (valore: string): string =>
    valore.replace(RE_CAMPO, (intero, nome: string) => {
      const chiave = Object.keys(riga).find(
        (k) => k.trim().toLowerCase() === nome.trim().toLowerCase(),
      );
      // ── NUOVO CAPITOLATO (31/8): il campo senza colonna nel CSV resta VUOTO
      // (o col valore predefinito che il modello ha attorno), non un
      // segnaposto stampato sull'attestato.
      return chiave !== undefined ? riga[chiave] : "";
    });

  const ricorsivo = (nodo: unknown): void => {
    if (Array.isArray(nodo)) {
      nodo.forEach(ricorsivo);
      return;
    }
    if (nodo && typeof nodo === "object") {
      const o = nodo as Record<string, unknown>;
      for (const k of Object.keys(o)) {
        if (k === "text" && typeof o[k] === "string") {
          o[k] = sostituisci(o[k] as string);
        } else {
          ricorsivo(o[k]);
        }
      }
    }
  };

  const tela = JSON.parse(json) as unknown;
  ricorsivo(tela);
  return JSON.stringify(tela);
};

/** Il nome del file della copia: indice a tre cifre, ordinato come il CSV. */
export const nomeCopia = (indice: number, formato: "png" | "pdf"): string =>
  `serie-${String(indice + 1).padStart(3, "0")}.${formato}`;

/** Quante righe ha un CSV, senza costruire gli oggetti: serve al tetto. */
export const contaRigheCsv = (testo: string): number => leggiCsv(testo).righe.length;
