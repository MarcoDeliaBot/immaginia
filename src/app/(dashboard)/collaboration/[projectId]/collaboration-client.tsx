"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Check,
  Clock3,
  Copy,
  ExternalLink,
  History,
  Link2,
  Loader2,
  MessageSquare,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { enCollab } from "@/lib/i18n/en-collab";
import { enReview } from "@/lib/i18n/en-review";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { ConfrontoVersioniDialog } from "./confronto-versioni";
import { ReceiptHistory, type ReviewState } from "@/app/review/[token]/receipt-history";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enCollab);
registraDizionarioExtra(enReview);

type ShareLink = {
  id: string;
  role: string;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt?: string | null;
  createdAt: string;
};
type ReviewComment = {
  id: string;
  guestName: string | null;
  text: string;
  x: number | null;
  y: number | null;
  status: string;
  createdAt: string;
};
type Version = {
  id: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
};
type CollaborationData = {
  project: { id: string; name: string };
  links: ShareLink[];
  comments: ReviewComment[];
  versions: Version[];
  review: ReviewState;
};

export const CollaborationClient = () => {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { projectId } = useParams<{ projectId: string }>();
  const [data, setData] = useState<CollaborationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [role, setRole] = useState("approver");
  const [days, setDays] = useState(14);
  // Voce 41: un nome scritto a mano, la rinomina di uno vecchio, e il
  // confronto. Tre stati piccoli, tutti e tre di sola lettura sul progetto.
  const [nomeNuovo, setNomeNuovo] = useState("");
  const [rinominaId, setRinominaId] = useState<string | null>(null);
  const [rinominaNome, setRinominaNome] = useState("");
  const [confrontoAperto, setConfrontoAperto] = useState(false);

  const date = useCallback((value: string) =>
    new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)), [lang]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/collaboration/projects/${encodeURIComponent(projectId)}`);
      if (!response.ok) throw new Error();
      setData(await response.json());
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setLoading(false);
    }
  }, [projectId, t]);

  useEffect(() => void load(), [load]);

  const createLink = async () => {
    setBusy("create");
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role, expiresDays: days }),
        },
      );
      if (!response.ok) {
        // VOCE 248: il no del server ha un nome — l'interruttore spento o il
        // piano — e va detto con le sue parole, non con «errore».
        const { error } = (await response.json().catch(() => ({}))) as { error?: string };
        if (error === "editor-links-off") { toast.error(t("collab.editorOff")); return; }
        if (error === "plan-required") { toast.error(t("collab.editorPro")); return; }
        throw new Error();
      }
      const json = await response.json();
      await navigator.clipboard?.writeText(json.url);
      toast.success(t("review.linkCreated"));
      await load();
    } catch {
      toast.error(t("review.linkError"));
    } finally {
      setBusy(null);
    }
  };

  // VOCE 248: il declassamento cambia SOLO il ruolo della riga — «revoca e
  // ricrea» cambierebbe il link a tutti. Per l'ospite e' immediato.
  const declassa = async (id: string) => {
    setBusy(id);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(id)}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: "viewer" }) },
      );
      if (!response.ok) throw new Error();
      await load();
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (id: string) => {
    setBusy(id);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) throw new Error();
      await load();
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  const toggleComment = async (comment: ReviewComment) => {
    setBusy(comment.id);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/comments/${encodeURIComponent(comment.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: comment.status === "open" ? "resolved" : "open" }),
        },
      );
      if (!response.ok) throw new Error();
      await load();
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  // Congela lo stato attuale con un nome scelto: il progetto non cambia, si
  // aggiunge soltanto una riga alla cronologia.
  const salvaVersione = async () => {
    const name = nomeNuovo.trim();
    if (!name) return;
    setBusy("snapshot");
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/versions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      if (!response.ok) throw new Error();
      setNomeNuovo("");
      toast.success(t("collab.snapshotSaved"));
      await load();
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  const rinomina = async (id: string) => {
    const name = rinominaNome.trim();
    if (!name) return;
    setBusy(id);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      if (!response.ok) throw new Error();
      setRinominaId(null);
      toast.success(t("collab.renamed"));
      await load();
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  const restore = async (version: Version) => {
    if (!window.confirm(t("collab.restoreConfirm"))) return;
    setBusy(version.id);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(version.id)}/restore`,
        { method: "POST" },
      );
      if (!response.ok) throw new Error();
      toast.success(t("collab.restored"));
      router.push(`/editor/${projectId}`);
    } catch {
      toast.error(t("collab.error"));
    } finally {
      setBusy(null);
    }
  };

  if (loading && !data) return <div className="grid min-h-[500px] place-items-center"><Loader2 className="size-7 animate-spin" /></div>;
  if (!data) return null;
  const activeLinks = data.links.filter((link) => !link.revokedAt && new Date(link.expiresAt) > new Date());
  const openComments = data.comments.filter((comment) => comment.status === "open").length;

  return (
    <div data-testid="collaboration-root" className="mx-auto min-w-0 max-w-6xl space-y-5 pb-12 sm:space-y-7">
      <header className="flex flex-wrap items-start gap-4">
        <div className="mr-auto">
          <h1 className="flex items-center gap-2 text-2xl font-bold sm:gap-3 sm:text-3xl"><Users className="size-7 text-marchio-testo sm:size-8" />{t("collab.title")}</h1>
          <p className="mt-2 text-muted-foreground">{data.project.name} · {t("collab.subtitle")}</p>
        </div>
        <button onClick={() => void load()} className="grid size-11 place-items-center rounded-xl border bg-card" aria-label={t("review.refresh")}><RefreshCw className="size-4" /></button>
        <Link href={`/editor/${projectId}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-center font-semibold text-primary-foreground">{t("collab.openEditor")}<ExternalLink className="size-4 shrink-0" /></Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5"><ShieldCheck className="mb-3 size-5 text-marchio-testo" /><p className="text-sm text-muted-foreground">{t("collab.reviewState")}</p><p className="mt-1 text-lg font-bold">{data.review.status.replaceAll("_", " ")}</p>{data.review.actorName && <p className="text-xs text-muted-foreground">{data.review.actorName}</p>}</div>
        <div className="rounded-2xl border bg-card p-5"><Link2 className="mb-3 size-5 text-marchio-testo" /><p className="text-sm text-muted-foreground">{t("collab.activeLinks")}</p><p className="mt-1 text-2xl font-bold">{activeLinks.length}</p></div>
        <div className="rounded-2xl border bg-card p-5"><MessageSquare className="mb-3 size-5 text-marchio-testo" /><p className="text-sm text-muted-foreground">{t("collab.openComments")}</p><p className="mt-1 text-2xl font-bold">{openComments}</p></div>
      </section>

      <section className="rounded-2xl border bg-card p-5"><ReceiptHistory review={data.review} /></section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
        <div><h2 className="flex items-center gap-2 text-xl font-bold"><Link2 className="size-5 text-marchio-testo" />{t("collab.privateLinks")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("collab.privateLinksDesc")}</p></div>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <select value={role} onChange={(e) => setRole(e.target.value)} className="h-11 rounded-xl border bg-card px-3"><option value="viewer">{t("collab.role.viewer")}</option><option value="commenter">{t("collab.role.commenter")}</option><option value="approver">{t("collab.role.approver")}</option><option value="editor">{t("collab.role.editor")}</option></select>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-11 rounded-xl border bg-card px-3"><option value={7}>7 {t("collab.days")}</option><option value={14}>14 {t("collab.days")}</option><option value={30}>30 {t("collab.days")}</option><option value={90}>90 {t("collab.days")}</option></select>
          <button data-testid="collab-create-link" onClick={() => void createLink()} disabled={busy === "create"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50">{busy === "create" ? <Loader2 className="size-4 animate-spin" /> : <Copy className="size-4" />}{t("collab.createCopy")}</button>
        </div>
        {data.links.length > 0 && <ul className="divide-y rounded-xl border">{data.links.map((link) => {
          const active = !link.revokedAt && new Date(link.expiresAt) > new Date();
          return <li key={link.id} className="flex flex-wrap items-center gap-3 p-3 text-sm"><span className={cn("size-2 rounded-full", active ? "bg-emerald-500" : "bg-muted-foreground/30")} /><span className="font-medium">{t(`collab.role.${link.role}` as any)}</span><span className="text-muted-foreground"><Clock3 className="mr-1 inline size-3.5" />{link.role === "editor" ? t("collab.noExpiry") : date(link.expiresAt)}</span>{link.role === "editor" && <span className="text-xs text-muted-foreground" data-testid="collab-ultimo-uso">{link.lastUsedAt ? `${t("collab.lastUsed")}: ${date(link.lastUsedAt)}` : t("collab.neverUsed")}</span>}{active && link.role === "editor" && <button type="button" data-testid="collab-declassa" disabled={busy === link.id} onClick={() => void declassa(link.id)} className="rounded-lg border px-2 py-1 text-xs font-semibold">{t("collab.downgrade")}</button>}<span className="ml-auto text-xs text-muted-foreground">{active ? t("collab.active") : t("collab.inactive")}</span>{active && <button aria-label={t("collab.revoke")} disabled={busy === link.id} onClick={() => void revoke(link.id)} className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-500/10"><Trash2 className="size-4" /></button>}</li>;
        })}</ul>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold"><MessageSquare className="size-5 text-marchio-testo" />{t("collab.comments")}</h2>
          {data.comments.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">{t("review.noComments")}</p> : <ul className="space-y-2">{data.comments.map((comment) => <li key={comment.id} className={cn("rounded-xl border p-3", comment.status === "resolved" && "opacity-60")}><div className="flex items-center gap-2"><strong className="text-sm">{comment.guestName || t("review.guest")}</strong>{comment.x !== null && <span className="text-xs text-marchio-testo">● {t("collab.pinned")}</span>}<time className="ml-auto text-[11px] text-muted-foreground">{date(comment.createdAt)}</time></div><p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{comment.text}</p><button disabled={busy === comment.id} onClick={() => void toggleComment(comment)} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-marchio-testo">{comment.status === "open" ? <Check className="size-3.5" /> : <RotateCcw className="size-3.5" />}{t(comment.status === "open" ? "collab.resolve" : "collab.reopen")}</button></li>)}</ul>}
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
          <div className="flex flex-wrap items-start gap-3">
            <h2 className="mr-auto flex items-center gap-2 text-xl font-bold">
              <History className="size-5 text-marchio-testo" />
              {t("collab.versions")}
            </h2>
            <button
              type="button"
              data-testid="collab-confronta"
              onClick={() => setConfrontoAperto(true)}
              disabled={data.versions.length < 2}
              className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold disabled:opacity-50"
            >
              {t("collab.compare")}
            </button>
          </div>
          <p className="text-sm text-muted-foreground">{t("collab.versionsDesc")}</p>

          {/* Un nome scritto a mano: e' cio' che separa una cronologia usabile
              da una cronologia che c'e' e basta. */}
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input
              data-testid="collab-nome-versione"
              value={nomeNuovo}
              onChange={(event) => setNomeNuovo(event.target.value)}
              maxLength={80}
              placeholder={t("collab.snapshotName")}
              aria-label={t("collab.snapshotName")}
              className="h-11 rounded-xl border px-3 text-base"
            />
            <button
              type="button"
              data-testid="collab-salva-versione"
              onClick={() => void salvaVersione()}
              disabled={!nomeNuovo.trim() || busy === "snapshot"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy === "snapshot" ? <Loader2 className="size-4 animate-spin" /> : null}
              {t("collab.snapshotSave")}
            </button>
          </div>
          <p className="text-sm text-muted-foreground">{t("collab.snapshotHint")}</p>

          {data.versions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("collab.noVersions")}</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {data.versions.map((version) => (
                <li key={version.id} data-testid="collab-versione" className="flex flex-wrap items-center gap-3 p-3">
                  <History className="size-4 shrink-0 text-muted-foreground" />
                  {rinominaId === version.id ? (
                    <>
                      <input
                        data-testid="collab-rinomina-campo"
                        value={rinominaNome}
                        onChange={(event) => setRinominaNome(event.target.value)}
                        maxLength={80}
                        aria-label={t("collab.snapshotName")}
                        autoFocus
                        className="h-11 min-w-0 flex-1 rounded-xl border px-3 text-base"
                      />
                      <button
                        type="button"
                        data-testid="collab-rinomina-salva"
                        disabled={!rinominaNome.trim() || busy === version.id}
                        onClick={() => void rinomina(version.id)}
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium"
                      >
                        <Check className="size-4" />
                        {t("collab.renameSave")}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p data-testid="collab-versione-nome" className="truncate text-sm font-medium">{version.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {version.width} × {version.height} · {date(version.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="collab-rinomina"
                        onClick={() => {
                          setRinominaId(version.id);
                          setRinominaNome(version.name);
                        }}
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium"
                      >
                        <Pencil className="size-4" />
                        {t("collab.rename")}
                      </button>
                      <button
                        type="button"
                        disabled={busy === version.id}
                        onClick={() => void restore(version)}
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium"
                      >
                        <RotateCcw className="size-4" />
                        {t("collab.restore")}
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {confrontoAperto ? (
        <ConfrontoVersioniDialog
          projectId={projectId}
          versioni={data.versions}
          onClose={() => setConfrontoAperto(false)}
        />
      ) : null}
    </div>
  );
};
