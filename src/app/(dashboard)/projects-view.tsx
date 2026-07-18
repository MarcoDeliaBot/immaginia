"use client";

// Dashboard V2 — vista progetti PURA (nessuna query dentro): card con
// ANTEPRIMA vera, griglia/lista, ordinamento, tab Attivi/Archiviati,
// rinomina inline, menu azioni al hover. Testabile in isolamento.
import React, { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { it as itLocale } from "date-fns/locale";
import {
  Archive,
  ArchiveRestore,
  CopyIcon,
  FileIcon,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Sparkles,
  Trash,
} from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ProjectItem {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnailUrl?: string | null;
  archived?: boolean | null;
  updatedAt: string | Date;
}

export type ViewMode = "grid" | "list";
export type SortMode = "recent" | "oldest" | "name";
export type TabMode = "active" | "archived";

interface ProjectsViewProps {
  items: ProjectItem[];
  loading?: boolean;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  sort: SortMode;
  onSortChange: (s: SortMode) => void;
  tab: TabMode;
  onTabChange: (t: TabMode) => void;
  searchActive?: boolean;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onArchive: (id: string, archived: boolean) => void;
}

const Thumb = ({ p }: { p: ProjectItem }) => {
  const ratio = p.width && p.height ? p.width / p.height : 3 / 4;
  return (
    <div className="w-full aspect-[4/3] bg-slate-50 rounded-t-xl flex items-center justify-center overflow-hidden relative">
      {p.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={p.thumbnailUrl}
          alt={p.name}
          className="max-w-[88%] max-h-[88%] object-contain rounded-sm shadow-sm border border-slate-200/70 transition-transform duration-200 group-hover:scale-[1.04]"
          style={{ aspectRatio: `${ratio}` }}
          loading="lazy"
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
          <span className="text-[10px] font-medium">
            {p.width} × {p.height}
          </span>
        </div>
      )}
    </div>
  );
};

export const ProjectsView = (props: ProjectsViewProps) => {
  const { t, lang } = useI18n();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const when = (d: string | Date) =>
    formatDistanceToNow(new Date(d), {
      addSuffix: true,
      ...(lang === "it" ? { locale: itLocale } : {}),
    });

  const commitRename = (id: string) => {
    const name = draft.trim();
    setRenaming(null);
    if (name) props.onRename(id, name);
  };

  const startRename = (p: ProjectItem) => {
    setDraft(p.name);
    setRenaming(p.id);
  };

  const Menu = ({ p }: { p: ProjectItem }) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label="menu"
          className="size-8 rounded-full bg-white/90 shadow-sm hover:bg-white"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => startRename(p)}>
          <Pencil className="size-4 mr-2" /> {t("dash.action.rename")}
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
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => props.onDelete(p.id)}
        >
          <Trash className="size-4 mr-2" /> {t("dash.action.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const NameBlock = ({ p, center }: { p: ProjectItem; center?: boolean }) =>
    renaming === p.id ? (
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
      <p
        className={cn(
          "text-sm font-medium truncate",
          center && "text-center",
        )}
        title={p.name}
      >
        {p.name}
      </p>
    );

  return (
    <div className="space-y-4" data-testid="projects-view">
      {/* barra controlli */}
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="font-semibold text-lg mr-auto">{t("dash.recent")}</h3>
        {/* tab attivi/archiviati */}
        <div className="flex rounded-full border p-0.5 bg-slate-50">
          {(["active", "archived"] as TabMode[]).map((tab) => (
            <button
              key={tab}
              type="button"
              data-testid={`tab-${tab}`}
              onClick={() => props.onTabChange(tab)}
              className={cn(
                "px-3 h-7 rounded-full text-xs font-medium transition",
                props.tab === tab
                  ? "bg-white shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab === "active" ? t("dash.tab.active") : t("dash.tab.archived")}
            </button>
          ))}
        </div>
        {/* ordinamento */}
        <select
          value={props.sort}
          onChange={(e) => props.onSortChange(e.target.value as SortMode)}
          data-testid="dash-sort"
          className="h-8 rounded-md border bg-white px-2 text-xs font-medium text-muted-foreground outline-none hover:text-foreground"
        >
          <option value="recent">{t("dash.sort.recent")}</option>
          <option value="name">{t("dash.sort.name")}</option>
          <option value="oldest">{t("dash.sort.oldest")}</option>
        </select>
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
                "size-8 flex items-center justify-center transition",
                props.view === mode
                  ? "bg-primary/10 text-primary"
                  : "bg-white text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {/* skeleton */}
      {props.loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border overflow-hidden">
              <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="h-3.5 w-2/3 bg-slate-100 animate-pulse rounded" />
                <div className="h-3 w-1/2 bg-slate-100 animate-pulse rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* vuoto */}
      {!props.loading && props.items.length === 0 && (
        <div className="flex flex-col gap-y-3 items-center justify-center py-16 text-center">
          <div className="size-14 rounded-2xl grad-magia flex items-center justify-center shadow-md">
            <FileIcon className="size-6 text-white" />
          </div>
          <p className="text-sm font-medium">
            {props.searchActive
              ? t("dash.empty.search")
              : props.tab === "archived"
                ? t("dash.empty.archived")
                : t("dash.empty.title")}
          </p>
          {!props.searchActive && props.tab === "active" && (
            <p className="text-xs text-muted-foreground max-w-[300px]">
              {t("dash.empty.desc")}
            </p>
          )}
        </div>
      )}

      {/* GRIGLIA */}
      {!props.loading && props.items.length > 0 && props.view === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {props.items.map((p) => (
            <div
              key={p.id}
              role="button"
              data-testid="project-card"
              onClick={() => props.onOpen(p.id)}
              className="group rounded-xl border bg-white overflow-hidden cursor-pointer transition-all duration-150 hover:shadow-lg hover:border-primary/30 relative"
            >
              <Thumb p={p} />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                <Menu p={p} />
              </div>
              <div className="p-3 space-y-0.5">
                <NameBlock p={p} />
                <p className="text-xs text-muted-foreground">
                  {p.width} × {p.height} px · {when(p.updatedAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LISTA */}
      {!props.loading && props.items.length > 0 && props.view === "list" && (
        <div className="rounded-xl border divide-y bg-white overflow-hidden">
          {props.items.map((p) => (
            <div
              key={p.id}
              role="button"
              data-testid="project-row"
              onClick={() => props.onOpen(p.id)}
              className="group flex items-center gap-4 px-4 py-2.5 cursor-pointer hover:bg-slate-50 transition"
            >
              <div className="size-12 shrink-0 rounded-md border bg-slate-50 overflow-hidden flex items-center justify-center">
                {p.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.thumbnailUrl}
                    alt=""
                    className="max-w-full max-h-full object-contain"
                    loading="lazy"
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
              <Menu p={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
