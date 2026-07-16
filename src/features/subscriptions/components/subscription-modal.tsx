"use client";

import Image from "next/image";
import { CheckCircle2 } from "lucide-react";

import { useCheckout } from "@/features/subscriptions/api/use-checkout";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";

import { useI18n } from "@/lib/i18n";

import {
  Dialog,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

export const SubscriptionModal = () => {
  const { t } = useI18n();
  const mutation = useCheckout();
  const { isOpen, onClose } = useSubscriptionModal();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader className="flex items-center space-y-4">
          <Image
            src="/logo.svg"
            alt="Logo"
            width={36}
            height={36}
          />
          <DialogTitle className="text-center">
            {t("pro.title")}
          </DialogTitle>
          <DialogDescription className="text-center">
            {t("pro.desc")}
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <ul className="space-y-2">
          <li className="flex items-center">
            <CheckCircle2 className="size-5 mr-2 fill-[#7C3AED] text-white" />
            <p className="text-sm text-muted-foreground">
              {t("pro.feature.projects")}
            </p>
          </li>
          <li className="flex items-center">
            <CheckCircle2 className="size-5 mr-2 fill-[#7C3AED] text-white" />
            <p className="text-sm text-muted-foreground">
              {t("pro.feature.templates")}
            </p>
          </li>
          <li className="flex items-center">
            <CheckCircle2 className="size-5 mr-2 fill-[#7C3AED] text-white" />
            <p className="text-sm text-muted-foreground">
              {t("pro.feature.ai")}
            </p>
          </li>
          <li className="flex items-center">
            <CheckCircle2 className="size-5 mr-2 fill-[#7C3AED] text-white" />
            <p className="text-sm text-muted-foreground">
              {t("pro.feature.bg")}
            </p>
          </li>
          <li className="flex items-center">
            <CheckCircle2 className="size-5 mr-2 fill-[#7C3AED] text-white" />
            <p className="text-sm text-muted-foreground">
              {t("pro.feature.export")}
            </p>
          </li>
        </ul>
        <DialogFooter className="pt-2 mt-4 gap-y-2">
          <Button
            className="w-full grad-magia text-white hover:brightness-105"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {t("pro.cta")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
