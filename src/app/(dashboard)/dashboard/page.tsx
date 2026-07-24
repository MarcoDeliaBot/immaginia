import { protectServer } from "@/features/auth/utils";

import { DashboardClient } from "../dashboard-client";
import { TemplatesSection } from "../templates-section";
import { QuestPanel } from "../quest-panel";

export default async function Home() {
  await protectServer();

  return (
    <div className="flex flex-col space-y-8 max-w-screen-xl mx-auto pb-10">
      {/* Dashboard V2: hero "che cosa vuoi creare oggi" + progetti con
          anteprime (percorso ANALISI-CANVA-2026, Fase 1). I template
          restano sotto i progetti recenti, come su Canva. */}
      <DashboardClient />
      <QuestPanel />
      <TemplatesSection />
    </div>
  );
}
