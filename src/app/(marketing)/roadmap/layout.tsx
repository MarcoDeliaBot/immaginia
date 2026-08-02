import type { ReactNode } from "react";

import { CreatorProgramRoadmap } from "./creator-program-roadmap";

export default function RoadmapLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <CreatorProgramRoadmap />
    </>
  );
}
