"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO E PROVE (voce 306, incarico 340): l'anteprima della SERRATURA
// dei livelli magici, sul modello di `modelli-pro-preview`.
//
// ── PERCHÉ SERVE ──
// La serratura vive nel menu AI e nel pannello dell'editor, ma l'editor locale
// non si monta senza un accesso end-to-end (l'ambiente di sviluppo non ha il
// database di produzione, misurato: `/api/projects/*` → 401 anche con sessione
// valida). Per fotografare che cosa vede chi non paga servirebbe chiudere la
// beta o toccare i dati veri — due cose grosse per rispondere a «fammi vedere».
//
// ── CHE COSA È VERO QUI E CHE COSA È IMPOSTO ──
// **Veri**: `AiSidebar` e `MagicLayersSidebar` sono i componenti reali
// dell'editor — la corona, il pannello statico e l'invito all'upgrade non sono
// disegni rifatti. **Imposto**: lo stato «gratis» (nessuna sessione → la quota
// non arriva → il piano non è pro/ultra); per guardare lo stato Pro, il banco
// di prova intercetta `/api/quota-ai` e risponde `piano: "pro"` — la rotta
// quota è la fonte vera, intercettata come fa la smoke.
//
// ⚠️ Questa pagina **non dimostra che il server rifiuti**: la porta si prova
// in `tests/livelli-rotta-340.test.ts` (401/403/rate/quota/tetto) — le due
// prove stanno separate di proposito, come per i modelli Pro.
//
// In produzione risponde 404, come tutte le `/dev/*`.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { notFound } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Verde vero (lettera 461-bis, punto 1): la pagina monta due componenti che
// usano il pezzo en-editor — lo registra, come le pagine dev sorelle.
import { enEditor } from "@/lib/i18n/en-editor";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { AiSidebar } from "@/features/editor/components/ai-sidebar";
import { MagicLayersSidebar } from "@/features/editor/components/magic-layers-sidebar";
import type { ActiveTool } from "@/features/editor/types";

// lo stesso verso delle pagine dev sorelle: i due pannelli montati qui parlano
// col pezzo en-editor e senza la registrazione resterebbero in inglese
registraDizionarioExtra(enEditor);

export default function LivelliProPreviewPage() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const [client] = useState(() => new QueryClient());
  const [tool, setTool] = useState<ActiveTool>("ai");

  return (
    <QueryClientProvider client={client}>
      <main className="flex min-h-screen bg-background">
        <div className="w-[400px] shrink-0">
          <AiSidebar editor={undefined} activeTool={tool} onChangeActiveTool={(t) => setTool(t)} />
        </div>
        {tool === "magic-layers" && (
          <MagicLayersSidebar editor={undefined} activeTool={tool} onChangeActiveTool={(t) => setTool(t)} />
        )}
      </main>
    </QueryClientProvider>
  );
}
