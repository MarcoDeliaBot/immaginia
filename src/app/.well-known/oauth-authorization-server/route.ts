import {
  metadatiServerAutorizzazione,
  intestazioniScoperta,
} from "@/lib/oauth/scoperta";

// Authorization Server Metadata (RFC 8414 §3).
//
// Qui NON c'è la coda di percorso: l'emittente è la radice del sito
// (`https://www.immaginia.com`), e per un emittente senza percorso la RFC
// prescrive esattamente `/.well-known/oauth-authorization-server`. È il motivo
// per cui `emittente()` in `lib/oauth/indirizzi.ts` è la radice e non
// `.../mcp`: un emittente con percorso avrebbe spostato anche questo documento,
// e i client che cercano nel posto semplice non l'avrebbero trovato.

export const dynamic = "force-dynamic";

export const GET = () =>
  Response.json(metadatiServerAutorizzazione(), { headers: intestazioniScoperta() });

export const OPTIONS = () =>
  new Response(null, {
    status: 204,
    headers: {
      ...intestazioniScoperta(),
      Allow: "GET, OPTIONS",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
    },
  });
