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
import { eventoPixel } from "@/features/marketing/consenso";
import { EVENTI } from "@/features/marketing/pixel";
import {
  PREZZO_ANNO,
  PREZZO_MESE,
  PREZZO_PROMO,
  PREZZO_PROMO_ANNO,
  euro,
  mesiRegalati,
} from "@/features/prezzi/prezzi";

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
        {/* ── IL PREZZO, NEL PAYWALL (30/7, punto 7) ──
            Fin qui la finestra elencava cosa si ottiene e non diceva quanto
            costa: chiedere di premere «Passa a Pro» senza dire il prezzo e'
            chiedere di firmare in bianco, ed e' il momento in cui la gente
            chiude. Il numero si legge da `features/prezzi`, l'unico posto dove
            e' scritto: qui una copia diventerebbe un secondo prezzo. */}
        <div className="rounded-xl bg-violet-50 p-4 text-center">
          <p className="text-[30px] font-bold leading-none text-slate-900">
            <span data-testid="paywall-prezzo">{euro(PREZZO_PROMO)} €</span>
            <span className="text-[15px] font-medium text-slate-500"> al mese</span>
          </p>
          {/* ⚠️ LE DUE CIFRE DEVONO VENIRE DALLA STESSA FASCIA (corretto l'8/8).
              Qui c'era `mesiRegalati()` senza argomenti, che confrontava il
              mensile PROMOZIONALE (5,90) con l'annuale ORDINARIO (79): a chi
              aveva appena letto «prezzo di lancio» veniva offerto l'anno al
              prezzo pieno — venti euro di troppo, su una promessa appena
              fatta. Adesso la coppia è esplicita, e la funzione non ha più
              valori predefiniti proprio perché questo non ricapiti. */}
          <p className="mt-1 text-[13.5px] text-slate-600">
            Prezzo di lancio invece di {euro(PREZZO_MESE)} € — e chi entra adesso
            lo tiene per sempre. Con l&apos;annuale ({euro(PREZZO_PROMO_ANNO)} €){" "}
            {mesiRegalati(PREZZO_PROMO, PREZZO_PROMO_ANNO)} mesi sono in regalo.
          </p>
        </div>
        <Separator />
        {/* ─────────────────────────────────────────────────────────────────
            ⚠️ RISCRITTA IL 5/8, E QUESTA È LA SUPERFICIE PEGGIORE IN CUI
            AVERE UNA BUGIA.

            Qui c'erano CINQUE voci, e quattro erano false: «progetti
            illimitati» (il gratis li ha già illimitati), «generazione di
            immagini con l'AI» (gratis, 8 al minuto), «rimozione sfondo in un
            clic» (gratis) ed «esportazioni senza filigrana» (nessuna filigrana
            esiste — l'unica nel codice è lo strumento con cui l'utente ne mette
            una sua). Le stesse frasi tolte da `/prezzi` lo stesso giorno.

            ⚠️ **Ed erano peggio qui che sul listino**: `/prezzi` la si sfoglia,
            questa finestra compare **nel momento esatto in cui uno decide se
            pagare** — cioè quando una frase falsa vale di più.

            Le due frasi false non sono rimaste come chiavi morte: sono state
            CANCELLATE da tutti e 32 i dizionari. Una frase falsa che resta nel
            codice torna in superficie alla prima ricerca di «cosa offre il Pro».

            Restano tre righe: due VERE oggi — i modelli riservati (l'unica cosa
            che il codice riserva davvero, `projects.ts` risponde 402) e i Brand
            Kit — e una che dichiara ciò che è in lavorazione invece di
            spacciarlo per presente.
            ───────────────────────────────────────────────────────────────── */}
        <ul className="space-y-2">
          {["pro.feature.templates", "pro.feature.projects", "pro.feature.ai"].map((chiave) => (
            <li key={chiave} className="flex items-center">
              <CheckCircle2 className="size-5 mr-2 shrink-0 fill-[#7C3AED] text-white" />
              <p className="text-sm text-muted-foreground">{t(chiave as never)}</p>
            </li>
          ))}
        </ul>
        <DialogFooter className="pt-2 mt-4 gap-y-2">
          <Button
            className="w-full grad-magia text-white hover:brightness-105"
            onClick={() => {
              // «Ha cominciato il pagamento»: qui, non dopo — dopo si e' gia'
              // su Stripe, che e' un altro dominio e il pixel non lo vede.
              eventoPixel(EVENTI.cassa);
              // ⚠️ Mensile, perche' e' il numero grande che questa finestra
              // mostra. L'annuale e' citato nel testo ma non e' comprabile da
              // qui: un pulsante solo non puo' vendere due cose, e la scelta
              // vuole nuove chiavi in 32 dizionari — e' una voce a se'.
              mutation.mutate({ piano: "pro", periodicita: "mensile" });
            }}
            disabled={mutation.isPending}
          >
            {t("pro.cta")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
