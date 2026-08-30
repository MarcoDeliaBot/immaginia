"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SCRIVERE UN ARTICOLO DAL PANNELLO (30/7 — richiesta di Marco del 29/7).
//
// ── PERCHÉ È UN FILE A PARTE ──
// `src/app/admin/page.tsx` è a **1056 righe su un tetto di 1062**: sei righe di
// margine. Un editor di articoli lì dentro non ci sta, e il budget è bloccante
// apposta — la risposta prevista è estrarre, non alzare il tetto. Qui il
// pannello monta un componente e paga tre righe.
//
// ── L'ARTICOLO È STRUTTURA, NON TESTO ──
// Non c'è una casella di HTML e non ci sarà: la regola del progetto è che dai
// contenuti si genera l'HTML nel codice, sempre. Si aggiungono **blocchi** —
// paragrafo, titolo, elenco, citazione — e ognuno è un campo suo. È più noioso
// da usare di un editor libero, e in cambio un articolo sbagliato non può
// rompere una pagina pubblica.
//
// Le tabelle si possono modificare ma non creare da qui: costruire una griglia
// a mano in un pannello è un lavoro di interfaccia a sé, e farlo a metà darebbe
// tabelle storte su una pagina pubblica. Gli articoli con tabelle restano nel
// modulo dati, dove sono nati.
//
// ── IL FILTRO STA SUL SERVER, NON QUI ──
// Questo modulo compone; a decidere che cosa è un articolo valido è
// `lib/blog-sanitize.ts`, che gira nell'API. La risposta torna **ripulita**,
// quindi se un blocco è stato scartato lo si vede subito invece di scoprirlo
// aprendo la pagina.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";
import { AdminBlogAi } from "./admin-blog-ai";
import { toast } from "sonner";

import type { Articolo, BlocoArticolo } from "@/lib/blog";

type ArticoloConSeme = Articolo & { seme?: boolean };

/** I tipi che si possono AGGIUNGERE da qui. Le tabelle si modificano, non si creano. */
const TIPI_NUOVI = [
  { tipo: "paragrafo", etichetta: "Paragrafo" },
  { tipo: "titolo", etichetta: "Titolo" },
  { tipo: "elenco", etichetta: "Elenco" },
  { tipo: "citazione", etichetta: "Citazione" },
] as const;

const bloccoNuovo = (tipo: (typeof TIPI_NUOVI)[number]["tipo"]): BlocoArticolo =>
  tipo === "elenco" ? { tipo: "elenco", voci: [""] } : ({ tipo, testo: "" } as BlocoArticolo);

const VUOTO: Articolo = {
  slug: "",
  lang: "it",
  data: new Date().toISOString().slice(0, 10),
  titolo: "",
  descrizione: "",
  domanda: "",
  corpo: [{ tipo: "paragrafo", testo: "" }],
};

export const AdminBlogEditor = () => {
  const [elenco, setElenco] = useState<ArticoloConSeme[]>([]);
  const [bozze, setBozze] = useState<Articolo[]>([]);
  const [bozza, setBozza] = useState<Articolo | null>(null);
  // ⚠️ VERO quando ciò che c'è nel form è una BOZZA (dall'AI o dalla lista
  // bozze): «Salva» allora AGGIORNA la bozza e non tocca il sito; l'unico
  // gesto che pubblica è il bottone separato, che appare solo qui.
  const [eBozza, setEBozza] = useState(false);
  const [caricando, setCaricando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const ricarica = async () => {
    try {
      const r = await fetch("/api/admin/blog");
      const b = r.ok ? await r.json() : null;
      setElenco(Array.isArray(b?.data) ? b.data : []);
    } catch {
      setElenco([]);
    } finally {
      setCaricando(false);
    }
  };

  const ricaricaBozze = async () => {
    try {
      const r = await fetch("/api/admin/blog/bozze");
      const b = r.ok ? await r.json() : null;
      setBozze(Array.isArray(b?.data) ? b.data : []);
    } catch {
      setBozze([]);
    }
  };

  useEffect(() => {
    void ricarica();
    void ricaricaBozze();
  }, []);

  const pubblica = async () => {
    if (!bozza || salvando) return;
    setSalvando(true);
    try {
      // ── UNA BOZZA NON TOCCA IL SITO ── «Salva» su una bozza aggiorna la
      // bozza, e basta. L'unico gesto che pubblica è `pubblicaOra`, il
      // bottone separato che esiste solo finché il form contiene una bozza.
      if (eBozza) {
        const r = await fetch("/api/admin/blog/bozza", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ articolo: bozza }),
        });
        const b = await r.json().catch(() => null);
        if (!r.ok) {
          toast.error(
            b?.error === "articolo-incompleto"
              ? "Servono indirizzo, titolo, descrizione e almeno un blocco con del testo."
              : "Non è stato possibile salvare la bozza. Riprova tra un momento.",
          );
          return;
        }
        if (b?.data) setBozza(b.data as Articolo);
        toast.success("Bozza aggiornata. Il sito non è cambiato: pubblicare tocca a te.");
        await ricaricaBozze();
        return;
      }
      const r = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articolo: bozza }),
      });
      const b = await r.json().catch(() => null);
      if (!r.ok) {
        // Il motivo arriva dal server ed è nominato: «articolo-incompleto»
        // vuol dire che manca una delle quattro cose obbligatorie.
        toast.error(
          b?.error === "articolo-incompleto"
            ? "Servono indirizzo, titolo, descrizione e almeno un blocco con del testo."
            : "Non è stato possibile pubblicare. Riprova tra un momento.",
        );
        return;
      }
      // Si mostra quello RIPULITO dal server: se un blocco vuoto è stato tolto,
      // lo si vede adesso e non aprendo la pagina pubblica.
      if (b?.data) setBozza(b.data as Articolo);
      toast.success("Articolo pubblicato. È già online su /blog.");
      await ricarica();
    } finally {
      setSalvando(false);
    }
  };

  // ── ARCHIVIARE, CIOÈ TOGLIERE DAL SITO (30/7) ──
  // Non cancella niente: `page_content` è versionata, e archiviare inserisce
  // una riga che dice «da qui in poi questo indirizzo non c'è più». La versione
  // precedente resta, e ripubblicare lo stesso indirizzo lo riporta in vita.
  // Il messaggio lo dice, perché «archivia» senza spiegazione si legge come
  // «cancella per sempre» e nessuno lo preme.
  const archivia = async (a: ArticoloConSeme) => {
    if (salvando) return;
    if (
      !window.confirm(
        `Togliere «${a.titolo}» dal sito?\n\nL'indirizzo /blog/${a.slug} smette di esistere. Il testo resta nello storico e ripubblicando lo stesso indirizzo torna online.`,
      )
    ) {
      return;
    }
    setSalvando(true);
    try {
      const r = await fetch(`/api/admin/blog/${a.slug}`, { method: "DELETE" });
      const b = await r.json().catch(() => null);
      if (!r.ok) {
        toast.error(
          b?.error === "articolo-nel-codice"
            ? "Questo articolo sta nel codice, non nel database: si toglie da lì."
            : "Non è stato possibile toglierlo. Riprova tra un momento.",
        );
        return;
      }
      if (bozza?.slug === a.slug) setBozza(null);
      toast.success("Articolo tolto dal sito. Lo storico resta.");
      await ricarica();
    } finally {
      setSalvando(false);
    }
  };

  const aggiorna = (patch: Partial<Articolo>) =>
    setBozza((b) => (b ? { ...b, ...patch } : b));

  const aggiornaBlocco = (i: number, blocco: BlocoArticolo) =>
    setBozza((b) => (b ? { ...b, corpo: b.corpo.map((x, k) => (k === i ? blocco : x)) } : b));

  const togliBlocco = (i: number) =>
    setBozza((b) => (b ? { ...b, corpo: b.corpo.filter((_, k) => k !== i) } : b));

  // ── IL GESTO CHE PUBBLICA (voce 265) ── esiste SOLO mentre nel form c'è
  // una bozza: la rotta pubblica entra, la bozza esce dall'elenco, e il sito
  // cambia perché UNA PERSONA ha deciso — mai perché l'AI ha finito di scrivere.
  const pubblicaOra = async () => {
    if (!bozza || salvando || !eBozza) return;
    setSalvando(true);
    try {
      const r = await fetch(
        `/api/admin/blog/bozze/${encodeURIComponent(bozza.slug)}/pubblica`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ articolo: bozza }),
        },
      );
      const b = await r.json().catch(() => null);
      if (!r.ok) {
        toast.error(
          b?.error === "articolo-nel-codice"
            ? "Questo indirizzo appartiene a un articolo del codice: cambiane lo slug."
            : b?.error === "articolo-incompleto"
              ? "Servono indirizzo, titolo, descrizione e almeno un blocco con del testo."
              : "Non è stato possibile pubblicare. Riprova tra un momento.",
        );
        return;
      }
      if (b?.data) setBozza(b.data as Articolo);
      setEBozza(false);
      toast.success("Articolo pubblicato. È già online su /blog.");
      await Promise.all([ricarica(), ricaricaBozze()]);
    } finally {
      setSalvando(false);
    }
  };

  const scartaBozza = async (slug: string) => {
    await fetch(`/api/admin/blog/bozze/${encodeURIComponent(slug)}`, { method: "DELETE" });
    if (bozza?.slug === slug) setBozza(null);
    await ricaricaBozze();
  };

  return (
    <AdminBlocco
      testId="admin-blog"
      titolo="Blog"
      sottotitolo="Scrivi o togli un articolo. I contenuti, mai il markup."
      conteggio={elenco.length}
    >
      <div className="space-y-3">

      <AdminBlogAi
        onBozza={(a) => {
          setBozza(a);
          setEBozza(true);
          void ricaricaBozze();
        }}
      />

      {/* ── LE BOZZE (voce 265) ── in attesa di una persona che decida.
          «Salva» su una bozza non tocca il sito; pubblicare è un bottone
          separato che esiste solo mentre una bozza è nel form. */}
      {bozze.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" data-testid="admin-blog-bozze">
          <span className="text-[13px] font-medium text-adm-muted">
            Bozze (pubblicazione solo a mano):
          </span>
          {bozze.map((b) => (
            <span
              key={b.slug}
              className="inline-flex items-center rounded-full border border-dashed text-[14px] font-medium text-adm-muted"
            >
              <button
                type="button"
                data-testid={`admin-blog-bozza-${b.slug}`}
                onClick={() => {
                  setBozza({ ...b });
                  setEBozza(true);
                }}
                className="min-h-11 rounded-l-full px-4 transition hover:bg-adm-surface-2"
              >
                {b.titolo}
              </button>
              <button
                type="button"
                data-testid={`admin-blog-scarta-${b.slug}`}
                onClick={() => void scartaBozza(b.slug)}
                title={`Scarta la bozza «${b.titolo}»`}
                aria-label={`Scarta la bozza «${b.titolo}»`}
                className="min-h-11 rounded-r-full border-l border-dashed px-3 text-adm-muted transition hover:bg-adm-guasto-soft hover:text-adm-guasto"
              >
                <Trash2 className="size-4" />
              </button>
            </span>
          ))}
        </div>
      )}

      {caricando ? (
        <p className="adm-stato-vuoto">
          <Loader2 className="mr-2 inline size-4 animate-spin" />
          Carico gli articoli…
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {elenco.map((a) => (
            <span
              key={a.slug}
              className="inline-flex items-center rounded-full border text-[14px] font-medium text-adm-muted"
            >
              <button
                type="button"
                data-testid={`admin-blog-open-${a.slug}`}
                onClick={() => {
                  setBozza({ ...a });
                  setEBozza(false);
                }}
                className="min-h-11 rounded-l-full px-4 transition hover:bg-adm-surface-2"
              >
                {a.titolo}
                {/* Un articolo del SEME si può sovrascrivere, ma il modulo dati
                    resta: a database muto tornerebbe quello. Dirlo evita la
                    sorpresa. */}
                {a.seme && (
                  <span className="ml-2 text-[12px] text-adm-muted">nel codice</span>
                )}
              </button>
              {/* Il pulsante NON c'è sui semi: un'azione che il server
                  rifiuterebbe non si mostra. Vedi la nota nella rotta DELETE. */}
              {!a.seme && (
                <button
                  type="button"
                  data-testid={`admin-blog-archivia-${a.slug}`}
                  onClick={() => void archivia(a)}
                  title={`Togli «${a.titolo}» dal sito`}
                  aria-label={`Togli «${a.titolo}» dal sito`}
                  className="min-h-11 rounded-r-full border-l px-3 text-adm-muted transition hover:bg-adm-guasto-soft hover:text-adm-guasto"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </span>
          ))}
          <button
            type="button"
            data-testid="admin-blog-new"
            onClick={() => {
              setBozza({ ...VUOTO, corpo: [{ tipo: "paragrafo", testo: "" }] });
              setEBozza(false);
            }}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-dashed px-4 text-[14px] font-medium text-adm-muted transition hover:bg-adm-surface-2"
          >
            <Plus className="size-4" /> Articolo nuovo
          </button>
        </div>
      )}

      {bozza && (
        <div className="adm-pannello space-y-3" data-testid="admin-blog-form">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[13.5px] font-medium text-adm-muted">
                Indirizzo (finisce in /blog/…)
              </span>
              <input
                data-testid="admin-blog-slug"
                value={bozza.slug}
                onChange={(e) => aggiorna({ slug: e.target.value })}
                placeholder="misure-immagini-social-2026"
                className="w-full rounded-lg border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13.5px] font-medium text-adm-muted">Data</span>
              <input
                type="date"
                data-testid="admin-blog-data"
                value={bozza.data}
                onChange={(e) => aggiorna({ data: e.target.value })}
                className="w-full rounded-lg border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[13.5px] font-medium text-adm-muted">Titolo</span>
            <input
              data-testid="admin-blog-titolo"
              value={bozza.titolo}
              onChange={(e) => aggiorna({ titolo: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[13.5px] font-medium text-adm-muted">
              Descrizione — è la riga che compare su Google, sotto i 160 caratteri
            </span>
            <textarea
              data-testid="admin-blog-descrizione"
              value={bozza.descrizione}
              onChange={(e) => aggiorna({ descrizione: e.target.value })}
              rows={2}
              className="w-full rounded-lg border px-3 py-2 text-[16px] outline-none focus:border-adm-accento-testo"
            />
            <span
              className={`mt-1 block text-[13px] ${bozza.descrizione.length > 160 ? "text-adm-allerta" : "text-adm-muted"}`}
            >
              {bozza.descrizione.length} caratteri
              {bozza.descrizione.length > 160 && " — oltre i 160 Google la tronca"}
            </span>
          </label>

          {/* ── LA COPERTINA (4/8, voce 24) ─────────────────────────────────
              ⚠️ I due campi stanno INSIEME e non sono separabili: senza testo
              alternativo la copertina viene scartata dalla sanificazione, quindi
              un indirizzo scritto da solo si perderebbe al salvataggio **senza
              un messaggio**. Il riquadro lo dice prima, non dopo. */}
          <div className="rounded-xl border border-adm-bordo p-3">
            <span className="mb-2 block text-[13.5px] font-medium text-adm-muted">
              Copertina — l&apos;immagine in cima all&apos;articolo, nell&apos;elenco e
              nell&apos;anteprima social
            </span>
            <label className="block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                Indirizzo (dai caricamenti di Immaginia, oppure un percorso che inizia con /)
              </span>
              <input
                data-testid="admin-blog-copertina-src"
                value={bozza.copertina?.src ?? ""}
                onChange={(e) =>
                  aggiorna({
                    copertina: e.target.value
                      ? { src: e.target.value, alt: bozza.copertina?.alt ?? "" }
                      : undefined,
                  })
                }
                className="w-full rounded-lg border px-3 py-2 text-[16px] outline-none focus:border-adm-accento-testo"
              />
            </label>
            <label className="mt-2 block">
              <span className="mb-1 block text-[13px] text-adm-muted">
                Che cosa si vede nell&apos;immagine — obbligatorio, lo legge chi non la vede
              </span>
              <input
                data-testid="admin-blog-copertina-alt"
                value={bozza.copertina?.alt ?? ""}
                onChange={(e) =>
                  aggiorna({
                    copertina: bozza.copertina
                      ? { src: bozza.copertina.src, alt: e.target.value }
                      : undefined,
                  })
                }
                disabled={!bozza.copertina?.src}
                className="w-full rounded-lg border px-3 py-2 text-[16px] outline-none focus:border-adm-accento-testo disabled:bg-adm-surface-2"
              />
            </label>
            {bozza.copertina?.src && !bozza.copertina.alt.trim() ? (
              <span
                data-testid="admin-blog-copertina-avviso"
                className="mt-1.5 block text-[13px] font-medium text-adm-allerta"
              >
                Senza questa descrizione la copertina non viene salvata.
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            {bozza.corpo.map((b, i) => (
              <div key={i} className="rounded-xl border p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[13px] font-semibold uppercase tracking-wide text-adm-muted">
                    {b.tipo}
                  </span>
                  <button
                    type="button"
                    data-testid={`admin-blog-del-${i}`}
                    onClick={() => togliBlocco(i)}
                    className="text-adm-muted transition hover:text-adm-guasto"
                    title="Togli questo blocco"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {b.tipo === "elenco" ? (
                  <textarea
                    data-testid={`admin-blog-blocco-${i}`}
                    value={b.voci.join("\n")}
                    onChange={(e) =>
                      aggiornaBlocco(i, { tipo: "elenco", voci: e.target.value.split("\n") })
                    }
                    rows={4}
                    placeholder="Una voce per riga"
                    className="w-full rounded-lg border px-3 py-2 text-[16px] outline-none focus:border-adm-accento-testo"
                  />
                ) : b.tipo === "immagine" ? (
                  // L'immagine del corpo (voce 265): l'indirizzo non si tocca
                  // a mano (nasce dal generatore), i testi sì — sono ciò che
                  // la sanificazione pretende e ciò che i lettori leggono.
                  <div className="space-y-2">
                    <p className="truncate text-[13px] text-adm-muted" title={b.src}>
                      🖼 {b.src}
                    </p>
                    <input
                      data-testid={`admin-blog-blocco-${i}-alt`}
                      value={b.alt}
                      onChange={(e) =>
                        aggiornaBlocco(i, { ...b, alt: e.target.value })
                      }
                      placeholder="Testo alternativo (obbligatorio)"
                      className="w-full rounded-lg border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
                    />
                    <input
                      data-testid={`admin-blog-blocco-${i}-didascalia`}
                      value={b.didascalia ?? ""}
                      onChange={(e) =>
                        aggiornaBlocco(i, { ...b, didascalia: e.target.value })
                      }
                      placeholder="Didascalia (facoltativa)"
                      className="w-full rounded-lg border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
                    />
                  </div>
                ) : b.tipo === "tabella" ? (
                  // Si mostra, non si modifica: costruire una griglia a mano è
                  // un lavoro di interfaccia a sé, e farlo a metà darebbe
                  // tabelle storte su una pagina pubblica.
                  <p className="text-[14px] text-adm-muted">
                    Tabella con {b.righe.length} righe — si modifica nel codice.
                  </p>
                ) : (
                  <textarea
                    data-testid={`admin-blog-blocco-${i}`}
                    value={b.testo}
                    onChange={(e) =>
                      aggiornaBlocco(i, { ...b, testo: e.target.value } as BlocoArticolo)
                    }
                    rows={b.tipo === "titolo" ? 1 : 4}
                    className="w-full rounded-lg border px-3 py-2 text-[16px] outline-none focus:border-adm-accento-testo"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TIPI_NUOVI.map((t) => (
              <button
                key={t.tipo}
                type="button"
                data-testid={`admin-blog-add-${t.tipo}`}
                onClick={() =>
                  setBozza((b) => (b ? { ...b, corpo: [...b.corpo, bloccoNuovo(t.tipo)] } : b))
                }
                className="rounded-lg border border-dashed px-3 py-1.5 text-[14px] text-adm-muted transition hover:bg-adm-surface-2"
              >
                + {t.etichetta}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-1">
            {/* Su una bozza il bottone accent è «Pubblica» (il gesto che tocca
                il sito, rotta /bozze/.../pubblica) e accanto c'è «Salva bozza»
                che aggiorna SOLO la bozza. Su un articolo normale «Pubblica»
                salva-e-pubblica come da sempre. */}
            {eBozza && (
              <button
                type="button"
                data-testid="admin-blog-salva-bozza"
                disabled={salvando}
                onClick={() => void pubblica()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-5 text-[15px] font-semibold transition hover:bg-adm-surface-2 disabled:opacity-50"
              >
                {salvando && <Loader2 className="size-4 animate-spin" />}
                Salva bozza
              </button>
            )}
            <button
              type="button"
              data-testid="admin-blog-publish"
              disabled={salvando}
              onClick={() => void (eBozza ? pubblicaOra() : pubblica())}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-adm-accento px-5 text-[15px] font-semibold text-adm-su-accento transition hover:brightness-110 disabled:opacity-50"
            >
              {salvando && <Loader2 className="size-4 animate-spin" />}
              Pubblica
            </button>
            <button
              type="button"
              data-testid="admin-blog-close"
              onClick={() => setBozza(null)}
              className="text-[15px] text-adm-muted underline"
            >
              Chiudi
            </button>
            {bozza.slug && (
              <a
                href={`/blog/${bozza.slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-[15px] font-medium text-adm-accento-testo underline"
              >
                Vedi la pagina
              </a>
            )}
          </div>
        </div>
      )}
    </div>
    </AdminBlocco>
  );
};
