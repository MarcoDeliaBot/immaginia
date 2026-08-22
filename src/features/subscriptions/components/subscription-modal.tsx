"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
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
import { cn } from "@/lib/utils";
import { eventoPixel } from "@/features/marketing/consenso";
import { EVENTI } from "@/features/marketing/pixel";
import {
  PREZZO_ANNO,
  PREZZO_MESE,
  euro,
  mesiRegalati,
  type Periodicita,
} from "@/features/prezzi/prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// IL PAYWALL VENDE QUELLO CHE NOMINA (blocco L4b, 8/8)
//
// ── COS'ERA ──
// Un pulsante solo, cablato su `periodicita: "mensile"`, sotto un testo che
// diceva «con l'annuale N mesi sono in regalo». Cioè la finestra **nominava**
// un'offerta e poi non la vendeva: chi la voleva doveva uscire di qui, trovare
// `/prezzi`, e ricominciare. Il commento di allora lo sapeva e lo dichiarava —
// «un pulsante solo non può vendere due cose» — ed è diventato questo blocco.
//
// ── L'ANNUALE È QUELLO PRESELEZIONATO ──
// Stessa decisione già presa su `/prezzi`, e per la stessa ragione scritta lì:
// l'annuale è **il prezzo più basso al mese**. Aprire sul mensile vuol dire
// mostrare per primo il numero più alto e sperare che l'utente trovi da solo
// lo sconto. Due superfici che vendono la stessa cosa non possono partire da
// due punti diversi.
//
// ── ⚠️ QUI NON SI ANNUNCIA LA PROMOZIONE DEI PRIMI 500, E NON È UNA DIMENTICANZA
// Il prezzo mostrato è quello del **primo anno** (7,90 · 79), non quello di
// lancio (5,90 · 59). La promozione è un **conto alla rovescia**: dipende da
// quanti dei 500 posti sono presi, e quel numero lo sa solo il server —
// `/prezzi` lo legge con `postiPromo()`. Una finestra del browser che lo
// indovinasse mostrerebbe un numero fermo, ed è esattamente il modo di perdere
// una persona: basta che torni fra un mese e trovi lo stesso conteggio.
// Il prezzo del primo anno invece è vero sempre, e chi è fra i primi 500 paga
// **meno** di quanto ha letto — mai di più. Il conto vero sta su `/prezzi`, a
// un clic da qui.
//
// ── ⚠️ E FINCHÉ I PIANI SONO SPENTI, QUESTA FINESTRA NON VENDE ──
// Trovato costruendo questo blocco, e non era nella richiesta: con
// `PIANI_A_PAGAMENTO_ATTIVI = false` gli otto prezzi su Stripe non esistono
// ancora, quindi il checkout risponde **400 «Prezzo non configurato»** e chi
// premeva «Passa a Pro» riceveva un avviso rosso generico. Un vicolo cieco che
// non diceva di esserlo. `/prezzi` questa distinzione la faceva già da giorni
// («In arrivo — non ancora acquistabile»): quella decisione è di Marco, ed era
// applicata a una superficie sola.
// ─────────────────────────────────────────────────────────────────────────────

/** Le tre righe di cosa si ottiene. Fuori dal corpo: non cambiano mai. */
const VANTAGGI = [
  "pro.feature.templates",
  "pro.feature.projects",
  "pro.feature.ai",
] as const;

/**
 * Se il pubblico può comprare, letto dall'attributo che il layout radice
 * scrive sul `<body>`.
 *
 * ⚠️ **Parte da «no».** La modalità di vendita è una variabile solo-server: qui
 * non arriva, e non deve arrivare. Il primo fotogramma mostra sempre la forma
 * «beta», e se le vendite sono davvero aperte diventa acquistabile subito dopo.
 * Il verso sbagliato — partire da «sì» — offrirebbe per un istante un acquisto
 * che può non esistere, ed è l'unico errore che qui non si può fare.
 */
const useVenditeAperte = (): boolean => {
  const [aperte, setAperte] = useState(false);
  useEffect(() => {
    setAperte(document.body.dataset.vendite === "aperte");
  }, []);
  return aperte;
};

export const SubscriptionModal = () => {
  const { t } = useI18n();
  const mutation = useCheckout();
  const { isOpen, onClose } = useSubscriptionModal();
  const PIANI_A_PAGAMENTO_ATTIVI = useVenditeAperte();
  const [periodo, setPeriodo] = useState<Periodicita>("annuale");

  const annuale = periodo === "annuale";
  const regalo = mesiRegalati(PREZZO_MESE, PREZZO_ANNO);
  // Il numero grande è **sempre al mese**, anche sull'annuale: è l'unico modo
  // di confrontare due periodi con un colpo d'occhio. Il totale annuo sta nella
  // riga sotto, perché è quello che viene addebitato davvero.
  const alMese = annuale ? PREZZO_ANNO / 12 : PREZZO_MESE;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader className="flex items-center space-y-4">
          <Image src="/logo.svg" alt="Logo" width={36} height={36} />
          <DialogTitle className="text-center">{t("pro.title")}</DialogTitle>
          <DialogDescription className="text-center">
            {t("pro.desc")}
          </DialogDescription>
        </DialogHeader>

        {!PIANI_A_PAGAMENTO_ATTIVI && (
          <p
            data-testid="paywall-non-acquistabile"
            className="mx-auto rounded-full bg-amber-100 px-3 py-1 text-min font-semibold text-amber-900"
          >
            {t("pro.beta.pill")}
          </p>
        )}

        {/* ── LA SCELTA FRA ANNO E MESE ────────────────────────────────────
            Due pulsanti veri, non un interruttore: un interruttore ha uno
            stato «acceso» che non dice quale dei due si sta guardando, e
            questa scelta la deve capire chi la legge di sfuggita mentre
            decide se pagare. */}
        <div
          role="group"
          aria-label={t("pro.title")}
          data-testid="paywall-periodo"
          className="mx-auto flex w-full max-w-[320px] rounded-full bg-muted p-1"
        >
          {(["annuale", "mensile"] as const).map((quale) => (
            <button
              key={quale}
              type="button"
              data-testid={`paywall-periodo-${quale}`}
              aria-pressed={periodo === quale}
              onClick={() => setPeriodo(quale)}
              // ⚠️ IL VANTAGGIO STA SOTTO, NON ACCANTO (trovato guardando lo
              // scatto, non le asserzioni: erano tutte verdi). Di fianco
              // all'etichetta «2 mesi in regalo» andava a capo dentro la
              // pillola e la sfondava — in italiano, e in tedesco sarebbe stato
              // peggio. Incolonnati, la riga non si spezza e le due linguette
              // restano alte uguali.
              className={cn(
                "flex flex-1 flex-col items-center justify-center rounded-full px-2 py-1.5 text-min font-semibold leading-tight transition",
                periodo === quale
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>
                {t(quale === "annuale" ? "pro.periodo.annuale" : "pro.periodo.mensile")}
              </span>
              {/* La riga c'è su **tutte e due**, vuota sul mensile: senza, la
                  linguetta dell'anno sarebbe più alta dell'altra e la pillola
                  si sbilancerebbe a ogni clic. */}
              <span className="min-h-[14px] whitespace-nowrap text-[11px] font-bold text-[#7C3AED]">
                {quale === "annuale"
                  ? t("pro.periodo.regalo", { mesi: String(regalo) })
                  : " "}
              </span>
            </button>
          ))}
        </div>

        {/* ── IL PREZZO (30/7, punto 7) ──
            Fin qui la finestra elencava cosa si ottiene e non diceva quanto
            costa: chiedere di premere «Passa a Pro» senza dire il prezzo è
            chiedere di firmare in bianco, ed è il momento in cui la gente
            chiude. Il numero si legge da `features/prezzi`, l'unico posto dove
            è scritto: qui una copia diventerebbe un secondo prezzo. */}
        <div className="rounded-xl bg-violet-50 p-4 text-center">
          <p className="text-[30px] font-bold leading-none text-foreground">
            <span data-testid="paywall-prezzo">{euro(alMese)} €</span>
            <span className="text-[15px] font-medium text-muted-foreground">
              {" "}
              {t("pro.prezzo.alMese")}
            </span>
          </p>
          <p className="mt-1 text-min text-muted-foreground" data-testid="paywall-nota">
            {annuale
              ? t("pro.prezzo.notaAnnuale", {
                  totale: euro(PREZZO_ANNO),
                  mesi: String(regalo),
                })
              : t("pro.prezzo.notaMensile", { mesi: String(regalo) })}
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
          {VANTAGGI.map((chiave) => (
            <li key={chiave} className="flex items-center">
              <CheckCircle2 className="size-5 mr-2 shrink-0 fill-[#7C3AED] text-primary-foreground" />
              <p className="text-sm text-muted-foreground">{t(chiave)}</p>
            </li>
          ))}
        </ul>

        <DialogFooter className="pt-2 mt-4 gap-y-2">
          {PIANI_A_PAGAMENTO_ATTIVI ? (
            <Button
              className="w-full grad-magia text-primary-foreground hover:brightness-105"
              data-testid="paywall-compra"
              onClick={() => {
                // «Ha cominciato il pagamento»: qui, non dopo — dopo si è già
                // su Stripe, che è un altro dominio e il pixel non lo vede.
                eventoPixel(EVENTI.cassa);
                // ⚠️ Si manda **la scelta**, mai un prezzo e mai la fascia: la
                // fascia (primi 500 / primo anno / rinnovo) la conta il server.
                mutation.mutate({ piano: "pro", periodicita: periodo });
              }}
              disabled={mutation.isPending}
            >
              {t("pro.cta")}
            </Button>
          ) : (
            <div className="w-full space-y-3">
              <p
                data-testid="paywall-avviso-beta"
                className="text-[13px] leading-[1.45] text-muted-foreground"
              >
                {t("pro.beta.avviso")}
              </p>
              <Button
                asChild
                variant="outline"
                className="w-full"
                data-testid="paywall-vedi-prezzi"
              >
                <Link href="/prezzi" onClick={onClose}>
                  {t("pro.beta.cta")}
                </Link>
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
