"use client";

// Dashboard V2 — cablaggio dati per ProjectsView (query, mutazioni, stato
// di ricerca/ordinamento/tab/vista). La UI vive in projects-view.tsx.
import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { useGetProjects, ProjectsSort } from "@/features/projects/api/use-get-projects";
import { useDeleteProject } from "@/features/projects/api/use-delete-project";
import { useDuplicateProject } from "@/features/projects/api/use-duplicate-project";
import { usePatchProject } from "@/features/projects/api/use-patch-project";
import {
  useGetFolders,
  useCreateFolder,
  useRenameFolder,
  useDeleteFolder,
} from "@/features/projects/api/use-folders";
import {
  useTrashProject,
  useRestoreProject,
} from "@/features/projects/api/use-trash";
import {
  usePublishDesign,
  useUnpublishDesign,
} from "@/features/projects/api/use-publish-design";
import { useMyPublished } from "@/features/projects/api/use-my-published";
import { useSharedWithMe } from "@/features/projects/api/use-shared-with-me";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";

import { TodoSection } from "@/app/(dashboard)/todo-section";
import {
  ProjectsView,
  ViewMode,
  TabMode,
  projectKind,
  type ViewTab,
} from "./projects-view";
import { DataUnavailable } from "./data-unavailable";

interface ProjectsSectionProps {
  search: string;
}

export const ProjectsSection = ({ search }: ProjectsSectionProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [ConfirmDialog, confirm] = useConfirm(
    t("dash.delete.confirm"),
    t("dash.delete.desc"),
  );
  const [ConfirmFolderDialog, confirmFolder] = useConfirm(
    t("dash.folder.delete.confirm"),
    t("dash.folder.delete.desc"),
  );

  const [sort, setSort] = useState<ProjectsSort>("recent");
  // Sta qui, con gli altri: piu' in basso finirebbe dopo un `return` anticipato
  // e React vieta di chiamare un hook in modo condizionato — il build si rompe.
  const [soloIds, setSoloIds] = useState<string[] | null>(null);
  const [tab, setTab] = useState<TabMode>("active");
  // ── ARRIVARCI DAL MENU (29/7, segnalato da Marco) ──
  // La voce «Cestino» della barra laterale portava a `/dashboard`, cioè dove si
  // era già: non succedeva niente. Il cestino esisteva — è questo `tab` — ma si
  // raggiungeva solo aprendo il menu «Filtra».
  //
  // Si legge da `window.location` e non da `useSearchParams` perché quello
  // obbliga a un confine Suspense su tutto il ramo per una sola informazione
  // booleana. E in un EFFETTO, non durante il render: sul server `window` non
  // esiste, e leggerlo lì darebbe due HTML diversi — idratazione rotta, la
  // stessa famiglia del difetto pagato il 28/7 con la miniatura mancante.
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("cestino")
    ) {
      setTab("trash");
    }
  }, []);
  const [view2, setView2] = useState<ViewTab>("all");
  const [view, setView] = useState<ViewMode>("grid");
  const [folder, setFolder] = useState<string | null>(null);
  const [starFilter, setStarFilter] = useState(false);
  const [kindFilter, setKindFilter] = useState<string | null>(null);

  const duplicateMutation = useDuplicateProject();
  const removeMutation = useDeleteProject();
  const patchMutation = usePatchProject();
  const foldersQuery = useGetFolders();
  const createFolder = useCreateFolder();
  const renameFolder = useRenameFolder();
  const deleteFolder = useDeleteFolder();

  const { data, status, error, refetch, fetchNextPage, isFetchingNextPage, hasNextPage } =
    useGetProjects({
      sort,
      archived: tab === "archived",
      folder,
      starred: starFilter,
      trash: tab === "trash",
    });

  const trashMutation = useTrashProject();
  const restoreMutation = useRestoreProject();
  const publishMutation = usePublishDesign();
  const unpublishMutation = useUnpublishDesign();
  const publishedQuery = useMyPublished();
  const sharedQuery = useSharedWithMe();
  const adminQuery = useQuery<{ role: string | null }>({
    queryKey: ["admin-me"],
    queryFn: async () => {
      const response = await fetch("/api/admin/me");
      return response.ok ? response.json() : { role: null };
    },
    staleTime: 5 * 60_000,
  });
  const canManageTemplates =
    adminQuery.data?.role === "admin" ||
    adminQuery.data?.role === "superuser";
  const templateMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const response = await fetch(`/api/admin/templates/${id}`, {
        method: enabled ? "POST" : "DELETE",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body?.error || "template-update-failed");
      return { id, enabled };
    },
    onSuccess: ({ enabled }) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast.success(
        t(enabled ? "dash.action.makeTemplate" : "dash.action.removeTemplate"),
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && error.message === "missing-thumbnail"
          ? t("dash.template.saveFirst")
          : t("dash.loadFailed"),
      );
    },
  });

  // Nei tab normali "elimina" = cestino (recuperabile); nel Cestino =
  // eliminazione DEFINITIVA con conferma.
  const onDelete = async (id: string) => {
    if (tab !== "trash") {
      trashMutation.mutate(
        { id },
        { onSuccess: () => toast.success(t("dash.toast.trashed")) },
      );
      return;
    }
    const ok = await confirm();
    if (ok) removeMutation.mutate({ id });
  };

  if (status === "error") {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">{t("dash.recent")}</h3>
        <DataUnavailable error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const all = (data?.pages ?? []).flatMap((page) => page.data);
  const q = search.trim().toLowerCase();
  const folderName = new Map(
    (foldersQuery.data?.data ?? []).map((f) => [f.id, f.name]),
  );
  const publishedSet = publishedQuery.data ?? new Set<string>();
  // «Condivisi con te» (29/7, voce 1): stessa forma di `isPublic` — un insieme
  // di id, non una colonna in piu' nella lista. Il progetto e' gia' qui: farsi
  // rispedire la riga intera per sapere una cosa sola e' il tipo di traffico
  // che il 26/7 ha esaurito la quota del database.
  const sharedSet = sharedQuery.data ?? new Set<string>();
  const enriched = all.map((p) => {
    return {
      ...p,
      pagesCount: p.pageCount,
      folderName: p.folderId ? folderName.get(p.folderId) ?? null : null,
      isPublic: publishedSet.has(p.id),
      sharedWithMe: sharedSet.has(p.id),
    };
  });
  const byKind = kindFilter
    ? enriched.filter((p) => projectKind(p.width, p.height) === kindFilter)
    : enriched;
  const cercati = q
    ? byKind.filter((p) => p.name.toLowerCase().includes(q))
    : byKind;
  // «Mostrameli» di «Da completare» (27/7): l'elenco si restringe a quei
  // progetti. E' un filtro come gli altri, e come gli altri va tolto — per
  // questo la sezione resta visibile e la si spegne cliccando di nuovo.
  const items = soloIds
    ? cercati.filter((p) => soloIds.includes(p.id))
    : cercati;

  return (
    <div className="space-y-4">
      <ConfirmDialog />
      <ConfirmFolderDialog />
      {/* Cosa manca, detto prima che se ne accorga qualcun altro (27/7).
          Se non c'e' niente da dire la sezione non compare affatto: e'
          l'assenza il segnale piu' forte. */}
      <TodoSection
        progetti={enriched}
        onShow={(ids) =>
          setSoloIds((prima) =>
            prima && prima.length === ids.length && prima.every((x, i) => x === ids[i])
              ? null
              : ids,
          )
        }
      />
      <ProjectsView
        items={items}
        loading={status === "pending"}
        view={view}
        onViewChange={setView}
        sort={sort}
        onSortChange={setSort}
        tab={tab}
        onTabChange={setTab}
        view2={view2}
        onView2Change={setView2}
        searchActive={!!q}
        onOpen={(id) => router.push(`/editor/${id}`)}
        onDuplicate={(id) => duplicateMutation.mutate({ id })}
        onDelete={onDelete}
        onRename={(id, name) => patchMutation.mutate({ id, name })}
        onArchive={(id, archived) => patchMutation.mutate({ id, archived })}
        folders={foldersQuery.data?.data ?? []}
        activeFolder={folder}
        onFolderChange={setFolder}
        onCreateFolder={(name) => createFolder.mutate({ name })}
        onRenameFolder={(id, name) => renameFolder.mutate({ id, name })}
        onDeleteFolder={async (id) => {
          const ok = await confirmFolder();
          if (!ok) return;
          if (folder === id) setFolder(null);
          deleteFolder.mutate({ id });
        }}
        onMoveToFolder={(projectId, folderId) =>
          patchMutation.mutate({ id: projectId, folderId })
        }
        starFilter={starFilter}
        onStarFilterChange={setStarFilter}
        onToggleStar={(id, starred) => patchMutation.mutate({ id, starred })}
        onRestore={(id) =>
          restoreMutation.mutate(
            { id },
            { onSuccess: () => toast.success(t("dash.toast.restored")) },
          )
        }
        kindFilter={kindFilter}
        onKindFilterChange={setKindFilter}
        onPublish={(id) =>
          publishMutation.mutate(id, {
            onSuccess: () => publishedQuery.refetch(),
          })
        }
        onUnpublish={(id) =>
          unpublishMutation.mutate(id, {
            onSuccess: () => publishedQuery.refetch(),
          })
        }
        canManageTemplates={canManageTemplates}
        onTemplateChange={(id, enabled) =>
          templateMutation.mutate({ id, enabled })
        }
      />
      {/* Pulsante vero, non testo: era quasi indistinguibile da un'etichetta e
          chi arrivava in fondo all'elenco non capiva che ci fosse altro. */}
      {hasNextPage && !q && (
        <div className="flex w-full items-center justify-center py-4">
          <button
            type="button"
            data-testid="load-more"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="h-[42px] rounded-[10px] border border-slate-200 px-6 text-[14px] font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50/50 disabled:opacity-60"
          >
            {t("dash.loadMore")}
          </button>
        </div>
      )}
    </div>
  );
};
