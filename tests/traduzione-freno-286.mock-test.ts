import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 156, incarico 286 — IL FRENO CONDIVISO SULLA TRADUZIONE IMMAGINI.
// Idioma 243/284: Free con quota esaurita → 429 e ZERO chiamate al modello;
// Ultra passa e la traduzione torna. Le dipendenze sono iniettate nella
// factory della rotta (niente mock.module, niente rete, niente database).
// ─────────────────────────────────────────────────────────────────────────────

import { createTraduzioneImmagineRoute } from "../src/app/api/[[...route]]/traduzione-immagine";
import { bloccoQuota } from "../src/lib/server/blocco-quota";
import type { LetturaQuota } from "../src/lib/server/blocco-quota";

const autenticazioneFinta = async (c: {
  set: (chiave: string, valore: unknown) => void;
}, prossima: () => Promise<void>) => {
  c.set("authUser", { token: { id: "utente-1", email: "t@t.io" } });
  await prossima();
};

const appCon = (lettura: () => Promise<LetturaQuota>, gateway: () => Promise<string | null>) =>
  createTraduzioneImmagineRoute({
    autenticazione: autenticazioneFinta,
    blocco: (c, operazione) => bloccoQuota(c, operazione, { lettura }),
    raffica: (() => Promise.resolve(null)) as never,
    gateway,
  });

const richiesta = (app: ReturnType<typeof createTraduzioneImmagineRoute>) =>
  app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ testi: { c1: "Benvenuto 9,99 €" }, lingua: "inglese" }),
  });

test("Gratis con la quota esaurita → 429 e ZERO chiamate al modello", async () => {
  const chiamate: number[] = [];
  const app = appCon(
    async () => ({ piano: "gratis", usate: 999, usateOggi: 0 }),
    async () => {
      chiamate.push(1);
      return '{"traduzioni":[{"n":1,"testo":"hello"}]}';
    },
  );
  const res = await richiesta(app);
  if (res.status !== 429) console.log("diag free:", res.status, JSON.stringify(await res.json()).slice(0, 200));
  assert.equal(res.status, 429);
  assert.deepEqual(chiamate, [], "il modello non deve essere chiamato col freno in atto");
  const corpo = (await res.json()) as { data?: unknown; error?: string; finestra?: string };
  assert.equal(corpo.error, "quota-ai");
  assert.equal(corpo.finestra, "mese");
});

test("Ultra passa: UNA chiamata al gateway e le traduzioni tornano", async () => {
  const chiamate: number[] = [];
  const app = appCon(
    async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }),
    async () => {
      chiamate.push(1);
      return '{"traduzioni":[{"n":1,"testo":"Welcome 9,99 €"}]}';
    },
  );
  const res = await richiesta(app);
  assert.equal(res.status, 200);
  assert.deepEqual(chiamate, [1], "il modello viene chiamato UNA volta sola");
  const corpo = (await res.json()) as { traduzioni: Record<string, string>; servizioAssente: boolean };
  assert.equal(corpo.servizioAssente, false);
  assert.equal(corpo.traduzioni.c1, "Welcome 9,99 €");
});
