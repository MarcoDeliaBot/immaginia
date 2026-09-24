import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// BLOCCO 4 (voce 156): la traduzione immagini CONSUMA QUOTA — una sola
// operazione «traduzione-immagine» segnata DOPO una riuscita. Mai su servizio
// assente, mai a zero caselle, mai fuori quota.
//
// Stesso idioma del freno 286: rotta con dipendenze iniettate, niente rete,
// niente database. Il `segna` è un contatore di prova.
// ─────────────────────────────────────────────────────────────────────────────

import { createTraduzioneImmagineRoute } from "../src/app/api/[[...route]]/traduzione-immagine";
import { bloccoQuota } from "../src/lib/server/blocco-quota";
import type { LetturaQuota } from "../src/lib/server/blocco-quota";

const autenticazioneFinta = async (
  c: { set: (chiave: string, valore: unknown) => void },
  prossima: () => Promise<void>,
) => {
  c.set("authUser", { token: { id: "utente-1", email: "t@t.io" } });
  await prossima();
};

const richiesta = (app: ReturnType<typeof createTraduzioneImmagineRoute>) =>
  app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ testi: { c1: "Benvenuto 9,99 €" }, lingua: "inglese" }),
  });

test("riuscita → UNA operazione «traduzione-immagine» segnata", async () => {
  const segni: string[] = [];
  const app = createTraduzioneImmagineRoute({
    autenticazione: autenticazioneFinta,
    blocco: (c: Parameters<typeof bloccoQuota>[0], operazione: Parameters<typeof bloccoQuota>[1]) =>
      bloccoQuota(c, operazione, {
        lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }),
      }),
    raffica: (() => Promise.resolve(null)) as never,
    gateway: async () => '{"traduzioni":[{"n":1,"testo":"Welcome 9,99 €"}]}',
    segna: async () => {
      segni.push("traduzione-immagine");
    },
  } as never);
  const res = await richiesta(app);
  assert.equal(res.status, 200, "la traduzione riesce: " + res.status);
  assert.deepEqual(segni, ["traduzione-immagine"], "una sola operazione segnata col suo nome");
});

test("servizio assente → nessun segno", async () => {
  const segni: string[] = [];
  const app = createTraduzioneImmagineRoute({
    autenticazione: autenticazioneFinta,
    blocco: (c: Parameters<typeof bloccoQuota>[0], operazione: Parameters<typeof bloccoQuota>[1]) =>
      bloccoQuota(c, operazione, { lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }) }),
    raffica: (() => Promise.resolve(null)) as never,
    gateway: async () => null,
    segna: async () => {
      segni.push("traduzione-immagine");
    },
  } as never);
  const res = await richiesta(app);
  assert.equal(res.status, 200, "il servizio assente NON è un errore: " + res.status);
  const corpo = (await res.json()) as { servizioAssente: boolean };
  assert.equal(corpo.servizioAssente, true, "e lo dice");
  assert.deepEqual(segni, [], "zero segni senza traduzione");
});

test("risposta senza caselle tradotte → nessun segno", async () => {
  const segni: string[] = [];
  const app = createTraduzioneImmagineRoute({
    autenticazione: autenticazioneFinta,
    blocco: (c: Parameters<typeof bloccoQuota>[0], operazione: Parameters<typeof bloccoQuota>[1]) =>
      bloccoQuota(c, operazione, { lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }) }),
    raffica: (() => Promise.resolve(null)) as never,
    gateway: async () => '{"traduzioni":[]}',
    segna: async () => {
      segni.push("traduzione-immagine");
    },
  } as never);
  const res = await richiesta(app);
  assert.equal(res.status, 200);
  assert.deepEqual(segni, [], "zero caselle tradotte = zero consumi");
});

test("fuori quota → 429 e nessun segno", async () => {
  const segni: string[] = [];
  const app = createTraduzioneImmagineRoute({
    autenticazione: autenticazioneFinta,
    blocco: (c: Parameters<typeof bloccoQuota>[0], operazione: Parameters<typeof bloccoQuota>[1]) =>
      bloccoQuota(c, operazione, { lettura: async () => ({ piano: "gratis", usate: 999, usateOggi: 0 }) }),
    raffica: (() => Promise.resolve(null)) as never,
    segna: async () => {
      segni.push("traduzione-immagine");
    },
  } as never);
  const res = await richiesta(app);
  assert.equal(res.status, 429, "fuori quota: " + res.status);
  assert.deepEqual(segni, [], "il freno non consuma");
});
