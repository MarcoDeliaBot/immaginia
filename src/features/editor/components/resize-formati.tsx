"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I FORMATI DEL PANNELLO RIDIMENSIONA (voce 241 — capitolato «Card Elegant»).
//
// LIVELLO 2: un accordion per rete — logo, nome, numero di formati, chevron
// che ruota. LIVELLO 3: le righe preset DENTRO la card della rete, con la
// selezione lilla e il check circolare.
//
// Le misure restano NELLE LORO SORGENTI: `lib/social-formats.ts` per le reti
// (una sola, dal 26/8) e la tabella qui sotto per stampa e web — gli stessi
// numeri del dialog «Nuovo». La ricerca filtra nomi di rete e nomi di preset;
// mentre cerca, i gruppi con risposte restano aperti e gli altri spariscono.
// ─────────────────────────────────────────────────────────────────────────────
import { useMemo, useState } from "react";
import { Check, ChevronDown, Globe, Printer, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { RETI_SOCIAL } from "@/lib/social-formats";
import { LOGHI_SOCIAL } from "@/features/editor/catalogs/resize-loghi-social";
import type { UnitàMisura } from "@/lib/unita-misura";
// Voce 288/184 Fase 2 (lettera 373): l'etichetta del preset legge il DPI del
// documento (a 96 = la tavola di sempre).
import { daPxConDpi } from "@/lib/server/misura-fisica";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Stampa e web: le stesse misure del dialog «Nuovo», niente di nuovo. */
const GRUPPI_FISSI: {
  id: string;
  titolo: TranslationKey;
  Icona: LucideIcon;
  preset: { key: TranslationKey; w: number; h: number }[];
}[] = [
  {
    id: "stampa",
    titolo: "resize.group.print",
    Icona: Printer,
    preset: [
      { key: "np.f.a4", w: 2480, h: 3508 },
      { key: "np.f.flyer", w: 1748, h: 2480 },
      { key: "np.f.poster", w: 2000, h: 2828 },
      { key: "np.f.bizcard", w: 1050, h: 600 },
      { key: "np.f.invite", w: 1200, h: 1800 },
      { key: "np.f.cert", w: 2000, h: 1414 },
    ],
  },
  {
    id: "web",
    titolo: "resize.group.web",
    Icona: Globe,
    preset: [
      { key: "np.f.pres169", w: 1920, h: 1080 },
      { key: "np.f.pres43", w: 1600, h: 1200 },
      { key: "np.f.blogbanner", w: 1200, h: 600 },
      { key: "np.f.emailheader", w: 1200, h: 400 },
      { key: "np.f.ebook", w: 1600, h: 2560 },
      { key: "np.f.podcast", w: 3000, h: 3000 },
    ],
  },
];

interface RidimensionaFormatiProps {
  unità: UnitàMisura;
  decimale: string;
  // Voce 288/184 Fase 2 (lettera 373): il DPI del documento per le etichette.
  dpi: number;
  eScelto: (w: number, h: number) => boolean;
  suScelta: (w: number, h: number) => void;
}

export const RidimensionaFormati = ({
  unità,
  decimale,
  dpi,
  eScelto,
  suScelta,
}: RidimensionaFormatiProps) => {
  const { t } = useI18n();
  // Una sola scheda aperta alla volta: la prima rete nasce aperta, come nel
  // capitolato («Instagram deve essere aperto di default»).
  const [apertaId, setApertaId] = useState<string | null>("ig");
  const [ricerca, setRicerca] = useState("");

  const gruppi = useMemo(() => {
    const tutti = [
      ...RETI_SOCIAL.map((rete) => ({
        id: rete.id,
        nome: rete.nome,
        tinta: rete.tinta,
        tracciato: LOGHI_SOCIAL[rete.id],
        Icona: undefined as LucideIcon | undefined,
        formati: rete.formati,
      })),
      ...GRUPPI_FISSI.map((gruppo) => ({
        id: gruppo.id,
        nome: t(gruppo.titolo),
        tinta: "bg-primary/10 text-marchio-testo",
        tracciato: undefined as string | undefined,
        Icona: gruppo.Icona,
        formati: gruppo.preset,
      })),
    ];
    const q = ricerca.trim().toLowerCase();
    if (!q) return tutti;
    // La ricerca guarda il nome della rete E il nome di ogni formato: «story»
    // trova Storia Instagram nella sua rete, «1080» trova le misure giuste.
    return tutti
      .map((gruppo) => ({
        ...gruppo,
        formati: gruppo.formati.filter((f) =>
          t(f.key).toLowerCase().includes(q),
        ),
      }))
      .filter(
        (gruppo) =>
          gruppo.nome.toLowerCase().includes(q) || gruppo.formati.length > 0,
      );
  }, [ricerca, t]);

  const staCercando = ricerca.trim().length > 0;

  return (
    <div className="mt-2">
      {/* ── LA RICERCA ─────────────────────────────────────────────────── */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={ricerca}
          onChange={(e) => setRicerca(e.target.value)}
          placeholder={t("resize.search")}
          aria-label={t("resize.search")}
          data-testid="resize-search"
          className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-min outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/50"
        />
      </div>

      {/* ── LO STATO VUOTO: mai un bianco muto ─────────────────────────── */}
      {gruppi.length === 0 && (
        <div
          className="mt-2.5 rounded-xl border border-dashed border-border p-5 text-center"
          data-testid="resize-empty"
        >
          <Search
            className="mx-auto size-5 text-muted-foreground/60"
            aria-hidden="true"
          />
          <p className="mt-2 text-min font-medium text-foreground">
            {t("resize.empty.title")}
          </p>
          <p className="mt-1 text-min text-muted-foreground">
            {t("resize.empty.desc")}
          </p>
        </div>
      )}

      <div className="mt-2.5 space-y-1.5">
        {gruppi.map((gruppo) => {
          // Mentre si cerca tutto ciò che ha risposte resta aperto: nascondere
          // il risultato dentro una scheda chiusa sarebbe nasconderlo. Senza
          // ricerca vale la regola una-aperta: la prima rete nasce aperta.
          const aperta = staCercando ? true : apertaId === gruppo.id;
          return (
            <div
              key={gruppo.id}
              data-testid={`resize-accordion-${gruppo.id}`}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-riposo"
            >
              <h3 className="m-0">
                <Button
                  variant="ghost"
                  aria-expanded={aperta}
                  onClick={() =>
                    setApertaId(aperta && !staCercando ? null : gruppo.id)
                  }
                  data-testid={`resize-group-${gruppo.id}`}
                  className="h-14 w-full justify-start gap-2.5 rounded-none px-3 text-left text-min font-semibold text-foreground hover:bg-muted/50"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg",
                      gruppo.tinta,
                    )}
                  >
                    {gruppo.tracciato ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d={gruppo.tracciato} />
                      </svg>
                    ) : gruppo.Icona ? (
                      <gruppo.Icona className="size-4" aria-hidden="true" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{gruppo.nome}</span>
                  {!aperta && (
                    <span className="shrink-0 text-min font-normal text-muted-foreground">
                      {gruppo.formati.length === 1
                        ? t("resize.count.one")
                        : t("resize.count.many", {
                            n: String(gruppo.formati.length),
                          })}
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                      aperta && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </Button>
              </h3>
              {aperta && (
                <div className="border-t border-border/60 px-1.5 py-1.5">
                  {gruppo.formati.map((f) => {
                    const scelto = eScelto(f.w, f.h);
                    return (
                      <Button
                        key={f.key}
                        variant="ghost"
                        onClick={() => suScelta(f.w, f.h)}
                        data-testid={`resize-preset-${f.key}`}
                        className={cn(
                          "h-10 w-full justify-between gap-2 rounded-lg px-2.5 text-left text-min font-medium",
                          scelto
                            ? "bg-primary/10 text-marchio-testo hover:bg-primary/10"
                            : "text-foreground",
                        )}
                      >
                        <span className="min-w-0 truncate">{t(f.key)}</span>
                        <span className="flex shrink-0 items-center gap-1.5 text-min font-normal tabular-nums text-muted-foreground">
                          {daPxConDpi(f.w, unità, dpi)} × {daPxConDpi(f.h, unità, dpi)} {unità}
                          {scelto && (
                            <span className="flex size-[18px] items-center justify-center rounded-full bg-marchio-testo text-primary-foreground">
                              <Check className="size-3" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
