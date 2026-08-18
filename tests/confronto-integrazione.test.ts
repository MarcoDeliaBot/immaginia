import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import type { fabric } from "fabric";

import {
  conConfronto,
  chiudiConfronto,
  istantaneaConfronto,
  leggiConfronto,
  sottoscriviConfronto,
} from "../src/features/editor/utils/editor-confronto";
import {
  avviaElaborazione,
  corsaConImmagine,
} from "../src/features/editor/utils/editor-elaborazione";
import type { Editor } from "../src/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// I DIFETTI TROVATI IN REVISIONE, PROVATI PRIMA DI CORREGGERLI (voce 114)
//
// Questo file non prova la funzione: quella sta in `confronto-prima-dopo.test.ts`
// (la matematica) e in `confronto-operazione.test.ts` (l'imbuto). Qui stanno
// **soltanto** i difetti che l'audit del 15/8 ha trovato riportando il lavoro
// vecchio sul main di oggi. Ognuno e' rosso prima della correzione, e ognuno
// resterebbe rosso anche riapplicando il ramo vecchio tale e quale — che e' la
// ragione per cui non bastava un cherry-pick.
//
// ⚠️ DOVE UN CONTROLLO E' SUL TESTO, LO DICE. Le affermazioni sul
// COMPORTAMENTO qui dentro si eseguono tutte: la fila occupata, l'editor
// assente, l'istantanea revocata, la stabilita' dell'istantanea di stato. I
// controlli sul testo restano confinati alle domande di ELENCO — «questo punto
// di partenza passa dall'imbuto?» — che un elenco non ha un comportamento da
// eseguire.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

/** Il sorgente senza commenti: commentando una riga il controllo resterebbe verde. */
const sorgente = (p: string) =>
  leggi(p)
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

// ─────────────────────────────────────────────────────────────────────────────
// L'AMBIENTE: il minimo di browser che la cattura tocca, con il conto dei blob
// ─────────────────────────────────────────────────────────────────────────────

const vivi = new Set<string>();
let progressivo = 0;

const montaAmbiente = () => {
  vivi.clear();
  progressivo = 0;
  const conUrl = URL as unknown as {
    createObjectURL: (b: unknown) => string;
    revokeObjectURL: (u: string) => void;
  };
  conUrl.createObjectURL = () => {
    const u = `blob:prova/${++progressivo}`;
    vivi.add(u);
    return u;
  };
  conUrl.revokeObjectURL = (u: string) => {
    vivi.delete(u);
  };
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: () => {} }),
      toBlob: (cb: (b: unknown) => void) => cb({}),
    }),
  };
};

interface OggettoFinto {
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  _element: { width: number; height: number };
}

const creaOggetto = (largo = 200, alto = 100): OggettoFinto => ({
  width: largo,
  height: alto,
  scaleX: 1,
  scaleY: 1,
  _element: { width: largo, height: alto },
});

const creaCanvas = (oggetti: OggettoFinto[]) => {
  const dentro = [...oggetti];
  return { getObjects: () => dentro };
};

type Tela = Parameters<typeof leggiConfronto>[0];
type Oggetto = Parameters<typeof conConfronto>[1];
const comeTela = (c: ReturnType<typeof creaCanvas>) => c as unknown as Tela;
const comeOggetto = (o: OggettoFinto) => o as unknown as Oggetto;

/**
 * Aspetta una promessa, ma non per sempre.
 *
 * ⚠️ Serve perche' il difetto che si prova qui sotto **non e' un errore**: e'
 * una promessa che non si risolve mai. Senza questo tetto la prova non
 * fallirebbe, resterebbe appesa — cioe' il difetto ucciderebbe anche la prova
 * che lo cerca, e il rosso non arriverebbe mai.
 */
const entro = async <T,>(p: Promise<T>, ms = 2000): Promise<T> => {
  let orologio: NodeJS.Timeout | undefined;
  const tetto = new Promise<never>((_, no) => {
    orologio = setTimeout(() => no(new Error(`non si e' chiusa entro ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([p, tetto]);
  } finally {
    if (orologio) clearTimeout(orologio);
  }
};

/** Il giro dello sfondo com'e' cablato nel prodotto: l'imbuto attorno alla corsa. */
const giroSfondo = async (
  tela: Tela,
  ancora: Oggetto,
  inserisci: (src: string) => Promise<fabric.Image | null>,
) =>
  conConfronto(tela, ancora, "confronto.op.sfondo", async () => {
    let creata: fabric.Image | null = null;
    const esito = await corsaConImmagine({
      canvas: tela,
      ancora,
      messaggio: "elab.sfondo",
      lavora: async () => "data:image/png;base64,xx",
      inserisci: async (src) => (creata = await inserisci(src)),
      testoErrore: () => "errore",
      riprova: () => {},
    });
    return esito === "fatta" ? creata : null;
  });

// ─────────────────────────────────────────────────────────────────────────────
// 1. LA FIRMA DI `addImage` — provata dal COMPILATORE, non da una regex
//
// Su main `addImage` torna `Promise<boolean>` (voce 95): dice SE l'immagine e'
// entrata, non QUALE sia. Il confronto ha bisogno dell'oggetto, perche' la
// tenda va posata sopra il livello nuovo che «Rimuovi sfondo» crea.
//
// ⚠️ Queste righe non sono un controllo sul testo: se la firma resta
// `Promise<boolean>`, `tsc` si rifiuta di compilare questo file. Il cancello
// e' il typecheck, ed e' la prova piu' severa disponibile senza un browser.
// ─────────────────────────────────────────────────────────────────────────────

type RitornoAddImage = Awaited<ReturnType<Editor["addImage"]>>;

/** Deve accettare `null`: con `boolean` questa riga non compila. */
const _fallimentoEDichiarato: RitornoAddImage = null;

/** E deve essere l'immagine: con `boolean` questa riga non compila. */
const _successoPortaLOggetto: (x: RitornoAddImage) => fabric.Image | null = (x) => x;

test("`addImage` dichiara il fallimento con `null` e il successo con l'oggetto", () => {
  // Il valore di queste due costanti non interessa: interessa che esistano,
  // cioe' che il compilatore le abbia accettate.
  assert.equal(_fallimentoEDichiarato, null);
  assert.equal(typeof _successoPortaLOggetto, "function");
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. IL GIRO SI CHIUDE ANCHE QUANDO L'EDITOR NON C'E'
//
// ⚠️ E' IL DIFETTO PIU' CATTIVO DEI DUE INVOLUCRI VECCHI. Il ramo del 13/8
// scriveva `new Promise((ok) => editor?.addImage(src, ok))`: con `editor`
// assente l'optional chaining non chiama niente, nessuno risolve, e la promessa
// resta appesa PER SEMPRE. Nessun errore, nessun messaggio: il pannello resta
// in caricamento e l'istantanea del «prima» non viene revocata mai.
//
// Non e' un difetto che si vede leggendo: si vede solo eseguendo, con un tetto
// di tempo che trasformi «non finisce» in un rosso.
// ─────────────────────────────────────────────────────────────────────────────

test("senza editor il giro si chiude lo stesso, e non lascia l'istantanea in memoria", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);

  // `editor?.addImage(...) ?? Promise.resolve(null)` con editor assente.
  const esito = await entro(
    giroSfondo(comeTela(tela), comeOggetto(obj), async () => null),
  );

  assert.equal(esito, null, "senza inserimento non c'e' niente da confrontare");
  assert.equal(leggiConfronto(comeTela(tela)), null, "non doveva accendersi nessun confronto");
  assert.equal(vivi.size, 0, `istantanea non revocata: ${[...vivi].join(", ")}`);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. LA FILA OCCUPATA NON DEVE COSTARE UN'ISTANTANEA
//
// L'imbuto cattura il «prima» PRIMA di chiamare la corsa, e la corsa puo'
// rifiutarsi di partire perche' un'altra operazione e' gia' viva (e' la difesa
// contro il doppio clic, confine 4). In quel caso il confronto non si accende —
// e l'istantanea gia' presa va buttata, o ogni doppio clic lascia in memoria una
// copia dell'immagine senza che nessuno se ne accorga.
// ─────────────────────────────────────────────────────────────────────────────

test("se la fila e' gia' occupata il confronto non parte, e l'istantanea viene revocata", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);

  // Un'altra operazione tiene la fila: `corsaConImmagine` uscira' con «occupato».
  avviaElaborazione(comeTela(tela), comeOggetto(obj), "elab.generico");

  let lavoroPartito = false;
  const esito = await entro(
    conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.sfondo", async () => {
      const risultato = await corsaConImmagine({
        canvas: comeTela(tela),
        ancora: comeOggetto(obj),
        messaggio: "elab.sfondo",
        lavora: async () => {
          lavoroPartito = true;
          return "x";
        },
        inserisci: async () => comeOggetto(creaOggetto()) as unknown as fabric.Image,
        testoErrore: () => "errore",
        riprova: () => {},
      });
      return risultato === "fatta" ? (comeOggetto(obj) as unknown as fabric.Image) : null;
    }),
  );

  assert.equal(lavoroPartito, false, "la fila occupata non deve far partire il lavoro lento");
  assert.equal(esito, null, "e non deve accendere nessun confronto");
  assert.equal(vivi.size, 0, `istantanea non revocata sul rifiuto: ${[...vivi].join(", ")}`);
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. UN OGGETTO VERO VALE COME INSERIMENTO RIUSCITO
//
// `corsaConImmagine` decide con `if (!(await o.inserisci(src)))`. Allargando
// `inserisci` da `boolean` all'oggetto, quella riga continua a valere solo
// perche' un oggetto e' vero e `null` e' falso. Se qualcuno un giorno la
// riscrivesse in `=== true`, i dieci chiamanti smetterebbero di funzionare in
// silenzio: questa prova e' il presidio di quella riga.
// ─────────────────────────────────────────────────────────────────────────────

test("un oggetto restituito da `inserisci` conta come riuscita, `null` come fallimento", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  const nuovo = comeOggetto(creaOggetto()) as unknown as fabric.Image;

  const conOggetto = await entro(giroSfondo(comeTela(tela), comeOggetto(obj), async () => nuovo));
  assert.equal(conOggetto, nuovo, "l'oggetto inserito e' il bersaglio della tenda");
  const acceso = leggiConfronto(comeTela(tela));
  assert.ok(acceso, "il confronto doveva accendersi sull'oggetto nuovo");
  assert.equal(acceso.oggetto, nuovo, "la tenda va sopra il livello NUOVO, non sull'originale");
  chiudiConfronto(comeTela(tela));
  assert.equal(vivi.size, 0, "chiudendo, l'istantanea se ne va");
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. L'ISTANTANEA DI STATO E' STABILE — cioe' `useSyncExternalStore` puo' usarla
//
// Il componente leggeva lo stato del confronto DURANTE il render, fuori da
// qualunque sottoscrizione. Con `useSyncExternalStore` la lettura e' corretta,
// ma pretende una cosa precisa: `getSnapshot` deve tornare lo **stesso
// riferimento** finche' niente e' cambiato. Se ne costruisse uno nuovo a ogni
// chiamata React entrerebbe in un ciclo infinito di render — un guasto che non
// somiglia per niente alla sua causa.
// ─────────────────────────────────────────────────────────────────────────────

test("l'istantanea dello stato e' stabile fra due letture senza cambiamenti", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);

  assert.equal(
    istantaneaConfronto(comeTela(tela)),
    istantaneaConfronto(comeTela(tela)),
    "a riposo due letture devono dare lo stesso riferimento",
  );

  let avvisi = 0;
  const stacca = sottoscriviConfronto(comeTela(tela), () => {
    avvisi += 1;
  });

  await entro(
    giroSfondo(
      comeTela(tela),
      comeOggetto(obj),
      async () => comeOggetto(obj) as unknown as fabric.Image,
    ),
  );

  assert.ok(avvisi > 0, "chi si e' iscritto doveva essere avvisato");
  const a = istantaneaConfronto(comeTela(tela));
  const b = istantaneaConfronto(comeTela(tela));
  assert.equal(a, b, "acceso il confronto, due letture di fila devono dare lo stesso riferimento");
  assert.ok(a, "e l'istantanea deve descrivere il confronto acceso");

  stacca();
  chiudiConfronto(comeTela(tela));
  assert.equal(vivi.size, 0);
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. NESSUNA OPZIONE MORTA
//
// L'imbuto portato dal 13/8 aveva un'opzione `annullato` documentata a lungo,
// esercitata dalla sua prova… e passata da NESSUNO dei cinque punti di
// partenza. Il prodotto non ha un annullamento raggiungibile: la sovrapposizione
// dell'elaborazione ha «Riprova» e «chiudi», e `editor-elaborazione.ts` non ha
// nessun abort. Un'opzione che nessuno puo' raggiungere non e' una funzione: e'
// codice morto che si porta dietro una prova verde e una riga di diario falsa.
// ⚠️ Controllo di ELENCO, dichiarato: chiede che quel nome non torni.
// ─────────────────────────────────────────────────────────────────────────────

test("l'imbuto non porta opzioni che nessun chiamante puo' raggiungere", () => {
  const src = sorgente("../src/features/editor/utils/editor-confronto.ts");
  assert.ok(
    !/annullato/.test(src),
    "`annullato` e' tornata nell'imbuto: o la raggiunge un percorso vero, o non ci sta",
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. LA FUSIONE CON I MECCANISMI DI MAIN — controlli di ELENCO, dichiarati
//
// ⚠️ Questi tre NON provano un comportamento: provano che i punti di partenza
// siano cablati ai meccanismi che main ha gia'. Il comportamento sta nei
// controlli 2, 3 e 4 qui sopra, che eseguono.
//
// Il ramo vecchio riscriveva i due giri dello sfondo nella forma di PRIMA della
// voce 95, buttando via `corsaConImmagine`: avrebbe fatto diventare rosso
// `elaborazione-manifesto.test.ts`, che pretende quei tre stati.
// ─────────────────────────────────────────────────────────────────────────────

const PARTENZE: Array<[string, string]> = [
  ["rimozione sfondo (pannello)", "../src/features/editor/components/remove-bg-sidebar.tsx"],
  ["rimozione sfondo (barra flottante)", "../src/features/editor/components/floating-toolbar.tsx"],
  ["ingrandimento", "../src/features/editor/components/properties/use-upscale.ts"],
  ["gomma magica", "../src/features/editor/components/magic-eraser-sidebar.tsx"],
  // Dal 18/8 la partenza dei filtri e' il metodo dell'editor (voce 95): il
  // confronto l'ha seguita, cosi' vale da qualunque pannello la si accenda.
  ["filtri", "../src/features/editor/utils/effetto-preset.ts"],
];

/**
 * L'imbuto, raggiunto direttamente o attraverso l'involucro che lo compone con
 * la corsa condivisa. Che `corsaConConfronto` faccia davvero tutte e due le
 * cose non e' dato per buono: lo prova `elaborazione-manifesto.test.ts`.
 */
const PASSA_DALL_IMBUTO = /corsaConConfronto\(|conConfronto\(/;

test("ogni partenza passa dall'imbuto del confronto", () => {
  const senza = PARTENZE.filter(([, f]) => !PASSA_DALL_IMBUTO.test(sorgente(f))).map(([n]) => n);
  assert.deepEqual(senza, [], `queste partenze non accendono il confronto: ${senza.join(", ")}`);
});

test("nessuna partenza monta il confronto a mano, saltando l'imbuto", () => {
  // ⚠️ Due strade per la stessa cosa vorrebbero dire che una delle due non ha
  // le protezioni dell'altra — ed è esattamente com'era prima: chi montava il
  // confronto a mano si dimenticava di revocare l'istantanea sull'errore.
  const aMano = PARTENZE.filter(([, f]) =>
    /preparaConfronto\(|mostraConfronto\(/.test(sorgente(f)),
  ).map(([n]) => n);
  assert.deepEqual(aMano, [], `montano il confronto a mano: ${aMano.join(", ")}`);
});

test("i due giri dello sfondo restano dentro `corsaConImmagine`", () => {
  // ⚠️ La fila, il completamento dopo l'inserimento vero e il «Riprova»
  // sull'immagine sono di main (voce 95). Il confronto ci si avvolge attorno,
  // non ci si sostituisce: due cancelli paralleli sullo stesso lavoro sarebbero
  // due file diverse sulla stessa foto.
  const senza = PARTENZE.slice(0, 2)
    .filter(([, f]) => !/corsaCon(Immagine|Confronto)\(/.test(sorgente(f)))
    .map(([n]) => n);
  assert.deepEqual(senza, [], `hanno perso la corsa condivisa: ${senza.join(", ")}`);
});

test("i filtri hanno una sola `applicaEffetto`, e i due meccanismi stanno nel metodo dell'editor", () => {
  // ⚠️ Nel main la fila e' entrata DENTRO `changeImageFilter` (voce 95), e il
  // confronto (18/8) l'ha seguita: il pannello invoca e basta. I due
  // meccanismi si guardano nel metodo, non nel pannello.
  const pannello = sorgente("../src/features/editor/components/filter-sidebar.tsx");
  const quante = [...pannello.matchAll(/const\s+applicaEffetto\s*=/g)].length;
  assert.equal(quante, 1, `dichiarazioni di \`applicaEffetto\`: ${quante} (ne serve una sola)`);
  assert.ok(
    /changeImageFilter\(/.test(pannello),
    "il pannello dei filtri non invoca piu' il metodo dell'editor",
  );
  const modulo = sorgente("../src/features/editor/utils/effetto-preset.ts");
  const corpo = modulo.slice(
    modulo.indexOf("export const applicaEffettoPreset"),
    modulo.indexOf("};", modulo.indexOf("export const applicaEffettoPreset")),
  );
  assert.ok(/applicaEffettoPreset\(/.test(corpo), "la corsa dell'elaborazione e' sparita dai filtri");
  assert.ok(/conConfronto\(/.test(corpo), "il confronto non e' entrato nei filtri");
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. I BERSAGLI DEL DITO — letti dal foglio di stile, non dedotti
//
// Il ramo vecchio dava 44 px alla maniglia e ne lasciava 32 ai tre pulsanti
// della barra, nello stesso file che cita i 44 come minimo. E la prova in
// browser misurava soltanto la maniglia, quindi il difetto sarebbe rimasto
// verde.
// ─────────────────────────────────────────────────────────────────────────────

const MINIMO_TOCCO = 44;

const misuraCss = (blocco: string, proprieta: string): number | null => {
  const m = blocco.match(new RegExp(`${proprieta}\\s*:\\s*([0-9.]+)px`));
  return m ? Number(m[1]) : null;
};

const bloccoCss = (css: string, selettore: string): string => {
  const i = css.indexOf(selettore);
  assert.ok(i >= 0, `il foglio di stile non dichiara \`${selettore}\``);
  return css.slice(i, css.indexOf("}", i));
};

test("i comandi del confronto si prendono col dito (>= 44px)", () => {
  const css = leggi("../src/app/globals.css");
  for (const selettore of [".confronto-azione", ".confronto-icona"]) {
    const blocco = bloccoCss(css, selettore);
    const alto = misuraCss(blocco, "min-height");
    const largo = misuraCss(blocco, "min-width");
    assert.ok(
      alto !== null && alto >= MINIMO_TOCCO,
      `${selettore}: min-height ${alto ?? "assente"}px, ne servono ${MINIMO_TOCCO}`,
    );
    assert.ok(
      largo !== null && largo >= MINIMO_TOCCO,
      `${selettore}: min-width ${largo ?? "assente"}px, ne servono ${MINIMO_TOCCO}`,
    );
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. LA PROVA IN BROWSER NON DEVE MENTIRE DA SOLA
//
// Due difetti dentro `smoke-confronto.mjs`, trovati leggendola:
//  · `pageerror` agganciato DOPO `goto`, quindi gli errori del caricamento —
//    quelli che rompono la pagina per davvero — non li vedeva nessuno;
//  · il filtro scelto con `.nth(11)`, cioe' per posizione. Oggi l'undicesimo e'
//    ancora «invert»; al primo riordino della lista la prova cambierebbe
//    bersaglio senza dirlo, e resterebbe verde su un effetto che non c'entra.
//
// ⚠️ Controlli sul TESTO di uno script, dichiarati: qui non si esegue niente,
// il browser e' fuori da questo ciclo.
// ─────────────────────────────────────────────────────────────────────────────

test("nella prova in browser l'ascolto degli errori precede la navigazione", () => {
  const src = leggi("../e2e/smoke-confronto.mjs");
  let da = 0;
  let quante = 0;
  for (;;) {
    const g = src.indexOf(".goto(", da);
    if (g < 0) break;
    quante += 1;
    const inizio = src.lastIndexOf("const ", g);
    const prima = src.slice(Math.max(0, inizio), g);
    assert.ok(
      /pageerror/.test(prima) || /pageerror/.test(src.slice(0, g)),
      `una \`goto\` alla posizione ${g} non ha un \`pageerror\` agganciato prima`,
    );
    da = g + 6;
  }
  assert.ok(quante > 0, "la prova non naviga da nessuna parte");
});

test("nella prova in browser il filtro si sceglie per nome, non per posizione", () => {
  const src = leggi("../e2e/smoke-confronto.mjs");
  assert.ok(
    !/\.nth\(\s*11\s*\)/.test(src),
    "il filtro e' ancora scelto con `.nth(11)`: si rompe in silenzio al primo riordino",
  );
  assert.ok(
    /invert/.test(src),
    "il filtro va nominato, cosi' la prova dice quale effetto sta misurando",
  );
});
