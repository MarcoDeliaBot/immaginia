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
// ─────────────────────────────────────────────────────────────────────────────
import { inDemo } from "@/features/editor/utils/demo-blocco";
import { useState } from "react";
import { toast } from "sonner";

import type { Exporters, OpzioniRaster } from "@/features/editor/utils/editor-exporters";
import { useI18n } from "@/lib/i18n";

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
}: {
  aperto: boolean;
  onChiuso: () => void;
  /** Gli esportatori veri dell'editor (il 105 ha le firme con le opzioni). */
  savers: Exporters;
  /** Dal paywall: false = i formati Pro mostrano la corona e aprono l'invito. */
  puoAprire: boolean;
  /** L'invito all'upgrade che usano le altre superfici (il modale dell'abbonamento). */
  onUpgrade: () => void;
}) => {
  const { t } = useI18n();
  const [scheda, setScheda] = useState<"digitale" | "stampa">("digitale");
  const [dimensione, setDimensione] = useState(1);
  const [qualita, setQualita] = useState<number>(0.92);
  const [pagineTesto, setPagineTesto] = useState("");
  const [segni, setSegni] = useState(false);
  const [stampa, setStampa] = useState(false);

  if (!aperto) return null;

  const opzioni = opzioniRasterDi(dimensione, qualita);
  const nome = "immaginia";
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
        className="w-full max-w-[440px] rounded-2xl bg-card p-5 shadow-2xl"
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
              onClick={() => setScheda(s)}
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
            <div className="flex items-center gap-2">
              <span className="w-24 text-[12px] text-muted-foreground">{t("scarica.qualita")}</span>
              <select
                data-testid="scarica-qualita"
                value={qualita}
                onChange={(e) => setQualita(parseFloat(e.target.value))}
                className="rounded-md border bg-card px-2 py-1 text-[12px]"
              >
                {QUALITA.map((q) => (
                  <option key={q} value={q}>{Math.round(q * 100)}%</option>
                ))}
              </select>
            </div>
            {([
              ["png", () => savers.savePng(nome, opzioni)],
              ["pngt", () => savers.savePngTransparent(nome, opzioni)],
              ["jpg", () => savers.saveJpg(nome, opzioni)],
              ["webp", () => savers.saveWebp(nome, opzioni)],
              ["svg", () => savers.saveSvg(nome)],
              ["gif", () => savers.saveGif(nome)],
            ] as const).map(([id, azione]) => (
              <button
                key={id}
                type="button"
                data-testid={`scarica-fmt-${id}`}
                onClick={() => scaricaRaster(azione)}
                className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
              >
                {t((id === "pngt" ? "navbar.download.pngTransparent" : `navbar.download.${id}`) as never)}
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
            <div className="flex items-center gap-2">
              <span className="w-24 text-[12px] text-muted-foreground">{t("scarica.pagine")}</span>
              <input
                data-testid="scarica-pagine"
                value={pagineTesto}
                onChange={(e) => setPagineTesto(e.target.value)}
                placeholder={t("scarica.pagine.aiuto")}
                className="w-32 rounded-md border bg-card px-2 py-1 text-[12px]"
              />
            </div>
            <button
              type="button"
              data-testid="scarica-fmt-pdf"
              onClick={() => {
                savers.savePdf(nome, stampa ? "stampa" : "standard", {
                  segniTaglio: stampa && segni,
                  pagine: pagineDi(pagineTesto),
                });
                onChiuso();
              }}
              className="w-full rounded-lg border px-3 py-2 text-left text-[13px] hover:bg-muted/60"
            >
              {t("navbar.download.pdf")}
            </button>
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
              {!puoAprire && <span className="ml-2 text-[11px] text-yellow-600">★ Pro</span>}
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
      </div>
    </div>
  );
};
