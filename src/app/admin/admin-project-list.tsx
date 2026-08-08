"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ELENCO PROGETTI DI UN PROPRIETARIO (Admin) — estratto da
// `src/app/admin/page.tsx` nel terzo refactoring (24/7).
// Ogni card è un bottone: il clic chiede il fullscreen nativo e delega
// l'apertura dell'anteprima al chiamante (`onPreview`). La miniatura è pigra e
// privata: la scarica `AdminProjectThumbnail` solo quando la card si avvicina
// al viewport, e se manca ricostruisce il canvas dal JSON.
// ─────────────────────────────────────────────────────────────────────────────
import { Maximize2 } from "lucide-react";

import { AdminProjectThumbnail } from "./admin-project-thumbnail";
import { fmtDate, formatName, type AdminProject } from "./admin-types";

export const AdminProjectList = ({
  projects,
  testId,
  onPreview,
  adminKey,
}: {
  projects: AdminProject[];
  testId: string;
  onPreview: (project: AdminProject) => void;
  adminKey: string;
}) => {
  if (!projects.length) {
    return (
      <p className="rounded-xl border border-dashed bg-adm-surface-2 px-4 py-3 text-[14px] text-adm-muted">
        Nessun progetto per questo utente.
      </p>
    );
  }

  return (
    <ul data-testid={testId} className="grid gap-2 md:grid-cols-2">
      {projects.map((project) => (
        <li
          key={project.id}
          className="min-w-0 overflow-hidden rounded-xl border bg-adm-surface"
          data-testid={`admin-project-${project.id}`}
        >
          <button
            type="button"
            data-testid={`admin-project-open-${project.id}`}
            aria-label={`Apri l’anteprima di ${project.name} a schermo intero`}
            onClick={() => {
              document.documentElement.requestFullscreen?.().catch(() => {});
              onPreview(project);
            }}
            className="group/project w-full text-left transition hover:bg-adm-accento-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-adm-accento-testo"
          >
            <AdminProjectThumbnail
              id={project.id}
              name={project.name}
              width={project.width}
              height={project.height}
              updatedAt={project.updatedAt}
              adminKey={adminKey}
            />
            <div className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 truncate font-medium text-adm-fg" title={project.name}>
                  {project.name}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-adm-muted group-hover/project:text-adm-accento-testo">
                  <Maximize2 className="size-3.5" />
                  {formatName(project.width, project.height)}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-adm-muted">
                <span>Aggiornato {fmtDate(project.updatedAt)}</span>
                <span className="font-mono" title={project.id}>
                  ID {project.id.slice(0, 8)}
                </span>
              </div>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
};
