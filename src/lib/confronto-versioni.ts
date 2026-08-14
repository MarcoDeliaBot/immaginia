// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA E' CAMBIATO FRA DUE VERSIONI SALVATE (voce 41).
//
// ── PERCHE' ESISTE ──
// La cronologia c'e' dal 24/7: snapshot, autore, orario, ripristino. Dice
// QUANDO qualcosa e' cambiato e non dice mai COSA — quindi per saperlo si
// ripristina, si guarda, e se non era quella si ripristina di nuovo. Cioe' si
// usa un'azione che TOCCA il progetto per rispondere a una domanda che non
// dovrebbe toccarlo.
//
// Questo modulo risponde alla domanda senza toccare niente: prende due
// documenti di progetto (le stringhe salvate in `project_version.json`) e
// restituisce un elenco. Non parla con il database, non conosce React, non
// conosce Fabric e **non conosce le lingue** — le etichette le mette chi
// disegna, che e' l'unico che sa in che lingua sta parlando (gotcha del 27/7:
// «un nome mostrato all'utente e' tradotto, quindi non si confronta a mano»).
//
// ── ⚠️ E PERCHE' NON E' LA VOCE 114 ──
// La 114 e' il cursore che scopre l'originale sotto il risultato DENTRO una
// singola operazione (rimuovi sfondo, ingrandisci, gomma magica). Vive nel
// canvas, dura quanto l'operazione, e non ha niente da salvare. Questa e'
// un'altra cosa: due **versioni salvate**, scelte a mano, anche a giorni di
// distanza, anche con un numero di pagine diverso.
//
// ── LA DECISIONE CHE CONTA: QUANDO SI PUO' DIRE «SPOSTATO» ──
// Un confronto per oggetti serve solo se i due lati parlano degli STESSI
// oggetti. Fabric non da' un'identita' agli oggetti; il progetto si', dal
// campo `objectId` che `utils/object-id.ts` assegna a ogni oggetto di primo
// livello. Le versioni salvate PRIMA che quel campo esistesse non ce l'hanno,
// e per quelle nessun accoppiamento e' onesto: due rettangoli blu si somigliano
// abbastanza da far dire «spostato» a un oggetto che invece e' stato
// cancellato e rifatto.
//
// Quindi qui non si indovina: o tutti gli oggetti delle due pagine hanno un
// `objectId` unico, e allora si dice aggiunto/rimosso/spostato/modificato con
// una certezza vera; oppure la pagina si dichiara NON confrontabile per
// oggetti e chi disegna ripiega sul confronto per immagini, che e' sempre
// possibile. Una risposta prudente si legge nel motivo (`motivo`), non si
// nasconde dietro un elenco che sembra preciso.
// ─────────────────────────────────────────────────────────────────────────────

/** Oltre questa soglia una pagina si confronta per immagini: un elenco di
 *  millecinquecento righe non lo legge nessuno, e costruirlo blocca la scheda. */
export const LIMITE_OGGETTI_PAGINA = 1_200;

/** Tetto di pagine esaminate. L'editor ne ammette 30 (`utils/pages.ts`), ma un
 *  documento arriva anche da un import: il doppio e' margine, non permesso. */
export const LIMITE_PAGINE = 60;

/** Sotto questa differenza in pixel due posizioni sono la stessa posizione:
 *  serve a non chiamare «spostato» il rumore dei numeri in virgola mobile. */
const EPSILON_PX = 0.5;

/** Come sopra, per l'angolo: un decimo di grado non lo vede nessuno. */
const EPSILON_GRADI = 0.1;

export type EsitoOggetto =
  | "aggiunto"
  | "rimosso"
  | "spostato"
  | "modificato"
  | "uguale";

/** Che cosa e' cambiato, nel dettaglio. Serve a chi disegna per spiegare
 *  «modificato» invece di limitarsi a dirlo. */
export type DettaglioCambio =
  | "posizione"
  | "dimensione"
  | "rotazione"
  | "aspetto"
  | "testo"
  | "ordine";

/** Perche' una pagina non si puo' confrontare oggetto per oggetto. */
export type MotivoImmagini =
  | "json-illeggibile"
  | "senza-identita"
  | "troppi-oggetti";

export type StatoPagina = "aggiunta" | "rimossa" | "confrontata";

export interface Riquadro {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface OggettoConfronto {
  /** `objectId`: stabile fra le due versioni, quindi buona anche come chiave React. */
  chiave: string;
  /** Il tipo Fabric grezzo (`textbox`, `image`, `rect`…). Lo traduce chi disegna. */
  tipo: string;
  /** Nome dato dall'utente, o il testo scritto dentro: puo' essere vuoto. */
  etichetta: string;
  esito: EsitoOggetto;
  dettagli: DettaglioCambio[];
  /** Riquadro **relativo al foglio**, non alla tela: vedi `foglioDi`. */
  prima: Riquadro | null;
  dopo: Riquadro | null;
}

export interface Conteggi {
  aggiunti: number;
  rimossi: number;
  spostati: number;
  modificati: number;
  uguali: number;
}

export interface ConfrontoPagina {
  chiave: string;
  stato: StatoPagina;
  nomePrima: string | null;
  nomeDopo: string | null;
  /** Posizione della pagina nel proprio documento, da 0. Serve a chi disegna
   *  per scrivere «Pagina 3» nella lingua giusta senza inventarsi l'ordine. */
  indicePrima: number | null;
  indiceDopo: number | null;
  /** Il JSON della pagina, cosi' com'era salvato: chi disegna lo passa a
   *  Fabric per il rendering fedele. Qui non viene mai riscritto. */
  jsonPrima: string | null;
  jsonDopo: string | null;
  /** Il foglio bianco (rettangolo `clip`): serve a sovrapporre i riquadri al
   *  disegno renderizzato, che e' ritagliato proprio su di lui. */
  foglioPrima: Riquadro | null;
  foglioDopo: Riquadro | null;
  perOggetti: boolean;
  motivo: MotivoImmagini | null;
  oggetti: OggettoConfronto[];
  conteggi: Conteggi;
  /** Il foglio ha cambiato misura: e' un cambio di pagina, non di oggetto. */
  misuraCambiata: boolean;
  /** La pagina e' stata rinominata. Nessun oggetto se ne accorge. */
  nomeCambiato: boolean;
  /** La pagina ha scavalcato altre pagine: e' cambiato l'ordine del documento. */
  spostata: boolean;
}

export interface ConfrontoVersioni {
  pagine: ConfrontoPagina[];
  conteggi: Conteggi;
  /** Il documento aveva piu' pagine di `LIMITE_PAGINE`: si dice, non si tace. */
  pagineTroncate: boolean;
  /** Nessuna differenza trovata in nessuna pagina confrontabile. */
  identiche: boolean;
}

interface PaginaLetta {
  /** `null` quando l'id non era nel documento ma l'abbiamo messo noi: non si
   *  puo' accoppiare per identita' una pagina che l'identita' non ce l'ha. */
  id: string | null;
  nome: string;
  json: string;
}

const conteggiVuoti = (): Conteggi => ({
  aggiunti: 0,
  rimossi: 0,
  spostati: 0,
  modificati: 0,
  uguali: 0,
});

const somma = (a: Conteggi, b: Conteggi): Conteggi => ({
  aggiunti: a.aggiunti + b.aggiunti,
  rimossi: a.rimossi + b.rimossi,
  spostati: a.spostati + b.spostati,
  modificati: a.modificati + b.modificati,
  uguali: a.uguali + b.uguali,
});

/**
 * Legge un documento di progetto nelle sue pagine.
 *
 * ⚠️ NON riusa `normalizeProjectJson` di `utils/pages.ts`, e la ragione e'
 * precisa: quella funzione **inventa un id** quando il documento non ce l'ha
 * (formato vecchio, pre 16/7), e lo inventa DIVERSO a ogni chiamata. Per
 * l'editor va benissimo — gli serve solo una chiave stabile dentro la
 * sessione. Qui sarebbe un difetto silenzioso: accoppiare due documenti per
 * identita' con identita' appena sorteggiate non accoppia niente e fa
 * dichiarare «pagina aggiunta» e «pagina rimossa» la stessa identica pagina.
 * Qui l'id assente resta assente, e chi accoppia lo sa.
 */
export function leggiDocumento(raw: string | null | undefined): PaginaLetta[] {
  if (!raw || !raw.trim()) return [{ id: null, nome: "", json: "" }];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Stringa non JSON: la trattiamo come una pagina sola illeggibile, e sara'
    // il confronto a dichiararla non confrontabile per oggetti.
    return [{ id: null, nome: "", json: raw }];
  }

  const busta = parsed as { v?: number; pages?: unknown };
  if (busta && typeof busta === "object" && busta.v === 2 && Array.isArray(busta.pages)) {
    const pagine = busta.pages as Array<{ id?: unknown; name?: unknown; json?: unknown }>;
    if (pagine.length > 0) {
      return pagine.map((p) => ({
        id: typeof p?.id === "string" && p.id ? p.id : null,
        nome: typeof p?.name === "string" ? p.name : "",
        json: typeof p?.json === "string" ? p.json : "",
      }));
    }
  }

  // Formato vecchio: una tela sola, senza busta e senza identita' di pagina.
  return [{ id: null, nome: "", json: raw }];
}

const numero = (v: unknown, ripiego = 0): number =>
  typeof v === "number" && Number.isFinite(v) ? v : ripiego;

/**
 * Il riquadro che un oggetto Fabric occupa davvero, angolo compreso.
 *
 * ── ⚠️ IN FABRIC SI RUOTA INTORNO ALL'ORIGINE, NON AL CENTRO ──
 * `left`/`top` sono la posizione dell'ORIGINE dichiarata (`originX`,
 * `originY`, per difetto l'angolo in alto a sinistra), e `angle` fa girare
 * l'oggetto **intorno a quel punto**. La prima stesura calcolava il centro
 * come «origine + mezza misura» e poi allargava il riquadro: giusto a zero
 * gradi, sbagliato a qualunque altro angolo. Un rettangolo 60×40 a (100,100)
 * girato di 90° finiva disegnato altrove, e il segno indicava un punto in cui
 * non c'era niente — che e' peggio di nessun segno, perche' indica.
 *
 * Quindi: si prende lo scostamento dall'origine al centro, lo si **fa girare
 * dello stesso angolo**, e solo allora si costruisce il riquadro allineato
 * agli assi (|w·cos| + |h·sin| in larghezza, |w·sin| + |h·cos| in altezza).
 */
const riquadroDi = (oggetto: Record<string, unknown>): Riquadro => {
  const w = Math.abs(numero(oggetto.width) * numero(oggetto.scaleX, 1));
  const h = Math.abs(numero(oggetto.height) * numero(oggetto.scaleY, 1));
  const left = numero(oggetto.left);
  const top = numero(oggetto.top);
  const originX = typeof oggetto.originX === "string" ? oggetto.originX : "left";
  const originY = typeof oggetto.originY === "string" ? oggetto.originY : "top";

  // Scostamento dall'origine al centro, PRIMA della rotazione.
  const dx = (originX === "center" ? 0 : originX === "right" ? -1 : 1) * (w / 2);
  const dy = (originY === "center" ? 0 : originY === "bottom" ? -1 : 1) * (h / 2);

  const rad = (numero(oggetto.angle) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Lo scostamento gira insieme all'oggetto: e' questo che la prima stesura
  // non faceva.
  const cx = left + dx * cos - dy * sin;
  const cy = top + dx * sin + dy * cos;

  const larghezza = w * Math.abs(cos) + h * Math.abs(sin);
  const altezza = w * Math.abs(sin) + h * Math.abs(cos);

  return {
    left: cx - larghezza / 2,
    top: cy - altezza / 2,
    width: larghezza,
    height: altezza,
  };
};

/**
 * Lo spessore del tratto COME SI VEDE, dopo la scala.
 *
 * Serve perche' `width × scaleX` non basta a dire «stessa misura»: Fabric
 * disegna il contorno scalato insieme all'oggetto (a meno di `strokeUniform`),
 * quindi 100×2 e 200×1 hanno lo stesso ingombro ma contorni di spessore
 * diverso — e chi guarda la differenza la vede. Senza questa misura il motore
 * avrebbe detto «uguale» a due disegni diversi.
 */
const trattoEfficace = (oggetto: Record<string, unknown>): [number, number] => {
  const spessore = numero(oggetto.strokeWidth, 0);
  if (!spessore || !oggetto.stroke) return [0, 0];
  if (oggetto.strokeUniform === true) return [spessore, spessore];
  return [
    spessore * Math.abs(numero(oggetto.scaleX, 1)),
    spessore * Math.abs(numero(oggetto.scaleY, 1)),
  ];
};

const relativo = (riquadro: Riquadro, foglio: Riquadro | null): Riquadro =>
  foglio
    ? { ...riquadro, left: riquadro.left - foglio.left, top: riquadro.top - foglio.top }
    : riquadro;

/**
 * Il foglio bianco della pagina: il rettangolo che l'editor chiama `clip`.
 *
 * Conta perche' il rendering di una pagina e' RITAGLIATO su di lui
 * (`renderPageThumbnail` passa left/top/width/height a `toDataURL`). Se i
 * riquadri delle differenze non si spostano nello stesso sistema di
 * riferimento, finiscono fuori posto — e un indicatore fuori posto e' peggio
 * di nessun indicatore, perche' indica.
 */
const foglioDi = (oggetti: Array<Record<string, unknown>>): Riquadro | null => {
  const clip = oggetti.find((o) => o?.name === "clip");
  return clip ? riquadroDi(clip) : null;
};

/** Il testo scritto dentro l'oggetto, o il nome che gli ha dato l'utente. */
const etichettaDi = (oggetto: Record<string, unknown>): string => {
  const label = typeof oggetto.label === "string" ? oggetto.label.trim() : "";
  if (label) return label.slice(0, 80);
  const testo = typeof oggetto.text === "string" ? oggetto.text.replace(/\s+/g, " ").trim() : "";
  return testo.slice(0, 80);
};

/**
 * Un nome di pagina «automatico» vale come nessun nome.
 *
 * ⚠️ La regola e' quella di `utils/pages.ts` (`isAutoPageName`), ed e'
 * RICOPIATA di proposito: importarla qui tirerebbe dentro Fabric e il
 * dizionario in un modulo che deve restare puro e leggibile dalle prove
 * unitarie. Se non fosse ricopiata, due snapshot con il nome automatico
 * salvato in due lingue diverse — «Page 1» e «Pagina 1» — comparirebbero
 * come una rinomina che nessuno ha mai fatto.
 */
const nomeAutomatico = (nome: string): boolean =>
  !nome.trim() || /^(pagina|page)\s*\d*$/i.test(nome.trim());

/** Le chiavi che descrivono DOVE e QUANTO GRANDE: non entrano nell'aspetto. */
const CHIAVI_GEOMETRIA = new Set([
  "left",
  "top",
  "width",
  "height",
  "scaleX",
  "scaleY",
  "angle",
  "flipX",
  "flipY",
  "skewX",
  "skewY",
  "originX",
  "originY",
]);

/**
 * L'impronta dell'aspetto: tutto quello che NON e' geometria e non e' testo,
 * in un ordine di chiavi stabile.
 *
 * L'ordine va imposto: `JSON.stringify` segue l'ordine di inserimento, e due
 * salvataggi dello stesso oggetto possono averlo diverso — succede appena una
 * proprieta' viene riassegnata. Confrontare due stringhe con le stesse coppie
 * in ordine diverso direbbe «modificato» su un oggetto immobile.
 */
const improntaAspetto = (oggetto: Record<string, unknown>): string => {
  const chiavi = Object.keys(oggetto)
    .filter((k) => !CHIAVI_GEOMETRIA.has(k) && k !== "text" && k !== "objectId")
    .sort();
  return JSON.stringify(chiavi.map((k) => [k, stabile(oggetto[k])]));
};

/** Ricorsione di `improntaAspetto`: ordina le chiavi a ogni livello. */
const stabile = (valore: unknown): unknown => {
  if (Array.isArray(valore)) return valore.map(stabile);
  if (valore && typeof valore === "object") {
    const record = valore as Record<string, unknown>;
    return Object.keys(record)
      .sort()
      .map((k) => [k, stabile(record[k])]);
  }
  return valore;
};

/** Che cosa e' cambiato fra due stati dello stesso oggetto. */
const differenze = (
  prima: Record<string, unknown>,
  dopo: Record<string, unknown>,
  riquadroPrima: Riquadro,
  riquadroDopo: Riquadro,
  ordineCambiato: boolean,
): DettaglioCambio[] => {
  const out: DettaglioCambio[] = [];

  // ⚠️ SI CONFRONTA LA DIFFERENZA, NON DUE ARROTONDAMENTI. Arrotondare i due
  // valori separatamente e poi sottrarli fa scattare la soglia su scarti
  // ridicoli: 100,24 e 100,26 distano due centesimi di pixel, ma arrotondati a
  // mezzo pixel diventano 100 e 100,5 — cioe' esattamente la soglia, e un
  // oggetto immobile veniva dichiarato «spostato».
  const spostato =
    Math.abs(riquadroPrima.left - riquadroDopo.left) >= EPSILON_PX ||
    Math.abs(riquadroPrima.top - riquadroDopo.top) >= EPSILON_PX;
  if (spostato) out.push("posizione");

  // La misura si confronta EFFICACE (`width * scaleX`), non grezza: l'editor
  // per la stessa dimensione visibile puo' salvare 200×1 oppure 100×2, e un
  // confronto sui campi grezzi direbbe «ridimensionato» su un oggetto identico.
  // ⚠️ Ma la stessa misura NON basta: con un contorno, 200×1 e 100×2 si vedono
  // diversi, perche' Fabric scala anche il tratto. Quindi entra nel confronto
  // anche lo spessore come si vede (`trattoEfficace`).
  const [trattoPrimaX, trattoPrimaY] = trattoEfficace(prima);
  const [trattoDopoX, trattoDopoY] = trattoEfficace(dopo);
  const misuraCambiata =
    Math.abs(riquadroPrima.width - riquadroDopo.width) >= EPSILON_PX ||
    Math.abs(riquadroPrima.height - riquadroDopo.height) >= EPSILON_PX ||
    Math.abs(trattoPrimaX - trattoDopoX) >= EPSILON_PX ||
    Math.abs(trattoPrimaY - trattoDopoY) >= EPSILON_PX;
  if (misuraCambiata) out.push("dimensione");

  const ruotato =
    Math.abs(numero(prima.angle) - numero(dopo.angle)) >= EPSILON_GRADI ||
    Boolean(prima.flipX) !== Boolean(dopo.flipX) ||
    Boolean(prima.flipY) !== Boolean(dopo.flipY) ||
    Math.abs(numero(prima.skewX) - numero(dopo.skewX)) >= EPSILON_GRADI ||
    Math.abs(numero(prima.skewY) - numero(dopo.skewY)) >= EPSILON_GRADI;
  if (ruotato) out.push("rotazione");

  const testoPrima = typeof prima.text === "string" ? prima.text : null;
  const testoDopo = typeof dopo.text === "string" ? dopo.text : null;
  if (testoPrima !== testoDopo) out.push("testo");

  if (improntaAspetto(prima) !== improntaAspetto(dopo)) out.push("aspetto");

  if (ordineCambiato) out.push("ordine");

  return out;
};

interface OggettoLetto {
  id: string;
  grezzo: Record<string, unknown>;
  riquadro: Riquadro;
}

interface PaginaLetta2 {
  oggetti: OggettoLetto[] | null;
  foglio: Riquadro | null;
  motivo: MotivoImmagini | null;
}

/**
 * Apre la tela di una pagina e prepara gli oggetti al confronto.
 *
 * Il rettangolo `clip` esce dall'elenco: e' il foglio, non un contenuto. Se
 * restasse dentro, ridimensionare la pagina comparirebbe come «un oggetto
 * modificato» accanto ai veri cambiamenti — e sarebbe l'unico che l'utente
 * non ha mai disegnato.
 */
const apriPagina = (json: string): PaginaLetta2 => {
  if (!json || !json.trim()) return { oggetti: [], foglio: null, motivo: null };

  let tela: unknown;
  try {
    tela = JSON.parse(json);
  } catch {
    return { oggetti: null, foglio: null, motivo: "json-illeggibile" };
  }

  const lista = (tela as { objects?: unknown })?.objects;
  if (!Array.isArray(lista)) return { oggetti: null, foglio: null, motivo: "json-illeggibile" };

  const tutti = lista.filter(
    (o): o is Record<string, unknown> => Boolean(o) && typeof o === "object",
  );
  const foglio = foglioDi(tutti);
  const contenuti = tutti.filter((o) => o.name !== "clip");

  if (contenuti.length > LIMITE_OGGETTI_PAGINA) {
    return { oggetti: null, foglio, motivo: "troppi-oggetti" };
  }

  const visti = new Set<string>();
  const oggetti: OggettoLetto[] = [];
  for (let i = 0; i < contenuti.length; i += 1) {
    const grezzo = contenuti[i];
    const id = typeof grezzo.objectId === "string" ? grezzo.objectId.trim() : "";
    // Senza identita' — o con un'identita' ripetuta, che e' peggio perche'
    // sembra esserci — nessun accoppiamento e' onesto: si ripiega sull'immagine.
    if (!id || visti.has(id)) return { oggetti: null, foglio, motivo: "senza-identita" };
    visti.add(id);
    oggetti.push({ id, grezzo, riquadro: relativo(riquadroDi(grezzo), foglio) });
  }

  return { oggetti, foglio, motivo: null };
};

/**
 * Le posizioni che fanno parte della sottosequenza crescente piu' lunga.
 *
 * ⚠️ SERVE A NON DIRE UNA BUGIA SU CHI HA CAMBIATO ORDINE. La prima stesura
 * confrontava l'indice assoluto dell'oggetto nelle due tele: bastava
 * aggiungere UN oggetto in cima perche' tutti quelli sotto scalassero di uno
 * e comparissero come «modificati: ordine dei livelli». Cioe' il caso piu'
 * comune di tutti — aggiungere qualcosa — avrebbe tinto di rosso l'intera
 * pagina, e un elenco che segnala tutto non segnala niente.
 *
 * L'ordine e' relativo: cambia solo per gli oggetti che si sono davvero
 * scavalcati. Quelli che stanno in questa sottosequenza hanno mantenuto le
 * posizioni reciproche; gli altri sono l'insieme minimo di chi si e' mosso.
 *
 * ⚠️ LIMITE DICHIARATO: con due soli elementi scambiati (A,B → B,A) i due
 * stati finali NON dicono chi e' stato trascinato — si sa solo che uno dei due
 * ha scavalcato l'altro, e questa funzione ne sceglie uno. E' lo stesso
 * compromesso che fa qualunque confronto fra due istantanee (git compreso):
 * l'alternativa sarebbe marcarli entrambi, cioe' rimettere il rumore che
 * questa funzione esiste per togliere.
 */
const sottosequenzaCrescente = (seq: number[]): Set<number> => {
  const coda: number[] = [];
  const padre = new Array<number>(seq.length).fill(-1);
  for (let i = 0; i < seq.length; i += 1) {
    let basso = 0;
    let alto = coda.length;
    while (basso < alto) {
      const mezzo = (basso + alto) >> 1;
      if (seq[coda[mezzo]] < seq[i]) basso = mezzo + 1;
      else alto = mezzo;
    }
    if (basso > 0) padre[i] = coda[basso - 1];
    coda[basso] = i;
  }
  const dentro = new Set<number>();
  let k = coda.length ? coda[coda.length - 1] : -1;
  while (k !== -1) {
    dentro.add(k);
    k = padre[k];
  }
  return dentro;
};

/** Confronto oggetto per oggetto di due pagine gia' aperte. */
const confrontaOggetti = (
  prima: OggettoLetto[],
  dopo: OggettoLetto[],
): { oggetti: OggettoConfronto[]; conteggi: Conteggi } => {
  const perId = new Map(prima.map((o) => [o.id, o]));
  const oggetti: OggettoConfronto[] = [];
  const conteggi = conteggiVuoti();

  // Chi c'e' da tutte e due le parti, e in che ordine reciproco stava prima.
  const sopravvissuti = dopo.filter((b) => perId.has(b.id));
  const idComuni = new Set(sopravvissuti.map((b) => b.id));
  const rangoPrima = new Map<string, number>();
  prima
    .filter((a) => idComuni.has(a.id))
    .forEach((a, i) => rangoPrima.set(a.id, i));
  const fermi = sottosequenzaCrescente(
    sopravvissuti.map((b) => rangoPrima.get(b.id) ?? 0),
  );
  const haCambiatoOrdine = new Set(
    sopravvissuti.filter((_, i) => !fermi.has(i)).map((b) => b.id),
  );

  for (const b of dopo) {
    const a = perId.get(b.id);
    if (!a) {
      oggetti.push({
        chiave: b.id,
        tipo: String(b.grezzo.type ?? "unknown"),
        etichetta: etichettaDi(b.grezzo),
        esito: "aggiunto",
        dettagli: [],
        prima: null,
        dopo: b.riquadro,
      });
      conteggi.aggiunti += 1;
      continue;
    }
    perId.delete(b.id);

    const dettagli = differenze(
      a.grezzo,
      b.grezzo,
      a.riquadro,
      b.riquadro,
      haCambiatoOrdine.has(b.id),
    );
    // «Spostato» e' il caso puro: e' cambiata solo la posizione. Appena cambia
    // altro la parola giusta e' «modificato» — chi legge deve poter fidarsi
    // che «spostato» voglia dire davvero «e' la stessa cosa, altrove».
    const esito: EsitoOggetto =
      dettagli.length === 0
        ? "uguale"
        : dettagli.length === 1 && dettagli[0] === "posizione"
          ? "spostato"
          : "modificato";

    oggetti.push({
      chiave: b.id,
      tipo: String(b.grezzo.type ?? "unknown"),
      etichetta: etichettaDi(b.grezzo) || etichettaDi(a.grezzo),
      esito,
      dettagli,
      prima: a.riquadro,
      dopo: b.riquadro,
    });
    if (esito === "uguale") conteggi.uguali += 1;
    else if (esito === "spostato") conteggi.spostati += 1;
    else conteggi.modificati += 1;
  }

  // Quello che resta nella mappa non e' stato ritrovato: e' sparito.
  for (const a of prima) {
    if (!perId.has(a.id)) continue;
    oggetti.push({
      chiave: a.id,
      tipo: String(a.grezzo.type ?? "unknown"),
      etichetta: etichettaDi(a.grezzo),
      esito: "rimosso",
      dettagli: [],
      prima: a.riquadro,
      dopo: null,
    });
    conteggi.rimossi += 1;
  }

  return { oggetti, conteggi };
};

interface Coppia {
  a: { pagina: PaginaLetta; indice: number } | null;
  b: { pagina: PaginaLetta; indice: number } | null;
}

/**
 * Accoppia le pagine dei due documenti.
 *
 * Per **identita'** quando le due buste condividono almeno un id di pagina:
 * e' il caso normale, e regge anche se nel frattempo le pagine sono state
 * riordinate, aggiunte o tolte in mezzo. Per **posizione** quando non c'e'
 * nessun id in comune — due documenti di formato vecchio, o due progetti che
 * non si sono mai parlati: li' l'unica cosa vera e' «la prima con la prima».
 *
 * L'ordine di uscita segue il documento NUOVO, che e' quello che l'utente ha
 * davanti; le pagine sparite si infilano dove stavano, non in fondo, perche'
 * «la pagina 2 e' stata tolta» si capisce solo se la si vede fra la 1 e la 3.
 */
const accoppiaPagine = (a: PaginaLetta[], b: PaginaLetta[]): Coppia[] => {
  const idA = new Set(a.map((p) => p.id).filter((id): id is string => Boolean(id)));
  const comuni = b.some((p) => p.id && idA.has(p.id));

  if (!comuni) {
    const n = Math.max(a.length, b.length);
    const out: Coppia[] = [];
    for (let i = 0; i < n; i += 1) {
      out.push({
        a: i < a.length ? { pagina: a[i], indice: i } : null,
        b: i < b.length ? { pagina: b[i], indice: i } : null,
      });
    }
    return out;
  }

  const restanti = new Map<string, { pagina: PaginaLetta; indice: number }>();
  a.forEach((pagina, indice) => {
    if (pagina.id) restanti.set(pagina.id, { pagina, indice });
  });

  // Per ogni pagina sparita, l'ancora e' l'ultima pagina sopravvissuta che la
  // precedeva: e' li' che va rimessa quando si ricompone l'elenco.
  const abbinate = b.map((pagina, indice) => ({
    pagina,
    indice,
    vecchia: pagina.id ? (restanti.get(pagina.id) ?? null) : null,
  }));
  const posizioneInB = new Map<number, number>();
  abbinate.forEach((x, i) => {
    if (x.vecchia) posizioneInB.set(x.vecchia.indice, i);
  });

  const sparite: Array<{ ancora: number; pagina: PaginaLetta; indice: number }> = [];
  let ancora = -1;
  a.forEach((pagina, indice) => {
    const dove = posizioneInB.get(indice);
    if (dove !== undefined) {
      ancora = dove;
      return;
    }
    sparite.push({ ancora, pagina, indice });
  });

  const out: Coppia[] = [];
  const versa = (k: number) => {
    for (const s of sparite) {
      if (s.ancora === k) out.push({ a: { pagina: s.pagina, indice: s.indice }, b: null });
    }
  };
  versa(-1);
  abbinate.forEach((x, i) => {
    out.push({
      a: x.vecchia,
      b: { pagina: x.pagina, indice: x.indice },
    });
    versa(i);
  });
  return out;
};

const stessaMisura = (a: Riquadro | null, b: Riquadro | null): boolean => {
  if (!a || !b) return true;
  return (
    Math.abs(a.width - b.width) < EPSILON_PX && Math.abs(a.height - b.height) < EPSILON_PX
  );
};

/**
 * Il confronto vero e proprio.
 *
 * Prende i due documenti come stringhe — cioe' esattamente il contenuto della
 * colonna `project_version.json` — e non tocca nient'altro. Non ha effetti,
 * non scrive, non chiama nessuno: due stringhe entrano, un oggetto nuovo esce.
 * E' quello che rende vera la promessa «guardare non cambia il progetto».
 */
export function confrontaVersioni(
  jsonPrima: string | null | undefined,
  jsonDopo: string | null | undefined,
): ConfrontoVersioni {
  const tutteA = leggiDocumento(jsonPrima);
  const tutteB = leggiDocumento(jsonDopo);
  const pagineTroncate = tutteA.length > LIMITE_PAGINE || tutteB.length > LIMITE_PAGINE;
  const a = tutteA.slice(0, LIMITE_PAGINE);
  const b = tutteB.slice(0, LIMITE_PAGINE);

  const pagine: ConfrontoPagina[] = [];
  let totali = conteggiVuoti();

  const coppie = accoppiaPagine(a, b);

  // ── ⚠️ ANCHE L'ORDINE DELLE PAGINE E' UNA DIFFERENZA ────────────────────────
  // Accoppiando per identita', due pagine scambiate di posto risultano
  // entrambe «confrontata» con zero oggetti cambiati — cioe' il confronto
  // avrebbe risposto «queste due versioni sono identiche» a un documento in
  // cui la copertina e' finita in fondo. Si guarda con lo stesso metro degli
  // oggetti: conta l'ordine RELATIVO, cosi' inserire una pagina in mezzo non
  // dichiara spostate tutte quelle sotto.
  const sopravvissute = coppie.filter((c) => c.a && c.b);
  const spostate = new Set<number>();
  {
    const fermi = sottosequenzaCrescente(sopravvissute.map((c) => c.a?.indice ?? 0));
    sopravvissute.forEach((c, i) => {
      if (!fermi.has(i) && c.a) spostate.add(c.a.indice);
    });
  }

  coppie.forEach((coppia, posizione) => {
    const letturaA = coppia.a ? apriPagina(coppia.a.pagina.json) : null;
    const letturaB = coppia.b ? apriPagina(coppia.b.pagina.json) : null;

    const stato: StatoPagina = !coppia.a ? "aggiunta" : !coppia.b ? "rimossa" : "confrontata";

    // Il motivo del ripiego e' quello del lato che ce l'ha: se entrambi ce
    // l'hanno vince il primo, perche' e' quello che si legge per primo.
    const motivo = letturaA?.motivo ?? letturaB?.motivo ?? null;
    const perOggetti =
      stato === "confrontata" && !motivo && Boolean(letturaA?.oggetti) && Boolean(letturaB?.oggetti);

    // ── ⚠️ UNA PAGINA INTERA CONTA PER QUELLO CHE PORTA DENTRO ────────────────
    // Le pagine aggiunte e rimosse non passano dal confronto per oggetti, e
    // quindi non contavano niente: la testata diceva «Aggiunti 0» mentre poco
    // sotto c'era scritto «Pagina aggiunta» su una pagina da quaranta oggetti.
    // Due numeri veri che insieme raccontano una cosa falsa.
    // Solo i CONTEGGI, non l'elenco: la pagina intera e' nuova (o sparita), e
    // il disegno la mostra gia' per intero. Un elenco di quaranta righe tutte
    // uguali non aggiunge niente a quello che si vede.
    const tuttaLaPagina = (letti: OggettoLetto[], esito: "aggiunto" | "rimosso"): Conteggi => {
      const conteggi = conteggiVuoti();
      if (esito === "aggiunto") conteggi.aggiunti = letti.length;
      else conteggi.rimossi = letti.length;
      return conteggi;
    };

    const { oggetti, conteggi } =
      perOggetti && letturaA?.oggetti && letturaB?.oggetti
        ? confrontaOggetti(letturaA.oggetti, letturaB.oggetti)
        : {
            oggetti: [] as OggettoConfronto[],
            conteggi:
              stato === "aggiunta" && letturaB?.oggetti
                ? tuttaLaPagina(letturaB.oggetti, "aggiunto")
                : stato === "rimossa" && letturaA?.oggetti
                  ? tuttaLaPagina(letturaA.oggetti, "rimosso")
                  : conteggiVuoti(),
          };

    totali = somma(totali, conteggi);

    pagine.push({
      chiave: coppia.b?.pagina.id ?? coppia.a?.pagina.id ?? `pos-${posizione}`,
      stato,
      nomePrima: coppia.a ? coppia.a.pagina.nome : null,
      nomeDopo: coppia.b ? coppia.b.pagina.nome : null,
      indicePrima: coppia.a ? coppia.a.indice : null,
      indiceDopo: coppia.b ? coppia.b.indice : null,
      jsonPrima: coppia.a ? coppia.a.pagina.json : null,
      jsonDopo: coppia.b ? coppia.b.pagina.json : null,
      foglioPrima: letturaA?.foglio ?? null,
      foglioDopo: letturaB?.foglio ?? null,
      perOggetti,
      motivo: perOggetti ? null : stato === "confrontata" ? (motivo ?? "json-illeggibile") : null,
      oggetti,
      conteggi,
      misuraCambiata:
        stato === "confrontata" && !stessaMisura(letturaA?.foglio ?? null, letturaB?.foglio ?? null),
      // Rinominare una pagina non muove un solo oggetto: se non lo guardasse
      // nessuno, «Copertina» diventata «Retro» passerebbe per nessuna
      // differenza.
      nomeCambiato:
        stato === "confrontata" &&
        !(
          nomeAutomatico(coppia.a?.pagina.nome ?? "") &&
          nomeAutomatico(coppia.b?.pagina.nome ?? "")
        ) &&
        (coppia.a?.pagina.nome ?? "").trim() !== (coppia.b?.pagina.nome ?? "").trim(),
      spostata: stato === "confrontata" && spostate.has(coppia.a?.indice ?? -1),
    });
  });

  const cambiPagina = pagine.some(
    (p) =>
      p.stato !== "confrontata" ||
      p.misuraCambiata ||
      p.nomeCambiato ||
      p.spostata ||
      !p.perOggetti,
  );
  const cambiOggetto =
    totali.aggiunti + totali.rimossi + totali.spostati + totali.modificati > 0;

  return {
    pagine,
    conteggi: totali,
    pagineTroncate,
    // ⚠️ Se si e' tagliato, «identiche» sarebbe una promessa su pagine che
    // nessuno ha guardato. Il troncamento e l'avviso «sono identiche» non
    // possono stare sullo stesso schermo: uno dei due sta mentendo.
    identiche: !cambiPagina && !cambiOggetto && !pagineTroncate,
  };
}
