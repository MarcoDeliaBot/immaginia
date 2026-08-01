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

export interface AssetDaCaricare {
  id: string;
  nome: string;
  mime: string;
  byte: Buffer;
}

export interface AssetCaricato {
  id: string;
  url: string;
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
// ── LA VARIABILE GIUSTA E' UNA SOLA ──
// Il controllo precedente accettava `UPLOADTHING_SECRET` **oppure**
// `UPLOADTHING_TOKEN`. L'SDK installato (v6.12.0) legge SOLO
// `UPLOADTHING_SECRET`: `UPLOADTHING_TOKEN` non compare nemmeno una volta nel
// pacchetto, ed e' il nome della v7. Un ambiente configurato alla maniera nuova
// passava il nostro controllo e poi falliva piu' avanti — cioe' un controllo
// verde per il motivo sbagliato, che e' peggio di uno assente perche' sposta
// le indagini altrove. Adesso si pretende quella giusta e si dice se e' stata
// impostata l'altra.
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
  const secret = env.UPLOADTHING_SECRET?.trim();
  if (!secret) {
    return env.UPLOADTHING_TOKEN?.trim()
      ? "e' impostata UPLOADTHING_TOKEN ma non UPLOADTHING_SECRET: la versione dell'SDK in uso (v6) legge solo UPLOADTHING_SECRET"
      : "manca UPLOADTHING_SECRET: senza, gli asset non si possono salvare";
  }
  if (!secret.startsWith("sk_")) {
    // Lo direbbe anche l'SDK, ma dopo — e con un messaggio che sembra un guasto.
    return "UPLOADTHING_SECRET non ha il formato atteso: deve cominciare con «sk_»";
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

  if (/api key|unauthor|forbidden|invalid key|sk_/i.test(tutto) || stato === 401 || stato === 403) {
    return {
      causa: "credenziale",
      dettaglio: `${dettaglio} · la chiave UPLOADTHING_SECRET esiste ma il servizio la rifiuta: va rigenerata nella dashboard UploadThing e reimpostata su Vercel`,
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

  const caricati: AssetCaricato[] = [];
  (Array.isArray(esiti) ? esiti : [esiti]).forEach((esito, i) => {
    if (esito.error || !esito.data?.url) {
      const { causa, dettaglio } = descriviErroreUpload(esito.error);
      throw new ErroreUpload(
        causa,
        `asset «${file[i].id}»: ${esito.error ? dettaglio : "il servizio non ha restituito un indirizzo"}`,
      );
    }
    caricati.push({ id: file[i].id, url: esito.data.url });
  });
  return caricati;
};
