"use client";

import { notFound } from "next/navigation";

import { AdminBlogAi } from "@/app/admin/admin-blog-ai";

// ─────────────────────────────────────────────────────────────────────────────
// «CREA CON L'AI» DEL BLOG, GUARDABILE ADESSO (2/9)
//
// ── PERCHÉ SERVE ──
// La voce 265 ha portato in /admin → Blog il pannello «Crea con l'AI», e le sue
// chiavi i18n sono uscite in un gruppo nuovo, `blogAi.*`. `smoke-i18n-estratti`
// pretende che ogni gruppo abbia una pagina dove le sue stringhe si vedono
// davvero, e per questo gruppo non ce n'era nessuna: la prova è diventata rossa
// il 2/9 — giustamente, ed è il suo mestiere. Se su quel pannello uscisse una
// chiave grezza («blogAi.title» invece del titolo vero) se ne accorgerebbe solo
// un amministratore, in produzione, dopo.
//
// La pagina vera, /admin, in prova non si apre: senza sessione superuser o
// chiave d'avvio mostra il solo modulo della chiave, e il pannello non c'è.
// È la stessa strada già battuta dai gruppi «oauth» (/dev/consenso-oauth-preview)
// e «mcp» (/dev/mcp-preview): un'anteprima che monta il componente VERO — non
// una copia, che sarebbe il modo migliore di avere prove verdi su una schermata
// che non esiste.
//
// ⚠️ Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde 404.
// `onBozza` qui non porta da nessuna parte di proposito: l'anteprima serve a
// LEGGERE le stringhe, non a scrivere un articolo, e nessun dato vero passa
// di qui.
// ─────────────────────────────────────────────────────────────────────────────
export default function BlogAiPreview() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return (
    <main className="mx-auto max-w-3xl p-6">
      <AdminBlogAi onBozza={() => {}} apertoDiDefault />
    </main>
  );
}
