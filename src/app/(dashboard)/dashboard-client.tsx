"use client";

// Dashboard V2 — stato condiviso tra hero (ricerca) e sezione progetti.
import { useState } from "react";

import { Hero } from "./hero";
import { ProjectsSection } from "./projects-section";
import { ActivitySection } from "./activity-section";

export const DashboardClient = () => {
  const [search, setSearch] = useState("");

  return (
    <>
      <Hero search={search} onSearch={setSearch} />
      <ProjectsSection search={search} />
      {/* chi-fa-cosa con orario (Marco 18-19/7) */}
      <ActivitySection />
    </>
  );
};
