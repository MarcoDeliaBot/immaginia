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
import { AdminHomeSezioni } from "./admin-home-sezioni";
import {
  DEFAULT_THEME,
  type EditablePage,
  type PageBlock,
  type PageContent,
  type PageTheme,
  type SectionOverride,
} from "@/lib/page-content";
import type { SezioneStorica, SezioniHome } from "@/lib/home-sezioni";
import type { AssetHome } from "@/lib/server/home-asset";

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
        // ⚠️ Si riparte dalla BOZZA, non da ciò che è pubblicato — e la bozza,
        // quando non ce n'è una, **è** ciò che è pubblicato.
        //
        // Il motivo è che una riga di `page_content` contiene tutto insieme:
        // blocchi, tema, riscritture e sezioni storiche. Se questi tre
        // ripartissero dal pubblicato mentre le sezioni storiche ripartono
        // dalla bozza, premere «Pubblica» scriverebbe una riga fatta di due
        // metà di momenti diversi — e la bozza in lavorazione andrebbe persa
        // senza che nessuno l'abbia chiesto.
        const partenza = body.bozza ?? body.content;
        setBlocks(partenza?.blocks ?? []);
        setTheme(partenza?.theme ?? DEFAULT_THEME);
        setSections(partenza?.sections ?? {});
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

  /**
   * Le sezioni storiche in lavorazione: quelle della bozza se c'è, altrimenti
   * quelle pubblicate. Si legge dal payload e non da uno stato locale perché è
   * il pannello delle sezioni (`AdminHomeSezioni`) a possederle, e ricopiarle
   * qui vorrebbe dire tenere due verità che divergono al primo salvataggio.
   */
  const homeCorrente = data?.bozza?.home ?? data?.content?.home;

  // La regola di «si puo' pubblicare?» e' quella del server, non una sua
  // imitazione: `siPuoPubblicare` ripulisce con le stesse funzioni e per la
  // stessa pagina. Cosi' il pulsante non resta spento su un contenuto
  // valido, ne' acceso su uno che verrebbe rifiutato.
  //
  // ⚠️ `home` entra nel conto: senza, una homepage fatta di SOLE riscritture
  // strutturate — nessun blocco nuovo — avrebbe il pulsante spento pur avendo
  // qualcosa da salvare. È lo stesso difetto che la voce 90 ha tolto ai
  // blocchi, e che la voce 44 ricreerebbe sulle sezioni.
  const qualcosaDaSalvare =
    !!data &&
    siPuoPubblicare({
      page: page as EditablePage,
      blocks,
      sections,
      theme,
      tema: temaVisibile(data),
      home: homeCorrente,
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

  // ⚠️ Il corpo porta SEMPRE tutti e quattro i pezzi — blocchi, tema,
  // riscritture vecchie e sezioni storiche — anche quando se ne è toccato uno
  // solo. Il salvataggio scrive una riga nuova per intero: mandarne metà
  // vorrebbe dire cancellare l'altra metà senza averlo chiesto.
  //
  // Passa da `payloadDaPubblicare` — la stessa funzione che decide se il
  // pulsante si accende — perché è lei a sapere che il tema viaggia solo dove
  // vale: due strade diverse per costruire lo stesso corpo divergono al primo
  // campo aggiunto, e il pannello direbbe di aver salvato una cosa e ne
  // salverebbe un'altra.
  const corpoCompleto = (home: SezioniHome | null | undefined) =>
    payloadDaPubblicare({
      blocks,
      sections,
      theme,
      tema: temaVisibile(data),
      home: home ?? homeCorrente,
    }).content;

  const publish = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/pages/${page}`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ content: corpoCompleto(undefined) }),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (body?.ok) {
        // Rimettiamo in pagina ciò che il server ha DAVVERO salvato: se un
        // link è stato scartato perché esterno, si deve vedere subito.
        setBlocks(Array.isArray(body.content?.blocks) ? body.content.blocks : blocks);
        setTheme(body.content?.theme ?? theme);
        setDirty(false);
        setMessage({ ok: true, text: "Pubblicato. La pagina è aggiornata." });
        void load(page);
      } else {
        setMessage({
          ok: false,
          text:
            response.status === 401
              ? "Serve un account superuser per pubblicare."
              : body?.error ?? "Non è stato possibile pubblicare.",
        });
      }
    } catch {
      setMessage({ ok: false, text: "Errore di rete: riprova." });
    } finally {
      setSaving(false);
    }
  };

  /** Salva o pubblica le sole sezioni storiche, senza toccare il resto. */
  const salvaHome = async (
    home: SezioniHome,
    stato: "bozza" | "pubblicata",
  ): Promise<boolean> => {
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/pages/${page}`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ content: corpoCompleto(home), stato }),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (!body?.ok) {
        setMessage({
          ok: false,
          text:
            response.status === 401
              ? "Serve un account superuser per salvare."
              : body?.error ?? "Non è stato possibile salvare.",
        });
        return false;
      }
      setMessage({
        ok: true,
        text:
          stato === "bozza"
            ? "Bozza salvata. I visitatori non la vedono: guardala con «Anteprima»."
            : "Pubblicato. La homepage è aggiornata.",
      });
      void load(page);
      return true;
    } catch {
      setMessage({ ok: false, text: "Errore di rete: riprova." });
      return false;
    }
  };

  const ripristinaVersione = async (versionId: string): Promise<boolean> => {
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/pages/${page}/ripristina`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ versionId }),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (!body?.ok) {
        setMessage({
          ok: false,
          text: body?.error ?? "Non è stato possibile ripristinare.",
        });
        return false;
      }
      setMessage({ ok: true, text: "Versione ripristinata e pubblicata." });
      void load(page);
      return true;
    } catch {
      setMessage({ ok: false, text: "Errore di rete: riprova." });
      return false;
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
              <p
                data-testid="pages-message"
                className={`mt-4 rounded-xl border px-4 py-3 text-[14px] ${
                  message.ok
                    ? "border-adm-ok-bordo bg-adm-ok-soft text-adm-ok"
                    : "border-adm-guasto-bordo bg-adm-guasto-soft text-adm-guasto"
                }`}
              >
                {message.text}
              </p>
            )}

            {/* ── Le sezioni storiche, in forma strutturata (voce 44, 13/8) ──
                Solo sulla homepage: Modelli e Galleria non hanno un registro
                di sezioni, ed è la voce 90 — non questa. */}
            {page === "home" && data.sezioniHome.length > 0 && (
              <AdminHomeSezioni
                adminKey={adminKey}
                sezioni={data.sezioniHome}
                lingue={data.lingue}
                immagini={data.immagini}
                versioni={data.history}
                modello={data.bozza?.home ?? data.content?.home ?? null}
                bozzaViva={data.bozzaViva}
                riscrittureVecchie={sections}
                onSalva={salvaHome}
                onRipristina={ripristinaVersione}
              />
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
                {data.sezioni.map((section) => (
                  <div key={section.id} data-testid={`pages-section-${section.id}`}>
                    <p className="text-[14.5px] font-medium text-adm-fg">
                      {section.label}
                    </p>
                    <input
                      type="text"
                      value={sections[section.id]?.heading ?? ""}
                      placeholder="titolo (vuoto = originale)"
                      data-testid={`section-heading-${section.id}`}
                      onChange={(event) =>
                        setSections({
                          ...sections,
                          [section.id]: {
                            ...sections[section.id],
                            heading: event.target.value,
                          },
                        })
                      }
                      className="mt-1 h-11 w-full rounded-lg border px-3 text-[16px]"
                    />
                    <textarea
                      value={sections[section.id]?.body ?? ""}
                      rows={2}
                      placeholder="testo (vuoto = originale)"
                      data-testid={`section-body-${section.id}`}
                      onChange={(event) =>
                        setSections({
                          ...sections,
                          [section.id]: {
                            ...sections[section.id],
                            body: event.target.value,
                          },
                        })
                      }
                      className="mt-1 w-full resize-y rounded-lg border px-3 py-2 text-[16px] leading-6"
                    />
                  </div>
                ))}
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
                // ⚠️ NON è `!blocks.length`. Quella condizione spegneva la
                // riscrittura delle sezioni: chi voleva solo cambiare un titolo
                // doveva prima **aggiungere una sezione che non gli serviva**
                // per poter premere questo pulsante. `qualcosaDaSalvare` usa la
                // regola del server, quindi basta che ci sia qualcosa da
                // salvare — blocco, riscrittura o sezione storica.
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
