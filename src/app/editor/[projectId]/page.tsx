"use client";

import dynamic from "next/dynamic";
import EditorLoading from "./loading";
import { useParams, useSearchParams } from "next/navigation";
import { Loader, TriangleAlert } from "lucide-react";

import { useGetProject } from "@/features/projects/api/use-get-project";

// ── L'INTERFACCIA PRIMA, FABRIC DOPO (29/7 — scelta B di Marco) ──
// Fabric.js pesa 676 KB: meta' del pacchetto dell'editor. Finche' stava nel
// caricamento iniziale, per ~4 secondi su rete da telefono non c'era NIENTE da
// toccare. Ora arriva a parte, e nel frattempo si vede la sagoma vera
// dell'editor invece di un vuoto.
//
// `ssr: false` non e' pigrizia: il foglio si disegna su un `<canvas>`, che sul
// server non esiste. Renderizzarlo li' produrrebbe markup da buttare e un
// disallineamento all'idratazione.
//
// Il prezzo, dichiarato: per un istante si vede la struttura con il foglio
// ancora vuoto. Per questo lo scheletro dice che sta aprendo — un foglio vuoto
// e muto, a chi ha un progetto pieno di lavoro, si legge come «non c'e' piu'
// niente». E' la paura che il 28/7 e' costata una serata.
const Editor = dynamic(
  () => import("@/features/editor/components/editor").then((m) => m.Editor),
  { ssr: false, loading: () => <EditorLoading /> },
);
import { readToolFromParams } from "@/features/editor/plugins/editor-tool-link";

// Font di design (caricamento pigro, Marco 23/7): l'editor è una delle due
// superfici che disegnano il testo dei progetti, quindi qui carichiamo tutte le
// ~120 famiglie. Le pagine marketing/auth non pagano questo peso.
import "../../fonts-design.css";

const EditorProjectIdPage = () => {
  const params = useParams<{ projectId: string }>();
  // `?strumento=` funziona anche sul progetto vero, non solo in demo (27/7):
  // serve a chi si registra dalla pagina-strumento e vuole ritrovarsi lo stesso
  // pannello, e a un link mandato a un collega.
  const initialTool = readToolFromParams(useSearchParams());
  const {
    data,
    isLoading,
    isError
  } = useGetProject(params.projectId);

  if (isError) {
    return (
      <div className="h-full flex flex-col gap-y-5 items-center justify-center">
        <TriangleAlert className="size-6 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">
          Failed to fetch project
        </p>
        {/* Link nativo intenzionale: evita di ricaricare il componente Button nel primo bundle. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Back to Home
        </a>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <Editor initialData={data} initialTool={initialTool} />
};
 
export default EditorProjectIdPage;
