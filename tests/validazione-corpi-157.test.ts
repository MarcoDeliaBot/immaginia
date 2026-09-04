import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import fontsUploadApp from "@/app/api/[[...route]]/fonts-upload";
import serieApp from "@/app/api/[[...route]]/serie";
import videoTrascriviApp from "@/app/api/[[...route]]/video-trascrivi";
import maintenanceApp from "@/app/api/[[...route]]/maintenance";
import { TETTO_FONT_BYTES } from "@/lib/server/font-upload";

// ─────────────────────────────────────────────────────────────────────────────
// IL CRICCHETTO DELLA 157: le quattro rotte che mutavano senza schema.
//
// Le forme della cura, per file (la validazione NON cambia la logica: un corpo
// valido fa ciò che faceva, uno invalido prende 400 e non tocca database,
// storage o fornitore):
// · fonts-upload — nome ≤ 120 senza "/", tipo .ttf/.otf/.woff2, dimensione ≤
//   TETTO_FONT_BYTES (il numero di casa, «capitolato» 5 MB): tutti e tre i
//   rifiuti PRIMA di leggere il contenuto, che resta 415 solo quando il magic
//   number mente sull'estensione dichiarata.
// · video-trascrivi — audio e lingua validati PRIMA di freno, quota e
//   fornitore (un corpo storto non consuma niente); il freno è lo store
//   condiviso (stesse chiavi/numeri/intestazioni di enforceAiRateLimit — 152).
// · serie — il freno sincrono diventa condiviso (stessi numeri di prodotto);
//   la validazione del multipart resta quella manuale esistente: zValidator
//   ("form") userebbe un parseBody che SOVRASCRIVE le chiavi ripetute e
//   perderebbe i file della serie (misurato su hono parseBody).
// · maintenance — zod-safeParse su storage-tetto e storage-contatori
//   PRESERVANDO le risposte che il pannello già legge; `limite` di
//   offload-sweep validato intero positivo; le tre mutazioni senza corpo
//   (relink-images, fix-asset-urls, storage-scansione) restano senza schema,
//   dichiarato (lettera §2.4).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const ROTTE = join(QUI, "..", "src", "app", "api", "[[...route]]");
const SEGRETO = "prova-locale-157-non-per-produzione";
const COOKIE = "authjs.session-token";
const UTENTE = "utente-prova-157";

const appAutenticata = (montaggio: string, appRotta: Hono<any>) =>
  new Hono()
    .use(
      "*",
      initAuthConfig(() => ({
        secret: SEGRETO,
        providers: [],
        session: { strategy: "jwt" as const },
      })),
    )
    .route(montaggio, appRotta);

const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

const sincroni = (testo: string): number =>
  (testo.match(/consumeRateLimit(?!Condiviso)\(/g) ?? []).length;

describe("validazione dei corpi (157): il cricchetto statico", () => {
  test("fonts-upload: prima del contenuto, nome/tipo/dimensione", () => {
    const testo = readFileSync(join(ROTTE, "fonts-upload.ts"), "utf8");
    for (const marcatore of [
      '"nome-file-non-valido"',
      '"tipo-non-ammesso"',
      '"file-troppo-grande"',
      '"licenza-mancante"',
      '"multipart-mancante"',
    ]) {
      assert.ok(testo.includes(marcatore), `manca ${marcatore} in fonts-upload.ts`);
    }
    // la dimensione si giudica dai metadati (file.size) PRIMA di arrayBuffer
    const indiceVarco = testo.indexOf('"file-mancante"');
    const indiceDimensione = testo.indexOf("file.size > TETTO_FONT_BYTES");
    const indiceLettura = testo.indexOf("await file.arrayBuffer()");
    assert.ok(
      indiceVarco > 0 && indiceDimensione > indiceVarco && indiceLettura > indiceDimensione,
      "il tetto deve stare fra il varco e la lettura del contenuto",
    );
  });

  test("video-trascrivi: freno condiviso, niente sincroni, lingua validata", () => {
    const testo = readFileSync(join(ROTTE, "video-trascrivi.ts"), "utf8");
    assert.equal(sincroni(testo), 0, "video-trascrivi.ts ha ancora freni sincroni");
    assert.ok(
      testo.includes("`ai:trascrivi-audio:${ip}`") && testo.includes("RITMO_GENERAZIONE.ogniMinuti * 60_000"),
      "manca il freno condiviso con la chiave e il ritmo giusti",
    );
    assert.ok(
      !testo.includes("enforceAiRateLimit("),
      "la chiamata al freno sincrono di ai.ts deve essere andata",
    );
    assert.ok(testo.includes("lingua-non-valida"), "manca la validazione della lingua");
    // il corpo si valida prima della quota: la riga della quota sta DOPO
    const indiceAudio = testo.indexOf('"audio-mancante"');
    const indiceQuota = testo.indexOf("quotaEsaurita(c");
    assert.ok(indiceAudio > 0 && indiceAudio < indiceQuota, "il corpo deve validarsi prima della quota");
  });

  test("serie: freno condiviso e la validazione manuale del multipart resta", () => {
    const testo = readFileSync(join(ROTTE, "serie.ts"), "utf8");
    assert.equal(sincroni(testo), 0, "serie.ts ha ancora il freno sincrono");
    assert.ok(
      testo.includes("consumeRateLimitCondiviso(`serie:${me}:${ip}`, 5, 15 * 60_000, getDbTx)"),
      "il freno di serie non ha la forma della 152",
    );
    for (const marcatore of ["nessun-file", "tetto-superato", "nome-non-valido"]) {
      assert.ok(testo.includes(marcatore), `manca la validazione ${marcatore}`);
    }
  });

  test("maintenance: schema zod sui due corpi JSON, limite validato", () => {
    const testo = readFileSync(join(ROTTE, "maintenance.ts"), "utf8");
    assert.ok(
      testo.split("corpoSchema.safeParse(").length - 1 >= 2,
      "storage-tetto e storage-contatori vogliono il loro schema",
    );
    assert.ok(testo.includes("limite-non-valido"), "manca la validazione del limite");
    // le tre mutazioni senza corpo restano senza schema, dichiarate
    assert.ok(!testo.includes("z.object({}).strict()"), "niente schemi vuoti finti");
  });
});

describe("validazione dei corpi (157): fonts-upload, la dinamica", () => {
  const app = appAutenticata("/fonts-upload", fontsUploadApp);

  test("licenza dichiarata e file oltre il tetto: 400 file-troppo-grande, prima dello storage", async () => {
    const form = new FormData();
    form.set("licenza", "1");
    form.set("file", new File([new Uint8Array(TETTO_FONT_BYTES + 1).fill(0, 0, 4)], "grande.ttf"));
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { cookie: await cookieDi() },
      body: form,
    });
    // Nella prova lo storage non è configurato: se la rotta arrivasse fin lì,
    // la risposta sarebbe 503 — il 400 dimostra che il tetto sta prima.
    assert.equal(res.status, 400, "il tetto deve fermare il file prima dello storage");
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "file-troppo-grande");
  });

  test("estensione non ammessa: 400 tipo-non-ammesso", async () => {
    const form = new FormData();
    form.set("licenza", "1");
    form.set("file", new File([new TextEncoder().encode("ciao")], "mal.bin"));
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { cookie: await cookieDi() },
      body: form,
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "tipo-non-ammesso");
  });

  test("nome con barra: 400 nome-file-non-valido", async () => {
    const form = new FormData();
    form.set("licenza", "1");
    form.set("file", new File([new Uint8Array([0, 1, 0, 0])], "cartella/font.ttf"));
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { cookie: await cookieDi() },
      body: form,
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "nome-file-non-valido");
  });
});

describe("validazione dei corpi (157): video-trascrivi, il corpo prima del costo", () => {
  const app = appAutenticata("/video-trascrivi", videoTrascriviApp);

  test("audio mancante: 400 PRIMA di freno, quota e fornitore", async () => {
    process.env.WHISPER_ENDPOINT = "http://127.0.0.1:9";
    try {
      const form = new FormData();
      form.set("lingua", "it");
      const res = await app.request("/video-trascrivi", {
        method: "POST",
        headers: { cookie: await cookieDi() },
        body: form,
      });
      // L'endpoint è irraggiungibile: se la rotta l'avesse chiamato, la
      // risposta non sarebbe stata un 400 pulito.
      assert.equal(res.status, 400);
      const corpo = (await res.json()) as { error?: string };
      assert.equal(corpo.error, "audio-mancante");
    } finally {
      delete process.env.WHISPER_ENDPOINT;
    }
  });

  test("lingua fuori forma: 400 lingua-non-valida, il servizio non viene chiamato", async () => {
    process.env.WHISPER_ENDPOINT = "http://127.0.0.1:9";
    try {
      const form = new FormData();
      form.set("audio", new File([new Uint8Array([0, 1, 0, 0])], "m.wav"));
      form.set("lingua", "q-special!!!");
      const res = await app.request("/video-trascrivi", {
        method: "POST",
        headers: { cookie: await cookieDi() },
        body: form,
      });
      assert.equal(res.status, 400);
      const corpo = (await res.json()) as { error?: string };
      assert.equal(corpo.error, "lingua-non-valida");
    } finally {
      delete process.env.WHISPER_ENDPOINT;
    }
  });
});

describe("validazione dei corpi (157): serie, freno condiviso e corpo multipart", () => {
  const app = appAutenticata("/serie", serieApp);
  const UTENTE_SERIE = "utente-serie-157";

  test("richiesta senza multipart: 400 multipart-mancante", async () => {
    const res = await app.request("/serie", {
      method: "POST",
      headers: { cookie: await cookieDi(UTENTE_SERIE) },
    });
    assert.equal(res.status, 400);
  });

  test("multipart vuoto: 400 nessun-file", async () => {
    const res = await app.request("/serie", {
      method: "POST",
      headers: { cookie: await cookieDi(UTENTE_SERIE) },
      body: new FormData(),
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "nessun-file");
  });

  test("le prime cinque serie passano, la sesta è 429: il freno condiviso conta", async () => {
    const utente = "utente-serie-tetto";
    let ultima = 0;
    for (let i = 0; i < 5; i++) {
      const res = await app.request("/serie", {
        method: "POST",
        headers: { cookie: await cookieDi(utente) },
        body: (() => {
          const form = new FormData();
          form.set("files", new File([new Uint8Array([1, 2, 3])], `copia-${i}.png`));
          return form;
        })(),
      });
      ultima = res.status;
      assert.notEqual(ultima, 429, `la serie ${i + 1} non doveva essere frenata`);
    }
    assert.ok(ultima >= 200 && ultima < 300, `l'ultima dentro il tetto è ${ultima}`);
    const sforata = await app.request("/serie", {
      method: "POST",
      headers: { cookie: await cookieDi(utente) },
      body: (() => {
        const form = new FormData();
        form.set("files", new File([new Uint8Array([9, 9])], "copia-fuori.png"));
        return form;
      })(),
    });
    assert.equal(sforata.status, 429, "la sesta serie deve essere frenata");
  });
});

describe("validazione dei corpi (157): maintenance senza gradi", () => {
  const app = appAutenticata("/maintenance", maintenanceApp);

  test("le sei mutazioni rispondono 401 a chi non ha gradi", async () => {
    const rotte: Array<[string, string]> = [
      ["/maintenance/relink-images", "POST"],
      ["/maintenance/fix-asset-urls", "POST"],
      ["/maintenance/offload-sweep", "POST"],
      ["/maintenance/storage-tetto", "POST"],
      ["/maintenance/storage-scansione", "POST"],
      ["/maintenance/storage-contatori", "POST"],
    ];
    const cookie = await cookieDi();
    for (const [percorso, metodo] of rotte) {
      const res = await app.request(percorso, {
        method: metodo,
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 401, `${metodo} ${percorso} non difende il varco`);
    }
  });
});
