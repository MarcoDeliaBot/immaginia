"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { TEXT_PRESETS, type TextPreset } from "@/features/editor/utils/text-presets";
import { composizioneSuFoglio } from "@/features/editor/utils/composizioni-foglio";
import type { Composizione } from "@/features/editor/utils/composizioni";
import { unisciCataloghi } from "@/features/editor/utils/stili-editor";
import { FONT_PAIRINGS, type FontPairing } from "@/features/editor/utils/font-pairings";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { BlocksSection } from "@/features/editor/components/blocks-section";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

interface TextSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const TextSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TextSidebarProps) => {
  const { t } = useI18n();

  // VOCE 244: il catalogo degli stili è a centinaia — ricerca e paginazione
  // sono ciò che lo rende navigabile. Pagina da 24: abbastanza da riempire lo
  // sguardo, abbastanza poco da non affogare la ricerca.
  // ── VOCE 245: gli stili dell'Admin, dal database ──
  // Al mount l'editor chiede /api/text-styles: se risponde, le righe del
  // database SI AGGIUNGONO ai cataloghi statici e, a parita` di id, vincono
  // (l'Admin ha modificato uno built-in). Se non risponde — rete giu`, 401,
  // demo — resta tutto come sempre: il ripiego e` qui, non e` un difetto.
  const [stiliDb, setStiliDb] = useState<{
    presets: TextPreset[] | null;
    coppie: FontPairing[] | null;
    composizioni: Composizione[] | null;
  }>({ presets: null, coppie: null, composizioni: null });
  useEffect(() => {
    let vivo = true;
    fetch("/api/text-styles")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { presets?: unknown; coppie?: unknown; composizioni?: unknown }) => {
        if (!vivo) return;
        const pulisci = <T extends { id: string }>(lista: unknown): T[] =>
          Array.isArray(lista) ? (lista.filter((x): x is T => Boolean(x && typeof x === "object" && typeof (x as T).id === "string")) as T[]) : [];
        setStiliDb({
          presets: pulisci<TextPreset>(d.presets),
          coppie: pulisci<FontPairing>(d.coppie),
          composizioni: pulisci<Composizione>(d.composizioni),
        });
      })
      .catch(() => {
        // Silenzio: i cataloghi statici sono la risposta giusta al buio.
      });
    return () => {
      vivo = false;
    };
  }, []);
  const presetFinali = useMemo(
    () => unisciCataloghi(TEXT_PRESETS, stiliDb.presets),
    [stiliDb.presets],
  );
  const coppieFinali = useMemo(
    () => unisciCataloghi(FONT_PAIRINGS, stiliDb.coppie),
    [stiliDb.coppie],
  );
  // Voce 277, tranche 2a: le composizioni non hanno catalogo statico — se il
  // database non ne ha (o non risponde), la sezione non esiste e il pannello
  // resta identico a prima. Il ripiego è «nessuna sezione», scritto qui.
  const composizioniFinali = useMemo(
    () => stiliDb.composizioni ?? [],
    [stiliDb.composizioni],
  );
  const [ricercaCoppie, setRicercaCoppie] = useState("");
  const [coppieVisibili, setCoppieVisibili] = useState(24);
  const [ricercaPreset, setRicercaPreset] = useState("");
  const [presetVisibili, setPresetVisibili] = useState(24);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Bug 2 (Marco 23/7): su MOBILE, dopo aver scelto una scritta il pannello si
  // chiude da solo e torni alla schermata principale (vedi il testo aggiunto e
  // lo posizioni). Su desktop il pannello resta aperto per aggiungere più testi.
  const afterAdd = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      onChangeActiveTool("select");
    }
  };
  const addText = (label: string, opts?: Record<string, unknown>) => {
    editor?.addText(label, opts as any);
    afterAdd();
  };
  const addPreset = (id: string) => {
    editor?.addTextPreset(id, presetFinali.find((p) => p.id === id));
    afterAdd();
  };
  const addPairing = (id: string) => {
    editor?.addTextPairing(
      id,
      {
      heading: t("text.heading"),
      body: t("text.body"),
      },
      coppieFinali.find((p) => p.id === id),
    );
    afterAdd();
  };
  // Un clic, un gruppo, un annulla: la meccanica sta in composizioni-foglio.
  const addComposizione = (comp: Composizione) => {
    if (!editor?.canvas) return;
    composizioneSuFoglio(editor.canvas, comp);
    afterAdd();
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "text" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("text.title")}
        description={t("text.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-4 border-b">
          <Button
            className="w-full grad-magia text-primary-foreground hover:brightness-105"
            onClick={() => addText(t("text.textbox"))}
          >
            {t("text.addTextbox")}
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.heading"), {
              fontSize: 80,
              fontWeight: 700,
            })}
          >
            <span className="text-3xl font-bold">
              {t("text.addHeading")}
            </span>
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.subheading"), {
              fontSize: 44,
              fontWeight: 600,
            })}
          >
            <span className="text-xl font-semibold">
              {t("text.addSubheading")}
            </span>
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.body"), {
              fontSize: 32,
            })}
          >
            {t("text.addBody")}
          </Button>
        </div>

        {/* Coppie curate #138: due testi veri, indipendenti e modificabili. */}
        <section className="border-t border-slate-100 px-4 py-5 dark:border-border" aria-labelledby="font-pairings-title">
          <div>
            <h2 id="font-pairings-title" className="text-[14px] font-semibold text-foreground">
              {t("font.title")} × {t("text.styles")}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("text.styles.desc")}
            </p>
          </div>
          <input
            type="search"
            value={ricercaCoppie}
            onChange={(e) => {
              setRicercaCoppie(e.target.value);
              setCoppieVisibili(24);
            }}
            placeholder={`${t("font.title")} + ${t("text.body")}…`}
            aria-label={`${t("font.title")} × ${t("text.styles")}`}
            data-testid="font-pairings-search"
            className="mt-3 h-9 w-full rounded-lg border border-border bg-background px-3 text-min outline-none transition focus:border-primary/50"
          />
          <div
            data-testid="font-pairings"
            className="mt-3 grid grid-cols-2 gap-2.5"
          >
            {coppieFinali.filter((pairing) => {
              const q = ricercaCoppie.trim().toLowerCase();
              if (!q) return true;
              return (
                pairing.titleFont.toLowerCase().includes(q) ||
                pairing.bodyFont.toLowerCase().includes(q)
              );
            })
              .slice(0, coppieVisibili)
              .map((pairing) => (
              <button
                key={pairing.id}
                type="button"
                data-testid={`font-pairing-${pairing.id}`}
                aria-label={`${pairing.titleFont} + ${pairing.bodyFont}`}
                onClick={() => addPairing(pairing.id)}
                className="group relative min-h-[116px] overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/75 dark:border-border dark:from-card dark:to-card p-3.5 text-left shadow-[0_10px_24px_-22px_rgba(15,23,42,0.75)] transition duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                <span
                  className="absolute inset-x-3 top-0 h-1 rounded-b-full"
                  style={{ backgroundColor: pairing.accent }}
                  aria-hidden="true"
                />
                <span
                  className="block truncate pt-1.5 text-[19px] leading-tight"
                  style={{
                    color: pairing.titleColor,
                    fontFamily: pairing.titleFont,
                    fontWeight: pairing.titleWeight,
                    textAlign: pairing.align,
                  }}
                >
                  {t("text.heading")}
                </span>
                <span
                  className="mt-1.5 block truncate text-min"
                  style={{
                    color: pairing.bodyColor,
                    fontFamily: pairing.bodyFont,
                    fontWeight: pairing.bodyWeight,
                    textAlign: pairing.align,
                  }}
                >
                  {t("text.body")}
                </span>
                <span className="mt-2.5 block truncate text-[11px] font-medium text-muted-foreground">
                  {pairing.titleFont} + {pairing.bodyFont}
                </span>
              </button>
            ))}
            {coppieFinali.filter((pairing) => {
              const q = ricercaCoppie.trim().toLowerCase();
              if (!q) return true;
              return (
                pairing.titleFont.toLowerCase().includes(q) ||
                pairing.bodyFont.toLowerCase().includes(q)
              );
            }).length > coppieVisibili && (
              <button
                type="button"
                data-testid="font-pairings-more"
                onClick={() => setCoppieVisibili((v) => v + 24)}
                className="col-span-2 rounded-lg border border-border py-2 text-min font-medium text-foreground transition hover:border-primary/50"
              >
                Mostra altre ({FONT_PAIRINGS.length - coppieVisibili})
              </button>
            )}
          </div>
        </section>

        {/* ── Stili pronti (#77, parità LidoJS) ── */}
        <section className="border-t border-slate-100 px-4 py-5 dark:border-border" aria-labelledby="text-presets-title">
          <div>
            <h2 id="text-presets-title" className="text-[14px] font-semibold text-foreground">
              {t("text.styles")}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("text.styles.desc")}
            </p>
          </div>
          <input
            type="search"
            value={ricercaPreset}
            onChange={(e) => {
              setRicercaPreset(e.target.value);
              setPresetVisibili(24);
            }}
            placeholder={t("text.styles") + "…"}
            aria-label={t("text.styles")}
            data-testid="text-presets-search"
            className="mt-3 h-9 w-full rounded-lg border border-border bg-background px-3 text-min outline-none transition focus:border-primary/50"
          />
          <div className="mt-3 grid grid-cols-2 gap-2.5 pb-3">
            {presetFinali.filter((p) => {
              const q = ricercaPreset.trim().toLowerCase();
              if (!q) return true;
              return p.text.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
            })
              .slice(0, presetVisibili)
              .map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addPreset(p.id)}
                data-testid={`text-preset-${p.id}`}
                className="grid min-h-[88px] place-items-center overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/75 dark:border-border dark:from-card dark:to-card px-3 py-4 shadow-[0_10px_24px_-22px_rgba(15,23,42,0.65)] transition duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                <span style={p.previewCss} className="whitespace-nowrap leading-none">
                  {p.text}
                </span>
              </button>
            ))}
            {presetFinali.filter((p) => {
              const q = ricercaPreset.trim().toLowerCase();
              if (!q) return true;
              return p.text.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
            }).length > presetVisibili && (
              <button
                type="button"
                data-testid="text-presets-more"
                onClick={() => setPresetVisibili((v) => v + 24)}
                className="col-span-2 rounded-lg border border-border py-2 text-min font-medium text-foreground transition hover:border-primary/50"
              >
                Mostra altre ({presetFinali.filter((p) => {
                  const q = ricercaPreset.trim().toLowerCase();
                  if (!q) return true;
                  return p.text.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
                }).length - presetVisibili})
              </button>
            )}
          </div>
        </section>

        {/* ── COMPOSIZIONI DI TESTO (voce 277, tranche 2a) ─────────────────
            Costruite dall'Admin, arrivano qui dal database senza nuove uscite
            di sviluppo. Un clic: il gruppo entra in tela in un solo gesto e
            ogni riga resta sua (subTargetCheck, voce 223). Se il database non
            ne ha, la sezione sparisce: nessun ripiego inventato. */}
        {composizioniFinali.length > 0 && (
          <section
            className="border-t border-slate-100 px-4 py-5 dark:border-border"
            aria-labelledby="text-composizioni-title"
          >
            <div>
              <h2 id="text-composizioni-title" className="text-[14px] font-semibold text-foreground">
                {t("text.composizioni")}
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                {t("text.composizioni.desc")}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 pb-3">
              {composizioniFinali.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => addComposizione(comp)}
                  data-testid={`text-composizione-${comp.id}`}
                  className="grid min-h-[88px] place-items-center overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/75 dark:border-border dark:from-card dark:to-card px-3 py-4 text-center shadow-[0_10px_24px_-22px_rgba(15,23,42,0.65)] transition duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                >
                  <span className="flex flex-col items-center gap-1">
                    <span className="text-[13px] font-semibold leading-tight text-foreground">
                      {comp.nome}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {comp.righe?.length ?? 0} {t("text.composizioni.righe")}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── BLOCCHI DI CONTENUTO (voce 176, 26/8) ────────────────────────
            Decisione di Marco: stanno «sotto i Testi», non in Elementi. Il
            motivo si vede aprendoli: intestazione, citazione, elenco puntato,
            scheda-prezzo — sono testo gia' impaginato, e chi li cerca li cerca
            qui, dopo le scritte e gli stili pronti. In Elementi (dove la
            144-A li aveva messi con una card) non esistono piu': un posto
            solo, altrimenti la meta' delle persone guarda in quello vuoto. */}
        <BlocksSection editor={editor} />
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
