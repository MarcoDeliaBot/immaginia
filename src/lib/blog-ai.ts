// ─────────────────────────────────────────────────────────────────────────────
// L'ARTICOLO CHE SCRIVE L'AI (voce 265, 31/8) — la parte PURA.
//
// Lo schema della risposta, il prompt di sistema, l'estrazione del JSON, il
// conteggio delle parole e la mappatura a articolo del blog: tutto quello che
// si può provare senza rete e senza database. Lo usa il server (per generare)
// e il client (per assemblare la bozza e mostrare il progresso) — UNA copia
// dello schema, non due che divergono.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";

// ── L'INPUT DI MARCO (passo 1) + le risposte alle domande (passo 2) ────────
export const INPUT_BLOG_AI = z.object({
  argomento: z.string().trim().min(5).max(2_000),
  titolo: z.string().trim().min(3).max(200),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  // Le opzioni della domanda «quante parole?» — 2000 significa «2000 o più».
  parole: z.union([z.literal(600), z.literal(1000), z.literal(1500), z.literal(2000)]),
  // BCP-47 a corto raggio: la lingua SCELTA, non l'italiano di default.
  lingua: z.string().trim().min(2).max(12).default("it"),
  tono: z.enum(["professionale", "amichevole", "tecnico"]).default("professionale"),
  // Facoltativa: precompilata dal titolo nell'interfaccia.
  keyword: z.string().trim().max(100).optional(),
});
export type InputBlogAi = z.infer<typeof INPUT_BLOG_AI>;

// ── LA RISPOSTA DEL MODELLO ─────────────────────────────────────────────────
// I blocchi hanno le STESSE forme di `BlocoArticolo` (blog.ts): la mappatura
// è quasi identità, e ciò che il modello inventa fuori schema non passa.
const BLOCO_RISPOSTA = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("paragrafo"), testo: z.string().min(1) }),
  z.object({ tipo: z.literal("titolo"), testo: z.string().min(1) }),
  z.object({ tipo: z.literal("sottotitolo"), testo: z.string().min(1) }),
  z.object({ tipo: z.literal("elenco"), voci: z.array(z.string().min(1)).min(2) }),
  z.object({
    tipo: z.literal("citazione"),
    testo: z.string().min(1),
    fonte: z.string().optional(),
  }),
]);

export const RISPOSTA_BLOG_AI = z.object({
  titolo: z.string().min(3).max(200),
  // Minuscolo e trattini: la stessa regola di `slugValido` — ma qui non si
  // ripara, si rifiuta, perché la riparazione silenziosa di uno slug cambia
  // l'indirizzo pubblico senza che nessuno lo veda.
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  metaDescription: z.string().min(50).max(155),
  keyword: z.string().min(2).max(100),
  corpo: z.array(BLOCO_RISPOSTA).min(3),
  faq: z
    .array(z.object({ domanda: z.string().min(3), risposta: z.string().min(1) }))
    .max(3)
    .default([]),
  tags: z.array(z.string().min(1).max(40)).max(10).default([]),
  // Le immagini che il CLIENTE genererà coi suoi endpoint (voce 160/180):
  // il modello decide il soggetto, l'utente spende la sua quota con le
  // regole che già esistono.
  immagini: z
    .array(
      z.object({
        prompt: z.string().min(5).max(600),
        alt: z.string().min(5).max(250),
        didascalia: z.string().max(250).default(""),
        tags: z.array(z.string().min(1).max(40)).max(10).default([]),
      }),
    )
    .max(2)
    .default([]),
});
export type RispostaBlogAi = z.infer<typeof RISPOSTA_BLOG_AI>;

// ── IL PROMPT DI SISTEMA ────────────────────────────────────────────────────
export const PROMPT_SISTEMA = `Sei il redattore del blog di Immaginia, un editor grafico nel browser. Scrivi articoli veri, utili, verificabili.

REGOLE DI STRUTTURA (piramide SEO):
- L'articolo ha UN SOLO H1: è il titolo dell'articolo, NON lo ripetere nel corpo.
- Il corpo apre con una sezione "titolo" (H2) che risponde subito alla domanda del lettore.
- Sezioni come "titolo" (H2), sottosezioni come "sottotitolo" (H3). MAI salti di livello: mai un H3 prima del primo H2, mai un H3 senza il suo H2.
- Paragrafi di 2-4 frasi. Dove un elenco è più chiaro di un paragrafo, usa "elenco".
- Chiudi (facoltativo, se il tono lo consente) con una sezione "Domande frequenti": titolo H2, poi le FAQ — ogni domanda è un "sottotitolo" (H3) seguito da un paragrafo di risposta.

REGOLE SEO:
- metaDescription: al massimo 155 caratteri, completa, con la parola chiave.
- slug: corto, in minuscolo, parole separate da trattini, con la parola chiave. Solo lettere ascii minuscole, cifre e trattini.
- La parola chiave deve comparire nel PRIMO paragrafo, in modo naturale.

REGOLE DI ONESTÀ (non negoziabili):
- Niente consigli medici, legali o finanziari presentati come tassativi.
- Niente fatti inventati con cifre, date o nomi precisi: se un dato serve e non è noto con certezza, scrivilo nel testo come [DA VERIFICARE] — chi pubblica lo controllerà.
- Niente promesse di risultati garantiti.

LINGUA: scrivi TUTTO (titolo, corpo, FAQ, meta description, tag) nella lingua richiesta dall'utente.

Rispondi SOLO con un oggetto JSON, senza testo prima né dopo, con questi campi:
{"titolo": "...", "slug": "...", "metaDescription": "...", "keyword": "...", "corpo": [{"tipo": "paragrafo"|"titolo"|"sottotitolo", "testo": "..."} | {"tipo": "elenco", "voci": ["...", "..."]} | {"tipo": "citazione", "testo": "...", "fonte": "..."}], "faq": [{"domanda": "...", "risposta": "..."}], "tags": ["...", "..."], "immagini": [{"prompt": "soggetto fotografico in inglese per un generatore di immagini, no testo nell'immagine, no volti, no loghi", "alt": "descrizione per chi non vede l'immagine, nella lingua dell'articolo", "didascalia": "didascalia nella lingua dell'articolo", "tags": ["...", "..."]}]}

Le immagini: al massimo 2 (la prima è la copertina). I prompt delle immagini sono in INGLESE; alt, didascalia e tags delle immagini sono nella lingua dell'articolo.`;

/** La domanda dell'utente: i dati scelti nell'interfaccia, nient'altro. */
export const costruisciDomanda = (i: InputBlogAi): string =>
  [
    `Argomento: ${i.argomento}`,
    `Titolo proposto: ${i.titolo}`,
    `Tags dell'articolo: ${i.tags.length ? i.tags.join(", ") : "(sceglierne tu 3-5 sensati)"}`,
    `Lunghezza: circa ${i.parole === 2000 ? "2000 o più" : i.parole} parole`,
    `Lingua: ${i.lingua}`,
    `Tono: ${i.tono}`,
    `Parola chiave SEO principale: ${i.keyword || "(scegila tu dal titolo)"}`,
  ].join("\n");

/** Il messaggio del ritento: l'errore si dice al modello, non solo a noi. */
export const MESSAGGIO_RITENTO =
  "La tua risposta precedente non era JSON valido secondo lo schema richiesto. " +
  "Rispondi di nuovo con SOLO l'oggetto JSON, senza testo intorno, senza blocchi di codice.";

/**
 * Il testo dei modelli arriva spesso avvolto in ```json … ``` o con una frase
 * di servizio: qui si stacca l'oggetto, dalla prima graffa all'ultima.
 * Non è un parser JSON — è lo sbucciatura che permette a JSON.parse di provare.
 */
export const sbucciaJson = (testo: string): string => {
  const inizio = testo.indexOf("{");
  const fine = testo.lastIndexOf("}");
  if (inizio === -1 || fine <= inizio) return testo;
  return testo.slice(inizio, fine + 1);
};

/**
 * Il conteggio delle parole, misurato sulla stessa definizione dei word
 * processor: sequenze di caratteri diversi dallo spazio. Serve alla promessa
 * «circa N parole»: senza un conto non c'è promessa, c'è una speranza.
 */
export const contaParole = (testo: string): number =>
  (testo.trim().match(/\S+/g) ?? []).length;

/** `true` se il conteggio reale sta nel ±20% di quello richiesto. */
export const entroDelVenti = (reale: number, richiesto: number): boolean =>
  Math.abs(reale - richiesto) <= richiesto * 0.2;

/** Il testo di tutti i blocchi, per contarci le parole. */
export const testoDelCorpo = (
  corpo: Array<{ tipo: string; testo?: string; voci?: string[]; domanda?: string; risposta?: string }>,
): string =>
  corpo
    .map((b) =>
      [b.testo ?? "", ...(b.voci ?? []), b.domanda ?? "", b.risposta ?? ""]
        .filter(Boolean)
        .join(" "),
    )
    .join(" ")
    .trim();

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

/**
 * Dal JSON del modello all'ARTICOLO (la struttura del blog): i blocchi passano
 * identici per forma, le FAQ diventano una sezione H2 + coppie H3/paragrafo, i
 * tag dell'articolo sono quelli di Marco più quelli del modello (uniti, senza
 * doppioni). Le immagini NON sono qui: nascono con gli endpoint dell'utente e
 * chi assembla la bozza aggiunge i blocchi `immagine` quando esistono.
 */
export const articoloDaRisposta = (
  risposta: RispostaBlogAi,
  input: InputBlogAi,
): {
  slug: string;
  lang: string;
  data: string;
  titolo: string;
  descrizione: string;
  domanda: string;
  tags: string[];
  corpo:
    | RispostaBlogAi["corpo"]
    | Array<Record<string, unknown>>;
} => {
  const corpo: Array<Record<string, unknown>> = [...risposta.corpo];
  if (risposta.faq.length) {
    corpo.push({ tipo: "titolo", testo: "Domande frequenti" });
    for (const f of risposta.faq) {
      corpo.push({ tipo: "sottotitolo", testo: f.domanda });
      corpo.push({ tipo: "paragrafo", testo: f.risposta });
    }
  }
  const tags = [...new Set([...input.tags, ...risposta.tags])].slice(0, 10);
  return {
    slug: risposta.slug,
    lang: input.lingua,
    data: new Date().toISOString().slice(0, 10),
    titolo: risposta.titolo,
    descrizione: risposta.metaDescription,
    domanda: risposta.keyword,
    tags,
    corpo,
  };
};
