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
import dynamic from "next/dynamic";

import { useGetProjects } from "@/features/projects/api/use-get-projects";
import { useMyPublished } from "@/features/projects/api/use-my-published";
import type { ProjectLike } from "@/features/dashboard/project-health";

// ── CARICATI DOPO, NON SUBITO (8/8, voce 82) ────────────────────────────────
// Questi due pannelli sono **l'ultima riga della pagina**, ed è una gerarchia
// decisa da Marco («la gamification per ultima e compressa»): differirli la
// segue invece di contraddirla. Misurato: **15.773 byte** in meno nel pacchetto
// iniziale della Dashboard, che è la pagina più pesante del sito.
//
// ⚠️ La roadmap diceva che questa strada costava **+1.745 byte** — «l'involucro
// costa più del contenuto» — e per quella riga era chiusa. Rimisurata con
// `ssr:false` su entrambi: −15.773. Il gate del budget ricontrolla il numero a
// ogni corsa, quindi se un giorno tornasse vero si vedrebbe.
//
// ⚠️ `ssr:false` vuol dire che questi due NON stanno nell'HTML del server: se
// il pezzo non arrivasse, la pagina resterebbe con due rettangoli grigi e la
// build sarebbe verde lo stesso. Chi se ne accorge è
// `e2e/smoke-peso-dashboard.mjs`, che apre l'anteprima con `?riga=1` — l'unico
// posto dove questo componente viene montato davvero da una prova.
const Scheletro = () => (
  <div className="h-[300px] animate-pulse rounded-[14px] border border-slate-200 bg-slate-50" />
);
const QuestPanel = dynamic(() => import("./quest-panel").then((m) => m.QuestPanel), {
  ssr: false,
  loading: Scheletro,
});
const QualityPanel = dynamic(
  () => import("./quality-panel").then((m) => m.QualityPanel),
  { ssr: false, loading: Scheletro },
);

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
