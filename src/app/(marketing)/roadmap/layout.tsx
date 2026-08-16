import type { ReactNode } from "react";

import { CreatorProgramRoadmap } from "./creator-program-roadmap";

// ⚠️ IL FOGLIO DEI RUOLI SI CARICA SOLO QUI (voce 132). Stessa regola della
// console Admin: importato dal layout radice lo pagherebbero tutte le pagine
// del sito, comprese quelle che di «fatto / in corso / da guardare» non sanno
// niente. Il perche' dei ruoli, e perche' non sono i token globali, sta scritto
// dentro il foglio.
import "./roadmap-tema.css";

export default function RoadmapLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <CreatorProgramRoadmap />
    </>
  );
}
