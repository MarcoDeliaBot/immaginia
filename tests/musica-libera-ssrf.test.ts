import assert from "node:assert/strict";
import test from "node:test";

import { hostRispettabile, MAX_SALTI, seguiRedirectSicuro } from "@/app/api/[[...route]]/musica-libera";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 272, M2 — le sonde della revisione sicurezza diventano prova unitaria.
//
// `hostRispettabile` è la porta SSRF di musica-libera: ogni url che la rotta
// `scarica` raggiunge deve passare di qui, a ogni salto di redirect. Le sonde
// sono gli host interni REALI che una rete di produzione ha: loopback, reti
// private, metadata cloud, Docker, forme IPv6 e IPv6-mappate.
// ═══════════════════════════════════════════════════════════════════════════

const SONDE_RIFIUTATE: Array<[string, string]> = [
  ["loopback", "https://localhost/file.mp3"],
  ["loopback 127.", "https://127.0.0.1/file.mp3"],
  ["classe A privata", "https://10.0.0.5/file.mp3"],
  ["classe B privata", "https://192.168.1.5/file.mp3"],
  ["link-local cloud metadata", "https://169.254.169.254/latest/meta-data"],
  ["tutto-zero", "https://0.0.0.0/file.mp3"],
  ["loopback IPv6", "https://[::1]/file.mp3"],
  ["rete privata fc00::/7", "https://[fc00::5]/file.mp3"],
  ["rete privata fd00::/8", "https://[fd12::5]/file.mp3"],
  ["link-local fe80::/10", "https://[fe80::5]/file.mp3"],
  // ── i DUE BUCHI CHIUSI dalla voce 272 (M2) ──
  ["Docker 172.16/12 — primo", "https://172.16.0.1/file.mp3"],
  ["Docker 172.16/12 — ultimo", "https://172.31.255.255/file.mp3"],
  ["loopback IPv6-mappato", "https://[::ffff:127.0.0.1]/file.mp3"],
  ["reti private IPv6-mappate", "https://[::ffff:10.0.0.5]/file.mp3"],
  ["suffisso .local", "https://nas.local/file.mp3"],
  ["non-https", "http://cdn.aperto.example/file.mp3"],
];

test("le sonde della revisione sono tutte respinte", () => {
  for (const [che, url] of SONDE_RIFIUTATE) {
    assert.equal(
      hostRispettabile(new URL(url)),
      false,
      `la sonda «${che}» (${url}) passerebbe`,
    );
  }
});

test("le sorgenti legittime passano ancora", () => {
  for (const url of [
    "https://cdn.freesound.org/previews/123.mp3",
    "https://commons.wikimedia.org/audio/brano.mp3",
    // 172.32 è FUORI dal 172.16/12: è un host pubblico vero
    "https://172.32.0.1/file.mp3",
  ]) {
    assert.equal(hostRispettabile(new URL(url)), true, `${url} sarebbe legittimo`);
  }
});

// ── IL SEGUIMENTO DEI REDIRECT: la richiesta all'host interno non parte ────
type Chiamata = { url: string };

const finto = (percorsi: Array<{ url: string; status?: number; location?: string; corpo?: string }>) => {
  const chiamate: Chiamata[] = [];
  const impl = (async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    chiamate.push({ url });
    const salto = percorsi.find((p) => p.url === url);
    if (!salto) {
      return new Response("byte-audio", {
        status: 200,
        headers: { "content-type": "audio/mpeg" },
      });
    }
    if (salto.status && salto.location !== undefined) {
      return new Response(null, { status: salto.status, headers: { location: salto.location } });
    }
    return new Response(salto.corpo ?? "byte-audio", {
      status: 200,
      headers: { "content-type": "audio/mpeg" },
    });
  }) as unknown as typeof fetch;
  return { impl, chiamate };
};

test("un redirect verso un host interno NON riceve la richiesta", async () => {
  // Il difetto M2: con `redirect: "follow"` la richiesta all'host interno
  // partiva PRIMA del ricontrollo. Ora il salto viene validato prima.
  const { impl, chiamate } = finto([
    {
      url: "https://cdn.aperto.example/audio.mp3",
      status: 302,
      location: "https://169.254.169.254/latest/meta-data",
    },
  ]);
  await assert.rejects(
    seguiRedirectSicuro("https://cdn.aperto.example/audio.mp3", impl, AbortSignal.timeout(1_000)),
    /host-not-allowed/,
  );
  assert.equal(
    chiamate.some((c) => c.url.includes("169.254")),
    false,
    "la richiesta è partita verso l'host interno: è il difetto che la voce chiude",
  );
});

test("un redirect legittimo viene seguito e il file arriva", async () => {
  const { impl, chiamate } = finto([
    {
      url: "https://cdn.aperto.example/audio.mp3",
      status: 302,
      location: "https://cdn2.aperto.example/audio-finale.mp3",
    },
  ]);
  const risposta = await seguiRedirectSicuro(
    "https://cdn.aperto.example/audio.mp3",
    impl,
    AbortSignal.timeout(1_000),
  );
  assert.equal(risposta.status, 200);
  assert.equal(chiamate.length, 2, "due richieste: l'originale e il salto valido");
});

test("troppi salti: ci si ferma invece di seguire per sempre", async () => {
  const loop: Array<{ url: string; status: number; location: string }> = [];
  for (let i = 0; i <= MAX_SALTI + 2; i++) {
    loop.push({ url: `https://cdn.aperto.example/${i}`, status: 302, location: `https://cdn.aperto.example/${i + 1}` });
  }
  const { impl } = finto(loop);
  await assert.rejects(
    seguiRedirectSicuro("https://cdn.aperto.example/0", impl, AbortSignal.timeout(1_000)),
    /troppi-redirect/,
  );
});

test("un redirect relativo si risolve contro l'host corrente e resta validato", async () => {
  const { impl, chiamate } = finto([
    { url: "https://cdn.aperto.example/a.mp3", status: 302, location: "/b.mp3" },
  ]);
  const risposta = await seguiRedirectSicuro("https://cdn.aperto.example/a.mp3", impl, AbortSignal.timeout(1_000));
  assert.equal(risposta.status, 200);
  assert.equal(chiamate[1].url, "https://cdn.aperto.example/b.mp3");
});
