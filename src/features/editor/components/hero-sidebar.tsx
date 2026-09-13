"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO HERO (2/8) — tre voci della coda in un posto solo: zone sicure e
// punto focale (13), anteprima responsive (14), esportazione coi campi SEO (16).
//
// ── PERCHÉ UN PANNELLO SOLO E NON TRE ──
// Non per risparmiare codice: perché sono **la stessa domanda** posta tre
// volte. «Dove viene tagliata questa immagine?» — la zona sicura la disegna
// sul foglio, l'anteprima la fa vedere, l'esportazione la porta via insieme ai
// campi che servono a pubblicarla. Tre pannelli avrebbero costretto a
// ricostruire tre volte lo stesso contesto (misura, piattaforma) e a tenerlo
// allineato a mano.
//
// I calcoli non stanno qui: `zone-sicure.ts`, `anteprima-responsive.ts` e
// `seo-hero.ts` sono puri e hanno le loro prove. Qui c'è l'interfaccia, e le
// due o tre decisioni che riguardano solo lei.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { Crop, Download, Eye, ScanEye, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  guideHero,
  mostraGuideHero,
  nascondiGuideHero,
} from "@/features/hero/guide-hero";
import {
  FOCALE_CENTRO,
  controllaFocale,
  osservazioniLeggibilita,
  zonaSicura,
  type MotivoOsservazione,
  type OggettoDaControllare,
  type PuntoFocale,
} from "@/features/hero/zone-sicure";
import {
  ritagliPerSchermo,
  ritaglioPeggiore,
  stileRiquadro,
} from "@/features/hero/anteprima-responsive";
import {
  foglioSeo,
  osservazioniSeo,
  proponiNomeFile,
  proponiTestoAlternativo,
  type MotivoSeo,
} from "@/features/hero/seo-hero";

import {
  promptSfondo,
  trovaSfondo,
  immagineHero,
} from "@/features/hero/sfondo-hero";
import { useGenerateImage } from "@/features/ai/api/use-generate-image";
import {
  corsaConImmagine,
} from "@/features/editor/utils/editor-elaborazione";
import { dettaglioDelGuasto } from "@/features/ai/api/use-generate-image";

import type { PiattaformaHero } from "@/features/hero/formati-hero";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enHero } from "@/lib/i18n/en-hero";
import { ScrollArea } from "@/components/ui/scroll-area";

registraDizionarioExtra(enHero);

interface HeroSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// I motivi sono enumerati nei moduli puri e tradotti qui: quei moduli girano
// anche fuori da React, dove `t` non esiste. Stessa regola del pannello
// diagramma.
const CHIAVE_OSSERVAZIONE: Record<MotivoOsservazione, TranslationKey> = {
  "fuori-zona-sicura": "hero.oFuori",
  "a-cavallo-della-zona-sicura": "hero.oCavallo",
  "contrasto-basso": "hero.oContrasto",
  "corpo-piccolo": "hero.oCorpo",
};
const CHIAVE_SEO: Record<MotivoSeo, TranslationKey> = {
  "nome-vuoto": "hero.seoNomeVuoto",
  "nome-lungo": "hero.seoNomeLungo",
  "nome-ripetitivo": "hero.seoNomeRipetitivo",
  "alt-vuoto": "hero.seoAltVuoto",
  "alt-corto": "hero.seoAltCorto",
  "alt-lungo": "hero.seoAltLungo",
  "alt-ripetitivo": "hero.seoAltRipetitivo",
};

const PIATTAFORME: { id: PiattaformaHero; key: TranslationKey }[] = [
  { id: "web", key: "hero.piattaformaWeb" },
  { id: "social", key: "hero.piattaformaSocial" },
  { id: "shopify", key: "hero.piattaformaShopify" },
];

export const HeroSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: HeroSidebarProps) => {
  const { t } = useI18n();
  const [piattaforma, setPiattaforma] = useState<PiattaformaHero>("web");
  const [focale, setFocale] = useState<PuntoFocale>(FOCALE_CENTRO);
  const [guideAccese, setGuideAccese] = useState(false);
  const [osservazioni, setOsservazioni] = useState<string[] | null>(null);
  const [scatto, setScatto] = useState<string | null>(null);
  const [nomeFile, setNomeFile] = useState("");
  const [alt, setAlt] = useState("");
  const [esitoExport, setEsitoExport] = useState<string | null>(null);
  const [seoToccato, setSeoToccato] = useState(false);
  // VOCE 12, tranche 1 (incarico 232): lo sfondo lo genera l'AI, i testi
  // restano Textbox. Stessa rotta, stessa quota del generatore dell'editor
  // (D1): nessun modello nuovo, nessun costo nuovo.
  const [temaSfondo, setTemaSfondo] = useState("");
  const generate = useGenerateImage();

  const canvas = editor?.canvas;

  /** La misura del foglio, letta dal foglio: non c'è un secondo posto. */
  const misura = useMemo(() => {
    const ws = editor?.getWorkspace?.();
    const w = Math.round((ws?.width ?? 0) * (ws?.scaleX ?? 1));
    const h = Math.round((ws?.height ?? 0) * (ws?.scaleY ?? 1));
    return w > 0 && h > 0 ? { w, h } : { w: 1600, h: 900 };
    // ⚠️ `[editor]` BASTA, e il motivo è una trappola di questo progetto messa
    // al servizio: l'oggetto `editor` viene **ricostruito a ogni `save()`**
    // (CLAUDE.md, costato tre consegne col timbro clone). Cambiare la misura
    // dalle Impostazioni è un salvataggio, quindi qui la misura si rilegge da
    // sola. Aggiungere `activeTool` non avrebbe aggiunto niente.
  }, [editor]);

  const zona = useMemo(() => zonaSicura(misura, piattaforma), [misura, piattaforma]);
  const focaleEsito = useMemo(
    () => controllaFocale(focale, misura, piattaforma),
    [focale, misura, piattaforma],
  );
  const ritagli = useMemo(() => ritagliPerSchermo(misura), [misura]);
  const peggiore = useMemo(() => ritaglioPeggiore(misura), [misura]);

  const ridisegnaGuide = (accese: boolean, prossimaFocale = focale, prossimaPiattaforma = piattaforma) => {
    if (!canvas) return;
    if (!accese) {
      nascondiGuideHero(canvas);
      return;
    }
    mostraGuideHero({
      canvas,
      misura,
      piattaforma: prossimaPiattaforma,
      focale: prossimaFocale,
    });
  };

  const alternaGuide = () => {
    if (!canvas) return;
    const prossimo = guideHero(canvas).length === 0;
    ridisegnaGuide(prossimo);
    setGuideAccese(prossimo);
  };

  // Il fondo da sostituire, rileto quando l'editor si ricostruisce (a ogni
  // save): dopo la generazione il rect non c'è più e il bottone si spegne.
  // ── VOCE 12, incarico 280: il ponte verso «Livelli Magici» ──
  // L'immagine dell'hero (se c'è) si può scomporre in soggetto + sfondo con
  // SAM 2 + FLUX Fill: la vista è quella della voce 306, con le sue garanzie
  // (un solo Annulla, il clip del foglio non si tocca). Qui si trova
  // l'immagine e si SELEZIONA: il pannello Livelli lavora sul selezionato.
  const immagineHeroCorrente = useMemo(
    () => immagineHero(canvas?.getObjects() ?? []),
    [canvas],
  );
  const separaInLivelli = () => {
    const oggetti = canvas?.getObjects() ?? [];
    const trovata = immagineHero(oggetti);
    if (!trovata || !editor) return;
    editor.canvas.setActiveObject(oggetti[trovata.indice]);
    editor.canvas.requestRenderAll();
    onChangeActiveTool("magic-layers");
  };

  const indiceSfondo = useMemo(
    () => {
      const ws = editor?.getWorkspace?.();
      if (!ws?.width || !ws?.height) return null;
      return trovaSfondo(canvas?.getObjects() ?? [], {
        width: ws.width,
        height: ws.height,
      });
    },
    // ⚠️ `[editor]` come il useMemo della misura: l'oggetto editor cambia
    // identità a ogni save(), e qui è ciò che vogliamo — la lettura si rinnova
    // proprio quando il foglio è cambiato. `canvas` segue `editor`.
    [editor, canvas],
  );

  const generaSfondo = () => {
    if (!canvas || !editor) return;
    const oggetti = canvas.getObjects();
    const indice = trovaSfondo(oggetti, {
      width: editor.getWorkspace()?.width ?? 0,
      height: editor.getWorkspace()?.height ?? 0,
    });
    if (indice === null) return; // senza fondo non si spedisce niente (D2)
    const fondo = oggetti[indice];
    void corsaConImmagine({
      canvas,
      ancora: editor.getWorkspace(),
      messaggio: "elab.generico",
      lavora: async () => {
        const res = await generate.mutateAsync({ prompt: promptSfondo(temaSfondo) });
        const dati = (res as { data?: string }).data;
        if (!dati) throw new Error("risposta senza immagine");
        return dati;
      },
      inserisci: async (src) =>
        Boolean(await editor.sostituisciSfondo(src, fondo)),
      testoErrore: (err) => t("ai.error") + dettaglioDelGuasto(err),
      riprova: () => generaSfondo(),
    });
  };

  /** I testi del foglio: servono al controllo e alla proposta di alt. */
  const testiDelFoglio = (): string[] =>
    (canvas?.getObjects() ?? [])
      .filter((o) => o.type === "textbox" || o.type === "i-text" || o.type === "text")
      .map((o) => String((o as unknown as { text?: string }).text ?? "").trim())
      .filter(Boolean);

  const controlla = () => {
    if (!canvas) {
      setOsservazioni([]);
      return;
    }
    const ws = editor?.getWorkspace?.();
    const origine = ws?.getBoundingRect(true, true) ?? { left: 0, top: 0 };
    const oggetti: OggettoDaControllare[] = canvas
      .getObjects()
      .filter((o) => o.name !== "clip" && o.name !== "hero-guide" && o.name !== "guide")
      .map((o) => {
        const r = o.getBoundingRect(true, true);
        const testo = (o as unknown as { text?: string }).text;
        const corpo = (o as unknown as { fontSize?: number }).fontSize;
        return {
          tipo: typeof testo === "string" ? ("testo" as const) : ("altro" as const),
          testo: typeof testo === "string" ? testo : undefined,
          colore: (o as unknown as { fill?: unknown }).fill,
          // La scala conta: un testo a 16px scalato ×3 si legge come 48.
          corpo:
            typeof corpo === "number" ? corpo * (o.scaleY ?? 1) : undefined,
          // In coordinate del foglio, non dello schermo.
          riquadro: {
            left: Math.round(r.left - origine.left),
            top: Math.round(r.top - origine.top),
            width: Math.round(r.width),
            height: Math.round(r.height),
          },
        };
      });
    const fondo = (editor?.getWorkspace?.() as unknown as { fill?: unknown })?.fill;
    const trovate = osservazioniLeggibilita(oggetti, misura, piattaforma, fondo);
    setOsservazioni(
      trovate.map((o) =>
        t(CHIAVE_OSSERVAZIONE[o.motivo], {
          cosa: o.soggetto || "—",
          valore: String(o.valore ?? ""),
        }),
      ),
    );
  };

  const scatta = async () => {
    if (!editor) return;
    // Le guide vengono nascoste dall'esportazione per costruzione, quindi la
    // fotografia è del disegno e non delle guide: è lo stesso meccanismo del
    // PNG, non un secondo accorgimento.
    const url = await editor.immagineDataUrl("png", 1);
    setScatto(url ?? null);
  };

  /** La proposta si scrive UNA volta: dopo, il campo è di chi lo tocca. */
  const proponi = () => {
    if (seoToccato) return;
    const testi = testiDelFoglio();
    setNomeFile(proponiNomeFile(testi[0] ?? ""));
    setAlt(proponiTestoAlternativo(testi));
  };

  const avvisiSeo = useMemo(
    () => osservazioniSeo(nomeFile, alt),
    [nomeFile, alt],
  );

  const scaricaWebp = async () => {
    if (!editor) return;
    // ⚠️ Il divieto va letto QUI e non solo sotto: `saveWebp` torna un
    // booleano, e un export bloccato tornerebbe `undefined` — cioe'
    // «falso» — facendo comparire «il tuo browser non sa fare WebP». Un
    // guasto inventato al posto di un divieto spiegato.
    if (bloccaInDemo("esporta")) return;
    setEsitoExport(null);
    const ok = await editor.saveWebp(nomeFile || undefined);
    setEsitoExport(
      ok
        ? t("hero.exportFatto", { nome: `${nomeFile || "hero"}.webp` })
        : t("hero.exportNoWebp"),
    );
  };

  const scaricaZip = async () => {
    if (!editor) return;
    // ⚠️ LA TERZA STRADA VERSO IL DISCO (voce 105). Questo zip non passa
    // ne' da `downloadFile` ne' dal ponte degli export: se lo costruisce
    // con JSZip e se lo scarica con un `<a download>` suo. Le altre due
    // guardie non lo vedono, e infatti in demo restava l'unica via aperta.
    if (bloccaInDemo("esporta")) return;
    setEsitoExport(null);
    const webp = await editor.immagineDataUrl("webp", 1);
    const png = await editor.immagineDataUrl("png", 1);
    if (!webp && !png) {
      setEsitoExport(t("hero.exportNoWebp"));
      return;
    }
    const base = nomeFile || "hero";
    // JSZip si carica solo qui: chi non esporta uno zip non ne paga i byte.
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    const formati: string[] = [];
    const aggiungi = (nome: string, dataUrl: string) => {
      zip.file(nome, dataUrl.split(",")[1] ?? "", { base64: true });
      formati.push(nome);
    };
    if (webp) aggiungi(`${base}.webp`, webp);
    if (png) aggiungi(`${base}.png`, png);
    zip.file(
      "campi-seo.txt",
      foglioSeo({ nome: base, alt, misura, formati }),
    );
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${base}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    setEsitoExport(t("hero.exportFatto", { nome: `${base}.zip` }));
  };

  return (
    <aside
      data-testid="hero-sidebar"
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "hero" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader title={t("hero.title")} />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <p className="text-min leading-6 text-muted-foreground">{t("hero.hint")}</p>

          {/* ── Dove verrà pubblicata: cambia i ritagli attesi, non la misura ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-foreground">{t("hero.dove")}</h3>
            <div className="mt-2 grid gap-2" data-testid="hero-piattaforme">
              {PIATTAFORME.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={piattaforma === p.id}
                  data-testid={`hero-piattaforma-${p.id}`}
                  onClick={() => {
                    setPiattaforma(p.id);
                    if (guideAccese) ridisegnaGuide(true, focale, p.id);
                  }}
                  className={cn(
                    "min-h-11 rounded-lg border px-3 py-2 text-left text-[14px] font-medium transition",
                    piattaforma === p.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-foreground hover:border-primary/50",
                  )}
                >
                  {t(p.key)}
                </button>
              ))}
            </div>
          </section>

          {/* ── Sfondo con l'AI (voce 12, tranche 1) ── */}
          <section className="rounded-xl border p-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Sparkles className="size-4 text-marchio-testo" aria-hidden />
              {t("hero.sfondoTitolo")}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("hero.sfondoPrompt")}
            </p>
            <textarea
              data-testid="hero-sfondo-prompt"
              value={temaSfondo}
              onChange={(e) => setTemaSfondo(e.target.value)}
              rows={3}
              className="mt-2 w-full rounded-lg border bg-background p-2 text-[13px] leading-5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder={t("hero.sfondoPrompt")}
            />
            <button
              type="button"
              data-testid="hero-sfondo-genera"
              onClick={() => {
                if (bloccaInDemo("salva")) return;
                generaSfondo();
              }}
              disabled={indiceSfondo === null}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-[14px] font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <Sparkles className="size-4" aria-hidden />
              {t("hero.sfondoGenera")}
            </button>
            {indiceSfondo === null && (
              <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
                {t("hero.sfondoNiente")}
              </p>
            )}
          </section>

          {/* ── Zona sicura e punto focale (voce 13) ── */}
          <section className="rounded-xl border p-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Crop className="size-4 text-marchio-testo" aria-hidden />
              {t("hero.zoneTitle")}
            </h3>
            <p className="mt-1 text-min leading-6 text-foreground" data-testid="hero-zona-misura">
              {t("hero.zoneMisura", { w: String(zona.width), h: String(zona.height) })}
            </p>
            <button
              type="button"
              data-testid="hero-guide-toggle"
              onClick={alternaGuide}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-3 py-2.5 text-[14px] font-medium text-background"
            >
              <ScanEye className="size-4" aria-hidden />
              {guideAccese ? t("hero.zoneHide") : t("hero.zoneShow")}
            </button>

            <h4 className="mt-4 text-[14px] font-semibold text-foreground">{t("hero.focale")}</h4>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("hero.focaleHint")}</p>
            {(["x", "y"] as const).map((asse) => (
              <input
                key={asse}
                type="range"
                min={0}
                max={100}
                value={Math.round(focale[asse] * 100)}
                aria-label={asse}
                data-testid={`hero-focale-${asse}`}
                onChange={(event) => {
                  const prossima = {
                    ...focale,
                    [asse]: Number(event.target.value) / 100,
                  } as PuntoFocale;
                  setFocale(prossima);
                  if (guideAccese) ridisegnaGuide(true, prossima);
                }}
                className="mt-2 w-full"
              />
            ))}
            <p
              data-testid="hero-focale-esito"
              className={cn(
                "mt-2 text-min leading-6",
                focaleEsito.dentro ? "text-emerald-700" : "text-red-700",
              )}
            >
              {focaleEsito.dentro
                ? t("hero.focaleDentro")
                : t("hero.focaleFuori", {
                    dx: String(Math.abs(focaleEsito.scostamentoX)),
                    dy: String(Math.abs(focaleEsito.scostamentoY)),
                  })}
            </p>
            <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{t("hero.zoneAvviso")}</p>
          </section>

          {/* ── Controllo di leggibilità: PROPONE, non corregge ── */}
          <section className="rounded-xl border p-3">
            <h3 className="text-[14px] font-semibold text-foreground">{t("hero.leggibilita")}</h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("hero.leggibilitaHint")}</p>
            <button
              type="button"
              data-testid="hero-controlla"
              onClick={controlla}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[14px] font-medium text-foreground transition hover:border-primary/50"
            >
              {t("hero.leggibilitaRun")}
            </button>
            {osservazioni !== null && (
              <div data-testid="hero-osservazioni" className="mt-2 space-y-1.5">
                {osservazioni.length === 0 ? (
                  <p className="text-min leading-6 text-emerald-700">
                    {t("hero.leggibilitaOk")}
                  </p>
                ) : (
                  osservazioni.map((riga, i) => (
                    <p key={i} className="text-min leading-6 text-foreground">
                      · {riga}
                    </p>
                  ))
                )}
              </div>
            )}
          </section>

          {/* ── Anteprima responsive (voce 14) ──
              La griglia è a UNA colonna sotto i 380px del pannello e a due
              sopra: su telefono il confronto va in verticale, o diventa uno
              scorrimento orizzontale incontrollato (era scritto nel confine). */}
          <section className="rounded-xl border p-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Eye className="size-4 text-marchio-testo" aria-hidden />
              {t("hero.anteprimaTitle")}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("hero.anteprimaHint")}</p>
            <p className="mt-2 text-min leading-6 text-foreground" data-testid="hero-peggiore">
              {t("hero.anteprimaPeggiore", {
                schermo: t(peggiore.schermo.key),
                n: String(peggiore.persaPercento),
              })}
            </p>
            <button
              type="button"
              data-testid="hero-anteprima"
              onClick={scatta}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[14px] font-medium text-foreground transition hover:border-primary/50"
            >
              {t("hero.anteprimaRun")}
            </button>
            {scatto && (
              <div
                data-testid="hero-anteprime"
                className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {ritagli.map((r) => (
                  <figure key={r.schermo.id} data-testid={`hero-schermo-${r.schermo.id}`}>
                    {/* ⚠️ Uno SFONDO, non un `<img>`. Due motivi, e nessuno dei
                        due è la regola di lint: (1) questa è un'immagine
                        **decorativa** — il contenuto vero è il foglio, che sta
                        lì accanto — e un `<img alt="">` chiede a chi legge con
                        uno screen reader di ignorare quattro elementi uno per
                        uno; (2) `background-size: cover` fa esattamente il
                        ritaglio centrato che calcoliamo in
                        `ritaglioCentrato`, quindi il numero e ciò che si vede
                        non possono divergere: è il browser a fare il taglio,
                        non noi una seconda volta. */}
                    <div
                      role="img"
                      aria-label={t(r.schermo.key)}
                      style={{
                        ...stileRiquadro(r.schermo.rapporto),
                        backgroundImage: `url(${scatto})`,
                      }}
                      className="w-full overflow-hidden rounded-md border bg-muted bg-cover bg-center"
                    />
                    <figcaption className="mt-1 flex items-baseline justify-between text-[13px] text-muted-foreground">
                      <span>{t(r.schermo.key)}</span>
                      <span className={cn(r.persaPercento >= 40 && "font-semibold text-red-700")}>
                        {t("hero.persa", { n: String(r.persaPercento) })}
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          {/* ── Esportazione coi campi SEO (voce 16) ── */}
          <section className="rounded-xl border p-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Download className="size-4 text-marchio-testo" aria-hidden />
              {t("hero.exportTitle")}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("hero.exportHint")}</p>

            <label className="mt-3 block text-min font-medium text-foreground">
              {t("hero.nomeFile")}
              <input
                type="text"
                value={nomeFile}
                data-testid="hero-nome-file"
                onFocus={proponi}
                onChange={(event) => {
                  setSeoToccato(true);
                  setNomeFile(event.target.value);
                }}
                className="mt-1 h-11 w-full rounded-lg border px-2.5 text-[16px]"
              />
            </label>
            <label className="mt-3 block text-min font-medium text-foreground">
              {t("hero.testoAlt")}
              <textarea
                value={alt}
                rows={2}
                data-testid="hero-alt"
                onFocus={proponi}
                onChange={(event) => {
                  setSeoToccato(true);
                  setAlt(event.target.value);
                }}
                className="mt-1 w-full resize-y rounded-lg border px-2.5 py-2 text-[16px] leading-6"
              />
            </label>

            {avvisiSeo.length > 0 && (
              <div data-testid="hero-seo-avvisi" className="mt-2 space-y-1.5">
                {avvisiSeo.map((a, i) => (
                  <p key={i} className="text-min leading-6 text-foreground">
                    · {t(CHIAVE_SEO[a.motivo], {
                      valore: String(a.valore ?? ""),
                      parola: a.parola ?? "",
                    })}
                  </p>
                ))}
              </div>
            )}

            <button
              type="button"
              data-testid="hero-export-webp"
              onClick={scaricaWebp}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-[14px] font-medium text-primary-foreground"
            >
              {t("hero.exportWebp")}
            </button>
            <button
              type="button"
              data-testid="hero-export-zip"
              onClick={scaricaZip}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[14px] font-medium text-foreground transition hover:border-primary/50"
            >
              {t("hero.exportZip")}
            </button>
            {esitoExport && (
              <p data-testid="hero-export-esito" role="status" className="mt-2 text-min leading-6 text-foreground">
                {esitoExport}
              </p>
            )}
          </section>
        </div>
      </ScrollArea>
      {immagineHeroCorrente && (
        <div className="px-4 pb-3">
          <Button
            data-testid="hero-separa-livelli"
            variant="outline"
            className="w-full"
            onClick={separaInLivelli}
          >
            {t("magicLayers.action")}
          </Button>
          <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
            {t("magicLayers.desc")}
          </p>
        </div>
      )}
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
