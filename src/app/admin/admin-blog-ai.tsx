"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CREA CON L'AI» — il pannello della voce 265, dentro Admin → Blog.
//
// Il flusso è quello chiesto da Marco: argomento, titolo e tags; le DOMANDE
// (quante parole, lingua, tono, parola chiave — massimo quattro, poi non se ne
// fa più); la generazione con progresso visibile; la bozza che atterra
// nell'editor QUI SOTTO, non sul sito. L'AI non pubblica mai da sola: la
// rotta che tocca il sito pubblico la preme Marco, con un bottone separato.
//
// ── PERCHÉ LE IMMAGINI NASCONO DAL CLIENT ──
// Il modello testo produce i PROMPT; le immagini le generano gli endpoint che
// esistono già (`/api/ai/generate-image/avvia` → `ritira` → `conserva`), con
// la sessione di chi sta usando il pannello: quota, limiti a raffica e
// conservazione sono le regole scritte da altre voci, non copiate — riusate.
// L'indirizzo che torna (`/api/files/…`) è un percorso interno: esattamente
// ciò che la sanificazione del blog accetta.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";

import { toast } from "sonner";

import { articoloDaRisposta, type InputBlogAi } from "@/lib/blog-ai";
import type { Articolo, BlocoArticolo } from "@/lib/blog";
import { useI18n } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enBlogAi } from "@/lib/i18n/en-blogai";
import { postaAi } from "@/features/ai/ingresso";

registraDizionarioExtra(enBlogAi);

type Fase = null | "testo" | "immagini" | "salvataggio";

/** Le proporzioni 16:9 del generatore (multipli di 16, come vuole FLUX). */
const LARGHEZZA = 1216;
const ALTEZZA = 688;

type CorpoFase = {
  lavoro?: unknown;
  data?: unknown;
  stato?: unknown;
  url?: unknown;
} | null;

/**
 * La sveglia che il condotto non ha: se il corriere non torna entro il tetto,
 * la corsa si molla con un RIGETTO — la stessa semantica dell'`AbortSignal`
 * che c'era qui (90 s). La differenza, interna: la richiesta non viene
 * troncata, e se la risposta arriva più tardi il server finisce il suo lavoro.
 */
const conSveglia = <T,>(corriere: Promise<T>, tettoMs: number): Promise<T> =>
  new Promise<T>((risolvi, rifiuta) => {
    const sveglia = setTimeout(
      () => rifiuta(new Error("sveglia-del-ritiro")),
      tettoMs,
    );
    corriere.then(
      (arrivo) => {
        clearTimeout(sveglia);
        risolvi(arrivo);
      },
      (guasto) => {
        clearTimeout(sveglia);
        rifiuta(guasto);
      },
    );
  });

/**
 * Un'immagine, per intero: coda, ritiro (UNA volta sola — il perché sta in
 * `use-generate-image.ts`: riaprire il flusso non lo ritroverebbe) e
 * conservazione. Torna l'indirizzo interno, o `null` se una delle tre tappe
 * non ce l'ha fatta — chi chiama lo dice, invece di fingere.
 *
 * Voce 61, tranche 2: il trasporto è del condotto (testo prima, tassonomia
 * 403/429 poi). Questa porta non ha frasi sue: ogni guasto resta `null`, e i
 * rifiuti che il condotto consegna senza corpo finiscono lì come finivano i
 * corpi d'errore che non portavano i campi letti.
 */
const generaImmagine = async (prompt: string): Promise<string | null> => {
  const avvio = await postaAi<CorpoFase>("/api/ai/generate-image/avvia", {
    prompt,
    ratio: "orizzontale",
  });
  const corpoAvvio =
    avvio.stato === "ok" || avvio.stato === "guasto" ? avvio.corpo : null;
  const lavoro = corpoAvvio?.lavoro;
  if (avvio.stato !== "ok" || typeof lavoro !== "string" || !lavoro)
    return null;

  const ritiro = await conSveglia(
    postaAi<CorpoFase>("/api/ai/generate-image/ritira", { lavoro }),
    90_000,
  );
  const corpoRitiro =
    ritiro.stato === "ok" || ritiro.stato === "guasto" ? ritiro.corpo : null;
  const immagine = corpoRitiro?.data;
  if (
    ritiro.stato !== "ok" ||
    typeof immagine !== "string" ||
    !immagine.startsWith("data:")
  )
    return null;

  const conservata = await postaAi<CorpoFase>(
    "/api/ai/generate-image/conserva",
    {
      immagine,
      prompt,
      width: LARGHEZZA,
      height: ALTEZZA,
    },
  );
  const corpoConserva =
    conservata.stato === "ok" || conservata.stato === "guasto"
      ? conservata.corpo
      : null;
  return corpoConserva?.stato === "conservata" &&
    typeof corpoConserva.url === "string"
    ? corpoConserva.url
    : null;
};

const PAROLE = [600, 1000, 1500, 2000] as const;
const LINGUE = [
  { codice: "it", nome: "Italiano" },
  { codice: "en", nome: "English" },
  { codice: "es", nome: "Español" },
  { codice: "fr", nome: "Français" },
  { codice: "de", nome: "Deutsch" },
  { codice: "pt", nome: "Português" },
] as const;

// ⚠️ `apertoDiDefault` ESISTE PER L'ANTEPRIMA, e non cambia il prodotto.
// Nel pannello vero il blocco nasce CHIUSO e resta chiuso: la prop non e'
// passata da /admin. Serve a /dev/blog-ai-preview, dove le stringhe del
// gruppo `blogAi` devono essere LEGGIBILI: chiuso, il pannello consegna solo
// l'etichetta del suo interruttore — quattordici caratteri, misurati il 2/9 —
// e `smoke-i18n-estratti` giustamente non li accetta come «una pagina dove il
// gruppo si vede». E' la stessa prop, con lo stesso nome e per lo stesso
// motivo, di `AdminMcpPanel` (admin-mcp-panel.tsx:55).
export const AdminBlogAi = ({
  onBozza,
  apertoDiDefault = false,
}: {
  onBozza: (a: Articolo) => void;
  apertoDiDefault?: boolean;
}) => {
  const { t } = useI18n();
  const [aperto, setAperto] = useState(apertoDiDefault);
  const [argomento, setArgomento] = useState("");
  const [titolo, setTitolo] = useState("");
  const [tags, setTags] = useState("");
  const [parole, setParole] = useState<600 | 1000 | 1500 | 2000>(1000);
  const [lingua, setLingua] = useState("it");
  const [tono, setTono] = useState<"professionale" | "amichevole" | "tecnico">(
    "professionale",
  );
  const [keyword, setKeyword] = useState("");
  const [fase, setFase] = useState<Fase>(null);

  const inCorso = fase !== null;

  const genera = async () => {
    if (inCorso) return;
    setFase("testo");
    try {
      // ── 1. il TESTO: il modello dell'assistente, schema validato ──
      const input: InputBlogAi = {
        argomento,
        titolo,
        tags: tags.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8),
        parole,
        lingua,
        tono,
        keyword: keyword.trim() || undefined,
      };
      const r = await fetch("/api/admin/blog/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const corpo = await r.json().catch(() => null);
      if (!r.ok || !corpo?.ok || !corpo.risposta) {
        toast.error(t("blogAi.erroreModello"));
        return;
      }

      // ── 2. le IMMAGINI: gli endpoint dell'utente, i prompt del modello ──
      setFase("immagini");
      const promptImmagini: Array<{
        prompt: string;
        alt: string;
        didascalia: string;
        tags: string[];
      }> = corpo.risposta.immagini ?? [];
      const urls: string[] = [];
      for (const p of promptImmagini) {
        const url = await generaImmagine(p.prompt);
        if (url) urls.push(url);
      }

      // ── 3. la BOZZA: struttura del blog, copertina e blocco immagine ──
      const scheletro = articoloDaRisposta(corpo.risposta, input);
      const bloccoCorpo = scheletro.corpo as BlocoArticolo[];
      let copertina: { src: string; alt: string; didascalia?: string; tags?: string[] } | undefined;
      if (urls[0] && promptImmagini[0]) {
        copertina = {
          src: urls[0],
          alt: promptImmagini[0].alt,
          didascalia: promptImmagini[0].didascalia || undefined,
          tags: promptImmagini[0].tags.length ? promptImmagini[0].tags : undefined,
        };
      }
      if (urls[1] && promptImmagini[1]) {
        // L'immagine interna sta dopo la prima sezione: si vede senza
        // scorrere mezza pagina, e il testo resta il protagonista.
        const punto = Math.min(2, bloccoCorpo.length);
        bloccoCorpo.splice(punto, 0, {
          tipo: "immagine",
          src: urls[1],
          alt: promptImmagini[1].alt,
          didascalia: promptImmagini[1].didascalia || undefined,
          tags: promptImmagini[1].tags.length ? promptImmagini[1].tags : undefined,
        });
      }
      const bozza: Articolo = {
        ...scheletro,
        corpo: bloccoCorpo,
        ...(copertina ? { copertina } : {}),
      };
      setFase("salvataggio");
      const salvata = await fetch("/api/admin/blog/bozza", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articolo: bozza }),
      });
      const esitoSalvataggio = await salvata.json().catch(() => null);
      if (!salvata.ok || !esitoSalvataggio?.data) {
        toast.error(t("blogAi.erroreModello"));
        return;
      }
      if (urls.length < promptImmagini.length) {
        toast.warning(t("blogAi.immagineMancata"));
      }
      toast.success(t("blogAi.bozzaProna"));
      onBozza(esitoSalvataggio.data as Articolo);
      setAperto(false);
      setArgomento("");
      setTitolo("");
      setTags("");
      setKeyword("");
    } finally {
      setFase(null);
    }
  };

  const etichettaFase =
    fase === "testo"
      ? t("blogAi.testoInCorso")
      : fase === "immagini"
        ? t("blogAi.immagineInCorso")
        : "…";

  return (
    <div className="space-y-3">
      <button
        type="button"
        data-testid="admin-blog-ai-apri"
        onClick={() => setAperto(!aperto)}
        className="flex min-h-11 items-center gap-2 rounded-full border border-dashed px-4 text-[14px] font-medium text-adm-muted transition hover:bg-adm-surface-2"
      >
        <Sparkles className="size-4" /> {t("blogAi.titolo")}
      </button>

      {aperto && (
        <div
          className="rounded-xl border border-adm-bordo p-3"
          data-testid="admin-blog-ai-pannello"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-[13px] text-adm-muted">{t("blogAi.nota")}</p>
            <button
              type="button"
              aria-label={t("blogAi.annulla")}
              onClick={() => setAperto(false)}
              className="rounded p-1 text-adm-muted hover:bg-adm-surface-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <label className="block">
            <span className="mb-1 block text-[13px] text-adm-muted">
              {t("blogAi.argomento")}
            </span>
            <textarea
              data-testid="admin-blog-ai-argomento"
              value={argomento}
              onChange={(e) => setArgomento(e.target.value)}
              placeholder={t("blogAi.argomentoPlaceholder")}
              rows={3}
              className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
            />
          </label>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.titoloArticolo")}
              </span>
              <input
                data-testid="admin-blog-ai-titolo"
                value={titolo}
                onChange={(e) => setTitolo(e.target.value)}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.tags")}
              </span>
              <input
                data-testid="admin-blog-ai-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
            </label>
          </div>

          {/* ── LE DOMANDE (passo 2). Quattro, e non una di più: dopo ── */}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.parole")}
              </span>
              <select
                data-testid="admin-blog-ai-parole"
                value={parole}
                onChange={(e) => setParole(Number(e.target.value) as 600 | 1000 | 1500 | 2000)}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px]"
              >
                {PAROLE.map((n) => (
                  <option key={n} value={n}>
                    {n === 2000 ? "2000+" : n}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.lingua")}
              </span>
              <select
                data-testid="admin-blog-ai-lingua"
                value={lingua}
                onChange={(e) => setLingua(e.target.value)}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px]"
              >
                {LINGUE.map((l) => (
                  <option key={l.codice} value={l.codice}>
                    {l.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.tono")}
              </span>
              <select
                data-testid="admin-blog-ai-tono"
                value={tono}
                onChange={(e) =>
                  setTono(e.target.value as "professionale" | "amichevole" | "tecnico")
                }
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px]"
              >
                <option value="professionale">{t("blogAi.tonoProfessionale")}</option>
                <option value="amichevole">{t("blogAi.tonoAmichevole")}</option>
                <option value="tecnico">{t("blogAi.tonoTecnico")}</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                {t("blogAi.keyword")}
              </span>
              <input
                data-testid="admin-blog-ai-keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={titolo}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
            </label>
          </div>

          <button
            type="button"
            data-testid="admin-blog-ai-genera"
            onClick={() => void genera()}
            disabled={
              inCorso ||
              argomento.trim().length < 5 ||
              titolo.trim().length < 3
            }
            className="mt-3 flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-medium text-primary-foreground disabled:opacity-50"
          >
            {inCorso && <Loader2 className="size-4 animate-spin" />}
            {inCorso ? etichettaFase : t("blogAi.genera")}
          </button>
        </div>
      )}
    </div>
  );
};
