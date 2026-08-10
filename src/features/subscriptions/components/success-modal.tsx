"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { useSuccessModal } from "@/features/subscriptions/store/use-success-modal";

import { useI18n } from "@/lib/i18n";

import {
  Dialog,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const SuccessModal = () => {
  const { t } = useI18n();
  const router = useRouter();
  const { isOpen, onClose, piano } = useSuccessModal();
  // Il nome del piano non si traduce — «Pro» e «Ultra» sono nomi propri — ma
  // la frase intorno si': le chiavi portano un segnaposto `{piano}`. Se il
  // piano non e' arrivato si ricade sulle chiavi vecchie, che non lo nominano
  // affatto invece di nominarne uno sbagliato.
  // ⚠️ Il nome del piano NON si traduce — «Pro» e «Ultra» sono nomi propri —
  // ma la frase intorno sì: le chiavi portano il segnaposto `{piano}`. Prima
  // il nome era dentro il testo tradotto, quindi la conferma diceva «Benvenuto
  // in Pro» anche a chi comprava Ultra.
  //
  // ⚠️ E non sono chiavi NUOVE: sono le stesse, riscritte. Aggiungerne due
  // costava 29 byte compressi oltre il tetto del pacchetto dell'editor, che
  // porta con sé il dizionario. Il tetto non si alza.
  const nome = piano === "ultra" ? "Ultra" : piano === "pro" ? "Pro" : null;

  const handleClose = () => {
    router.replace("/");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader className="flex items-center space-y-4">
          <Image
            src="/logo.svg"
            alt="Logo"
            width={36}
            height={36}
          />
          <DialogTitle className="text-center">
            {t("pro.success", { piano: nome ?? "Pro" })}
          </DialogTitle>
          <DialogDescription className="text-center">
            {t("pro.success.desc", { piano: nome ?? "Pro" })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-2 mt-4 gap-y-2">
          <Button
            className="w-full"
            onClick={handleClose}
          >
            {t("common.continue")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
