// ─────────────────────────────────────────────────────────────────────────────
// LA GENERAZIONE IN DUE TEMPI — accodare e ritirare (23/8/2026).
//
// ── IL FATTO CHE QUESTE PROVE DIFENDONO ──
// Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore,
// sempre con `504 FUNCTION_INVOCATION_TIMEOUT` a 60,1 secondi. Il muro è
// `maxDuration = 60` in `app/api/[[...route]]/route.ts`: dentro quella sola
// chiamata dovevano starci invio, attesa, scaricamento, misura, conservazione e
// risposta, e all'attesa vera restavano 32 secondi.
//
// ── COSA SI VERIFICA QUI, E COME ──
// Non si cercano stringhe nel sorgente: si chiamano **le rotte vere** con la
// rete finta — la stessa tecnica di `flux-space-106.test.ts`, e per la stessa
// ragione: una ricerca testuale non sa chi viene contattato né quando.
//
// Le due domande che contano, e che una prova può fare:
//   1. **l'accodamento non aspetta**: tocca UN solo indirizzo (il POST che
//      mette in coda) e non apre né il flusso né lo scaricamento. È ciò che
//      rende impossibile che la prima chiamata sbatta contro il muro;
//   2. **il ritiro non riaccoda**: non manda nessun POST, quindi non consuma
//      una seconda volta la quota ZeroGPU condivisa.
//
// ⚠️ IL TOKEN NON ENTRA MAI NEI REGISTRI DI QUESTO FILE, e non per disciplina:
// la spia conserva la FORMA dell'autorizzazione, non il suo valore.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";
import sharp from "sharp";

import aiApp from "@/app/api/[[...route]]/ai";
import {
  accodaSuSpace,
  ritiraDaSpace,
  SCADENZE_RITIRO,
  SCADENZA_RITIRO_MS,
} from "@/lib/server/flux-space";
import {
  creaBigliettoLavoro,
  leggiBigliettoLavoro,
  DURATA_LAVORO_MS,
} from "@/lib/server/lavoro-immagine";
import { FASI_ATTESA, fraseDiAttesa } from "@/lib/frasi-generazione";

const SEGRETO = "prova-locale-due-fasi-non-per-produzione";
const COOKIE = "authjs.session-token";

/** Scritto a mano, non importato: è l'unico posto in cui l'host è AFFERMATO. */
const SPACE_HOST = "black-forest-labs-flux-1-schnell.hf.space";

const TOKEN_FINTO = "hf_finto-due-fasi-QUESTO-NON-DEVE-MAI-USCIRE";

interface Contatto {
  readonly metodo: string;
  readonly host: string;
  readonly percorso: string;
  readonly autorizzazione: "bearer" | "vuoto" | "assente";
}

const formaAutorizzazione = (valore: string | null): Contatto["autorizzazione"] => {
  if (valore === null) return "assente";
  if (valore.startsWith("Bearer ") && valore.length > "Bearer ".length) return "bearer";
  return "vuoto";
};

const immagineVera = (width: number, height: number): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 8, g: 40, b: 90 } },
  })
    .png()
    .toBuffer();

const reteFinta = (opzioni?: {
  readonly statoChiamata?: number;
  readonly statoFlusso?: number;
  readonly flussoMuto?: boolean;
  readonly eventoSenzaId?: boolean;
}) => {
  const contatti: Contatto[] = [];

  const spia: typeof fetch = async (input, init) => {
    const url = new URL(
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
    );
    const metodo = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const intestazioni = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    );
    contatti.push({
      metodo,
      host: url.host,
      percorso: url.pathname,
      autorizzazione: formaAutorizzazione(intestazioni.get("authorization")),
    });

    if (url.host !== SPACE_HOST) {
      return new Response(JSON.stringify({ error: "fornitore-non-disponibile" }), {
        status: 402,
        headers: { "content-type": "application/json" },
      });
    }

    if (metodo === "POST" && url.pathname.endsWith("/gradio_api/call/infer")) {
      if (opzioni?.statoChiamata && opzioni.statoChiamata !== 200) {
        return new Response("no", { status: opzioni.statoChiamata });
      }
      return new Response(
        JSON.stringify(opzioni?.eventoSenzaId ? {} : { event_id: "ev-due-fasi" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    if (metodo === "GET" && url.pathname.includes("/gradio_api/call/infer/")) {
      if (opzioni?.statoFlusso && opzioni.statoFlusso !== 200) {
        return new Response("no", { status: opzioni.statoFlusso });
      }
      // Il flusso «muto» è il caso in cui il lavoro non c'è più: Gradio manda
      // un `event: error` e nessun file. È esattamente ciò che si otterrebbe
      // riaprendo un flusso già abbandonato.
      const testo = opzioni?.flussoMuto
        ? ["event: error", 'data: "404: Not Found"', ""].join("\n")
        : [
            "event: generating",
            "data: null",
            "",
            "event: complete",
            `data: [{"path":"/tmp/gradio/x.png","url":"https://${SPACE_HOST}/gradio_api/file=/tmp/gradio/x.png","mime_type":"image/png"},7]`,
            "",
          ].join("\n");
      return new Response(testo, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    }

    if (metodo === "GET" && url.pathname.includes("/gradio_api/file=")) {
      const bytes = await immagineVera(1024, 1024);
      return new Response(new Uint8Array(bytes), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }

    return new Response("non previsto", { status: 404 });
  };

  return { spia, contatti };
};

const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/ai", aiApp);

const cookieDiSessione = async (utente = "utente-due-fasi") => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

/** ⚠️ Un indirizzo diverso per ogni chiamata: il tetto a raffica è per IP. */
let contatore = 0;
const indirizzoNuovo = () => `203.0.113.${(contatore++ % 120) + 120}`;

interface Corsa {
  readonly stato: number;
  readonly corpo: Record<string, unknown>;
  readonly contatti: readonly Contatto[];
  readonly registri: readonly string[];
}

const chiama = async (
  percorso: string,
  corpoRichiesta: Record<string, unknown>,
  opzioni?: Parameters<typeof reteFinta>[0] & { readonly utente?: string },
): Promise<Corsa> => {
  const { spia, contatti } = reteFinta(opzioni);
  const fetchVero = globalThis.fetch;
  const tokenPrima = process.env.HF_TOKEN;
  const chiavePrima = process.env.HUGGINGFACE_API_KEY;
  const registri: string[] = [];
  const info = console.info;
  const warn = console.warn;
  const raccogli =
    (etichetta: string) =>
    (...parti: unknown[]) => {
      registri.push(`${etichetta} ${parti.map((p) => String(p)).join(" ")}`);
    };

  globalThis.fetch = spia;
  process.env.HF_TOKEN = TOKEN_FINTO;
  delete process.env.HUGGINGFACE_API_KEY;
  console.info = raccogli("info");
  console.warn = raccogli("warn");

  try {
    const risposta = await app.request(percorso, {
      method: "POST",
      headers: {
        cookie: await cookieDiSessione(opzioni?.utente),
        "content-type": "application/json",
        "x-forwarded-for": indirizzoNuovo(),
        host: "localhost",
      },
      body: JSON.stringify(corpoRichiesta),
    });
    const corpo = (await risposta.json()) as Record<string, unknown>;
    return { stato: risposta.status, corpo, contatti, registri };
  } finally {
    globalThis.fetch = fetchVero;
    console.info = info;
    console.warn = warn;
    if (tokenPrima === undefined) delete process.env.HF_TOKEN;
    else process.env.HF_TOKEN = tokenPrima;
    if (chiavePrima !== undefined) process.env.HUGGINGFACE_API_KEY = chiavePrima;
  }
};

// ═════════════════════════════════════════════════════════════════════════════
describe("le due fasi: la prima non aspetta, la seconda non riaccoda", () => {
  it("⚠️ l'accodamento tocca UN indirizzo solo, e non è il flusso", async () => {
    const corsa = await chiama("/ai/generate-image/avvia", {
      prompt: "un faro sulla scogliera al tramonto",
      ratio: "quadrato",
    });

    assert.equal(corsa.stato, 200);
    assert.equal(
      typeof corsa.corpo.lavoro,
      "string",
      "l'accodamento non ha consegnato nessun biglietto",
    );

    // ⚠️ QUESTA È LA PROVA CHE CONTA. Se la prima chiamata aprisse anche il
    // flusso, tornerebbe a essere un'attesa — cioè il difetto di partenza.
    assert.equal(corsa.contatti.length, 1, "la prima fase ha contattato più di un indirizzo");
    assert.equal(corsa.contatti[0].metodo, "POST");
    assert.equal(corsa.contatti[0].host, SPACE_HOST);
    assert.equal(corsa.contatti[0].percorso, "/gradio_api/call/infer");
    assert.equal(corsa.contatti[0].autorizzazione, "bearer");
    assert.ok(
      !corsa.contatti.some((c) => c.percorso.includes("/call/infer/")),
      "la prima fase ha aperto il flusso: allora aspetta, e il muro resta",
    );
  });

  it("l'accodamento dice per quanto resteremo in ascolto, e il numero non è scritto a mano", async () => {
    const corsa = await chiama("/ai/generate-image/avvia", {
      prompt: "una barca rossa su un lago calmo",
    });
    // Il numero arriva dalle scadenze del modulo, non da una costante ricopiata
    // nella pagina: è la ragione per cui «10–30 secondi» era falso e nessuno se
    // ne accorgeva.
    assert.equal(corsa.corpo.attesaMassimaMs, SCADENZA_RITIRO_MS);
  });

  it("il ritiro consegna l'immagine SENZA mandare nessun POST", async () => {
    const avvio = await chiama("/ai/generate-image/avvia", { prompt: "un gatto blu" });
    const lavoro = String(avvio.corpo.lavoro);

    const ritiro = await chiama("/ai/generate-image/ritira", { lavoro });
    assert.equal(ritiro.stato, 200);
    assert.equal(
      typeof ritiro.corpo.data === "string" && (ritiro.corpo.data as string).startsWith("data:"),
      true,
      `il ritiro non ha consegnato l'immagine: ${JSON.stringify(ritiro.corpo).slice(0, 200)}`,
    );

    // ⚠️ NESSUN POST. Un POST qui vorrebbe dire una SECONDA generazione sulla
    // quota ZeroGPU condivisa, per un disegno che è già stato chiesto.
    assert.equal(
      ritiro.contatti.filter((c) => c.metodo === "POST").length,
      0,
      "il ritiro ha riaccodato il lavoro: quota condivisa spesa due volte",
    );
    assert.deepEqual(
      ritiro.contatti.map((c) => `${c.metodo} ${c.percorso}`),
      [
        "GET /gradio_api/call/infer/ev-due-fasi",
        "GET /gradio_api/file=/tmp/gradio/x.png",
      ],
    );
  });

  it("le due fasi scrivono nel registro CHI erano: senza la fase, i tempi non si leggono", async () => {
    const avvio = await chiama("/ai/generate-image/avvia", { prompt: "un molo di legno" });
    const rigaAvvio = avvio.registri.find((r) => r.includes("[immagini] tempi"));
    assert.ok(rigaAvvio, "l'accodamento non ha scritto la riga dei tempi");
    assert.match(rigaAvvio, /fase=accodamento/);

    const ritiro = await chiama("/ai/generate-image/ritira", {
      lavoro: String(avvio.corpo.lavoro),
    });
    const rigaRitiro = ritiro.registri.find((r) => r.includes("[immagini] tempi"));
    assert.ok(rigaRitiro, "il ritiro non ha scritto la riga dei tempi");
    assert.match(rigaRitiro, /fase=ritiro/);
    // ⚠️ Il controllo positivo del segreto: la riga esiste, è lunga, e il token
    // non c'è. Senza il controllo di lunghezza, una riga vuota sarebbe verde.
    assert.ok(rigaRitiro.length > 60);
    assert.ok(!rigaRitiro.includes(TOKEN_FINTO));
  });

  it("un accodamento rifiutato non consegna nessun biglietto, e dice perché", async () => {
    const corsa = await chiama(
      "/ai/generate-image/avvia",
      { prompt: "un ponte di ferro" },
      { statoChiamata: 503 },
    );
    assert.equal(corsa.corpo.lavoro, undefined);
    assert.match(String(corsa.corpo.error), /invio-rifiutato/);
  });

  it("un flusso che non porta nessun file torna il motivo, non un silenzio", async () => {
    const avvio = await chiama("/ai/generate-image/avvia", { prompt: "una duna" });
    const ritiro = await chiama(
      "/ai/generate-image/ritira",
      { lavoro: String(avvio.corpo.lavoro) },
      { flussoMuto: true },
    );
    assert.equal(ritiro.corpo.data, "");
    assert.match(String(ritiro.corpo.error), /errore-nel-flusso/);
    // ⚠️ E il registro segna l'esito AMBIGUO: essere arrivati al ritiro vuol
    // dire che lo Space aveva accettato, quindi la GPU può essere stata spesa
    // senza che nessuno ricevesse niente. È la riga con cui si riconcilia.
    const ambiguo = ritiro.registri.find((r) => r.includes("esito=ambiguo"));
    assert.ok(ambiguo, "nessuna riga di esito ambiguo dopo un ritiro fallito");
    assert.match(ambiguo, /submit=1/);
    assert.match(ambiguo, /codice=200/);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
describe("il biglietto del lavoro: firmato, di questa persona, e corto di vita", () => {
  const LAVORO = {
    utente: "chi-ha-chiesto",
    evento: "ev-1",
    width: 1216,
    height: 688,
    label: "Orizzontale 16:9",
    prompt: "un faro",
    codice: 200,
  };

  it("CONTROLLO POSITIVO: un biglietto valido si rilegge intero", () => {
    const letto = leggiBigliettoLavoro(creaBigliettoLavoro(LAVORO), LAVORO.utente);
    assert.deepEqual(letto, LAVORO);
  });

  it("il biglietto di un altro non vale in questa sessione", () => {
    assert.equal(
      leggiBigliettoLavoro(creaBigliettoLavoro(LAVORO), "qualcun-altro"),
      null,
    );
  });

  it("scaduto vuol dire scaduto", () => {
    const nato = 1_000_000;
    const biglietto = creaBigliettoLavoro(LAVORO, nato);
    assert.ok(leggiBigliettoLavoro(biglietto, LAVORO.utente, nato + DURATA_LAVORO_MS - 1));
    assert.equal(
      leggiBigliettoLavoro(biglietto, LAVORO.utente, nato + DURATA_LAVORO_MS + 1),
      null,
    );
  });

  it("⚠️ riscrivere le misure non spegne il controllo della proporzione", () => {
    const biglietto = creaBigliettoLavoro(LAVORO);
    const [payload, firma] = biglietto.split(".");
    const manomesso = JSON.parse(Buffer.from(payload, "base64url").toString());
    manomesso.width = 512;
    const rifatto = `${Buffer.from(JSON.stringify(manomesso)).toString("base64url")}.${firma}`;
    assert.equal(leggiBigliettoLavoro(rifatto, LAVORO.utente), null);
  });

  it("una firma inventata non passa", () => {
    const [payload] = creaBigliettoLavoro(LAVORO).split(".");
    assert.equal(leggiBigliettoLavoro(`${payload}.firmafinta`, LAVORO.utente), null);
  });

  it("la rotta rifiuta un biglietto non valido con parole, non con un 500", async () => {
    const corsa = await chiama("/ai/generate-image/ritira", { lavoro: "non-un-biglietto" });
    assert.equal(corsa.stato, 422);
    assert.equal(corsa.corpo.error, "biglietto-non-valido");
    assert.match(String(corsa.corpo.messaggio), /Rilancia la generazione/);
    // Nessuna rete toccata: un biglietto illeggibile non deve costare una
    // connessione allo Space.
    assert.equal(corsa.contatti.length, 0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
describe("le scadenze stanno sotto il muro della piattaforma", () => {
  it("⚠️ il muro si LEGGE dalla rotta, non si ricopia qui", () => {
    const rotta = readFileSync("src/app/api/[[...route]]/route.ts", "utf8");
    const trovato = /export const maxDuration = (\d+)/.exec(rotta);
    assert.ok(trovato, "non trovo più `maxDuration` in route.ts");
    const muroMs = Number(trovato[1]) * 1_000;

    // La prima fase: solo l'invio, e deve starci con enorme margine.
    assert.ok(
      SCADENZE_RITIRO.invioMs < muroMs / 2,
      `l'accodamento (${SCADENZE_RITIRO.invioMs} ms) non è più «un attimo» sotto un muro di ${muroMs} ms`,
    );

    // La seconda fase: attesa + scaricamento, e ciò che resta serve a misurare
    // il file, conservarlo, contarlo e rispondere. Dieci secondi è il minimo
    // che questo progetto si è dato, ed è scritto anche in `flux-space.ts`.
    assert.ok(
      SCADENZA_RITIRO_MS + 10_000 <= muroMs,
      `il ritiro (${SCADENZA_RITIRO_MS} ms) non lascia dieci secondi alla consegna sotto ${muroMs} ms`,
    );
  });

  it("il ritiro aspetta PIÙ di quanto aspettava la vecchia chiamata unica", async () => {
    const { SCADENZE_SPACE } = await import("@/lib/server/flux-space");
    assert.ok(
      SCADENZE_RITIRO.flussoMs > SCADENZE_SPACE.flussoMs,
      "spezzare in due non ha comprato nemmeno un secondo di attesa in più",
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
describe("le due fasi, viste dal modulo (senza rete e senza rotta)", () => {
  /**
   * Una rete che non risponde MAI — la fila che non si muove.
   *
   * ⚠️ Ascolta il segnale e tiene sveglio il ciclo con un timer, come in
   * `flux-space-106.test.ts`. Una promessa che non si risolve e basta fa morire
   * la prova con «Promise resolution is still pending but the event loop has
   * already resolved» **prima** che la sveglia suoni: un rosso che sembra un
   * difetto del codice e non lo è. In produzione non succede, perché c'è una
   * connessione vera che tiene sveglio il ciclo da sé.
   */
  const reteMuta = ((_input: unknown, init?: RequestInit) =>
    new Promise<Response>((_risolvi, rifiuta) => {
      const tenutoSveglio = setTimeout(
        () => rifiuta(new Error("nessuna risposta, e nessuna sveglia ha suonato")),
        5_000,
      );
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(tenutoSveglio);
        rifiuta(new Error("interrotta dal segnale"));
      });
    })) as unknown as typeof fetch;

  const LAMPO = { invioMs: 25, flussoMs: 25, scaricamentoMs: 25 };

  it("un accodamento che non risponde lo molliamo NOI, e il registro lo dice", async () => {
    const esito = await accodaSuSpace(
      { prompt: "x", token: "t", width: 1024, height: 1024 },
      { fetch: reteMuta, scadenze: LAMPO },
    );
    assert.equal(esito.stato, "non-accodato");
    if (esito.stato !== "non-accodato") return;
    assert.equal(esito.motivo, "invio-scaduto");
    assert.equal(esito.tempi.mollatoDaNoi, true);
  });

  it("un ritiro senza nome del lavoro non tocca la rete", async () => {
    let toccata = false;
    const spia: typeof fetch = async () => {
      toccata = true;
      return new Response("", { status: 200 });
    };
    const esito = await ritiraDaSpace({ evento: "", token: "t" }, { fetch: spia });
    assert.equal(esito.stato, "non-arrivata");
    if (esito.stato !== "non-arrivata") return;
    assert.equal(esito.motivo, "senza-evento");
    assert.equal(toccata, false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
describe("che cosa legge chi aspetta", () => {
  it("nessuna fase promette, e nessuna inventa un numero", () => {
    for (const fase of FASI_ATTESA) {
      const senza = fraseDiAttesa(fase);
      assert.ok(senza.length > 20, `la frase di «${fase}» è vuota`);
      // ⛔ Le parole che il 22 agosto erano bugie, e le loro parenti.
      assert.doesNotMatch(senza, /ci siamo quasi|10–30|quasi pront|fra pochi second/i);
      // Senza il numero dal servitore, non ne compare uno inventato.
      assert.doesNotMatch(senza, /\d+\s*second/i);
    }
  });

  it("l'attesa AMMETTE di non sapere quanto durerà", () => {
    const frase = fraseDiAttesa("in-attesa", 49);
    assert.match(frase, /non lo sappiamo/i);
    // Il numero c'è solo quando ce lo dice chi lo conosce, ed è quello.
    assert.match(frase, /49 secondi/);
  });

  it("la pagina chiama le DUE rotte, e non più quella unica", () => {
    const client = readFileSync(
      "src/app/(marketing)/genera-immagini/genera-client.tsx",
      "utf8",
    );
    // (453) Il MEZZO è cambiato, non la mappa: le due rotte ora si leggono
    // nelle stringhe che il condotto (`postaAi`) spedisce. `[^()]*` attraversa
    // il parametro di tipo del generico; l'intenzione della prova resta quella
    // di sempre: due rotte, non la rotta unica.
    assert.match(client, /postaAi[^()]*\(\s*"\/api\/ai\/generate-image\/avvia"/);
    assert.match(client, /postaAi[^()]*\(\s*"\/api\/ai\/generate-image\/ritira"/);
    // ⚠️ Non deve restare la chiamata vecchia: quella sbatte contro il muro, e
    // due strade per la stessa cosa vorrebbero dire che una delle due mente.
    assert.doesNotMatch(client, /postaAi[^()]*\(\s*"\/api\/ai\/generate-image",/);
    // E nessun fetch grezzo alle due fasi: il trasporto è del condotto.
    assert.doesNotMatch(client, /fetch\("\/api\/ai\/generate-image/);
  });
});
