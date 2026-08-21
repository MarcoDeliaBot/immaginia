"use client"

import * as React from "react"
import { AlertCircle, Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// ==========================================================================
// IL CAMPO COMPLETO - icona dentro, etichetta che sale, occhio, errore
// ==========================================================================
// E' quello che serve alle schermate di accesso. NON riscrive `input.tsx`:
// ci si appoggia sopra, cosi' il bordo, l'alone e il colore dell'errore
// restano decisi in un posto solo. Il pulsante dell'occhio e' il `Button`
// condiviso in versione fantasma, non un bottone nudo del browser: la stessa
// messa a fuoco da tastiera di tutti gli altri pulsanti, gratis.
//
// L'ETICHETTA CHE SALE, e la trappola che ci sta dentro:
// sale quando il campo e' a fuoco (`peer-focus`) MA ANCHE quando e' pieno e
// nessuno lo sta guardando (`peer-[:not(:placeholder-shown)]`). Senza la
// seconda condizione, al ricaricamento della pagina - o quando il browser
// riempie da solo la posta e la password - l'etichetta resterebbe grande in
// mezzo al campo, SOPRA il testo gia' scritto. Perche' funzioni, l'input
// porta `placeholder=" "`: uno spazio, mai vuoto, se no `:placeholder-shown`
// non ha niente da mostrare e la regola non scatta mai.
//
// LE MISURE: l'etichetta salita e' 14px (`min`), che e' il pavimento del
// progetto - mai 13. Il testo dentro il campo resta 18px come in `input.tsx`,
// percio' il telefono non ingrandisce la pagina da solo.
//
// I NUMERI DELL'ALTEZZA, per chi dovesse ritoccarli: il campo e' 56px, il
// testo scende di 24px dall'alto per fare posto all'etichetta salita, e
// l'etichetta giu' sta a 24px cosi' cade ESATTAMENTE sulla riga del testo:
// sale e scende senza scartare di lato.
// ==========================================================================

export interface CampoProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "placeholder"> {
  /** Il nome del campo. Sale sopra il testo appena si scrive. */
  etichetta: string
  /** Facoltativa, dentro il campo a sinistra: si accende quando si scrive. */
  icona?: React.ReactNode
  /** Se c'e', il campo diventa rosso e il testo compare qui sotto. */
  errore?: string
  /** Per le password: aggiunge l'occhio che mostra e nasconde. */
  conOcchio?: boolean
  /** Le due etichette parlate dell'occhio. Hanno un valore predefinito, ma
   *  restano PROPRIETA' apposta: la regola del progetto e' che le stringhe
   *  dell'interfaccia vivano nei dizionari, non dentro i componenti. Chi usa
   *  questo campo in una schermata tradotta passa qui la sua chiave. */
  etichettaMostra?: string
  etichettaNascondi?: string
  /** Classi per il guscio, non per il campo: `className` resta dell'input. */
  classeGuscio?: string
}

const Campo = React.forwardRef<HTMLInputElement, CampoProps>(
  (
    {
      etichetta,
      icona,
      errore,
      conOcchio = false,
      etichettaMostra = "Mostra la password",
      etichettaNascondi = "Nascondi la password",
      classeGuscio,
      className,
      type,
      id,
      "aria-describedby": descrittoDa,
      ...props
    },
    ref
  ) => {
    const [mostra, setMostra] = React.useState(false)
    const idAutomatico = React.useId()
    const idCampo = id ?? idAutomatico
    const idErrore = `${idCampo}-errore`

    const tipoVero = conOcchio ? (mostra ? "text" : "password") : type

    return (
      <div className={cn("w-full", classeGuscio)}>
        <div className="relative">
          {/* L'input viene PRIMA nel documento perche' l'icona e l'etichetta
              lo guardano con `peer-`: in CSS si puo' guardare solo avanti. */}
          <Input
            id={idCampo}
            ref={ref}
            type={tipoVero}
            placeholder=" "
            aria-invalid={errore ? true : undefined}
            aria-describedby={cn(errore ? idErrore : undefined, descrittoDa) || undefined}
            className={cn(
              "peer h-14 pb-1 pt-6",
              icona ? "pl-12" : "pl-4",
              conOcchio ? "pr-12" : "pr-4",
              className
            )}
            {...props}
          />

          {icona ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors duration-200 peer-focus:text-marchio-testo [&_svg]:size-5"
            >
              {icona}
            </span>
          ) : null}

          <label
            htmlFor={idCampo}
            className={cn(
              "pointer-events-none absolute top-6 text-forte text-muted-foreground",
              "transition-all duration-200 ease-out",
              icona ? "left-12" : "left-4",
              "peer-focus:top-1.5 peer-focus:text-min peer-focus:text-marchio-testo",
              "peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:text-min",
              errore && "text-destructive peer-focus:text-destructive"
            )}
          >
            {etichetta}
          </label>

          {conOcchio ? (
            <span className="absolute right-2 top-1/2 -translate-y-1/2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMostra((prima) => !prima)}
                aria-label={mostra ? etichettaNascondi : etichettaMostra}
                aria-pressed={mostra}
                aria-controls={idCampo}
                className="text-muted-foreground hover:text-marchio-testo [&_svg]:size-5"
              >
                {mostra ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            </span>
          ) : null}
        </div>

        {errore ? (
          <p
            id={idErrore}
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-min text-destructive"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{errore}</span>
          </p>
        ) : null}
      </div>
    )
  }
)
Campo.displayName = "Campo"

export { Campo }
