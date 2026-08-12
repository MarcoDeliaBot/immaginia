"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CREATIVE COCKPIT — cablaggio della testata (intervento 1, Marco 27/7).
//
// Prima: `<Hero>` (il blocco viola) + `<ProjectsSection>`, con la sola ricerca
// come stato condiviso. Adesso la testata è il Cockpit, e serve una cosa in più:
// **l'ultimo progetto**.
//
// Perché la query sta qui e non dentro il Cockpit, e perché NON è una lettura
// in più del database: la chiave di react-query è la stessa che usa
// `ProjectsSection` per il suo primo caricamento
// (`["projects", {sort:"recent", archived:false, folder:null, …}]`), quindi le
// due richieste si fondono in una. È il motivo per cui i parametri sono
// scritti espliciti e uguali: cambiarne uno qui aggiungerebbe silenziosamente
// una lettura per ogni apertura della Dashboard — esattamente la voce che ha
// esaurito la quota Neon il 26/7.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from "react";

import { useGetProjects } from "@/features/projects/api/use-get-projects";
import { useMyPublished } from "@/features/projects/api/use-my-published";

import { useDashboardSearch } from "./dashboard-search";
import { CockpitHeader } from "./cockpit/cockpit-header";
import { ProjectsSection } from "./projects-section";
import type { ProjectItem } from "./projects-view";
import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";

export const DashboardClient = ({
  cestino = false,
  plannerEntitlements,
}: {
  cestino?: boolean;
  plannerEntitlements: PlannerEntitlements;
}) => {
  // La ricerca ora vive in TESTATA (riferimento approvato): qui si legge, non
  // si possiede. Il provider sta nel layout, sopra entrambi.
  const { search, setSearch } = useDashboardSearch();

  const { data, status } = useGetProjects({
    sort: "recent",
    archived: false,
    folder: null,
    starred: false,
    trash: false,
  });
  const publishedQuery = useMyPublished();

  const lastProject = useMemo<ProjectItem | null>(() => {
    const first = (data?.pages ?? []).flatMap((page) => page.data)[0];
    if (!first) return null;
    return {
      ...first,
      pagesCount: first.pageCount,
      isPublic: publishedQuery.data?.has(first.id) ?? false,
    } as ProjectItem;
  }, [data, publishedQuery.data]);

  return (
    <>
      <CockpitHeader
        search={search}
        onSearch={setSearch}
        lastProject={lastProject}
        loadingProjects={status === "pending"}
        plannerEntitlements={plannerEntitlements}
      />
      <ProjectsSection search={search} cestino={cestino} />
    </>
  );
};
