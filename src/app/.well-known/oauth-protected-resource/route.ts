import { metadatiRisorsaProtetta, intestazioniScoperta } from "@/lib/oauth/scoperta";

// La stessa risposta del percorso con `/mcp` in coda.
//
// ⚠️ NON È UN DOPPIONE PER PIGRIZIA. La forma prescritta da RFC 9728 per una
// risorsa con percorso è quella con la coda; ma diversi client — e le librerie
// che li implementano — provano prima la forma nuda, e se prendono 404 si
// fermano lì senza tentare l'altra. Servire entrambe costa una riga e toglie
// un modo di fallire che dall'esterno è indistinguibile da «questo server non
// parla OAuth».
//
// Il documento è identico perché la risorsa protetta è una sola: `/mcp`.

export const dynamic = "force-dynamic";

export const GET = () =>
  Response.json(metadatiRisorsaProtetta(), { headers: intestazioniScoperta() });

export const OPTIONS = () =>
  new Response(null, {
    status: 204,
    headers: {
      ...intestazioniScoperta(),
      Allow: "GET, OPTIONS",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, MCP-Protocol-Version",
    },
  });
