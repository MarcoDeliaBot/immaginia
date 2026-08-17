// Valida la chiave nuova senza stamparla: chi sono (solo esito), e una
// generazione PROVA su FLUX.1-schnell servito da Hugging Face (la strada che
// sostituirebbe il ponte fal morto).
import { InferenceClient } from "@huggingface/inference";

const token = process.env.HF_TOKEN;
if (!token) { console.log("ESITO: manca il token"); process.exit(1); }

let who = "no";
try {
  const r = await fetch("https://huggingface.co/api/whoami-v2", {
    headers: { Authorization: `Bearer ${token}` },
  });
  who = r.ok ? "valida" : `rifiutata (HTTP ${r.status})`;
} catch (e) { who = "rete: " + String(e).slice(0, 60); }
console.log("ESITO chiave:", who);

if (who !== "valida") process.exit(1);

// la prova che conta: FLUX.1-schnell via router HF, formato orizzontale piccolo
const client = new InferenceClient(token);
const modelli = ["black-forest-labs/FLUX.1-schnell"];
for (const modello of modelli) {
  try {
    const t0 = Date.now();
    const blob = await client.textToImage({
      model: modello,
      inputs: "a simple red cube on white background",
      parameters: { width: 640, height: 352 },
    });
    const bytes = blob.size;
    console.log(`ESITO ${modello}: IMMAGINE ARRIVATA (${bytes} byte, ${Math.round((Date.now() - t0) / 1000)}s)`);
  } catch (e) {
    console.log(`ESITO ${modello}: rifiuto — ${String(e?.message || e).slice(0, 160)}`);
  }
}
