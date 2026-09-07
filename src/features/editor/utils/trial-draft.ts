import type { Editor } from "../types";
export type TrialDraft = { id: string; name: string; json: string; width: number; height: number; createdAt: number };
const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("immaginia-trial-drafts", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("drafts", { keyPath: "id" });
  request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
});
async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("drafts", mode), request = action(tx.objectStore("drafts"));
      tx.oncomplete = () => resolve(request.result); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export const readTrialDrafts = async () => (await transaction("readonly", (s) => s.getAll()) as TrialDraft[]).sort((a, b) => b.createdAt - a.createdAt);
export const deleteTrialDraft = (id: string) => transaction("readwrite", (s) => s.delete(id));

async function portable(value: unknown): Promise<unknown> {
  if (typeof value === "string" && value.startsWith("blob:")) {
    const blob = await (await fetch(value)).blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
    });
  }
  if (Array.isArray(value)) { const out: unknown[] = []; for (const item of value) out.push(await portable(item)); return out; }
  if (value && typeof value === "object") { const out: Record<string, unknown> = {}; for (const [key, item] of Object.entries(value)) out[key] = await portable(item); return out; }
  return value;
}

export async function keepTrialDraft(editor: Editor, name: string): Promise<TrialDraft> {
  const pages = await editor.workflowSnapshot();
  const activePageId = editor.getActivePageId();
  const workspace = editor.getWorkspace();
  const copy = [];
  for (const page of pages) copy.push({ ...page, json: JSON.stringify(await portable(JSON.parse(page.json))) });
  const draft: TrialDraft = { id: crypto.randomUUID(), name, json: JSON.stringify({ v: 2, activePageId, pages: copy }), width: workspace?.width ?? 1080, height: workspace?.height ?? 1350, createdAt: Date.now() };
  await transaction("readwrite", (s) => s.put(draft));
  if (JSON.stringify(await editor.workflowSnapshot()) !== JSON.stringify(pages)) {
    await deleteTrialDraft(draft.id);
    throw new Error("draft-changed-during-preservation");
  }
  return draft;
}

export async function prepareTrialRegistration(editor: Editor | undefined, name: string): Promise<boolean> {
  try {
    if (!editor) throw new Error("editor-not-ready");
    await keepTrialDraft(editor, name); return true;
  } catch {
    const [{ toast }, { t }, { registraDizionarioExtra }, { enWorkflows }] = await Promise.all([import("sonner"), import("@/lib/i18n"), import("@/lib/i18n/extra"), import("@/lib/i18n/en-workflows")]);
    registraDizionarioExtra(enWorkflows); toast.error(t("workflow.draftFailed")); return false;
  }
}
