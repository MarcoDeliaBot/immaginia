"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 36 — l'icona delle RICHIESTE DI CONTATTO in barra (dashboard).
//
// Accanto alla busta dei messaggi, e separata da lei di proposito: la busta
// porta a conversazioni già aperte, questa porta a cose da DECIDERE. Il
// pallino conta solo le richieste ancora in attesa e ancora non guardate —
// aprire la pagina lo spegne, ma non decide niente al posto tuo.
//
// Stessa forma della busta: sondaggio leggero ogni 60 secondi, muta per chi non
// è entrato (l'API risponde zero).
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { useSondaggioVisibile } from "@/hooks/use-sondaggio-visibile";
import { enMessaggi } from "@/lib/i18n/en-messaggi";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enMessaggi);

/**
 * Quante richieste sono da guardare. Zero per chi non è entrato.
 *
 * ⚠️ Sei righe copiate invece di un import, e non è distrazione:
 * `features/social/contatti.ts` porta con sé i nomi delle chiavi di testo, e
 * chi lo importa deve registrare `en-social.ts`. Farlo dalla barra della
 * dashboard vorrebbe dire caricare un dizionario intero per un'icona, su una
 * rotta che ha un tetto di peso. Il confine è qui, ed è voluto.
 */
const contaDaLeggere = async (): Promise<number> => {
  try {
    const risposta = await fetch("/api/contatti/conteggio");
    if (!risposta.ok) return 0;
    return Number((await risposta.json())?.daLeggere ?? 0);
  } catch {
    return 0;
  }
};

export const ContattiIcon = () => {
  const { t } = useI18n();
  const [daLeggere, setDaLeggere] = useState(0);

  // Sondaggio leggero ogni 60s solo a scheda visibile (voce 234).
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);
  const giro = useCallback(async () => {
    const n = await contaDaLeggere();
    if (vivo.current) setDaLeggere(n);
  }, []);
  useSondaggioVisibile(giro, 60000);

  return (
    <Link
      href="/contatti"
      data-testid="contatti-icon"
      aria-label={t("nav.contatti")}
      className="relative size-10 rounded-full grid place-items-center text-muted-foreground hover:bg-muted transition"
    >
      <Inbox className="size-5" />
      {daLeggere > 0 && (
        <span
          data-testid="contatti-badge"
          className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-primary-foreground text-[11px] font-bold grid place-items-center tabular-nums ring-2 ring-white"
        >
          {daLeggere > 9 ? "9+" : daLeggere}
        </span>
      )}
    </Link>
  );
};
