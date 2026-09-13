"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO SCARICA (voce 290, incarico 106) — la finestra di Canva, da noi.
//
// Si apre da UNA voce del menu Esporta e contiene tutti i formati: l'interrut-
// tore Digitale ⇄ Stampa in cima, sotto le opzioni che il motore accetta
// davvero (le OpzioniRaster del 105: moltiplicatore e qualità; per il PDF le
// pagine e i segni di taglio).
//
// ⚠️ IL CANCELLO DEL PSD È NEL BROWSER. Il rifiuto del server non esiste
// ancora (voce 290, lettera c): qui chi non ha `puoAprire` vede la corona e
// il pulsante apre l'invito all'upgrade invece di scaricare — un bottone
// nascosto non è un cancello, e questo non è neanche un cancello: è la
// vetrina del cancello vero, che dovrà arrivare lato server.
//
// ⚠️ Caricato con next/dynamic dalla navbar: la home dell'editor non paga
// il pannello (arresto 3 della lettera, precedente incarico 75).
//
// ── VOCE 297 (incarico 242): lo schema Pro/gratis di Marco ──
// Pro: Qualità, PNG trasparente, SVG, Comprimi PDF, pagine separate, PSD.
// Gratis: Salva impostazioni, Seleziona pagine con le miniature, PDF semplice,
// PNG/JPG/WebP normali, PPTX. Un solo aiutante `protetto(azione)` con
// l'idioma del PSD: il rifiuto apre l'invito e chiude il pannello.
// ─────────────────────────────────────────────────────────────────────────────
import { inDemo } from "@/features/editor/utils/demo-blocco";
import { SegnoPro } from "@/components/segno-pro";
import { useState } from "react";
import { toast } from "sonner";

import type { Exporters, OpzioniRaster } from "@/features/editor/utils/editor-exporters";
import { useI18n } from "@/lib/i18n";
import { fisicoDaPixel } from "@/lib/server/misura-fisica";
import {
  eseguiProtetto,
  leggiImpostazioniLocali,
  leggiImpostazioniScarica,
  pagineScelte,
  scriviImpostazioniScarica,
} from "@/features/editor/utils/scarica-impostazioni";

/** Le opzioni raster dalla UI: ×1/×2/×3 e la qualità del cursore. */
export const opzioniRasterDi = (
  moltiplicatore: number,
  qualita: number | undefined,
): OpzioniRaster => ({
  moltiplicatore: (moltiplicatore === 2 || moltiplicatore === 3 ? moltiplicatore : 1) as 1 | 2 | 3,
  ...(qualita !== undefined ? { qualita } : {}),
});

/** «1, 3» → [1, 3]: gli scarti di parsing diventano silenzio, il filtro del
 *  motore (filtraPagine) fa già la parte robusta. */
export const pagineDi = (testo: string): number[] =>
  testo
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n > 0);

const QUALITA = [0.5, 0.7, 0.92, 1] as const;

export const PannelloScarica = ({
  aperto,
  onChiuso,
  savers,
  puoAprire,
  onUpgrade,
  pagine,
  pagineAttivaId,
  miniatureDi,
  documento,
}: {
  aperto: boolean;
  onChiuso: () => void;
  /** Gli esportatori veri dell'editor (il 105 ha le firme con le opzioni). */
  savers: Exporters;
  /** Dal paywall: false = i formati Pro mostrano la corona e aprono l'invito. */
  puoAprire: boolean;
  /** L'invito all'upgrade che usano le altre superfici (il modale dell'abbonamento). */
  onUpgrade: () => void;
  /** VOCE 297 (242): le pagine del progetto (per la griglia di Personalizza). */
  pagine: ReadonlyArray<{ id: string; json: string }>;
  /** L'id della pagina attiva (la voce «Pagina corrente»). */
  pagineAttivaId: string;
  /** La miniatura di una pagina, dal chiamante (renderPageThumbnail). */
  miniatureDi: (json: string) => Promise<string>;
  /** VOCE 288/184, FASE 3 (374): chi è il documento — per i PDF carta la
   *  riga di stampa dice la misura fisica e la resa è alla densità giusta. */
  documento?: { unita: string; dpi: number; larghezzaPx: number; altezzaPx: number };
}) => {
  const { t } = useI18n();
  // VOCE 297: le impostazioni salvate si RILEGGONO alla riapertura (gratis).
  const prese = leggiImpostazioniLocali();
  const [scheda, setScheda] = useState<"digitale" | "stampa">(prese.scheda);
  const [dimensione, setDimensione] = useState(prese.dimensione);
  const [qualita, setQualita] = useState<number>(prese.qualita);
  const [pagineTesto, setPagineTesto] = useState("");
  const [segni, setSegni] = useState(prese.segni);
  const [stampa, setStampa] = useState(prese.stampa);
  // VOCE 297 (incarico 242): le impostazioni sopravvivono alla chiusura se
  // «Salva impostazioni» è acceso (gratis). Le pagine NON si salvano: sono
  // del documento, non della preferenza.
  const [trasparente, setTrasparente] = useState(prese.trasparente);
  const [comprimi, setComprimi] = useState(prese.comprimi);
  const [separati, setSeparati] = useState(prese.separati);
  const [salvaImpostazioni, setSalvaImpostazioni] = useState(false);
  const [salvate, setSalvate] = useState(false);
  // VOCE 297: la scelta delle pagine (D2: le tre voci di Canva).
  const [modoPagine, setModoPagine] = useState<"tutte" | "corrente" | "personalizza">("tutte");
  const [miniature, setMiniature] = useState<Record<number, string>>({});
  // ⚠️ le miniature caricate e la SELEZIONE sono due stati diversi: il
  // caricamento riempie `miniature` per tutte le pagine, la selezione vive in
  // `scelteGriglia` — uniti, il solo caricare le miniature le avrebbe
  // segate tutte come scelte.
  const [scelteGriglia, setScelteGriglia] = useState<Record<number, true>>({});
  const [caricandoMiniature, setCaricandoMiniature] = useState(false);

  if (!aperto) return null;

  const opzioni = opzioniRasterDi(dimensione, qualita);
  const nome = "immaginia";

  /** Il cancello di casa (l'idioma del PSD): chi non ha `puoAprire` non
   *  scarica — la riga apre l'invito e chiude il pannello. */
  const protetto = (azione: () => void) =>
    eseguiProtetto(puoAprire, azione, () => {
      onUpgrade();
      onChiuso();
    });

  const salvaStato = (statoSuccessivo: {
    scheda: "digitale" | "stampa";
    dimensione: number;
    qualita: number;
    stampa: boolean;
    segni: boolean;
    trasparente: boolean;
    comprimi: boolean;
    separati: boolean;
  }) => {
    if (!salvaImpostazioni) return;
    scriviImpostazioniScarica(statoSuccessivo);
    setSalvate(true);
  };

  // Le pagine da passare al PDF (D3: i raster a una pagina esportano la corrente).
  const pagineEffettive = (): number[] => {
    const corrente = Math.max(1, pagine.findIndex((p) => p.id === pagineAttivaId) + 1);
    const scelte = Object.keys(scelteGriglia).map(Number);
    return pagineScelte(
      modoPagine,
      corrente,
      scelte.length ? scelte : pagineDi(pagineTesto),
      pagine.length,
    );
  };

  // Le miniature di Personalizza si costruiscono al primo ingresso nel modo.
  const caricaMiniature = () => {
    if (caricandoMiniature || Object.keys(miniature).length) return;
    setCaricandoMiniature(true);
    void (async () => {
      const voci: Record<number, string> = {};
      for (let i = 0; i < pagine.length; i++) {
        try {
          voci[i + 1] = await miniatureDi(pagine[i].json);
        } catch {
          /* una miniatura che non arriva non blocca la griglia */
        }
      }
      setMiniature(voci);
      setCaricandoMiniature(false);
    })();
  };

  const scaricaRaster = (azione: (f?: string, o?: OpzioniRaster) => unknown) => {
    const esito = azione(nome, opzioni);
    // In demo il `false` NON e' «il browser non sa fare WebP»: e' il divieto
    // della voce 105, che ha gia' mostrato il suo invito a registrarsi
    // (`downloadFile` → `bloccaInDemo`). Dirlo qui sarebbe una bugia.
    if (esito === false && !inDemo()) toast.error(t("navbar.download.webp.unsupported"));
    onChiuso();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--sovrapposizione)] p-4"
      onClick={onChiuso}
      data-testid="pannello-scarica"
    >
      <div
        className="max-h-[92vh] w-full max-w-[440px] overflow-auto rounded-2xl bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[16px] font-semibold text-foreground">{t("navbar.export")}</p>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-md bg-muted p-1" data-testid="scarica-schede">
          {(["digitale", "stampa"] as const).map((s) => (
            <button
              key={s}
              type="button"
              data-testid={`scarica-scheda-${s}`}
              aria-pressed={scheda === s}
              onClick={() => {
                setScheda(s);
                salvaStato({ scheda: s, dimensione, qualita, stampa, segni, trasparente, comprimi, separati });
              }}
              className={`rounded-md px-2 py-1.5 text-[13px] transition ${
                scheda === s ? "bg-card text-foreground font-medium shadow" : "text-muted-foreground"
              }`}
            >
              {s === "digitale" ? t("scarica.digitale") : t("scarica.stampa")}
            </button>
          ))}
        </div>

        {scheda === "digitale" && (
          <div className="mt-4 space-y-3" data-testid="scarica-digitale">
            <div className="flex items-center gap-2">
              <span className="w-24 text-[12px] text-muted-foreground">{t("scarica.dimensioni")}</span>
              {[1, 2, 3].map((m) => (
                <button
                  key={m}
                  type="button"
                  data-testid={`scarica-dimensione-${m}`}
                  aria-pressed={dimensione === m}
                  onClick={() => setDimensione(m)}
                  className={`rounded-md border px-2.5 py-1 text-[12px] ${dimensione === m ? "border-primary/60 bg-primary/10 text-marchio-testo font-medium" : "text-muted-foreground"}`}
                >
                  ×{m}
                </button>
              ))}
            </div>
            <div
              className="flex items-center gap-2"
              onClick={() => {
                if (!puoAprire) protetto(() => {});
              }}
            >
              <span className="w-24 text-[12px] text-muted-foreground">{t("scarica.qualita")}</span>
              <SegnoPro taglia="s" />
              <select
                data-testid="scarica-qualita"
                value={qualita}
                disabled={!puoAprire}
                onChange={(e) => {
                  setQualita(parseFloat(e.target.value));
                  salvaStato({ scheda, dimensione, qualita: parseFloat(e.target.value), stampa, segni, trasparente, comprimi, separati });
                }}
                title={!puoAprire ? t("navbar.download.pro") : undefined}
                className="rounded-md border bg-card px-2 py-1 text-[12px] disabled:opacity-60"
              >
                {QUALITA.map((q) => (
                  <option key={q} value={q}>{Math.round(q * 100)}%</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                data-testid="scarica-opz-trasparente"
                checked={trasparente}
                onChange={(e) => {
                  setTrasparente(e.target.checked);
                  salvaStato({ scheda, dimensione, qualita, stampa, segni, trasparente: e.target.checked, comprimi, separati });
                }}
              />
              {t("scarica.trasparente")}
            </label>
            {([
              [
                "png",
                () =>
                  trasparente
                    ? protetto(() => savers.savePngTransparent(nome, opzioni))
                    : savers.savePng(nome, opzioni),
              ],
              ["pngt", () => savers.savePngTransparent(nome, opzioni)],
              ["jpg", () => savers.saveJpg(nome, opzioni)],
              ["webp", () => savers.saveWebp(nome, opzioni)],
              ["svg", () => savers.saveSvg(nome, { trasparente })],
              ["gif", () => savers.saveGif(nome)],
            ] as const).map(([id, azione]) => (
              <button
                key={id}
                type="button"
                data-testid={`scarica-fmt-${id}`}
                onClick={() => {
                  if (id === "pngt" || id === "svg") protetto(() => scaricaRaster(azione));
                  else scaricaRaster(azione);
                }}
                className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
              >
                {t((id === "pngt" ? "navbar.download.pngTransparent" : `navbar.download.${id}`) as never)}
                {(id === "pngt" || id === "svg") && (
                  // VOCE 297: la gemma di casa sulle voci Pro (il ★ a mano va in pensione)
                  <span className="ml-2 inline-flex items-center">
                    <SegnoPro taglia="s" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {scheda === "stampa" && (
          <div className="mt-4 space-y-3" data-testid="scarica-stampa">
            <label className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" data-testid="scarica-stampa-flag" checked={stampa} onChange={(e) => setStampa(e.target.checked)} />
              {t("navbar.download.pdfPrint")}
            </label>
            {stampa && (
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" data-testid="scarica-segni" checked={segni} onChange={(e) => setSegni(e.target.checked)} />
                {t("navbar.download.segniTaglio")}
              </label>
            )}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-[12px] text-muted-foreground">{t("scarica.pagine")}</span>
                <select
                  data-testid="scarica-pagine-modo"
                  value={modoPagine}
                  onChange={(e) => {
                    const modo = e.target.value as typeof modoPagine;
                    setModoPagine(modo);
                    if (modo === "personalizza") caricaMiniature();
                  }}
                  className="rounded-md border bg-card px-2 py-1 text-[12px]"
                >
                  <option value="tutte">{t("scarica.pagine.modo.tutte")}</option>
                  <option value="corrente">{t("scarica.pagine.modo.corrente")}</option>
                  <option value="personalizza">{t("scarica.pagine.modo.personalizza")}</option>
                </select>
                {modoPagine === "personalizza" && (
                  <button
                    type="button"
                    data-testid="scarica-pagine-tutte"
                    onClick={() => {
                      const tutte: Record<number, true> = {};
                      for (let i = 0; i < pagine.length; i++) tutte[i + 1] = true;
                      setScelteGriglia(tutte);
                    }}
                    className="rounded-md border px-2 py-1 text-[12px] text-muted-foreground hover:bg-muted/60"
                  >
                    {t("scarica.pagine.tutto")}
                  </button>
                )}
              </div>
              {modoPagine === "personalizza" && (
                <div className="grid grid-cols-3 gap-2" data-testid="scarica-pagine-griglia">
                  {pagine.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={Boolean(scelteGriglia[i + 1])}
                      data-testid={`scarica-pagine-miniatura-${i + 1}`}
                      onClick={() =>
                        setScelteGriglia((prec) => {
                          const dopo = { ...prec };
                          if (dopo[i + 1]) delete dopo[i + 1];
                          else dopo[i + 1] = true;
                          return dopo;
                        })
                      }
                      className={`overflow-hidden rounded-md border ${miniature[i + 1] ? "border-primary/70 ring-2 ring-primary/30" : "border-border"}`}
                    >
                      {miniature[i + 1] ? (
                        // anteprima come SFONDO del div: niente <img> nudo
                        // (e niente nuova disabilitazione ESLint nel budget)
                        <div
                          className="h-16 w-full bg-contain bg-center bg-no-repeat"
                          style={{ backgroundImage: `url(${miniature[i + 1]})` }}
                        />
                      ) : (
                        <div className="grid h-16 place-items-center text-[11px] text-muted-foreground">{i + 1}</div>
                      )}
                      <span className="block px-1 text-[11px] text-muted-foreground">{i + 1}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  data-testid="scarica-pagine"
                  value={pagineTesto}
                  onChange={(e) => setPagineTesto(e.target.value)}
                  placeholder={t("scarica.pagine.aiuto")}
                  className="w-32 rounded-md border bg-card px-2 py-1 text-[12px]"
                />
              </div>
            </div>
            <button
              type="button"
              data-testid="scarica-opz-comprimi"
              aria-pressed={comprimi}
              onClick={() => {
                setComprimi(!comprimi);
                salvaStato({ scheda, dimensione, qualita, stampa, segni, trasparente, comprimi: !comprimi, separati });
              }}
              className={`w-full rounded-lg border px-3 py-2 text-left text-[13px] ${comprimi ? "border-primary/60 bg-primary/10 text-marchio-testo" : "hover:bg-muted/60"}`}
            >
              {t("scarica.comprimi")}
              <SegnoPro taglia="s" />
            </button>
            <button
              type="button"
              data-testid="scarica-opz-separati"
              aria-pressed={separati}
              onClick={() => {
                setSeparati(!separati);
                salvaStato({ scheda, dimensione, qualita, stampa, segni, trasparente, comprimi, separati: !separati });
              }}
              className={`w-full rounded-lg border px-3 py-2 text-left text-[13px] ${separati ? "border-primary/60 bg-primary/10 text-marchio-testo" : "hover:bg-muted/60"}`}
            >
              {t("scarica.separati")}
              <SegnoPro taglia="s" />
            </button>
            <button
              type="button"
              data-testid="scarica-fmt-pdf"
              onClick={() => protetto(() => {
                savers.savePdf(nome, stampa ? "stampa" : "standard", {
                  segniTaglio: stampa && segni,
                  pagine: pagineEffettive(),
                  comprimi,
                  separati,
                  documento: documento
                    ? { unita: documento.unita, dpi: documento.dpi }
                    : undefined,
                });
                onChiuso();
              })}
              className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
            >
              {t("navbar.download.pdf")}
              {comprimi && <SegnoPro taglia="s" />}
              {separati && <SegnoPro taglia="s" />}
            </button>
                {documento && documento.dpi && documento.unita !== "px" && (
                  <p
                    className="text-[12px] leading-snug text-muted-foreground"
                    data-testid="scarica-fisico"
                  >
                    {t("scarica.fisico", {
                      larghezza: fisicoDaPixel(
                        { larghezza: documento.larghezzaPx, altezza: documento.altezzaPx },
                        documento.dpi,
                        "cm",
                      ).larghezza
                        .toFixed(1)
                        .replace(".", ","),
                      altezza: fisicoDaPixel(
                        { larghezza: documento.larghezzaPx, altezza: documento.altezzaPx },
                        documento.dpi,
                        "cm",
                      ).altezza
                        .toFixed(1)
                        .replace(".", ","),
                      unita: "cm",
                      dpi: documento.dpi,
                    })}
                  </p>
                )}
            <button
              type="button"
              data-testid="scarica-fmt-psd"
              onClick={() => {
                if (!puoAprire) {
                  onUpgrade();
                  onChiuso();
                  return;
                }
                savers.savePsd(nome);
                onChiuso();
              }}
              className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
            >
              {t("navbar.download.psd")}
              {!puoAprire && <SegnoPro taglia="s" />}
            </button>
            <button
              type="button"
              data-testid="scarica-fmt-pptx"
              onClick={() => {
                savers.savePptx(nome);
                onChiuso();
              }}
              className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
            >
              {t("navbar.download.pptx")}
            </button>
          </div>
        )}

        <label className="mt-4 flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            data-testid="scarica-opz-salva"
            checked={salvaImpostazioni}
            onChange={(e) => {
              setSalvaImpostazioni(e.target.checked);
              if (e.target.checked) {
                scriviImpostazioniScarica({ scheda, dimensione, qualita, stampa, segni, trasparente, comprimi, separati });
                setSalvate(true);
              } else {
                setSalvate(false);
              }
            }}
          />
          {t("scarica.salvaImpostazioni")}
        </label>
        {salvate && (
          <p className="mt-1 text-[12px] text-muted-foreground" data-testid="scarica-salvate">
            {t("scarica.salvate")}
          </p>
        )}
      </div>
    </div>
  );
};
