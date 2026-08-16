// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA VIVA DELLE PROPORZIONI (voce 106, 16/8) — cinque preset, due strade.
//
// La voce non si chiude con i mock: chiede che 1:1, 16:9, 9:16, 3:4 e 4:3
// NASCANO davvero nel rapporto richiesto, dai fornitori veri, con file veri.
// Questo script chiede una generazione reale per ogni preset su ENTRAMBE le
// strade che la rotta usa — il fornitore nominato (fal-ai, con `image_size`
// nella sua lingua) e il ripiego gratuito (lo Space, con width/height
// posizionali) — e misura i byte tornati con lo stesso `misuraImmagine`
// della consegna.
//
// ⚠️ SPENDE: ogni immagine costa crediti fal (la prima strada) o quota
// ZeroGPU (il ripiego). Non sta nei cancelli automatici per questo: si lancia
// a mano, una volta per chiusura di voce, e il suo esito si registra nel
// diario.
//
// Uso: HF_TOKEN=… npx tsx scripts/prova-proporzioni-106.ts
// ─────────────────────────────────────────────────────────────────────────────
import { IMAGE_RATIOS, ratioSize } from "@/lib/image-prompt";
import { FAL, SPACE } from "@/lib/fornitori-immagine";
import { confrontaProporzioni } from "@/lib/proporzioni-immagine";

interface Misura {
  width: number;
  height: number;
}

const PROMPT = "una piccola barca rossa su un lago calmo, luce del mattino";

const misura = async (bytes: Buffer): Promise<Misura | null> => {
  const { misuraImmagine } = await import("@/lib/server/misura-immagine");
  try {
    return await misuraImmagine(bytes);
  } catch {
    return null;
  }
};

/** La prima strada: il fornitore nominato, la misura nella SUA lingua. */
async function viaFal(
  token: string,
  size: Misura,
): Promise<{ bytes: Buffer } | { errore: string }> {
  const parametri = FAL.misuraIn(size);
  if (!parametri) return { errore: "misura non esprimibile" };
  const { InferenceClient } = await import("@huggingface/inference");
  const client = new InferenceClient(token);
  const blob = (await client.textToImage(
    {
      provider: FAL.id,
      model: FAL.modello,
      inputs: PROMPT,
      parameters: { num_inference_steps: 4, ...parametri },
    },
    { outputType: "blob" },
  )) as Blob;
  return { bytes: Buffer.from(await blob.arrayBuffer()) };
}

/** Il ripiego: lo Space ufficiale, API Gradio, parametri posizionali. */
async function viaSpace(
  token: string,
  size: Misura,
): Promise<{ bytes: Buffer } | { errore: string }> {
  const parametri = SPACE.misuraIn(size);
  if (!parametri) return { errore: "misura non esprimibile" };
  const base = `https://${SPACE.modello}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const call = await fetch(`${base}/gradio_api/call/infer`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      data: [PROMPT, 0, true, parametri.width, parametri.height, 4],
    }),
  });
  if (!call.ok) return { errore: `call ${call.status}` };
  const { event_id: eventId } = (await call.json()) as { event_id?: string };
  if (!eventId) return { errore: "nessun evento" };
  const stream = await fetch(`${base}/gradio_api/call/infer/${eventId}`, {
    headers,
  });
  if (!stream.ok) return { errore: `stream ${stream.status}` };
  const testo = await stream.text();
  const righe = testo
    .split("\n")
    .filter((r) => r.startsWith("data:"))
    .map((r) => r.slice(5).trim());
  for (let i = righe.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(righe[i]);
      const file = Array.isArray(parsed) ? parsed[0] : null;
      const url: string | undefined =
        file?.url ??
        (file?.path ? `${base}/gradio_api/file=${file.path}` : undefined);
      if (!url) continue;
      const img = await fetch(url, { headers });
      if (!img.ok) continue;
      return { bytes: Buffer.from(await img.arrayBuffer()) };
    } catch {
      /* riga non-JSON */
    }
  }
  return { errore: "nessun file" };
}

const esegui = async () => {
  const token = process.env.HF_TOKEN;
  if (!token) {
    console.error("PROVA-106: manca HF_TOKEN");
    process.exit(2);
  }
  const risultati: string[] = [];
  let falliti = 0;
  // Si può chiedere una sola parte: `npx tsx scripts/prova-proporzioni-106.ts
  // ritratto cartolina` — per riprovare i preset rimasti quando la quota
  // ZeroGPU torna, senza rifare anche gli altri.
  const richiesti = process.argv.slice(2).filter(Boolean);
  const daProvare = richiesti.length
    ? IMAGE_RATIOS.filter((p) => richiesti.includes(p.id))
    : [...IMAGE_RATIOS];
  for (const preset of daProvare) {
    const size = ratioSize(preset.id);
    for (const [nome, strada] of [
      ["fal", viaFal],
      ["space", viaSpace],
    ] as const) {
      let esito: Awaited<ReturnType<typeof strada>>;
      try {
        esito = await strada(token, size);
      } catch (errore) {
        // Un fornitore che rifiuta (401, crediti, coda) è un DATO, non un
        // inciampo: si registra e si continua — l'altra strada deve pur
        // rispondere alla domanda della voce.
        const dettaglio =
          errore instanceof Error ? errore.message.slice(0, 120) : String(errore);
        esito = { errore: dettaglio };
      }
      if ("errore" in esito) {
        risultati.push(
          `${preset.id} (${size.width}×${size.height}) · ${nome}: NON DISPONIBILE — ${esito.errore}`,
        );
        continue;
      }
      const misurata = await misura(esito.bytes);
      if (!misurata) {
        falliti++;
        risultati.push(
          `${preset.id} · ${nome}: ${esito.bytes.length} byte NON MISURABILI — rosso`,
        );
        continue;
      }
      const verdetto = confrontaProporzioni(size, misurata);
      if (!verdetto.ok) falliti++;
      risultati.push(
        `${preset.id} (${size.width}×${size.height}) · ${nome}: nata ` +
          `${misurata.width}×${misurata.height} — ` +
          (verdetto.ok ? "rapporto GIUSTO" : "rapporto SBAGLIATO") +
          ` (scarto ${verdetto.scarto.toFixed(3)})`,
      );
    }
  }
  console.log("═══ PROVA VIVA 106 — cinque preset, due strade ═══");
  for (const r of risultati) console.log(`  ${r}`);
  console.log(
    falliti === 0
      ? "═══ NESSUN RAPPORTO SBAGLIATO ═══"
      : `═══ ${falliti} RAPPORTI SBAGLIATI ═══`,
  );
  process.exit(falliti === 0 ? 0 : 1);
};

void esegui().catch((errore) => {
  console.error("PROVA-106:", errore);
  process.exit(2);
});
