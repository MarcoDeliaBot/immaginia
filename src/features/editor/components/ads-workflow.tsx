"use client";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { Editor } from "../types";
import type { CampaignPage } from "../utils/campaign-data";
import { advertisingResults, advertisingVariants, type AdResult } from "../utils/product-workflows";
import { exportVariantPack, readVariantManifest, type ExportedVariant } from "../utils/workflow-files";
import { parseCsv } from "../utils/csv-bulk";
import { WorkflowPreview } from "./workflow-preview";

export function AdsWorkflow({ editor, run }: { editor: Editor; run: (work: () => Promise<void>) => void }) {
  const { t, lang } = useI18n();
  const [values, setValues] = useState([{ headline: "", hypothesis: "" }, { headline: "", hypothesis: "" }]);
  const [plan, setPlan] = useState<{ before: CampaignPage[]; added: CampaignPage[] } | null>(null);
  const [ready, setReady] = useState(false), [checked, setChecked] = useState(false);
  const [manifest, setManifest] = useState<ExportedVariant[]>([]);
  const [results, setResults] = useState<{ rows: AdResult[]; comparable: boolean } | null>(null);
  const number = (n: number | null) => n === null ? "—" : new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(n);
  return <div className="space-y-4">
    <p>{t("workflow.adsHint")}</p>
    {values.map((value, i) => <fieldset key={i} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2"><legend className="px-1">{i + 1}</legend>
      <label>{t("workflow.headline")}<input className="mt-1 h-10 w-full rounded-lg border bg-background px-3" maxLength={300} value={value.headline} onChange={(e) => { setPlan(null); setValues(values.map((v, n) => n === i ? { ...v, headline: e.target.value } : v)); }} /></label>
      <label>{t("workflow.hypothesis")}<input className="mt-1 h-10 w-full rounded-lg border bg-background px-3" maxLength={300} value={value.hypothesis} onChange={(e) => { setPlan(null); setValues(values.map((v, n) => n === i ? { ...v, hypothesis: e.target.value } : v)); }} /></label>
    </fieldset>)}
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={values.length >= 5} onClick={() => { setPlan(null); setValues([...values, { headline: "", hypothesis: "" }]); }}>{t("workflow.addVariant")}</Button>
      <Button data-testid="ads-prepare" onClick={() => run(async () => {
        setPlan(null); setReady(false); setChecked(false);
        const selected = editor.canvas.getActiveObject() as import("fabric").fabric.Object & { objectId?: string };
        if (!selected?.objectId) throw new Error("workflow.selectText");
        const before = await editor.workflowSnapshot();
        const source = before.find((p) => p.id === editor.getActivePageId())!;
        setPlan({ before, added: advertisingVariants(source, selected.objectId, values, crypto.randomUUID(), () => crypto.randomUUID()) });
      })}>{t("workflow.prepare")}</Button>
    </div>
    {plan && <><WorkflowPreview pages={plan.added} onReady={setReady} />
      <label className="flex gap-3"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />{t("workflow.adsCheck")}</label>
      <Button disabled={!ready || !checked} data-testid="ads-apply" onClick={() => run(async () => { await editor.workflowAppend(plan.before, plan.added); setPlan(null); })}>{t("workflow.createCopies")}</Button></>}
    <Button variant="outline" data-testid="ads-export" onClick={() => run(async () => { setManifest(await exportVariantPack(await editor.workflowSnapshot())); setResults(null); })}>{t("workflow.exportPack")}</Button>
    <p className="text-muted-foreground">{t("workflow.assetVersions")}</p>
    <label className="block">{t("workflow.importManifest")}<input type="file" accept=".json" className="mt-2 block w-full" onChange={(e) => { const file = e.target.files?.[0]; if (file) run(async () => { if (file.size > 100_000) throw new Error("workflow.manifestInvalid"); setManifest(readVariantManifest(await file.text())); setResults(null); }); }} /></label>
    <label className="block">{t("workflow.importResults")}<input type="file" accept=".csv" disabled={!manifest.length} className="mt-2 block w-full" onChange={(e) => { const file = e.target.files?.[0]; if (file) run(async () => { setResults(null); if (file.size > 1_000_000) throw new Error("workflow.resultsInvalid"); setResults(advertisingResults(parseCsv(await file.text()), manifest)); }); }} /></label>
    {results && <div className="space-y-3 overflow-x-auto"><p>{t(results.comparable ? "workflow.resultsCaution" : "workflow.resultsDifferent")}</p>
      <table className="w-full text-left text-sm"><thead><tr>{["workflow.variant", "workflow.impressions", "workflow.clicks", "workflow.ctr", "workflow.cpa"].map((key) => <th className="p-2" key={key}>{t(key as "workflow.variant")}</th>)}</tr></thead><tbody>{results.rows.map((row) => <tr key={row.variantId} className="border-t"><td className="max-w-56 p-2 break-words">{manifest.find((v) => v.variantId === row.variantId)?.headline}<br /><small>{row.variantId}</small></td><td className="p-2">{number(row.impressions)}</td><td className="p-2">{number(row.clicks)}</td><td className="p-2">{number(row.ctr)}%</td><td className="p-2">{number(row.cpa)} {row.currency}</td></tr>)}</tbody></table>
    </div>}
  </div>;
}
