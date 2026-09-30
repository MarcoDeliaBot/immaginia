"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {AlertTriangle, Gift, Loader, Lock, X} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useQuestXp } from "@/features/editor/hooks/use-quest-xp";
import { premioDelModello } from "@/features/editor/utils/premi-livello";


import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { ResponseType, useGetTemplates } from "@/features/projects/api/use-get-templates";
import type { BuiltinTemplate } from "@/features/editor/data/builtin-templates";
import { loadBuiltinTemplates } from "@/features/editor/utils/builtin-templates-lazy";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enQuest } from "@/lib/i18n/en-quest";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { logClientActivity } from "@/lib/activity-client";

// Il nome del livello del premio (`quest.level.*`) sta nel dizionario di
// Quest, fuori dal pacchetto iniziale (voce 32): chi lo mostra lo registra —
// stessa via della scheda Quest.
registraDizionarioExtra(enQuest);

// ── VOCE 141, tranche 1 (246) ──
// Le categorie del pannello: gli STESSI slug di /modelli, con le etichette
// del dizionario (i `title` di categorie.ts restano al sito: sono italiano
// fisso). La categoria della singola voce NON si salva da nessuna parte: la
// deduce il filtro dal formato, una sola regola per sito ed editor.
const CATEGORIE_PANELLO: { slug: string; chiave: TranslationKey }[] = [
  { slug: "post-instagram", chiave: "templates.cat.postInstagram" },
  { slug: "storie-e-reel", chiave: "templates.cat.storieReel" },
  { slug: "poster-e-volantini", chiave: "templates.cat.posterVolantini" },
  { slug: "presentazioni-e-banner", chiave: "templates.cat.presentazioniBanner" },
];

// h-11 = 44 px: il minimo toccabile, la misura che tiene a 390 px.
const classeChip = (attivo: boolean) =>
  cn(
    "inline-flex h-11 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors",
    attivo
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-background text-muted-foreground hover:bg-muted",
  );

interface TemplateSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const TemplateSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TemplateSidebarProps) => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall } = usePaywall();
  // VOCE 35 (incarico 230): l'XP decide il premio. Finché arriva nessuna
  // pill: un lucchetto che si apre in un lampo dice il contrario della verità.
  const { xp, isLoading: xpInArrivo } = useQuestXp();

  // Dialog a 3 vie (idea VistaCreate, Marco 19/7): il template può
  // SOSTITUIRE la pagina attuale oppure entrare come NUOVA PAGINA del
  // progetto (multi-pagina #35). "Non mostrare più" ricorda la scelta.
  const CHOICE_KEY = "imm-template-choice";
  const [pendingJson, setPendingJson] = useState<
    { json: string; daTemplatePro: boolean } | null
  >(null);
  const [remember, setRemember] = useState(false);
  // VOCE 141, tranche 1 (246): la ricerca e la categoria corrente. D2: il
  // filtro vive sul catalogo GIÀ CARICATO (28 built-in + 20 remoti) e il
  // conteggio lo dice; la ricerca nel database è di Gemello 2 (projects.ts).
  // Il valore «tutti» lo possiede il modulo del filtro (SLUG_TUTTI): qui una
  // copia letterale, perché lo stato nasce prima del modulo (che arriva col
  // gesto — un import statico lo riattaccherebbe all'apertura dell'editor).
  const SLUG_TUTTI = "tutti";
  const [ricerca, setRicerca] = useState("");
  const [categoria, setCategoria] = useState(SLUG_TUTTI);
  // (480) Il filtro è codice per un GESTO: arriva con import() quando il
  // gesto arriva — il primo tocco sulla casella o su un chip — non
  // all'apertura dell'editor. Finché non c'è: nessun filtro (la lista
  // intera, com'era) e nessun chip (senza conteggi non si mostrano).
  const [filtro, setFiltro] = useState<
    typeof import("@/features/editor/utils/template-filtro") | null
  >(null);
  const chiediFiltro = () => {
    if (!filtro) {
      import("@/features/editor/utils/template-filtro")
        .then(setFiltro)
        .catch(() => {});
    }
  };

  // ⚠️ IL FLAG È DICHIARATO DAL CHIAMANTE (voce 35, incarico 230), non letto
  // da una variabile globale: `applicaVincoliPro` (editor-file-io) lo riceve
  // qui. Un modello che entra per premio dichiara `daTemplatePro: false` —
  // sono contenuti Pro regalati, NON vincolati: se il flag fosse vero gli
  // oggetti nascono bloccati e il premio sarebbe finto. Per gli altri modelli
  // vale il valore con cui sempre hanno viaggiato (false: nessun cambio di
  // comportamento); se un domani il default diventasse true, il premio resta
  // vero perché la sua dichiarazione è scritta qui.
  const applyReplace = (json: string, daTemplatePro: boolean) => {
    editor?.loadJson(json, { daTemplatePro });
    logClientActivity("template.use", undefined, "replace");
  };
  const applyAsPage = (json: string, daTemplatePro: boolean) => {
    if (!editor?.addPage()) return; // limite pagine raggiunto
    // addPage naviga già alla pagina nuova (vuota); piccolo respiro per
    // lasciar finire il load asincrono di fabric prima di riempirla
    setTimeout(() => editor?.loadJson(json, { daTemplatePro }), 200);
    logClientActivity("template.use", undefined, "page");
  };
  const choose = (mode: "replace" | "page") => {
    if (!pendingJson) return;
    if (remember) {
      try {
        localStorage.setItem(CHOICE_KEY, mode);
      } catch {}
    }
    if (mode === "replace") applyReplace(pendingJson.json, pendingJson.daTemplatePro);
    else applyAsPage(pendingJson.json, pendingJson.daTemplatePro);
    setPendingJson(null);
  };

  const { data, isLoading, isError } = useGetTemplates({
    limit: "20",
    page: "1",
  });

  // CATALOGO BUILT-IN DIFFERITO (budget editor-open, chunk 8139): il payload
  // serializzato dei design built-in non è più importato staticamente qui —
  // altrimenti finiva in un chunk condiviso attribuito all'apertura editor.
  // Lo carichiamo con import() al montaggio del pannello (questo componente è
  // montato SOLO quando activeTool === "templates", cioè su gesto utente).
  // `null` = ancora in caricamento; `[]` non sarebbe distinguibile da "vuoto".
  const [builtins, setBuiltins] = useState<BuiltinTemplate[] | null>(null);
  const [builtinsError, setBuiltinsError] = useState(false);

  useEffect(() => {
    // `alive` evita il set-state dopo lo smontaggio (l'utente chiude il
    // pannello prima che l'import risolva): niente warning, niente leak.
    let alive = true;
    loadBuiltinTemplates()
      .then((list) => {
        if (alive) setBuiltins(list);
      })
      .catch(() => {
        // L'errore NON è inghiottito: alza il flag così la coda della lista
        // mostra il messaggio d'errore invece di un pannello muto.
        if (alive) setBuiltinsError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Built-in prima (una volta caricati), poi quelli remoti dal DB — senza
  // doppioni per id. Finché `builtins` è null la lista built-in è vuota e in
  // coda compare il loader: nessuna card built-in è cliccabile prima di essere
  // caricata, quindi nessun "primo clic" può andare perso.
  const loadedBuiltins = useMemo(() => builtins ?? [], [builtins]);
  // ── VOCE 192: LA RIGA GOVERNA ANCHE QUESTO PANNELLO ──
  // Era il limite dichiarato: un template rinominato in Gestione
  // template compariva qui col nome del file. Ora la riga del database
  // vince su nome e riserva; il json resta quello locale finché il modello
  // non viene aperto (resolveJson passa per la rotta, che legge la riga),
  // e la miniatura resta il file /templates/* versionato che già funziona.
  const remoti = useMemo(() => data ?? [], [data]);
  const templates = useMemo(
    () => [
      ...loadedBuiltins.map((b) => {
        const riga = remoti.find((r) => r.id === b.id);
        return riga
          ? { ...b, name: riga.name || b.name, isPro: riga.isPro ?? b.isPro }
          : b;
      }),
      ...remoti.filter(
        (remote) => !loadedBuiltins.some((b) => b.id === remote.id),
      ),
    ],
    [loadedBuiltins, remoti],
  );
  // VOCE 141, tranche 1 (246): il catalogo passa per il filtro puro; i chip
  // mostrano i conteggi sul catalogo INTERO, così si vede quanto resta fuori.
  const filtrati = useMemo(
    () =>
      filtro
        ? filtro.filtraTemplate(templates, { q: ricerca, categoria })
        : templates,
    [filtro, templates, ricerca, categoria],
  );
  const conteggi = useMemo(
    () => (filtro ? filtro.contaPerCategoria(templates) : {}),
    [filtro, templates],
  );

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Il json non è più nella lista template (taglio egress Neon 22/7): i
  // built-in ce l'hanno in locale, i remoti lo caricano su clic dal singolo
  // GET /templates/:id. Così aprire il pannello non scarica più i disegni di
  // tutti i template, ma solo quello scelto.
  const [busyId, setBusyId] = useState<string | null>(null);
  const resolveJson = async (tpl: {
    id: string;
    json?: string;
  }): Promise<string | null> => {
    if (typeof tpl.json === "string" && tpl.json) return tpl.json;
    try {
      const res = await fetch(`/api/projects/templates/${tpl.id}`);
      // 402 = «serve l'abbonamento» (controllo nel server dal 2/8). Senza
      // questo ramo il clic non farebbe nulla e sembrerebbe un guasto: il
      // `if (template.isPro && shouldBlock)` sopra copre solo il caso in cui
      // il client SA già che è riservato.
      if (res.status === 402) {
        triggerPaywall();
        return null;
      }
      if (!res.ok) return null;
      const body = await res.json();
      return typeof body?.data?.json === "string" ? body.data.json : null;
    } catch {
      return null;
    }
  };

  const onClick = async (template: {
    id: string;
    isPro: boolean | null;
    json?: string;
  }) => {
    // VOCE 35 (incarico 230): il premio apre PRIMA del paywall. Il Pro vero
    // resta coperto da `shouldBlock`; un modello del pacchetto con XP BASTANTI
    // passa anche senza abbonamento — e senza rete (xp 0) il lucchetto resta.
    const premio = premioDelModello(template.id, xp);
    if (template.isPro && shouldBlock && !premio?.sbloccato) {
      triggerPaywall();
      return;
    }
    if (busyId) return;
    setBusyId(template.id);
    const json = await resolveJson(template);
    setBusyId(null);
    if (!json) return;
    // scelta memorizzata → applica senza chiedere
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(CHOICE_KEY);
    } catch {}
    // La scelta memorizzata salta il dialog, non la dichiarazione del flag
    // (voce 35): anche qui è falso, sempre.
    if (saved === "replace") return applyReplace(json, false);
    if (saved === "page") return applyAsPage(json, false);
    setPendingJson({
      json,
      // Vedi il commento a `applyReplace`: il premio DEVE dichiarare falso.
      daTemplatePro: false,
    });
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "templates" ? "visible" : "hidden",
      )}
    >
      {/* Dialog Sostituisci / Aggiungi come pagina (stile VistaCreate) */}
      {pendingJson && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--sovrapposizione)] p-4">
          <div
            data-testid="tpl-dialog"
            className="w-full max-w-[440px] rounded-2xl bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[17px] font-semibold text-foreground">
                {t("templates.dialog.title")}
              </h3>
              <button
                type="button"
                aria-label="close"
                onClick={() => setPendingJson(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1.5 text-min leading-snug text-muted-foreground">
              {t("templates.dialog.desc")}
            </p>
            <label className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground select-none">
              <input
                type="checkbox"
                data-testid="tpl-remember"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-4 accent-[#7C3AED]"
              />
              {t("common.dontShowAgain")}
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                data-testid="tpl-add-page"
                onClick={() => choose("page")}
              >
                {t("templates.addAsPage")}
              </Button>
              <Button
                type="button"
                data-testid="tpl-replace"
                onClick={() => choose("replace")}
              >
                {t("templates.replace")}
              </Button>
            </div>
          </div>
        </div>
      )}
      <ToolSidebarHeader
        title={t("templates.title")}
        description={t("templates.desc")}
      />
      {/* I built-in ci sono sempre: loader/errore solo come nota in coda */}
      <ScrollArea>
        <div className="p-4">
          <input
            type="search"
            value={ricerca}
            onChange={(e) => setRicerca(e.target.value)}
            onFocus={chiediFiltro}
            placeholder={t("templates.search")}
            aria-label={t("templates.search")}
            data-testid="template-search"
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-[16px] outline-none transition focus:border-primary/50"
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="template-cat-tutti"
              aria-pressed={categoria === SLUG_TUTTI}
              onClick={() => {
                chiediFiltro();
                setCategoria(SLUG_TUTTI);
              }}
              className={classeChip(categoria === SLUG_TUTTI)}
            >
              {t("templates.cat.tutti")} ({templates.length})
            </button>
            {filtro &&
              CATEGORIE_PANELLO.filter((c) => (conteggi[c.slug] ?? 0) > 0).map((c) => (
              <button
                key={c.slug}
                type="button"
                data-testid={`template-cat-${c.slug}`}
                aria-pressed={categoria === c.slug}
                onClick={() => {
                  chiediFiltro();
                  setCategoria(categoria === c.slug ? SLUG_TUTTI : c.slug);
                }}
                className={classeChip(categoria === c.slug)}
              >
                {t(c.chiave)} ({conteggi[c.slug] ?? 0})
              </button>
            ))}
          </div>
          <p
            data-testid="template-count"
            className="mt-2 text-min text-muted-foreground"
          >
            {t("templates.count", { n: filtrati.length })}
          </p>
          <div className="grid grid-cols-2 gap-4">
            {filtrati.map((template) => {
              // VOCE 35 (incarico 230): il premio si calcola qui e nel clic
              // dalla STESSA funzione pura — due strade, una regola.
              const premio = premioDelModello(template.id, xp);
              return (
                <div key={template.id}>
                <button
                  // ⚠️ Un nome stabile per la card: le prove la cercavano per
                  // forma o per posizione, e qualunque ritocco al riquadro le
                  // faceva sbagliare bersaglio in silenzio.
                  data-testid="template-card"
                  data-template-id={template.id}
                  style={{
                    aspectRatio: `${template.width}/${template.height}`
                  }}
                  onClick={() => onClick(template)}
                  disabled={busyId !== null}
                  className="relative w-full group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border disabled:cursor-wait"
                >
                  <TemplateThumb
                    url={template.thumbnailUrl}
                    alt={template.name || "Template"}
                  />
                  {busyId === template.id && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-palcoscenico/40">
                      <Loader className="size-5 text-primary-foreground animate-spin" />
                    </div>
                  )}
                  {template.isPro && (
                    <div className="absolute top-2 right-2 size-8 items-center flex justify-center bg-palcoscenico/50 rounded-full">
                      <SegnoPro taglia="m" />
                    </div>
                  )}
                  {premio && !xpInArrivo && (
                    <div
                      data-testid="template-premio"
                      className="absolute top-2 left-2 z-10 flex max-w-[calc(100%-3.5rem)] items-start gap-1 rounded-2xl bg-palcoscenico/85 px-1.5 py-0.5 text-[10px] leading-tight text-primary-foreground whitespace-normal"
                    >
                      {premio.sbloccato ? (
                        <Gift className="size-3 shrink-0" />
                      ) : (
                        <Lock className="size-3 shrink-0" />
                      )}
                      <span>
                        {premio.sbloccato
                          ? t("templates.premio.sbloccato")
                          : t("templates.premio.bloccato", {
                              livello: t(
                                premio.pacchetto.livello as TranslationKey,
                              ),
                            })}
                      </span>
                    </div>
                  )}
                </button>
                {/* VOCE 141, tranche 1 (246): il nome sotto la card, SEMPRE
                    visibile — la striscia al passaggio era muta da telefono,
                    dove il passaggio del mouse non esiste. Una riga, troncata. */}
                <div
                  data-testid="template-name"
                  className="mt-1 truncate text-min text-muted-foreground"
                >
                  {template.name}
                </div>
                </div>
              )
            })}
          </div>
          {filtrati.length === 0 && templates.length > 0 && (
            <p
              data-testid="template-empty"
              className="py-6 text-center text-min text-muted-foreground"
            >
              {t("templates.empty")}
            </p>
          )}
          {(isLoading || builtins === null) && (
            <div className="flex items-center justify-center py-4">
              <Loader className="size-4 text-muted-foreground animate-spin" />
            </div>
          )}
          {(isError || builtinsError) && (
            <div className="flex items-center justify-center gap-x-2 py-4">
              <AlertTriangle className="size-3.5 text-muted-foreground" />
              <p className="text-muted-foreground text-xs">
                {t("templates.loadError")}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};


/**
 * VOCE 144-D — L'anteprima di un template che non arriva non deve rompere il
 * pannello: dice «anteprima non disponibile» e il template resta cliccabile.
 * Un'immagine rotta che nessuno vede è un template che nessuno apre.
 */
function TemplateThumb({ url, alt }: { url?: string; alt: string }) {
  const [errore, setErrore] = useState(false);
  if (!url) {
    return (
      <div
        data-testid="template-thumb-mancante"
        className="flex h-full items-center justify-center bg-muted/50"
      >
        <span className="text-center text-[11px] leading-tight text-muted-foreground px-2">
          anteprima in preparazione
        </span>
      </div>
    );
  }
  if (errore) {
    // Voce 144-D (18/8): il ripiego DISTINGUE e SEGNALA, non nasconde.
    // Un asset nostro che manca («/templates/…») e' un fatto nostro e va
    // riparato; un URL remoto guasto e' un fatto del mondo e la scheda lo
    // dice col suo indirizzo, cosi' chi legge puo' verificarlo. In entrambi
    // i casi il template resta cliccabile: l'anteprima non e' il template.
    const nostro = url.startsWith("/");
    return (
      <div
        data-testid="template-thumb-rotta"
        className="flex h-full items-center justify-center bg-muted/50"
      >
        <span className="text-center text-[11px] leading-tight text-muted-foreground px-2">
          {nostro ? "asset mancante: " : "URL remoto non raggiungibile: "}
          <span className="break-all" data-testid="template-thumb-url">
            {url.slice(0, 80)}
          </span>
        </span>
      </div>
    );
  }
  return (
    <Image
      fill
      src={url}
      alt={alt}
      className="object-cover"
      data-testid="template-thumb-img"
      onError={() => {
        console.warn("[template] anteprima non caricata:", url);
        setErrore(true);
      }}
    />
  );
}
