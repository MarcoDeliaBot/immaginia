"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import * as React from "react";
import { useRef } from "react";

import { SCELTE_TEMA, type SceltaTema } from "@/lib/tema/nucleo";

/** Le icone della variante a icone (dashboard, 29/8): la stessa linea a tratto
 * di tutte le icone della barra. Per «sistema» il mezzo sole e la mezza luna:
 * è la scelta che guarda entrambe. */
const ICONE = {
  giorno: Sun,
  notte: Moon,
  sistema: SunMoon,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// IL COMANDO A TRE VIE — Giorno / Notte / Sistema (voce 132)
//
// ── ⚠️ PERCHÉ NON C'È NEMMENO UNA PAROLA VISIBILE QUI DENTRO ──
// Le etichette arrivano tutte da `etichette`, tipizzate e obbligatorie. Non è
// purismo: al 15/8 i dizionari delle 36 lingue sono di un'altra lavorazione
// (voce 125/126) e non si toccano. Scrivere qui «Giorno» in italiano avrebbe
// voluto dire consegnare un comando che parla una lingua sola a un sito che ne
// parla 36, e poi dover ricordare di tornarci. Così il componente è finito, e
// quando i dizionari si liberano si aggiungono le chiavi e lo si monta.
//
// Il componente è CONTROLLATO: non sa dove la scelta viene ricordata, non parla
// con `localStorage`, non tocca il documento. Riceve `valore` e chiama
// `onCambia`. Chi lo monta lo collega a `useTema()`, che è dove vivono la
// persistenza e l'ascolto del sistema operativo.
//
// ── LE TRE VIE SONO TRE, NON DUE PIÙ UNA ──
// «Sistema» non è uno stato speciale: è una scelta come le altre, e si può
// tornarci quando si vuole. Tornarci deve RIACCENDERE l'automatismo, cioè la
// pagina deve subito prendere il colore che il sistema operativo ha in quel
// momento — non restare sull'ultimo colore scelto a mano. Quella parte la fa il
// motore (`lib/tema/motore.ts`); qui si garantisce che la terza via esista e sia
// raggiungibile da tastiera come le altre.
//
// ── ⚠️ IL COMPORTAMENTO DA TASTIERA È QUELLO DI UN GRUPPO DI RADIO ──
// Non è una fila di pulsanti. In un `radiogroup` il Tab entra e esce dal gruppo
// UNA volta (tabindex mobile: solo la voce scelta è raggiungibile con Tab), e
// dentro ci si muove con le frecce — che spostano il fuoco E scelgono. È quello
// che uno screen reader annuncia come «gruppo, 1 di 3, selezionato», ed è la
// ragione per cui non si usano tre `<button>` indipendenti: con quelli il Tab
// costerebbe tre pressioni e nessuno saprebbe che le tre voci sono alternative.
// ─────────────────────────────────────────────────────────────────────────────

export interface EtichetteTema {
  /** Nome accessibile del gruppo. Non è un titolo visibile: è ciò che annuncia
   *  lo screen reader quando il fuoco entra («Aspetto», «Appearance»…). */
  gruppo: string;
  giorno: string;
  notte: string;
  sistema: string;
}

export interface SelettoreTemaProps {
  valore: SceltaTema;
  onCambia: (scelta: SceltaTema) => void;
  etichette: EtichetteTema;
  className?: string;
  /**
   * Chi dipinge lo stato «scelto».
   *
   * ── ⚠️ PERCHÉ QUESTA SCELTA ESISTE, E NON È UN VEZZO ──
   * `"tailwind"` (il difetto) colora la voce attiva con le classi del progetto,
   * decise da React. Va benissimo dove il comando compare dopo l'idratazione.
   *
   * `"css"` non emette NESSUNA classe di colore: lo stato visivo lo dà il foglio
   * di stile ospite leggendo `:root[data-scelta-tema="…"]`. Serve dove il
   * comando è nell'HTML della prima risposta — come la barra della console —
   * perché lì React idrata con l'istantanea del SERVER, che non può conoscere la
   * scelta: per un fotogramma la voce evidenziata sarebbe quella sbagliata. È lo
   * stesso lampo che la voce 132 toglie dalla pagina, in piccolo e sul comando
   * che dovrebbe governarlo. Il CSS invece legge un attributo che lo script
   * d'avvio ha già scritto prima del primo disegno, quindi nasce giusto.
   *
   * `aria-checked` e il `tabIndex` restano di React in tutti e due i casi: sono
   * lo stato ACCESSIBILE, si assestano all'idratazione e nessuno li «vede»
   * lampeggiare.
   */
  pittura?: "tailwind" | "css";
  /**
   * Voci solo-icona (Marco, 29/8: «nella dashboard metti solo le icone»).
   * Chiaro diventa il sole, scuro la luna, automatico il mezzo sole e mezza
   * luna — la linea a tratto lucide, la stessa delle icone vicine nella barra,
   * e non i cieli animati della console che restano un pezzo da solo.
   * La PAROLA non si perde: diventa `aria-label` e `title`, quindi lo screen
   * reader annuncia la voce tradotta («Chiaro», «Light», …) e al passaggio
   * del mouse ricompare il nome.
   */
  icone?: boolean;
  /**
   * L'ordine delle voci. Predefinito: quello del motore (giorno, notte,
   * sistema), che è l'ordine delle montature esistenti. La pillola della home
   * (voce 132-C, lettera 376/379) porta «Automatico» prima, come nel
   * riferimento di Marco: Auto · ☀︎ · ☾.
   */
  ordine?: readonly SceltaTema[];
  /**
   * Le voci che si disegnano come ICONA (lucide) invece che come parola; la
   * parola non si perde: diventa `aria-label` + `title`, come fa `icone`.
   * Compatibile: le montature esistenti non lo passano e non cambiano un
   * pixel. La pillola della home lo usa per ☀︎ e ☾, restando «Automatico»
   * come parola (§4.2 della lettera 376).
   */
  iconaSu?: readonly SceltaTema[];
}

/** Le tre voci nell'ordine predefinito: quello del motore. */
const ORDINE: readonly SceltaTema[] = SCELTE_TEMA;

export const SelettoreTema = ({
  valore,
  onCambia,
  etichette,
  className,
  pittura = "tailwind",
  icone = false,
  ordine,
  iconaSu,
}: SelettoreTemaProps) => {
  const gruppo = useRef<HTMLDivElement>(null);
  /** La sequenza mostrata: quella del motore, se il montatore non la cambia. */
  const sequenza = ordine ?? ORDINE;

  /** Sposta il fuoco sulla voce `indice` e la sceglie, come vuole il pattern. */
  const vaiA = (indice: number) => {
    const quante = sequenza.length;
    // Il resto sempre positivo: da «Giorno» con freccia sinistra si arriva a
    // «Sistema», non a `-1`.
    const scelta = ORDINE[((indice % quante) + quante) % quante];
    onCambia(scelta);
    gruppo.current
      ?.querySelector<HTMLButtonElement>(`[data-scelta="${scelta}"]`)
      ?.focus();
  };

  const allaTastiera = (evento: React.KeyboardEvent<HTMLButtonElement>, indice: number) => {
    switch (evento.key) {
      case "ArrowRight":
      case "ArrowDown":
        evento.preventDefault();
        vaiA(indice + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        evento.preventDefault();
        vaiA(indice - 1);
        break;
      case "Home":
        evento.preventDefault();
        vaiA(0);
        break;
      case "End":
        evento.preventDefault();
        vaiA(sequenza.length - 1);
        break;
      case " ":
      case "Enter":
        // Il `<button>` nativo già attiva con Spazio e Invio, ma solo dopo aver
        // tradotto il tasto in un clic: dichiararlo qui rende il comportamento
        // indipendente da quella traduzione, ed è ciò che la prova esercita.
        evento.preventDefault();
        onCambia(sequenza[indice]);
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={gruppo}
      role="radiogroup"
      aria-label={etichette.gruppo}
      className={className}
      data-tocco-comodo
    >
      {sequenza.map((scelta, indice) => {
        const scelto = scelta === valore;
        const Icona = ICONE[scelta];
        // La voce-icona: o tutte (prop `icone`) o quelle scelte (`iconaSu`).
        const comeIcona = icone || (iconaSu?.includes(scelta) ?? false);
        return (
          <button
            key={scelta}
            type="button"
            role="radio"
            aria-checked={scelto}
            data-scelta={scelta}
            // Nella variante a icone il nome accessibile lo dà `aria-label`
            // (la parola tradotta delle etichette) e `title` lo ridà al
            // passaggio del mouse — come fanno le altre icone della barra.
            aria-label={comeIcona ? etichette[scelta] : undefined}
            title={comeIcona ? etichette[scelta] : undefined}
            // ⚠️ Il tabindex mobile: fuori dal gruppo si entra sulla voce
            // scelta, non sulla prima. Senza, il Tab si ferma tre volte e il
            // gruppo smette di comportarsi da gruppo.
            tabIndex={scelto ? 0 : -1}
            onClick={() => onCambia(scelta)}
            onKeyDown={(evento) => allaTastiera(evento, indice)}
            // Un gancio stabile per il foglio ospite. È una classe e non un
            // testo tradotto, quindi non si rompe cambiando lingua (27/7).
            className={[
              "sel-tema-voce",
              ...(pittura === "tailwind"
                ? [
                    // 44px pieni: è il minimo tocco comodo che il progetto si è
                    // dato il 4/8, e vale anche qui perché questo comando
                    // finirà in una barra su telefono.
                    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center",
                    // A icona piena il padding orizzontale esce: il quadrato
                    // da 44 lo dà il min-w, non il testo intorno.
                    comeIcona ? "rounded-full" : "rounded-full px-4 text-sm font-semibold",
                    // Il fuoco si VEDE: `focus-visible` e non `focus`, così il
                    // contorno compare a chi naviga da tastiera e non a chi clicca.
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    // Niente animazioni decorative, e quel poco sparisce per chi
                    // ha chiesto meno movimento.
                    "transition-colors motion-reduce:transition-none",
                    scelto
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-superficie-2",
                  ]
                : []),
            ].join(" ")}
          >
            {comeIcona ? (
              // Solo disegno: la parola per gli screen reader arriva già da
              // `aria-label` e non va letta due volte.
              <Icona className="size-5" aria-hidden="true" />
            ) : (
              etichette[scelta]
            )}
          </button>
        );
      })}
    </div>
  );
};
