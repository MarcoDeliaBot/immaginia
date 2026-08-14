"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Loader } from "lucide-react";

import { readToolFromParams } from "@/features/editor/plugins/editor-tool-link";

// Font di design (caricamento pigro, Marco 23/7): la demo monta l'editor.
import "../fonts-design.css";
import { enEditor } from "@/lib/i18n/en-editor";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { ID_PROGETTO_DEMO } from "@/lib/demo";

// Le stringhe dei pannelli dell'editor vivono fuori dal dizionario base
// (voce 82): chi le mostra le registra all'import, in modo sincrono — un
// caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enEditor);

// Fabric.js usa `document`: l'editor va montato solo lato client (ssr:false).
const Editor = dynamic(
  () => import("@/features/editor/components/editor").then((m) => m.Editor),
  {
    ssr: false,
    loading: () => (
      <div className="h-full flex items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    ),
  },
);

// ⚠️ L'id NON si scrive a mano (voce 105): la stessa stringa la legge il
// server per rifiutare le scritture su questo progetto che non esiste, e
// due copie della stessa costante sono il modo esatto in cui i due lati
// finiscono per non essere piu' d'accordo.
const demoProject = {
  id: ID_PROGETTO_DEMO,
  name: "Demo Immaginia",
  json: "",
  width: 1080,
  height: 1350,
  userId: ID_PROGETTO_DEMO,
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as any;

export default function DemoPage() {
  // `?strumento=collage` & co. (27/7): è la demo il posto dove atterrano le
  // pagine-strumento, perché è l'unica superficie dell'editor che si apre
  // senza account. Chi cerca «fare un collage online» deve poterlo fare, non
  // registrarsi prima di sapere se gli serve.
  const search = useSearchParams();
  const initialTool = readToolFromParams(search);

  return (
    <>
      {/* H1 riservato agli screen reader. Qui è la scelta giusta, non un
          trucco: questa pagina È un'applicazione a schermo intero, non un
          documento — un titolo visibile ruberebbe spazio all'area di lavoro.
          Ma una pagina senza alcuna intestazione lascia chi naviga per
          intestazioni senza punto di riferimento (audit SEO/a11y 25/7). */}
      <h1 className="sr-only">Editor Immaginia — demo senza registrazione</h1>
      <Editor demo initialData={demoProject} initialTool={initialTool} />
    </>
  );
}
