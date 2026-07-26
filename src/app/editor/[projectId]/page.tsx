"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Loader, TriangleAlert } from "lucide-react";

import { useGetProject } from "@/features/projects/api/use-get-project";

import { Editor } from "@/features/editor/components/editor";
import { readToolFromParams } from "@/features/editor/plugins/editor-tool-link";
import { Button } from "@/components/ui/button";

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

  if (isLoading || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-full flex flex-col gap-y-5 items-center justify-center">
        <TriangleAlert className="size-6 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">
          Failed to fetch project
        </p>
        <Button asChild variant="secondary">
          <Link href="/dashboard">
            Back to Home
          </Link>
        </Button>
      </div>
    );
  }

  return <Editor initialData={data} initialTool={initialTool} />
};
 
export default EditorProjectIdPage;
