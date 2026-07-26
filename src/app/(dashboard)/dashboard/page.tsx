import { protectServer } from "@/features/auth/utils";

import { DashboardClient } from "../dashboard-client";
import { TemplatesSection } from "../templates-section";
import { QuestPanel } from "../quest-panel";

export default async function Home() {
  await protectServer();

  return (
    <div className="flex flex-col space-y-8 max-w-screen-xl mx-auto pb-10">
      {/* CREATIVE COCKPIT (Marco 27/7, interventi 1 e 2).
          L'ORDINE È IL LAVORO, non un dettaglio: prima «riprendi + crea», poi i
          progetti, poi i TEMPLATE, e la gamification per ultima e compressa.
          Prima i template arrivavano dopo un blocco viola enorme, cioè quando
          chi cercava un punto di partenza aveva già smesso di cercarlo. */}
      <DashboardClient />
      <TemplatesSection />
      <QuestPanel />
    </div>
  );
}
