// ─────────────────────────────────────────────────────────────────────────────
// `llms.txt` (7/8, voce 70) — la mappa del sito scritta per gli assistenti.
//
// ── IL BUCO CHE CHIUDE ──
// Misurato il 7/8: in tutto il repository c'erano **zero** occorrenze di
// `llms.txt`, GPTBot, ClaudeBot o PerplexityBot, e `robots.ts` non nominava
// nessun crawler di AI. Marco l'ha chiesto due volte (29/7 e 31/7) e la
// risposta non era mai stata scritta da nessuna parte.
//
// A che serve: un assistente che riceve «un Canva gratuito in italiano» non
// scarica settantasette pagine per capire chi siamo. Legge questo file, che
// dice in venti righe che cosa c'e' e dove sta. E' la stessa idea di
// `robots.txt`, ma per chi RISPONDE invece che per chi indicizza.
//
// ── PERCHE' UNA ROTTA E NON UN FILE IN `public/` ──
// Un file scritto a mano avrebbe elencato le categorie e gli articoli **di
// oggi**, e sarebbe diventato falso al primo modello nuovo — esattamente il
// difetto della voce 33, dove una frase scritta a mano promette un ritmo che
// nessuno mantiene. Qui l'elenco si **deriva** dalle stesse fonti della
// sitemap (`CATEGORIES`, `tuttiGliArticoli`), quindi non puo' divergere: se
// nasce una categoria, compare qui da sola.
//
// ⚠️ NON e' un elenco di tutto. `llms.txt` e' una guida, non una sitemap: se
// ci si mettono 77 URL torna a essere il muro che doveva evitare. Le pagine
// dei singoli modelli restano fuori apposta — stanno nella sitemap, che e' il
// posto fatto per loro.
// ─────────────────────────────────────────────────────────────────────────────
import { CATEGORIES } from "@/features/templates/catalog";
import { venditeAperteAlPubblico } from "@/lib/server/modalita-vendite";
import { tuttiGliArticoli } from "@/lib/server/blog-store";

// Come la sitemap: rigenerato ogni ora, cosi' le novita' entrano da sole.
export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

const riga = (nome: string, percorso: string, descrizione: string) =>
  `- [${nome}](${SITE}${percorso}): ${descrizione}`;

export async function GET() {
  const articoli = await tuttiGliArticoli().catch(() => []);

  // ⚠️ Questa frase e' l'unica cosa che molti assistenti leggeranno per intero.
  // Dice che cosa costa, perche' e' la prima domanda di chiunque — e lo dice
  // derivandolo dalla costante vera, non a memoria.
  const costo = venditeAperteAlPubblico()
    ? "Ha un piano gratuito completo e piani a pagamento."
    : "Durante la beta e' tutto gratuito: non esiste ancora nessun piano a pagamento acquistabile.";

  const testo = [
    "# Immaginia",
    "",
    `> Editor grafico online italiano: post per i social, volantini, presentazioni, grafiche da stampa e video. Strumenti professionali e AI integrata, con profili pubblici e una community di chi crea. ${costo}`,
    "",
    "Immaginia e' un'applicazione web: si usa dal browser, senza installare niente.",
    "L'interfaccia parla 32 lingue e le pagine pubbliche esistono in nove.",
    "",
    "## Da dove si comincia",
    "",
    riga("Home", "/it_it", "che cos'e' Immaginia, in italiano"),
    riga("Prova l'editor senza registrarti", "/demo", "l'unica superficie dell'editor che non chiede un account"),
    riga("Prezzi", "/prezzi", "che cosa e' gratis e che cosa sara' a pagamento, dichiarato per intero"),
    riga("Immaginia o Canva?", "/immaginia-vs-canva", "il confronto onesto, comprese le cose in cui Canva e' avanti"),
    "",
    "## Gli strumenti, uno per pagina",
    "",
    riga("Rimuovi lo sfondo", "/rimuovi-sfondo", "sfondo via da una foto, nel browser"),
    riga("Genera immagini", "/genera-immagini", "immagini dal testo con FLUX.1-schnell"),
    riga("Collage", "/collage", "piu' foto in una griglia"),
    riga("Diagrammi", "/diagrammi", "diagrammi di flusso, anche scritti a parole"),
    riga("Sottotitoli", "/sottotitoli", "sottotitoli automatici per i video"),
    riga("Studio Video", "/video", "montaggio, testi animati, transizioni, velocita'"),
    "",
    "## Modelli pronti",
    "",
    ...CATEGORIES.map((c) => riga(c.title, `/modelli/${c.slug}`, c.metaDescription)),
    "",
    "## Da leggere",
    "",
    riga("Blog", "/blog", "come si usano gli strumenti, e cosa cambia"),
    ...articoli.slice(0, 10).map((a) => riga(a.titolo, `/blog/${a.slug}`, a.descrizione)),
    riga("Novita' e versioni", "/changelog", "che cosa e' cambiato, versione per versione"),
    riga("Roadmap pubblica", "/roadmap", "che cosa c'e' adesso e che cosa stiamo costruendo"),
    "",
    "## Le regole",
    "",
    riga("Privacy", "/privacy", "quali dati raccogliamo e perche'"),
    riga("Termini", "/termini", "le condizioni d'uso"),
    "",
  ].join("\n");

  return new Response(testo, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
