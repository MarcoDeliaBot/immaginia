// ─────────────────────────────────────────────────────────────────────────────
// SALVARE UN ASSET DAL SERVER (31/7) — il pezzo che permette a un assistente di
// mandare un'immagine e un progetto **nella stessa chiamata**.
//
// ── PERCHE' NON SI INCOLLA L'IMMAGINE DENTRO IL PROGETTO ──
// La strada corta sarebbe mettere un `data:` URI dentro il JSON del documento.
// Funziona, e costa caro per sempre: quel JSON viaggia **per intero a ogni
// apertura e a ogni salvataggio automatico**. Una foto da 300 kB su un progetto
// aperto venti volte sono sei megabyte che non si vedono da nessuna parte — e'
// scritto nell'audit dell'egress del 26/7, quando la quota di Neon e' finita
// per meno di questo. E il tetto sul `json` e' 3 MB: due foto e il progetto non
// si salva piu'.
//
// Quindi il file va dove vanno gli altri file, e nel documento resta un
// indirizzo.
//
// ── PERCHE' `UTApi` E NON UNA ROTTA NUOVA ──
// `uploadthing` e' gia' una dipendenza e la sua API server esiste: nessun
// pacchetto nuovo, nessun bucket nuovo, e i file finiscono nello stesso posto
// di quelli caricati dal browser — cioe' vengono serviti, cancellati e contati
// come tutti gli altri.
// ─────────────────────────────────────────────────────────────────────────────

import { UTApi } from "uploadthing/server";
import sharp from "sharp";

export interface AssetDaCaricare {
  id: string;
  nome: string;
  mime: string;
  byte: Buffer;
}

export interface AssetCaricato {
  id: string;
  url: string;
  larghezza?: number;
  altezza?: number;
}

/** Istanza pigra: crearla all'import farebbe fallire il build senza la chiave. */
let api: UTApi | null = null;
const client = (): UTApi => {
  if (!api) api = new UTApi();
  return api;
};

/**
 * Carica gli asset e torna gli indirizzi, nell'ordine ricevuto.
 *
 * Lancia se anche uno solo fallisce, e **di proposito**: chi chiama scrive la
 * riga del progetto solo dopo. Salvare un progetto che punta a un'immagine mai
 * caricata lascerebbe in dashboard una grafica rotta che nessuno sa perche' e'
 * rotta — e il difetto si scoprirebbe aprendola, cioe' tardi.
 */
// ─────────────────────────────────────────────────────────────────────────────
// PERCHE' L'UPLOAD FALLISCE, DETTO PER ESTESO (1/8).
//
// ── IL DIFETTO ──
// Un assistente ha ricevuto `upload-fallito` e basta. La rotta metteva gia' un
// `dettaglio` accanto, ma diceva solo «Request to .../api/uploadFiles failed
// with status 400»: il MOTIVO sta nel corpo della risposta di UploadThing, che
// l'SDK conserva in `json` e che noi buttavamo via. Un errore che nomina l'URL
// e il numero non fa fare niente a nessuno — e' un «non ha funzionato» piu'
// lungo.
//
// ── LA VARIABILE GIUSTA E' UNA SOLA, E DALL'1/8 E' CAMBIATA ──
// Il controllo accettava `UPLOADTHING_SECRET` **oppure** `UPLOADTHING_TOKEN`,
// mentre l'SDK di allora (v6.12.0) leggeva solo la prima: un ambiente
// configurato alla maniera nuova passava il controllo e falliva piu' avanti —
// verde per il motivo sbagliato, peggio di uno assente perche' sposta le
// indagini altrove.
//
// Col passaggio alla **v7** la variabile e' `UPLOADTHING_TOKEN`, e
// `UPLOADTHING_SECRET` non viene piu' letta affatto. E' la stessa variabile che
// il controllo rotto accettava per sbaglio: allora non valeva, adesso e'
// l'unica che conta. Il controllo pretende quella e nomina l'altra se c'e' solo
// lei, perche' e' il caso in cui si arriva da un ambiente vecchio.
//
// ── ⚠️ NIENTE SEGRETI NEL TESTO ──
// Questo dettaglio viaggia fino all'assistente e finisce nei suoi log. Passa
// da `senzaSegreti`, che cancella qualunque cosa somigli a una chiave e taglia
// la lunghezza: un messaggio d'errore e' il posto piu' facile da cui far
// uscire una credenziale senza accorgersene.
// ─────────────────────────────────────────────────────────────────────────────

/** Le famiglie di causa che chi chiama puo' distinguere senza leggere il testo. */
export type CausaUpload =
  | "configurazione"
  | "credenziale"
  | "tipo"
  | "limite"
  | "provider"
  | "rete";

export class ErroreUpload extends Error {
  constructor(
    readonly causa: CausaUpload,
    messaggio: string,
  ) {
    super(messaggio);
    this.name = "ErroreUpload";
  }
}

const MAX_DETTAGLIO = 300;

/** Toglie tutto cio' che somiglia a una chiave, poi accorcia. */
export const senzaSegreti = (testo: string): string =>
  testo
    .replace(/sk_[A-Za-z0-9_-]+/g, "sk_***")
    .replace(/\b(?:eyJ|ut_)[A-Za-z0-9_.-]{12,}/g, "***")
    .slice(0, MAX_DETTAGLIO);

/**
 * La configurazione, controllata PRIMA di chiamare fuori: un giro di rete per
 * scoprire una variabile mancante e' tempo perso e un errore meno chiaro.
 * Torna `null` se e' a posto.
 */
export const diagnosiConfigurazione = (
  env: Record<string, string | undefined> = process.env,
): string | null => {
  // ⚠️ DALL'1/8 LA VARIABILE E' `UPLOADTHING_TOKEN` (passaggio alla v7), e la
  // simmetria e' quasi comica: e' la stessa che il controllo rotto accettava
  // per sbaglio quando l'SDK era la v6 e non la leggeva. Adesso e' l'unica che
  // conta — `UPLOADTHING_SECRET` la v7 non la guarda proprio.
  const token = env.UPLOADTHING_TOKEN?.trim();
  if (!token) {
    return env.UPLOADTHING_SECRET?.trim()
      ? "e' impostata UPLOADTHING_SECRET ma non UPLOADTHING_TOKEN: dalla v7 l'SDK legge solo UPLOADTHING_TOKEN, e la chiave vecchia non vale piu'. Va creato un token nella dashboard UploadThing e messo su Vercel"
      : "manca UPLOADTHING_TOKEN: senza, nessun file si puo' salvare — ne' dall'assistente ne' dal browser";
  }
  return null;
};

/**
 * Il corpo della risposta del provider, ovunque l'SDK l'abbia messo.
 *
 * ⚠️ SI CAMMINA ANCHE SUI SYMBOL, e non e' pedanteria: misurato l'1/8
 * riproducendo l'errore vero con una chiave finta, il corpo sta in
 *
 *   e[Symbol.for("effect/Runtime/FiberFailure/Cause")].error.json
 *
 * La prima versione di questa funzione seguiva solo `cause` per nome e non
 * trovava niente — la correzione e' uscita in produzione dicendo ancora
 * «failed with status 400», cioe' esattamente il difetto che doveva chiudere.
 * `Object.keys` non vede i Symbol: serve `getOwnPropertySymbols`.
 */
const frugaCorpo = (radice: unknown): unknown => {
  const visti = new Set<unknown>();
  const coda: { nodo: unknown; profondita: number }[] = [{ nodo: radice, profondita: 0 }];
  while (coda.length) {
    const { nodo, profondita } = coda.shift()!;
    if (!nodo || typeof nodo !== "object" || profondita > 6 || visti.has(nodo)) continue;
    visti.add(nodo);
    const o = nodo as Record<PropertyKey, unknown>;
    if (o.json !== undefined) return o.json;
    for (const chiave of [
      ...Object.getOwnPropertyNames(o),
      ...Object.getOwnPropertySymbols(o),
    ]) {
      let valore: unknown;
      try {
        valore = o[chiave];
      } catch {
        continue; // un getter che esplode non deve far fallire la diagnosi
      }
      if (valore && typeof valore === "object") {
        coda.push({ nodo: valore, profondita: profondita + 1 });
      }
    }
  }
  return undefined;
};

const testoDi = (corpo: unknown): string => {
  if (typeof corpo === "string") return corpo;
  if (corpo && typeof corpo === "object") {
    const o = corpo as Record<string, unknown>;
    for (const chiave of ["error", "message", "reason", "detail"]) {
      if (typeof o[chiave] === "string") return o[chiave] as string;
    }
    try {
      return JSON.stringify(corpo);
    } catch {
      return "";
    }
  }
  return "";
};

/**
 * ⚠️ PURA, ED E' IL PUNTO: classificare un errore del provider e' la parte che
 * si sbaglia, e si verifica contando — non aspettando che UploadThing risponda
 * male apposta.
 */
export const descriviErroreUpload = (
  e: unknown,
): { causa: CausaUpload; dettaglio: string } => {
  if (e instanceof ErroreUpload) return { causa: e.causa, dettaglio: e.message };
  const messaggio = e instanceof Error ? e.message : String(e ?? "");
  const dalProvider = testoDi(frugaCorpo(e));
  const tutto = `${messaggio} ${dalProvider}`;
  const stato = Number(/failed with status (\d{3})/.exec(messaggio)?.[1] ?? 0);
  const dettaglio = senzaSegreti(
    dalProvider ? `${messaggio} — il servizio risponde: ${dalProvider}` : messaggio,
  );

  // ⚠️ «Unsupported OPERATION» non e' «unsupported FILE TYPE», e la differenza
  // e' tutta: e' il servizio che dice «questa strada non la servo piu'». E'
  // successo davvero l'1/8 — l'SDK v6 chiamava `/api/uploadFiles`, ritirato — e
  // la prima versione di questa funzione lo classificava `tipo` per via della
  // parola «unsupported», mandando a cercare un problema nel file. Il caso
  // specifico va PRIMA di quello generico, o la regola larga se lo mangia.
  if (/unsupported operation/i.test(tutto)) {
    return {
      causa: "provider",
      dettaglio: `${dettaglio} · il servizio non serve piu' questa operazione: di solito vuol dire che la libreria in uso e' troppo vecchia per l'API. Verificare la versione di uploadthing e la variabile UPLOADTHING_TOKEN`,
    };
  }
  if (/api key|unauthor|forbidden|invalid key|invalid token|sk_/i.test(tutto) || stato === 401 || stato === 403) {
    return {
      causa: "credenziale",
      dettaglio: `${dettaglio} · la chiave UPLOADTHING_TOKEN esiste ma il servizio la rifiuta: va rigenerata nella dashboard UploadThing e reimpostata su Vercel`,
    };
  }
  if (/file type|mime|not allowed|unsupported/i.test(tutto)) {
    return { causa: "tipo", dettaglio };
  }
  if (/too large|file size|exceed|limit|quota|storage/i.test(tutto) || stato === 413) {
    return { causa: "limite", dettaglio };
  }
  if (/fetch|network|timeout|ENOTFOUND|ECONN/i.test(tutto)) {
    return { causa: "rete", dettaglio };
  }
  return { causa: "provider", dettaglio };
};

export const caricaAssetProgetto = async (
  file: AssetDaCaricare[],
): Promise<AssetCaricato[]> => {
  if (!file.length) return [];
  const problema = diagnosiConfigurazione();
  if (problema) throw new ErroreUpload("configurazione", problema);

  let esiti: Awaited<ReturnType<UTApi["uploadFiles"]>>;
  try {
    esiti = await client().uploadFiles(
      file.map((f) => new File([new Uint8Array(f.byte)], f.nome, { type: f.mime })),
    );
  } catch (e) {
    const { causa, dettaglio } = descriviErroreUpload(e);
    throw new ErroreUpload(causa, dettaglio);
  }

  // Fabric deve conoscere la misura intrinseca: `width`/`height` descrivono
  // il bitmap, mentre la misura voluta sul foglio va in `scaleX`/`scaleY`.
  // Senza questi metadati il riquadro era grande ma il bitmap restava 256×256
  // nell'angolo in alto a sinistra.
  const misure = await Promise.all(
    file.map(async (f) => {
      try {
        const meta = await sharp(f.byte).metadata();
        return { larghezza: meta.width, altezza: meta.height };
      } catch {
        return {};
      }
    }),
  );

  const caricati: AssetCaricato[] = [];
  (Array.isArray(esiti) ? esiti : [esiti]).forEach((esito, i) => {
    // `ufsUrl` e' l'indirizzo della v7 (`<app>.ufs.sh`); `url` e' deprecato e
    // resta solo come rete per i file gia' caricati prima del passaggio.
    const indirizzo = esito.data?.ufsUrl ?? esito.data?.url;
    if (esito.error || !indirizzo) {
      const { causa, dettaglio } = descriviErroreUpload(esito.error);
      throw new ErroreUpload(
        causa,
        `asset «${file[i].id}»: ${esito.error ? dettaglio : "il servizio non ha restituito un indirizzo"}`,
      );
    }
    caricati.push({ id: file[i].id, url: indirizzo, ...misure[i] });
  });
  return caricati;
};
