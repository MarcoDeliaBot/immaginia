// ─────────────────────────────────────────────────────────────────────────────
// LA RILETTURA DELLE BOZZE (voce 186, incarico 14).
//
// Le 34 traduzioni della roadmap pubblica (tutte tranne en e it) sono bozze
// dichiarate: stanno in `BOZZE_NON_VERIFICATE` (contenuti.ts) e nessun umano
// le rilegge perché non esiste un modo comodo di farlo. Questo modulo è il
// motore dello strumento di rilettura: una vista admin che mostra una lingua
// alla volta, chiave per chiave, con l'italiano accanto.
//
// ── LA REGOLA DEL REGISTRO (che non si aggira) ──
// Una lingua esce dalle bozze SOLO quando `BOZZE_NON_VERIFICATE` (in
// contenuti.ts) smette di contenerla: è la stessa regola del comando
// `npx tsx scripts/traduci-roadmap.mjs verifica <locale>` (voce 186, 19/8:
// «Nessuna traduzione nasce verificata»). Qui sotto non c'è nessun secondo
// registro, nessuna tabella che «copre» l'elenco: le marche per chiave
// (`roadmap_revisione`) sono il TACCUINO della sessione di rilettura; la
// lingua si dichiara rivista solo riscrivendo l'elenco nel file.
//
// ── I SEGNAPOSTO SONO PROTETTI, NON SPERATI ──
// Una correzione che aggiunge o butta via un segnaposto `{così}` rompe la
// pagina: la rotta la rifiuta prima di scrivere. Stessa sorte per i numeri:
// ogni gruppo di cifre presente nel testo da correggere deve sopravvivere
// nella correzione (riscrivere la data è lecito solo se la data resta).
// ─────────────────────────────────────────────────────────────────────────────

import type { ContenutiRoadmap, VoceProssima } from "@/app/(marketing)/roadmap/contenuti";

/** Una riga piatta della rilettura: chiave puntata e testo corrente. */
export interface RigaRilettura {
  readonly chiave: string;
  readonly testo: string;
}

/** I campi stringa piatti e le liste, derivati dal tipo invece di ricoperti. */
const LISTE_STRINGA = new Set(["disponibile", "inCorso"]);

/**
 * I contenuti di una lingua in righe piatte.
 * `metaTitle` resta `metaTitle`; gli elementi di `disponibile` diventano
 * `disponibile.0`, `disponibile.1`, …; `prossimi.3.title` e `prossimi.3.text`
 * per gli oggetti. Ogni riga è una frase che un revisore legge e firma da sola.
 */
export const piattaContenuti = (c: ContenutiRoadmap): RigaRilettura[] => {
  const righe: RigaRilettura[] = [];
  for (const [campo, valore] of Object.entries(c)) {
    if (typeof valore === "string") {
      righe.push({ chiave: campo, testo: valore });
    } else if (LISTE_STRINGA.has(campo) && Array.isArray(valore)) {
      (valore as string[]).forEach((v, i) => righe.push({ chiave: `${campo}.${i}`, testo: v }));
    } else if (campo === "prossimi" && Array.isArray(valore)) {
      (valore as VoceProssima[]).forEach((voce, i) => {
        righe.push({ chiave: `prossimi.${i}.title`, testo: voce.title });
        righe.push({ chiave: `prossimi.${i}.text`, testo: voce.text });
      });
    }
    // `avvisoBozza` può mancare: se manca, non è una riga da rileggere.
  }
  return righe;
};

/** I segnaposto `{così}` di un testo, ordinati e senza doppioni. */
export const segnapostoDi = (testo: string): string[] => {
  const trovati = testo.match(/\{[^{}]+\}/g) ?? [];
  return [...new Set(trovati)].sort();
};

/** I gruppi di cifre di un testo («2026», «1.5»), nell'ordine di lettura. */
export const cifreDi = (testo: string): string[] => testo.match(/\d+(?:[.,]\d+)*/g) ?? [];

export type EsitoCorrezione =
  | { ok: true }
  | { ok: false; motivo: "segnaposto-aggiunto" | "segnaposto-perso" | "cifra-persa"; dettaglio: string };

/**
 * Il cancello della correzione. I segnaposto nel candidato devono essere
 * ESATTAMENTE quelli delle reference (it ed en) — aggiungerne uno è altrettanto
 * rottura che perderlo, perché il motore li sostituisce con ciò che vuole lui.
 * I numeri del testo attuale devono tutti sopravvivere: una rilettura che
 * riscrive la frase può cambiare le parole, non la data.
 */
export const correzioneValida = ({
  riferimentoIt,
  riferimentoEn,
  attuale,
  candidato,
}: {
  riferimentoIt: string;
  riferimentoEn: string;
  attuale: string;
  candidato: string;
}): EsitoCorrezione => {
  const attesi = new Set([...segnapostoDi(riferimentoIt), ...segnapostoDi(riferimentoEn)]);
  const arrivati = new Set(segnapostoDi(candidato));
  for (const atteso of attesi) {
    if (!arrivati.has(atteso)) {
      return { ok: false, motivo: "segnaposto-perso", dettaglio: atteso };
    }
  }
  for (const arrivato of arrivati) {
    if (!attesi.has(arrivato)) {
      return { ok: false, motivo: "segnaposto-aggiunto", dettaglio: arrivato };
    }
  }
  for (const gruppo of cifreDi(attuale)) {
    if (!candidato.includes(gruppo)) {
      return { ok: false, motivo: "cifra-persa", dettaglio: gruppo };
    }
  }
  return { ok: true };
};

/**
 * La riscrittura del REGISTRO su una copia del file: toglie SOLO il locale
 * dato, lascia tutti gli altri, e non riparte da una lista che già lo esclude.
 * È la STESSA trasformazione del comando `verifica` di
 * `scripts/traduci-roadmap.mjs`: una regola sola, due strade che la dicono
 * nello stesso modo. Restituisce `null` se il locale non risulta una bozza.
 */
export const rimuoviDalRegistro = (locale: string, src: string): string | null => {
  const cercata = src.match(/export const BOZZE_NON_VERIFICATE: readonly string\[\] = \[[^\]]*\];/);
  if (!cercata) return null;
  const riga = cercata[0];
  // ⚠️ il primo "[" della riga è quello del TIPO `string[]`: l'elenco parte
  // da "= [" e fince all'ultima "]" della riga.
  const dentro = riga.slice(riga.indexOf("= [") + 2, riga.lastIndexOf("]") + 1);
  let lista: string[];
  try {
    lista = JSON.parse(dentro) as string[];
  } catch {
    return null;
  }
  if (!lista.includes(locale)) return null;
  const nuova = lista.filter((l) => l !== locale);
  return src.replace(
    riga,
    `export const BOZZE_NON_VERIFICATE: readonly string[] = ${JSON.stringify(nuova)};`,
  );
};

/**
 * Il valore di una chiave puntata dentro il blocco di una lingua, sostituito
 * su una copia del file. Aggiorna SOLO il blocco di quella lingua e SOLO il
 * valore di quella chiave: il resto del file passa identico, byte per byte.
 * Restituisce `null` se il blocco o la chiave non si trovano (e allora non si
 * scrive niente: metà correzioni nel file e metà no è peggio di un rifiuto).
 */
export const sostituisciValoreBlocco = (
  locale: string,
  chiave: string,
  testo: string,
  src: string,
): string | null => {
  const apertura = src.indexOf(`const ${locale}: ContenutiRoadmap = {`);
  if (apertura < 0) return null;
  const chiusura = src.indexOf("\n};", apertura);
  if (chiusura < 0) return null;
  const prima = src.slice(0, apertura);
  const blocco = src.slice(apertura, chiusura);
  const dopo = src.slice(chiusura);

  const valore = JSON.stringify(testo);
  // chiavi piatte, DUE formati nel file (misurato): i blocchi vecchi scrivono
  // `  metaTitle: "…",` senza quotare, i blocchi usciti dal generatore
  // recente `  "metaTitle": "…",`. La correzione accetta l'uno e l'altro e
  // risponde nel formato che ha trovato.
  const piattoQuotato = blocco.match(new RegExp(`  "${chiave}": "(?:[^"\\\\]|\\\\.)*",?`));
  if (piattoQuotato) {
    const virgola = piattoQuotato[0].endsWith(",") ? "," : "";
    return prima + blocco.replace(piattoQuotato[0], `  "${chiave}": ${valore}${virgola}`) + dopo;
  }
  const piattoNudo = blocco.match(new RegExp(`  ${chiave}: "(?:[^"\\\\]|\\\\.)*",?`));
  if (piattoNudo) {
    const virgola = piattoNudo[0].endsWith(",") ? "," : "";
    return prima + blocco.replace(piattoNudo[0], `  ${chiave}: ${valore}${virgola}`) + dopo;
  }
  // elemento di lista: `disponibile.3` → il quarto elemento di `"disponibile": [ … ]`
  // `prossimi.3.title` → il campo title della quarta voce di `"prossimi": [ … ]`
  const punto = chiave.lastIndexOf(".");
  if (punto < 0) return null;
  const lista = chiave.slice(0, punto);
  const resto = chiave.slice(punto + 1);
  const indice = Number(resto);
  const vociChiave = chiave.match(/^prossimi\.(\d+)\.(title|text)$/);
  if (!Number.isSafeInteger(indice) && !vociChiave) return null;
  const nomeLista = vociChiave ? "prossimi" : lista;

  // I blocchi generati da `scripts/traduci-roadmap.mjs applica` hanno una forma
  // nota RIGA PER RIGA: `  "lista": [` … `  ],` con un elemento per riga (le
  // liste di stringhe) o con voci `    {` / `      title: "…",` / `      text: "…",` /
  // `    },` (prossimi). Un editore a righe è verificabile; uno a espressioni
  // annidate no.
  const righe = blocco.split("\n");
  const apriLista = righe.findIndex((r) => r === `  "${nomeLista}": [`);
  if (apriLista < 0) return null;
  let chiudiLista = -1;
  for (let i = apriLista + 1; i < righe.length; i += 1) {
    if (righe[i] === "  ],") { chiudiLista = i; break; }
  }
  if (chiudiLista < 0) return null;

  if (LISTE_STRINGA.has(nomeLista)) {
    const elementi: number[] = [];
    for (let i = apriLista + 1; i < chiudiLista; i += 1) {
      if (/^    "(?:[^"\\]|\\.)*",$/.test(righe[i])) elementi.push(i);
    }
    if (indice >= elementi.length) return null;
    righe[elementi[indice]] = `    ${valore},`;
    return prima + righe.join("\n") + dopo;
  }

  if (nomeLista === "prossimi") {
    if (!vociChiave) return null;
    const campo = vociChiave[2];
    const indiceVoce = Number(vociChiave[1]);
    const voci: number[][] = [];
    let corrente: number[] | null = null;
    for (let i = apriLista + 1; i < chiudiLista; i += 1) {
      if (righe[i] === "    {") corrente = [i];
      else if (righe[i] === "    },") { if (corrente) voci.push(corrente); corrente = null; }
      else if (corrente) corrente.push(i);
    }
    if (indiceVoce >= voci.length) return null;
    const rigaVoce = voci[indiceVoce].find((i) => righe[i].startsWith(`      ${campo}: `));
    if (rigaVoce === undefined) return null;
    righe[rigaVoce] = `      ${campo}: ${valore},`;
    return prima + righe.join("\n") + dopo;
  }
  return null;
};
