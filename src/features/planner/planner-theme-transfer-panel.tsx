"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO DI TRASFERIMENTO DEI TEMI (voce 126).
//
// ── ⚠️ REGOLA DELLA SCHERMATA ──
// Scegliere un file NON importa niente. Il file si legge, si mostra voce per
// voce — comprese quelle scartate, col motivo — e solo un secondo gesto
// applica. Lo stesso vale per il conflitto locale/cloud: le due revisioni
// stanno una accanto all'altra e nessuna delle due vince da sola.
//
// Le stringhe arrivano da fuori (`copy`), come nella galleria dei temi: il
// dialogo le prende dai dizionari tradotti e questo file resta muto.
// ─────────────────────────────────────────────────────────────────────────────
import { useId, useRef, useState } from "react";

import type { PlannerCustomStyle } from "./planner-style";
import type { PlannerThemeConflict, PlannerThemeConflictChoice } from "./planner-theme-reconcile";
import {
  applyPlannerThemeImport,
  exportPlannerThemes,
  inspectPlannerThemeArchive,
  restorePlannerThemeBackup,
  type PlannerThemeBackup,
  type PlannerThemeEntryRejection,
  type PlannerThemeTransferErrorCode,
  type PlannerThemeImportPreview,
} from "./planner-theme-transfer";
import type { PlannerStyleLibraryV1 } from "./planner-style-storage";

export interface PlannerThemeTransferCopy {
  eyebrow: string;
  title: string;
  description: string;
  manualOnly: string;
  freeIncluded: string;
  exportAll: string;
  importFile: string;
  previewTitle: string;
  previewEmpty: string;
  origin: string;
  schema: string;
  migrated: string;
  statusNew: string;
  statusCollision: string;
  statusRejected: string;
  reason: string;
  compatible: string;
  changes: string;
  confirmImport: string;
  cancel: string;
  imported: string;
  backupDone: string;
  restore: string;
  restored: string;
  conflictTitle: string;
  onThisDevice: string;
  inYourAccount: string;
  updatedAt: string;
  keepLocal: string;
  keepCloud: string;
  keepBoth: string;
  draftSafe: string;
  readFailed: string;
  /** Testo visibile mentre la scelta e in corso: non solo un attributo. */
  pending: string;
  /** Spiega che il passo remoto e gia riuscito e resta solo quello locale. */
  remoteLanded: string;
  /** Etichetta della revisione: niente abbreviazioni non tradotte. */
  revision: string;
  /** Motivo per ogni voce rifiutata: la ragione va detta nella lingua di chi legge. */
  reasons: Record<PlannerThemeEntryRejection, string>;
  /** Motivo del rifiuto dell intero file. */
  codes: Record<PlannerThemeTransferErrorCode, string>;
}

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

const BTN =
  "min-h-11 rounded-xl px-4 text-[13px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export interface PlannerThemeTransferPanelProps {
  library: PlannerStyleLibraryV1;
  themes: readonly PlannerCustomStyle[];
  onApply: (library: PlannerStyleLibraryV1) => void;
  conflict?: PlannerThemeConflict | null;
  onResolveConflict?: (choice: PlannerThemeConflictChoice) => void;
  /** Vero quando una scelta sul conflitto ha lasciato un backup ripristinabile. */
  canRestoreConflict?: boolean;
  /** Vero mentre una scelta sul conflitto e in corso. */
  conflictBusy?: boolean;
  conflictLockedChoice?: PlannerThemeConflictChoice;
  onRestoreConflict?: () => void;
  copy: PlannerThemeTransferCopy;
  /** Formattatore fornito dalla UI: lingua attiva e fuso dell utente. */
  formatDateTime: (value: number) => string;
  now?: () => number;
  className?: string;
}

/** Formato breve e leggibile: la data serve a decidere, non a fare bella figura. */

export function PlannerThemeTransferPanel({
  library,
  themes,
  onApply,
  conflict,
  onResolveConflict,
  canRestoreConflict = false,
  conflictBusy = false,
  conflictLockedChoice,
  onRestoreConflict,
  copy,
  formatDateTime,
  now = () => Date.now(),
  className,
}: PlannerThemeTransferPanelProps) {
  const fieldId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<PlannerThemeImportPreview | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [backup, setBackup] = useState<PlannerThemeBackup | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const reset = () => {
    setPreview(null);
    setChosen([]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleExport = () => {
    const result = exportPlannerThemes(themes, { now: now() });
    if (!result.ok) {
      setFailure(copy.codes[result.code]);
      return;
    }
    setFailure(null);
    const blob = new Blob([result.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setOutcome(result.filename);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setOutcome(null);
    let raw: string;
    try {
      raw = await file.text();
    } catch {
      setFailure(copy.readFailed);
      return;
    }
    const next = inspectPlannerThemeArchive(raw, library);
    setPreview(next);
    // ⚠️ Le voci partono SPUNTATE ma non applicate: la conferma resta un gesto
    // a parte. Spuntarle da sole farebbe risparmiare un clic e perdere il senso.
    setChosen(next.entries.filter((entry) => entry.status !== "rejected").map((e) => e.index));
    setFailure(next.ok ? null : (copy.codes[next.code!] ?? null));
  };

  const confirmImport = () => {
    if (!preview) return;
    const result = applyPlannerThemeImport(library, preview, { mode: "merge", accept: chosen }, now());
    if (!result.ok) {
      setFailure(copy.codes[result.code]);
      return;
    }
    setBackup(result.backup);
    onApply(result.library);
    setOutcome(`${copy.imported}: ${result.applied}`);
    setFailure(null);
    reset();
  };

  const handleRestore = () => {
    const restored = restorePlannerThemeBackup(backup ?? undefined);
    if (!restored.ok) {
      setFailure(copy.codes[restored.code]);
      return;
    }
    onApply(restored.library);
    setBackup(null);
    setOutcome(copy.restored);
  };

  const toggle = (index: number) =>
    setChosen((current) =>
      current.includes(index) ? current.filter((i) => i !== index) : [...current, index],
    );

  return (
    <section
      data-testid="planner-theme-transfer"
      className={cx("rounded-[24px] border border-border/70 bg-background/90 p-4 shadow-sm sm:p-5", className)}
    >
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-marchio-testo">{copy.eyebrow}</p>
      <h3 className="mt-1 text-base font-black tracking-tight text-foreground sm:text-lg">{copy.title}</h3>
      <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">{copy.description}</p>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        {copy.manualOnly} {copy.freeIncluded}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="planner-theme-export"
          onClick={handleExport}
          disabled={themes.length === 0}
          className={cx(BTN, "bg-primary text-primary-foreground")}
        >
          {copy.exportAll}
        </button>
        {/* ⚠️ L'ANELLO DEL FUOCO VA DISEGNATO QUI, non sull'input.
            L'input e' `sr-only`: alto un pixel e ritagliato via, quindi
            l'anello che il browser gli mette addosso non lo vede nessuno e chi
            naviga con Tab non sa dove si trova. Il `focus-visible:` che arriva
            da `BTN` su questa etichetta non serve a niente — un'etichetta il
            fuoco non lo prende mai — quindi si guarda DENTRO, e si mostra lo
            stesso anello degli altri comandi del pannello. */}
        <label className={cx(BTN, "inline-flex cursor-pointer items-center border border-border bg-background has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2")}>
          {copy.importFile}
          <input
            ref={fileRef}
            data-testid="planner-theme-import-file"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
        </label>
      </div>

      {failure ? (
        <p data-testid="planner-theme-failure" role="alert" className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12px] font-bold text-destructive">
          {failure}
        </p>
      ) : null}

      {outcome ? (
        <p data-testid="planner-theme-outcome" role="status" className="mt-3 rounded-xl border border-border bg-muted/40 px-3 py-2 text-[12px] font-bold text-foreground">
          {outcome}
          {backup ? (
            <>
              {" · "}
              {copy.backupDone}{" "}
              <button type="button" data-testid="planner-theme-restore" onClick={handleRestore} className="min-h-11 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                {copy.restore}
              </button>
            </>
          ) : null}
        </p>
      ) : null}

      {preview ? (
        <div data-testid="planner-theme-preview" role="status" className="mt-4 rounded-2xl border border-border/70 bg-muted/25 p-3">
          <h4 className="text-[13px] font-black text-foreground">{copy.previewTitle}</h4>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {copy.schema}: {preview.schema ?? "—"} v{preview.schemaVersion ?? "—"}
            {preview.origin?.app ? ` · ${copy.origin}: ${preview.origin.app}` : ""}
          </p>
          {preview.migratedFrom ? (
            <p data-testid="planner-theme-migrated" className="mt-1 text-[11px] font-bold text-foreground">
              {copy.migrated} (v{preview.migratedFrom})
            </p>
          ) : null}

          {preview.entries.length === 0 ? (
            <p className="mt-2 text-[12px] text-muted-foreground">{copy.previewEmpty}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {preview.entries.map((entry) => {
                const rejected = entry.status === "rejected";
                const inputId = `${fieldId}-${entry.index}`;
                return (
                  <li
                    key={entry.index}
                    data-testid={`planner-theme-entry-${entry.index}`}
                    data-status={entry.status}
                    className="rounded-xl border border-border/70 bg-background p-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      {rejected ? (
                        <span aria-hidden="true" className="mt-0.5 text-[13px] font-black text-muted-foreground">✕</span>
                      ) : (
                        <input
                          id={inputId}
                          data-testid={`planner-theme-choose-${entry.index}`}
                          type="checkbox"
                          checked={chosen.includes(entry.index)}
                          onChange={() => toggle(entry.index)}
                          className="mt-1 size-5 shrink-0 accent-[hsl(var(--primary))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <label htmlFor={rejected ? undefined : inputId} className={cx("block text-[13px] font-bold text-foreground", !rejected && "cursor-pointer")}>
                          {entry.sourceName ?? entry.theme?.name ?? `#${entry.index + 1}`}
                        </label>
                        <p className="mt-0.5 text-[11px] font-bold text-muted-foreground">
                          {rejected ? copy.statusRejected : entry.status === "collision" ? copy.statusCollision : copy.statusNew}
                          {rejected && entry.reason ? ` · ${copy.reason}: ${copy.reasons[entry.reason]}` : ""}
                        </p>
                        {entry.theme ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {copy.compatible}: {entry.compatibility.profiles.join(", ")}
                          </p>
                        ) : null}
                        {entry.changes.length ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {copy.changes}: {entry.changes.slice(0, 4).map((change) => change.field).join(", ")}
                            {entry.changes.length > 4 ? ` +${entry.changes.length - 4}` : ""}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="planner-theme-confirm"
              onClick={confirmImport}
              disabled={chosen.length === 0}
              className={cx(BTN, "bg-primary text-primary-foreground")}
            >
              {copy.confirmImport}
            </button>
            <button type="button" data-testid="planner-theme-cancel" onClick={reset} className={cx(BTN, "border border-border bg-background")}>
              {copy.cancel}
            </button>
          </div>
        </div>
      ) : null}

      {canRestoreConflict && onRestoreConflict ? (
        <p data-testid="planner-theme-conflict-backup" role="status" className="mt-3 rounded-xl border border-border bg-muted/40 px-3 py-2 text-[12px] font-bold text-foreground">
          {copy.backupDone}{" "}
          <button type="button" data-testid="planner-theme-conflict-restore" onClick={onRestoreConflict} className="min-h-11 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {copy.restore}
          </button>
        </p>
      ) : null}

      {conflict && onResolveConflict ? (
        <PlannerThemeConflictCard
          conflict={conflict}
          onChoose={onResolveConflict}
          busy={conflictBusy}
          lockedChoice={conflictLockedChoice}
          copy={copy}
          formatDateTime={formatDateTime}
        />
      ) : null}
    </section>
  );
}

/**
 * ⚠️ Le due revisioni stanno affiancate con data e provenienza scritte a
 * parole: senza, «quale tengo?» e' una domanda a cui non si puo' rispondere.
 * I tre pulsanti sono tre gesti pari — non c'e' un predefinito che vince da
 * solo se l'utente non tocca niente.
 */
export function PlannerThemeConflictCard({
  conflict,
  onChoose,
  busy = false,
  lockedChoice,
  copy,
  formatDateTime,
}: {
  conflict: PlannerThemeConflict;
  onChoose: (choice: PlannerThemeConflictChoice) => void;
  busy?: boolean;
  /** Se valorizzata, e la sola scelta ancora azionabile. */
  lockedChoice?: PlannerThemeConflictChoice;
  copy: PlannerThemeTransferCopy;
  /** Formattatore fornito dalla UI: lingua attiva e fuso dell utente. */
  formatDateTime: (value: number) => string;
}) {
  const side = (label: string, revision: number, updatedAt: number, name: string, testId: string) => (
    <div data-testid={testId} className="min-w-0 flex-1 rounded-xl border border-border bg-background p-2.5">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-[13px] font-bold text-foreground">{name}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        {copy.updatedAt}: {formatDateTime(updatedAt)} · {copy.revision} {revision}
      </p>
    </div>
  );

  return (
    <div
      data-testid="planner-theme-conflict"
      role="alert"
      aria-busy={busy}
      className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50/60 p-3 dark:border-amber-500/40 dark:bg-amber-950/25"
    >
      <h4 className="text-[13px] font-black text-foreground">{copy.conflictTitle}</h4>
      <p className="mt-1 text-[11px] font-bold text-foreground">{copy.draftSafe}</p>

      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        {side(copy.onThisDevice, conflict.local.revision, conflict.local.updatedAt, conflict.local.theme.name, "planner-theme-conflict-local")}
        {side(copy.inYourAccount, conflict.cloud.revision, conflict.cloud.updatedAt, conflict.cloud.theme.name, "planner-theme-conflict-cloud")}
      </div>

      {conflict.differences.length ? (
        <p data-testid="planner-theme-conflict-diff" className="mt-2 text-[11px] text-muted-foreground">
          {copy.changes}: {conflict.differences.slice(0, 5).map((change) => change.field).join(", ")}
          {conflict.differences.length > 5 ? ` +${conflict.differences.length - 5}` : ""}
        </p>
      ) : null}

      {lockedChoice ? (
        <p data-testid="planner-theme-conflict-landed" role="status" className="mt-2 rounded-xl border border-border bg-background px-3 py-2 text-[11px] font-bold text-foreground">
          {copy.remoteLanded}
        </p>
      ) : null}

      {busy ? (
        <p data-testid="planner-theme-conflict-pending" role="status" className="mt-2 text-[11px] font-bold text-foreground">
          {copy.pending}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" data-testid="planner-theme-keep-local" disabled={busy || (lockedChoice !== undefined && lockedChoice !== "keep-local")} onClick={() => onChoose("keep-local")} className={cx(BTN, "border border-border bg-background")}>
          {copy.keepLocal}
        </button>
        <button type="button" data-testid="planner-theme-keep-cloud" disabled={busy || (lockedChoice !== undefined && lockedChoice !== "keep-cloud")} onClick={() => onChoose("keep-cloud")} className={cx(BTN, "border border-border bg-background")}>
          {copy.keepCloud}
        </button>
        <button type="button" data-testid="planner-theme-keep-both" disabled={busy || (lockedChoice !== undefined && lockedChoice !== "keep-both")} onClick={() => onChoose("keep-both")} className={cx(BTN, "bg-primary text-primary-foreground")}>
          {copy.keepBoth}
        </button>
      </div>
    </div>
  );
}
