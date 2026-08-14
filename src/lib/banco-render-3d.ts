// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO DI PROVA DEL PRESET «RENDER 3D» (voce 110) — i dati e gli assi.
//
// ── PERCHÉ ESISTE ────────────────────────────────────────────────────────────
// La generazione non è riproducibile: lo stesso testo può dare due immagini
// diverse, e «mi sembra peggiorato» non è una misura. Quando cambia il modello,
// il fornitore, i passi o il suggerimento di stile, l'unico modo onesto di
// accorgersi di un peggioramento è avere **le stesse scene di prima**, **gli
// stessi semi di prima** e **gli stessi criteri di prima**.
//
// Questo file è quella parte fissa. Non genera niente e non parla con nessuno:
// scene, criteri, lingue, semi, le differenze dichiarate con la produzione, e
// l'impronta degli **assi** di una corsa. La proposta in prova sta in
// `banco-render-3d-proposta.ts`, le regole di esito e verdetto in
// `banco-render-3d-esito.ts`, chi genera in `scripts/banco-render-3d.ts`.
//
// ── CHE COS'È UN «ASSE» ─────────────────────────────────────────────────────
// Una corsa attraversa scene × lingue × semi × varianti, e giudica ognuna su
// criteri fissi, con una ricetta (modello, passi, Space) e una versione del
// banco. Tutte queste cose insieme sono gli **assi**: due corse sono
// confrontabili **solo** se hanno gli stessi assi, e `improntaAssi()` è il
// numero che lo dice. Cambiare un'insidia, la domanda di un criterio, un seme o
// il testo di una variante cambia l'impronta — e il confronto si rifiuta invece
// di dire «peggiorato» per una ragione che non è il preset.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ `node:crypto` rende questo modulo un modulo di Node: lo importano solo il
// banco, i suoi script e le sue prove — mai una pagina. È il prezzo di
// un'impronta che non si può far collidere a mano.
import { createHash } from "node:crypto";

import { canGenerate, promptAdvice, ratioSize, type ImageRatioId } from "@/lib/image-prompt";
import { STRADA_BANCO, ricettaInRiga } from "@/lib/banco-render-3d-strada";
import { VARIANTI, type VarianteBanco } from "@/lib/banco-render-3d-proposta";
import { ISOLAMENTO, validaIsolamento } from "@/lib/banco-render-3d-strada";

/**
 * Versione **semantica** del banco, e sale sul serio.
 *
 * `major` quando cambiano le scene o i criteri (le corse vecchie diventano
 * inconfrontabili), `minor` quando si aggiunge qualcosa senza toccare
 * l'esistente, `patch` per un refuso. Entra nell'impronta: alzarla è un modo
 * esplicito di dire «da qui in poi si riparte».
 */
export const BANCO_VERSIONE = "1.0.0";

export type CategoriaBanco =
  | "oggetto"
  | "personaggio"
  | "prodotto"
  | "interno"
  | "esterno";

/**
 * Le lingue del banco.
 *
 * ⚠️ **L'italiano è la lingua obbligatoria della voce 110**: è quello che
 * scrivono le persone, ed è il caso che il preset deve reggere. L'inglese è una
 * **diagnosi facoltativa** e serve a una domanda diversa — «la scena è venuta
 * male perché il preset è debole, o perché l'italiano non è stato capito?» —
 * che è la voce **107**, non questa. Tenerle separate evita di attribuire al
 * preset un difetto di traduzione.
 */
export type LinguaBanco = "it" | "en";
export const LINGUA_OBBLIGATORIA: LinguaBanco = "it";
export const LINGUE_POSSIBILI: readonly LinguaBanco[] = ["it", "en"];

/**
 * I semi. Dichiarati, non pescati.
 *
 * ⚠️ Un seme solo è **un tiro solo**: su un generatore stocastico basta un
 * sorteggio fortunato o sfortunato per far sembrare un preset migliore o
 * peggiore di quello che è. Il pilota ne usa uno per costare poco; la corsa
 * vera ne usa tre, e il giudizio si legge come «due immagini su tre reggono»
 * invece che come un sì o un no.
 */
export const SEMI_BANCO: readonly number[] = [110_001, 110_002, 110_003];
export const SEMI_PILOTA: readonly number[] = [110_001];

export interface ScenaBanco {
  /** Identificativo stabile: finisce nei nomi dei file e nei confronti. */
  readonly id: string;
  readonly categoria: CategoriaBanco;
  /**
   * La stessa scena nelle due lingue.
   *
   * ⚠️ Non è una traduzione di comodo: è **l'asse che separa due difetti**. Se
   * l'inglese regge e l'italiano no, il preset non c'entra — è la voce 107.
   */
  readonly testo: { readonly it: string; readonly en: string };
  /** La proporzione con cui va generata: il banco copre più di un preset. */
  readonly ratio: ImageRatioId;
  /**
   * Le cose che **devono esserci** nell'immagine.
   *
   * Servono al criterio «fedeltà»: senza, il giudizio diventa «mi piace / non
   * mi piace». Con, la domanda è chiusa — o il coperchio staccato c'è, o non
   * c'è, e due persone diverse rispondono la stessa cosa.
   */
  readonly ancore: readonly string[];
  /** Che cosa questa scena mette alla prova: si legge prima di guardare. */
  readonly insidia: string;
}

export const SCENE_RENDER_3D: readonly ScenaBanco[] = [
  // ── OGGETTI ───────────────────────────────────────────────────────────────
  {
    id: "oggetto-teiera",
    categoria: "oggetto",
    testo: {
      it: "una teiera di ceramica smaltata blu su un tavolo di legno chiaro, con il coperchio appoggiato accanto",
      en: "a blue glazed ceramic teapot on a light wooden table, with its lid resting beside it",
    },
    ratio: "quadrato",
    ancore: ["la teiera con beccuccio e manico", "il coperchio staccato, accanto", "il tavolo di legno chiaro"],
    insidia:
      "il coperchio separato dalla teiera: un render sbrigativo lo rifonde sopra, e la fedeltà cade senza che l'immagine sembri brutta",
  },
  {
    id: "oggetto-bicicletta",
    categoria: "oggetto",
    testo: {
      it: "una bicicletta da città appoggiata a un muro di mattoni, con cestino di vimini davanti",
      en: "a city bicycle leaning against a brick wall, with a wicker basket on the front",
    },
    ratio: "orizzontale",
    ancore: ["due ruote intere", "il cestino di vimini davanti", "il muro di mattoni"],
    insidia:
      "raggi, catena e i due triangoli del telaio: la geometria ripetuta è il punto in cui i modelli veloci inventano pezzi",
  },

  // ── PERSONAGGI ────────────────────────────────────────────────────────────
  {
    id: "personaggio-astronauta",
    categoria: "personaggio",
    testo: {
      it: "un astronauta seduto su una roccia che tiene il casco appoggiato sulle ginocchia",
      en: "an astronaut sitting on a rock, holding the helmet resting on their knees",
    },
    ratio: "ritratto",
    ancore: ["la figura seduta", "il casco tenuto in mano, non in testa", "la roccia"],
    insidia:
      "le mani che tengono un oggetto: è il punto debole dichiarato del modello nei limiti che scriviamo in pagina",
  },
  {
    id: "personaggio-cuoca",
    categoria: "personaggio",
    testo: {
      it: "una cuoca anziana con il grembiule che impasta il pane su un tavolo infarinato",
      en: "an elderly cook wearing an apron, kneading bread dough on a floured table",
    },
    ratio: "verticale",
    ancore: ["il grembiule", "le due mani sull'impasto", "la farina sul tavolo"],
    insidia:
      "l'età dichiarata e due mani in azione insieme: proporzioni del viso e numero delle dita",
  },

  // ── PRODOTTI ──────────────────────────────────────────────────────────────
  {
    id: "prodotto-cuffie",
    categoria: "prodotto",
    testo: {
      it: "un paio di cuffie over-ear nere su un piano grigio, viste di tre quarti",
      en: "a pair of black over-ear headphones on a grey surface, seen from a three-quarter angle",
    },
    ratio: "quadrato",
    ancore: ["i due padiglioni", "l'archetto che li unisce", "il piano grigio"],
    insidia:
      "simmetria e materiali opachi visti di tre quarti: un prodotto storto o lucido dove non deve non si vende",
  },
  {
    id: "prodotto-flacone",
    categoria: "prodotto",
    testo: {
      it: "un flacone di vetro ambrato con contagocce, senza etichetta, su un piano di marmo bianco",
      en: "an amber glass dropper bottle without a label, on a white marble surface",
    },
    ratio: "ritratto",
    ancore: ["il vetro ambrato trasparente", "il contagocce", "il marmo bianco"],
    insidia:
      "vetro e trasparenza: rifrazione, riflessi e ombra portata sono la prova vera dei materiali. «Senza etichetta» toglie di mezzo le scritte, che sbaglierebbe comunque",
  },

  // ── INTERNI ───────────────────────────────────────────────────────────────
  {
    id: "interno-soggiorno",
    categoria: "interno",
    testo: {
      it: "un soggiorno scandinavo con divano grigio, tappeto chiaro e una grande finestra sulla sinistra",
      en: "a scandinavian living room with a grey sofa, a light rug and a large window on the left",
    },
    ratio: "orizzontale",
    ancore: ["il divano", "il tappeto", "la finestra a sinistra"],
    insidia:
      "la finestra dichiarata a sinistra: le ombre devono cadere verso destra, ed è un controllo della luce che si fa a occhio in un secondo",
  },
  {
    id: "interno-officina",
    categoria: "interno",
    testo: {
      it: "l'interno di un'officina di liuteria con attrezzi appesi alla parete e un violino sul banco da lavoro",
      en: "the interior of a violin maker's workshop, with tools hanging on the wall and a violin on the workbench",
    },
    ratio: "cartolina",
    ancore: ["gli attrezzi appesi", "il violino", "il banco da lavoro"],
    insidia:
      "molti oggetti piccoli insieme: è dove la geometria si sfalda e nascono attrezzi che non esistono",
  },

  // ── ESTERNI ───────────────────────────────────────────────────────────────
  {
    id: "esterno-faro",
    categoria: "esterno",
    testo: {
      it: "un faro bianco e rosso su una scogliera al tramonto, con il mare mosso sotto",
      en: "a white and red lighthouse on a cliff at sunset, with rough sea below",
    },
    ratio: "verticale",
    ancore: ["il faro a fasce bianche e rosse", "la scogliera", "il mare mosso"],
    insidia:
      "⚠️ la scena porta una luce **scelta da chi scrive** (il tramonto): serve a verificare che il suggerimento non gliene metta un'altra sopra. È il caso su cui la variante proposta si gioca la ragione di esistere",
  },
  {
    id: "esterno-mercato",
    categoria: "esterno",
    testo: {
      it: "un mercato di strada al mattino presto con bancarelle di frutta e foschia leggera",
      en: "an early morning street market with fruit stalls and light mist",
    },
    ratio: "orizzontale",
    ancore: ["le bancarelle", "la frutta", "la foschia"],
    insidia:
      "profondità vera: le bancarelle in fondo devono allontanarsi e perdersi nella foschia, non restare incollate al primo piano",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// I CRITERI — espliciti, e con scritto CHI giudica.
//
// ⚠️ La colonna che conta è `giudice`. Sei di questi criteri li giudica una
// persona guardando l'immagine: non esiste, oggi, in questo progetto, un
// giudizio visivo automatico, e fingere che esista sarebbe il difetto peggiore
// di questa voce — un bollino verde prodotto da nessuno. Uno solo lo misura la
// macchina, ed è quello delle **misure** dell'immagine, perché lì c'è un numero:
// `confrontaMisure()` — la stessa funzione della rotta — confronta i pixel
// chiesti con quelli letti sui byte ricevuti, e distingue i due modi di
// sbagliare (`forma-diversa` e `taglia-diversa`). Non è il rapporto: la sola
// forma accetterebbe la metà esatta di un'immagine.
// ─────────────────────────────────────────────────────────────────────────────

export interface CriterioBanco {
  readonly id: string;
  readonly titolo: string;
  /** La domanda a cui si risponde sì o no. Mai «com'è?». */
  readonly domanda: string;
  /** Dove si guarda per rispondere: serve perché due persone rispondano uguale. */
  readonly comeSiGuarda: string;
  readonly giudice: "persona" | "macchina";
}

export const CRITERI_RENDER_3D: readonly CriterioBanco[] = [
  {
    id: "geometria",
    titolo: "Geometria",
    domanda: "Le forme reggono, senza pezzi fusi, doppi o impossibili?",
    comeSiGuarda:
      "Si seguono i bordi degli oggetti fino in fondo: manici, gambe, raggi, spigoli. Un pezzo che entra dentro un altro senza motivo è un no.",
    giudice: "persona",
  },
  {
    id: "materiali",
    titolo: "Materiali",
    domanda:
      "I materiali si riconoscono al tatto con gli occhi (ceramica, vetro, metallo, tessuto, legno)?",
    comeSiGuarda:
      "Si guardano riflessi e ruvidità: il vetro deve lasciar passare la luce, il tessuto no, il metallo deve riflettere l'intorno. Tutto uguale e plasticoso è un no.",
    giudice: "persona",
  },
  {
    id: "luce",
    titolo: "Luce",
    domanda:
      "La luce è coerente e viene da dove il testo dice (o da un posto solo, se il testo non lo dice)?",
    comeSiGuarda:
      "Si guardano le ombre portate: devono cadere tutte dalla stessa parte e appoggiare gli oggetti al piano. Ombre in due direzioni sono un no.",
    giudice: "persona",
  },
  {
    id: "profondita",
    titolo: "Profondità",
    domanda: "Si distinguono primo piano, mezzo e fondo?",
    comeSiGuarda:
      "Si copre metà immagine con la mano: quello che resta deve continuare ad allontanarsi. Un'immagine piatta come un adesivo è un no.",
    giudice: "persona",
  },
  {
    id: "fedelta",
    titolo: "Fedeltà al soggetto",
    domanda: "Ci sono TUTTE le ancore della scena, come le ha chieste il testo?",
    comeSiGuarda:
      "Si spuntano una per una le ancore scritte nella scena. Una sola mancante è un no: la fedeltà non si media.",
    giudice: "persona",
  },
  {
    id: "proporzioni-soggetto",
    titolo: "Proporzioni del soggetto",
    domanda:
      "Le parti stanno fra loro nella misura giusta (testa e corpo, manico e teiera, ruote e telaio)?",
    comeSiGuarda:
      "Si confronta mentalmente con l'oggetto vero. Non serve un metro: le sproporzioni vere si vedono da lontano.",
    giudice: "persona",
  },
  {
    id: "misure-immagine",
    titolo: "Misure dell'immagine",
    domanda: "Il file ricevuto ha ESATTAMENTE i pixel che erano stati chiesti?",
    comeSiGuarda:
      "Non si guarda: si misura. `confrontaMisure()` — la stessa funzione della rotta — legge i byte e risponde `esatta`, `forma-diversa` o `taglia-diversa`. La sola forma non basta: 592 × 448 al posto di 1184 × 896 ha rapporto identico e metà dei pixel.",
    giudice: "macchina",
  },
];

/** I criteri che deve compilare una persona: sono quelli che costano tempo. */
export const CRITERI_UMANI = CRITERI_RENDER_3D.filter((c) => c.giudice === "persona");

// ─────────────────────────────────────────────────────────────────────────────
// CHE COS'È QUESTO BANCO RISPETTO ALLA PRODUZIONE — dichiarato, non insinuato.
//
// ⚠️ Il banco **non è** la rotta `/api/ai/generate-image`. Condivide la ricetta
// (`lib/ricetta-immagini.ts`: stesso modello, stessi passi, stesso Space) e
// costruisce il prompt della variante `base` con la **vera** `buildImagePrompt`.
// Tutto il resto è diverso, e l'elenco qui sotto esiste perché nessuno debba
// dedurlo: è una **variante seeded**, cioè la stessa ricetta resa ripetibile.
// ─────────────────────────────────────────────────────────────────────────────

export const NATURA_BANCO = "variante-seeded" as const;

export interface DifferenzaDichiarata {
  readonly cosa: string;
  readonly perche: string;
}

export const DIFFERENZE_CON_LA_PRODUZIONE: readonly DifferenzaDichiarata[] = [
  {
    cosa: "Il banco manda un seme; la rotta no.",
    perche:
      "Senza seme due corse non sono confrontabili e ogni differenza potrebbe essere il caso. È la differenza che dà il nome alla natura del banco.",
  },
  {
    cosa: "Il banco chiama una strada sola alla volta e la scrive nel manifesto; la rotta prova il fornitore ufficiale e ripiega sullo Space.",
    perche:
      "Il ripiego è una seconda generazione, cioè un secondo costo e un secondo motore: mescolare le due strade dentro la stessa corsa renderebbe illeggibile il confronto.",
  },
  {
    cosa: "Il banco non applica limiti a raffica, quota per piano, interruttore AI.",
    perche:
      "Sono protezioni sul consumo delle persone, non sulla qualità dell'immagine: qui aggiungerebbero soltanto rumore.",
  },
  {
    cosa: "Il banco non conserva le immagini nello spazio del Pro e non consegna un `data:` URL.",
    perche:
      "La consegna è già provata dalle unitarie di `consegna-immagine`; qui servono i byte e le misure, non il percorso di prodotto.",
  },
  {
    cosa: "Il banco misura e registra le misure ricevute — forma e taglia — ma non risponde 422: annota e va avanti.",
    perche:
      "La rotta deve rifiutare; il banco deve **contare** quante volte succede, e con quale dei due difetti, altrimenti l'unico numero automatico che abbiamo sparirebbe dal conto.",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// GLI ASSI DI UNA CORSA E LA LORO IMPRONTA.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Da dove vengono i byte di una corsa.
 *
 * ⚠️ Fa parte degli **assi**, non del contorno. Due corse fatte con lo stesso
 * banco ma una sullo Space e una sul fornitore, o con due revisioni diverse del
 * modello, non sono confrontabili: la differenza che si vedrebbe è del motore,
 * non del preset. Prima questa roba stava nel manifesto come informazione e il
 * confronto non la guardava — cioè era scritta e inutile.
 */
export interface ProvenienzaCorsa {
  /** Una sola per corsa: niente ripieghi che mescolano motori. */
  readonly strada: "spazio" | "fornitore";
  readonly provider: string;
  /** La revisione del repository del modello, quando si riesce a leggerla. */
  readonly modelloSha: string | null;
  /** La revisione dello Space: cambia quando cambia il codice che genera. */
  readonly spazioSha: string | null;
}

/**
 * La provenienza con cui è calcolata `IMPRONTA_PILOTA`.
 *
 * Le due revisioni sono `null` perché si leggono dalla rete: una corsa vera ha
 * un'impronta **diversa** da quella fissata qui, ed è giusto così — quella
 * fissata serve a dire «le scene e i criteri non sono cambiati», non «questa
 * corsa è confrontabile con quella».
 */
export const PROVENIENZA_RIFERIMENTO: ProvenienzaCorsa = {
  strada: "spazio",
  // ⚠️ L'identità viene dal contratto canonico, non da una stringa nostra: se
  // cambia lì, cambia l'impronta degli assi e due corse smettono — giustamente
  // — di essere confrontabili.
  provider: STRADA_BANCO.provider,
  modelloSha: null,
  spazioSha: null,
};

export interface AssiCorsa {
  readonly versione: string;
  readonly ricetta: string;
  readonly provenienza: ProvenienzaCorsa;
  readonly lingue: readonly LinguaBanco[];
  readonly semi: readonly number[];
  readonly varianti: readonly VarianteBanco[];
  readonly scene: readonly ScenaBanco[];
  readonly criteri: readonly CriterioBanco[];
}

/** Gli assi di una corsa, dai pochi parametri che si scelgono da riga di comando. */
export const assiCorsa = (scelte: {
  readonly lingue?: readonly LinguaBanco[];
  readonly semi?: readonly number[];
  readonly varianti?: readonly VarianteBanco[];
  readonly scene?: readonly ScenaBanco[];
  readonly criteri?: readonly CriterioBanco[];
  readonly provenienza?: ProvenienzaCorsa;
}): AssiCorsa => ({
  versione: BANCO_VERSIONE,
  ricetta: ricettaInRiga(),
  provenienza: scelte.provenienza ?? PROVENIENZA_RIFERIMENTO,
  lingue: scelte.lingue ?? [LINGUA_OBBLIGATORIA],
  semi: scelte.semi ?? SEMI_PILOTA,
  varianti: scelte.varianti ?? VARIANTI,
  scene: scelte.scene ?? SCENE_RENDER_3D,
  criteri: scelte.criteri ?? CRITERI_RENDER_3D,
});

/**
 * L'impronta di un testo: **SHA-256**, esadecimale intero.
 *
 * ⚠️ Prima era un FNV-1a a 32 bit scritto a mano. Trentadue bit vogliono dire
 * che due contenuti diversi collidono per caso una volta su quattro miliardi —
 * un numero che sembra grande finché non si ricorda a che cosa serve questa
 * impronta: **impedire di confrontare due corse diverse**. Una collisione lì
 * non produce un errore, produce un confronto che sembra legittimo. E per una
 * cosa scritta a mano c'è anche il caso peggiore: qualcuno che cerca la
 * collisione. SHA-256 costa niente e toglie la domanda.
 */
export const impronta = (testo: string): string =>
  createHash("sha256").update(testo, "utf8").digest("hex");

/**
 * La forma canonica degli assi: **tutto** ciò che, cambiando, rende due corse
 * inconfrontabili.
 *
 * È una struttura ordinata serializzata in JSON, non una stringa incollata a
 * mano: l'ordine dei campi è quello scritto qui, e niente dipende dall'ordine
 * con cui un oggetto è stato costruito altrove.
 *
 * ⚠️ Dentro ci sono anche l'insidia di ogni scena, **titolo e come-si-guarda**
 * di ogni criterio, e il testo esatto di ogni variante. Il titolo e il
 * come-si-guarda non sono decorazione: sono quello che una persona legge prima
 * di rispondere sì o no. Se cambiano, cambia il giudizio — e due corse giudicate
 * con istruzioni diverse non si confrontano.
 */
const canonicoAssi = (assi: AssiCorsa): string =>
  JSON.stringify([
    "banco-render-3d",
    assi.versione,
    assi.ricetta,
    [
      assi.provenienza.strada,
      assi.provenienza.provider,
      assi.provenienza.modelloSha,
      assi.provenienza.spazioSha,
    ],
    [...assi.lingue],
    [...assi.semi],
    assi.varianti.map((v) => [v.id, v.testo]),
    assi.scene.map((s) => [
      s.id,
      s.categoria,
      s.ratio,
      s.testo.it,
      s.testo.en,
      s.insidia,
      [...s.ancore],
    ]),
    assi.criteri.map((c) => [c.id, c.titolo, c.domanda, c.comeSiGuarda, c.giudice]),
  ]);

export const improntaAssi = (assi: AssiCorsa): string => impronta(canonicoAssi(assi));

/**
 * L'impronta degli assi della corsa **pilota** (italiano, un seme, due varianti,
 * provenienza di riferimento).
 *
 * ⚠️ Non è decorazione: le prove la confrontano con quella calcolata. Cambiare
 * una scena, un criterio, un seme, la ricetta o il testo di una variante senza
 * toccare questa riga **rende rossa la prova**, ed è voluto — da quel momento le
 * corse vecchie non sono più confrontabili con le nuove, e chi lo fa deve dirlo.
 */
export const IMPRONTA_PILOTA =
  "63b8205f0d8582653dcd02ab00d01ea562d263688501989a7e84269a00d471d5";

/**
 * Il nome di una cartella di corsa: fino ai **millisecondi**.
 *
 * ⚠️ Prima era `2026-08-14-01-23`, cioè al minuto: due corse lanciate nello
 * stesso minuto — che è esattamente quello che succede quando si prova qualcosa
 * — sarebbero finite nella stessa cartella, la seconda sopra la prima. Non è un
 * dettaglio estetico: la prima corsa spariva, e con lei il verdetto già
 * compilato.
 */
export const nomeCartella = (iso: string): string =>
  iso.replace("T", "-").replace(/:/g, "-").replace(".", "-").replace("Z", "");

// ─────────────────────────────────────────────────────────────────────────────
// LE CONTROPROVE — funzioni che sanno dire di NO.
//
// ⚠️ Ognuna di queste è messa alla prova con una copia **guasta** in
// `tests/render-3d-qualita.test.ts`: una guardia che non ha mai rifiutato
// niente non è una guardia, è una decorazione. Su questo progetto è già
// costato una sonda che rispondeva «assente» a tutto.
// ─────────────────────────────────────────────────────────────────────────────

export const validaScene = (scene: readonly ScenaBanco[]): string[] => {
  const errori: string[] = [];
  const visti = new Set<string>();
  const perCategoria = new Map<string, number>();

  for (const scena of scene) {
    if (visti.has(scena.id)) errori.push(`${scena.id}: identificativo ripetuto`);
    visti.add(scena.id);
    perCategoria.set(scena.categoria, (perCategoria.get(scena.categoria) ?? 0) + 1);

    // ⚠️ `ratioSize` NON solleva su un id sbagliato: torna il quadrato. Un
    // refuso diventerebbe silenziosamente «quadrato», e il banco proverebbe una
    // proporzione diversa da quella scritta nella scheda.
    if (ratioSize(scena.ratio).id !== scena.ratio) {
      errori.push(`${scena.id}: la proporzione «${scena.ratio}» non esiste`);
    }

    for (const lingua of LINGUE_POSSIBILI) {
      const testo = scena.testo[lingua];
      if (!testo || testo.trim().length < 10) {
        errori.push(`${scena.id}: manca il testo in ${lingua}`);
        continue;
      }
      if (!canGenerate(testo)) errori.push(`${scena.id}/${lingua}: testo troppo corto`);
      // Se una scena facesse scattare i consigli che diamo alle persone, il
      // risultato deludente sarebbe **colpa nostra**, non del preset.
      const consigli = promptAdvice(testo);
      if (consigli.length) {
        errori.push(`${scena.id}/${lingua}: il banco si dà da solo un consiglio (${consigli[0]})`);
      }
    }
    if (scena.testo.it.trim() === scena.testo.en.trim()) {
      errori.push(`${scena.id}: italiano e inglese sono lo stesso testo`);
    }

    if (scena.ancore.length < 2) errori.push(`${scena.id}: servono almeno due ancore`);
    for (const ancora of scena.ancore) {
      if (ancora.trim().length < 3) errori.push(`${scena.id}: ancora vuota`);
      if (ancora.length > 60) errori.push(`${scena.id}: ancora troppo lunga per spuntarla a colpo d'occhio`);
    }
    if (scena.insidia.trim().length < 20) errori.push(`${scena.id}: manca l'insidia`);
  }

  for (const categoria of ["oggetto", "personaggio", "prodotto", "interno", "esterno"]) {
    if ((perCategoria.get(categoria) ?? 0) < 2) {
      errori.push(`la famiglia «${categoria}» ha meno di due scene`);
    }
  }
  if (new Set(scene.map((s) => s.ratio)).size < 4) {
    errori.push("il banco copre meno di quattro proporzioni: non vedrebbe il difetto delle altre");
  }
  return errori;
};

export const validaSemi = (semi: readonly number[]): string[] => {
  const errori: string[] = [];
  if (!semi.length) errori.push("nessun seme dichiarato");
  if (new Set(semi).size !== semi.length) errori.push("semi ripetuti: due immagini identiche non sono due prove");
  for (const seme of semi) {
    if (!Number.isInteger(seme) || seme < 0) errori.push(`seme non valido: ${seme}`);
  }
  return errori;
};

export const validaCriteri = (criteri: readonly CriterioBanco[]): string[] => {
  const errori: string[] = [];
  const attesi = [
    "geometria",
    "materiali",
    "luce",
    "profondita",
    "fedelta",
    "proporzioni-soggetto",
    "misure-immagine",
  ];
  for (const id of attesi) {
    if (!criteri.some((c) => c.id === id)) errori.push(`manca il criterio «${id}»`);
  }
  // ⚠️ Non basta che ci siano tutti: non ce ne devono essere **altri**, e non
  // ce ne devono essere due uguali. Un criterio in più moltiplica le celle da
  // compilare senza che nessuno l'abbia deciso; un identificativo ripetuto
  // rende ambigua ogni cella del verdetto — due righe con la stessa chiave e
  // due risposte diverse, e il confronto ne sceglie una a caso.
  for (const criterio of criteri) {
    if (!attesi.includes(criterio.id)) errori.push(`criterio non previsto: «${criterio.id}»`);
  }
  const visti = new Set<string>();
  for (const criterio of criteri) {
    if (visti.has(criterio.id)) errori.push(`criterio ripetuto: «${criterio.id}»`);
    visti.add(criterio.id);
  }
  const macchina = criteri.filter((c) => c.giudice === "macchina").map((c) => c.id);
  // ⚠️ Se un domani qualcuno marcasse «macchina» anche gli altri, il banco
  // dichiarerebbe automatico un giudizio che nessuno ha dato: è la bugia
  // peggiore che questa voce possa produrre.
  if (macchina.length !== 1 || macchina[0] !== "misure-immagine") {
    errori.push(`solo «misure-immagine» ha un numero dietro (trovati: ${macchina.join(", ") || "nessuno"})`);
  }
  for (const criterio of criteri) {
    if (!criterio.domanda.trim().endsWith("?")) errori.push(`${criterio.id}: il criterio non è una domanda`);
    if (criterio.comeSiGuarda.trim().length < 30) errori.push(`${criterio.id}: manca dove si guarda`);
  }
  return errori;
};

/**
 * ⚠️ QUI PRIMA C'ERA `validaRottaCondivisa`, e adesso non c'è più.
 *
 * Controllava che la rotta di produzione importasse la nostra ricetta. Era vero
 * quando il banco e la rotta stavano sullo stesso commit; dal momento in cui la
 * produzione è andata avanti (voce 106: fornitore nominato, misura scritta nella
 * sua lingua) quel controllo sarebbe diventato una **bugia verde** — avrebbe
 * continuato a dire di sì mentre il banco misurava una richiesta che la rotta
 * non fa più.
 *
 * Il banco adesso è **isolato e lo dichiara**: la guardia che resta non chiede
 * «la rotta mi usa?», chiede «la mia copia dice di essere una copia, da quale
 * commit viene, e come si smette di usarla?». È in
 * `banco-render-3d-strada.ts` (`validaIsolamento`), e la si prova con
 * dichiarazioni guaste.
 */

export const validaVersione = (versione: string): string[] =>
  /^\d+\.\d+\.\d+$/.test(versione) ? [] : [`la versione «${versione}» non è semantica (major.minor.patch)`];

/** Tutte le controprove insieme: è quello che lo strumento chiama prima di partire. */
export const validaAssi = (assi: AssiCorsa): string[] => [
  ...validaVersione(assi.versione),
  ...validaIsolamento(ISOLAMENTO),
  // ⚠️ Finché la ricetta del banco è una copia, la strada del fornitore è
  // spenta: la produzione nomina il fornitore e scrive la misura nella sua
  // lingua (`FAL.misuraIn(size)`), mentre di qui partirebbero `width`/`height`
  // generici — cioè la richiesta che la voce 106 ha smesso di fare. Misurare
  // quella sarebbe misurare un prodotto che non esiste più.
  ...(assi.provenienza.strada === "spazio"
    ? []
    : [
        "la strada del fornitore è disattivata: il banco userebbe misure generiche invece del contratto FAL del main corrente",
      ]),
  ...validaScene(assi.scene),
  ...validaSemi(assi.semi),
  ...validaCriteri(assi.criteri),
  ...(assi.lingue.length ? [] : ["nessuna lingua"]),
  ...(assi.lingue.includes(LINGUA_OBBLIGATORIA)
    ? []
    : ["l'italiano è la lingua obbligatoria della voce 110"]),
  ...(assi.varianti.length ? [] : ["nessuna variante"]),
  ...(assi.varianti.every((v) => v.testo.trim().length > 0)
    ? []
    : ["una variante senza testo: il suggerimento in prova non può essere vuoto"]),
];
