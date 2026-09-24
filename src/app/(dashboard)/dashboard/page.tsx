import { protectServer } from "@/features/auth/utils";

import { LatePaymentBanner } from "@/features/subscriptions/components/late-payment-banner";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";

import { DashboardClient } from "../dashboard-client";
// LETTERA 462 (dieta): la sezione Modelli arriva dopo la prima vernice
// (ssr:false, stesso gesto dei pannelli Quest della voce 82).
import { TemplatesSection } from "../templates-section-lazy";
import { DashboardFooterRow } from "../dashboard-footer-row";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard · Immaginia" };


// ⚠️ `searchParams` SI LEGGE QUI, e non nel client (6/8, difetto di un cliente).
// La voce «Cestino» della barra porta a `/dashboard?cestino=1`: e' una
// navigazione morbida, che cambia la query e non rimonta niente. Un effetto nel
// client con le dipendenze vuote non ripartiva, e il cestino restava invisibile.
// Il server invece viene reso di nuovo a ogni cambio di query, quindi questo
// booleano arriva sempre aggiornato — senza il confine Suspense che
// `useSearchParams` avrebbe imposto a tutto il ramo.
export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await protectServer();
  const plannerEntitlements = await plannerEntitlementsForUser(
    session.user.id,
    session.user.email,
  );
  const cestino = ((await searchParams) ?? {}).cestino !== undefined;

  return (
    // Larghezza 1440 (riferimento approvato): `max-w-screen-xl` fermava tutto a
    // 1280 e su un monitor largo la Dashboard sembrava una colonna stretta
    // sospesa al centro. Lo spazio fra le sezioni sale a 40px (`space-y-10`),
    // che è il valore chiesto: 32–40.
    <div className="mx-auto flex max-w-[1440px] flex-col space-y-7 pb-12 lg:space-y-8">
      {/* CREATIVE COCKPIT (Marco 27/7, interventi 1 e 2).
          L'ORDINE È IL LAVORO, non un dettaglio: prima «riprendi + crea», poi i
          progetti, poi i TEMPLATE, e la gamification per ultima e compressa.
          Prima i template arrivavano dopo un blocco viola enorme, cioè quando
          chi cercava un punto di partenza aveva già smesso di cercarlo. */}
      {/* In cima a tutto, e solo quando serve: un pagamento non riuscito e' la
          cosa piu' urgente che possa esserci su questa pagina, e ha tre giorni
          di tempo. Sotto il Cockpit non lo vedrebbe nessuno. */}
      <LatePaymentBanner />
      <DashboardClient
        cestino={cestino}
        plannerEntitlements={plannerEntitlements}
      />
      <TemplatesSection />
      {/* Riga finale del riferimento: Quest e Controllo qualità affiancati. */}
      <DashboardFooterRow />
    </div>
  );
}
