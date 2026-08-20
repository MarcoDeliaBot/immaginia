import * as React from "react"

import { cn } from "@/lib/utils"

// ==========================================================================
// IL CAMPO DI TESTO NUDO
// ==========================================================================
// Nudo apposta: qui dentro NON entrano ne' icone ne' etichette. Lo usano 24
// file che si aspettano un <input> e basta; chi vuole l'icona dentro,
// l'etichetta che sale e l'occhio per le password usa `campo.tsx`, che si
// appoggia a questo senza riscriverlo.
//
// I DUE NUMERI CHE CONTANO
//   - il bordo e' 1,5px: a 1px sparisce sugli schermi fitti, a 2px sembra
//     una casella di un modulo di carta;
//   - il testo e' 18px (`forte`). Non e' un gusto: SOTTO I 16px il telefono
//     ingrandisce la pagina da solo appena si tocca il campo, e la schermata
//     salta. Delle otto misure dichiarate in tailwind.config.ts, `nota` vale
//     15px - troppo poco - e la prima buona e' `forte`. L'altezza sale a 48px
//     per contenerla, che e' anche la misura giusta per un dito.
//
// LA MESSA A FUOCO: il bordo diventa del marchio e dietro si accende l'alone
// morbido (`shadow-alone`, cioe' il marchio a bassa opacita'). L'outline di
// sistema si toglie SOLO perche' qui e' sostituito da due segnali piu' forti,
// non per farlo sparire: un campo a fuoco si vede da lontano.
//
// L'ERRORE parla il colore degli STATI, non quello del marchio: bordo rosso,
// e a fuoco l'alone viola NON si accende - se si accendesse, il marchio
// direbbe "errore" e smetterebbe di voler dire una cosa sola.
// Si comanda con `aria-invalid`, che e' gia' un attributo normale: nessuna
// proprieta' nuova, nessun contratto cambiato per i 24 file.
// ==========================================================================

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full rounded-12 border-[1.5px] border-input bg-background px-4 py-2 text-forte",
          "transition-[border-color,box-shadow] duration-200 ease-out",
          "file:border-0 file:bg-transparent file:text-min file:font-medium",
          "placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:border-primary focus-visible:shadow-alone",
          "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:border-destructive aria-[invalid=true]:focus-visible:shadow-none",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
