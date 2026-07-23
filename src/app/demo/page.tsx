"use client";

import dynamic from "next/dynamic";
import { Loader } from "lucide-react";

// Font di design (caricamento pigro, Marco 23/7): la demo monta l'editor.
import "../fonts-design.css";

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

const demoProject = {
  id: "demo",
  name: "Demo Immaginia",
  json: "",
  width: 1080,
  height: 1350,
  userId: "demo",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as any;

export default function DemoPage() {
  return <Editor demo initialData={demoProject} />;
}
