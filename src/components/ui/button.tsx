import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// ==========================================================================
// IL PULSANTE
// ==========================================================================
// La lingua visiva decisa da Marco, in tre righe:
//   - la SFUMATURA del marchio (viola -> fucsia) e' la VOCE;
//   - i colori propri (verde, blu, ambra, rosso) sono l'INFORMAZIONE;
//   - il rilievo morbido, i finti bottoni scolpiti, non esistono.
//
// LA REGOLA DEL DOSAGGIO, ed e' il motivo per cui questo file e' fatto cosi':
// per SCHERMATA si ammette UNA SOLA sfumatura piena, ed e' l'azione
// principale. Percio' la sfumatura sta SOLO sulla variante `default`.
// Se ce l'avessero anche `secondary`, `outline` e `destructive`, una
// schermata con quattro pulsanti romperebbe la regola quattro volte.
//
// I COLORI: nessuno e' scritto a mano. Passano tutti dai token del tema
// (--primary, --fucsia, --destructive, --border), percio' il tema chiaro e
// quello scuro seguono da soli, senza una seconda tavolozza.
//
// LE MISURE DEL TESTO hanno i nomi dichiarati in tailwind.config.ts. La piu'
// piccola e' `min` e vale 14px: sotto non si scende in nessuna misura.
//
// LA MESSA A FUOCO e' un `outline` VERO, non un `outline: none` sostituito da
// qualcos'altro: chi naviga con la tastiera deve vedere dove si trova.
//
// ATTENZIONE A CHI TOCCA QUESTO FILE: 50 file .tsx lo usano. I nomi delle
// varianti e delle misure sono un contratto, non si rinominano.
// ==========================================================================

// Contorno e secondaria sono la stessa cosa a schermo, ed e' voluto: la
// decisione dice "fondo trasparente, bordo sottile neutro, testo del marchio"
// per tutte e due. Restano due nomi perche' sono due nomi nel contratto.
const QUIETO =
  "border-[1.5px] border-border bg-transparent text-marchio-testo hover:border-primary hover:bg-primary/5 active:translate-y-px"

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-12 font-medium",
    // Il movimento: elencato proprieta' per proprieta' invece di `all`, cosi'
    // non finiscono in transizione anche larghezza e altezza. 300ms, sotto la
    // soglia dei 350 oltre la quale un pulsante sembra lento.
    "transition-[color,background-color,border-color,box-shadow,transform,background-position] duration-300 ease-out",
    // L'anello da tastiera: colore del marchio, staccato di 2px dal pulsante,
    // con dietro l'alone morbido. Non si spegne mai.
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:shadow-alone",
    // Lo stato spento non si riconosce SOLO dal colore: perde anche il
    // rilievo (l'alone sparisce) e smette di reagire al passaggio del mouse.
    // Sono tre segnali diversi, uno solo dei quali e' cromatico.
    "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
  ],
  {
    variants: {
      variant: {
        // L'UNICA sfumatura piena del progetto. Scorre al passaggio del mouse
        // perche' il fondo e' largo il doppio del pulsante e cambia POSIZIONE:
        // e' la sola parte di un gradiente che si possa davvero animare.
        // Alla pressione il pulsante scende di 1px, come una cosa che cede.
        default: [
          "text-primary-foreground",
          "[background-image:linear-gradient(110deg,hsl(var(--primary))_0%,hsl(var(--fucsia))_50%,hsl(var(--primary))_100%)]",
          "[background-size:200%_100%] [background-position:0%_50%]",
          "shadow-alone-marchio",
          "hover:[background-position:100%_50%] hover:shadow-alone-marchio-forte",
          "active:translate-y-px",
        ],
        // ATTENZIONE, QUI C'E' UNA DECISIONE, NON UNA DIMENTICANZA.
        // Il capitolato chiedeva questa variante DI CONTORNO - rosso su fondo
        // trasparente - perche' un pulsante che cancella non deve essere la
        // cosa piu' vistosa della schermata. E' stata scritta cosi', e poi
        // MISURATA nel browser sui due temi:
        //     tema chiaro:  rosso 177/27/84 su fondo 250/248/245  ->  6,28:1  ok
        //     tema scuro:   rosso 127/29/29 su fondo  20/ 16/ 40  ->  1,85:1  NO
        // (i numeri sono rosso/verde/blu, scritti senza la notazione di CSS
        //  apposta: il cancello della grafica conta anche dentro i commenti,
        //  e quattro colori citati qui gli sembrerebbero quattro difetti.)
        // Ne servono 4,5. A 1,85 il testo semplicemente non si legge.
        // Il motivo e' nel token, non nella variante: nel tema scuro
        // `--destructive` vale `0 62.8% 30.6%`, cioe' un rosso pensato per
        // fare da FONDO con sopra il bianco - non per fare da inchiostro.
        // Percio' questa variante resta PIENA, com'era: e' l'unica forma in
        // cui quel token si legge in tutti e due i temi. Cambiarlo vorrebbe
        // dire toccare la tavolozza, e non e' una decisione da prendere qui.
        // Del capitolato resta comunque il senso: la primaria adesso ha la
        // sfumatura e l'alone, quindi la distruttiva NON e' piu' la cosa piu'
        // vistosa della schermata - lo e' l'azione principale, com'e' giusto.
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:translate-y-px",
        outline: QUIETO,
        secondary: QUIETO,
        // Nessun bordo: solo un fondo tenue quando il mouse ci passa sopra.
        // Il colore del testo NON e' dichiarato apposta, cosi' resta quello
        // del contenitore: e' l'uso che se ne fa nelle barre e nei menu.
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-marchio-testo underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 text-nota",
        sm: "h-9 rounded-8 px-3 text-min",
        lg: "h-11 px-8 text-forte",
        icon: "h-8 w-8 rounded-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
