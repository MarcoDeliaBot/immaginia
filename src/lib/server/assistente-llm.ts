// ─────────────────────────────────────────────────────────────────────────────
// IL MODELLO CHE SCRIVE LE BOZZE — TRE POSIZIONI, UN INTERRUTTORE (8/8)
//
// Marco: «mettiamo una llm (forse gratuita o forse no, dopo dammi la
// possibilità di scegliere) che legge tutto il ticket e con delle regole che
// dare propone una risposta», e poi: «a pagamento per iniziare, ma aggiungi
// l'opzione che posso scegliere quelle free, perché magari metto anche ollama».
//
// ── LE TRE POSIZIONI ──
//   `pagamento` (predefinita) — OpenRouter con un modello a pagamento.
//   `gratuito`               — la catena di modelli `:free`, provati in ordine.
//   `locale`                 — Ollama sulla macchina di Marco, che non manda
//                              niente fuori.
// Parlano tutte e tre la stessa lingua (`/chat/completions` in stile OpenAI),
// quindi il codice e' uno solo: cambiano indirizzo, chiave ed elenco di modelli.
//
// ── ⚠️ LA REGOLA CHE NON SI PUO' TOGLIERE: NIENTE RIPIEGO DI NASCOSTO ──
// Se la modalita' e' `pagamento` e la chiamata fallisce, questa funzione torna
// `null` — **non ripiega sui modelli gratuiti**. Sembra un servizio in meno, ed
// e' invece il motivo per cui la scelta esiste: si paga per NON mandare i
// ticket a chi puo' conservarli e addestrarci sopra. Un ripiego silenzioso
// manderebbe li' proprio i messaggi delle giornate storte, quando il fornitore
// principale e' in difficolta', e nessuno lo saprebbe mai.
// Chi lo vuole lo accende a mano con `ASSISTENTE_RIPIEGO_GRATUITO=1`, e allora
// e' una decisione, non un caso.
//
// ── PERCHE' NON RIUSO `openrouterChat` DI `ai.ts` ──
// Quella funzione e' cablata sui soli modelli gratuiti (`OPENROUTER_FREE_MODELS`)
// e serve i testi dell'editor, dove un modello che conserva il prompt non e' un
// problema: li' dentro passa «fammi uno slogan per una pizzeria». Qui passano i
// ticket, che contengono email, indirizzi e ogni tanto password scritte per
// sbaglio. Stessa forma, rischio diverso: separare i due percorsi impedisce che
// un domani qualcuno cambi l'elenco per l'editor e sposti anche questo.
// ─────────────────────────────────────────────────────────────────────────────

/** Le tre posizioni dell'interruttore. */
export type ModalitaAssistente = "pagamento" | "gratuito" | "locale";

/**
 * I modelli gratuiti — **verificati vivi l'8/8/2026** sul listino di OpenRouter.
 *
 * ⚠️ E LA VERIFICA NON E' PIGNOLERIA: l'elenco precedente era stato controllato
 * il 15/07, tre settimane prima, e **due dei cinque erano gia' spariti**
 * (`qwen3-next-80b` e `llama-3.3-70b`). Gli slug gratuiti muoiono senza
 * preavviso, e un elenco di modelli morti non da' errore: il ciclo li prova
 * tutti, fallisce tutti, e non esce nessuna bozza. Questo e' anche il motivo
 * per cui la modalita' predefinita e' quella a pagamento.
 *
 * Si ricontrolla cosi', in cinque secondi e senza chiave — il listino e'
 * pubblico:
 *   curl -s https://openrouter.ai/api/v1/models | grep -o '"id":"[^"]*:free"'
 *
 * Scelti fra i quattordici gratuiti in listino: esclusi quelli da codice
 * (`north-mini-code`, `laguna-*`), il classificatore di sicurezza
 * (`content-safety`), i modelli con la vista e i piu' piccoli. Il primo e'
 * gemma perche' e' **la famiglia che ho misurato davvero** l'8/8 (gemma4 in
 * locale, su Ollama): produce prosa italiana corretta e sa astenersi.
 */
const GRATUITI = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "google/gemma-4-26b-a4b-it:free",
  "openai/gpt-oss-20b:free",
];

/**
 * Il modello a pagamento predefinito.
 *
 * E' lo stesso che Marco usa gia' nel suo OpenWA AI Bridge: economico, veloce,
 * e soprattutto **gia' provato da lui su un lavoro identico** — leggere una
 * conversazione e proporre una risposta. Fra un modello nuovo e uno che vive
 * gia' nelle sue mani, vince il secondo.
 */
const A_PAGAMENTO = "anthropic/claude-3.5-haiku";

export interface ConfigAssistente {
  modalita: ModalitaAssistente;
  indirizzo: string;
  chiave: string | null;
  modelli: string[];
  /** `true` solo se qualcuno ha acceso il ripiego a mano. */
  ripiegoGratuito: boolean;
}

/**
 * Legge l'ambiente e dice con chi si parla. Pura: prende l'ambiente come
 * argomento, cosi' si puo' provare senza toccare `process.env`.
 */
export const leggiConfig = (
  env: Record<string, string | undefined>,
): ConfigAssistente => {
  const grezza = (env.ASSISTENTE_MODALITA || "pagamento").trim().toLowerCase();
  const modalita: ModalitaAssistente =
    grezza === "gratuito" || grezza === "locale" ? grezza : "pagamento";
  const scelto = (env.ASSISTENTE_MODELLO || "").trim();

  if (modalita === "locale") {
    // Ollama parla OpenAI su `/v1`. La chiave non serve e non si inventa: se
    // si mandasse una stringa finta, un proxy davanti a Ollama la accetterebbe
    // come valida e nessuno si accorgerebbe che non protegge niente.
    const base = (env.OLLAMA_URL || "http://127.0.0.1:11434/v1").replace(/\/+$/, "");
    return {
      modalita,
      indirizzo: `${base}/chat/completions`,
      chiave: null,
      modelli: [scelto || "llama3.1:8b"],
      ripiegoGratuito: false,
    };
  }

  const chiave = (env.OPENROUTER_API_KEY || "").trim() || null;
  const ripiegoGratuito = env.ASSISTENTE_RIPIEGO_GRATUITO === "1";
  return {
    modalita,
    indirizzo: "https://openrouter.ai/api/v1/chat/completions",
    chiave,
    modelli:
      modalita === "gratuito"
        ? scelto
          ? [scelto]
          : GRATUITI
        : // A pagamento: il modello scelto, e i gratuiti DOPO solo se qualcuno
          // ha acceso il ripiego di proposito.
          [scelto || A_PAGAMENTO, ...(ripiegoGratuito ? GRATUITI : [])],
    ripiegoGratuito,
  };
};

/**
 * Chiede al modello. Torna `null` se non risponde nessuno — e chi chiama, in
 * quel caso, **non scrive nessuna bozza**: meglio niente che una risposta a
 * meta'.
 *
 * `opzioni.maxTokens` (voce 265): chi scrive un ARTICOLO chiede più spazio dei
 * 2000 delle bozze ticket — un testo lungo troncato a metà è il guasto peggiore
 * («finish_reason: length», HTTP 200, contenuto mutato). Il valore di default
 * resta quello misurato l'8/8: chi non chiede, non cambia.
 */
export const chiediAlModello = async (
  sistema: string,
  domanda: string,
  env: Record<string, string | undefined> = process.env,
  opzioni?: { maxTokens?: number },
): Promise<{ testo: string; modello: string } | null> => {
  const cfg = leggiConfig(env);
  // Su OpenRouter senza chiave non si va da nessuna parte. In locale la chiave
  // non serve, quindi il controllo vale solo per le altre due posizioni.
  if (cfg.modalita !== "locale" && !cfg.chiave) return null;

  let ultimoStato: number | null = null;
  for (const modello of cfg.modelli) {
    try {
      const risposta = await fetch(cfg.indirizzo, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cfg.chiave ? { Authorization: `Bearer ${cfg.chiave}` } : {}),
        },
        body: JSON.stringify({
          model: modello,
          messages: [
            { role: "system", content: sistema },
            { role: "user", content: domanda },
          ],
          // ⚠️ Bassa di proposito. Una bozza di assistenza deve essere
          // prevedibile e ripetibile: la fantasia qui dentro si chiama
          // «inventarsi una funzione che non esiste».
          temperature: 0.2,
          // ⚠️ NON 600, ed e' misurato l'8/8 contro Ollama, non stimato.
          // I modelli che ragionano scrivono il ragionamento in un campo a
          // parte (`reasoning`) ma lo pagano con lo STESSO budget: su gemma4
          // il pensiero era 2.434 caratteri, e con 600 il conto finiva prima
          // di arrivare alla risposta — `finish_reason: "length"`, HTTP 200,
          // e **contenuto vuoto**. Cioe' tredici secondi e nessuna bozza,
          // senza niente da leggere. Con spazio a sufficienza la stessa
          // domanda produce una risposta giusta in 733 token.
          max_tokens: opzioni?.maxTokens ?? 2000,
        }),
      });
      if (!risposta.ok) {
        // ⚠️ SI DICE PERCHE'. Un fallimento muto qui e' lo stesso difetto che
        // il 6/8 ha tenuto spento il Centro assistenza per quattro giorni: tre
        // `catch` nudi e nessuno che scrivesse niente. Il caso piu' probabile
        // e' `402` — la chiave OpenRouter esiste da 24 giorni ma finora serviva
        // solo i modelli gratuiti, quindi il credito potrebbe essere zero, e
        // senza questa riga si aspetterebbero bozze che non arrivano mai.
        // Si registra lo STATO e il modello, mai il corpo: li' dentro c'e' il
        // testo del ticket.
        console.error("[assistente] modello rifiutato", modello, risposta.status);
        ultimoStato = risposta.status;
        continue;
      }
      const dati = await risposta.json();
      const testo: string | undefined = dati?.choices?.[0]?.message?.content;
      if (testo && testo.trim()) return { testo: testo.trim(), modello };
      // ⚠️ QUI CI SI CASCA: `200` con contenuto VUOTO. Il controllo qui sopra
      // guarda `risposta.ok`, che in questo caso e' vero — quindi senza questa
      // riga il giro finisce in silenzio e chi guarda vede solo «nessuna
      // bozza», indistinguibile da «il modello si e' astenuto». Succede
      // davvero: l'8/8 con `max_tokens` basso il motivo era `length`, cioe' lo
      // spazio finito nel ragionamento. Il motivo si scrive, sempre.
      console.error(
        "[assistente] risposta vuota",
        modello,
        "motivo:",
        dati?.choices?.[0]?.finish_reason ?? "sconosciuto",
      );
    } catch {
      // Il modello successivo. Se erano tutti, si torna `null` piu' sotto.
    }
  }
  if (ultimoStato)
    console.error(
      `[assistente] nessun modello ha risposto (ultimo stato ${ultimoStato}` +
        (ultimoStato === 402 ? ", cioe' credito OpenRouter esaurito" : "") +
        ")",
    );
  return null;
};
