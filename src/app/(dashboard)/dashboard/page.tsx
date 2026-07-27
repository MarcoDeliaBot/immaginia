import { protectServer } from "@/features/auth/utils";

import { DashboardClient } from "../dashboard-client";
import { TemplatesSection } from "../templates-section";
import { DashboardFooterRow } from "../dashboard-footer-row";

export default async function Home() {
  await protectServer();

  return (
    // Larghezza 1440 (riferimento approvato): `max-w-screen-xl` fermava tutto a
    // 1280 e su un monitor largo la Dashboard sembrava una colonna stretta
    // sospesa al centro. Lo spazio fra le sezioni sale a 40px (`space-y-10`),
    // che è il valore chiesto: 32–40.
    <div className="mx-auto flex max-w-[1360px] flex-col space-y-8 pb-10 lg:space-y-10">
      {/* CREATIVE COCKPIT (Marco 27/7, interventi 1 e 2).
          L'ORDINE È IL LAVORO, non un dettaglio: prima «riprendi + crea», poi i
          progetti, poi i TEMPLATE, e la gamification per ultima e compressa.
          Prima i template arrivavano dopo un blocco viola enorme, cioè quando
          chi cercava un punto di partenza aveva già smesso di cercarlo. */}
      <DashboardClient />
      <TemplatesSection />
      {/* Riga finale del riferimento: Quest e Controllo qualità affiancati. */}
      <DashboardFooterRow />
    </div>
  );
}
