// ─────────────────────────────────────────────────────────────────────────────
// LO SPACE UFFICIALE È LA STRADA, E NESSUN FORNITORE A PAGAMENTO VIENE
// CHIAMATO DA SOLO (voce 106, 17/8).
//
// ── PERCHÉ QUESTO FILE ESISTE, E PERCHÉ NON CERCA STRINGHE NEL SORGENTE ─────
// La voce 106 è già stata «chiusa» due volte da prove che guardavano il testo
// del codice — `SORGENTE_ROTTA.includes("provider: FAL.id")` e simili. Una
// ricerca testuale non sa **chi viene contattato**: resta verde se il campo
// resta scritto e il router porta altrove, e resta verde se qualcuno scrive la
// riga giusta in una funzione che nessuno chiama. È esattamente la classe di
// prova che ha lasciato passare il difetto.
//
// Qui la rotta VERA viene chiamata, e l'unica cosa finta è la rete: un `fetch`
// sostituito che REGISTRA ogni indirizzo contattato. La domanda della voce —
// «chi genera l'immagine?» — diventa così una misura, non una lettura.
//
// ⚠️ IL TOKEN NON ENTRA MAI NEI REGISTRI DI QUESTO FILE. La spia non conserva
// il valore di `Authorization`: ne conserva la FORMA (`bearer` / `vuoto` /
// `assente`). Non è disciplina, è una cosa che la spia non può fare, perché il
// valore lo butta via prima di metterlo nell'elenco.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";
import sharp from "sharp";

import aiApp from "@/app/api/[[...route]]/ai";
import { IMAGE_RATIOS } from "@/lib/image-prompt";
import { OSPITI_A_CONSUMO } from "@/lib/fornitori-immagine";
import {
  generaConSpace,
  leggiFlusso,
  rigaDeiTempi,
  spiegaGuastoSpace,
  MOTIVI_SPACE,
  SCADENZA_TOTALE_MS,
  SCADENZE_SPACE,
  SPACE_HOST as SPACE_HOST_DEL_MODULO,
} from "@/lib/server/flux-space";

const SEGRETO = "prova-locale-voce-106-non-per-produzione";
const COOKIE = "authjs.session-token";

/**
 * ⚠️ L'indirizzo è scritto QUI per esteso, e non importato, apposta.
 *
 * Se lo prendessi dal modulo, una modifica che sbaglia l'indirizzo cambierebbe
 * il codice e la prova insieme, e la prova resterebbe verde. Scritto a mano è
 * l'unico posto in cui l'host è affermato invece che copiato — e il caso qui
 * sotto verifica che il modulo dica la stessa cosa.
 */
const SPACE_HOST = "black-forest-labs-flux-1-schnell.hf.space";

/**
 * Il token finto è una stringa RICONOSCIBILE apposta: serve a cercarla in tutto
 * ciò che esce (registri e corpo della risposta) e pretendere che non ci sia.
 */
const TOKEN_FINTO = "hf_finto-di-prova-106-QUESTO-NON-DEVE-MAI-USCIRE";

/**
 * Gli indirizzi che una generazione «diretta e gratuita» non deve toccare.
 *
 * ⚠️ NON sono riscritti qui: si leggono da `lib/fornitori-immagine.ts`, dove
 * stanno accanto alla ragione per cui sono vietati. Due copie dello stesso
 * elenco divergono, e il giorno in cui divergono questa prova continua a dire
 * di sorvegliare una cosa che nessuno vieta più.
 */
const OSPITI_A_PAGAMENTO = OSPITI_A_CONSUMO;

/** Ciò che la spia conserva di una chiamata. Mai il valore dell'autorizzazione. */
interface Contatto {
  readonly metodo: string;
  readonly host: string;
  readonly percorso: string;
  readonly autorizzazione: "bearer" | "vuoto" | "assente";
  readonly corpo: unknown;
}

const formaAutorizzazione = (valore: string | null): Contatto["autorizzazione"] => {
  if (valore === null) return "assente";
  // Solo la FORMA: `startsWith` non copia il segreto da nessuna parte, e ciò
  // che resta nell'elenco è una parola di tre valori possibili.
  if (valore.startsWith("Bearer ") && valore.length > "Bearer ".length) return "bearer";
  return "vuoto";
};

const immagineVera = (width: number, height: number): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 8, g: 40, b: 90 } },
  })
    .png()
    .toBuffer();

/**
 * La rete finta.
 *
 * Lo Space risponde come risponde davvero (POST → `event_id`, SSE → il file,
 * download → i byte). Ogni ALTRO indirizzo riceve un 402: un rifiuto esplicito,
 * cioè il caso più favorevole possibile al codice vecchio — se anche così viene
 * contattato, è perché la rotta lo cerca per prima.
 */
const reteFinta = (opzioni?: {
  readonly misuraProdotta?: (chiesta: { width: number; height: number }) => {
    width: number;
    height: number;
  };
  readonly sse?: (chiesta: { width: number; height: number }) => string;
  readonly statoChiamata?: number;
  readonly statoFlusso?: number;
  readonly statoDownload?: number;
  readonly eventoSenzaId?: boolean;
  /** Lo scaricamento riesce, ma quei byte non sono un'immagine. */
  readonly byteRotti?: boolean;
  /** L'indirizzo che lo Space dichiara per il file. Il caso ostile passa di qui. */
  readonly urlDelFile?: string;
}) => {
  const contatti: Contatto[] = [];

  const spia: typeof fetch = async (input, init) => {
    const url = new URL(
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    );
    const metodo = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const intestazioni = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    );
    let corpo: unknown = null;
    if (typeof init?.body === "string") {
      try {
        corpo = JSON.parse(init.body);
      } catch {
        corpo = init.body;
      }
    }
    contatti.push({
      metodo,
      host: url.host,
      percorso: url.pathname,
      autorizzazione: formaAutorizzazione(intestazioni.get("authorization")),
      corpo,
    });

    if (url.host !== SPACE_HOST) {
      // 402 sta in `CODICI_DI_RIFIUTO`: «ha detto no senza accettare niente».
      return new Response(JSON.stringify({ error: "fornitore-non-disponibile" }), {
        status: 402,
        headers: { "content-type": "application/json" },
      });
    }

    // ── Lo Space, nelle sue tre tappe ──
    if (metodo === "POST" && url.pathname.endsWith("/gradio_api/call/infer")) {
      if (opzioni?.statoChiamata && opzioni.statoChiamata !== 200) {
        return new Response("no", { status: opzioni.statoChiamata });
      }
      return new Response(
        JSON.stringify(opzioni?.eventoSenzaId ? {} : { event_id: "ev-106" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    if (metodo === "GET" && url.pathname.includes("/gradio_api/call/infer/")) {
      if (opzioni?.statoFlusso && opzioni.statoFlusso !== 200) {
        return new Response("no", { status: opzioni.statoFlusso });
      }
      const chiesta = misuraChiesta(contatti);
      const indirizzo =
        opzioni?.urlDelFile ?? `https://${SPACE_HOST}/gradio_api/file=/tmp/gradio/x.png`;
      const testo =
        opzioni?.sse?.(chiesta) ??
        [
          "event: generating",
          "data: null",
          "",
          "event: complete",
          `data: [{"path":"/tmp/gradio/x.png","url":${JSON.stringify(indirizzo)},"mime_type":"image/png"},7]`,
          "",
        ].join("\n");
      return new Response(testo, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    }

    if (metodo === "GET" && url.pathname.includes("/gradio_api/file=")) {
      if (opzioni?.statoDownload && opzioni.statoDownload !== 200) {
        return new Response("no", { status: opzioni.statoDownload });
      }
      if (opzioni?.byteRotti) {
        return new Response("non sono un'immagine", {
          status: 200,
          headers: { "content-type": "image/png" },
        });
      }
      const chiesta = misuraChiesta(contatti);
      const prodotta = opzioni?.misuraProdotta?.(chiesta) ?? chiesta;
      const bytes = await immagineVera(prodotta.width, prodotta.height);
      return new Response(new Uint8Array(bytes), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }

    return new Response("non previsto", { status: 404 });
  };

  return { spia, contatti };
};

/** Le misure che la rotta ha CHIESTO allo Space, lette dal corpo del POST. */
const misuraChiesta = (contatti: readonly Contatto[]) => {
  const invio = [...contatti]
    .reverse()
    .find((c) => c.metodo === "POST" && c.host === SPACE_HOST);
  const dati = (invio?.corpo as { data?: unknown[] } | undefined)?.data;
  return {
    width: Number(dati?.[3] ?? 0),
    height: Number(dati?.[4] ?? 0),
  };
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

const cookieDiSessione = async () => {
  const token = await encode({
    token: { sub: "utente-prova-106", id: "utente-prova-106" },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

/**
 * ⚠️ UN INDIRIZZO DIVERSO PER OGNI CHIAMATA. Il tetto a raffica della rotta è
 * 8 ogni 15 minuti **per indirizzo**: con un indirizzo solo, dalla nona prova in
 * poi questo file diventerebbe rosso per il motivo sbagliato. La gamma
 * `203.0.113.*` è quella riservata alla documentazione (RFC 5737): non è di
 * nessuno e non pesta i piedi alle altre prove che girano insieme.
 */
let contatore = 0;
const indirizzoNuovo = () => `203.0.113.${(contatore++ % 200) + 10}`;

interface Corsa {
  readonly stato: number;
  readonly corpo: Record<string, unknown>;
  readonly contatti: readonly Contatto[];
  readonly registri: readonly string[];
}

/** Una chiamata vera alla rotta vera, con la rete finta e i registri catturati. */
const generaDavvero = async (
  ratio: string,
  opzioni?: Parameters<typeof reteFinta>[0],
): Promise<Corsa> => {
  const { spia, contatti } = reteFinta(opzioni);
  const fetchVero = globalThis.fetch;
  const tokenPrima = process.env.HF_TOKEN;
  const chiavePrima = process.env.HUGGINGFACE_API_KEY;
  const registri: string[] = [];
  const info = console.info;
  const warn = console.warn;
  const error = console.error;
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
  console.error = raccogli("error");

  try {
    const risposta = await app.request("/ai/generate-image", {
      method: "POST",
      headers: {
        cookie: await cookieDiSessione(),
        "content-type": "application/json",
        "x-forwarded-for": indirizzoNuovo(),
        host: "localhost",
      },
      body: JSON.stringify({ prompt: "una barca rossa su un lago calmo", ratio }),
    });
    const corpo = (await risposta.json()) as Record<string, unknown>;
    return { stato: risposta.status, corpo, contatti, registri };
  } finally {
    globalThis.fetch = fetchVero;
    console.info = info;
    console.warn = warn;
    console.error = error;
    if (tokenPrima === undefined) delete process.env.HF_TOKEN;
    else process.env.HF_TOKEN = tokenPrima;
    if (chiavePrima !== undefined) process.env.HUGGINGFACE_API_KEY = chiavePrima;
  }
};

/** Solo i contatti verso i generatori d'immagini: il database non c'entra. */
const contattiDiGenerazione = (contatti: readonly Contatto[]) =>
  contatti.filter(
    (c) => c.host === SPACE_HOST || OSPITI_A_PAGAMENTO.includes(c.host),
  );

// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO DA SOLO — senza rotta, senza sessione, senza rete.
// ─────────────────────────────────────────────────────────────────────────────
describe("il modulo dello Space, preso da solo", () => {
  it("l'indirizzo del modulo è quello scritto a mano in questo file", () => {
    assert.equal(SPACE_HOST_DEL_MODULO, SPACE_HOST);
  });

  it("l'indirizzo dello Space non è nessuno di quelli a consumo", () => {
    assert.equal(OSPITI_A_PAGAMENTO.includes(SPACE_HOST_DEL_MODULO), false);
  });

  it("senza token non tocca la rete nemmeno una volta", async () => {
    let chiamate = 0;
    const esito = await generaConSpace(
      { prompt: "una barca", token: "", width: 1024, height: 1024 },
      {
        fetch: (async () => {
          chiamate += 1;
          return new Response("", { status: 200 });
        }) as unknown as typeof fetch,
      },
    );
    assert.equal(chiamate, 0, "un `fetch` partito senza credenziale è una richiesta anonima");
    assert.equal(esito.stato, "non-arrivata");
    assert.equal(esito.stato === "non-arrivata" ? esito.motivo : null, "senza-token");
  });

  it("il flusso si legge per BLOCCHI: l'evento non si perde", () => {
    const blocchi = leggiFlusso(
      ["event: generating", "data: null", "", "event: error", 'data: "GPU aborted"', ""].join("\n"),
    );
    assert.deepEqual(
      blocchi.map((b) => b.evento),
      ["generating", "error"],
      "senza il nome dell'evento, «si è rotto» e «non ha consegnato» sono lo stesso silenzio",
    );
  });

  it("fra due file nel flusso vince l'ULTIMO: l'anteprima non è il risultato", async () => {
    const scaricati: string[] = [];
    const esito = await generaConSpace(
      { prompt: "una barca", token: "t", width: 512, height: 512 },
      {
        fetch: (async (input: string | URL | Request, init?: RequestInit) => {
          const href = typeof input === "string" ? input : String(input);
          const metodo = (init?.method ?? "GET").toUpperCase();
          if (metodo === "POST") {
            return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
          }
          if (href.includes("/call/infer/")) {
            return new Response(
              [
                "event: generating",
                `data: [{"url":"https://${SPACE_HOST}/gradio_api/file=/tmp/anteprima.png"},1]`,
                "",
                "event: complete",
                `data: [{"url":"https://${SPACE_HOST}/gradio_api/file=/tmp/finale.png"},2]`,
                "",
              ].join("\n"),
              { status: 200 },
            );
          }
          scaricati.push(href);
          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { "content-type": "image/png" },
          });
        }) as unknown as typeof fetch,
      },
    );
    assert.equal(esito.stato, "arrivata");
    assert.deepEqual(
      scaricati.map((u) => u.split("file=")[1]),
      ["/tmp/finale.png"],
      "scaricata l'anteprima invece del risultato: l'immagine sarebbe a metà disegno",
    );
  });

  it("ogni motivo ha una frase propria, e la parola in codice in coda", () => {
    // ⚠️ L'ELENCO NON SI RICOPIA PIÙ QUI DENTRO (22/8/2026). La versione
    // precedente lo teneva scritto a mano e ne aveva dimenticato uno —
    // `file-non-attendibile`, che è il motivo che protegge la credenziale:
    // la sua frase non è mai stata verificata da nessuno, per giorni. Adesso
    // si gira sull'elenco del modulo, quindi un motivo nuovo entra qui il
    // giorno in cui nasce.
    const motivi = MOTIVI_SPACE;
    // CONTROLLO POSITIVO dell'elenco: girare su un array svuotato darebbe zero
    // casi e verde pieno.
    assert.ok(motivi.length >= 12, "l'elenco dei motivi si è accorciato da solo");
    for (const atteso of ["invio-scaduto", "flusso-scaduto", "scaricamento-scaduto"]) {
      assert.ok(
        (motivi as readonly string[]).includes(atteso),
        `«${atteso}» è sparito: i tempi scaduti tornano a essere un unico silenzio`,
      );
    }
    const frasi = motivi.map((m) => spiegaGuastoSpace(m));
    assert.equal(
      new Set(frasi).size,
      motivi.length,
      "due guasti con la stessa frase mandano a indovinare",
    );
    for (const [i, frase] of frasi.entries()) {
      assert.ok(frase.includes(motivi[i]), `«${motivi[i]}» non compare nella sua frase`);
      assert.ok(frase.length > 30, "una frase corta è un errore generico travestito");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("CONTROLLO POSITIVO: la rotta vera è montata e la rete finta la serve", () => {
  it("senza sessione risponde 401, quindi non stiamo chiamando il vuoto", async () => {
    const risposta = await app.request("/ai/generate-image", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": indirizzoNuovo(),
        host: "localhost",
      },
      body: JSON.stringify({ prompt: "una barca rossa", ratio: "quadrato" }),
    });
    assert.equal(risposta.status, 401, "401 atteso: se fosse 404 la rotta non è montata");
  });

  it("con la sessione l'immagine arriva davvero: il banco sa produrre un verde", async () => {
    const corsa = await generaDavvero("quadrato");
    assert.equal(corsa.stato, 200, `atteso 200, arrivato ${corsa.stato}`);
    assert.match(String(corsa.corpo.data ?? ""), /^data:image\//);
    assert.equal(corsa.corpo.width, 1024);
    assert.equal(corsa.corpo.height, 1024);
  });
});

// ── IL DIFETTO ROSSO DELLA VOCE ────────────────────────────────────────────
describe("nessun fornitore a pagamento viene contattato da solo", () => {
  it("lo Space è il PRIMO indirizzo di generazione toccato, non il secondo", async () => {
    const corsa = await generaDavvero("orizzontale");
    const generazione = contattiDiGenerazione(corsa.contatti);
    assert.ok(generazione.length > 0, "nessun generatore contattato: il banco non misura niente");
    assert.equal(
      generazione[0].host,
      SPACE_HOST,
      `il primo generatore contattato è «${generazione[0].host}»: lo Space non è il primario`,
    );
  });

  it("nessuno degli indirizzi a pagamento compare fra i contatti", async () => {
    const corsa = await generaDavvero("orizzontale");
    const paganti = corsa.contatti
      .map((c) => c.host)
      .filter((host) => OSPITI_A_PAGAMENTO.includes(host));
    assert.deepEqual(
      [...new Set(paganti)],
      [],
      "una generazione «diretta e gratuita» non contatta nessun Inference Provider",
    );
  });

  it("il registro dice che ha risposto lo Space, non fal-ai", async () => {
    const corsa = await generaDavvero("orizzontale");
    const riga = corsa.registri.find((r) => r.includes("[immagini] fornitore="));
    assert.ok(riga, "manca la riga di registro: non si saprebbe chi ha risposto");
    assert.match(riga, /fornitore=space-flux-schnell/);
    assert.equal(
      /fornitore=fal-ai/.test(riga),
      false,
      "il registro nomina fal-ai: o ha risposto lui, o la riga mente",
    );
  });
});

// ── I CINQUE PRESET, MISURATI ──────────────────────────────────────────────
describe("i cinque preset arrivano allo Space con le misure esatte", () => {
  for (const preset of IMAGE_RATIOS) {
    it(`«${preset.label}» chiede ${preset.width}×${preset.height} e li riceve`, async () => {
      const corsa = await generaDavvero(preset.id);
      const invio = corsa.contatti.find(
        (c) => c.metodo === "POST" && c.host === SPACE_HOST,
      );
      assert.ok(invio, "nessun invio allo Space");
      const dati = (invio.corpo as { data?: unknown[] }).data;
      assert.ok(Array.isArray(dati), "il corpo dello Space è posizionale: serve `data`");
      // infer(prompt, seed, randomize_seed, width, height, num_inference_steps)
      assert.equal(typeof dati[0], "string", "il prompt sta in posizione 0");
      assert.equal(typeof dati[1], "number", "il seed sta in posizione 1");
      assert.equal(typeof dati[2], "boolean", "randomize_seed sta in posizione 2");
      assert.equal(dati[3], preset.width, "la larghezza chiesta non è quella del preset");
      assert.equal(dati[4], preset.height, "l'altezza chiesta non è quella del preset");
      assert.equal(typeof dati[5], "number", "i passi stanno in posizione 5");

      assert.equal(corsa.stato, 200, "il preset deve arrivare fino in fondo");
      assert.equal(corsa.corpo.width, preset.width);
      assert.equal(corsa.corpo.height, preset.height);
    });
  }
});

// ── L'AUTORIZZAZIONE, SENZA LEGGERNE IL VALORE ─────────────────────────────
describe("l'autorizzazione c'è, e il token non esce da nessuna parte", () => {
  it("tutte e tre le tappe dello Space portano un Bearer", async () => {
    const corsa = await generaDavvero("verticale");
    const tappe = corsa.contatti.filter((c) => c.host === SPACE_HOST);
    assert.equal(tappe.length, 3, "attese tre tappe: invio, flusso, scaricamento");
    for (const tappa of tappe) {
      assert.equal(
        tappa.autorizzazione,
        "bearer",
        `la tappa ${tappa.metodo} ${tappa.percorso} è partita senza autorizzazione`,
      );
    }
  });

  it("il token non compare nei registri né nel corpo della risposta", async () => {
    const corsa = await generaDavvero("verticale");
    for (const riga of corsa.registri) {
      assert.equal(riga.includes(TOKEN_FINTO), false, `il token è finito in un registro: ${riga}`);
    }
    assert.equal(
      JSON.stringify(corsa.corpo).includes(TOKEN_FINTO),
      false,
      "il token è finito nella risposta",
    );
  });

  it("senza token non parte NIENTE: zero contatti di rete", async () => {
    const fetchVero = globalThis.fetch;
    const tokenPrima = process.env.HF_TOKEN;
    const chiavePrima = process.env.HUGGINGFACE_API_KEY;
    const { spia, contatti } = reteFinta();
    globalThis.fetch = spia;
    delete process.env.HF_TOKEN;
    delete process.env.HUGGINGFACE_API_KEY;
    try {
      const risposta = await app.request("/ai/generate-image", {
        method: "POST",
        headers: {
          cookie: await cookieDiSessione(),
          "content-type": "application/json",
          "x-forwarded-for": indirizzoNuovo(),
          host: "localhost",
        },
        body: JSON.stringify({ prompt: "una barca rossa", ratio: "quadrato" }),
      });
      assert.equal(risposta.status, 200);
      assert.deepEqual(await risposta.json(), { data: "" });
      assert.deepEqual(
        contattiDiGenerazione(contatti),
        [],
        "senza token nessun generatore deve essere contattato",
      );
    } finally {
      globalThis.fetch = fetchVero;
      if (tokenPrima !== undefined) process.env.HF_TOKEN = tokenPrima;
      if (chiavePrima !== undefined) process.env.HUGGINGFACE_API_KEY = chiavePrima;
    }
  });
});

// ── I GUASTI: onesti, e senza una seconda generazione ──────────────────────
describe("quando lo Space non ce la fa, il guasto è onesto e non si rigenera", () => {
  const guasti = [
    { nome: "l'invio viene rifiutato", opzioni: { statoChiamata: 503 }, tappeAttese: 1 },
    { nome: "manca l'event_id", opzioni: { eventoSenzaId: true }, tappeAttese: 1 },
    { nome: "il flusso viene rifiutato", opzioni: { statoFlusso: 500 }, tappeAttese: 2 },
    {
      nome: "il flusso porta un errore",
      opzioni: {
        sse: () => ["event: error", 'data: "GPU task aborted"', ""].join("\n"),
      },
      tappeAttese: 2,
    },
    {
      nome: "il flusso non porta nessun file",
      opzioni: { sse: () => ["event: complete", "data: [null, 7]", ""].join("\n") },
      tappeAttese: 2,
    },
    { nome: "lo scaricamento fallisce", opzioni: { statoDownload: 404 }, tappeAttese: 3 },
  ] as const;

  for (const guasto of guasti) {
    it(`${guasto.nome}: 200 con l'errore dentro, e nessun altro fornitore`, async () => {
      const corsa = await generaDavvero("quadrato", guasto.opzioni);
      assert.equal(corsa.stato, 200, "il contratto della rotta resta 200 con `error`");
      assert.equal(corsa.corpo.data, "");
      assert.ok(
        typeof corsa.corpo.error === "string" && corsa.corpo.error.length > 0,
        "un guasto muto non è onesto: serve un motivo",
      );
      assert.deepEqual(
        corsa.contatti.map((c) => c.host).filter((h) => OSPITI_A_PAGAMENTO.includes(h)),
        [],
        "un guasto dello Space non autorizza a spendere altrove",
      );
      const tappe = corsa.contatti.filter((c) => c.host === SPACE_HOST);
      assert.equal(
        tappe.length,
        guasto.tappeAttese,
        `attese ${guasto.tappeAttese} tappe, contate ${tappe.length}: si sta riprovando`,
      );
    });
  }

  it("⛔ anche quando il ripiego È CONSENTITO, non esiste nessuna seconda strada", async () => {
    // ⚠️ QUESTO CASO COPRE UN BUCO DEGLI ALTRI SEI. Là lo Space fallisce con
    // 503/500/404, che `classificaFallimento` chiama «esito ambiguo»: il ripiego
    // non viene nemmeno interpellato, quindi una seconda strada nascosta lì
    // dentro resterebbe invisibile.
    //
    // 429 è diverso: sta in `CODICI_DI_RIFIUTO`, cioè «ha detto no senza aver
    // accettato niente» — ed è per giunta il caso VERO più frequente, la quota
    // ZeroGPU condivisa esaurita. Qui il ripiego viene chiamato davvero, e deve
    // restituire il nulla invece di aprire una spesa.
    const corsa = await generaDavvero("quadrato", { statoChiamata: 429 });
    assert.equal(corsa.stato, 200);
    assert.equal(corsa.corpo.data, "");
    assert.deepEqual(
      [...new Set(corsa.contatti.map((c) => c.host))].filter((h) => h !== SPACE_HOST),
      [],
      "il ripiego ha contattato qualcuno: esiste una seconda strada",
    );
    assert.equal(
      corsa.contatti.filter((c) => c.host === SPACE_HOST).length,
      1,
      "una sola tappa: nemmeno lo Space va richiamato una seconda volta",
    );
  });

  it("il motivo del guasto non è la stessa parola per tutti", async () => {
    const invio = await generaDavvero("quadrato", { statoChiamata: 503 });
    const scarico = await generaDavvero("quadrato", { statoDownload: 404 });
    assert.notEqual(
      invio.corpo.error,
      scarico.corpo.error,
      "due guasti diversi devono dare due motivi diversi, o il registro non serve",
    );
  });
});

// ── LA MISURA SBAGLIATA RESTA UN RIFIUTO ───────────────────────────────────
describe("una misura sbagliata dallo Space viene rifiutata, non aggiustata", () => {
  it("forma diversa: 422 «proporzione-sbagliata», nessuna seconda generazione", async () => {
    const corsa = await generaDavvero("orizzontale", {
      misuraProdotta: () => ({ width: 1024, height: 1024 }),
    });
    assert.equal(corsa.stato, 422);
    assert.equal(corsa.corpo.error, "proporzione-sbagliata");
    const tappe = corsa.contatti.filter((c) => c.host === SPACE_HOST);
    assert.equal(tappe.length, 3, "una sola generazione, anche quando si rifiuta");
    assert.deepEqual(
      corsa.contatti.map((c) => c.host).filter((h) => OSPITI_A_PAGAMENTO.includes(h)),
      [],
    );
  });

  it("stessa forma ma taglia più piccola: 422 «taglia-sbagliata»", async () => {
    // ⚠️ È il caso che una tolleranza sul rapporto non vede: 1024×768 ha lo
    // stesso rapporto di 1184×896 e un terzo di pixel in meno.
    const corsa = await generaDavvero("cartolina", {
      misuraProdotta: () => ({ width: 1024, height: 768 }),
    });
    assert.equal(corsa.stato, 422);
    assert.equal(corsa.corpo.error, "taglia-sbagliata");
  });

  it("byte illeggibili: 422 «non-misurabile», e non si riprova altrove", async () => {
    const corsa = await generaDavvero("quadrato", { byteRotti: true });
    assert.equal(corsa.stato, 422);
    assert.equal(corsa.corpo.error, "non-misurabile");
    const tappe = corsa.contatti.filter((c) => c.host === SPACE_HOST);
    assert.equal(tappe.length, 3, "i byte ci sono già: nessun secondo giro");
    assert.deepEqual(
      corsa.contatti.map((c) => c.host).filter((h) => OSPITI_A_PAGAMENTO.includes(h)),
      [],
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// L'INDIRIZZO DEL FILE ARRIVA DA FUORI, E NOI CI ALLEGHIAMO LA CREDENZIALE.
//
// ── IL DIFETTO CHE LE 29 PROVE PRECEDENTI NON VEDEVANO (17/8, revisione) ────
// Il flusso dello Space dichiara dove sta l'immagine. Quel campo è **dato di
// terzi**: lo sceglie il servizio, non noi. Il codice lo prendeva così com'era e
// ci faceva sopra un `fetch` **con `Authorization: Bearer <HF_TOKEN>`**.
//
// Quindi bastava una risposta ostile — uno Space compromesso, un proxy in mezzo,
// un aggiornamento sbagliato — con `"url":"https://evil.example/steal"`, e il
// token di produzione partiva verso quel server. Non è una fuga astratta: è la
// CREDENZIALE, spedita da noi, a chi l'ha chiesta.
//
// ⚠️ Le prove di prima non lo vedevano perché la rete finta rispondeva sempre
// con l'indirizzo giusto: misuravano il caso onesto. Un contratto di rete non si
// prova solo con la risposta che ti aspetti.
//
// ── LA REGOLA ───────────────────────────────────────────────────────────────
// Prima di allegare la credenziale, l'indirizzo si SMONTA con il parser di URL e
// si confronta pezzo per pezzo: `https:`, hostname ESATTAMENTE quello dello
// Space, nessuna userinfo, porta standard, percorso dei file. Niente `includes`,
// niente `endsWith`: un confronto per sottostringa è la trappola stessa, perché
// `<space>.evil.example` contiene il nome giusto e non è lui.
// ═════════════════════════════════════════════════════════════════════════════

/** I caratteri che in un terminale muovono il cursore o colorano il testo. */
// eslint-disable-next-line no-control-regex
const CARATTERI_DI_CONTROLLO = /[\u0000-\u001f\u007f]/;
const SPORCIZIA = "\u001b[31m\r\n\u0000";

/** Un banco per il MODULO: registra ogni indirizzo e ogni autorizzazione. */
const bancoModulo = (opzioni: {
  readonly sse: string;
  readonly invioLancia?: boolean;
  readonly invioNonJson?: boolean;
  readonly flussoLancia?: boolean;
  readonly downloadLancia?: boolean;
  readonly arrayBufferLancia?: boolean;
}) => {
  const contatti: Contatto[] = [];
  const fetchFinto = (async (input: unknown, init?: RequestInit) => {
    const url = new URL(
      typeof input === "string" ? input : input instanceof URL ? input.href : String(input),
    );
    const metodo = (init?.method ?? "GET").toUpperCase();
    const intestazioni = new Headers(init?.headers ?? undefined);
    contatti.push({
      metodo,
      host: url.host,
      percorso: url.pathname,
      autorizzazione: formaAutorizzazione(intestazioni.get("authorization")),
      corpo: null,
    });

    if (metodo === "POST") {
      if (opzioni.invioLancia) throw new TypeError("fetch failed");
      if (opzioni.invioNonJson) return new Response("<html>non json</html>", { status: 200 });
      return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
    }
    if (url.pathname.includes("/call/infer/")) {
      if (opzioni.flussoLancia) throw new TypeError("fetch failed");
      return new Response(opzioni.sse, { status: 200 });
    }
    if (opzioni.downloadLancia) throw new TypeError("fetch failed");
    if (opzioni.arrayBufferLancia) {
      const risposta = new Response(new Uint8Array([1]), { status: 200 });
      Object.defineProperty(risposta, "arrayBuffer", {
        value: () => Promise.reject(new Error("connessione interrotta")),
      });
      return risposta;
    }
    return new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "content-type": "image/png" },
    });
  }) as unknown as typeof fetch;
  return { fetch: fetchFinto, contatti };
};

const flussoCon = (file: string) => ["event: complete", `data: [${file},7]`, ""].join("\n");

const chiediAlModulo = (banco: ReturnType<typeof bancoModulo>) =>
  generaConSpace(
    { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
    { fetch: banco.fetch },
  );

const motivoDi = (esito: Awaited<ReturnType<typeof generaConSpace>>) =>
  esito.stato === "non-arrivata" ? esito.motivo : null;

describe("l'indirizzo del file non è degno di fiducia finché non è verificato", () => {
  it("⛔ file.url verso un altro dominio: nessuna richiesta, nessun token, fallimento esplicito", async () => {
    const banco = bancoModulo({ sse: flussoCon('{"url":"https://evil.example/steal"}') });
    const esito = await chiediAlModulo(banco);

    // 1. Il server ostile non viene contattato affatto.
    assert.deepEqual(
      [...new Set(banco.contatti.map((c) => c.host))].filter((h) => h !== SPACE_HOST),
      [],
      "una richiesta è partita verso un host che non è lo Space",
    );
    // 2. E soprattutto: nessuna credenziale fuori dallo Space.
    for (const c of banco.contatti) {
      if (c.host !== SPACE_HOST) {
        assert.notEqual(c.autorizzazione, "bearer", "il TOKEN è stato spedito a un estraneo");
      }
    }
    // 3. Il fallimento è esplicito, non un silenzio.
    assert.equal(esito.stato, "non-arrivata");
    assert.equal(motivoDi(esito), "file-non-attendibile");
  });

  const ostili: ReadonlyArray<readonly [string, string]> = [
    ["un altro dominio", "https://evil.example/gradio_api/file=/tmp/x.png"],
    ["http invece di https", `http://${SPACE_HOST}/gradio_api/file=/tmp/x.png`],
    [
      "userinfo che finge il nome giusto",
      `https://${SPACE_HOST}@evil.example/gradio_api/file=/tmp/x.png`,
    ],
    [
      "credenziali dentro l'indirizzo",
      `https://tizio:caio@${SPACE_HOST}/gradio_api/file=/tmp/x.png`,
    ],
    ["porta non standard", `https://${SPACE_HOST}:8443/gradio_api/file=/tmp/x.png`],
    [
      "il nome giusto come PREFISSO",
      `https://${SPACE_HOST}.evil.example/gradio_api/file=/tmp/x.png`,
    ],
    ["il nome giusto come suffisso", `https://evil-${SPACE_HOST}/gradio_api/file=/tmp/x.png`],
    ["percorso diverso da quello dei file", `https://${SPACE_HOST}/admin/segreti`],
    ["percorso che risale con ..", `https://${SPACE_HOST}/gradio_api/file=/../../admin`],
    ["indirizzo illeggibile", "mica un url"],
  ];

  for (const [nome, indirizzo] of ostili) {
    it(`⛔ ${nome}: rifiutato, e il token non esce`, async () => {
      const banco = bancoModulo({ sse: flussoCon(JSON.stringify({ url: indirizzo })) });
      const esito = await chiediAlModulo(banco);
      assert.equal(esito.stato, "non-arrivata", `«${indirizzo}» è stato accettato`);
      assert.equal(motivoDi(esito), "file-non-attendibile");
      for (const c of banco.contatti) {
        assert.equal(c.host, SPACE_HOST, `contattato «${c.host}» partendo da «${indirizzo}»`);
      }
      // Due sole tappe: invio e flusso. Lo scaricamento non è mai partito.
      assert.equal(banco.contatti.length, 2, "lo scaricamento non doveva partire");
    });
  }

  it("la stessa regola vale per l'indirizzo COSTRUITO da `path`", async () => {
    // ⚠️ `path` sembra innocuo perché l'host lo mettiamo noi. Ma il percorso lo
    // sceglie il servizio, e `/../..` risale: dopo la normalizzazione quello non
    // è più l'indirizzo di un file dello Space.
    const banco = bancoModulo({
      sse: flussoCon(JSON.stringify({ path: "/../../admin/segreti" })),
    });
    const esito = await chiediAlModulo(banco);
    assert.equal(esito.stato, "non-arrivata");
    assert.equal(motivoDi(esito), "file-non-attendibile");
    assert.equal(banco.contatti.length, 2, "lo scaricamento non deve partire");
  });

  it("✅ CONTROLLO POSITIVO: l'indirizzo legittimo passa e porta il Bearer", async () => {
    // Senza questo caso, gli undici divieti qui sopra passerebbero anche con una
    // validazione che rifiuta TUTTO — cioè con la funzione rotta al contrario.
    const banco = bancoModulo({
      sse: flussoCon(
        JSON.stringify({ url: `https://${SPACE_HOST}/gradio_api/file=/tmp/gradio/x.png` }),
      ),
    });
    const esito = await chiediAlModulo(banco);
    assert.equal(esito.stato, "arrivata");
    assert.equal(banco.contatti.length, 3, "invio, flusso, scaricamento");
    assert.equal(banco.contatti[2].autorizzazione, "bearer");
    assert.equal(banco.contatti[2].host, SPACE_HOST);
  });

  it("✅ CONTROLLO POSITIVO: anche l'indirizzo costruito da `path` passa", async () => {
    const banco = bancoModulo({ sse: flussoCon(JSON.stringify({ path: "/tmp/gradio/x.png" })) });
    const esito = await chiediAlModulo(banco);
    assert.equal(esito.stato, "arrivata");
    assert.equal(banco.contatti.length, 3);
  });

  it("dalla ROTTA: un indirizzo ostile non fa uscire niente e non apre una spesa", async () => {
    const corsa = await generaDavvero("quadrato", { urlDelFile: "https://evil.example/steal" });
    assert.equal(corsa.stato, 200, "resta il contratto 200 con `error`");
    assert.equal(corsa.corpo.data, "");
    assert.deepEqual(
      [...new Set(corsa.contatti.map((c) => c.host))].filter((h) => h !== SPACE_HOST),
      [],
      "la rotta ha contattato un host che non è lo Space",
    );
    assert.deepEqual(
      corsa.contatti.map((c) => c.host).filter((h) => OSPITI_A_PAGAMENTO.includes(h)),
      [],
      "e non è stata aperta nessuna strada a consumo",
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// IL TESTO DEL SERVIZIO NON SI RIPETE COSÌ COM'È.
//
// `event: error` porta una frase scritta da un servizio di terzi, e quella frase
// finiva nel motivo del guasto — cioè nella risposta al browser e nei registri.
// Due cose non devono poter passare di lì:
//   · **il token**, se per qualunque ragione il servizio ce lo rimanda indietro
//     (un errore che cita l'intestazione ricevuta è normalissimo, e a quel punto
//     saremmo noi a scrivercelo in un registro);
//   · i **caratteri di controllo**, che in un terminale muovono il cursore e
//     colorano il testo: con quelli un registro si falsifica.
// ═════════════════════════════════════════════════════════════════════════════
describe("il testo d'errore del servizio viene ripulito prima di uscire", () => {
  it("il token rimandato indietro dal servizio non ricompare nel dettaglio", async () => {
    // ⚠️ IL MESSAGGIO È CORTO APPOSTA. Con una frase lunga il token finirebbe
    // oltre il taglio degli ottanta caratteri, e questa prova sarebbe verde per
    // il motivo sbagliato — «l'ho troncato» invece di «l'ho tolto». È successo
    // davvero mentre la scrivevo: 81 caratteri, e il taglio salvava il codice.
    const messaggio = `no: Bearer ${TOKEN_FINTO}`;
    assert.ok(messaggio.length < 80, "il messaggio deve stare dentro il taglio");
    const banco = bancoModulo({
      sse: ["event: error", `data: ${JSON.stringify(messaggio)}`, ""].join("\n"),
    });
    const esito = await chiediAlModulo(banco);
    assert.equal(esito.stato, "non-arrivata");
    const dettaglio = esito.stato === "non-arrivata" ? (esito.dettaglio ?? "") : "";
    assert.equal(dettaglio.includes(TOKEN_FINTO), false, `il token è nel dettaglio: «${dettaglio}»`);
    const frase = spiegaGuastoSpace(motivoDi(esito) ?? "senza-file", dettaglio);
    assert.equal(frase.includes(TOKEN_FINTO), false, "il token è nella frase mostrata");
  });

  it("i caratteri di controllo non arrivano né nel dettaglio né nella frase", async () => {
    const banco = bancoModulo({
      sse: ["event: error", `data: ${JSON.stringify(`rotto${SPORCIZIA}davvero`)}`, ""].join("\n"),
    });
    const esito = await chiediAlModulo(banco);
    const dettaglio = esito.stato === "non-arrivata" ? (esito.dettaglio ?? "") : "";
    assert.equal(
      CARATTERI_DI_CONTROLLO.test(dettaglio),
      false,
      "caratteri di controllo nel dettaglio",
    );
    assert.equal(
      CARATTERI_DI_CONTROLLO.test(spiegaGuastoSpace("errore-nel-flusso", dettaglio)),
      false,
      "caratteri di controllo nella frase mostrata",
    );
  });

  it("spiegaGuastoSpace ripulisce ANCHE un dettaglio che le arriva sporco", () => {
    // La ripulitura non sta solo nel produttore: chi la chiama può essere codice
    // futuro che non passa di lì.
    assert.equal(
      CARATTERI_DI_CONTROLLO.test(spiegaGuastoSpace("errore-nel-flusso", `a${SPORCIZIA}b`)),
      false,
    );
  });

  it("dalla ROTTA: token e caratteri di controllo non escono nella risposta né nei registri", async () => {
    const corsa = await generaDavvero("quadrato", {
      sse: () =>
        [
          "event: error",
          `data: ${JSON.stringify(`Bearer ${TOKEN_FINTO}${SPORCIZIA}`)}`,
          "",
        ].join("\n"),
    });
    const serializzata = JSON.stringify(corsa.corpo);
    assert.equal(serializzata.includes(TOKEN_FINTO), false, "il token è nella risposta");
    for (const riga of corsa.registri) {
      assert.equal(riga.includes(TOKEN_FINTO), false, `il token è in un registro: ${riga}`);
    }
    assert.equal(CARATTERI_DI_CONTROLLO.test(String(corsa.corpo.error ?? "")), false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// QUANDO LA RETE SI ROMPE A METÀ FRASE.
//
// `fetch` non torna sempre una risposta: può SOLLEVARE (rete caduta, DNS,
// certificato). Lo stesso vale per `.json()` su un corpo che non è JSON e per
// `.arrayBuffer()` su una connessione interrotta a metà scaricamento. Ognuno di
// questi deve diventare un esito dichiarato, non un'eccezione che risale.
// ═════════════════════════════════════════════════════════════════════════════
describe("la rete che si rompe diventa un esito, non un'eccezione", () => {
  const casi = [
    { nome: "l'invio solleva", opzioni: { invioLancia: true }, tappe: 1 },
    {
      nome: "l'invio risponde con qualcosa che non è JSON",
      opzioni: { invioNonJson: true },
      tappe: 1,
    },
    { nome: "il flusso solleva", opzioni: { flussoLancia: true }, tappe: 2 },
    { nome: "lo scaricamento solleva", opzioni: { downloadLancia: true }, tappe: 3 },
    { nome: "i byte si interrompono a metà", opzioni: { arrayBufferLancia: true }, tappe: 3 },
  ] as const;

  for (const caso of casi) {
    it(`${caso.nome}: esito dichiarato, nessuna eccezione, ${caso.tappe} tappe`, async () => {
      const banco = bancoModulo({
        sse: flussoCon(
          JSON.stringify({ url: `https://${SPACE_HOST}/gradio_api/file=/tmp/x.png` }),
        ),
        ...caso.opzioni,
      });
      const esito = await chiediAlModulo(banco);
      assert.equal(esito.stato, "non-arrivata");
      assert.ok(
        esito.stato === "non-arrivata" && esito.motivo.length > 0,
        "un guasto senza motivo non si può leggere",
      );
      assert.equal(banco.contatti.length, caso.tappe, "si sta riprovando");
      assert.deepEqual(
        [...new Set(banco.contatti.map((c) => c.host))].filter((h) => h !== SPACE_HOST),
        [],
      );
    });
  }

  it("dalla ROTTA: la rete che salta non apre un fornitore alternativo", async () => {
    const fetchVero = globalThis.fetch;
    const tokenPrima = process.env.HF_TOKEN;
    const contatti: string[] = [];
    globalThis.fetch = (async (input: unknown) => {
      contatti.push(new URL(String(input)).host);
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    process.env.HF_TOKEN = TOKEN_FINTO;
    try {
      const risposta = await app.request("/ai/generate-image", {
        method: "POST",
        headers: {
          cookie: await cookieDiSessione(),
          "content-type": "application/json",
          "x-forwarded-for": indirizzoNuovo(),
          host: "localhost",
        },
        body: JSON.stringify({ prompt: "una barca rossa", ratio: "quadrato" }),
      });
      assert.equal(risposta.status, 200);
      const corpo = (await risposta.json()) as Record<string, unknown>;
      assert.equal(corpo.data, "");
      assert.deepEqual(
        contatti.filter((h) => OSPITI_A_PAGAMENTO.includes(h)),
        [],
        "una rete rotta non autorizza a spendere altrove",
      );
      assert.equal(contatti.length, 1, "un solo tentativo: nessuna seconda generazione");
    } finally {
      globalThis.fetch = fetchVero;
      if (tokenPrima === undefined) delete process.env.HF_TOKEN;
      else process.env.HF_TOKEN = tokenPrima;
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// DOVE FINISCONO I SECONDI, E CHI MOLLA PER PRIMO (voce dei tempi, 22/8/2026).
//
// ── IL FATTO CHE HA FATTO NASCERE QUESTE PROVE ──
// Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore,
// sempre allo stesso modo: `504 FUNCTION_INVOCATION_TIMEOUT`, `1m / 1m`. In
// questo modulo non c'era **nessun** `AbortSignal` e **nessun** limite di
// tempo: si aspettava finché Vercel non spegneva la funzione. Quando è la
// piattaforma a spegnerci non gira nessun nostro `catch`, quindi quei dieci
// fallimenti hanno prodotto **zero** informazioni su quale delle tre tappe si
// stesse mangiando i secondi.
//
// ── COSA PRETENDONO QUESTE PROVE ──
// Che le tappe siano cronometrate SEPARATAMENTE, che la scadenza sia NOSTRA e
// stia sotto il muro della piattaforma, e che quando molliamo il registro dica
// che il lavoro dall'altra parte può essere ancora in corso — perché lo è.
// ─────────────────────────────────────────────────────────────────────────────

describe("le tre tappe si cronometrano una per una", () => {
  /**
   * L'orologio lo muove la RETE, non il contatore delle chiamate.
   *
   * ⚠️ È l'unico modo perché i numeri attesi siano leggibili. Un `adesso()` che
   * avanza a ogni chiamata darebbe millisecondi veri ma senza significato, e la
   * prova affermerebbe «7» senza sapere che cosa sono sette. Qui ogni tappa
   * costa quello che le si dice che costi, e i numeri attesi si leggono da soli.
   */
  const bancoCronometrato = (costi: {
    invio: number;
    flusso: number;
    scaricamento: number;
  }) => {
    let orologio = 0;
    const fetchFinto = (async (input: string | URL | Request, init?: RequestInit) => {
      const href = typeof input === "string" ? input : String(input);
      if ((init?.method ?? "GET").toUpperCase() === "POST") {
        orologio += costi.invio;
        return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
      }
      if (href.includes("/call/infer/")) {
        orologio += costi.flusso;
        return new Response(
          [
            "event: complete",
            `data: [{"url":"https://${SPACE_HOST}/gradio_api/file=/tmp/finale.png"},7]`,
            "",
          ].join("\n"),
          { status: 200 },
        );
      }
      orologio += costi.scaricamento;
      return new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }) as unknown as typeof fetch;
    return { fetch: fetchFinto, adesso: () => orologio };
  };

  it("invio, flusso e scaricamento hanno tre numeri distinti, e il totale li somma", async () => {
    const banco = bancoCronometrato({ invio: 1_100, flusso: 41_000, scaricamento: 700 });
    const esito = await generaConSpace(
      { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
      banco,
    );

    assert.equal(esito.stato, "arrivata");
    assert.equal(esito.tempi.invioMs, 1_100);
    assert.equal(esito.tempi.flussoMs, 41_000);
    assert.equal(esito.tempi.scaricamentoMs, 700);
    assert.equal(esito.tempi.totaleMs, 42_800);
    assert.equal(esito.tempi.mollatoDaNoi, false);
  });

  it("⚠️ i tempi ci sono anche quando VA BENE: senza, non c'è un metro", async () => {
    // Un fallimento a 48 secondi non dice niente finché non si sa che le
    // riuscite ne prendono 3. È metà della misura, e la metà che si dimentica.
    const banco = bancoCronometrato({ invio: 200, flusso: 2_800, scaricamento: 150 });
    const esito = await generaConSpace(
      { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
      banco,
    );
    assert.equal(esito.stato, "arrivata");
    assert.match(rigaDeiTempi(esito), /invio=200ms flusso=2800ms scaricamento=150ms/);
  });

  it("la riga di registro è cercabile, e dice l'esito senza il dettaglio", async () => {
    const banco = bancoCronometrato({ invio: 1_100, flusso: 41_000, scaricamento: 700 });
    const riga = rigaDeiTempi(
      await generaConSpace(
        { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
        banco,
      ),
    );
    // Le parole con cui si cerca nei registri di Vercel. Se cambiano qui e non
    // in `docs`/`ai.ts`, chi legge il registro cerca una riga che non esiste.
    assert.match(riga, /^\[immagini\] tempi /);
    assert.match(riga, /fornitore=space-flux-schnell/);
    assert.match(riga, /totale=42800ms/);
    assert.match(riga, /esito=arrivata motivo=nessuno/);
    assert.match(riga, /lavoro-dall-altra-parte=non-mollato-da-noi/);
  });

  it("una tappa mai raggiunta è «non-raggiunta», non zero", async () => {
    // ⚠️ `0ms` direbbe «è partita ed è stata istantanea». Sono due letture
    // opposte dello stesso registro, e chi indaga parte da qui.
    const esito = await generaConSpace(
      { prompt: "una barca", token: "", width: 1024, height: 1024 },
      { fetch: (async () => new Response("")) as unknown as typeof fetch },
    );
    assert.equal(esito.tempi.invioMs, null);
    assert.match(rigaDeiTempi(esito), /invio=non-raggiunta/);
    assert.match(rigaDeiTempi(esito), /flusso=non-raggiunta/);
    assert.match(rigaDeiTempi(esito), /scaricamento=non-raggiunta/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("la scadenza è NOSTRA, e sta sotto quella della piattaforma", () => {
  it("le tre scadenze sommate stanno comodamente sotto il muro di `maxDuration`", () => {
    // ⚠️ IL MURO SI LEGGE DAL SORGENTE, non si ricopia qui. È l'unico modo
    // perché abbassare `maxDuration` faccia diventare rossa questa prova invece
    // di lasciare due numeri che si contraddicono in silenzio.
    const rotta = readFileSync(
      new URL("../src/app/api/[[...route]]/route.ts", import.meta.url),
      "utf8",
    );
    const trovato = /export const maxDuration = (\d+)/.exec(rotta);
    assert.ok(trovato, "non trovo più `maxDuration` nella rotta: il muro è altrove");
    const muroMs = Number(trovato[1]) * 1_000;

    assert.equal(SCADENZA_TOTALE_MS, 50_000);
    assert.ok(
      SCADENZA_TOTALE_MS < muroMs,
      `le nostre scadenze (${SCADENZA_TOTALE_MS} ms) non stanno sotto il muro (${muroMs} ms)`,
    );
    // «Comodamente» è un numero: dopo che i byte sono arrivati restano da fare
    // la misura con sharp, la conservazione, il conteggio e la risposta.
    assert.ok(
      muroMs - SCADENZA_TOTALE_MS >= 10_000,
      "meno di dieci secondi per consegnare l'immagine dopo averla ottenuta",
    );
  });

  /**
   * Una rete che non risponde MAI, ma che ascolta il segnale.
   *
   * ⚠️ È il punto della prova: se il finto `fetch` ignorasse `init.signal`,
   * questa prova andrebbe in timeout e sembrerebbe rotta — che è esattamente
   * ciò che faceva il codice vero prima di oggi.
   */
  const reteMuta = (async (_input: unknown, init?: RequestInit) =>
    new Promise<Response>((_risolvi, rifiuta) => {
      // ⚠️ IL TIMER FINTO CHE TIENE SVEGLIO IL CICLO DEGLI EVENTI, e non è un
      // trucco: `AbortSignal.timeout` usa in Node un timer **unref**, cioè che
      // di proposito NON impedisce al processo di considerare finito il lavoro.
      // Senza questa riga la prova moriva con «Promise resolution is still
      // pending but the event loop has already resolved» prima che la sveglia
      // suonasse — un rosso che sembra un difetto del codice e non lo è.
      // In produzione il problema non esiste: c'è una connessione di rete
      // aperta che tiene sveglio il ciclo da sé.
      const tenutoSveglio = setTimeout(
        () => rifiuta(new Error("nessuna risposta, e nessuna sveglia ha suonato")),
        5_000,
      );
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(tenutoSveglio);
        rifiuta(new Error("interrotta dal segnale"));
      });
    })) as unknown as typeof fetch;

  /** Millisecondi veri, ma pochissimi: la prova non deve durare cinquanta secondi. */
  const SCADENZE_LAMPO = { invioMs: 30, flussoMs: 30, scaricamentoMs: 30 };

  it("l'invio che non risponde scade come «invio-scaduto», non come rete rotta", async () => {
    const esito = await generaConSpace(
      { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
      { fetch: reteMuta, scadenze: SCADENZE_LAMPO },
    );
    assert.equal(esito.stato, "non-arrivata");
    // ⚠️ La distinzione vale tutta la modifica: «rete-interrotta» manderebbe a
    // guardare la connessione, «invio-scaduto» manda a guardare la fila.
    assert.equal(esito.stato === "non-arrivata" ? esito.motivo : null, "invio-scaduto");
    assert.equal(esito.tempi.mollatoDaNoi, true);
    assert.equal(esito.tempi.flussoMs, null, "il flusso non è mai partito");
    assert.match(rigaDeiTempi(esito), /lavoro-dall-altra-parte=forse-ancora-in-corso/);
  });

  it("il FLUSSO che non finisce scade come «flusso-scaduto» — è il caso del 22/8", async () => {
    const fetchFinto = (async (input: string | URL | Request, init?: RequestInit) => {
      if ((init?.method ?? "GET").toUpperCase() === "POST") {
        return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
      }
      return reteMuta(input as string, init);
    }) as unknown as typeof fetch;

    const esito = await generaConSpace(
      { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
      { fetch: fetchFinto, scadenze: SCADENZE_LAMPO },
    );
    assert.equal(esito.stato === "non-arrivata" ? esito.motivo : null, "flusso-scaduto");
    assert.ok(
      (esito.tempi.invioMs ?? -1) >= 0,
      "l'invio è avvenuto e deve avere il suo numero",
    );
    assert.ok((esito.tempi.flussoMs ?? -1) >= 0);
    assert.equal(esito.tempi.scaricamentoMs, null);
    assert.equal(esito.tempi.mollatoDaNoi, true);
  });

  it("⚠️ mollare NON è annullare: il registro non dice che il lavoro è finito", async () => {
    // Lo Space non ha nessuna rotta per disdire un `event_id` già accettato:
    // smettiamo di ascoltare, e la quota ZeroGPU può essere consumata lo
    // stesso. Scrivere «annullato» farebbe dedurre il contrario a chi legge.
    const fetchFinto = (async (input: string | URL | Request, init?: RequestInit) => {
      if ((init?.method ?? "GET").toUpperCase() === "POST") {
        return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
      }
      return reteMuta(input as string, init);
    }) as unknown as typeof fetch;
    const riga = rigaDeiTempi(
      await generaConSpace(
        { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
        { fetch: fetchFinto, scadenze: SCADENZE_LAMPO },
      ),
    );
    assert.match(riga, /lavoro-dall-altra-parte=forse-ancora-in-corso/);
    assert.ok(
      !/annullat/i.test(riga),
      "il registro dichiara annullato un lavoro che può essere ancora in corso",
    );
  });

  it("le scadenze predefinite sono quelle scritte, non quelle di una prova", () => {
    // Una prova che passa scadenze finte non dice niente su ciò che gira in
    // produzione: qui si afferma il numero vero.
    assert.deepEqual(SCADENZE_SPACE, {
      invioMs: 10_000,
      flussoMs: 32_000,
      scaricamentoMs: 8_000,
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("CONTROLLO POSITIVO: la credenziale non entra nella riga dei tempi", () => {
  it("anche con lo Space che ci rimanda indietro il token, la riga resta pulita", async () => {
    // La rete ostile: il flusso dichiara un errore che CONTIENE la credenziale.
    // È il caso realistico — un servizio che cita l'intestazione ricevuta.
    const fetchOstile = (async (input: string | URL | Request, init?: RequestInit) => {
      if ((init?.method ?? "GET").toUpperCase() === "POST") {
        return new Response(JSON.stringify({ event_id: "ev" }), { status: 200 });
      }
      return new Response(
        ["event: error", `data: "rifiutato: Bearer ${TOKEN_FINTO}"`, ""].join("\n"),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const esito = await generaConSpace(
      { prompt: "una barca", token: TOKEN_FINTO, width: 1024, height: 1024 },
      { fetch: fetchOstile },
    );
    assert.equal(esito.stato === "non-arrivata" ? esito.motivo : null, "errore-nel-flusso");

    const riga = rigaDeiTempi(esito);
    assert.ok(!riga.includes(TOKEN_FINTO), "il TOKEN è finito nella riga dei tempi");

    // ⚠️ CONTROLLO POSITIVO DEL CONTROLLO. Senza questo, la prova sopra
    // resterebbe verde anche se `rigaDeiTempi` restituisse la stringa vuota o
    // se il token non fosse mai arrivato fin lì: si starebbe verificando il
    // nulla. Qui si afferma che il token c'era davvero, nel dettaglio, e che
    // solo la riga dei tempi non lo porta.
    assert.ok(riga.length > 60, "la riga dei tempi è vuota: non stavo verificando niente");
    const dettaglio = esito.stato === "non-arrivata" ? (esito.dettaglio ?? "") : "";
    assert.ok(dettaglio.length > 0, "il dettaglio è vuoto: il token non è mai arrivato");
    assert.ok(
      !dettaglio.includes(TOKEN_FINTO),
      "e nemmeno il dettaglio deve portarselo dietro",
    );
    assert.match(dettaglio, /credenziale rimossa/);
  });
});
