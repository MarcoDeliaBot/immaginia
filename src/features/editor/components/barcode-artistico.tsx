"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO DEL BARCODE ARTISTICO (2/8, richiesta di Marco).
//
// Sta in un file suo e non dentro `qr-sidebar.tsx` per un motivo pratico: quel
// pannello ha già due modalità e cinquecento righe, e infilarci dentro galleria,
// caricamento file, dieci cursori e le diagnosi lo avrebbe reso illeggibile.
// Qui c'è **solo l'interfaccia**: ogni calcolo sta in `features/barcode/`, che è
// puro e provato.
//
// ── I CONTROLLI COMPAIONO QUANDO SERVONO ──
// La soglia esiste solo per i raster, i cursori del logo solo col logo, la
// galleria solo con le sagome. Mostrarli sempre, spenti, sarebbe un pannello che
// insegna a ignorare metà di sé stesso.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useRef, useState } from "react";
import { ImageUp, Loader, Trash2 } from "lucide-react";

import { CollapsibleSection } from "@/features/editor/components/collapsible-section";
import { PALETTE } from "@/features/barcode/disegna";
import {
  leggiComeDataUrl,
  leggiComeTesto,
  mascheraDaRaster,
  comprimiMaschera,
} from "@/features/barcode/logo-raster";
import { SAGOME, sagomaPerId, type Sagoma } from "@/features/barcode/sagome";
import { sanificaSvg } from "@/features/barcode/svg-sanifica";
import {
  ALTEZZA_ARTE_MAX,
  ALTEZZA_ARTE_MIN,
  ALTEZZA_ARTE_PREDEFINITA,
  DISTANZA_ARTE_MAX,
  DISTANZA_ARTE_MIN,
  DISTANZA_ARTE_PREDEFINITA,
  CATEGORIE_SAGOMA,
  FORMA_PREDEFINITA,
  LIMITE_FILE_BYTE,
  PRESET_ZONA_PROTETTA,
  type Adattamento,
  type CategoriaSagoma,
  type ConfigBarcode,
  type FormaPersonalizzata,
} from "@/features/barcode/tipi";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

interface Props {
  config: ConfigBarcode;
  onChange: (patch: Partial<ConfigBarcode>) => void;
}

const CHIAVE_CATEGORIA: Record<CategoriaSagoma, TranslationKey> = {
  geometric: "bc.cat.geometric",
  landscape: "bc.cat.landscape",
  nature: "bc.cat.nature",
  animal: "bc.cat.animal",
  object: "bc.cat.object",
  food: "bc.cat.food",
  custom: "bc.kind.logo",
};

/**
 * La miniatura di una sagoma, disegnata dalla sagoma stessa.
 *
 * ⚠️ Per i profili si costruisce il tracciato campionando `altezzaA`: così la
 * miniatura **è** la forma, non un disegno somigliante fatto a parte. Se un
 * giorno un profilo cambiasse, la miniatura cambierebbe con lui.
 */
const Miniatura = ({ sagoma }: { sagoma: Sagoma }) => {
  const d = useMemo(() => {
    if (sagoma.path) return sagoma.path;
    if (!sagoma.altezzaA) return "";
    const punti: string[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const u = i / 40;
      punti.push(`${(u * 100).toFixed(1)} ${(100 - sagoma.altezzaA(u) * 100).toFixed(1)}`);
    }
    return `M0 100 L${punti.join(" L")} L100 100 Z`;
  }, [sagoma]);
  return (
    <svg viewBox="0 0 100 100" className="h-9 w-full" aria-hidden focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  );
};

const Cursore = ({
  etichetta,
  valore,
  min,
  max,
  passo = 1,
  testId,
  onChange,
  formatta,
}: {
  etichetta: string;
  valore: number;
  min: number;
  max: number;
  passo?: number;
  testId: string;
  onChange: (v: number) => void;
  formatta?: (v: number) => string;
}) => (
  <label className="mt-3 block">
    <span className="flex items-baseline justify-between text-min font-medium text-foreground">
      {etichetta}
      <span className="text-[13px] text-muted-foreground">{formatta ? formatta(valore) : valore}</span>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step={passo}
      value={valore}
      data-testid={testId}
      aria-label={etichetta}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 w-full"
    />
  </label>
);

const Interruttore = ({
  etichetta,
  attivo,
  testId,
  onChange,
}: {
  etichetta: string;
  attivo: boolean;
  testId: string;
  onChange: (v: boolean) => void;
}) => (
  <label className="mt-3 flex items-center justify-between gap-2">
    <span className="text-min font-medium text-foreground">{etichetta}</span>
    <button
      type="button"
      role="switch"
      aria-checked={attivo}
      aria-label={etichetta}
      data-testid={testId}
      onClick={() => onChange(!attivo)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition",
        attivo ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-all",
          attivo ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  </label>
);

export const BarcodeArtistico = ({ config, onChange }: Props) => {
  const { t } = useI18n();
  const [categoria, setCategoria] = useState<CategoriaSagoma | "all">("all");
  const [caricando, setCaricando] = useState(false);
  const [erroreFile, setErroreFile] = useState<string | null>(null);
  const [rimossi, setRimossi] = useState<string[]>([]);
  const [sopra, setSopra] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const usaLogo = config.styleId === "custom-logo";
  const forma = config.customShape;
  const sagome = useMemo(
    () => (categoria === "all" ? SAGOME : SAGOME.filter((s) => s.categoria === categoria)),
    [categoria],
  );
  // ⚠️ Servono ai SOMMARI delle sezioni chiuse, e non sono un dettaglio:
  // una sezione che si chiude portandosi via lo stato costringe a riaprirla per
  // ricordarsi che cosa c'era dentro, e a quel punto chiuderla non serviva.
  const sagomaAttiva = config.styleId ? sagomaPerId(config.styleId) : undefined;
  const paletteAttiva = useMemo(
    () => PALETTE.find((p) => p.colori.join() === config.colors.join()),
    [config.colors],
  );

  const aggiornaForma = (patch: Partial<FormaPersonalizzata>) => {
    if (!config.customShape) return;
    onChange({ customShape: { ...config.customShape, ...patch } });
  };

  /**
   * Legge il file scelto e ne ricava una forma persistente.
   *
   * ⚠️ Non esce niente dal computer, e non si tiene un `URL.createObjectURL`:
   * quello smette di funzionare alla riapertura del progetto. Per gli SVG si
   * salva il markup **sanificato**; per i raster la **griglia** già calcolata e
   * ridotta, che pesa qualche kilobyte invece di qualche megabyte.
   */
  const onFile = async (file: File | undefined) => {
    setErroreFile(null);
    setRimossi([]);
    if (!file) return;
    if (file.size > LIMITE_FILE_BYTE) {
      setErroreFile(t("bc.err.fileGrande"));
      return;
    }
    const nome = file.name.toLowerCase();
    const eSvg = file.type === "image/svg+xml" || nome.endsWith(".svg");
    const eRaster =
      /^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/.test(nome);
    if (!eSvg && !eRaster) {
      setErroreFile(t("bc.err.fileTipo"));
      return;
    }
    setCaricando(true);
    try {
      if (eSvg) {
        const testo = await leggiComeTesto(file);
        const esito = sanificaSvg(
          testo,
          (m) => new DOMParser().parseFromString(m, "image/svg+xml"),
          (n) => new XMLSerializer().serializeToString(n),
        );
        if (!esito.ok) {
          setErroreFile(t("bc.err.svgNonValido"));
          return;
        }
        setRimossi(esito.rimossi);
        onChange({
          styleId: "custom-logo",
          category: "custom",
          customShape: {
            ...FORMA_PREDEFINITA,
            assetType: "svg",
            sanitizedSvg: esito.svg,
            originalFileName: file.name,
            mimeType: "image/svg+xml",
          },
        });
      } else {
        const dataUrl = await leggiComeDataUrl(file);
        const esito = await mascheraDaRaster(dataUrl, {
          soglia: FORMA_PREDEFINITA.threshold,
          rimuoviSfondoChiaro: false,
        });
        if (!esito.ok) {
          setErroreFile(t("bc.err.svgNonValido"));
          return;
        }
        onChange({
          styleId: "custom-logo",
          category: "custom",
          customShape: {
            ...FORMA_PREDEFINITA,
            assetType: "png",
            mascheraCompatta: comprimiMaschera(esito.maschera),
            originalFileName: file.name,
            mimeType: file.type || "image/png",
          },
        });
      }
    } finally {
      setCaricando(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="barcode-artistico">
      {/* ── Tipo di forma ── */}
      <section>
        <div className="grid grid-cols-2 gap-2" data-testid="bc-tipo">
          {([
            ["shapes", "bc.kind.shapes"],
            ["logo", "bc.kind.logo"],
          ] as const).map(([id, chiave]) => {
            const attivo = id === "logo" ? usaLogo : !usaLogo;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={attivo}
                data-testid={`bc-tipo-${id}`}
                onClick={() =>
                  id === "logo"
                    ? onChange({
                        styleId: "custom-logo",
                        category: "custom",
                        customShape: config.customShape ?? { ...FORMA_PREDEFINITA },
                      })
                    : onChange({ styleId: config.styleId === "custom-logo" ? "onda" : config.styleId })
                }
                className={cn(
                  "min-h-11 rounded-lg border px-3 text-[14px] font-medium transition",
                  attivo ? "border-primary bg-primary text-primary-foreground" : "text-foreground hover:border-primary/50",
                )}
              >
                {t(chiave)}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Galleria delle sagome ── */}
      {!usaLogo && (
        <CollapsibleSection
          id="bc-sagome"
          testid="bc-sez-sagome"
          title={t("bc.kind.shapes")}
          sommario={sagomaAttiva ? t(sagomaAttiva.labelKey) : undefined}
        >
          <div className="flex flex-wrap gap-1.5" data-testid="bc-categorie">
            {(["all", ...CATEGORIE_SAGOMA.filter((c) => c !== "custom")] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={categoria === c}
                data-testid={`bc-cat-${c}`}
                onClick={() => setCategoria(c)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[13px] font-medium transition",
                  categoria === c
                    ? "border-primary bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:border-primary/50",
                )}
              >
                {t(c === "all" ? "bc.cat.all" : CHIAVE_CATEGORIA[c])}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2" data-testid="bc-galleria">
            {sagome.map((s) => {
              const attiva = config.styleId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={attiva}
                  aria-label={t(s.labelKey)}
                  data-testid={`bc-sagoma-${s.id}`}
                  onClick={() => onChange({ styleId: s.id, category: s.categoria })}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border p-2 transition",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                    attiva
                      ? "border-primary bg-primary/10 text-marchio-testo"
                      : "text-foreground hover:border-primary/50",
                  )}
                >
                  <Miniatura sagoma={s} />
                  {/* Lo stato scelto non è solo un colore: c'è anche il grassetto,
                      perché chi non distingue i colori deve poterlo vedere. */}
                  <span className={cn("text-min leading-4", attiva && "font-bold")}>
                    {t(s.labelKey)}
                  </span>
                </button>
              );
            })}
          </div>
        </CollapsibleSection>
      )}

      {/* ── Logo personalizzato ── */}
      {usaLogo && (
        <section className="rounded-xl border p-3">
          <p className="text-[13px] leading-5 text-muted-foreground">{t("bc.logoNote")}</p>
          <input
            ref={fileRef}
            type="file"
            accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp"
            className="hidden"
            data-testid="bc-logo-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void onFile(f);
            }}
          />
          {/* ── Trascinare il file è il gesto che la gente prova per primo ──
              Il pulsante resta, perché il trascinamento non è raggiungibile da
              tastiera e non esiste sul telefono: è una scorciatoia in più, mai
              l'unica strada. `onDragOver` deve chiamare `preventDefault`,
              altrimenti il browser apre il file al posto nostro e l'editor
              sparisce con dentro il lavoro non salvato. */}
          <div
            data-testid="bc-logo-area"
            onDragOver={(e) => {
              e.preventDefault();
              setSopra(true);
            }}
            onDragLeave={() => setSopra(false)}
            onDrop={(e) => {
              e.preventDefault();
              setSopra(false);
              void onFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "mt-2 rounded-lg border-2 border-dashed p-2 transition",
              sopra ? "border-slate-900 bg-muted" : "border-transparent",
            )}
          >
            <button
              type="button"
              data-testid="bc-logo-carica"
              onClick={() => fileRef.current?.click()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-3 py-2.5 text-[14px] font-medium text-background"
            >
              {caricando ? <Loader className="size-4 animate-spin" aria-hidden /> : <ImageUp className="size-4" aria-hidden />}
              {forma?.originalFileName ? t("bc.logoReplace") : t("bc.logoUpload")}
            </button>
            <p className="mt-1 text-center text-[13px] leading-5 text-muted-foreground">
              {t("bc.logoDrop")}
            </p>
          </div>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("bc.logoHint")}</p>

          {erroreFile && (
            <p data-testid="bc-logo-errore" role="alert" className="mt-2 text-min leading-6 text-rose-600">
              {erroreFile}
            </p>
          )}
          {rimossi.length > 0 && (
            <p data-testid="bc-logo-rimossi" className="mt-2 text-[13px] leading-5 text-amber-700">
              {t("bc.svgRemoved", { elenco: rimossi.join(", ") })}
            </p>
          )}

          {forma?.originalFileName && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2">
              <span className="truncate text-min text-foreground" data-testid="bc-logo-nome">
                {forma.originalFileName}
              </span>
              <button
                type="button"
                aria-label={t("bc.logoRemove")}
                data-testid="bc-logo-rimuovi"
                onClick={() => onChange({ styleId: "onda", category: "geometric", customShape: undefined })}
                className="shrink-0 rounded-md border p-1.5 text-muted-foreground transition hover:border-rose-400 hover:text-rose-600"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          )}

          {forma && (
            <CollapsibleSection
              id="bc-logo-regolazioni"
              testid="bc-sez-logo-regolazioni"
              title={t("bc.applyMode")}
              defaultOpen={false}
              sommario={`${Math.round(forma.scale * 100)}% · ${t(
                `bc.fit.${forma.fit}` as TranslationKey,
              )}`}
              className="mt-4"
            >
              <h4 className="text-[14px] font-semibold text-foreground">{t("bc.applyMode")}</h4>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["silhouette", "bc.apply.silhouette"],
                  ["top-profile", "bc.apply.topProfile"],
                ] as const).map(([id, chiave]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={forma.applicationMode === id}
                    data-testid={`bc-apply-${id}`}
                    onClick={() => aggiornaForma({ applicationMode: id })}
                    className={cn(
                      "min-h-10 rounded-lg border px-2 text-[13px] font-medium transition",
                      forma.applicationMode === id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "text-foreground hover:border-primary/50",
                    )}
                  >
                    {t(chiave)}
                  </button>
                ))}
              </div>

              <h4 className="pt-2 text-[14px] font-semibold text-foreground">{t("bc.fit")}</h4>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ["contain", "bc.fit.contain"],
                  ["cover", "bc.fit.cover"],
                  ["stretch", "bc.fit.stretch"],
                ] as const).map(([id, chiave]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={forma.fit === id}
                    data-testid={`bc-fit-${id}`}
                    onClick={() => aggiornaForma({ fit: id as Adattamento })}
                    className={cn(
                      "min-h-10 rounded-lg border px-2 text-[13px] font-medium transition",
                      forma.fit === id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "text-foreground hover:border-primary/50",
                    )}
                  >
                    {t(chiave)}
                  </button>
                ))}
              </div>

              <Cursore
                etichetta={t("bc.scale")}
                valore={Math.round(forma.scale * 100)}
                min={20}
                max={200}
                testId="bc-scala"
                formatta={(v) => `${v}%`}
                onChange={(v) => aggiornaForma({ scale: v / 100 })}
              />
              <Cursore
                etichetta={t("bc.offsetX")}
                valore={Math.round(forma.offsetX * 100)}
                min={-100}
                max={100}
                testId="bc-offx"
                onChange={(v) => aggiornaForma({ offsetX: v / 100 })}
              />
              <Cursore
                etichetta={t("bc.offsetY")}
                valore={Math.round(forma.offsetY * 100)}
                min={-100}
                max={100}
                testId="bc-offy"
                onChange={(v) => aggiornaForma({ offsetY: v / 100 })}
              />
              <Cursore
                etichetta={t("bc.padding")}
                valore={Math.round(forma.padding * 100)}
                min={0}
                max={40}
                testId="bc-padding"
                formatta={(v) => `${v}%`}
                onChange={(v) => aggiornaForma({ padding: v / 100 })}
              />
              <Interruttore
                etichetta={t("bc.keepRatio")}
                attivo={forma.preserveAspectRatio}
                testId="bc-proporzioni"
                onChange={(v) => aggiornaForma({ preserveAspectRatio: v })}
              />
              <Interruttore
                etichetta={t("bc.invert")}
                attivo={forma.invert}
                testId="bc-inverti"
                onChange={(v) => aggiornaForma({ invert: v })}
              />
              {/* La soglia riguarda solo i raster: su un SVG non c'è nessuna
                  luminosità da tagliare. */}
              {forma.assetType === "png" && (
                <>
                  <Cursore
                    etichetta={t("bc.threshold")}
                    valore={forma.threshold}
                    min={0}
                    max={255}
                    testId="bc-soglia"
                    onChange={(v) => aggiornaForma({ threshold: v })}
                  />
                  <Interruttore
                    etichetta={t("bc.removeLight")}
                    attivo={Boolean(forma.removeLightBackground)}
                    testId="bc-sfondo-chiaro"
                    onChange={(v) => aggiornaForma({ removeLightBackground: v })}
                  />
                </>
              )}
            </CollapsibleSection>
          )}
        </section>
      )}

      {/* ── ⚠️ ALTEZZA DEL DISEGNO — è la voce che rende la funzione utile ──
          Sta aperta, e in cima alle regolazioni, perché è quella che decide se
          la sagoma si vede o no. Con l'area del disegno spremuta dentro le
          barre — come era fino al 3/8 — un gatto e un cuore producevano lo
          stesso identico barcode. */}
      <CollapsibleSection
        id="bc-altezza"
        testid="bc-sez-altezza"
        title={t("bc.artHeight")}
        sommario={`${(config.artHeight ?? ALTEZZA_ARTE_PREDEFINITA).toFixed(1)}×`}
      >
        <Cursore
          etichetta={t("bc.artHeight")}
          valore={Math.round((config.artHeight ?? ALTEZZA_ARTE_PREDEFINITA) * 10)}
          min={ALTEZZA_ARTE_MIN * 10}
          max={ALTEZZA_ARTE_MAX * 10}
          passo={5}
          testId="bc-altezza-arte"
          formatta={(v) => `${(v / 10).toFixed(1)}×`}
          onChange={(v) => onChange({ artHeight: v / 10 })}
        />
        <p className="text-[13px] leading-5 text-muted-foreground">{t("bc.artHeightNote")}</p>
        {/* ⚠️ LA DISTANZA STA QUI, accanto all'altezza, e non fra le
            «Regolazioni del logo»: sono le due misure che decidono come sta il
            disegno sopra il codice, e separarle vorrebbe dire cercarle in due
            posti per fare una cosa sola. A zero il disegno tocca la striscia. */}
        <Cursore
          etichetta={t("bc.artGap")}
          valore={Math.round((config.artGap ?? DISTANZA_ARTE_PREDEFINITA) * 100)}
          min={DISTANZA_ARTE_MIN * 100}
          max={DISTANZA_ARTE_MAX * 100}
          passo={5}
          testId="bc-distanza-arte"
          formatta={(v) => (v === 0 ? t("bc.artGapZero") : `${(v / 100).toFixed(2)}×`)}
          onChange={(v) => onChange({ artGap: v / 100 })}
        />
      </CollapsibleSection>

      {/* ── Intensità ── */}
      <CollapsibleSection
        id="bc-intensita"
        testid="bc-sez-intensita"
        title={t("bc.intensity")}
        defaultOpen={false}
        sommario={`${config.intensity}%`}
      >
        <Cursore
          etichetta={t("bc.intensity")}
          valore={config.intensity}
          min={0}
          max={100}
          testId="bc-intensita"
          formatta={(v) => `${v}%`}
          onChange={(v) => onChange({ intensity: v })}
        />
      </CollapsibleSection>

      {/* ── Area protetta ── */}
      <CollapsibleSection
        id="bc-zona"
        testid="bc-sez-zona"
        title={t("bc.protectedZone")}
        defaultOpen={false}
        sommario={`${Math.round(config.protectedZoneRatio * 100)}%`}
      >
        <div className="grid grid-cols-3 gap-2" data-testid="bc-zona">
          {PRESET_ZONA_PROTETTA.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={Math.abs(config.protectedZoneRatio - p.ratio) < 0.001}
              data-testid={`bc-zona-${p.id}`}
              onClick={() => onChange({ protectedZoneRatio: p.ratio })}
              className={cn(
                "min-h-10 rounded-lg border px-2 text-[13px] font-medium transition",
                Math.abs(config.protectedZoneRatio - p.ratio) < 0.001
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-foreground hover:border-primary/50",
              )}
            >
              {t(`bc.zone.${p.id}` as TranslationKey)}
              <span className="ml-1 opacity-70">{Math.round(p.ratio * 100)}%</span>
            </button>
          ))}
        </div>
        <p className="text-[13px] leading-5 text-muted-foreground">{t("bc.zoneNote")}</p>
        <p className="text-[13px] leading-5 text-muted-foreground">{t("bc.printNote")}</p>
      </CollapsibleSection>

      {/* ── Colori e sfondo ── */}
      <CollapsibleSection
        id="bc-colori"
        testid="bc-sez-colori"
        title={t("bc.colors")}
        defaultOpen={false}
        sommario={paletteAttiva ? t(paletteAttiva.labelKey) : undefined}
      >
        <div className="grid grid-cols-3 gap-2" data-testid="bc-palette">
          {PALETTE.map((p) => {
            const attiva = p.colori.join() === config.colors.join();
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={attiva}
                aria-label={t(p.labelKey)}
                data-testid={`bc-pal-${p.id}`}
                onClick={() => onChange({ colors: [...p.colori] })}
                className={cn(
                  "rounded-lg border p-1.5 transition",
                  attiva ? "border-primary ring-2 ring-primary/30" : "hover:border-primary/50",
                )}
              >
                <span className="flex h-4 overflow-hidden rounded">
                  {p.colori.map((c) => (
                    <span key={c} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </span>
                <span className="mt-1 block truncate text-[12px] leading-4 text-muted-foreground">
                  {t(p.labelKey)}
                </span>
              </button>
            );
          })}
        </div>

        <h4 className="pt-2 text-[14px] font-semibold text-foreground">{t("bc.background")}</h4>
        <div className="grid grid-cols-2 gap-2" data-testid="bc-sfondo">
          {([
            ["#ffffff", "bc.bgWhite"],
            [null, "bc.bgTransparent"],
          ] as const).map(([valore, chiave]) => (
            <button
              key={chiave}
              type="button"
              aria-pressed={config.backgroundColor === valore}
              data-testid={`bc-bg-${valore ? "bianco" : "trasparente"}`}
              onClick={() => onChange({ backgroundColor: valore })}
              className={cn(
                "min-h-10 rounded-lg border px-2 text-[13px] font-medium transition",
                config.backgroundColor === valore
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-foreground hover:border-primary/50",
              )}
            >
              {t(chiave)}
            </button>
          ))}
        </div>
      </CollapsibleSection>
    </div>
  );
};

export const sagomaIniziale = (): string => sagomaPerId("onda")?.id ?? SAGOME[0].id;
