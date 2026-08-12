import { protectServer } from "@/features/auth/utils";
import { plannerAttributionForPlan } from "@/features/planner/planner-render-policy";

import { LatePaymentBanner } from "@/features/subscriptions/components/late-payment-banner";
import { pianoDi } from "@/lib/server/abbonamento";

import { DashboardClient } from "../dashboard-client";
import { TemplatesSection } from "../templates-section";
import { DashboardFooterRow } from "../dashboard-footer-row";

// ─────────────────────────────────────────────────────────────────────────────
// IL CESTINO HA UN PERCORSO SUO (6/8, difetto segnalato da un cliente).
//
// ── PERCHÉ ESISTE QUESTA PAGINA ──
// Prima il cestino era `/dashboard?cestino=1`: **stesso percorso, altra query**.
// Misurato su questa build, dieci giri per volta: la navigazione da
// `/dashboard` a `/dashboard?cestino=1` **si perde una volta su tre o quattro**
// — il clic arriva, Next toglie il default, e poi non succede niente:
// l'indirizzo resta `/dashboard`. Ogni altra voce della barra, che punta a un
// percorso DIVERSO, arriva 5 volte su 5. Non è l'idratazione (fallisce anche
// aspettando che la rete si fermi e altri otto secondi) e non è lo stato della
// barra (tolto, e il difetto resta).
//
// Un percorso proprio toglie il problema alla radice invece di aggirarlo, e
// costa una pagina di sette righe. In più il cestino diventa una cosa che ha un
// indirizzo: si mette nei preferiti, il tasto «indietro» funziona, e un link in
// una risposta all'assistenza porta davvero dove dice.
//
// ── PERCHÉ RIPETE L'ALBERO DI `/dashboard` INVECE DI MOSTRARE SOLO L'ELENCO ──
// Perché il difetto da chiudere è la NAVIGAZIONE, e cambiare anche che cosa si
// vede sarebbe una seconda modifica dentro la stessa correzione: chi arriva qui
// deve trovare esattamente la pagina di prima, con la scheda giusta aperta.
// Se un giorno il cestino merita una schermata sua, la decisione si prende a
// parte — e adesso c'è il posto dove metterla.
//
// ⚠️ `/dashboard?cestino=1` CONTINUA A FUNZIONARE: era la strada di prima, sta
// nei preferiti di qualcuno e in almeno una risposta dell'assistenza. Lo legge
// `dashboard/page.tsx`, che passa la stessa prop.
// ─────────────────────────────────────────────────────────────────────────────
export default async function CestinoPage() {
  const session = await protectServer();
  const piano = await pianoDi(session.user.id, session.user.email);
  const plannerAttribution = plannerAttributionForPlan(piano.pagante);

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col space-y-7 pb-12 lg:space-y-8">
      <LatePaymentBanner />
      <DashboardClient cestino plannerAttribution={plannerAttribution} />
      <TemplatesSection />
      <DashboardFooterRow />
    </div>
  );
}
