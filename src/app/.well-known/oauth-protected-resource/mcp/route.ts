import { metadatiRisorsaProtetta, intestazioniScoperta } from "@/lib/oauth/scoperta";

// ⚠️ IL PERCORSO HA `/mcp` IN CODA, E NON È DECORATIVO.
// RFC 9728 §3.1: per una risorsa a `https://host/mcp` il documento sta a
// `https://host/.well-known/oauth-protected-resource/mcp` — il percorso della
// risorsa si INFILA dopo il nome del well-known. La forma senza coda esiste
// accanto (`../route.ts`) perché parte dei client la prova per prima, ma questa
// è quella prescritta.
//
// Una cartella che inizia con `.` è una rotta normale in App Router: Next
// scarta solo i segmenti che iniziano con `_` (build/entries.js). Verificato
// alla fonte prima di scrivere il file, perché se fosse stato falso questi
// documenti avrebbero risposto 404 senza che niente lo segnalasse.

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
