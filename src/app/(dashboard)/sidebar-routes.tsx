"use client";

import { useState } from "react";
import {
  Clapperboard,
  Crown,
  Home,
  KanbanSquare,
  Medal,
  LayoutTemplate,
  MessageCircleQuestion,
  MessageSquareHeart,
  Plus,
  UserCog,
  Users,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { FeedbackDialog } from "@/components/feedback-dialog";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

import { useI18n } from "@/lib/i18n";

import { SidebarItem } from "./sidebar-item";

// Sidebar dashboard SOLO ICONE (Marco 19/7):
// - Billing TOLTO (resta nel menu avatar e nella pagina /account)
// - "Impostazioni account" AGGIUNTO in alto
// - Feedback + Support spinti IN BASSO (mt-auto)
export const SidebarRoutes = ({ expanded }: { expanded?: boolean } = {}) => {
  const { t } = useI18n();
  const checkout = useCheckout();
  const { shouldBlock, isLoading, triggerPaywall } = usePaywall();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const pathname = usePathname();

  return (
    <div className="flex min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:gap-1 lg:overflow-visible lg:px-3 lg:py-4">
      {/* Passa a Pro: in icon-only diventa una corona (solo se free) */}
      {shouldBlock && !isLoading && (
        <SidebarItem
          expanded={expanded}
          href={pathname}
          icon={Crown}
          label={t("dash.upgrade")}
          accent
          onClick={() => checkout.mutate()}
        />
      )}

      {/* «+ Crea» è salito in TESTATA (27/7, riferimento approvato). Tenerlo
          anche qui lo mostrava due volte nella stessa schermata, e a barra
          aperta l'etichetta veniva pure troncata in «Crea un nuovo...».
          L'azione resta raggiungibile da ogni pagina: la testata c'è sempre. */}
      <SidebarItem
          expanded={expanded}
        href="/dashboard"
        icon={Home}
        label={t("dash.home")}
        isActive={pathname === "/dashboard"}
      />
      {/* ── VOCI DEL RIFERIMENTO (27/7) ───────────────────────────────────────
          Il riferimento approvato elenca anche **Brand Kit** e **Analytics**.
          Non ci sono: nessuna pagina, nessun codice, nessuna traduzione — è la
          stessa assenza che il 27/7 ho trovato dichiarata per errore come
          «fatta» nell'analisi della concorrenza.
          Non le metto. Una voce di menu che porta a una pagina che non esiste
          e' peggio di una voce mancante: la prima volta sembra un guasto, la
          seconda insegna a diffidare del menu intero. Restano in coda come
          lavoro da fare, e appena esisteranno la riga qui e' di tre secondi. */}
      <SidebarItem
        expanded={expanded}
        href="/modelli"
        icon={LayoutTemplate}
        label={t("dash.nav.templates")}
        isActive={pathname.startsWith("/modelli")}
      />
      <SidebarItem
        expanded={expanded}
        href="/genera-immagini"
        icon={Wand2}
        label={t("dash.nav.aiStudio")}
        badgeText={t("dash.nav.new")}
        isActive={pathname === "/genera-immagini"}
      />
      <SidebarItem
        expanded={expanded}
        href="/gallery"
        icon={Users}
        label={t("dash.nav.community")}
        isActive={pathname.startsWith("/gallery")}
      />
      <SidebarItem
          expanded={expanded}
        href="/video"
        icon={Clapperboard}
        label={t("dash.video")}
        isActive={pathname === "/video"}
      />
      <SidebarItem
          expanded={expanded}
        href="/board"
        icon={KanbanSquare}
        label={t("board.title")}
        isActive={pathname === "/board"}
      />
      <SidebarItem
          expanded={expanded}
        href="/reputazione"
        icon={Medal}
        label={t("dash.nav.reputation")}
        isActive={pathname === "/reputazione"}
      />
      <SidebarItem
          expanded={expanded}
        href="/account"
        icon={UserCog}
        label={t("account.profile")}
        isActive={pathname === "/account"}
      />

      {/* Feedback + Support IN BASSO */}
      <div className="flex gap-0.5 lg:mt-auto lg:flex-col lg:gap-1">
        {/* Box promozionale (riferimento approvato). Compare SOLO a barra
            aperta: da chiusa sarebbe un rettangolo colorato senza parole, cioè
            un elemento che occupa spazio e non dice niente. E resta piccolo di
            proposito — la richiesta era esplicita: «non deve sembrare un banner
            pubblicitario invadente». */}
        {expanded && (
          <div className="hidden lg:block">
            <div className="rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-3 text-white">
              <p className="text-[13px] font-bold">✨ {t("dash.promo.title")}</p>
              <p className="mt-1 text-[12.5px] leading-4 text-violet-100">
                {t("dash.promo.body")}
              </p>
              <Link
                href="/genera-immagini"
                data-testid="sidebar-promo"
                className="mt-2.5 inline-flex h-8 items-center rounded-lg bg-white/20 px-3 text-[12.5px] font-semibold transition hover:bg-white/30"
              >
                {t("dash.promo.cta")}
              </Link>
            </div>
          </div>
        )}
        <SidebarItem
          expanded={expanded}
          href={pathname}
          icon={MessageSquareHeart}
          label={t("feedback.title")}
          onClick={() => setFeedbackOpen(true)}
        />
        <SidebarItem
          expanded={expanded}
          href="/support"
          icon={MessageCircleQuestion}
          label={t("dash.support")}
          isActive={pathname === "/support"}
        />
      </div>

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
};
