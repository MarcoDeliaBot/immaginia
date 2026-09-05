import { Gem } from "lucide-react";

import { useI18n } from "@/lib/i18n";

// ── IL SEGNO PRO (161) ── la gemma a contorno, un componente solo al posto
// delle corone ripetute a mano. Il colore vive nel token `--segno-pro`
// (globals.css: chiaro e scuro); il nome lo legge lo screen reader.
const TAGLIE = { s: 12, m: 16, l: 20 } as const;

type Taglia = keyof typeof TAGLIE;

export function SegnoPro({ taglia = "m" }: { taglia?: Taglia }) {
  const { t } = useI18n();
  return (
    <Gem
      size={TAGLIE[taglia]}
      strokeWidth={2}
      fill="none"
      role="img"
      aria-label={t("pro.etichetta")}
      className="text-[var(--segno-pro)]"
    />
  );
}
