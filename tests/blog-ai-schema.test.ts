import assert from "node:assert/strict";
import test from "node:test";

import {
  INPUT_BLOG_AI,
  RISPOSTA_BLOG_AI,
  articoloDaRisposta,
  contaParole,
  entroDelVenti,
  sbucciaJson,
  testoDelCorpo,
} from "@/lib/blog-ai";
import { leggiConfig } from "@/lib/server/assistente-llm";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 265 — la risposta del modello vale un articolo SOLO se rispetta lo
// schema. Cinque risposte malformate devono essere rifiutate (per poi andare
// al ritento), il conteggio delle parole deve valere come promessa, e la
// mappatura a articolo del blog non deve inventare nulla.
// ═══════════════════════════════════════════════════════════════════════════

const RISPOSTA_BUONA = {
  titolo: "Come scegliere i colori del brand",
  slug: "colori-brand",
  metaDescription:
    "Tre regole pratiche per scegliere i colori del brand: coerenza, contrasto e moderazione, senza lessico da designer.",
  keyword: "colori del brand",
  corpo: [
    { tipo: "paragrafo", testo: "I colori del brand non sono gusti: sono riconoscibilità." },
    { tipo: "titolo", testo: "Le tre regole" },
    { tipo: "elenco", voci: ["Coerenza", "Contrasto", "Moderazione"] },
  ],
  faq: [{ domanda: "Quanti colori servono?", risposta: "Bastano due o tre." }],
  tags: ["brand", "colori"],
  immagini: [
    {
      prompt: "flat lay of brand color swatches, no text, no faces, no logos",
      alt: "Cartoncini con i colori di un brand disposti su un tavolo",
      didascalia: "Una palette che ripete tre colori, non venti.",
      tags: ["palette", "brand"],
    },
  ],
};

test("una risposta completa e ben formata passa", () => {
  const s = RISPOSTA_BLOG_AI.safeParse(RISPOSTA_BUONA);
  assert.ok(s.success, JSON.stringify(s.error?.issues ?? []));
});

test("cinque risposte malformate sono rifiutate", () => {
  // 1. slug con maiuscole e spazi: non è un indirizzo, non si ripara al buio
  assert.ok(
    !RISPOSTA_BLOG_AI.safeParse({ ...RISPOSTA_BUONA, slug: "Colori Brand!!" })
      .success,
    "lo slug fuori formato passa",
  );
  // 2. meta description oltre i 155: Google la tronca, il contratto era questo
  assert.ok(
    !RISPOSTA_BLOG_AI.safeParse({
      ...RISPOSTA_BUONA,
      metaDescription: "x".repeat(156),
    }).success,
    "la meta description da 156 caratteri passa",
  );
  // 3. corpo troppo corto: un articolo con due righe non è un articolo
  assert.ok(
    !RISPOSTA_BLOG_AI.safeParse({
      ...RISPOSTA_BUONA,
      corpo: [{ tipo: "paragrafo", testo: "ciao" }],
    }).success,
    "il corpo di un solo blocco passa",
  );
  // 4. un blocco di tipo inventato: fuori schema
  assert.ok(
    !RISPOSTA_BLOG_AI.safeParse({
      ...RISPOSTA_BUONA,
      corpo: [...RISPOSTA_BUONA.corpo, { tipo: "video", url: "…" }],
    }).success,
    "il blocco sconosciuto passa",
  );
  // 5. testo non-JSON (il modello ci scrive attorno senza graffe): non è
  //    recuperabile nemmeno dalla sbucciatura
  assert.equal(sbucciaJson("Mi dispiace, non posso scrivere articoli."), "Mi dispiace, non posso scrivere articoli.");
  assert.ok(!RISPOSTA_BLOG_AI.safeParse("una stringa").success);
});

test("la sbucciatura toglie i recinti di codice e le frasi di servizio", () => {
  const avvolto =
    "Ecco l'articolo:\n```json\n" + JSON.stringify(RISPOSTA_BUONA) + "\n```";
  const s = RISPOSTA_BLOG_AI.safeParse(JSON.parse(sbucciaJson(avvolto)));
  assert.ok(s.success, "un JSON dentro i recinti ```json deve passare");
});

test("l'input di Marco: i campi mancati prendono il default onesto", () => {
  const i = INPUT_BLOG_AI.safeParse({
    argomento: "come scegliere i colori del brand",
    titolo: "Come scegliere i colori del brand",
    parole: 1000,
  });
  assert.ok(i.success);
  assert.equal(i.success && i.data.lingua, "it");
  assert.equal(i.success && i.data.tono, "professionale");
  assert.ok(i.success && i.data.tags.length === 0);
});

test("il conteggio delle parole: la promessa è ±20%, e si misura", () => {
  assert.equal(contaParole("uno due tre quattro"), 4);
  assert.equal(contaParole("   "), 0);
  assert.ok(entroDelVenti(1000, 1000));
  assert.ok(entroDelVenti(850, 1000), "−15% sta nel ±20%");
  assert.ok(entroDelVenti(1150, 1000), "+15% sta nel ±20%");
  assert.ok(!entroDelVenti(700, 1000), "−30% è fuori");
  assert.ok(!entroDelVenti(1400, 1000), "+40% è fuori");
  const testo = testoDelCorpo([
    { tipo: "paragrafo", testo: "uno due tre" },
    { tipo: "elenco", voci: ["quattro", "cinque"] },
    { tipo: "sottotitolo", testo: "sei" },
  ]);
  assert.equal(contaParole(testo), 6);
});

test("la mappatura a articolo: le FAQ diventano H2 + H3, i tag si fondono senza doppioni", () => {
  const validata = RISPOSTA_BLOG_AI.safeParse(RISPOSTA_BUONA);
  assert.ok(validata.success, JSON.stringify(validata.error?.issues ?? []));
  const a = articoloDaRisposta(validata.data, {
    argomento: "colori del brand",
    titolo: "Come scegliere i colori del brand",
    tags: ["brand"],
    parole: 1000,
    lingua: "en",
    tono: "professionale",
  });
  const tipi = a.corpo.map((b) => (b as { tipo: string }).tipo);
  assert.ok(tipi.includes("titolo"), "la sezione FAQ c'è");
  assert.ok(tipi.includes("sottotitolo"), "le domande FAQ sono H3");
  assert.deepEqual(a.tags, ["brand", "colori"], "unione senza doppioni");
  assert.equal(a.lang, "en", "la lingua è quella SCELTA, non l'italiano");
  assert.equal(a.domanda, "colori del brand", "la keyword diventa la domanda");
});

test("fallback provider: la catena si legge dall'ambiente, il ripiego non è mai silenzioso", () => {
  // A pagamento: il modello scelto, e basta. I gratuiti ENTRANO solo se
  // qualcuno ha acceso il ripiego a mano — è la regola dell'assistente
  // che qui non si tocca, si eredita.
  const pagamento = leggiConfig({ ASSISTENTE_MODALITA: "pagamento", OPENROUTER_API_KEY: "k" });
  assert.equal(pagamento.modelli.length, 1);
  const conRipiego = leggiConfig({
    ASSISTENTE_MODALITA: "pagamento",
    OPENROUTER_API_KEY: "k",
    ASSISTENTE_RIPIEGO_GRATUITO: "1",
  });
  assert.ok(conRipiego.modelli.length > 1, "il ripiego acceso allunga la catena");
  // Gratuito: la catena dei :free in ordine.
  const gratuito = leggiConfig({ ASSISTENTE_MODALITA: "gratuito", OPENROUTER_API_KEY: "k" });
  assert.ok(gratuito.modelli.length > 1, "la catena gratuita ha più di un modello");
  // Senza chiave la config esiste, ma chiediAlModello rifiuta prima della rete.
  const senzaChiave = leggiConfig({ ASSISTENTE_MODALITA: "pagamento" });
  assert.equal(senzaChiave.chiave, null);
});
