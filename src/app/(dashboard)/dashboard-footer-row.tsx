"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA RIGA FINALE: QUEST + CONTROLLO QUALITÀ (27/7, riferimento approvato).
//
// Nel riferimento le due schede stanno **affiancate**, con Quest un po' più
// larga (55–60%). Prima Quest occupava la riga intera da sola.
//
// ── PERCHÉ LA QUERY STA QUI ──
// Il controllo qualità ha bisogno dell'elenco dei progetti, che vive dentro
// `ProjectsSection`, in un altro ramo dell'albero. Invece di far passare i dati
// dalla pagina (che è un componente server) si rifà la **stessa** query di
// react-query: chiave identica, quindi la richiesta si fonde con quella già in
// corso e non aggiunge una lettura al database.
//
// I parametri sono scritti espliciti e uguali a quelli di `DashboardClient` per
// la stessa ragione dichiarata là: cambiarne uno qui aggiungerebbe in silenzio
// una lettura per ogni apertura della Dashboard, che è esattamente il modo in
// cui il 26/7 si è esaurita la quota Neon.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from "react";

import { useGetProjects } from "@/features/projects/api/use-get-projects";
import { useMyPublished } from "@/features/projects/api/use-my-published";
import type { ProjectLike } from "@/features/dashboard/project-health";

import { QualityPanel } from "./quality-panel";
import { QuestPanel } from "./quest-panel";

export const DashboardFooterRow = () => {
  const { data } = useGetProjects({
    sort: "recent",
    archived: false,
    folder: null,
    starred: false,
    trash: false,
  });
  const publishedQuery = useMyPublished();

  const progetti = useMemo<ProjectLike[]>(() => {
    const pubblicati = publishedQuery.data;
    return (data?.pages ?? [])
      .flatMap((page) => page.data)
      .map((progetto) => ({
        id: progetto.id,
        name: progetto.name,
        width: progetto.width,
        height: progetto.height,
        thumbnailUrl: progetto.thumbnailUrl,
        updatedAt: progetto.updatedAt,
        isPublic: pubblicati?.has(progetto.id) ?? false,
      }));
  }, [data, publishedQuery.data]);

  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <QuestPanel />
      <QualityPanel progetti={progetti} />
    </div>
  );
};
