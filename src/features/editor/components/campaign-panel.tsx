"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import type { Editor } from "../types";
import type { CsvTable } from "../utils/csv-bulk";
import type { CampaignPlan } from "../utils/campaign-data";
import { downloadFile } from "../utils";

registraDizionarioExtra(enCampaign);

export function CampaignPanel({ editor, table }: { editor: Editor; table: CsvTable }) {
  const { t } = useI18n();
  const { canvas, campaignSources } = editor;
  const [sources, setSources] = useState<{ group: string; keyColumn: string }[]>([]);
  const [group, setGroup] = useState("");
  const [keyColumn, setKeyColumn] = useState(table.headers[0] ?? "");
  const [plan, setPlan] = useState<CampaignPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const [preview, setPreview] = useState<{ before: string; after: string } | null>(null);
  const [pageId, setPageId] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const generation = useRef(0);
  const reviewed = useRef(new Set<string>());

  useEffect(() => {
    generation.current++;
    let live = true;
    setPlan(null);
    setKeyColumn((key) => table.headers.includes(key) ? key : table.headers[0] ?? "");
    void campaignSources().then((list) => {
      if (!live) return;
      setSources(list);
      setGroup((current) => list.some((s) => s.group === current) ? current : list[0]?.group ?? "");
    }).catch(() => {});
    return () => { live = false; };
  }, [campaignSources, table]);

  useEffect(() => {
    let live = true;
    setPreview(null);
    setPreviewError(false);
    if (!plan || !pageId) return;
    const before = plan.before.find((p) => p.id === pageId);
    const after = plan.after.find((p) => p.id === pageId);
    if (!before || !after) return;
    setPreviewBusy(true);
    void import("../utils/serie-export").then(async ({ anteprimaSerie }) => {
      const [oldImage, newImage] = await Promise.all([
        anteprimaSerie(before.json, canvas.getWidth(), canvas.getHeight()),
        anteprimaSerie(after.json, canvas.getWidth(), canvas.getHeight()),
      ]);
      if (!live) return;
      if (!oldImage || !newImage) { setPreviewError(true); return; }
      reviewed.current.add(pageId);
      setPreview({ before: oldImage, after: newImage });
    }).catch(() => { if (live) setPreviewError(true); }).finally(() => { if (live) setPreviewBusy(false); });
    return () => { live = false; };
  }, [canvas, plan, pageId]);

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch (error) {
      const key = error instanceof Error && error.message in enCampaign ? error.message : "campaign.failed";
      setMessage(t(key as TranslationKey));
    } finally { setBusy(false); }
  };
  const compare = () => run(async () => {
    const version = ++generation.current;
    const next = await editor.campaignPlan(table, group || sources[0]?.group || "");
    if (version !== generation.current) return;
    reviewed.current.clear();
    setPlan(next);
    setPageId(next.changes[0]?.pageId ?? "");
  });
  const affected = plan ? [...new Set(plan.changes.map((c) => c.pageId))] : [];
  const count = (state: string) => plan?.changes.filter((c) => c.state === state).length ?? 0;
  return <section className="space-y-3 rounded-xl border border-border p-3 text-[14px] leading-6" data-testid="campaign-panel">
    <h3 className="text-[16px] font-semibold">{t("campaign.title")}</h3>
    <p className="text-muted-foreground">{t("campaign.hint")}</p>
    <label className="block">{t("campaign.key")}
      <select className="mt-1 w-full rounded border border-border bg-background p-2" value={keyColumn} onChange={(e) => setKeyColumn(e.target.value)} disabled={busy} data-testid="campaign-key">
        {table.headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
      </select>
    </label>
    <p className="text-muted-foreground">{t("campaign.keyHint")}</p>
    <Button variant="outline" className="h-auto w-full whitespace-normal py-2" disabled={busy} data-testid="campaign-create" onClick={() => void run(async () => {
      const n = await editor.campaignCreate(table, keyColumn);
      setSources(await editor.campaignSources());
      setPlan(null); setCanUndo(true);
      setMessage(t("campaign.created", { n: String(n) }));
    })}>{t("campaign.create")}</Button>
    <p className="text-muted-foreground">{t("campaign.imageHint")}</p>
    {!!sources.length && <>
      <label className="block">{t("campaign.source")}
        <select className="mt-1 w-full rounded border border-border bg-background p-2" data-testid="campaign-source" disabled={busy} value={group || sources[0]?.group} onChange={(e) => { setGroup(e.target.value); setPlan(null); }}>
          {sources.map((source, i) => <option key={source.group} value={source.group}>{t("campaign.sourceName", { n: String(i + 1), key: source.keyColumn })}</option>)}
        </select>
      </label>
      <Button variant="outline" disabled={busy} data-testid="campaign-compare" onClick={() => { if (!group && sources[0]) setGroup(sources[0].group); void compare(); }}>{t("campaign.compare")}</Button>
    </>}
    {plan && <div className="space-y-3" data-testid="campaign-plan">
      <p>{t("campaign.summary", { n: String(count("update")), manual: String(count("manual")), missing: String(count("missing") + count("protected")) })}</p>
      {!!plan.unmatched.length && <p>{t("campaign.unmatched", { items: plan.unmatched.join(", ") })}</p>}
      {!plan.changes.length && <p>{t("campaign.noChanges")}</p>}
      {!!affected.length && <>
        <label className="block">{t("campaign.preview")}
          <select className="w-full rounded border border-border bg-background p-2" value={pageId} onChange={(e) => setPageId(e.target.value)}>
            {affected.map((id) => <option key={id} value={id}>{plan.before.find((p) => p.id === id)?.name || id}</option>)}
          </select>
        </label>
        {previewBusy && <p role="status">{t("campaign.working")}</p>}
        {previewError && <p role="alert">{t("campaign.previewFailed")}</p>}
        {preview && <div className="space-y-2">{(["before", "after"] as const).map((side) => <figure key={side}>
          <figcaption>{t(side === "before" ? "campaign.before" : "campaign.after")}</figcaption>
          <div role="img" aria-label={t(side === "before" ? "campaign.before" : "campaign.after")} className="h-48 rounded border border-border bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${preview[side]})` }} />
        </figure>)}</div>}
        <ul className="max-h-64 space-y-2 overflow-auto" data-testid="campaign-differences">{plan.changes.filter((c) => c.pageId === pageId).map((c, i) => <li key={i} className="rounded bg-muted p-2 break-words">
          <strong>{c.rowKey}</strong>: {c.before} → {c.after || "—"}<br />{t(`campaign.state.${c.state}`)}
        </li>)}</ul>
        <Button variant="outline" onClick={() => downloadFile(`data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ v: 2, activePageId: editor.getActivePageId(), pages: plan.before }))}`, "json", "campaign-before-update")} data-testid="campaign-backup">{t("campaign.backup")}</Button>
        <p className="text-muted-foreground">{t("campaign.backupHint")}</p>
        <p>{t("campaign.reviewAll", { n: String(affected.filter((id) => reviewed.current.has(id)).length), total: String(affected.length) })}</p>
        <Button disabled={busy || previewBusy || previewError || !preview || !count("update") || affected.some((id) => !reviewed.current.has(id))} data-testid="campaign-apply" onClick={() => void run(async () => {
          await editor.campaignApply(plan); setPlan(null); setCanUndo(true); setMessage(t("campaign.applied"));
        })}>{t("campaign.apply")}</Button>
      </>}
      <p className="text-muted-foreground">{t("campaign.downloads")}</p>
    </div>}
    {canUndo && <><Button variant="outline" disabled={busy} data-testid="campaign-undo" onClick={() => void run(async () => {
      await editor.campaignUndo(); setPlan(null); setCanUndo(false); setSources(await editor.campaignSources()); setMessage(t("campaign.undone"));
    })}>{t("campaign.undo")}</Button><p className="text-muted-foreground">{t("campaign.undoHint")}</p></>}
    {(busy || message) && <p role="status" data-testid="campaign-result">{busy ? t("campaign.working") : message}</p>}
  </section>;
}
