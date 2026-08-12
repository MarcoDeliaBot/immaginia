"use client";

// SOLO SVILUPPO: anteprima della Dashboard V2 con dati finti, per testare
// UI/UX in sandbox dove il database Neon non è raggiungibile.
// In produzione risponde 404.
import { notFound } from "next/navigation";
import { useEffect, useState } from "react";

import { CockpitHeader } from "@/app/(dashboard)/cockpit/cockpit-header";
import { DashboardHeader } from "@/app/(dashboard)/dashboard-header";
import {
  DashboardSearchProvider,
  useDashboardSearch,
} from "@/app/(dashboard)/dashboard-search";
import { LatePaymentBanner } from "@/features/subscriptions/components/late-payment-banner";
import { QuestPanel } from "@/app/(dashboard)/quest-panel";
import { QualityPanel } from "@/app/(dashboard)/quality-panel";
import { DashboardFooterRow } from "@/app/(dashboard)/dashboard-footer-row";
import { TemplatesSection } from "@/app/(dashboard)/templates-section";
import { TodoSection } from "@/app/(dashboard)/todo-section";
import { Sidebar } from "@/app/(dashboard)/sidebar";
import {
  ProjectsView,
  ProjectItem,
  FolderItem,
  ViewMode,
  SortMode,
  TabMode,
  projectKind,
  type ViewTab,
} from "@/app/(dashboard)/projects-view";

// mini-anteprime SVG inline (data URL) per simulare le thumbnail vere
const svgThumb = (bg: string, fg: string, label: string, w = 300, h = 400) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/><circle cx="${w * 0.72}" cy="${h * 0.24}" r="${w * 0.3}" fill="${fg}" opacity="0.85"/><rect x="${w * 0.08}" y="${h * 0.55}" width="${w * 0.6}" height="${h * 0.07}" rx="6" fill="#ffffff"/><rect x="${w * 0.08}" y="${h * 0.67}" width="${w * 0.42}" height="${h * 0.05}" rx="5" fill="#ffffff" opacity="0.7"/><text x="${w * 0.08}" y="${h * 0.3}" font-family="sans-serif" font-weight="bold" font-size="${h * 0.09}" fill="#fff">${label}</text></svg>`,
  )}`;

const NOW = Date.now();

const fabricPage = (background: string, accent: string, index: number) =>
  JSON.stringify({
    version: "5.3.0",
    objects: [
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        fill: background,
        name: "clip",
        selectable: false,
      },
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 150 + index * 25,
        top: 160,
        width: 820,
        height: 260,
        rx: 36,
        ry: 36,
        fill: accent,
      },
      {
        type: "circle",
        version: "5.3.0",
        originX: "center",
        originY: "center",
        left: 1450,
        top: 590,
        radius: 260 - index * 8,
        fill: accent,
        opacity: 0.72,
      },
    ],
  });

const deckJson = JSON.stringify({
  v: 2,
  activePageId: "deck-1",
  pages: Array.from({ length: 8 }, (_, index) => ({
    id: `deck-${index + 1}`,
    name: `Page ${index + 1}`,
    json: fabricPage(
      ["#10162f", "#312e81", "#164e63", "#064e3b"][index % 4],
      ["#7c3aed", "#ec4899", "#22d3ee", "#f59e0b"][index % 4],
      index,
    ),
  })),
});
const mk = (
  id: string,
  name: string,
  w: number,
  h: number,
  hoursAgo: number,
  thumb: string | null,
  archived = false,
): ProjectItem => ({
  id,
  name,
  width: w,
  height: h,
  thumbnailUrl: thumb,
  archived,
  updatedAt: new Date(NOW - hoursAgo * 3600_000),
});

const FAKE: ProjectItem[] = [
  { ...mk("1", "Locandina concerto", 900, 1200, 1, svgThumb("#4C1D95", "#F472B6", "LIVE")), folderId: null, folderName: null, isPublic: true },
  { ...mk("2", "Deck lavoro ibrido", 1920, 1080, 3, svgThumb("#0E1533", "#6C8CFF", "DECK", 400, 225)), pagesCount: 8, json: deckJson, folderId: "f1", folderName: "Clienti" },
  // Preferito e condiviso: due casi che prima NON erano rappresentati qui, e
  // infatti le viste «Preferiti» e «Condivisi» sono rimaste finte per giorni
  // senza che nessuna prova potesse accorgersene. Un'anteprima che contiene
  // solo il caso facile rende verdi delle prove che non provano niente.
  { ...mk("3", "Post saldi estate", 1080, 1080, 8, svgThumb("#B45309", "#FCD34D", "-50%", 300, 300)), starred: true },
  { ...mk("4", "Storia prodotto", 1080, 1920, 26, svgThumb("#065F46", "#34D399", "NEW", 225, 400)), sharedWithMe: true },
  mk("5", "Progetto senza titolo", 900, 1200, 30, null),
  mk("6", "Menu ristorante", 794, 1123, 50, svgThumb("#7F1D1D", "#FCA5A5", "MENU")),
  // 400 ore = 16 giorni: l'unico progetto ATTIVO fuori dalla finestra dei sette
  // giorni. Prima il piu' vecchio non archiviato ne aveva 90, quindi «Recenti»
  // conteneva esattamente quanto «Tutti» — e una prova su dati cosi' sarebbe
  // stata verde anche con la vista rotta. Resta comunque l'ultimo in ordine di
  // modifica, quindi nessun altro test cambia esito.
  mk("7", "Biglietto auguri", 1200, 628, 400, null),
  mk("8", "Vecchio volantino", 900, 1200, 200, svgThumb("#1E3A5F", "#93C5FD", "OLD"), true),
  // ── UN PROGETTO GIA' NEL CESTINO (voce 79, 7/8) ───────────────────────────
  // Prima qui non ce n'era nessuno: il cestino era vuoto finche' una prova non
  // ci buttava dentro qualcosa, quindi il conto alla rovescia non poteva
  // comparire — e una funzione che non compare non si puo' provare.
  //
  // ⚠️ BUTTATO UN ANNO FA, ED E' IL CASO CHE CONTA. Se il conto partisse dalla
  // data di cancellazione questo progetto sarebbe scaduto da mesi e sparirebbe
  // il giorno dell'accensione — la punizione piu' dura proprio per chi ha
  // buttato le cose prima che la regola esistesse. Partendo dall'avviso, ha
  // ancora i suoi sessanta giorni. La prova qui sotto verifica esattamente
  // questo, ed e' l'unica differenza fra una pulizia e una perdita a sorpresa.
  {
    ...mk("9", "Bozza buttata un anno fa", 1080, 1080, 8_760, null),
    deletedAt: new Date("2025-08-07T10:00:00.000Z"),
  },
];

export default function DashboardPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  // Il provider sta FUORI e la pagina dentro: un componente non puo' leggere un
  // contesto che monta lui stesso. Senza questa separazione la testata scriveva
  // nel contesto e il Cockpit leggeva un suo stato locale — due caselle
  // scollegate, e la ricerca dei formati non rispondeva piu'.
  return (
    <DashboardSearchProvider>
      <PreviewBody />
    </DashboardSearchProvider>
  );
}

function PreviewBody() {
  const { search, setSearch } = useDashboardSearch();
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<ViewMode>("grid");
  const [sort, setSort] = useState<SortMode>("recent");
  const [tab, setTab] = useState<TabMode>("active");
  const [view2, setView2] = useState<ViewTab>("all");
  const [items, setItems] = useState(FAKE);
  const [folders, setFolders] = useState<FolderItem[]>([
    { id: "f1", name: "Clienti" },
    { id: "f2", name: "Social" },
  ]);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [starFilter, setStarFilter] = useState(false);
  const [kindFilter, setKindFilter] = useState<string | null>(null);
  const [plannerPlan, setPlannerPlan] = useState<"gratis" | "pro">("gratis");

  useEffect(() => setHydrated(true), []);

  // Si legge DOPO il montaggio, non durante il render: `useSearchParams`
  // imporrebbe un confine Suspense a tutto il ramo, e leggere `window` mentre
  // si rende produce un HTML del server diverso da quello del browser — cioè
  // l'errore #418 che questa stessa pagina esiste per stanare.
  const [rigaVera, setRigaVera] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRigaVera(params.has("riga"));
    // Solo questa pagina dev può simulare un pagante. Produzione continua a
    // ricevere il piano dal server e non legge mai questo parametro.
    setPlannerPlan(params.get("plannerPlan") === "pro" ? "pro" : "gratis");
  }, []);

  const q = search.trim().toLowerCase();
  const folderNames = new Map(folders.map((folder) => [folder.id, folder.name]));
  const shown = items
    .filter((p) =>
      tab === "trash"
        ? !!(p as any).deletedAt
        : !(p as any).deletedAt && !!p.archived === (tab === "archived"),
    )
    .filter((p) => !activeFolder || p.folderId === activeFolder)
    .filter((p) => !starFilter || !!p.starred)
    .filter((p) => !kindFilter || projectKind(p.width, p.height) === kindFilter)
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    .map((p) => ({
      ...p,
      folderName: p.folderId ? folderNames.get(p.folderId) ?? null : null,
    }))
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "oldest"
          ? +new Date(a.updatedAt) - +new Date(b.updatedAt)
          : +new Date(b.updatedAt) - +new Date(a.updatedAt),
    );

  return (
    // STESSA STRUTTURA DEL LAYOUT VERO (28/7, punto 1f della coda).
    //
    // Fino a ieri qui la testata stava **dentro** la colonna del contenuto, con
    // la barra laterale sopra di essa: cioè esattamente la struttura che il 27/7
    // ha prodotto il «logo duplicato» e che in produzione è stata corretta. Il
    // risultato è che l'anteprima — la superficie su cui girano nove suite e su
    // cui faccio gli screenshot — mostrava una pagina **che in produzione non
    // esiste più**. Verificare lì dentro sarebbe stato verificare il passato.
    //
    // L'ordine ora è quello di `(dashboard)/layout.tsx`: testata a tutta
    // larghezza, poi barra e contenuto affiancati sotto di essa.
    <div
      data-testid="dashboard-preview-root"
      data-hydrated={hydrated ? "true" : "false"}
      className="flex min-h-[100dvh] flex-col overflow-x-clip bg-muted"
    >
      <DashboardHeader />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col lg:pl-[var(--sidebar-w,196px)]">
        <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:px-7 lg:pb-12 lg:pt-6">
          <div className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-col space-y-5 sm:space-y-7 lg:space-y-8">
            {/* Cockpit (27/7): l'anteprima deve mostrare il prodotto VERO.
                Lasciando qui il vecchio blocco viola, i test avrebbero
                continuato a verificare una schermata che non esiste più —
                verdi su una cosa che nessuno vede. Il progetto "da riprendere"
                è il primo dell'elenco finto, come in produzione. */}
            {/* L'avviso del pagamento in ritardo (30/7): sta qui perche'
                l'anteprima deve mostrare il prodotto VERO, ed e' l'unico posto
                dove una prova puo' vederlo senza chiudere la beta aperta. */}
            <LatePaymentBanner />
            <CockpitHeader
              search={search}
              onSearch={setSearch}
              lastProject={items[0] ?? null}
              plannerEntitlements={{
                accessPlan: plannerPlan,
                paidPlan: plannerPlan,
                accessSource: plannerPlan === "pro" ? "stripe" : "nessuna",
                hasBetaUplift: false,
                attribution: plannerPlan === "pro" ? "none" : "made-with-immaginia",
                limits: plannerPlan === "pro"
                  ? { cloudThemes: 24, savedPlanners: 50, activeCommunityPublications: 10 }
                  : { cloudThemes: 3, savedPlanners: 3, activeCommunityPublications: 1 },
              }}
            />
            <TodoSection progetti={items} onShow={() => {}} />
            <ProjectsView
        items={shown}
        view={view}
        onViewChange={setView}
        sort={sort}
        onSortChange={setSort}
        tab={tab}
        onTabChange={setTab}
        view2={view2}
        onView2Change={setView2}
        searchActive={!!q}
        onOpen={() => {}}
        onDuplicate={(id) => {
          const src = items.find((p) => p.id === id);
          if (src)
            setItems((prev) => [
              { ...src, id: `${id}-copy`, name: `${src.name} (copy)` },
              ...prev,
            ]);
        }}
        onDelete={(id) =>
          tab === "trash"
            ? setItems((prev) => prev.filter((p) => p.id !== id))
            : setItems((prev) =>
                prev.map((p) =>
                  p.id === id ? ({ ...p, deletedAt: new Date() } as any) : p,
                ),
              )
        }
        onRestore={(id) =>
          setItems((prev) =>
            prev.map((p) =>
              p.id === id ? ({ ...p, deletedAt: null } as any) : p,
            ),
          )
        }
        kindFilter={kindFilter}
        onKindFilterChange={setKindFilter}
        onRename={(id, name) =>
          setItems((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)))
        }
        onArchive={(id, archived) =>
          setItems((prev) =>
            prev.map((p) => (p.id === id ? { ...p, archived } : p)),
          )
        }
        folders={folders}
        activeFolder={activeFolder}
        onFolderChange={setActiveFolder}
        onCreateFolder={(name) =>
          setFolders((prev) => [...prev, { id: `f${prev.length + 1}-new`, name }])
        }
        onRenameFolder={(id, name) =>
          setFolders((prev) =>
            prev.map((f) => (f.id === id ? { ...f, name } : f)),
          )
        }
        onDeleteFolder={(id) => {
          setFolders((prev) => prev.filter((f) => f.id !== id));
          setItems((prev) =>
            prev.map((p) => (p.folderId === id ? { ...p, folderId: null } : p)),
          );
          setActiveFolder((cur) => (cur === id ? null : cur));
        }}
        onMoveToFolder={(projectId, folderId) =>
          setItems((prev) =>
            prev.map((p) => (p.id === projectId ? { ...p, folderId } : p)),
          )
        }
        starFilter={starFilter}
        onStarFilterChange={setStarFilter}
        onToggleStar={(id, starred) =>
          setItems((prev) =>
            prev.map((p) => (p.id === id ? { ...p, starred } : p)),
          )
        }
        // Social S1: nell'anteprima chiamiamo davvero l'endpoint (intercettabile
        // dai test) così il cablaggio del bottone è verificabile end-to-end
        onPublish={(id) => {
          fetch(`/api/social/publish/${id}`, { method: "POST" }).catch(() => {});
        }}
        onUnpublish={(id) => {
          fetch(`/api/social/publish/${id}`, { method: "DELETE" }).catch(() => {});
        }}
        canManageTemplates
        onTemplateChange={(id, enabled) => {
          fetch(`/api/admin/templates/${id}`, {
            method: enabled ? "POST" : "DELETE",
          }).catch(() => {});
          setItems((prev) =>
            prev.map((project) =>
              project.id === id ? { ...project, isTemplate: enabled } : project,
            ),
          );
        }}
            />
            {/* I TEMPLATE, che qui non c'erano (28/7, punto 1f).
                La Dashboard vera li monta fra i progetti e la riga finale; qui
                erano l'unica sezione assente, e siccome gli screenshot e le
                prove passano da questa pagina, era anche l'unica sezione della
                riprogettazione **mai guardata con gli occhi**. Chiama l'API
                vera: con un database raggiungibile mostra i template veri, e
                nelle prove si intercetta con `page.route` come le altre. */}
            <TemplatesSection />
            {/* ── LA RIGA FINALE, IN DUE FORME ─────────────────────────────
                Di suo questa pagina RICOSTRUISCE la riga con i due pannelli
                montati a mano, perché il Controllo qualità qui deve ricevere i
                progetti FINTI: `DashboardFooterRow` se li prende da solo con
                una query, e senza database sarebbero zero. Nove suite
                dipendono da quei dati.

                ⚠️ Il costo di quella scelta (visto l'8/8, voce 82): la riga
                vera — il componente che la Dashboard monta davvero — non era
                provata da nessuna parte. Quando i due pannelli sono passati al
                caricamento differito (`ssr:false`), l'unica cosa che poteva
                accorgersi di un pezzo che non arriva era un utente. Con
                `?riga=1` questa pagina monta il componente VERO: le prove di
                prima non passano quel parametro e non cambiano di una virgola.
                Vedi `e2e/smoke-peso-dashboard.mjs`.

                ⚠️ Due copie della stessa riga possono divergere, e questo
                progetto l'ha già pagato: se un giorno la Dashboard cambia la
                riga finale e qui non cambia niente, le prove restano verdi su
                una pagina che non esiste più. Chi tocca `dashboard/page.tsx`
                guardi anche qui. */}
            {rigaVera ? (
              <DashboardFooterRow />
            ) : (
              <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                <QuestPanel />
                <QualityPanel progetti={items} />
              </div>
            )}
          </div>
        </main>
        </div>
      </div>
    </div>
  );
}
