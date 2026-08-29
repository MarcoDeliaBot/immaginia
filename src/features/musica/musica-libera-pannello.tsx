"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CERCA MUSICA LIBERA» — accanto a «carica un file» e «generala con l'AI»
// (voce 238, 29/8).
//
// ── LO STESSO OGGETTO, LA STESSA STRADA ──
// Come la GeneraMusica: il brano scelto diventa un **File** consegnato a
// `onBrano`, indistinguibile da un caricamento — quindi la traccia della voce
// 160, la timeline e l'export che la mischia funzionano senza saperne niente.
// La differenza sta nel bagaglio che viaggia insieme: **crediti e licenza**,
// perché CC-BY si usa liberamente CITANDO, e la citazione non può fermarsi al
// pannello — va col documento e con l'export.
//
// ── LE DUE METÀ DEL GESTO ──
// Ascolto: la <audio> punta DIRETTO alla CDN della sorgente (la CSP del sito
// ammette `media-src https:`), niente byte che passano da noi. Inserimento:
// i byte passano dal proxy `/api/musica-libera/scarica`, firmato — così il
// download non dipende dal CORS di decine di sorgenti diverse.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Music } from "lucide-react";

import {
  durataLeggibile,
  nomeFileSicuro,
  type BranoLibero,
} from "@/features/musica/musica-libera";
import { useI18n } from "@/lib/i18n";

interface Props {
  /** Riceve il brano come file, esattamente come se fosse stato caricato —
   *  con la ricevuta della licenza da mettere nel documento. */
  onBrano: (file: File, meta: { crediti: string; licenza: string }) => void;
}

interface RispostaRicerca {
  data?: { brani?: BranoLibero[] };
  error?: string;
}

export const MusicaLibera = ({ onBrano }: Props) => {
  const { t } = useI18n();
  const [cerca, setCerca] = useState("");
  const [brani, setBrani] = useState<BranoLibero[]>([]);
  const [pagina, setPagina] = useState(1);
  const [haCercato, setHaCercato] = useState(false);
  const [occupata, setOccupata] = useState(false);
  const [scarico, setScarico] = useState<string | null>(null);
  const [errore, setErrore] = useState<string | null>(null);

  const cerca2 = async (prossima: number) => {
    const q = cerca.trim();
    if (!q || occupata) return;
    setOccupata(true);
    setErrore(null);
    try {
      const r = await fetch(
        `/api/musica-libera/ricerca?q=${encodeURIComponent(q)}&pagina=${prossima}`,
      );
      const b = (await r.json().catch(() => null)) as RispostaRicerca | null;
      if (!r.ok) {
        setErrore(
          b?.error === "limite-openverse" || b?.error === "rate-limit"
            ? t("video.musicaLiberaLimite")
            : t("video.musicaLiberaErrore"),
        );
        return;
      }
      const trovati = b?.data?.brani ?? [];
      setBrani((prev) => (prossima > 1 ? [...prev, ...trovati] : trovati));
      setPagina(prossima);
      setHaCercato(true);
    } catch {
      setErrore(t("video.musicaLiberaErrore"));
    } finally {
      setOccupata(false);
    }
  };

  // ⚠️ RICERCA LIVE CON DEBOUNCE 300 ms (spec di Marco, voce 238): ogni pausa
  // della digitazione parte la ricerca da capo. La pulizia del timer al cambio
  // di `cerca` è la guardia: scatta solo l'ultimo timer, mai quello vecchio.
  useEffect(() => {
    const q = cerca.trim();
    if (!q) return;
    const t = setTimeout(() => void cerca2(1), 300);
    return () => clearTimeout(t);
    // cerca2 cambia identità a ogni render di proposito: conta solo `cerca`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cerca]);

  const usa = async (brano: BranoLibero) => {
    if (scarico) return;
    setScarico(brano.id);
    setErrore(null);
    try {
      const r = await fetch(
        `/api/musica-libera/scarica?u=${encodeURIComponent(brano.url)}&s=${encodeURIComponent(brano.sig)}`,
      );
      if (!r.ok) {
        setErrore(t("video.musicaLiberaScaricoKo"));
        return;
      }
      const blob = await r.blob();
      onBrano(
        new File([blob], nomeFileSicuro(brano.titolo, brano.tipo), {
          type: r.headers.get("content-type") || "audio/mpeg",
        }),
        { crediti: brano.attribuzione, licenza: brano.licenzaMostrata },
      );
    } catch {
      setErrore(t("video.musicaLiberaScaricoKo"));
    } finally {
      setScarico(null);
    }
  };

  return (
    <div className="mt-3 border-t pt-3" data-testid="musica-libera">
      <p className="text-[13px] font-semibold text-foreground">
        {t("video.musicaLiberaTitle")}
      </p>
      <p className="mt-1 text-min text-muted-foreground">{t("video.musicaLiberaNota")}</p>

      <div className="mt-2 flex gap-1.5">
        <input
          type="text"
          data-testid="musica-libera-cerca"
          value={cerca}
          onChange={(e) => setCerca(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void cerca2(1);
          }}
          placeholder={t("video.musicaLiberaCerca")}
          className="h-9 min-w-0 flex-1 rounded-lg border px-3 text-[14px]"
        />
        <button
          type="button"
          data-testid="musica-libera-vai"
          disabled={occupata || cerca.trim().length === 0}
          onClick={() => void cerca2(1)}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-medium transition hover:border-primary/60 hover:text-marchio-testo disabled:opacity-50"
        >
          {occupata ? <Loader2 className="size-3.5 animate-spin" /> : <Music className="size-3.5" />}
          {t("video.musicaLiberaVai")}
        </button>
      </div>

      {errore && (
        <p className="mt-2 text-[13px] font-medium text-rose-600" data-testid="musica-libera-errore">
          {errore}
        </p>
      )}

      {brani.length > 0 && (
        <ul className="mt-2 space-y-1.5" data-testid="musica-libera-risultati">
          {brani.map((b) => (
            <li key={b.id} className="rounded-lg border p-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-[13px] font-medium text-foreground" title={b.titolo}>
                  {b.titolo}
                </span>
                <span
                  className="shrink-0 rounded bg-muted px-1 text-min leading-4 text-muted-foreground"
                  title={b.attribuzione}
                  data-testid="musica-libera-licenza"
                >
                  {b.licenzaMostrata}
                </span>
              </div>
              <p className="mt-0.5 truncate text-min text-muted-foreground">
                {b.autore}
                {b.durataMs > 0 ? ` · ${durataLeggibile(b.durataMs)}` : ""}
                {b.paginaFonte && (
                  <>
                    {" · "}
                    <a
                      href={b.paginaFonte}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-0.5 hover:text-marchio-testo"
                      title={t("video.musicaLiberaFonte")}
                    >
                      {t("video.musicaLiberaFonte")}
                      <ExternalLink className="size-3" />
                    </a>
                  </>
                )}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {/* Ascolto DIRETTO dalla sorgente: la CSP ammette media https,
                    e nessun byte passa da noi finché non si sceglie «Usa». */}
                <audio
                  controls
                  preload="none"
                  src={b.url}
                  className="h-8 min-w-0 flex-1"
                  aria-label={t("video.musicaLiberaAscolta", { title: b.titolo })}
                />
                <button
                  type="button"
                  data-testid="musica-libera-usa"
                  disabled={scarico !== null}
                  onClick={() => void usa(b)}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-[13px] font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
                >
                  {scarico === b.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                  {scarico === b.id ? t("video.musicaLiberaScarico") : t("video.musicaLiberaUsa")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {haCercato && !occupata && brani.length > 0 && pagina < 10 && (
        <button
          type="button"
          data-testid="musica-libera-altra"
          onClick={() => void cerca2(pagina + 1)}
          className="mt-2 w-full rounded-lg border px-3 py-1.5 text-[13px] text-muted-foreground transition hover:border-primary/60 hover:text-marchio-testo"
        >
          {t("video.musicaLiberaAltra")}
        </button>
      )}
      {haCercato && !occupata && brani.length === 0 && (
        <p className="mt-2 text-[13px] text-muted-foreground" data-testid="musica-libera-nessuna">
          {t("video.musicaLiberaNessuna", { query: cerca.trim() })}
        </p>
      )}
    </div>
  );
};
