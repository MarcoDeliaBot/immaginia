"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  CloudOff,
  Copy,
  FilePlus2,
  FolderOpen,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { PlannerSpec } from "./planner-spec";
import type { PlannerEntitlements } from "./planner-entitlements";
import { PlannerLivePanel } from "./planner-live-panel";
import { usePlannerDocuments } from "./use-planner-documents";

interface PlannerDocumentToolbarProps {
  open: boolean;
  lang: string;
  spec: PlannerSpec;
  entitlements: PlannerEntitlements;
  saveBlocked?: boolean;
  onLoad: (spec: PlannerSpec) => void;
  onNew: () => void;
  onUpgrade: (plan: "ultra") => void;
}

export function PlannerDocumentToolbar({
  open,
  lang,
  spec,
  entitlements,
  saveBlocked = false,
  onLoad,
  onNew,
  onUpgrade,
}: PlannerDocumentToolbarProps) {
  const italian = lang === "it";
  const documents = usePlannerDocuments(open, entitlements.limits.savedPlanners);
  const [name, setName] = useState(spec.title);
  const [recoveryHandled, setRecoveryHandled] = useState(false);
  const mountedAt = useRef(Date.now());
  const initialFingerprint = useRef(JSON.stringify(spec));
  const pending = documents.pendingAction !== null;
  const oldRecovery = documents.recovery && documents.recovery.updatedAt < mountedAt.current;
  const recordRecovery = documents.recordRecovery;

  useEffect(() => {
    if (documents.active) setName(documents.active.name);
    else if (!documents.recovery) setName(spec.title);
  }, [documents.active, documents.recovery, spec.title]);

  useEffect(() => {
    if (!open) return;
    // Una bozza trovata all'apertura non deve essere sovrascritta dal Planner
    // predefinito mentre la persona sta ancora scegliendo se recuperarla.
    if (oldRecovery && !recoveryHandled) return;
    if (!documents.active && !documents.recovery && JSON.stringify(spec) === initialFingerprint.current && name === spec.title) return;
    const timer = window.setTimeout(() => recordRecovery(spec, name), 450);
    return () => window.clearTimeout(timer);
  }, [documents.active, documents.recovery, name, oldRecovery, open, recordRecovery, recoveryHandled, spec]);

  const message = (error?: string) => {
    if (error === "revision-conflict") {
      return italian
        ? "Questo Planner \u00e8 cambiato in un'altra scheda. La tua bozza \u00e8 al sicuro su questo dispositivo."
        : "This Planner changed in another tab. Your draft is safe on this device.";
    }
    if (error === "too-many-pages") return italian ? "Il Planner supera 500 pagine." : "The Planner exceeds 500 pages.";
    if (error === "limit-reached") return italian ? "Hai raggiunto il numero massimo di Planner salvati." : "You reached the saved Planner limit.";
    if (error === "network" || error === "unavailable") {
      return italian
        ? "Cloud non raggiungibile. La bozza resta al sicuro su questo dispositivo."
        : "Cloud unavailable. The draft remains safe on this device.";
    }
    return italian ? "Non \u00e8 stato possibile completare l'operazione." : "The operation could not be completed.";
  };

  const save = async () => {
    if (saveBlocked) {
      toast.error(italian
        ? "Riduci il Planner a 500 pagine o dividilo in due Planner prima di salvarlo."
        : "Reduce the Planner to 500 pages or split it into two Planners before saving.");
      return;
    }
    const result = await documents.save(spec, name);
    if (!result.ok || !result.document) {
      toast.error(message(result.error));
      return;
    }
    setName(result.document.name);
    onLoad(result.document.document.spec);
    toast.success(italian ? "Planner salvato" : "Planner saved");
  };

  const persistFromLivePanel = async (nextSpec: PlannerSpec) => {
    if (saveBlocked) return { ok: false, error: "too-many-pages" };
    const result = await documents.save(nextSpec, name);
    if (!result.ok || !result.document) {
      toast.error(message(result.error));
      return { ok: false, error: result.error };
    }
    setName(result.document.name);
    onLoad(result.document.document.spec);
    return { ok: true };
  };

  const openDocument = async (key: string) => {
    const item = documents.items.find((candidate) => `${candidate.source}:${candidate.id}` === key);
    if (!item) return;
    if (documents.dirty && !window.confirm(italian
      ? "Aprire un altro Planner? Le modifiche non salvate verranno scartate."
      : "Open another Planner? Unsaved changes will be discarded.")) return;
    const result = await documents.open(item);
    if (!result.ok || !result.document) {
      toast.error(message(result.error));
      return;
    }
    documents.clearRecovery();
    setRecoveryHandled(true);
    setName(result.document.name);
    onLoad(result.document.document.spec);
  };

  const startNew = () => {
    if (documents.dirty && !window.confirm(italian
      ? "Creare un nuovo Planner? La bozza attuale verr\u00e0 rimossa da questo dispositivo."
      : "Create a new Planner? The current recovery draft will be removed from this device.")) return;
    documents.startNew();
    setRecoveryHandled(true);
    onNew();
  };

  const rename = async () => {
    if (!documents.active) return;
    const next = window.prompt(italian ? "Nuovo nome del Planner" : "New Planner name", documents.active.name);
    if (!next?.trim()) return;
    const result = await documents.rename(next);
    if (!result.ok || !result.document) return toast.error(message(result.error));
    setName(result.document.name);
    toast.success(italian ? "Planner rinominato" : "Planner renamed");
  };

  const duplicate = async () => {
    if (documents.dirty) {
      toast.error(italian
        ? "Salva prima le modifiche: la copia deve partire da una versione completa."
        : "Save your changes first so the copy starts from a complete version.");
      return;
    }
    const result = await documents.duplicate();
    if (!result.ok || !result.document) return toast.error(message(result.error));
    setName(result.document.name);
    onLoad(result.document.document.spec);
    toast.success(italian ? "Copia creata" : "Copy created");
  };

  const remove = async () => {
    if (!documents.active) return;
    if (!window.confirm(italian
      ? "Spostare questo Planner nel cestino? Potrai ripristinarlo."
      : "Move this Planner to trash? You can restore it.")) return;
    const result = await documents.remove();
    if (!result.ok) return toast.error(message(result.error));
    onNew();
    setName(spec.title);
    toast.success(italian ? "Planner nel cestino" : "Planner moved to trash");
  };

  const restore = async () => {
    if (!documents.active) return;
    const result = await documents.restore(documents.active);
    if (!result.ok || !result.document) return toast.error(message(result.error));
    setName(result.document.name);
    onLoad(result.document.document.spec);
    toast.success(italian ? "Planner ripristinato" : "Planner restored");
  };

  const recover = () => {
    if (!documents.recovery) return;
    setRecoveryHandled(true);
    documents.recover();
    setName(documents.recovery.name);
    onLoad(documents.recovery.document.spec);
    toast.success(italian ? "Bozza recuperata" : "Draft recovered");
  };

  const status = documents.syncState === "loading"
    ? (italian ? "Caricamento..." : "Loading...")
    : documents.syncState === "cloud"
      ? (documents.dirty ? (italian ? "Bozza da salvare" : "Unsaved draft") : (italian ? "Salvato nel cloud" : "Saved to cloud"))
      : documents.syncState === "conflict"
        ? (italian ? "Conflitto: bozza protetta" : "Conflict: draft protected")
        : documents.syncState === "offline"
          ? (italian ? "Offline: bozza protetta" : "Offline: draft protected")
          : (documents.dirty ? (italian ? "Bozza su questo dispositivo" : "Draft on this device") : (italian ? "Salvato su questo dispositivo" : "Saved on this device"));

  return (
    <section data-testid="planner-document-toolbar" className="border-b bg-muted/20 px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="planner-document-picker">
          {documents.showTrash ? (italian ? "Planner nel cestino" : "Trashed Planners") : (italian ? "Apri Planner" : "Open Planner")}
        </label>
        <div className="relative min-w-[190px] flex-1">
          <FolderOpen aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <select
            id="planner-document-picker"
            data-testid="planner-document-picker"
            value={documents.active ? `${documents.active.source}:${documents.active.id}` : ""}
            onChange={(event) => void openDocument(event.target.value)}
            disabled={pending}
            className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-[13px] font-semibold"
          >
            <option value="">{documents.showTrash ? (italian ? "Scegli dal cestino..." : "Choose from trash...") : (italian ? "Nuovo Planner non salvato" : "New unsaved Planner")}</option>
            {documents.items.map((item) => (
              <option key={`${item.source}:${item.id}`} value={`${item.source}:${item.id}`}>
                {item.name}{item.source === "local" ? (italian ? " \u00b7 dispositivo" : " \u00b7 device") : ""}
              </option>
            ))}
          </select>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={startNew} disabled={pending} data-testid="planner-document-new">
          <FilePlus2 className="mr-1.5 size-4" />{italian ? "Nuovo" : "New"}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => void save()}
          disabled={pending || documents.showTrash || saveBlocked}
          aria-describedby={saveBlocked ? "planner-page-limit-alert" : undefined}
          data-testid="planner-document-save"
        >
          {documents.pendingAction === "save" ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <Save className="mr-1.5 size-4" />}
          {italian ? "Salva" : "Save"}
        </Button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {documents.active && !documents.showTrash ? (
          <>
            <Button type="button" size="sm" variant="ghost" className="h-9 px-2.5 text-[13px]" onClick={() => void rename()} disabled={pending} data-testid="planner-document-rename">
              <Pencil className="mr-1.5 size-3.5" />{italian ? "Rinomina" : "Rename"}
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-9 px-2.5 text-[13px]" onClick={() => void duplicate()} disabled={pending} data-testid="planner-document-duplicate">
              <Copy className="mr-1.5 size-3.5" />{italian ? "Duplica" : "Duplicate"}
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-9 px-2.5 text-[13px] text-destructive hover:text-destructive" onClick={() => void remove()} disabled={pending} data-testid="planner-document-delete">
              <Trash2 className="mr-1.5 size-3.5" />{italian ? "Cestino" : "Trash"}
            </Button>
          </>
        ) : null}
        {documents.active && documents.showTrash ? (
          <Button type="button" size="sm" variant="outline" className="h-9 text-[13px]" onClick={() => void restore()} disabled={pending} data-testid="planner-document-restore">
            <RotateCcw className="mr-1.5 size-3.5" />{italian ? "Ripristina" : "Restore"}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant={documents.showTrash ? "secondary" : "ghost"}
          className="h-9 px-2.5 text-[13px]"
          onClick={() => documents.setShowTrash(!documents.showTrash)}
          disabled={pending}
          data-testid="planner-document-trash-view"
        >
          <Trash2 className="mr-1.5 size-3.5" />{documents.showTrash ? (italian ? "Torna ai Planner" : "Back to Planners") : (italian ? "Apri cestino" : "Open trash")}
        </Button>
        {oldRecovery ? (
          <Button type="button" size="sm" variant="outline" className="h-9 border-amber-300 bg-amber-50 px-2.5 text-[13px] text-amber-900 hover:bg-amber-100" onClick={recover} data-testid="planner-document-recover">
            <RotateCcw className="mr-1.5 size-3.5" />{italian ? "Recupera bozza" : "Recover draft"}
          </Button>
        ) : null}
        <span
          role="status"
          className={cn(
            "ml-auto flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold",
            documents.syncState === "conflict" ? "bg-red-50 text-red-800" :
              documents.syncState === "offline" ? "bg-amber-50 text-amber-900" : "bg-muted text-muted-foreground",
          )}
        >
          {documents.syncState === "loading" ? <Loader2 className="size-3.5 animate-spin" /> :
            documents.syncState === "cloud" ? <Cloud className="size-3.5" /> : <CloudOff className="size-3.5" />}
          {status}
        </span>
      </div>
      <PlannerLivePanel
        lang={lang}
        entitlements={entitlements}
        activeDocument={documents.active}
        spec={spec}
        disabled={pending || documents.showTrash || saveBlocked}
        onPersist={persistFromLivePanel}
        onUpgrade={onUpgrade}
      />
    </section>
  );
}
