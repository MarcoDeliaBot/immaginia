"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT — la pagina (28/7, blocco 1c).
//
// Marco ha chiesto questa voce di menu tre volte. Le prime due ho risposto di
// no e l'ho lasciata spenta con l'etichetta «PRESTO», perché una voce che porta
// a una pagina vuota insegna a diffidare di tutto il menu. Questa è la pagina
// che rende quella voce accendibile.
//
// ── L'ORDINE DEI CAMPI NON È CASUALE ──
// Colori per primi. Non il nome, non il logo: **i colori sono la cosa che si
// ricerca ogni volta** — «che rosso avevo usato?» è la domanda che fa perdere
// dieci minuti a ogni volantino. Il resto viene dopo, e la barra di completezza
// dice cosa manca invece di lasciare indovinare.
//
// ── PERCHÉ SI SALVA A MANO E NON DA SOLO ──
// Il salvataggio automatico è comodo su un disegno, dove ogni gesto è
// reversibile con Ctrl+Z. Qui no: togliere un colore per sbaglio e vederlo
// sparire ovunque, senza un momento in cui dire «no, aspetta», sarebbe peggio
// di un pulsante in più. Il pulsante dice anche quando NON c'è niente da
// salvare, così non si preme a vuoto.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Palette, Plus, Trash2, Upload, X } from "lucide-react";
import {
  leggiCodaOffline,
  leggiFileTema,
  mettiInCodaOffline,
  riconciliaKitOffline,
  serializzaFileTema,
  svuotaCodaOffline,
} from "@/features/brand/tema-file";
import { toast } from "sonner";

import { UploadButton, indirizzoDelFile } from "@/lib/uploadthing";
import { useI18n } from "@/lib/i18n";
import { fonts } from "@/features/editor/catalogs/fonts";
import {
  MAX_COLORI,
  completezza,
  kitVuoto,
  normalizzaColore,
  puoAggiungere,
  type BrandKit,
} from "@/features/brand/brand-kit";
import {
  useBrandKit,
  useBrandKitList,
  useSaveBrandKit,
} from "@/features/brand/api/use-brand-kit";
import { CHIAVE_BRAND_KIT } from "@/features/brand/api/brand-query";
import { useMaxBrandKit } from "@/features/brand/api/use-brand-kit";
import { cn } from "@/lib/utils";
import { ThumbImg } from "../thumb-img";
import { enBrandKit } from "@/lib/i18n/en-brandkit";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le 33 stringhe del Brand Kit sono uscite da `en.ts` l'8/8 (voce 32): quel
// dizionario lo scarica OGNI pagina, e questa superficie l'editor non la mostra
// mai. Chi le usa le registra — senza, al posto del testo comparirebbe la
// chiave grezza. Sincrono di proposito: un caricamento pigro le farebbe
// lampeggiare.
registraDizionarioExtra(enBrandKit);

// ── PIÙ DI UN BRAND (30/7) ──
// Chi lavora su marchi diversi ne vuole uno per cliente. Il selettore sta in
// cima e NON compare quando il kit è uno solo: chi ha un brand solo non deve
// imparare un concetto che non gli serve — è la stessa regola per cui il menu
// dei livelli chiama «Soggetto» l'oggetto quando è uno.
const cambia = async (url: string, metodo = "POST") => {
  const r = await fetch(url, { method: metodo });
  return r.ok;
};

export const BrandKitClient = () => {
  const { t } = useI18n();
  const { data, isLoading } = useBrandKit();
  const { data: elenco } = useBrandKitList();
  const { data: maxKit } = useMaxBrandKit();
  const salva = useSaveBrandKit();
  const queryClient = useQueryClient();
  const [inCorso, setInCorso] = useState(false);

  const [bozza, setBozza] = useState<BrandKit | null>(null);
  const [nuovoColore, setNuovoColore] = useState("");

  // La bozza nasce dal kit salvato e poi vive da sola: senza questa copia,
  // ogni riscrittura della cache cancellerebbe quello che si sta scrivendo.
  useEffect(() => {
    if (data && !bozza) setBozza(data);
  }, [data, bozza]);

  // ── RICONCILIAZIONE OFFLINE (voce 126): al montaggio e al ritorno della
  // rete, il kit in coda si carica sull'account — vince la modifica locale;
  // se l'account ha già lo stesso tema, niente scritture a vuoto (regola di
  // tema-file.ts, stessa forma di tema/conto.ts).
  useEffect(() => {
    const riconcilii = async () => {
      const inCoda = leggiCodaOffline();
      if (!inCoda) return;
      const decisione = riconciliaKitOffline(inCoda, data ?? null);
      if (decisione.tipo !== "carica") {
        svuotaCodaOffline();
        return;
      }
      try {
        const risposta = await fetch("/api/brand", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(decisione.kit),
        });
        if (!risposta.ok) return;
        svuotaCodaOffline();
        toast.success(t("brand.tema.offlineOk"), { duration: 8000 });
        void queryClient.invalidateQueries({ queryKey: CHIAVE_BRAND_KIT });
      } catch {
        /* ancora offline: la coda resta, si riproverà al prossimo giro */
      }
    };
    void riconcilii();
    window.addEventListener("online", riconcilii);
    return () => window.removeEventListener("online", riconcilii);
  }, [data, queryClient, t]);

  const kit = bozza ?? data ?? null;
  const modificato = useMemo(
    () => !!kit && !!data && JSON.stringify(kit) !== JSON.stringify(data),
    [kit, data],
  );

  if (isLoading || !kit) {
    return (
      <div
        data-testid="brand-skeleton"
        className="mx-auto max-w-[1000px] animate-pulse space-y-4"
      >
        <div className="h-8 w-64 rounded bg-muted" />
        <div className="h-44 rounded-2xl bg-muted" />
        <div className="h-44 rounded-2xl bg-muted" />
      </div>
    );
  }

  const aggiorna = (patch: Partial<BrandKit>) =>
    setBozza({ ...(kit as BrandKit), ...patch });

  const aggiungiColore = () => {
    const colore = normalizzaColore(nuovoColore);
    if (!colore) {
      toast.error(t("brand.colorInvalid"));
      return;
    }
    if (kit.colori.includes(colore)) {
      toast.info(t("brand.colorDuplicate"));
      return;
    }
    if (kit.colori.length >= MAX_COLORI) {
      toast.info(t("brand.colorsFull"));
      return;
    }
    aggiorna({ colori: [...kit.colori, colore] });
    setNuovoColore("");
  };

  const salvaKit = () => {
    salva.mutate(kit, {
      onSuccess: (salvato) => {
        setBozza(salvato);
        // una scrittura riuscita svuota la coda offline: è lo stesso kit
        svuotaCodaOffline();
        toast.success(t("brand.saved"));
      },
      // VOCE 126: se la rete non passa, il kit resta sul dispositivo e torna
      // online da solo. La regola è quella del motore (tema-file.ts):
      // l'ultima modifica vince, e non crea doppioni — è lo stesso kit.
      onError: () => {
        mettiInCodaOffline(kit);
        toast.warning(t("brand.tema.offlineCoda"), { duration: 8000 });
      },
    });
  };

  // ── ESPORTA (voce 126): versione in testa, data di export, kit ──
  const scaricaTema = () => {
    const blob = new Blob([serializzaFileTema(kit)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const tavola = document.createElement("a");
    tavola.href = url;
    tavola.download = `tema-${(kit.nome || "brand").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand"}.json`;
    tavola.click();
    URL.revokeObjectURL(url);
  };

  // ── IMPORTA (voce 126): lettura onesta o rifiuta ──
  const importaTema = async (file: File) => {
    let grezzo: unknown = null;
    try {
      grezzo = JSON.parse(await file.text());
    } catch {
      toast.error(t("brand.tema.formato"), { duration: 8000 });
      return;
    }
    const esito = leggiFileTema(grezzo);
    if (!esito.ok) {
      const motivi: Record<string, string> = {
        formato: t("brand.tema.formato"),
        versione: t("brand.tema.versione"),
        vuoto: t("brand.tema.vuoto"),
      };
      toast.error(motivi[esito.motivo] ?? t("brand.tema.formato"), { duration: 8000 });
      return;
    }
    salva.mutate(esito.kit, {
      onSuccess: () => {
        setBozza(esito.kit);
        toast.success(
          esito.esportatoIl
            ? t("brand.tema.importataCon", { data: esito.esportatoIl.slice(0, 10) })
            : t("brand.tema.importataOk"),
          { duration: 8000 },
        );
      },
      onError: () => {
        mettiInCodaOffline(esito.kit);
        toast.warning(t("brand.tema.offlineCoda"), { duration: 8000 });
      },
    });
  };



  const percentuale = completezza(kit);

  return (
    <div data-testid="brand-kit" className="mx-auto max-w-[1000px] space-y-6 pb-10">
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/15 text-marchio-testo">
            <Palette className="size-5" />
          </span>
          <h1 className="text-[26px] font-bold leading-tight text-foreground">
            {t("brand.title")}
          </h1>
          <span
            data-testid="brand-completeness"
            className="rounded-full bg-muted px-3 py-1 text-[13px] font-semibold text-muted-foreground"
          >
            {t("brand.completeness", { n: String(percentuale) })}
          </span>
        </div>
        <p className="max-w-2xl text-[15px] leading-7 text-muted-foreground">
          {t("brand.subtitle")}
        </p>
      </header>

      {/* Il selettore compare da DUE kit in su, più il pulsante per crearne uno.
          Con un brand solo la pagina resta identica a com'era. */}
      <div data-testid="brand-switcher" className="flex flex-wrap items-center gap-2">
        {(elenco ?? []).length > 1 &&
          (elenco ?? []).map((k) => (
            <button
              key={k.id}
              type="button"
              data-testid={`brand-tab-${k.id}`}
              data-attivo={k.attivo ? "1" : "0"}
              disabled={inCorso}
              onClick={async () => {
                setInCorso(true);
                const fatto = await cambia(`/api/brand/attivo/${k.id}`);
                setInCorso(false);
                if (!fatto) return toast.error(t("brand.saveError"));
                // La bozza si azzera: altrimenti il modulo continuerebbe a
                // mostrare i campi del brand precedente sopra i dati del nuovo.
                setBozza(null);
                void queryClient.invalidateQueries({ queryKey: CHIAVE_BRAND_KIT });
              }}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-medium transition",
                k.attivo
                  ? "border-violet-300 bg-primary/10 text-marchio-testo"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              <span
                className="size-3 rounded-full border"
                style={{ background: k.colori?.[0] ?? "#e2e8f0" }}
              />
              {k.nome || t("brand.untitled")}
            </button>
          ))}
        {puoAggiungere((elenco ?? []).length, maxKit ?? 1) && (
          <button
            type="button"
            data-testid="brand-new"
            disabled={inCorso}
            onClick={async () => {
              setInCorso(true);
              const fatto = await cambia("/api/brand/nuovo");
              setInCorso(false);
              if (!fatto) return toast.error(t("brand.saveError"));
              setBozza(null);
              void queryClient.invalidateQueries({ queryKey: CHIAVE_BRAND_KIT });
            }}
            className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-[14px] font-medium text-muted-foreground transition hover:bg-muted"
          >
            <Plus className="size-4" /> {t("brand.addKit")}
          </button>
        )}
      </div>

      {/* VOCE 126 — il tema viaggia: esporta come file, importa con lettura
          onesta (formato/versione/vuoto), e se la rete manca il kit resta in
          coda sul dispositivo. La regola è scritta accanto ai bottoni. */}
      <div data-testid="brand-tema-azioni" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="brand-esporta-tema"
          onClick={scaricaTema}
          className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[14px] font-medium text-foreground transition hover:bg-muted"
        >
          <Download className="size-4" /> {t("brand.tema.esporta")}
        </button>
        <label
          data-testid="brand-importa-tema"
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-[14px] font-medium text-muted-foreground transition hover:bg-muted"
        >
          <Upload className="size-4" /> {t("brand.tema.importa")}
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importaTema(file);
              event.target.value = "";
            }}
          />
        </label>
        <span className="text-[13px] text-muted-foreground">{t("brand.tema.regola")}</span>
      </div>

      {/* L'invito iniziale: chi arriva a kit vuoto non deve dedurre da dove si
          comincia. Sparisce al primo dato inserito. */}
      {kitVuoto(kit) && (
        <div
          data-testid="brand-empty"
          className="rounded-2xl border border-violet-200 bg-primary/5 p-5"
        >
          <h2 className="text-[17px] font-bold text-foreground">
            {t("brand.empty.title")}
          </h2>
          <p className="mt-1 text-[14px] text-muted-foreground">{t("brand.empty.body")}</p>
        </div>
      )}

      {/* ── COLORI ─────────────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[18px] font-bold text-foreground">{t("brand.colors")}</h2>
        <p className="mt-1 text-min text-muted-foreground">
          {t("brand.colorsHint", { n: String(MAX_COLORI) })}
        </p>

        <div data-testid="brand-colors" className="mt-4 flex flex-wrap gap-2.5">
          {kit.colori.map((colore) => (
            <div
              key={colore}
              data-brand-color={colore}
              className="group relative flex items-center gap-2 rounded-xl border border-border py-1.5 pl-1.5 pr-2"
            >
              <span
                className="size-8 rounded-lg border border-black/10"
                style={{ background: colore }}
              />
              <code className="text-[13px] tabular-nums text-foreground">{colore}</code>
              <button
                type="button"
                aria-label={t("brand.colorRemove", { c: colore })}
                title={t("brand.colorRemove", { c: colore })}
                onClick={() =>
                  aggiorna({ colori: kit.colori.filter((c) => c !== colore) })
                }
                className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {/* Due modi di dare un colore, perché le persone ne usano due: il
              selettore di sistema per sceglierlo a occhio, il campo di testo
              per incollare un codice che si ha già scritto da qualche parte. */}
          <input
            type="color"
            aria-label={t("brand.colorAdd")}
            data-testid="brand-color-picker"
            value={normalizzaColore(nuovoColore) ?? "#7c3aed"}
            onChange={(e) => setNuovoColore(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-card p-1"
          />
          <input
            type="text"
            data-testid="brand-color-input"
            value={nuovoColore}
            onChange={(e) => setNuovoColore(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                aggiungiColore();
              }
            }}
            placeholder="#7c3aed"
            className="h-10 w-40 rounded-lg border border-border px-3 text-[14px] outline-none focus:border-violet-400"
          />
          <button
            type="button"
            data-testid="brand-color-add"
            onClick={aggiungiColore}
            disabled={kit.colori.length >= MAX_COLORI}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-[14px] font-semibold text-background transition hover:bg-foreground disabled:opacity-50"
          >
            <Plus className="size-4" />
            {t("brand.colorAdd")}
          </button>
        </div>
      </section>

      {/* ── LOGO + NOME ────────────────────────────────────────────────────── */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[18px] font-bold text-foreground">{t("brand.logo")}</h2>
          <p className="mt-1 text-min text-muted-foreground">{t("brand.logoHint")}</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-[#f5f6fa]">
              {kit.logoUrl ? (
                <ThumbImg
                  src={kit.logoUrl}
                  alt={kit.nome || t("brand.logo")}
                  className="max-h-[86%] max-w-[86%] object-contain"
                />
              ) : (
                <Palette className="size-6 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <UploadButton
                appearance={{ button: "text-sm font-medium", allowedContent: "hidden" }}
                content={{ button: t("brand.logo") }}
                endpoint="imageUploader"
                onClientUploadComplete={(res) => {
                  const url = indirizzoDelFile(res?.[0]);
                  if (url) aggiorna({ logoUrl: url });
                }}
              />
              {kit.logoUrl && (
                <button
                  type="button"
                  data-testid="brand-logo-remove"
                  onClick={() => aggiorna({ logoUrl: null })}
                  className="flex items-center gap-1.5 text-min font-medium text-muted-foreground transition hover:text-foreground"
                >
                  <Trash2 className="size-4" />
                  {t("brand.logoRemove")}
                </button>
              )}
            </div>
          </div>

          <label className="mt-5 block text-min font-semibold text-foreground">
            {t("brand.name")}
            <input
              type="text"
              data-testid="brand-name"
              value={kit.nome}
              onChange={(e) => aggiorna({ nome: e.target.value })}
              placeholder={t("brand.namePlaceholder")}
              className="mt-1.5 h-10 w-full rounded-lg border border-border px-3 text-[14px] font-normal outline-none focus:border-violet-400"
            />
          </label>
        </div>

        {/* ── CARATTERI ───────────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[18px] font-bold text-foreground">{t("brand.fonts")}</h2>
          <div className="mt-4 space-y-4">
            {(
              [
                ["fontTitoli", "brand.fontHeading", "brand-font-heading"],
                ["fontTesto", "brand.fontBody", "brand-font-body"],
              ] as const
            ).map(([campo, etichetta, testId]) => (
              <label key={campo} className="block text-min font-semibold text-foreground">
                {t(etichetta)}
                <select
                  data-testid={testId}
                  value={kit[campo] ?? ""}
                  onChange={(e) => aggiorna({ [campo]: e.target.value || null })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-card px-2.5 text-[14px] font-normal outline-none focus:border-violet-400"
                  style={kit[campo] ? { fontFamily: kit[campo] as string } : undefined}
                >
                  <option value="">{t("brand.fontNone")}</option>
                  {fonts.map((f) => (
                    <option key={f} value={f} style={{ fontFamily: f }}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTATTI ───────────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[18px] font-bold text-foreground">{t("brand.contacts")}</h2>
        <p className="mt-1 text-min text-muted-foreground">{t("brand.contactsHint")}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {(
            [
              ["email", "brand.email", "brand-email", "email"],
              ["telefono", "brand.phone", "brand-phone", "tel"],
              ["sito", "brand.site", "brand-site", "text"],
            ] as const
          ).map(([campo, etichetta, testId, tipo]) => (
            <label key={campo} className="block text-min font-semibold text-foreground">
              {t(etichetta)}
              <input
                type={tipo}
                data-testid={testId}
                value={(kit[campo] as string | null) ?? ""}
                onChange={(e) => aggiorna({ [campo]: e.target.value || null })}
                className="mt-1.5 h-10 w-full rounded-lg border border-border px-3 text-[14px] font-normal outline-none focus:border-violet-400"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Sticky: con cinque riquadri, il pulsante in fondo alla pagina si perde
          — e un salvataggio che non si vede è un salvataggio che non si fa. */}
      <div className="sticky bottom-0 flex justify-end border-t border-border bg-card/95 py-3 backdrop-blur">
        <button
          type="button"
          data-testid="brand-save"
          onClick={salvaKit}
          disabled={salva.isPending || !modificato}
          className="flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition hover:brightness-90 disabled:opacity-50"
        >
          {salva.isPending && <Loader2 className="size-4 animate-spin" />}
          {t("brand.save")}
        </button>
      </div>
    </div>
  );
};
