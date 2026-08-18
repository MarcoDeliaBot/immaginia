"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PAGINE DEL SITO — editor contenuti + tema (25/7, variante B+A).
//
// Marco chiedeva di cambiare "l'HTML o il tema" delle pagine statiche. Qui si
// cambiano **contenuti strutturati** e **token di tema**: niente markup libero.
// Il perché sta in `lib/page-content.ts`, in breve: HTML arbitrario reso su
// pagine pubbliche è XSS permanente, e un tag non chiuso rompe la pagina per
// tutti i visitatori.
//
// Due scelte d'uso che contano più delle funzioni:
// · **niente salvataggio automatico**. Queste pagine le vedono tutti: la
//   pubblicazione dev'essere un gesto deliberato, non un effetto collaterale
//   dell'aver digitato.
// · **nascondi invece di cancellare**. Una sezione tolta resta nel contenuto
//   con `visible:false`: ci si ripensa senza riscriverla.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  LayoutPanelTop,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import { adminHeaders } from "./admin-types";
import {
  normalizzaRisposta,
  payloadDaPubblicare,
  siPuoPubblicare,
  temaVisibile,
  type PagePayload,
} from "./pages-editor-logica";
import {
  DEFAULT_THEME,
  type EditablePage,
  type PageBlock,
  type PageContent,
  type PageTheme,
  type SectionOverride,
} from "@/lib/page-content";

const emptyBlock = (index: number): PageBlock => ({
  id: `blocco-${index + 1}`,
  heading: "",
  body: "",
  visible: true,
});

const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <label className="block">
    <span className="text-[14px] font-semibold text-adm-fg">{label}</span>
    {hint && <span className="ml-2 text-[13px] text-adm-muted">{hint}</span>}
    <div className="mt-1">{children}</div>
  </label>
);

export const AdminPagesEditor = ({ adminKey }: { adminKey: string }) => {
  const [page, setPage] = useState("home");
  const [data, setData] = useState<PagePayload | null>(null);
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [theme, setTheme] = useState<PageTheme>(DEFAULT_THEME);
  // Riscrittura delle sezioni GIÀ esistenti (26/7). I blocchi aggiungono
  // sezioni nuove; questo cambia il testo di quelle storiche, che prima si
  // potevano toccare solo modificando l'HTML a mano.
  const [sections, setSections] = useState<Record<string, SectionOverride>>({});
  // La versione che stiamo modificando. Viaggia con «Pubblica»: se nel
  // frattempo qualcun altro ha pubblicato, il server rifiuta invece di
  // seppellirne il lavoro in silenzio.
  const [revisione, setRevisione] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(
    async (key: string) => {
      setLoading(true);
      // NON si azzera il messaggio qui: dopo "Pubblica" ricarichiamo subito, e
      // azzerarlo faceva sparire la conferma prima che si potesse leggere —
      // sembrava che non fosse successo nulla (trovato dal gate e2e 25/7).
      try {
        const response = await fetch(`/api/admin/pages/${key}`, {
          headers: adminHeaders(adminKey),
        });
        if (!response.ok) {
          setData(null);
          return;
        }
        const body = normalizzaRisposta(await response.json(), key);
        setData(body);
        setBlocks(body.content?.blocks ?? []);
        setTheme(body.content?.theme ?? DEFAULT_THEME);
        setSections(body.content?.sections ?? {});
        setRevisione(body.revisione);
        setDirty(false);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [adminKey],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  // La regola di «si puo' pubblicare?» e' quella del server, non una sua
  // imitazione: `siPuoPubblicare` ripulisce con le stesse funzioni e per la
  // stessa pagina. Cosi' il pulsante non resta spento su un contenuto
  // valido, ne' acceso su uno che verrebbe rifiutato.
  const qualcosaDaSalvare =
    !!data &&
    siPuoPubblicare({
      page: page as EditablePage,
      blocks,
      sections,
      theme,
      tema: temaVisibile(data),
    });

  const update = (index: number, patch: Partial<PageBlock>) => {
    setBlocks((current) =>
      current.map((block, position) =>
        position === index ? { ...block, ...patch } : block,
      ),
    );
    setDirty(true);
  };

  const move = (index: number, direction: -1 | 1) => {
    setBlocks((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  };

  const publish = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/pages/${page}`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify(
          payloadDaPubblicare({
            blocks,
            sections,
            theme,
            tema: temaVisibile(data),
            revisione,
          }),
        ),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (body?.ok) {
        // Rimettiamo in pagina ciò che il server ha DAVVERO salvato: se un
        // link è stato scartato perché esterno, si deve vedere subito.
        setBlocks(Array.isArray(body.content?.blocks) ? body.content.blocks : blocks);
        setTheme(body.content?.theme ?? theme);
        // Anche le riscritture, per la stessa ragione dei blocchi: il server
        // taglia i titoli troppo lunghi e scarta le sezioni che questa pagina
        // non ha. Prima tornavano indietro solo blocchi e tema, e i campi
        // delle sezioni continuavano a mostrare il testo digitato invece di
        // quello davvero salvato.
        setSections(body.content?.sections ?? {});
        setRevisione(typeof body.revisione === "string" ? body.revisione : null);
        setDirty(false);
        setMessage({ ok: true, text: "Pubblicato. La pagina è aggiornata." });
        void load(page);
      } else {
        setMessage({
          ok: false,
          text:
            response.status === 401
              ? "Serve un account superuser per pubblicare."
              : response.status === 409
                ? `${body?.error ?? "Qualcun altro ha pubblicato nel frattempo."} Il testo che hai scritto è ancora in questa pagina: ricarica per vedere la versione nuova prima di rifarlo.`
                : body?.error ?? "Non è stato possibile pubblicare.",
        });
      }
    } catch {
      setMessage({ ok: false, text: "Errore di rete: riprova." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-3" data-testid="admin-pages-editor">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold text-adm-fg">
        <LayoutPanelTop className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Pagine del sito
      </h2>
      <div className="adm-pannello">
        <p className="text-[15px] leading-7 text-adm-muted">
          Cambia testi, immagini, ordine delle sezioni e tema delle pagine
          pubbliche, senza aspettare un rilascio. Si salvano <b>contenuti</b>,
          non codice: una pagina non può rompersi né diventare un rischio di
          sicurezza.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(data?.pages ?? [{ key: "home", label: "Homepage", path: "/" }]).map(
            (option) => (
              <button
                key={option.key}
                type="button"
                data-testid={`page-tab-${option.key}`}
                onClick={() => {
                  setMessage(null); // cambiando pagina il messaggio non vale più
                  setPage(option.key);
                }}
                className={`h-11 rounded-xl border px-4 text-[15px] font-medium transition ${
                  page === option.key
                    ? "border-adm-accento-testo bg-adm-accento-soft text-adm-accento-testo"
                    : "hover:border-adm-accento-testo"
                }`}
              >
                {option.label}
              </button>
            ),
          )}
          <button
            type="button"
            data-testid="pages-reload"
            onClick={() => void load(page)}
            className="ml-auto inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-[14px] font-medium transition hover:bg-adm-surface-2"
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "size-4 animate-spin" : "size-4"}
            />
            Ricarica
          </button>
        </div>

        {!data ? (
          <p className="mt-4 rounded-xl border border-dashed bg-adm-surface-2 px-4 py-3 text-[14px] text-adm-muted">
            Contenuti non disponibili: esegui la migrazione (
            <code>page_content</code>) e ricarica.
          </p>
        ) : (
          <>
            {!data.content && (
              <p
                data-testid="pages-using-defaults"
                className="mt-4 rounded-xl border border-adm-accento-testo bg-adm-accento-soft px-4 py-3 text-[14px] text-adm-accento-testo"
              >
                Questa pagina sta usando i <b>testi predefiniti</b> del sito.
                Appena pubblichi, userà i tuoi — e potrai sempre tornare
                indietro.
              </p>
            )}

            {message && (
              // `role="status"` perché questo testo compare **dopo** un click,
              // lontano dal pulsante: senza, chi usa un lettore di schermo
              // preme «Pubblica» e non sente succedere niente.
              <p
                data-testid="pages-message"
                data-esito={message.ok ? "ok" : "errore"}
                role="status"
                aria-live="polite"
                className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-[14px] ${
                  message.ok
                    ? "border-adm-ok-bordo bg-adm-ok-soft text-adm-ok"
                    : "border-adm-guasto-bordo bg-adm-guasto-soft text-adm-guasto"
                }`}
              >
                {/* Riuscito o no lo dicevano solo il verde e il rosso. Un
                    colore da solo non è un'informazione: non lo è per chi non
                    li distingue, e non lo è affatto per chi ascolta. Qui
                    l'esito ha una forma (l'icona) e una parola. */}
                {message.ok ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                )}
                <span className="sr-only">
                  {message.ok ? "Riuscito:" : "Non riuscito:"}
                </span>
                <span>{message.text}</span>
              </p>
            )}

            {/* ── Sezioni già esistenti (26/7) ──
                Solo titolo e primo paragrafo: la landing è HTML curato a mano
                e non vogliamo rigenerarla. Lasciare un campo vuoto significa
                «tieni il testo originale», non «cancellalo». */}
            <fieldset className="mt-6 rounded-xl border p-4" data-testid="pages-sections">
              <legend className="px-2 text-[15px] font-semibold text-adm-fg">
                Sezioni già presenti nella pagina
              </legend>
              <p className="text-[14px] leading-6 text-adm-muted">
                Riscrivi titolo e testo delle sezioni che ci sono già. Campo
                vuoto = resta il testo originale.
              </p>
              {/* Il limite si dice, non si scopre. La riscrittura viene
                  applicata DOPO la traduzione della landing, quindi vince su
                  tutte le lingue: è una conseguenza del come funziona oggi,
                  non una svista da nascondere. Testi per lingua sono la voce
                  25b, e finché non esiste il pannello deve dirlo. */}
              <p
                data-testid="pages-sezioni-lingua"
                className="mt-2 text-[14px] leading-6 text-adm-muted"
              >
                <strong className="font-semibold text-adm-fg">
                  Vale per tutte le lingue.
                </strong>{" "}
                La homepage si mostra tradotta in ogni lingua del sito, ma la
                riscrittura è una sola: chi la apre in inglese o in arabo
                vedrà queste parole così come le scrivi qui, non una loro
                traduzione. Testi diversi per lingua sono una voce a parte
                (25b) e oggi non ci sono.
              </p>
              {!data.sezioni.length && (
                <p
                  data-testid="pages-no-sections"
                  className="text-[14px] text-adm-muted"
                >
                  Questa pagina non ha sezioni riscrivibili: si possono
                  comunque aggiungere sezioni nuove qui sotto.
                </p>
              )}
              <div className="mt-3 flex flex-col gap-4">
                {data.sezioni.map((section) => {
                  const aggiorna = (patch: Partial<SectionOverride>) => {
                    setSections({
                      ...sections,
                      [section.id]: { ...sections[section.id], ...patch },
                    });
                    // Senza questa riga «modifiche non pubblicate» non
                    // compariva mai per una riscrittura: si cambiava un
                    // titolo, si cambiava pagina, e spariva senza un avviso.
                    setDirty(true);
                  };
                  return (
                    <div
                      key={section.id}
                      data-testid={`pages-section-${section.id}`}
                      role="group"
                      aria-labelledby={`sezione-nome-${section.id}`}
                    >
                      <p
                        id={`sezione-nome-${section.id}`}
                        className="text-[14.5px] font-medium text-adm-fg"
                      >
                        {section.label}
                      </p>
                      {/* `Field` è un <label>, ed è il motivo per cui sta qui:
                          prima i due campi non avevano nessun nome accessibile
                          — solo un placeholder, che sparisce appena si scrive —
                          e con un lettore di schermo si sentiva «casella di
                          testo» dieci volte di fila, senza sapere quale. Di
                          quale sezione si tratti lo dice `aria-labelledby` sul
                          gruppo. */}
                      <div className="mt-2">
                        <Field label="Titolo" hint="vuoto = resta l'originale">
                          <input
                            type="text"
                            value={sections[section.id]?.heading ?? ""}
                            data-testid={`section-heading-${section.id}`}
                            onChange={(event) =>
                              aggiorna({ heading: event.target.value })
                            }
                            className="h-11 w-full rounded-lg border px-3 text-[16px]"
                          />
                        </Field>
                      </div>
                      <div className="mt-2">
                        <Field label="Testo" hint="vuoto = resta l'originale">
                          <textarea
                            value={sections[section.id]?.body ?? ""}
                            rows={2}
                            data-testid={`section-body-${section.id}`}
                            onChange={(event) =>
                              aggiorna({ body: event.target.value })
                            }
                            className="min-h-11 w-full resize-y rounded-lg border px-3 py-2 text-[16px] leading-6"
                          />
                        </Field>
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {/* ── Tema (variante A) ──
                Compare SOLO dove la pagina lo applica davvero: la lista e'
                PAGINE_CON_TEMA in lib/page-content.ts, e oggi contiene la
                sola home.
                Sulle altre i comandi c'erano, il POST li salvava e il pubblico
                non cambiava: cambiare colore e vedersi dire «Pubblicato» senza
                che accada niente e' la stessa bugia che questa voce toglie. */}
            {temaVisibile(data) && (
            <fieldset className="mt-6 rounded-xl border p-4" data-testid="pages-theme">
              <legend className="px-2 text-[15px] font-semibold text-adm-fg">
                Tema
              </legend>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Colore principale">
                  <input
                    type="color"
                    data-testid="theme-accent"
                    value={theme.accent}
                    onChange={(event) => {
                      setTheme({ ...theme, accent: event.target.value });
                      setDirty(true);
                    }}
                    className="h-11 w-full rounded-lg border"
                  />
                </Field>
                <Field label="Sfondo">
                  <input
                    type="color"
                    data-testid="theme-background"
                    value={theme.background}
                    onChange={(event) => {
                      setTheme({ ...theme, background: event.target.value });
                      setDirty(true);
                    }}
                    className="h-11 w-full rounded-lg border"
                  />
                </Field>
                <Field label="Angoli" hint={`${theme.radius}px`}>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    data-testid="theme-radius"
                    value={theme.radius}
                    onChange={(event) => {
                      setTheme({ ...theme, radius: Number(event.target.value) });
                      setDirty(true);
                    }}
                    className="h-11 w-full"
                  />
                </Field>
                <Field label="Densità">
                  <select
                    data-testid="theme-density"
                    value={theme.density}
                    onChange={(event) => {
                      setTheme({
                        ...theme,
                        density: event.target.value as PageTheme["density"],
                      });
                      setDirty(true);
                    }}
                    className="h-11 w-full rounded-lg border px-3 text-[16px]"
                  >
                    <option value="compatta">Compatta</option>
                    <option value="normale">Normale</option>
                    <option value="ariosa">Ariosa</option>
                  </select>
                </Field>
              </div>
            </fieldset>
            )}

            {/* ── Blocchi (variante B) ── */}
            <div className="mt-6 space-y-4" data-testid="page-blocks">
              {blocks.map((block, index) => (
                <div
                  key={`${block.id}-${index}`}
                  data-testid={`page-block-${index}`}
                  className={`rounded-xl border p-4 ${
                    block.visible ? "bg-adm-surface" : "bg-adm-surface-2 opacity-75"
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-adm-muted">
                      Sezione {index + 1}
                      {!block.visible && " · nascosta"}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label="Sposta su"
                        data-testid={`block-up-${index}`}
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        className="grid size-10 place-items-center rounded-lg border disabled:opacity-40"
                      >
                        <ChevronUp className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Sposta giù"
                        data-testid={`block-down-${index}`}
                        onClick={() => move(index, 1)}
                        disabled={index === blocks.length - 1}
                        className="grid size-10 place-items-center rounded-lg border disabled:opacity-40"
                      >
                        <ChevronDown className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={block.visible ? "Nascondi sezione" : "Mostra sezione"}
                        data-testid={`block-visible-${index}`}
                        onClick={() => update(index, { visible: !block.visible })}
                        className="grid size-10 place-items-center rounded-lg border"
                      >
                        {block.visible ? (
                          <Eye className="size-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="size-4" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Elimina sezione"
                        data-testid={`block-delete-${index}`}
                        onClick={() => {
                          setBlocks((current) =>
                            current.filter((_, position) => position !== index),
                          );
                          setDirty(true);
                        }}
                        className="grid size-10 place-items-center rounded-lg border border-adm-guasto-bordo text-adm-guasto"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3">
                    <Field label="Titolo">
                      <input
                        data-testid={`block-heading-${index}`}
                        value={block.heading}
                        onChange={(event) =>
                          update(index, { heading: event.target.value })
                        }
                        maxLength={120}
                        className="h-11 w-full rounded-lg border px-3 text-[15px]"
                      />
                    </Field>
                    <Field label="Testo">
                      <textarea
                        data-testid={`block-body-${index}`}
                        value={block.body}
                        onChange={(event) =>
                          update(index, { body: event.target.value })
                        }
                        maxLength={600}
                        rows={3}
                        className="w-full rounded-lg border p-3 text-[16px] leading-6"
                      />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Pulsante" hint="testo">
                        <input
                          data-testid={`block-cta-label-${index}`}
                          value={block.ctaLabel ?? ""}
                          onChange={(event) =>
                            update(index, { ctaLabel: event.target.value })
                          }
                          maxLength={40}
                          className="h-11 w-full rounded-lg border px-3 text-[15px]"
                        />
                      </Field>
                      <Field label="Destinazione" hint="solo interna, es. /modelli">
                        <input
                          data-testid={`block-cta-href-${index}`}
                          value={block.ctaHref ?? ""}
                          onChange={(event) =>
                            update(index, { ctaHref: event.target.value })
                          }
                          placeholder="/modelli"
                          className="h-11 w-full rounded-lg border px-3 text-[15px]"
                        />
                      </Field>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                data-testid="block-add"
                onClick={() => {
                  setBlocks((current) => [...current, emptyBlock(current.length)]);
                  setDirty(true);
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-dashed px-4 text-[15px] font-medium text-adm-muted transition hover:border-adm-accento-testo"
              >
                <Plus className="size-4" aria-hidden="true" />
                Aggiungi sezione
              </button>
            </div>

            {/* ── Pubblicazione ── */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-5">
              <button
                type="button"
                data-testid="pages-publish"
                onClick={() => void publish()}
                disabled={saving || !qualcosaDaSalvare}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-adm-accento px-5 text-[16px] font-semibold text-adm-su-accento disabled:opacity-50"
              >
                <Save className="size-4" aria-hidden="true" />
                {saving ? "Pubblico…" : "Pubblica"}
              </button>
              <a
                href={data.path}
                target="_blank"
                rel="noreferrer"
                data-testid="pages-preview"
                className="inline-flex h-12 items-center rounded-xl border px-4 text-[15px] font-medium transition hover:bg-adm-surface-2"
              >
                Vedi la pagina
              </a>
              {dirty && (
                <span
                  data-testid="pages-dirty"
                  className="text-[14px] font-medium text-adm-allerta"
                >
                  Modifiche non ancora pubblicate
                </span>
              )}
              {data.history.length > 0 && (
                <span className="ml-auto text-[13px] text-adm-muted">
                  {data.history.length} versioni conservate
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
