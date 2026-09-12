"use client";

// Dashboard V2 — vista progetti PURA (nessuna query dentro): card con
// ANTEPRIMA vera, griglia/lista, ordinamento, tab Attivi/Archiviati,
// rinomina inline, menu azioni al hover. Testabile in isolamento.
import React, { useEffect, useState } from "react";
import { tempoRelativo } from "@/lib/tempo-relativo";
// La regola sta in un posto solo, pura e provata con nove unitarie: qui si
// mostra soltanto il numero che decide lei.
import { giorniRimastiCestino } from "@/lib/cestino";
import {
  Archive,
  ArchiveRestore,
  CopyIcon,
  EyeOff,
  FileIcon,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  Globe,
  FileSpreadsheet,
  LayoutGrid,
  LayoutTemplate,
  List,
  MoreHorizontal,
  Pencil,
  CheckSquare,
  Sparkles,
  Star,
  Trash,
  X,
} from "lucide-react";

import { useI18n, TranslationKey } from "@/lib/i18n";
import { filtraPerVista, sezioniDi } from "@/features/dashboard/project-views";
import { FilterBar } from "@/app/(dashboard)/filter-bar";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import dynamic from "next/dynamic";

// Il pannello delle SERIE apre solo al clic di un progetto con serie attiva
// (voce 82: non paghi al primo carico ciò che usi dopo): next/dynamic con
// ssr:false, l'idioma di casa (incarico 75, blocco errore dell'editor).
const SeriePannello = dynamic(
  () => import("@/features/serie/serie-pannello").then((m) => m.SeriePannello),
  { ssr: false },
);
import { ProjectPagePreview } from "./project-page-preview";
import { ThumbImg } from "./thumb-img";
// Anche il menu rapido delle card arriva solo alla selezione: fuori dal
// primo carico (voce 82).
const CardQuickActions = dynamic(
  () => import("./card-quick-actions").then((m) => m.CardQuickActions),
  { ssr: false },
);
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

export interface ProjectItem {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnailUrl?: string | null;
  /** JSON canvas/envelope usato solo on-demand per le anteprime multi-pagina. */
  json?: string | null;
  archived?: boolean | null;
  folderId?: string | null;
  /** Dettagli-card alla Canva (calcolati dal chiamante, zero DB) */
  pagesCount?: number;
  folderName?: string | null;
  starred?: boolean | null;
  /** Social S1: il progetto ha uno snapshot pubblico attivo (badge "Pubblico") */
  isPublic?: boolean;
  /**
   * Il progetto è di qualcun ALTRO ed è stato condiviso con me (29/7, voce 1).
   * Facoltativo perché arriva da una chiamata a parte (`useSharedWithMe`) che
   * può non aver ancora risposto: assente significa «non ancora saputo», e la
   * vista «Condivisi» semplicemente non lo mostra finché non si sa.
   */
  sharedWithMe?: boolean;
  /** Pubblicazione come template dinamico, gestibile soltanto dagli admin. */
  isTemplate?: boolean | null;
  updatedAt: string | Date;
  /**
   * Quando e' stato buttato nel cestino (voce 79, 7/8). `null` = non e' nel
   * cestino. Il server lo manda **da sempre** nella lista; era questo tipo,
   * scritto a mano, a non dichiararlo — quindi il conto alla rovescia non
   * poteva esistere per un dato che c'era gia'.
   */
  deletedAt?: string | Date | null;
}

/** Tipo dedotto dal formato (badge sulla card) — meglio di Canva: automatico */
export const projectKind = (w: number, h: number): TranslationKey | null => {
  if (!w || !h) return null;
  const r = w / h;
  if (w === 794 && h === 1123) return "dash.preset.a4";
  if (Math.abs(r - 1) < 0.02) return "dash.preset.post";
  if (Math.abs(r - 9 / 16) < 0.03) return "dash.preset.story";
  if (Math.abs(r - 16 / 9) < 0.03) return "dash.preset.presentation";
  if (Math.abs(r - 1200 / 628) < 0.05) return "dash.preset.card";
  if (Math.abs(r - 3 / 4) < 0.03) return "dash.preset.poster";
  return null;
};

export interface FolderItem {
  id: string;
  name: string;
}

export type ViewMode = "grid" | "list";
export type SortMode = "recent" | "oldest" | "name";
export type TabMode = "active" | "archived" | "trash";

/**
 * Le cinque viste del riferimento. Non sostituiscono i filtri: sono il modo in
 * cui si guarda il proprio lavoro, mentre Archiviati e Cestino sono stati di
 * archiviazione e vivono dentro «Filtra».
 */
export type ViewTab = "all" | "recent" | "starred" | "shared" | "published";
export const VISTE: { id: ViewTab; key: TranslationKey }[] = [
  { id: "all", key: "dash.tab.all" },
  { id: "recent", key: "dash.tab.recent" },
  { id: "starred", key: "dash.tab.starred" },
  { id: "shared", key: "dash.tab.shared" },
  { id: "published", key: "dash.tab.published" },
];

interface ProjectsViewProps {
  items: ProjectItem[];
  loading?: boolean;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  sort: SortMode;
  onSortChange: (s: SortMode) => void;
  tab: TabMode;
  onTabChange: (t: TabMode) => void;
  /** Vista corrente fra le cinque del riferimento. */
  view2: ViewTab;
  onView2Change: (v: ViewTab) => void;
  searchActive?: boolean;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onArchive: (id: string, archived: boolean) => void;
  // Cartelle (Fase 2)
  folders: FolderItem[];
  activeFolder: string | null;
  onFolderChange: (id: string | null) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onMoveToFolder: (projectId: string, folderId: string | null) => void;
  // Preferiti (Fase 2b)
  starFilter: boolean;
  onStarFilterChange: (v: boolean) => void;
  onToggleStar: (id: string, starred: boolean) => void;
  // Cestino (Fase 2b)
  onRestore: (id: string) => void;
  // Social S1: pubblica / ritira lo snapshot pubblico del progetto
  onPublish?: (id: string) => void;
  onUnpublish?: (id: string) => void;
  canManageTemplates?: boolean;
  onTemplateChange?: (id: string, enabled: boolean) => void;
  // Filtro per tipo/formato — automatico, meglio di Canva (Fase 2b)
  kindFilter: string | null;
  onKindFilterChange: (k: string | null) => void;
}

const Thumb = ({ p }: { p: ProjectItem }) => {
  const { t } = useI18n();
  const ratio = p.width && p.height ? p.width / p.height : 3 / 4;
  return (
    <div // Anteprima piu' grande (27/7, Cockpit 3): una colonna in meno e un
    // riquadro piu' alto. Il contenuto E' l'interfaccia — su una griglia da
    // quattro colonne le anteprime erano francobolli, e per capire quale fosse
    // il volantino giusto bisognava leggere il titolo invece di guardarlo.
    className="relative flex w-full aspect-[4/5] items-center justify-center overflow-hidden rounded-t-[14px] bg-[#f5f6fa]">
      {p.isPublic && (
        <span
          data-testid="public-badge"
          className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-emerald-500/95 text-primary-foreground text-[11.5px] font-semibold shadow-sm backdrop-blur"
        >
          <Globe className="size-3" />
          {t("dash.public")}
        </span>
      )}
      {p.thumbnailUrl ? (
        <ThumbImg
          src={p.thumbnailUrl}
          alt={p.name}
          // COVER o CONTAIN secondo il formato (27/7, correttivo).
          // `cover` fisso riempiva la card ma **tagliava**: un 1920×1080 dentro
          // un riquadro 4:5 perdeva meta' del disegno, e un post con «-50%»
          // grande mostrava «50%». Un'anteprima che mente su cosa contiene e'
          // peggio di una con un bordo.
          // Verticali e quadrati riempiono (lo spazio morto sarebbe minimo);
          // gli orizzontali si vedono interi su sfondo coerente.
          className={cn(
            "transition-transform duration-200 group-hover:scale-[1.03]",
            // Solo i verticali VERI riempiono: il riquadro e' 4:5 (0,8), quindi
            // riempie senza tagliare soltanto chi gli somiglia. Un quadrato
            // dentro 4:5 perde i fianchi — e infatti «-50%» si leggeva «50%».
            ratio <= 0.85
              ? "h-full w-full object-cover"
              : "max-h-[88%] w-[92%] rounded-[4px] object-contain shadow-sm",
          )}
        />
      ) : (
        // segnaposto elegante per i progetti salvati prima delle anteprime
        <div
          className="rounded-sm shadow-sm border border-violet-200/60 bg-gradient-to-br from-violet-50 to-fuchsia-50 flex flex-col items-center justify-center gap-1 text-violet-400 transition-transform duration-200 group-hover:scale-[1.04]"
          style={{
            aspectRatio: `${ratio}`,
            ...(ratio >= 1 ? { width: "78%" } : { height: "82%" }),
          }}
        >
          <Sparkles className="size-6" />
          <span className="text-min font-medium">
            {p.width} × {p.height}
          </span>
        </div>
      )}
      <ProjectPagePreview project={p} />
    </div>
  );
};

export const ProjectsView = (props: ProjectsViewProps) => {
  const { t, lang } = useI18n();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renameFolder, setRenameFolder] = useState<{ id: string; name: string } | null>(null);
  // Selezione multipla (Fase 2): modalità + set di id selezionati
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggleSel = (id: string) =>
    setSel((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const exitSelect = () => {
    setSelecting(false);
    setSel(new Set());
  };

  // ── LE CINQUE VISTE ADESSO FILTRANO DAVVERO (29/7, voce 1) ────────────────
  // Fino a ieri `props.view2` serviva SOLO a colorare la linguetta attiva:
  // premere «Pubblicati» accendeva il bottone e lasciava l'elenco identico.
  // Il comando c'era, si vedeva, rispondeva — e non faceva niente. Regola e
  // prove stanno in `features/dashboard/project-views.ts`, fuori di qui,
  // perché una regola di selezione si verifica con una tabella di casi.
  //
  // `Date.now()` una volta sola per render: chiamarlo dentro il filtro
  // significherebbe che due progetti sullo stesso schermo vengono giudicati
  // rispetto a due istanti diversi.
  const adesso = Date.now();
  const items = filtraPerVista(props.items, props.view2, adesso);
  // Le sezioni valgono solo in «Tutti»: dentro una vista già ristretta
  // raggrupperebbero un elenco che l'utente ha appena finito di restringere.
  const { sezioni, avanzano } =
    props.view2 === "all" ? sezioniDi(items, adesso) : { sezioni: [], avanzano: items };
  // Una riga della griglia è un titolo di sezione oppure un progetto. Titoli e
  // schede stanno nella STESSA griglia: vedi il commento sopra la mappa.
  const righeGriglia: (
    | { titolo: TranslationKey; id: string }
    | { p: ProjectItem }
  )[] = [
    ...sezioni.flatMap((s) => [
      { titolo: s.titolo, id: s.id },
      ...s.progetti.map((p) => ({ p })),
    ]),
    ...avanzano.map((p) => ({ p })),
  ];

  // Se una ricerca o un filtro nasconde una card, non lasciare selezioni
  // invisibili che potrebbero ricevere un'azione in blocco per errore.
  useEffect(() => {
    const visibleIds = new Set(props.items.map((project) => project.id));
    setSel((current) => {
      const next = new Set([...current].filter((id) => visibleIds.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [props.items]);
  const bulk = (fn: (id: string) => void) => {
    sel.forEach(fn);
    setSel(new Set());
  };

  const commitRenameFolder = () => {
    if (!renameFolder) return;
    const name = renameFolder.name.trim();
    setRenameFolder(null);
    if (name) props.onRenameFolder(renameFolder.id, name);
  };

  const commitNewFolder = () => {
    const name = newFolderName.trim();
    setNewFolderOpen(false);
    setNewFolderName("");
    if (name) props.onCreateFolder(name);
  };

  // ───────────────────────────────────────────────────────────────────────────
  // «2 ORE FA» NON SI PUO' SCRIVERE SUL SERVER (30/7).
  //
  // `formatDistanceToNow` legge l'orologio nell'istante del render. Il server ne
  // ha uno, il browser ne ha un altro, e fra i due passa abbastanza tempo perche'
  // «meno di un minuto fa» diventi «circa un minuto fa». Per React quella e' una
  // pagina diversa: butta via l'HTML arrivato dal server e ridisegna tutto —
  // errore #418, che in produzione si vede solo come un lampo.
  //
  // L'ho trovato mentre aggiungevo una prova che contava gli errori JS su
  // `/dev/dashboard-preview`: li' la pagina e' prerenderizzata, quindi l'ora del
  // server e' quella della BUILD e lo scarto e' garantito. Un errore che c'era
  // gia' e che nessuna prova guardava.
  //
  // La cura e' quella canonica: al primo giro il browser disegna ESATTAMENTE
  // quello che ha disegnato il server (niente), e la data compare subito dopo,
  // quando un orologio solo — il suo — puo' rispondere.
  // ───────────────────────────────────────────────────────────────────────────
  const [orologio, setOrologio] = useState(false);
  useEffect(() => setOrologio(true), []);

  // ⚠️ 8/8, voce 82: qui c'era `date-fns`. Due cose sbagliate in una riga —
  // pesava nel pacchetto iniziale della pagina più pesante del sito, e
  // caricava **una sola** lingua: chi aveva l'interfaccia in tedesco o in
  // polacco leggeva «about 2 hours ago» in inglese. `Intl` sta già nel browser
  // e le conosce tutte e trentadue. Il perché sta in `lib/tempo-relativo.ts`.
  const when = (d: string | Date) => (orologio ? tempoRelativo(d, lang) : "");

  // ── IL CONTO ALLA ROVESCIA DEL CESTINO (voce 79, 7/8) ─────────────────────
  //
  // Marco: «i prodotti che sono nel cestino vengano cancellati dopo 60 giorni».
  // Questa riga e' la META' CHE VIENE PRIMA: cancellare i dati di qualcuno a
  // scadenza senza che lui lo sappia non e' pulizia, e' una perdita a sorpresa.
  // La scadenza si deve vedere **finche' c'e' ancora tempo per recuperare**.
  //
  // ⚠️ USA `orologio` come la data qui sopra, e per lo stesso motivo: dipende
  // da «adesso», quindi il server e il browser calcolerebbero numeri diversi e
  // React segnalerebbe un disallineamento. Prima del montaggio non si scrive
  // niente; subito dopo compare, quando un orologio solo — quello di chi
  // guarda — puo' rispondere.
  //
  // ⛔ E DICE IL VERO ANCHE OGGI CHE NIENTE VIENE CANCELLATO: il conto parte
  // dal giorno in cui questo avviso e' andato online, quindi il primo progetto
  // che puo' sparire lo fara' il 6 ottobre 2026. Non e' una promessa in
  // anticipo: e' l'orologio che parte adesso, ed e' il motivo per cui questa
  // riga esce PRIMA del codice che cancella.
  const ContoCestino = ({ deletedAt }: { deletedAt?: string | Date | null }) => {
    if (!orologio || !deletedAt) return null;
    const giorni = giorniRimastiCestino(deletedAt, new Date());
    if (giorni === null) return null;
    return (
      <p
        className="text-min leading-[1.4] font-medium text-amber-700"
        data-testid="conto-cestino"
        // ⚠️ IL NUMERO ANCHE COME ATTRIBUTO, e non e' ridondanza (7/8).
        // La prima versione della prova leggeva il TESTO e cercava «si cancella
        // fra N giorni»: verde qui, ROSSA IN CI — sul runner il browser e'
        // inglese, il dizionario carica «Deleted in 60 days», e l'asserzione
        // non trovava niente. La funzione era giusta; la prova era agganciata a
        // una parola tradotta. E' esattamente la trappola del 27/7 con
        // `aria-label="menu"`, scritta in CLAUDE.md e ripetuta lo stesso.
        // Il testo resta per le persone; il numero, che e' la cosa che una
        // prova deve misurare, vive qui e non cambia con la lingua.
        data-giorni={giorni}
      >
        {giorni === 0
          ? t("dash.trash.oggi")
          : giorni === 1
            ? t("dash.trash.domani")
            : t("dash.trash.fra", { n: String(giorni) })}
      </p>
    );
  };

  const commitRename = (id: string) => {
    const name = draft.trim();
    setRenaming(null);
    if (name) props.onRename(id, name);
  };

  const startRename = (p: ProjectItem) => {
    setDraft(p.name);
    setRenaming(p.id);
  };

  const [serieProgetto, setSerieProgetto] = useState<ProjectItem | null>(null);
  const Menu = ({ p }: { p: ProjectItem }) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          // Era `aria-label="menu"`: inglese fisso su trentadue lingue, e
          // «menu» da solo non dice menu di che cosa. (27/7)
          aria-label={t("dash.quick.more")}
          // E un identificatore stabile per le prove: agganciarle al TESTO
          // significa che tradurre una parola rompe quattro file di test senza
          // dare nessun errore — e' successo esattamente cosi' il 27/7.
          data-testid="card-menu"
          className="size-8 rounded-full bg-card/90 shadow-sm hover:bg-card"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {props.tab === "trash" ? (
          <>
            <DropdownMenuItem onClick={() => props.onRestore(p.id)} data-testid="trash-restore">
              <ArchiveRestore className="size-4 mr-2" /> {t("dash.action.restore")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => props.onDelete(p.id)}
            >
              <Trash className="size-4 mr-2" /> {t("dash.action.deleteForever")}
            </DropdownMenuItem>
          </>
        ) : (
          <>
        <DropdownMenuItem onClick={() => startRename(p)}>
          <Pencil className="size-4 mr-2" /> {t("dash.action.rename")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setSerieProgetto(p)} data-testid="card-menu-serie">
          <FileSpreadsheet className="size-4 mr-2" /> {t("serie.titolo")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => props.onDuplicate(p.id)}>
          <CopyIcon className="size-4 mr-2" /> {t("dash.action.duplicate")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => props.onArchive(p.id, !p.archived)}>
          {p.archived ? (
            <>
              <ArchiveRestore className="size-4 mr-2" /> {t("dash.action.restore")}
            </>
          ) : (
            <>
              <Archive className="size-4 mr-2" /> {t("dash.action.archive")}
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger data-testid="move-to-folder">
            <FolderInput className="size-4 mr-2" /> {t("dash.action.moveToFolder")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {p.folderId && (
              <DropdownMenuItem onClick={() => props.onMoveToFolder(p.id, null)}>
                <X className="size-4 mr-2" /> {t("dash.folder.none")}
              </DropdownMenuItem>
            )}
            {props.folders
              .filter((f) => f.id !== p.folderId)
              .map((f) => (
                <DropdownMenuItem
                  key={f.id}
                  onClick={() => props.onMoveToFolder(p.id, f.id)}
                >
                  <FolderIcon className="size-4 mr-2" /> {f.name}
                </DropdownMenuItem>
              ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setNewFolderOpen(true)}>
              <FolderPlus className="size-4 mr-2" /> {t("dash.folder.new")}
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {(props.onPublish || props.onUnpublish) && (
          <>
            <DropdownMenuSeparator />
            {/* mostra SOLO l'azione pertinente in base allo stato pubblico */}
            {!p.isPublic && props.onPublish && (
              <DropdownMenuItem
                onClick={() => props.onPublish!(p.id)}
                data-testid="publish-design"
              >
                <Globe className="size-4 mr-2 text-marchio-testo" /> {t("social.publish")}
              </DropdownMenuItem>
            )}
            {p.isPublic && props.onUnpublish && (
              <DropdownMenuItem
                onClick={() => props.onUnpublish!(p.id)}
                data-testid="unpublish-design"
              >
                <EyeOff className="size-4 mr-2" /> {t("social.unpublish")}
              </DropdownMenuItem>
            )}
          </>
        )}
        {props.canManageTemplates && props.onTemplateChange && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              data-testid={p.isTemplate ? "remove-template" : "make-template"}
              onClick={() => props.onTemplateChange!(p.id, !p.isTemplate)}
            >
              <LayoutTemplate className="size-4 mr-2 text-marchio-testo" />
              {p.isTemplate
                ? t("dash.action.removeTemplate")
                : t("dash.action.makeTemplate")}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => props.onDelete(p.id)}
          data-testid="move-to-trash"
        >
          <Trash className="size-4 mr-2" /> {t("dash.action.trash")}
        </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const NameBlock = ({ p, center }: { p: ProjectItem; center?: boolean }) =>
    selecting ? (
      <p
        className={cn("text-sm font-medium truncate", center && "text-center")}
        data-testid="project-name"
      >
        {p.name}
      </p>
    ) : renaming === p.id ? (
      <Input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commitRename(p.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commitRename(p.id);
          if (e.key === "Escape") setRenaming(null);
        }}
        onClick={(e) => e.stopPropagation()}
        className="h-7 text-sm"
      />
    ) : (
      // clic sul NOME = rinomina al volo (richiesta Marco 18/7)
      <p
        className={cn(
          "text-sm font-medium truncate cursor-text hover:underline decoration-dotted underline-offset-2",
          center && "text-center",
        )}
        title={t("dash.action.rename")}
        data-testid="project-name"
        onClick={(e) => {
          e.stopPropagation();
          startRename(p);
        }}
      >
        {p.name}
      </p>
    );

  return (
    <div className="space-y-4" data-testid="projects-view">
      {/* barra controlli · appiccicata in alto (27/7, Cockpit 3): scorrendo un
          elenco lungo, i comandi restano raggiungibili invece di costringere a
          risalire fino in cima per cambiare una scheda. */}
      <div className="sticky top-0 z-20 -mx-1 flex min-w-0 flex-wrap items-center gap-2 border-b border-transparent bg-card/95 px-1 py-2 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <h3 className="mr-auto w-full font-semibold text-lg sm:w-auto">{t("dash.recent")}</h3>
        {/* TAB DEL RIFERIMENTO (27/7, correttivo): Tutti · Recenti · Preferiti ·
            Condivisi · Pubblicati. Prima erano Attivi/Archiviati/Cestino —
            categorie di ARCHIVIAZIONE, non modi di guardare il proprio lavoro:
            «Cestino» come scheda primaria della schermata iniziale dice che il
            posto dove si buttano le cose vale quanto quello dove si creano.
            Archiviati e Cestino restano raggiungibili da «Filtra», dove
            appartengono. */}
        <div
          data-testid="project-tabs"
          className="flex max-w-full overflow-x-auto rounded-full border bg-muted p-0.5"
        >
          {VISTE.map((vista) => {
            const attiva = props.view2 === vista.id;
            return (
              <button
                key={vista.id}
                type="button"
                data-testid={`tab-${vista.id}`}
                onClick={() => {
                  exitSelect();
                  props.onView2Change(vista.id);
                }}
                className={cn(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition",
                  attiva
                    ? "bg-primary/15 text-marchio-testo shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(vista.key)}
              </button>
            );
          })}
        </div>
        {/* ── FILTRA E ORDINA (27/7, Cockpit 3) ──
            Al posto del menu a tendina del formato e di quello
            dell'ordinamento, che stavano in fila con altri otto controlli.
            Dieci comandi affiancati non si leggono come dieci scelte: si
            leggono come rumore. Il conto dei filtri attivi e le etichette di
            QUALI sono la difesa contro il rischio che si crea nascondendoli. */}
        <FilterBar
          tab={props.tab}
          onTabChange={(t) => {
            exitSelect();
            props.onTabChange(t);
          }}
          filters={{
            kind: props.kindFilter ?? null,
            starred: props.starFilter,
            folder: props.activeFolder,
            search: "",
          }}
          onFiltersChange={(f) => {
            exitSelect();
            props.onKindFilterChange(f.kind);
            props.onStarFilterChange(f.starred);
            props.onFolderChange(f.folder);
          }}
          sort={props.sort}
          onSortChange={props.onSortChange}
          folders={props.folders.map((f) => ({ id: f.id, name: f.name }))}
        />
        {/* selezione multipla */}
        <button
          type="button"
          data-testid="select-toggle"
          onClick={() => (selecting ? exitSelect() : setSelecting(true))}
          className={cn(
            "h-11 rounded-md border px-2.5 text-[13px] font-medium inline-flex items-center gap-1.5 transition sm:h-8 sm:text-xs",
            selecting
              ? "bg-primary/10 border-primary/40 text-marchio-testo"
              : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          <CheckSquare className="size-3.5" />
          {t("dash.select")}
        </button>
        {/* griglia/lista */}
        <div className="flex rounded-md border overflow-hidden">
          {(
            [
              ["grid", LayoutGrid],
              ["list", List],
            ] as [ViewMode, typeof LayoutGrid][]
          ).map(([mode, Icon]) => (
            <button
              key={mode}
              type="button"
              aria-label={mode}
              data-testid={`view-${mode}`}
              onClick={() => props.onViewChange(mode)}
              className={cn(
                "flex size-11 items-center justify-center transition sm:size-8",
                props.view === mode
                  ? "bg-primary/10 text-marchio-testo"
                  : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {/* cartelle: chips filtro (Fase 2) + Preferiti (2b) */}
      {/* Le cartelle NON sono una seconda fila di tab (27/7, correttivo): il
          chip «Tutti i progetti» ripeteva la vista «Tutti» qui sopra, e due
          controlli che dicono la stessa cosa fanno dubitare di entrambi.
          Resta una riga discreta con le sole cartelle vere. */}
      <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0" data-testid="folder-chips">
        <button
          type="button"
          data-testid="folder-all"
          onClick={() => {
            exitSelect();
            props.onFolderChange(null);
          }}
          className={cn(
            "h-10 shrink-0 rounded-full border px-3 text-[13px] font-medium transition sm:h-7 sm:text-xs",
            props.activeFolder === null
              ? "bg-primary/10 border-primary/30 text-marchio-testo"
              : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          {t("dash.folder.all")}
        </button>
        {props.folders.map((f) => (
          <span key={f.id} className="inline-flex">
            <button
              type="button"
              data-testid={`folder-chip-${f.name}`}
              onClick={() => {
                exitSelect();
                props.onFolderChange(f.id);
              }}
              className={cn(
                "h-10 shrink-0 rounded-full border pl-2.5 text-[13px] font-medium transition inline-flex items-center gap-1.5 sm:h-7 sm:text-xs",
                props.activeFolder === f.id
                  ? "bg-primary/10 border-primary/30 text-marchio-testo pr-1.5"
                  : "bg-card text-muted-foreground hover:text-foreground pr-2.5",
              )}
            >
              <FolderIcon className="size-3.5" />
              {f.name}
              {props.activeFolder === f.id && (
                <>
                  <span
                    role="button"
                    aria-label={t("dash.folder.rename")}
                    data-testid="folder-rename"
                    className="rounded-full hover:bg-primary/15 p-0.5"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRenameFolder({ id: f.id, name: f.name });
                    }}
                  >
                    <Pencil className="size-3" />
                  </span>
                  <span
                    role="button"
                    aria-label={t("dash.folder.delete")}
                    className="rounded-full hover:bg-primary/15 p-0.5"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onDeleteFolder(f.id);
                    }}
                  >
                    <Trash className="size-3" />
                  </span>
                </>
              )}
            </button>
          </span>
        ))}
        <button
          type="button"
          data-testid="folder-new"
          onClick={() => setNewFolderOpen(true)}
          className="h-10 shrink-0 rounded-full border border-dashed px-2.5 text-[13px] font-medium text-muted-foreground hover:text-marchio-testo hover:border-primary/40 transition inline-flex items-center gap-1 sm:h-7 sm:text-xs"
        >
          <FolderPlus className="size-3.5" /> {t("dash.folder.new")}
        </button>
      </div>

      {/* dialog nuova cartella */}
      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("dash.folder.new")}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t("dash.folder.placeholder")}
            data-testid="folder-name-input"
            onKeyDown={(e) => {
              if (e.key === "Enter") commitNewFolder();
            }}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNewFolderOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={commitNewFolder} data-testid="folder-create">
              {t("dash.folder.create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* barra azioni in blocco */}
      {selecting && sel.size > 0 && (
        <div
          data-testid="bulk-bar"
          className="flex items-center gap-2 flex-wrap rounded-xl border bg-card shadow-sm px-3 py-2"
        >
          <span className="text-sm font-medium mr-1">
            {t("dash.select.count", { n: sel.size })}
          </span>
          {props.tab === "active" && (
            <>
              <Button size="sm" variant="outline" data-testid="bulk-star"
                onClick={() => bulk((id) => props.onToggleStar(id, true))}>
                <Star className="size-3.5 mr-1.5" /> {t("dash.star.filter")}
              </Button>
              <Button size="sm" variant="outline" data-testid="bulk-archive"
                onClick={() => bulk((id) => props.onArchive(id, true))}>
                <Archive className="size-3.5 mr-1.5" /> {t("dash.action.archive")}
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline" data-testid="bulk-move">
                    <FolderInput className="size-3.5 mr-1.5" /> {t("dash.action.moveToFolder")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {props.folders.map((f) => (
                    <DropdownMenuItem key={f.id}
                      onClick={() => bulk((id) => props.onMoveToFolder(id, f.id))}>
                      <FolderIcon className="size-4 mr-2" /> {f.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" variant="outline" data-testid="bulk-trash"
                className="text-destructive hover:text-destructive"
                onClick={() => bulk((id) => props.onDelete(id))}>
                <Trash className="size-3.5 mr-1.5" /> {t("dash.action.trash")}
              </Button>
            </>
          )}
          {props.tab === "archived" && (
            <Button size="sm" variant="outline" data-testid="bulk-restore"
              onClick={() => bulk((id) => props.onArchive(id, false))}>
              <ArchiveRestore className="size-3.5 mr-1.5" /> {t("dash.action.restore")}
            </Button>
          )}
          {props.tab === "trash" && (
            <Button size="sm" variant="outline" data-testid="bulk-restore"
              onClick={() => bulk((id) => props.onRestore(id))}>
              <ArchiveRestore className="size-3.5 mr-1.5" /> {t("dash.action.restore")}
            </Button>
          )}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={exitSelect}>
            {t("common.cancel")}
          </Button>
        </div>
      )}

      {/* dialog rinomina cartella */}
      <Dialog open={!!renameFolder} onOpenChange={(o) => !o && setRenameFolder(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("dash.folder.rename")}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={renameFolder?.name ?? ""}
            onChange={(e) =>
              setRenameFolder((cur) => (cur ? { ...cur, name: e.target.value } : cur))
            }
            data-testid="folder-rename-input"
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRenameFolder();
            }}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameFolder(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={commitRenameFolder} data-testid="folder-rename-save">
              {t("dash.folder.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* skeleton */}
      {props.loading && (
        <div // CINQUE COLONNE quando lo spazio lo consente (27/7, correttivo): il
        // mockup ne mostra cinque, e a quattro le card erano larghe e poche.
        // La barra prende 196px e i margini 56, quindi l'area utile e'
        // `finestra - 252`: a 1440 fa 1188, a 1600 fa 1348.
        className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 min-[1052px]:grid-cols-3 min-[1240px]:grid-cols-4 min-[1400px]:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border overflow-hidden">
              <div className="aspect-[3/2] bg-muted animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="h-3.5 w-2/3 bg-muted animate-pulse rounded" />
                <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── LA VISTA È VUOTA MA I PROGETTI CI SONO (29/7, voce 1) ──
          È il caso che rompe ogni raggruppamento, ed è nuovo da oggi: prima le
          viste non filtravano, quindi non potevano svuotarsi. Adesso «Condivisi»
          senza niente di condiviso lascerebbe una pagina bianca sotto una
          linguetta accesa — e una pagina bianca, dove un attimo prima c'erano
          dieci lavori, si legge «li ho persi», non «qui non ce n'è».
          Si dice quale vista è vuota e si offre la via d'uscita: tornare a
          «Tutti». Non è lo stato vuoto della Dashboard, che parla a chi non ha
          ancora creato niente. */}
      {!props.loading && props.items.length > 0 && items.length === 0 && (
        <div
          className="flex flex-col items-center justify-center gap-3 py-14 text-center"
          data-testid="dash-view-empty"
        >
          <span className="text-4xl">🗂️</span>
          <p className="text-[15px] font-semibold text-foreground">
            {t(VISTE.find((v) => v.id === props.view2)?.key ?? "dash.tab.all")}
          </p>
          <p className="max-w-sm text-min leading-relaxed text-muted-foreground">
            {t("dash.viewEmpty")}
          </p>
          <button
            type="button"
            data-testid="dash-view-empty-all"
            onClick={() => props.onView2Change("all")}
            className="mt-1 h-10 rounded-xl border border-border px-5 text-[14px] font-medium text-foreground transition hover:bg-muted"
          >
            {t("dash.tab.all")}
          </button>
        </div>
      )}

      {/* VUOTO DISEGNATO (Fase 3): una scena per ogni contesto + azione */}
      {!props.loading && props.items.length === 0 && (
        <div
          className="flex flex-col gap-y-4 items-center justify-center py-16 text-center"
          data-testid="dash-empty"
        >
          <div className="relative">
            <div className="size-24 rounded-3xl bg-gradient-to-br from-violet-100 via-fuchsia-50 to-sky-100 flex items-center justify-center shadow-sm rotate-3">
              <span className="text-5xl -rotate-3">
                {props.searchActive
                  ? "🔍"
                  : props.starFilter
                    ? "⭐"
                    : props.activeFolder
                      ? "📂"
                      : props.tab === "archived"
                        ? "📦"
                        : props.tab === "trash"
                          ? "🗑️"
                          : "🎨"}
              </span>
            </div>
            {!props.searchActive && props.tab === "active" && !props.starFilter && !props.activeFolder && (
              <span className="absolute -right-3 -top-2 text-2xl animate-bounce">✨</span>
            )}
          </div>
          <p className="text-[16px] font-semibold text-foreground">
            {props.searchActive
              ? t("dash.empty.search")
              : props.starFilter
                ? t("dash.empty.starred")
                : props.activeFolder
                  ? t("dash.empty.folder")
                  : props.tab === "archived"
                    ? t("dash.empty.archived")
                    : props.tab === "trash"
                      ? t("dash.empty.trash")
                      : t("dash.empty.title")}
          </p>
          <p className="text-min text-muted-foreground max-w-[340px] leading-relaxed">
            {props.searchActive
              ? t("dash.empty.search.desc")
              : props.tab === "trash"
                ? t("dash.empty.trash.desc")
                : props.tab === "active" && !props.starFilter && !props.activeFolder
                  ? t("dash.empty.desc")
                  : ""}
          </p>
          {!props.searchActive && props.tab === "active" && !props.starFilter && !props.activeFolder && (
            <button
              type="button"
              data-testid="dash-empty-cta"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium shadow-md hover:shadow-lg hover:brightness-105 transition"
            >
              {t("dash.empty.cta")}
            </button>
          )}
        </div>
      )}

      {/* GRIGLIA */}
      {!props.loading && items.length > 0 && props.view === "grid" && (
        <div // CINQUE COLONNE quando lo spazio lo consente (27/7, correttivo): il
        // mockup ne mostra cinque, e a quattro le card erano larghe e poche.
        // La barra prende 196px e i margini 56, quindi l'area utile e'
        // `finestra - 252`: a 1440 fa 1188, a 1600 fa 1348.
        className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 min-[1052px]:grid-cols-3 min-[1240px]:grid-cols-4 min-[1400px]:grid-cols-5">
          {/* SEZIONI (29/7, voce 1): i titoli sono righe della STESSA griglia
              (`col-span-full`), non griglie annidate. Con griglie separate ogni
              gruppo ripartirebbe con le sue colonne e le schede non sarebbero
              piu' allineate fra una sezione e l'altra — si vedrebbe come un
              disallineamento, non come un raggruppamento. */}
          {righeGriglia.map((riga) => {
            if ("titolo" in riga) {
              return (
                <h4
                  key={`sezione-${riga.id}`}
                  data-testid={`section-${riga.id}`}
                  className="col-span-full mt-1 text-[13px] font-bold uppercase tracking-[0.05em] text-[#667085] first:mt-0"
                >
                  {t(riga.titolo)}
                </h4>
              );
            }
            const p = riga.p;
            return (
            <div
              key={p.id}
              role="button"
              data-testid="project-card"
              onClick={() => (selecting ? toggleSel(p.id) : props.onOpen(p.id))}
              className={cn(
                "group relative cursor-pointer overflow-hidden rounded-[14px] border border-[#e7e8ef] bg-card shadow-[0_1px_2px_rgba(16,24,40,0.025)] transition-shadow duration-150 hover:shadow-[0_8px_24px_rgba(33,37,52,0.08)]",
                selecting && sel.has(p.id) && "ring-2 ring-primary border-primary/50",
              )}
            >
              {selecting && (
                <span
                  data-testid={sel.has(p.id) ? "card-checked" : "card-unchecked"}
                  className={cn(
                    // Anche il segno di spunta sale sopra l'anteprima: su una
                    // scheda multipagina, passando il mouse durante la
                    // selezione multipla spariva dietro le miniature e non si
                    // vedeva piu' se fosse selezionata.
                    "absolute top-2 left-2 z-30 size-6 rounded-full border-2 flex items-center justify-center bg-card shadow-sm",
                    sel.has(p.id)
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-transparent",
                  )}
                >
                  ✓
                </span>
              )}
              {/* Barra rapida (27/7, Cockpit 3 — seguito). Prima qui c'era il
                  solo `•••`: tutto stava dietro due clic e la lettura di un
                  menu, e «le azioni importanti non emergono» era la
                  segnalazione esatta di Marco. In modalità selezione sparisce:
                  lì il clic serve a spuntare, non ad agire su un progetto.

                  Questo `relative` NON è decorativo: senza, la barra si ancora
                  al fondo della CARD e finisce sopra titolo e metadati —
                  misurato, non immaginato. Deve stare in fondo all'ANTEPRIMA,
                  che è la parte che si può coprire senza perdere niente. */}
              <div className="relative">
                <Thumb p={p} />
                {selecting ? (
                  <div className="absolute top-2 right-2 hidden">
                    <Menu p={p} />
                  </div>
                ) : (
                  <>
                    {serieProgetto && (
                      <SeriePannello
                        projectId={serieProgetto.id}
                        nome={serieProgetto.name}
                        onClose={() => setSerieProgetto(null)}
                        onFatto={() => setSerieProgetto(null)}
                      />
                    )}
                    <CardQuickActions
                      projectId={p.id}
                      isPublic={p.isPublic}
                      onDuplicate={props.onDuplicate}
                      onPublish={props.onPublish}
                      menu={<Menu p={p} />}
                    />
                  </>
                )}
              </div>
              {/* stella preferiti: sempre visibile se attiva, al hover se no */}
              <button
                type="button"
                aria-label={t("dash.star.toggle")}
                data-testid="star-toggle"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onToggleStar(p.id, !p.starred);
                }}
                className={cn(
                  // `z-30` per lo stesso motivo della barra rapida: l'anteprima
                  // delle pagine sale a `z-20` al passaggio del mouse, e su una
                  // scheda multipagina la stella non si poteva premere.
                  "absolute top-2 left-2 z-30 size-7 rounded-full bg-card/90 shadow-sm flex items-center justify-center transition hover:bg-card",
                  selecting
                    ? "hidden"
                    : p.starred
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100",
                )}
              >
                <Star
                  className={cn(
                    "size-4",
                    p.starred ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                  )}
                />
              </button>
              <div className="space-y-1 p-[11px] pt-3">
                <NameBlock p={p} />
                <p className="text-min leading-[1.4] text-muted-foreground">
                  {p.width} × {p.height} px ·{" "}
                  {/* Marcata perché è l'UNICA stringa della scheda che deve
                      cambiare lingua da sola: la prova la legge da qui invece
                      di cercare una parola dentro tutto il riquadro. */}
                  <span data-testid="card-quando">{when(p.updatedAt)}</span>
                </p>
                <ContoCestino deletedAt={p.deletedAt} />
                {/* dettagli alla Canva: stato, tipo, pagine, cartella */}
                <div className="flex items-center gap-1.5 flex-wrap" data-testid="card-meta">
                  {/* STATO (27/7, Cockpit 3 — seguito). Marco chiedeva
                      «Bozza, Pubblico, Programmato, Template». Ne mostro tre:
                      **«Programmato» non esiste come funzione** — la
                      pubblicazione programmata non c'è ancora — e un badge che
                      non può mai comparire è peggio di un badge mancante.
                      «Pubblico» e «Template» erano già visibili altrove;
                      «Bozza» mancava, ed è lo stato della maggior parte dei
                      progetti: senza, la card non diceva mai in che stato fosse
                      il lavoro, diceva solo quando era eccezionale. */}
                  {!p.isPublic && !p.isTemplate && (
                    <span
                      data-testid="draft-badge"
                      className="rounded-full bg-muted px-[7px] py-[3px] text-[11.5px] font-semibold text-muted-foreground"
                    >
                      {t("dash.state.draft")}
                    </span>
                  )}
                  {projectKind(p.width, p.height) && (
                    <span className="rounded-full bg-primary/10 px-[7px] py-[3px] text-[11.5px] font-semibold text-marchio-testo">
                      {t(projectKind(p.width, p.height)!)}
                    </span>
                  )}
                  {(p.pagesCount ?? 1) > 1 && (
                    <span className="rounded-full bg-muted px-[7px] py-[3px] text-[11.5px] font-semibold text-muted-foreground" data-testid="pages-badge">
                      {t("dash.card.pages", { n: p.pagesCount! })}
                    </span>
                  )}
                  {p.isTemplate && (
                    <span
                      data-testid="template-badge"
                      className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-[7px] py-[3px] text-[11.5px] font-semibold text-fuchsia-700"
                    >
                      <LayoutTemplate className="size-3" />
                      {t("dash.template.badge")}
                    </span>
                  )}
                  {p.folderName && (
                    <span className="inline-flex items-center gap-0.5 text-[12px] text-muted-foreground">
                      <FolderIcon className="size-3" /> {p.folderName}
                    </span>
                  )}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* LISTA */}
      {!props.loading && items.length > 0 && props.view === "list" && (
        <div className="rounded-xl border divide-y bg-card overflow-hidden">
          {items.map((p) => (
            <div
              key={p.id}
              role="button"
              data-testid="project-row"
              onClick={() => (selecting ? toggleSel(p.id) : props.onOpen(p.id))}
              className={cn(
                "group flex items-center gap-4 px-4 py-2.5 cursor-pointer hover:bg-muted transition",
                selecting && sel.has(p.id) && "bg-primary/5 ring-1 ring-inset ring-primary/40",
              )}
            >
              {selecting && (
                <span
                  data-testid={sel.has(p.id) ? "row-checked" : "row-unchecked"}
                  className={cn(
                    "size-6 shrink-0 rounded-full border-2 flex items-center justify-center bg-card",
                    sel.has(p.id)
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-transparent",
                  )}
                >
                  ✓
                </span>
              )}
              <div className="size-12 shrink-0 rounded-md border bg-muted overflow-hidden flex items-center justify-center">
                {p.thumbnailUrl ? (
                  <ThumbImg
                    src={p.thumbnailUrl}
                    alt=""
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <Sparkles className="size-4 text-violet-300" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <NameBlock p={p} />
                <p className="text-xs text-muted-foreground">
                  {p.width} × {p.height} px
                </p>
              </div>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {when(p.updatedAt)}
              </p>
              {!selecting && <Menu p={p} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
