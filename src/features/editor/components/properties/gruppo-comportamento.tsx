"use client";

import { fabric } from "fabric";

import { Input } from "@/components/ui/input";
import { PageLinkField } from "@/features/editor/components/properties/page-link-field";
import {
  BlendSection,
  Gruppo,
  PropertySection as Section,
} from "@/features/editor/components/properties/property-sections";
import type { Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// ──────────────────────────────────────────────────────────────────────────
// CHE COSA FA — fusione col livello sotto, link e accessibilita', mostra
// nell'esportazione.
//
// Le tre cose che non cambiano l'aspetto dell'oggetto ma il suo
// comportamento: come si mescola con quello che ha sotto, dove porta se ci
// si clicca sopra e che nome ha per chi non lo vede, e se finisce nel file
// esportato oppure resta solo sul foglio come guida.
//
// ⚠️ Il gruppo non e' mai vuoto: tutte e tre valgono per QUALSIASI tipo di
// oggetto — testo, immagine, video, gruppo, selezione multipla, forma.
// ──────────────────────────────────────────────────────────────────────────
export const GruppoComportamento = ({
  editor,
  selected,
  link,
  setLink,
  applyLink,
  alt,
  setAlt,
  applyAlt,
  showInExport,
  setShowInExport,
}: {
  editor: Editor | undefined;
  selected: fabric.Object;
  link: string;
  setLink: (v: string) => void;
  applyLink: () => void;
  alt: string;
  setAlt: (v: string) => void;
  applyAlt: () => void;
  showInExport: boolean;
  setShowInExport: (v: boolean) => void;
}) => {
  const { t } = useI18n();

  return (
    <Gruppo id="comportamento" titolo={t("props.group.behavior")}>
      <BlendSection editor={editor} selected={selected} />

      <Section id="linkA11y" title={t("props.linkA11y")}>
        <div className="space-y-1.5">
          <label className="text-[13px] font-medium text-muted-foreground">{t("props.link")}</label>
          <Input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onBlur={applyLink}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            placeholder="https://…"
            data-testid="prop-link"
          />
        </div>
        {/* Il campo pagina vuole un editor vero: quando non c'e', non
            c'e' nemmeno un oggetto selezionato, e questa riga non si
            vede. Prima la garanzia era implicita nel file grande. */}
        {editor && (
          <PageLinkField editor={editor} selected={selected} label={t("pages.page")} />
        )}
        <div className="space-y-1.5">
          <label className="text-[13px] font-medium text-muted-foreground">{t("props.altText")}</label>
          <Input
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            onBlur={applyAlt}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            placeholder={t("props.altText.ph")}
            data-testid="prop-alt"
          />
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          {t("props.linkA11y.help")}
        </p>
      </Section>

      {/* Vale per qualunque elemento, non soltanto per le immagini: può
          restare sul canvas come variante/guida senza finire nel file. */}
      <Section
        id="showExport"
        title={t("fx.showInExport")}
        valore={showInExport ? "Sì" : "No"}
      >
        <button
          type="button"
          role="switch"
          aria-checked={showInExport}
          data-testid="fx-show-in-export"
          onClick={() => {
            const next = !showInExport;
            setShowInExport(next);
            editor?.setShowInExport(next);
          }}
          className="flex w-full items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-left transition hover:border-primary/50"
        >
          <span className="block text-[13px] leading-4 text-muted-foreground">
            {t("fx.showInExportHelp")}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors",
              showInExport ? "bg-primary" : "bg-muted-foreground/30",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow-sm transition-transform",
                showInExport ? "translate-x-[22px]" : "translate-x-0.5",
              )}
            />
          </span>
        </button>
      </Section>
    </Gruppo>
  );
};
