import { notFound } from "next/navigation";

import { AdminMcpPanel } from "@/app/admin/admin-mcp-panel";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DELLE CHIAVI MCP, GUARDABILE ADESSO (25/8)
//
// ── PERCHÉ SERVE ──
// Il 24/8 la scheda MCP è uscita da /account ed entrata in /admin (f4d94b14),
// e le sue chiavi i18n sono uscite in un gruppo nuovo, `mcp.*` (`en-mcp.ts`).
// `smoke-i18n-estratti` pretende che ogni gruppo abbia una pagina dove le sue
// stringhe si vedono davvero, e per questo gruppo non ce n'era più nessuna: la
// prova è diventata rossa, giustamente. Se sulla scheda uscisse una chiave
// grezza («mcp.title» invece di «Chiavi di accesso MCP») non se ne
// accorgerebbe nessuno prima di un amministratore in produzione.
//
// La pagina vera, /admin, non si può aprire in prova: senza sessione superuser
// o chiave d'avvio mostra solo il modulo della chiave, e la scheda non c'è.
// Stessa strada del gruppo «oauth»: un'anteprima che la monta sempre — qui col
// blocco APERTO, perché chiuso un <details> non consegna il suo testo.
//
// ⚠️ Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde
// 404. Senza sessione la GET delle chiavi risponde 401 e la scheda mostra
// l'elenco vuoto: per leggere le stringhe va benissimo, e nessun dato vero
// passa di qui.
// ─────────────────────────────────────────────────────────────────────────────
export default function McpPreview() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return (
    <main className="mx-auto max-w-3xl p-6">
      <AdminMcpPanel apertoDiDefault />
    </main>
  );
}
