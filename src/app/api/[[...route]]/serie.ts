// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DELLA GENERAZIONE IN SERIE (voce 266).
//
// POST /api/serie — multipart/form-data con:
//   · `templateId`: il progetto che fa da modello (deve appartenere a chi chiama);
//   · `csv`: il file CSV caricato (una riga = una copia);
//   · uno o più `files`: le copie già renderizzate dal browser con il motore
//     export esistente (canvas fabric → PNG, o jsPDF → PDF).
//
// ── PERCHÉ IL RENDER È NEL BROWSER E LO ZIP QUI ──
// Il motore di render esistente è il canvas fabric CARICATO NEL BROWSER, coi
// font del progetto già pronti: sul server non esiste (renderizzare fabric in
// node pretende canvas nativo — una dipendenza nuova, vietate). Quindi il
// browser disegna e manda le copie; la rotta le conta (tetto 100), ne
// controlla i nomi e le chiude in uno ZIP con JSZip (già dipendenza).
//
// ── IL TETTO ── più di 100 file per batch: 413 e nessun file parziale.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { creaZipSerie, nomeParteValido, type ParteSerie } from "@/features/serie/serie-zip";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";

const app = new Hono().post("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  const ip = getClientIp(c.req.raw.headers);
  const rate = await consumeRateLimitCondiviso(`serie:${me}:${ip}`, 5, 15 * 60_000, getDbTx);
  if (!rate.allowed) {
    c.header("Retry-After", String(rate.retryAfter));
    return c.json({ error: "rate-limit" }, 429);
  }

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "multipart-mancante" }, 400);
  }

  const parti: ParteSerie[] = [];
  const file = form.getAll("files");
  for (const f of file) {
    if (!(f instanceof File)) continue;
    const bytes = new Uint8Array(await f.arrayBuffer());
    parti.push({ nome: f.name, bytes });
  }

  // Il CSV viaggia con le copie: finisce nello ZIP accanto ai file, così il
  // batch resta riproducibile (chi riceve sa da dove veniva ogni nome).
  const csv = form.get("csv");
  let csvBytes: Uint8Array | null = null;
  if (csv instanceof File) {
    csvBytes = new Uint8Array(await csv.arrayBuffer());
  }

  if (parti.length === 0) return c.json({ error: "nessun-file" }, 400);
  if (parti.length > 100) return c.json({ error: "tetto-superato" }, 413);
  for (const p of parti) {
    if (!nomeParteValido(p.nome)) return c.json({ error: "nome-non-valido" }, 400);
  }

  const tutte = csvBytes
    ? [{ nome: "dati.csv", bytes: csvBytes }, ...parti]
    : parti;
  const esito = await creaZipSerie(tutte);
  if (esito.stato !== "ok") {
    return c.json({ error: `zip-${esito.motivo}` }, 400);
  }

  return new Response(new Uint8Array(esito.bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="generazione-serie.zip"',
    },
  });
});

export default app;
