"use client";

import { useState } from "react";
import {
  Clapperboard,
  Crown,
  Home,
  KanbanSquare,
  Medal,
  MessageCircleQuestion,
  MessageSquareHeart,
  Plus,
  UserCog,
} from "lucide-react";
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

      {/* «+ Crea» SEMPRE VISIBILE (27/7, Cockpit 3 — punto 7 di Marco).
          Da qualunque pagina — Bacheca, Reputazione, Studio Video, Supporto —
          si poteva cominciare un progetto nuovo solo tornando prima alla
          schermata iniziale. L'azione che il prodotto esiste per fare era
          l'unica che chiedeva un passaggio in mezzo.
          Porta ai tre percorsi del Cockpit invece di creare al volo: creare
          subito un foglio bianco 1080×1080 sarebbe una scelta presa al posto di
          chi clicca, e la testata quei tre percorsi li mostra già. */}
      <SidebarItem
        expanded={expanded}
        href="/dashboard"
        icon={Plus}
        label={t("dash.newProject")}
        accent
        testId="sidebar-create"
      />
      <SidebarItem
          expanded={expanded}
        href="/dashboard"
        icon={Home}
        label={t("dash.home")}
        isActive={pathname === "/dashboard"}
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
        label={t("rep.title")}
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
