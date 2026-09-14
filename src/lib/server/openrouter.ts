// ─────────────────────────────────────────────────────────────────────────────
// OPENROUTER, IN UN POSTO SOLO (voce 107, 16/8).
//
// Stava dentro `ai.ts` come funzione privata: la preparazione dei prompt
// italiani (voce 107) ha bisogno dello stesso passaggio linguistico, e
// duplicarlo vorrebbe dire due liste di modelli che invecchiano separatamente.
// Si estrae SENZA CAMBIARE NULLA: stessi modelli nello stesso ordine, stesso
// giro di prove, stesso `null` quando nessuno risponde — è quel `null` che i
// chiamanti usano per decidere il ripiego. Gli slug si verificano sul vivo:
// un modello che sparisce va tolto da qui (e solo qui).
// ─────────────────────────────────────────────────────────────────────────────

// La route prova in ordine finché uno risponde (auto-fallback).
export const OPENROUTER_FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "openai/gpt-oss-20b:free",
  "google/gemma-4-26b-a4b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
] as const;

/** Le opzioni del giro: chi non le passa resta com'era (max 500 token, temperatura di default). */
export interface OpzioniChat {
  temperature?: number;
  maxTokens?: number;
}

export async function openrouterChat(
  prompt: string,
  system: string,
  opzioni: OpzioniChat = {},
): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;

  for (const model of OPENROUTER_FREE_MODELS) {
    try {
      const res = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
            max_tokens: opzioni.maxTokens ?? 500,
            ...(opzioni.temperature !== undefined ? { temperature: opzioni.temperature } : {}),
          }),
        },
      );
      if (!res.ok) continue;
      const json = await res.json();
      const content: string | undefined =
        json?.choices?.[0]?.message?.content;
      if (content && content.trim()) return content.trim();
    } catch {
      // prova il modello successivo
    }
  }
  return null;
}
