"use client";

import { BarChart3 } from "lucide-react";
import Link from "next/link";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// LA VOCE «ANALYTICS» DEL MENU AVATAR (3/8, chiesta da Marco).
//
// ── PERCHÉ STA IN UN FILE SUO, E NON DENTRO `UserButton` ──
// Non è organizzazione del codice: è **peso misurato**. `UserButton` è montato
// anche nella testata dell'editor, quindi ogni import fatto là dentro entra nel
// pacchetto iniziale dell'editor — che ha un tetto bloccante. Mettendo qui
// l'icona si sforava di **191 byte** (1.694.191 su 1.694.000) per una voce che
// nell'editor non serve.
//
// È la stessa lezione del Brand Kit (rel. 40): sforò di 115 byte e fu risolta
// spedendo i soli colori invece del kit intero. **Una funzione paga il suo
// posto, non fa alzare il tetto.** Vivendo sotto `(dashboard)`, questo file
// entra solo nei pacchetti che lo importano davvero.
//
// ── PERCHÉ È UN LINK VERO ──
// Le altre voci di quel menu navigano con `window.location.href`, quindi non
// sono collegamenti: non si aprono in una scheda nuova, il tasto centrale non
// fa niente, e un lettore di schermo le annuncia come pulsanti. Con `asChild`
// questa resta una voce di menu **ed è** un `<a href>`.
// ─────────────────────────────────────────────────────────────────────────────
export const VoceMenuAnalytics = () => {
  const { t } = useI18n();
  return (
    <DropdownMenuItem className="h-10" data-testid="menu-analytics" asChild>
      <Link href="/analytics">
        <BarChart3 className="size-4 mr-2 text-primary" />
        {t("dash.nav.analytics")}
      </Link>
    </DropdownMenuItem>
  );
};
