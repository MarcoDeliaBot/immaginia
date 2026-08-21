"use client";

// ─────────────────────────────────────────────────────────────────────────────
// FLUSSO DI REVISIONE (25/7, spostato in /board/revisione il 30/7).
//
// Due scelte che vale la pena ricordare:
// · le colonne raggiungibili le decide il **server** (`canMoveTo`): qui non si
//   ricalcolano i permessi, così non può succedere che un pulsante prometta
//   qualcosa che poi verrà rifiutato;
// · **niente trascinamento, e adesso è scritto giusto.** Fino al 30/7 qui
//   c'era «il drag c'è»: era FALSO — zero gestori, zero libreria, solo
//   pulsanti — e nessuna prova se n'era accorta. Il trascinamento vero sta
//   nelle bacheche nuove (`/board/[id]`), col motore di Trello; questa vista
//   è il flusso di revisione e si muove coi pulsanti, che vanno benissimo per
//   quattro colonne fisse e restano usabili da tastiera e da telefono.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Users } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import {
  PROJECT_STAGES,
  type ProjectRole,
  type ProjectStage,
} from "@/lib/project-workflow";
import { enBoard } from "@/lib/i18n/en-board";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enBoard);

interface BoardProjectView {
  id: string;
  name: string;
  stage: ProjectStage;
  updatedAt: string;
  role: ProjectRole;
  canMoveTo: ProjectStage[];
}

interface BoardColumn {
  stage: ProjectStage;
  label: string;
  projects: BoardProjectView[];
}

interface MemberView {
  userId: string;
  role: ProjectRole;
  name: string | null;
  email: string | null;
  handle: string | null;
}

/** La risposta è comunque dati di rete: si controlla la forma, non si spera. */
const normalizeColumns = (data: unknown): BoardColumn[] => {
  const columns = (data as { columns?: unknown })?.columns;
  if (!Array.isArray(columns)) return [];
  return columns.flatMap((column) => {
    const stage = (column as { stage?: unknown })?.stage;
    if (!PROJECT_STAGES.includes(stage as ProjectStage)) return [];
    const list = (column as { projects?: unknown })?.projects;
    return [
      {
        stage: stage as ProjectStage,
        label: String((column as { label?: unknown }).label ?? stage),
        projects: Array.isArray(list)
          ? list.map((project) => {
              const item = project as Partial<BoardProjectView>;
              return {
                id: String(item.id ?? ""),
                name: String(item.name ?? ""),
                stage: stage as ProjectStage,
                updatedAt: String(item.updatedAt ?? ""),
                role: (item.role ?? "commenter") as ProjectRole,
                canMoveTo: Array.isArray(item.canMoveTo)
                  ? (item.canMoveTo.filter((value) =>
                      PROJECT_STAGES.includes(value as ProjectStage),
                    ) as ProjectStage[])
                  : [],
              };
            })
          : [],
      },
    ];
  });
};

export const BoardClient = () => {
  const { t } = useI18n();
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [teamOf, setTeamOf] = useState<BoardProjectView | null>(null);

  const stageLabel = (stage: ProjectStage) =>
    ({
      bozza: t("board.stageBozza"),
      lavorazione: t("board.stageLavorazione"),
      revisione: t("board.stageRevisione"),
      controlloTesti: t("board.stageControlloTesti"),
      approvato: t("board.stageApprovato"),
      pubblicato: t("board.stagePubblicato"),
    })[stage];

  const roleLabel = (role: ProjectRole) =>
    ({
      owner: t("board.roleOwner"),
      approver: t("board.roleApprover"),
      editor: t("board.roleEditor"),
      commenter: t("board.roleCommenter"),
    })[role];

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/team/board", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      setColumns(normalizeColumns(data));
    } catch {
      setError("Bacheca non raggiungibile. Riprova fra poco.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const move = async (project: BoardProjectView, stage: ProjectStage) => {
    setBusy(project.id);
    setError(null);
    try {
      const response = await fetch(`/api/team/board/${project.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        // Il motivo arriva già scritto dal server: si mostra quello, non un
        // generico "errore".
        setError(String(data?.error ?? "Spostamento non riuscito."));
        return;
      }
      await load();
    } catch {
      setError("Spostamento non riuscito: rete non raggiungibile.");
    } finally {
      setBusy(null);
    }
  };

  const total = columns.reduce((sum, column) => sum + column.projects.length, 0);

  return (
    <div className="flex flex-col gap-6" data-testid="board">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">{t("board.title")}</h1>
        <p className="text-[15px] leading-6 text-muted-foreground">{t("board.subtitle")}</p>
      </header>

      {error && (
        <p
          data-testid="board-error"
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-500/10 px-4 py-3 text-[14px] leading-6 text-rose-800"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-[15px] text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          Caricamento…
        </div>
      ) : total === 0 ? (
        <p data-testid="board-empty-all" className="text-[15px] leading-6 text-muted-foreground">
          {t("board.emptyAll")}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => (
            <section
              key={column.stage}
              data-testid={`board-column-${column.stage}`}
              className="flex flex-col gap-3 rounded-xl border border-border bg-muted/70 p-3"
            >
              <h2 className="flex items-center justify-between text-[15px] font-semibold text-foreground">
                {stageLabel(column.stage)}
                <span
                  data-testid={`board-count-${column.stage}`}
                  className="rounded-full bg-card px-2.5 py-0.5 text-[13px] font-medium text-muted-foreground ring-1 ring-slate-200"
                >
                  {column.projects.length}
                </span>
              </h2>

              {column.projects.length === 0 && (
                <p className="text-[14px] leading-6 text-muted-foreground">{t("board.empty")}</p>
              )}

              {column.projects.map((project) => (
                <article
                  key={project.id}
                  data-testid={`board-card-${project.id}`}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/editor/${project.id}`}
                      className="text-[15px] font-medium leading-6 text-foreground underline decoration-slate-300 underline-offset-2 hover:decoration-slate-600"
                    >
                      {project.name}
                    </Link>
                    <span
                      data-testid={`board-role-${project.id}`}
                      className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[13px] text-foreground"
                    >
                      {roleLabel(project.role)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {project.canMoveTo.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        disabled={busy === project.id}
                        data-testid={`board-move-${project.id}-${stage}`}
                        onClick={() => void move(project, stage)}
                        className="rounded-md border border-border px-2.5 py-1.5 text-[13px] font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
                      >
                        {t("board.moveTo")} {stageLabel(stage)}
                      </button>
                    ))}
                    <button
                      type="button"
                      data-testid={`board-team-${project.id}`}
                      onClick={() => setTeamOf(project)}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] font-medium text-muted-foreground hover:bg-muted"
                    >
                      <Users className="size-4" aria-hidden />
                      {t("board.team")}
                    </button>
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}

      {teamOf && (
        <TeamPanel project={teamOf} onClose={() => setTeamOf(null)} roleLabel={roleLabel} />
      )}
    </div>
  );
};

// ── Pannello del team di un progetto ─────────────────────────────────────────
const TeamPanel = ({
  project,
  onClose,
  roleLabel,
}: {
  project: { id: string; name: string };
  onClose: () => void;
  roleLabel: (role: ProjectRole) => string;
}) => {
  const { t } = useI18n();
  const [members, setMembers] = useState<MemberView[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectRole>("editor");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/team/${project.id}/members`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      setMembers(Array.isArray(data?.members) ? data.members : []);
      setCanManage(data?.canManage === true);
    } catch {
      setMembers([]);
    }
  }, [project.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const invite = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/team/${project.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(String(data?.error ?? "Invito non riuscito."));
        return;
      }
      setEmail("");
      setMembers(Array.isArray(data?.members) ? data.members : []);
      setMessage("Invito registrato.");
    } catch {
      setMessage("Invito non riuscito: rete non raggiungibile.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (userId: string) => {
    setBusy(true);
    try {
      const response = await fetch(`/api/team/${project.id}/members/${userId}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) setMembers(Array.isArray(data?.members) ? data.members : []);
      else setMessage(String(data?.error ?? "Rimozione non riuscita."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-testid="board-team-panel"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold text-foreground">
          {t("board.team")} · {project.name}
        </h2>
        <button
          type="button"
          onClick={onClose}
          data-testid="board-team-close"
          className="rounded-md px-2.5 py-1.5 text-[14px] font-medium text-muted-foreground hover:bg-muted"
        >
          Chiudi
        </button>
      </div>

      <ul className="mt-3 flex flex-col gap-2">
        {members.length === 0 && (
          <li className="text-[14px] leading-6 text-muted-foreground">{t("board.noMembers")}</li>
        )}
        {members.map((member) => (
          <li
            key={member.userId}
            data-testid={`board-member-${member.userId}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
          >
            <span className="text-[14px] leading-6 text-foreground">
              {member.name || member.email || member.handle || member.userId}
            </span>
            <span className="flex items-center gap-3">
              <span className="rounded-full bg-muted px-2 py-0.5 text-[13px] text-foreground">
                {roleLabel(member.role)}
              </span>
              {canManage && (
                <button
                  type="button"
                  disabled={busy}
                  data-testid={`board-member-remove-${member.userId}`}
                  onClick={() => void remove(member.userId)}
                  className="text-[13px] font-medium text-rose-700 underline underline-offset-2 disabled:opacity-50"
                >
                  {t("board.remove")}
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {canManage && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-[14px] text-foreground">
            {t("board.invite")}
            <input
              type="email"
              value={email}
              data-testid="board-invite-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nome@esempio.it"
              className="w-64 rounded-md border border-border px-3 py-2 text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[14px] text-foreground">
            {t("board.team")}
            <select
              value={role}
              data-testid="board-invite-role"
              onChange={(event) => setRole(event.target.value as ProjectRole)}
              className="rounded-md border border-border px-3 py-2 text-[14px]"
            >
              <option value="editor">{roleLabel("editor")}</option>
              <option value="approver">{roleLabel("approver")}</option>
              <option value="commenter">{roleLabel("commenter")}</option>
            </select>
          </label>
          <button
            type="button"
            disabled={busy || !email.trim()}
            data-testid="board-invite-send"
            onClick={() => void invite()}
            className="rounded-md bg-foreground px-4 py-2 text-[14px] font-medium text-background disabled:opacity-50"
          >
            {t("board.inviteAction")}
          </button>
        </div>
      )}

      {message && (
        <p data-testid="board-team-message" className="mt-3 text-[14px] leading-6 text-foreground">
          {message}
        </p>
      )}
    </section>
  );
};
