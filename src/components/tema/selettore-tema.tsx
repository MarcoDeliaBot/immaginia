"use client";

import { useRef } from "react";

import { SCELTE_TEMA, type SceltaTema } from "@/lib/tema/nucleo";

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
   * Che cosa mostra ogni voce.
   *
   * `"testo"` (il default) mostra la parola — «Chiaro», «Scuro»… — e il nome
   * accessibile arriva dal contenuto, come sempre è stato.
   *
   * `"scena"` (richiesta di Marco, 29/8: «il sole per il chiaro, la mezza luna
   * per la notte, la A di automatico» — e non le icone a tratto) mostra un
   * cielo in miniatura: sole e nuvole di giorno, luna con crateri e stelle di
   * notte, la «A» su un cielo spartito giorno/notte. La PAROLA non si perde:
   * diventa `aria-label` e `title`, quindi gli screen reader annunciano la
   * stessa cosa di prima e al passaggio del mouse ricompare il nome. Le scene
   * NON sono disegnate qui: questo file emette soltanto ganci di classe
   * stabili (`sel-tema-scena`, `sel-scena-*`) — stessa architettura del
   * resto del componente, dove a dipingere pensa il foglio della pagina che
   * monta la variante. A disegnarle per la console pensa `admin-tema.css`.
   *
   * ⚠️ La variante è sicura per l'idratazione per lo stesso motivo di
   * `pittura="css"`: il DOM della scena è identico da server e client, e
   * l'unica cosa che dipende dalla scelta — quale voce è piena e quali
   * attenuate — la decide il CSS leggendo `:root[data-scelta-tema]`, scritto
   * dallo script d'avvio prima del primo disegno.
   */
  variante?: "testo" | "scena";
}

/** Le tre voci nell'ordine in cui si mostrano e in cui le frecce le percorrono. */
const ORDINE: readonly SceltaTema[] = SCELTE_TEMA;

export const SelettoreTema = ({
  valore,
  onCambia,
  etichette,
  className,
  pittura = "tailwind",
  variante = "testo",
}: SelettoreTemaProps) => {
  const gruppo = useRef<HTMLDivElement>(null);

  /** Sposta il fuoco sulla voce `indice` e la sceglie, come vuole il pattern. */
  const vaiA = (indice: number) => {
    const quante = ORDINE.length;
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
        vaiA(ORDINE.length - 1);
        break;
      case " ":
      case "Enter":
        // Il `<button>` nativo già attiva con Spazio e Invio, ma solo dopo aver
        // tradotto il tasto in un clic: dichiararlo qui rende il comportamento
        // indipendente da quella traduzione, ed è ciò che la prova esercita.
        evento.preventDefault();
        onCambia(ORDINE[indice]);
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
      {ORDINE.map((scelta, indice) => {
        const scelto = scelta === valore;
        return (
          <button
            key={scelta}
            type="button"
            role="radio"
            aria-checked={scelto}
            data-scelta={scelta}
            // Nella variante a scena il testo visibile non c'è: il nome
            // accessibile lo dà `aria-label` (la stessa parola delle
            // etichette) e `title` lo ridà al passaggio del mouse.
            aria-label={variante === "scena" ? etichette[scelta] : undefined}
            title={variante === "scena" ? etichette[scelta] : undefined}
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
                    "rounded-full px-4 text-sm font-semibold",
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
            {variante === "scena" ? (
              // Solo disegno, zero parole: `aria-hidden` perché il nome
              // accessibile arriva già da `aria-label` e non va letto due
              // volte. Le classi sono ganci per il foglio ospite.
              <span className="sel-tema-scena" aria-hidden="true">
                {scelta === "giorno" && (
                  <>
                    <span className="sel-scena-sole" />
                    <span className="sel-scena-nuvola sel-scena-nuvola-alta" />
                    <span className="sel-scena-nuvola sel-scena-nuvola-bassa" />
                  </>
                )}
                {scelta === "notte" && (
                  <>
                    <span className="sel-scena-stelle" />
                    <span className="sel-scena-luna" />
                  </>
                )}
                {scelta === "sistema" && <span className="sel-scena-auto">A</span>}
              </span>
            ) : (
              etichette[scelta]
            )}
          </button>
        );
      })}
    </div>
  );
};
