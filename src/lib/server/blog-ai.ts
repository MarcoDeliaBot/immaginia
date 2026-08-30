// ─────────────────────────────────────────────────────────────────────────────
// L'ARTICOLO CHE SCRIVE L'AI (voce 265, 31/8) — la parte del SERVER.
//
// Lo schema, il prompt e la mappatura stanno in `lib/blog-ai.ts` (puri, provati
// senza rete). Qui c'è l'unica cosa che non si può provare senza uscire:
// la chiamata al motore dell'assistente, con il ritento quando il modello non
// rispetta lo schema.
// ─────────────────────────────────────────────────────────────────────────────
import {
  MESSAGGIO_RITENTO,
  PROMPT_SISTEMA,
  RISPOSTA_BLOG_AI,
  costruisciDomanda,
  contaParole,
  entroDelVenti,
  sbucciaJson,
  testoDelCorpo,
  type InputBlogAi,
  type RispostaBlogAi,
} from "@/lib/blog-ai";

export {
  INPUT_BLOG_AI,
  MESSAGGIO_RITENTO,
  PROMPT_SISTEMA,
  RISPOSTA_BLOG_AI,
  articoloDaRisposta,
  costruisciDomanda,
  contaParole,
  entroDelVenti,
  sbucciaJson,
  testoDelCorpo,
  type InputBlogAi,
  type RispostaBlogAi,
} from "@/lib/blog-ai";

export interface EsitoBlogAi {
  ok: boolean;
  modello?: string;
  risposta?: RispostaBlogAi;
  /** Le parole effettive dell'articolo generato, per la promessa fatta. */
  parole?: number;
  /** La promessa era ±20%? Serve al pannello per dirlo, non per nasconderlo. */
  inLunghezza?: boolean;
  errore?: string;
  dettaglio?: string;
}

/** Sbucciatura + parse: `null` su qualunque testo che non contiene un oggetto.
 * Il parse NON deve potere lanciare fuori dal giro di validazione: una
 * risposta garbage è un caso previsto, non un guasto. */
const parsa = (testo: string): unknown => {
  try {
    return JSON.parse(sbucciaJson(testo));
  } catch {
    return null;
  }
};

/**
 * La generazione vera: una chiamata, un ritento. `chiediAlModello` già conosce
 * la catena dei provider e il suo silenzio onesto (null = nessuno ha risposto):
 * qui aggiungiamo solo la validazione dello schema e il secondo giro.
 *
 * `maxTokens` sale a 8000: un articolo da 2000 parole è ~3000 token di testo
 * più il JSON di struttura — con i 2000 delle bozze ticket il conto finiva a
 * metà articolo, e «finire a metà» per un testo lungo è il guasto peggiore.
 */
export const generaBozzaBlog = async (
  input: InputBlogAi,
  env: Record<string, string | undefined> = process.env,
): Promise<EsitoBlogAi> => {
  const { chiediAlModello } = await import("@/lib/server/assistente-llm");
  const domanda = costruisciDomanda(input);

  let risposta = await chiediAlModello(PROMPT_SISTEMA, domanda, env, { maxTokens: 8000 });
  if (!risposta) {
    return { ok: false, errore: "modello-muto" };
  }
  let provato = RISPOSTA_BLOG_AI.safeParse(parsa(risposta.testo));
  if (!provato.success) {
    // UN ritento: al modello si dice PERCHÉ la prima non andava bene.
    risposta = await chiediAlModello(
      PROMPT_SISTEMA,
      `${domanda}\n\n${MESSAGGIO_RITENTO}`,
      env,
      { maxTokens: 8000 },
    );
    if (!risposta) return { ok: false, errore: "modello-muto" };
    provato = RISPOSTA_BLOG_AI.safeParse(parsa(risposta.testo));
  }
  if (!provato.success) {
    return {
      ok: false,
      errore: "formato-non-valido",
      dettaglio: provato.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  }

  const parole = contaParole(testoDelCorpo(provato.data.corpo));
  return {
    ok: true,
    modello: risposta.modello,
    risposta: provato.data,
    parole,
    inLunghezza: entroDelVenti(parole, input.parole),
  };
};
