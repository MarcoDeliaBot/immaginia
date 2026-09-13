"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "CREA UN NUOVO DESIGN" (idea VistaCreate, Marco 19/7): dialog con i formati
// predefiniti divisi per categoria — Social, Stampa, Web & presentazioni,
// Business — con le dimensioni in px giuste per ogni piattaforma, più il
// FORMATO PERSONALIZZATO con lucchetto proporzioni. Usato dal bottone "Nuovo"
// della dashboard e dal menu File → Nuovo dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { Link2, Link2Off, Loader2, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, TranslationKey } from "@/lib/i18n";
import { FORMATI_SOCIAL } from "@/lib/social-formats";
import { FORMATI_HERO } from "@/features/hero/formati-hero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
// voce 32: i formati e le impostazioni stanno in scaffali loro
import { enNp } from "@/lib/i18n/en-np";
// Voce 288/184 Fase 1 (lettera 372): le conversioni fisiche della CARTA.
import {
  fisicoDaPixel,
  pixelDaFisico,
  UNITA_FISICHE,
  type UnitaFisica,
} from "@/lib/server/misura-fisica";
import { enSettings } from "@/lib/i18n/en-settings";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);
registraDizionarioExtra(enNp);
registraDizionarioExtra(enSettings);

// ⚠️ «all» NON è una sesta categoria: è una VISTA (voce 144-F, Marco 29/8)
// che mostra gli stessi FORMATS in un'unica griglia, senza gruppi, con la
// ricerca per nome. Nessuna copia dei dati: la lista è la stessa, filtrata.
type Cat = "all" | "hero" | "social" | "print" | "web" | "business";

interface Fmt {
  key: TranslationKey;
  w: number;
  h: number;
  cat: Cat;
  // Voce 288/184 Fase 1 (lettera 372): i preset di STAMPA dichiarano la loro
  // densità e la loro unità — l'etichetta mostra la misura fisica vera.
  dpi?: number;
  unita?: "px" | "cm";
}

// ── I FORMATI RAGGRUPPATI PER SOCIAL (29/7, voce 2k — Marco: «deve presentare
// i formati giusti per il social giusto») ──
// Le misure c'erano gia' tutte; erano ammucchiate sotto un unico «Social»,
// quindi per trovare la storia di TikTok bisognava sapere a memoria che e'
// 1080x1920 come quella di Instagram. Raggruppando per destinazione la scelta
// diventa «dove lo pubblico», che e' la domanda che si fa chi pubblica.
//
// La rete si deduce dalla chiave: nessun campo nuovo da tenere allineato a
// mano, e nessuna chiave di traduzione — Instagram e TikTok si chiamano cosi'
// in tutte le lingue.
const RETE: Record<string, string> = {
  ig: "Instagram",
  fb: "Facebook",
  yt: "YouTube",
  x: "X",
  li: "LinkedIn",
  pin: "Pinterest",
  tiktok: "TikTok",
  wa: "WhatsApp",
};
const reteDi = (chiave: string): string => {
  const nome = chiave.replace("np.f.", "");
  for (const [prefisso, rete] of Object.entries(RETE)) {
    if (nome === prefisso || nome.startsWith(prefisso)) return rete;
  }
  return "";
};

// Il bottone di un formato, estratto perche' ora serve in due posti: nei gruppi
// per social e nella griglia semplice delle altre categorie. Duplicarlo
// avrebbe voluto dire due punti da tenere allineati a ogni ritocco.
const FormatoBottone = ({
  f,
  creating,
  onCreate,
  t,
}: {
  f: Fmt;
  creating?: boolean;
  onCreate: (w: number, h: number, unitaMisura?: UnitaFisica, dpi?: number) => void;
  t: (k: Fmt["key"]) => string;
}) => (
  <button
    type="button"
    data-format={f.key}
    disabled={creating}
    onClick={() => onCreate(f.w, f.h, f.unita, f.dpi)}
    className="group flex flex-col items-center gap-2 rounded-xl border p-3 transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-60"
  >
    <div className="flex h-16 items-center justify-center">
      <div
        className="rounded-[4px] border-2 border-border bg-muted transition group-hover:border-primary/70"
        style={{
          aspectRatio: `${f.w} / ${f.h}`,
          ...(f.w >= f.h ? { width: 58 } : { height: 58 }),
        }}
      />
    </div>
    <span className="text-[13px] font-medium leading-tight text-foreground">{t(f.key)}</span>
    {f.unita === "cm" && f.dpi ? (
      // Voce 288/184 Fase 1: la misura FISICA vera, calcolata dal modulo nuovo.
      <span className="text-min tabular-nums text-muted-foreground">
        {etichettaFisica(f)} · {f.dpi} DPI
      </span>
    ) : (
      <span className="text-min tabular-nums text-muted-foreground">
        {f.w} × {f.h} px
      </span>
    )}
  </button>
);

// Voce 288/184 Fase 1: l'etichetta fisica del preset di stampa, calcolata
// dal modulo nuovo («A4 · 21 × 29,7 cm»): i px restano la verità del file,
// la misura in cm è quello che la persona ha scelto.
const etichettaFisica = (f: Fmt): string => {
  const cm = fisicoDaPixel({ larghezza: f.w, altezza: f.h }, f.dpi ?? 300, "cm");
  const numero = (n: number) => n.toFixed(1).replace(".", ",").replace(",0", "");
  return `${numero(cm.larghezza)} × ${numero(cm.altezza)} cm`;
};

const FORMATS: Fmt[] = [
  // ── Hero e banner web (31/7, Marco: «manca il formato HERO») ──
  // Stessa regola dei social: le misure vivono in UN posto solo
  // (`features/hero/formati-hero.ts`) e qui si importano. Ricopiarle avrebbe
  // creato il secondo elenco che il 29/7 è già costato una misura sbagliata.
  ...FORMATI_HERO.map((f) => ({ key: f.key, w: f.w, h: f.h, cat: "hero" as Cat })),
  // ── Social ──
  // UNA SOLA SORGENTE (29/7): le misure vivono in `lib/social-formats.ts`,
  // condivise col menu che si apre da «Post social» sulla Dashboard. Due
  // elenchi delle stesse proporzioni vorrebbero dire aggiornarne uno solo il
  // giorno che Instagram cambia una misura — e una misura sbagliata non da'
  // errore: si scopre a pubblicazione fatta.
  ...FORMATI_SOCIAL.map((f) => ({ ...f, cat: "social" as Cat })),
  // ── Stampa ──
  { key: "np.f.bizcard", w: 1050, h: 600, cat: "print", dpi: 300, unita: "cm" },
  { key: "np.f.flyer", w: 1748, h: 2480, cat: "print", dpi: 300, unita: "cm" },
  { key: "np.f.a4", w: 2480, h: 3508, cat: "print", dpi: 300, unita: "cm" },
  { key: "np.f.poster", w: 2000, h: 2828, cat: "print", dpi: 300, unita: "cm" },
  { key: "np.f.invite", w: 1200, h: 1800, cat: "print", dpi: 300, unita: "cm" },
  { key: "np.f.cert", w: 2000, h: 1414, cat: "print", dpi: 300, unita: "cm" },
  // ── Web & presentazioni ──
  { key: "np.f.pres169", w: 1920, h: 1080, cat: "web" },
  { key: "np.f.pres43", w: 1600, h: 1200, cat: "web" },
  { key: "np.f.blogbanner", w: 1200, h: 600, cat: "web" },
  { key: "np.f.emailheader", w: 1200, h: 400, cat: "web" },
  { key: "np.f.ebook", w: 1600, h: 2560, cat: "web" },
  { key: "np.f.podcast", w: 3000, h: 3000, cat: "web" },
  // ── Business ──
  { key: "np.f.logo", w: 500, h: 500, cat: "business" },
  { key: "np.f.cv", w: 2480, h: 3508, cat: "business", dpi: 300, unita: "cm" },
  { key: "np.f.moodboard", w: 1920, h: 1080, cat: "business" },
  { key: "np.f.mindmap", w: 2000, h: 1500, cat: "business" },
];

const CATS: { k: Cat; label: TranslationKey }[] = [
  // «Hero e banner web» sta PRIMA di Social, e non per gerarchia: chi apre
  // questo dialogo per un articolo cerca la testata, e finora non la trovava.
  { k: "hero", label: "np.cat.hero" },
  { k: "social", label: "np.cat.social" },
  { k: "print", label: "np.cat.print" },
  { k: "web", label: "np.cat.web" },
  { k: "business", label: "np.cat.business" },
];

const MIN_SIDE = 40;
const MAX_SIDE = 5000;

interface NewDesignDialogProps {
  open: boolean;
  creating: boolean;
  onClose: () => void;
  onCreate: (
    width: number,
    height: number,
    unitaMisura?: UnitaFisica,
    dpi?: number,
  ) => void;
}

export const NewDesignDialog = ({
  open,
  creating,
  onClose,
  onCreate,
}: NewDesignDialogProps) => {
  const { t } = useI18n();
  const [cat, setCat] = useState<Cat>("social");
  // 144-F: la ricerca della vista «Tutti» — vive solo in quella vista.
  const [ricerca, setRicerca] = useState("");
  // formato personalizzato
  const [cw, setCw] = useState("1080");
  const [ch, setCh] = useState("1080");
  const [locked, setLocked] = useState(true);
  // Voce 288/184 Fase 1 (lettera 372): l'unità del personalizzato. px è
  // schermo (96); mm/cm/in sono carta (300) — l'eco in px la calcola il
  // modulo delle conversioni fisiche.
  const [unita, setUnita] = useState<UnitaFisica>("px");
  const dpiCustom = unita === "px" ? 96 : 300;
  const pxCustom = useMemo(
    () => pixelDaFisico({ larghezza: Number(cw) || 0, altezza: Number(ch) || 0, unita }, dpiCustom),
    [cw, ch, unita, dpiCustom],
  );
  const ratio = useMemo(() => {
    const w = parseInt(cw, 10);
    const h = parseInt(ch, 10);
    return w > 0 && h > 0 ? w / h : 1;
  }, [cw, ch]);

  if (!open) return null;

  // «all» = tutti i formati, senza eccezioni; nelle altre viste solo i loro.
  const list =
    cat === "all" ? FORMATS : FORMATS.filter((f) => f.cat === cat);
  // La ricerca guarda il NOME nella lingua di chi cerca: la misura in px è
  // già visibile su ogni card, e il nome tradotto è quello che si sa dire.
  const q = ricerca.trim().toLowerCase();
  const risultati =
    cat === "all" && q
      ? list.filter((f) => t(f.key).toLowerCase().includes(q))
      : list;

  const changeW = (v: string) => {
    setCw(v);
    const n = parseInt(v, 10);
    if (locked && n > 0) setCh(String(Math.round(n / ratio)));
  };
  const changeH = (v: string) => {
    setCh(v);
    const n = parseInt(v, 10);
    if (locked && n > 0) setCw(String(Math.round(n * ratio)));
  };

  const clamp = (n: number) => Math.max(MIN_SIDE, Math.min(MAX_SIDE, n));
  const customOk = pxCustom.width >= MIN_SIDE && pxCustom.height >= MIN_SIDE;
  const createCustom = () => {
    const w = clamp(pxCustom.width);
    const h = clamp(pxCustom.height);
    if (w >= MIN_SIDE && h >= MIN_SIDE) {
      onCreate(w, h, unita, dpiCustom);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--sovrapposizione)] p-4">
      <div
        data-testid="newdesign-dialog"
        className="flex max-h-[86vh] w-full max-w-[680px] flex-col rounded-2xl bg-card shadow-2xl"
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <h3 className="text-[18px] font-semibold text-foreground">
            {t("np.title")}
          </h3>
          <button
            type="button"
            aria-label="close"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* tab categorie */}
        <div className="flex flex-wrap gap-1.5 px-5">
          {/* 144-F: «Tutti» sta PRIMA delle categorie — è la vista che non
              chiede di sapere dove si pubblica. */}
          <button
            type="button"
            data-testid="np-cat-all"
            onClick={() => setCat("all")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px] font-medium transition",
              cat === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "text-muted-foreground hover:border-primary/50",
            )}
          >
            {t("np.cat.all")}
          </button>
          {CATS.map((c) => (
            <button
              key={c.k}
              type="button"
              data-testid={`np-cat-${c.k}`}
              onClick={() => setCat(c.k)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[13px] font-medium transition",
                cat === c.k
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:border-primary/50",
              )}
            >
              {t(c.label)}
            </button>
          ))}
        </div>

        {/* griglia formati */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 pt-4">
          {/* 144-F: la vista «Tutti» — una griglia sola, senza categorie né
              raggruppamenti per rete, con la ricerca per nome. */}
          {cat === "all" && (
            <>
              <Input
                type="search"
                data-testid="np-all-search"
                value={ricerca}
                onChange={(e) => setRicerca(e.target.value)}
                placeholder={t("np.all.search")}
                aria-label={t("np.all.search")}
                className="mb-4"
              />
              <div data-testid="np-all-grid" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {risultati.map((f) => (
                  <FormatoBottone
                    key={`${f.key}-${f.w}x${f.h}`}
                    f={f}
                    creating={creating}
                    onCreate={onCreate}
                    t={t}
                  />
                ))}
              </div>
              {risultati.length === 0 && (
                <p data-testid="np-all-vuoto" className="py-6 text-center text-[13px] text-muted-foreground">
                  {t("np.all.vuoto")}
                </p>
              )}
            </>
          )}
          {cat === "social" &&
            [...new Set(list.map((f) => reteDi(f.key)))].filter(Boolean).map((rete) => (
              <section key={rete} className="mb-5">
                <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {rete}
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {list
                    .filter((f) => reteDi(f.key) === rete)
                    .map((f) => (
                      <FormatoBottone key={`${f.key}-${f.w}x${f.h}`} f={f} creating={creating} onCreate={onCreate} t={t} />
                    ))}
                </div>
              </section>
            ))}
          {cat === "hero" && (
            <>
              <p className="mb-3 text-min leading-snug text-muted-foreground">
                {t("np.hero.desc")}
              </p>
              {/* La nota Shopify sta QUI, sopra i formati, e non dentro il
                  bottone: la si deve leggere PRIMA di scegliere, perché
                  riguarda come si compone l'immagine, non cosa si clicca. */}
              <p
                data-testid="np-hero-shopify-note"
                className="mb-4 rounded-lg border border-amber-200 bg-amber-500/10 px-3 py-2 text-[13px] leading-snug text-amber-900"
              >
                {t("np.hero.shopifyNote")}
              </p>
            </>
          )}
          <div className={cat === "social" || cat === "all" ? "hidden" : "grid grid-cols-2 gap-2 sm:grid-cols-3"}>
            {list.map((f) => (
              <button
                key={`${f.key}-${f.w}x${f.h}`}
                type="button"
                data-format={f.key}
                disabled={creating}
                onClick={() => onCreate(f.w, f.h, f.unita, f.dpi)}
                className="group flex flex-col items-center gap-2 rounded-xl border p-3 transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-60"
              >
                <div className="flex h-16 items-center justify-center">
                  <div
                    className="rounded-[4px] border-2 border-border bg-muted transition group-hover:border-primary/70"
                    style={{
                      aspectRatio: `${f.w} / ${f.h}`,
                      ...(f.w >= f.h
                        ? { width: 58 }
                        : { height: 58 }),
                    }}
                  />
                </div>
                <span className="text-[13px] font-medium leading-tight text-foreground">
                  {t(f.key)}
                </span>
                {f.unita === "cm" && f.dpi ? (
                  <span className="text-min tabular-nums text-muted-foreground">
                    {etichettaFisica(f)} · {f.dpi} DPI
                  </span>
                ) : (
                  <span className="text-min tabular-nums text-muted-foreground">
                    {f.w} × {f.h} px
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* formato personalizzato */}
          <div className="mt-5 rounded-xl border p-4">
            <p className="text-[14px] font-semibold text-foreground">
              {t("np.custom")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                data-testid="np-custom-unita"
                aria-label={t("np.unita.label")}
                value={unita}
                onChange={(e) => setUnita(e.target.value as UnitaFisica)}
                className="h-10 rounded-xl border bg-card px-2 text-[14px]"
              >
                {UNITA_FISICHE.map((u) => (
                  <option key={u} value={u}>
                    {t(`np.unita.${u}` as TranslationKey)}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                data-testid="np-custom-w"
                value={cw}
                min={MIN_SIDE}
                max={MAX_SIDE}
                onChange={(e) => changeW(e.target.value)}
                placeholder={t("settings.width")}
                className="w-28 text-[14px]"
              />
              <button
                type="button"
                data-testid="np-custom-lock"
                aria-pressed={locked}
                onClick={() => setLocked((l) => !l)}
                title={t("np.lockRatio")}
                className={cn(
                  "rounded-md border p-2 transition",
                  locked
                    ? "border-primary/60 bg-primary/5 text-marchio-testo"
                    : "text-muted-foreground hover:border-primary/40",
                )}
              >
                {locked ? <Link2 className="size-4" /> : <Link2Off className="size-4" />}
              </button>
              <Input
                type="number"
                data-testid="np-custom-h"
                value={ch}
                min={MIN_SIDE}
                max={MAX_SIDE}
                onChange={(e) => changeH(e.target.value)}
                placeholder={t("settings.height")}
                className="w-28 text-[14px]"
              />
              <span
                data-testid="np-custom-eco"
                className="text-[13px] tabular-nums text-muted-foreground"
              >
                {unita === "px"
                  ? "px"
                  : `≈ ${pxCustom.width} × ${pxCustom.height} px`}
              </span>
              <Button
                type="button"
                data-testid="np-custom-create"
                disabled={!customOk || creating}
                onClick={createCustom}
                className="ml-auto"
              >
                {creating && <Loader2 className="mr-2 size-4 animate-spin" />}
                {t("np.create")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
