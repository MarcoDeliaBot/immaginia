"use client";

import { QueryProvider } from "@/components/query-provider";
import { FornitoreTema } from "@/components/tema/fornitore-tema";

interface ProvidersProps {
  children: React.ReactNode;
};

// ── ⚠️ IL TEMA SI MONTA QUI, E UNA VOLTA SOLA (voce 132) ──
// Questo componente sta nel layout RADICE, quindi vale per marketing,
// `/roadmap`, ingresso, Dashboard, editor, strumenti e Admin insieme. Montarlo
// per sezione vorrebbe dire ricreare le isole che la voce chiude: la Dashboard
// che segue il tema e la pagina d'ingresso no.
// Serve anche dove non c'e' nessun interruttore da mostrare, perche' e' cio' che
// tiene VIVA la scelta «Sistema»: senza, il sito seguirebbe il sistema
// operativo solo nelle pagine dove per caso e' montato un comando.
export const Providers = ({ children }: ProvidersProps) => {
  return (
    <FornitoreTema>
      <QueryProvider>
        {children}
      </QueryProvider>
    </FornitoreTema>
  );
};
