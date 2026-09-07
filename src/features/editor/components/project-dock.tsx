"use client";

// ─────────────────────────────────────────────────────────────────────────────
// DOCK DEL PROGETTO (Marco 19/7; Lettera 200 del 7/9: DENTRO la barra delle
// pagine, primo gruppo a sinistra — la pillola fluttuante e' uscita). Con:
//  • Note  → TACCUINO del progetto (chiarimento Marco: "le note servono per
//            scrivere informazioni importanti ESTERNE — es: il cliente ha
//            detto che vuole vederlo quadrato, vuole un'altra immagine di
//            sfondo"). Elenco di note con data salvate nel DB (project_note),
//            CRUD completo, mai sul foglio né negli export. Il post-it sul
//            foglio resta come azione secondaria dentro il pannello.
//  • Cronologia → azioni di QUESTO progetto (GET /api/activity?projectId).
// Un pannello alla volta; in demo entrambe mostrano il suggerimento (nessun
// progetto reale), ma il post-it funziona comunque.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  History,
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { useI18n, TranslationKey } from "@/lib/i18n";
import type { Editor } from "@/features/editor/types";

interface ActivityRow {
  id: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
}
interface NoteRow {
  id: string;
  projectId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

const ACTION_KEYS: Record<string, TranslationKey> = {
  "project.create": "activity.create",
  "project.rename": "activity.rename",
  "project.duplicate": "activity.duplicate",
  "project.delete": "activity.delete",
  "template.use": "activity.template",
};

type Panel = "notes" | "log" | null;

export const ProjectDock = ({
  editor,
  projectId,
  demo,
}: {
  editor: Editor | undefined;
  projectId: string;
  demo?: boolean;
}) => {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [panel, setPanel] = useState<Panel>(null);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  // ── NOTE del progetto ──
  const notesQuery = useQuery<NoteRow[]>({
    queryKey: ["project-notes", projectId],
    queryFn: async () => {
      const r = await fetch(`/api/notes?projectId=${encodeURIComponent(projectId)}`);
      if (!r.ok) return [];
      const j = await r.json();
      return j.data ?? [];
    },
    enabled: !demo, // il badge conta anche a pannello chiuso
    staleTime: 30_000,
  });
  const notes = notesQuery.data ?? [];

  const addNote = useMutation({
    mutationFn: async (text: string) => {
      const r = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, text }),
      });
      if (!r.ok) throw new Error("add failed");
      return (await r.json()).data as NoteRow;
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["project-notes", projectId] });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      const r = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("update failed");
      return (await r.json()).data as NoteRow;
    },
    onSuccess: () => {
      setEditingId(null);
      void qc.invalidateQueries({ queryKey: ["project-notes", projectId] });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("delete failed");
    },
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["project-notes", projectId] }),
  });

  // ── CRONOLOGIA del progetto ──
  const logQuery = useQuery<ActivityRow[]>({
    queryKey: ["project-activity", projectId],
    queryFn: async () => {
      const r = await fetch(`/api/activity?projectId=${encodeURIComponent(projectId)}`);
      if (!r.ok) return [];
      const j = await r.json();
      return j.data ?? [];
    },
    enabled: panel === "log" && !demo,
    staleTime: 15_000,
  });
  const rows = logQuery.data ?? [];

  const fmt = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang, {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const label = (action: string) => {
    if (action.startsWith("export."))
      return t("activity.exportFmt", { fmt: action.slice(7).toUpperCase() });
    return t(ACTION_KEYS[action] ?? ("activity.other" as TranslationKey));
  };

  const toggle = (p: Exclude<Panel, null>) =>
    setPanel((cur) => (cur === p ? null : p));

  const submitDraft = () => {
    const text = draft.trim();
    if (!text || addNote.isPending) return;
    addNote.mutate(text);
  };

  return (
    <>
      {/* I pannelli vivono in un PORTALE: la barra delle pagine ha
          overflow-x-auto e taglierebbe qualsiasi figlio che esce dal suo
          box — il pannello spariva dietro il canvas (misurato). Fissi
          sopra la barra (76 px + bordo), ancorati a sinistra. */}
      {createPortal(
        <>
      {/* ── pannello NOTE ── */}
      {panel === "notes" && (
        <div
          data-testid="notes-panel"
          className="fixed bottom-[56px] left-2 z-[46] max-h-[52vh] w-[min(340px,calc(100vw-16px))] overflow-y-auto rounded-2xl border bg-card p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
              <NotebookPen className="size-4 text-marchio-testo" />
              {t("dock.notesTitle")}
            </h4>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="notes-sticky"
                title={t("dock.stickyAdd")}
                onClick={() => editor?.addNote(t("note.example"))}
                className="rounded-md p-1.5 text-amber-500 hover:bg-amber-50"
              >
                <StickyNote className="size-4" />
              </button>
              <button
                type="button"
                aria-label="close"
                onClick={() => setPanel(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {demo ? (
            <p className="px-1 py-3 text-[13px] leading-snug text-muted-foreground">
              {t("dock.notesDemoHint")}
            </p>
          ) : (
            <>
              {/* nuova nota */}
              <div className="mb-2">
                <textarea
                  data-testid="notes-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submitDraft();
                  }}
                  placeholder={t("dock.notesPlaceholder")}
                  rows={2}
                  maxLength={2000}
                  className="w-full resize-y rounded-xl border p-2.5 text-min outline-none focus:border-primary/50"
                />
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    data-testid="notes-add"
                    disabled={!draft.trim() || addNote.isPending}
                    onClick={submitDraft}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground disabled:opacity-50"
                  >
                    {addNote.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Plus className="size-3.5" />
                    )}
                    {t("dock.notesAdd")}
                  </button>
                </div>
              </div>

              {notes.length === 0 ? (
                <p
                  data-testid="notes-empty"
                  className="px-1 pb-2 text-[13px] leading-snug text-muted-foreground"
                >
                  {t("dock.notesEmpty")}
                </p>
              ) : (
                <ul className="space-y-1.5" data-testid="notes-list">
                  {notes.map((n) => (
                    <li
                      key={n.id}
                      className="group rounded-xl border bg-amber-50/50 px-3 py-2"
                    >
                      {editingId === n.id ? (
                        <div>
                          <textarea
                            data-testid={`note-edit-${n.id}`}
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            rows={2}
                            maxLength={2000}
                            className="w-full resize-y rounded-lg border p-2 text-min outline-none focus:border-primary/50"
                          />
                          <div className="mt-1 flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                            >
                              <X className="size-4" />
                            </button>
                            <button
                              type="button"
                              data-testid={`note-save-${n.id}`}
                              disabled={!editingText.trim() || updateNote.isPending}
                              onClick={() =>
                                updateNote.mutate({ id: n.id, text: editingText.trim() })
                              }
                              className="rounded-md p-1.5 text-marchio-testo hover:bg-primary/10 disabled:opacity-50"
                            >
                              <Check className="size-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="whitespace-pre-wrap text-min leading-snug text-foreground">
                            {n.text}
                          </p>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="tabular-nums text-[11.5px] text-muted-foreground">
                              {fmt(n.createdAt)}
                            </span>
                            <span className="flex gap-0.5 opacity-0 transition group-hover:opacity-100">
                              <button
                                type="button"
                                data-testid={`note-editbtn-${n.id}`}
                                onClick={() => {
                                  setEditingId(n.id);
                                  setEditingText(n.text);
                                }}
                                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                              >
                                <Pencil className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                data-testid={`note-del-${n.id}`}
                                onClick={() => deleteNote.mutate(n.id)}
                                className="rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </span>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}

      {/* ── pannello CRONOLOGIA ── */}
      {panel === "log" && (
        <div
          data-testid="project-log"
          className="fixed bottom-[56px] left-2 z-[46] max-h-[46vh] w-[min(320px,calc(100vw-16px))] overflow-y-auto rounded-2xl border bg-card p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
              <History className="size-4 text-marchio-testo" />
              {t("dock.historyTitle")}
            </h4>
            <button
              type="button"
              aria-label="close"
              onClick={() => setPanel(null)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          {demo ? (
            <p className="px-1 py-3 text-[13px] leading-snug text-muted-foreground">
              {t("dock.demoHint")}
            </p>
          ) : logQuery.isLoading ? (
            <p className="px-1 py-3 text-[13px] text-muted-foreground">{t("dock.loading")}</p>
          ) : rows.length === 0 ? (
            <p className="px-1 py-3 text-[13px] leading-snug text-muted-foreground">
              {t("dock.empty")}
            </p>
          ) : (
            <ul className="space-y-1">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className="flex items-baseline gap-2.5 rounded-lg px-2 py-1.5 hover:bg-muted"
                >
                  <span className="shrink-0 tabular-nums text-[12px] text-muted-foreground">
                    {fmt(r.createdAt)}
                  </span>
                  <span className="text-[13px] text-foreground">
                    {label(r.action)}
                    {r.meta ? (
                      <span className="font-medium text-foreground"> · {r.meta}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

        </>
      , document.body)}

      {/* ── le due icone, come i pulsanti della barra: SOLO ICONE, la
          descrizione arriva al passaggio del mouse (Marco 7/9) ── */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Hint label={t("dock.notesTitle")} side="top" sideOffset={10}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="dock-note"
            aria-label={t("dock.notesTitle")}
            onClick={() => toggle("notes")}
            className={cn(
              "relative size-9 shrink-0 rounded-md",
              panel === "notes"
                ? "bg-amber-100 text-amber-800 hover:bg-amber-100 hover:text-amber-800"
                : "text-foreground hover:bg-amber-50 hover:text-amber-700",
            )}
          >
            <NotebookPen className="size-4" />
            {!demo && notes.length > 0 && (
              <span
                data-testid="notes-badge"
                className="absolute -right-0.5 -top-0.5 rounded-full bg-amber-500 px-1 text-[10px] font-bold leading-[14px] text-primary-foreground"
              >
                {notes.length}
              </span>
            )}
          </Button>
        </Hint>
        <Hint label={t("dock.historyTitle")} side="top" sideOffset={10}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="dock-history"
            aria-label={t("dock.historyTitle")}
            onClick={() => toggle("log")}
            className={cn(
              "size-9 shrink-0 rounded-md",
              panel === "log"
                ? "bg-primary/10 text-marchio-testo hover:bg-primary/10"
                : "text-foreground hover:bg-muted",
            )}
          >
            <History className="size-4" />
          </Button>
        </Hint>
      </div>
    </>
  );
};
