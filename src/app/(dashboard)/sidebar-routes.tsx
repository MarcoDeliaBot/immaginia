"use client";

import { useState } from "react";
import { Clapperboard, CreditCard, Crown, Home, MessageCircleQuestion, MessageSquareHeart } from "lucide-react";
import { usePathname } from "next/navigation";

import { FeedbackDialog } from "@/components/feedback-dialog";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";
import { useBilling } from "@/features/subscriptions/api/use-billing";

import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { SidebarItem } from "./sidebar-item";

export const SidebarRoutes = () => {
  const { t } = useI18n();
  const mutation = useCheckout();
  const billingMutation = useBilling();
  const { shouldBlock, isLoading, triggerPaywall } = usePaywall();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const pathname = usePathname();

  const onClick = () => {
    if (shouldBlock) {
      triggerPaywall();
      return;
    }

    billingMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-y-4 flex-1">
      {shouldBlock && !isLoading && (
        <>
          <div className="px-3">
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="w-full rounded-xl border-none hover:bg-white hover:opacity-75 transition"
              variant="outline"
              size="lg"
            >
              <Crown className="mr-2 size-4 fill-yellow-500 text-yellow-500" />
              {t("dash.upgrade")}
            </Button>
          </div>
          <div className="px-3">
            <Separator />
          </div>
        </>
      )}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem href="/dashboard" icon={Home} label={t("dash.home")} isActive={pathname === "/dashboard"} />
        {/* Studio Video V1 (Marco 19/7: "dove sta la parte di Video?" —
            era live su /video ma senza porta d'ingresso visibile) */}
        <SidebarItem href="/video" icon={Clapperboard} label={t("dash.video")} isActive={pathname === "/video"} />
      </ul>
      <div className="px-3">
        <Separator />
      </div>
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem href={pathname} icon={CreditCard} label={t("dash.billing")} onClick={onClick} />
        {/* Feedback online (Marco 18-19/7) */}
        <SidebarItem
          href={pathname}
          icon={MessageSquareHeart}
          label={t("feedback.title")}
          onClick={() => setFeedbackOpen(true)}
        />
        <SidebarItem
          href="mailto:info@immaginia.com"
          icon={MessageCircleQuestion}
          label={t("dash.support")}
        />
      </ul>
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
};
