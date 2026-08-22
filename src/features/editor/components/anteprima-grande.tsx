"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA SI INGRANDISCE (9/8 — chiesta da Marco)
//
// ── PERCHÉ ESISTE ──
// «L'immagine devo poterla anche ingrandire dall'anteprima perché devo capire
// se sto facendo un buon lavoro.» Un riquadro da 320 px dice se lo scontorno
// c'è; non dice se il bordo dei capelli è pulito, che è la sola cosa che conta
// per chi lavora davvero. Serve arrivare al PIXEL VERO (100% e oltre).
//
// ── LE DUE COSE CHE LA RENDONO UTILE ──
// 1. **La scacchiera sotto**: dietro un ritaglio i pixel trasparenti su fondo
//    bianco sembrano bianchi, e un alone bianco su fondo bianco è invisibile.
//    Sulla scacchiera si vede. Il motivo sta sull'`<img>` stesso: lo sfondo di
//    un'immagine si dipinge SOTTO i suoi pixel.
// 2. **Lo zoom sul punto puntato**: la rotellina ingrandisce dove sta il
//    cursore, non al centro. Con lo zoom al centro, per guardare un orecchio
//    bisogna ingrandire e poi cercarlo trascinando.
//
// ⚠️ Vive in un `createPortal` su `document.body`: il pannello che la apre sta
// dentro una barra laterale `z-[40]`, cioè un contesto di impilamento — un
// `z-[100]` nato lì dentro NON supera un fratello della barra, e il visore
// uscirebbe sotto alla tela senza nessun errore.
// ─────────────────────────────────────────────────────────────────────────────
// ── 13/8 — VOCE 111: IL VISORE ESCE DALL'EDITOR ────────────────────────────
// Da oggi lo apre anche `/genera-immagini`, che è una pagina **pubblica e
// lunga**. Il cambio di contesto ha fatto emergere tre debiti che nell'editor
// non si vedevano, perché lì sotto non c'è una pagina che scorre né altro con
// cui interagire:
//
//  1. **Lo sfondo restava vivo.** `aria-modal="true"` è una PROMESSA fatta
//     alle tecnologie assistive, non un meccanismo: non spegne niente. Con Tab
//     si usciva dal visore e si finiva sui pulsanti «Scarica» e «Apri
//     nell'editor» rimasti sotto — invisibili, ma cliccabili con Invio. Adesso
//     i fratelli del visore sono `inert`, che toglie insieme fuoco, clic e
//     lettura dello schermo.
//  2. **Il fuoco non tornava indietro.** Chiuso il visore, chi naviga da
//     tastiera ripartiva dall'inizio del documento. Ora torna esattamente sul
//     riquadro che l'aveva aperto — e ci torna per tutte e tre le uscite, Esc,
//     la X e il tocco fuori, perché sono la stessa `onChiudi`.
//  3. **La pagina scorreva sotto il gesto.** Nell'editor il corpo non scorre;
//     su una pagina di marketing sì, e la rotella che serve a ingrandire
//     portava via la pagina. Il blocco si mette e **si toglie**: è la stessa
//     riga di `admin-project-preview`.
//
// Il pizzico a due dita è arrivato con lo stesso lavoro: la matematica sta in
// `@/lib/visore-zoom`, pura e provata a parte.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { ImgSemplice } from "@/components/img-semplice";
import {
  PASSO_PULSANTE,
  PASSO_ROTELLA,
  type Punto,
  centroFra,
  distanzaFra,
  scalaCheAdatta,
  scalaDelPizzico,
  versoIlCentro,
  zoomAncorato,
} from "@/lib/visore-zoom";

/**
 * Il motivo a scacchi che dice «qui sotto non c'è niente»: è la convenzione di
 * tutti i programmi di grafica, e nel progetto sta già in `page-strip` e nel
 * pannello Livelli. Vive QUI (e non nel file dell'anteprima piccola) perché è
 * quello che l'altro importa: al contrario nascerebbe un anello fra i due
 * moduli.
 *
 * ⚠️ I colori e la cella da 8 px sono **copiati alla lettera** da `page-strip`:
 * una tinta diversa qui sarebbe una regola CSS in più dentro il peso
 * dell'editor, e quel tetto è a otto byte dal limite (misurato il 9/8).
 */
export const SCACCHIERA =
  "bg-[repeating-conic-gradient(#f3f4f6_0%_25%,white_0%_50%)]";

// ── ⚠️ QUESTO VISORE NON AGGIUNGE NESSUNA CHIAVE DI TRADUZIONE (9/8) ───────
// Ne aveva sei — «Ingrandisci», «Riduci», «Adatta», «Dimensione reale», il
// titolo della lente, la riga d'aiuto — e il tetto «Peso totale per aprire
// l'editor» le ha respinte: 507.543 byte compressi su 507.500.
//
// MISURATO, e vale la pena scriverlo perche' e' controintuitivo: ricostruendo
// senza il mio lavoro il totale era 507.446, cioe' **54 byte di margine**; il
// codice dei due componenti e le classi CSS nuove pesavano ZERO su questo
// numero (stanno nei pacchetti differiti del pannello, che il conto non
// guarda) e i 97 byte erano **tutti** le chiavi dentro `en.ts`.
//
// Invece di alzare il tetto (regola 18) si e' pagato il posto:
//  · «Ingrandisci»/«Riduci»/«Adatta allo schermo» sono le chiavi dello zoom
//    della barra in fondo all'editor, che dicono esattamente la stessa cosa;
//  · «100%» e «Esc» si scrivono tali e quali — un numero e il nome di un tasto
//    non si traducono;
//  · la riga d'aiuto sotto l'immagine e' sparita: era la piu' cara (46 byte) e
//    diceva tre cose che si vedono da sole — il cursore a manina, i pulsanti
//    +/− e la X con scritto «Chiudi · Esc».
// E' la stessa strada presa dal barcode il 3/8, ed e' scritta in quel budget.
// ⚠️ 13/8: vale ancora, e la voce 111 non ne ha aggiunta nessuna.

interface AnteprimaGrandeProps {
  src: string;
  larghezza: number;
  altezza: number;
  onChiudi: () => void;
}

export const AnteprimaGrande = ({
  src,
  larghezza,
  altezza,
  onChiudi,
}: AnteprimaGrandeProps) => {
  const { t } = useI18n();
  const riquadro = useRef<HTMLDivElement>(null);
  const chiudi = useRef<HTMLButtonElement>(null);
  const zona = useRef<HTMLDivElement>(null);
  // La scala vive anche in un ref: lo zoom la legge e la riscrive nello stesso
  // gesto (rotellina), e uno stato letto dal render sarebbe sempre indietro di
  // un fotogramma.
  const scalaRef = useRef(0);
  const [scala, setScala] = useState(0);
  const [adatta, setAdatta] = useState(1);
  // ⚠️ Lo scostamento ha un ref per la STESSA ragione della scala, e dal 13/8
  // non è più un lusso: durante un pizzico arrivano due `pointermove` per
  // fotogramma, e il secondo leggeva lo scostamento di prima del primo — il
  // gesto «scivolava» di qualche pixel a ogni passo.
  const scostamentoRef = useRef<Punto>({ x: 0, y: 0 });
  const [scostamento, setScostamento] = useState<Punto>({ x: 0, y: 0 });
  const presa = useRef<Punto | null>(null);
  const mosso = useRef(false);
  // Le dita appoggiate adesso, per identificativo: il pizzico esiste solo
  // quando ce ne sono due, e il trascinamento solo quando ce n'è una.
  const dita = useRef(new Map<number, Punto>());
  // Distanza e scala di **inizio gesto**: il pizzico si misura da lì e non
  // dall'ultimo fotogramma — vedi `scalaDelPizzico`.
  const pizzico = useRef<{ distanza: number; scala: number } | null>(null);
  // ── DOVE IL DITO SI È APPOGGIATO (15/8) ──
  // Serve a misurare lo spostamento COMPLESSIVO dalla pressione, che è la
  // domanda «questo gesto è un trascinamento?». `mosso` qui sotto guarda
  // invece lo scarto fra un `pointermove` e il precedente, e un trascinamento
  // molto lento non lo supererebbe mai: legare la cattura a quel conto la
  // lascerebbe disarmata proprio nel gesto in cui serve.
  const partenza = useRef<Punto | null>(null);

  // ── PRENDERE E RENDERE LA CATTURA, UNA VOLTA SOLA ──
  // Richiederla quando già la si ha non è un errore, ma fa ripartire
  // `gotpointercapture`/`lostpointercapture`; renderla quando non la si ha
  // solleva `NotFoundError`. Le due guardie costano meno di entrambe le cose.
  const prendi = (n: Element, id: number) => {
    if (!n.hasPointerCapture(id)) n.setPointerCapture(id);
  };
  const rendi = (n: Element, id: number) => {
    if (n.hasPointerCapture(id)) n.releasePointerCapture(id);
  };

  const poniScostamento = (v: Punto) => {
    scostamentoRef.current = v;
    setScostamento(v);
  };

  // ── Quanto sta nella finestra: si misura, non si indovina ──
  useEffect(() => {
    const n = zona.current;
    if (!n) return;
    const misura = () => {
      const buona = scalaCheAdatta(n.getBoundingClientRect(), larghezza, altezza);
      setAdatta(buona);
      if (!scalaRef.current) {
        scalaRef.current = buona;
        setScala(buona);
      }
    };
    misura();
    const osservatore = new ResizeObserver(misura);
    osservatore.observe(n);
    return () => osservatore.disconnect();
  }, [larghezza, altezza]);

  // ── Esc, e la trappola del fuoco ──
  // Stanno insieme perché sono lo stesso `keydown`, e separati dall'effetto qui
  // sotto perché quello deve girare **una volta sola**: `onChiudi` è una
  // funzione nuova a ogni render del chiamante, e agganciarci il blocco dello
  // scorrimento lo farebbe mettere e togliere di continuo.
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onChiudi();
        return;
      }
      // ── LA TRAPPOLA (13/8) ──
      // Non è in contraddizione con «niente trappole»: la regola vera è che da
      // qui si deve sempre poter USCIRE, e si esce con Esc, con la X e col
      // tocco fuori. Ciò che non deve succedere è finire col Tab su un pulsante
      // della pagina sotto — che è nascosta dal visore ma resta lì.
      if (e.key !== "Tab") return;
      // Il gestore vive solo mentre il dialogo è montato; il dialogo contiene
      // sempre i cinque pulsanti X, −, +, Adatta e 100%.
      const nodo = riquadro.current!;
      const fuochi = nodo.querySelectorAll<HTMLButtonElement>("button");
      const primo = fuochi[0];
      const ultimo = fuochi[fuochi.length - 1];
      const attivo = document.activeElement;
      if (
        !nodo.contains(attivo) ||
        (e.shiftKey ? attivo === primo : attivo === ultimo)
      ) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primo).focus();
      }
    };
    window.addEventListener("keydown", tasto);
    return () => window.removeEventListener("keydown", tasto);
  }, [onChiudi]);

  // ── Lo sfondo si spegne, la pagina si ferma, il fuoco va e TORNA ──
  // Un effetto solo perché sono un solo fatto: «adesso comanda il visore».
  // Dipendenze vuote di proposito — si fa all'apertura e si disfa alla
  // chiusura, e nel mezzo non c'è niente da riconsiderare.
  useEffect(() => {
    // ⚠️ SI LEGGE PRIMA DI SPOSTARE IL FUOCO. Il pulsante di chiusura aveva un
    // `autoFocus`, che React esegue durante il commit — cioè PRIMA di questo
    // effetto: `document.activeElement` era già la X, e «torna all'origine»
    // avrebbe rimesso il fuoco su un pulsante appena tolto dal documento.
    // Ecco perché il fuoco lo sposta questa riga e non un attributo.
    const origine = document.activeElement as HTMLElement | null;

    // `inert` e non `aria-hidden`: quest'ultimo nasconde ai lettori di schermo
    // ma lascia i pulsanti cliccabili e raggiungibili col Tab, che è metà del
    // difetto. `inert` toglie tutto e tre insieme.
    const spenti: HTMLElement[] = [];
    for (const figlio of document.body.children) {
      if (!(figlio instanceof HTMLElement)) continue;
      // Il visore vive in un portale su `document.body`: sé stesso no.
      if (riquadro.current && figlio.contains(riquadro.current)) continue;
      // Già spento da qualcun altro (un altro modale): non è nostro, e
      // riaccenderlo alla chiusura sarebbe un danno.
      if (figlio.hasAttribute("inert")) continue;
      figlio.setAttribute("inert", "");
      spenti.push(figlio);
    }

    chiudi.current!.focus();

    const primaOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = primaOverflow;
      // ⚠️ L'ORDINE CONTA: prima si riaccende, poi si mette il fuoco. Un
      // elemento `inert` non può riceverlo, e il `focus()` sarebbe caduto nel
      // vuoto lasciando il fuoco sul `body`.
      for (const n of spenti) n.removeAttribute("inert");
      // `isConnected`: fra l'apertura e la chiusura il riquadro che l'aveva
      // aperta può essere sparito (una rigenerazione, una navigazione).
      if (origine?.isConnected) origine.focus();
    };
  }, []);

  // Il punto è misurato dal CENTRO della zona e resta fermo: è la differenza
  // fra «ingrandisci qui» e «ingrandisci, poi cercatelo».
  const porta = (valore: number, ancora?: Punto) => {
    const esito = zoomAncorato(
      scalaRef.current,
      valore,
      scostamentoRef.current,
      ancora,
    );
    scalaRef.current = esito.scala;
    setScala(esito.scala);
    poniScostamento(esito.scostamento);
  };

  const bottone =
    "rounded-full px-3 py-1.5 text-[14px] font-medium text-foreground hover:bg-muted";
  const tondo = "rounded-full p-1.5 text-foreground hover:bg-muted";

  return createPortal(
    <div
      ref={riquadro}
      data-testid="anteprima-grande"
      role="dialog"
      aria-modal="true"
      // ⚠️ `common.image` e non `footer.zoomIn`: un lettore di schermo annuncia
      // «finestra: Ingrandisci», che è il nome di un PULSANTE, non della
      // finestra. Chiave già usata qui sotto per l'`alt`, quindi zero byte.
      aria-label={t("common.image")}
      // `touch-none` su TUTTO il visore e non solo sulla zona dell'immagine:
      // su iOS il trascinamento partito dalla barra dei pulsanti scorreva
      // comunque la pagina sotto.
      className="fixed inset-0 z-[100] flex touch-none flex-col bg-palcoscenico/80"
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <span
          data-testid="anteprima-misure-vere"
          className="text-[14px] font-medium tabular-nums text-primary-foreground/85"
        >
          {larghezza} × {altezza} px
        </span>
        <button
          ref={chiudi}
          type="button"
          data-testid="anteprima-chiudi"
          aria-label={t("common.close")}
          title={`${t("common.close")} · Esc`}
          onClick={onChiudi}
          className="rounded-full p-1.5 text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          <X className="size-6" />
        </button>
      </div>

      <div
        ref={zona}
        data-testid="anteprima-zona"
        className="relative grid flex-1 place-items-center overflow-hidden"
        onWheel={(e) => {
          const r = zona.current?.getBoundingClientRect();
          if (!r) return;
          porta(
            scalaRef.current * (e.deltaY < 0 ? PASSO_ROTELLA : 1 / PASSO_ROTELLA),
            versoIlCentro({ x: e.clientX, y: e.clientY }, r),
          );
        }}
        onPointerDown={(e) => {
          dita.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          // ⚠️ QUI NON SI CATTURA NIENTE (15/8). Fino a oggi c'era una riga
          // `e.currentTarget.setPointerCapture(e.pointerId)` incondizionata,
          // eseguita prima che il puntatore si fosse mosso di un pixel. La
          // cattura RIBERSAGLIA sulla zona gli eventi del puntatore e con essi
          // il `click` di compatibilità: un clic fermo al centro dell'immagine
          // arrivava alla zona invece che all'`<img>`, lo `stopPropagation`
          // dell'immagine non girava mai, `mosso` era falso perché nessuno si
          // era mosso — e il visore si chiudeva sotto un clic del tutto
          // normale. Misurato in un browser vero: 51 controlli su 52, con il
          // controllo positivo (lo stesso clic sul fondo) verde accanto.
          // Adesso la cattura si prende quando il gesto smette di poter essere
          // un clic: al primo movimento vero, o all'arrivo del secondo dito.
          if (dita.current.size === 2) {
            const [a, b] = dita.current.values();
            pizzico.current = {
              distanza: distanzaFra(a, b),
              scala: scalaRef.current,
            };
            // Il secondo dito interrompe il trascinamento, e marca il gesto
            // come «mosso»: un pizzico non è un clic e non deve chiudere.
            presa.current = null;
            partenza.current = null;
            mosso.current = true;
            // Un pizzico è già un gesto, non un clic: non c'è nessun `click`
            // da rovinare, quindi la cattura si prende SUBITO e su tutte e due
            // le dita — così il gesto continua anche se un dito esce dalla
            // zona, che su un telefono succede di continuo.
            for (const id of dita.current.keys()) prendi(e.currentTarget, id);
          } else if (dita.current.size === 1) {
            presa.current = {
              x: e.clientX - scostamentoRef.current.x,
              y: e.clientY - scostamentoRef.current.y,
            };
            partenza.current = { x: e.clientX, y: e.clientY };
            mosso.current = false;
          }
        }}
        onPointerMove={(e) => {
          if (!dita.current.has(e.pointerId)) return;
          dita.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

          // ── Due dita: si ingrandisce, non si trascina ──
          if (dita.current.size >= 2) {
            const inizio = pizzico.current;
            const r = zona.current?.getBoundingClientRect();
            if (!inizio || !r) return;
            const [a, b] = dita.current.values();
            mosso.current = true;
            porta(
              scalaDelPizzico(inizio.scala, inizio.distanza, distanzaFra(a, b)),
              // L'ancora è il punto di mezzo fra le dita: si ingrandisce ciò
              // che si sta pizzicando, esattamente come fa la rotella col
              // cursore.
              centroFra(a, b, r),
            );
            return;
          }

          // ── Un dito: si trascina ──
          const p = presa.current;
          if (!p) return;
          const x = e.clientX - p.x;
          const y = e.clientY - p.y;
          const o = scostamentoRef.current;
          if (Math.abs(x - o.x) + Math.abs(y - o.y) > 3) mosso.current = true;
          // ── ED È QUI CHE LA CATTURA SI ARMA ──
          // Il conto è sulla distanza dal punto in cui il dito si è
          // appoggiato: passata la stessa soglia di tre pixel il gesto è un
          // trascinamento e non potrà più essere un clic, quindi tenersi il
          // puntatore non toglie niente a nessuno. E lo si deve fare: da qui in
          // poi il dito può uscire dalla zona, e un mouse senza cattura
          // smetterebbe di consegnare i movimenti proprio sul bordo.
          const d = partenza.current;
          if (d && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 3) {
            prendi(e.currentTarget, e.pointerId);
          }
          poniScostamento({ x, y });
        }}
        onPointerUp={(e) => {
          dita.current.delete(e.pointerId);
          // Il dito che se ne va restituisce la sua cattura. Il browser la
          // toglierebbe comunque al `pointerup`, ma dirlo qui tiene lo stato
          // leggibile e non lascia appeso niente se il gesto finisce per altre
          // vie.
          rendi(e.currentTarget, e.pointerId);
          if (dita.current.size < 2) pizzico.current = null;
          if (dita.current.size === 1) {
            // Tolto un dito dal pizzico, quello rimasto riprende a trascinare
            // **da dove si trova**: senza questa riga l'immagine saltava di
            // colpo alla posizione del dito.
            const [solo] = dita.current.values();
            presa.current = {
              x: solo.x - scostamentoRef.current.x,
              y: solo.y - scostamentoRef.current.y,
            };
            // La cattura il dito rimasto ce l'ha già dal pizzico; è il punto
            // di partenza che va riportato su dove si trova adesso, o la soglia
            // misurerebbe da un posto in cui non è mai stato.
            partenza.current = { x: solo.x, y: solo.y };
          } else {
            presa.current = null;
            partenza.current = null;
          }
        }}
        onPointerCancel={(e) => {
          // Una chiamata in arrivo, il gesto di sistema dal bordo: il dito
          // sparisce senza `pointerup`. Senza questo la mappa resterebbe piena
          // e il visore penserebbe di avere ancora due dita appoggiate.
          dita.current.delete(e.pointerId);
          rendi(e.currentTarget, e.pointerId);
          if (dita.current.size < 2) pizzico.current = null;
          if (dita.current.size === 0) {
            presa.current = null;
            partenza.current = null;
          }
        }}
        // Un clic a vuoto chiude, un trascinamento no: senza la distinzione
        // ogni spostamento dell'immagine chiuderebbe il visore.
        onClick={() => {
          if (!mosso.current) onChiudi();
        }}
      >
        <ImgSemplice
          src={src}
          alt={t("common.image")}
          testid="anteprima-grande-foto"
          draggable={false}
          style={{
            width: Math.max(1, Math.round(larghezza * scala)),
            height: Math.max(1, Math.round(altezza * scala)),
            transform: `translate(${scostamento.x}px, ${scostamento.y}px)`,
          }}
          className={`max-w-none cursor-grab select-none bg-[length:8px_8px] active:cursor-grabbing ${SCACCHIERA} ${
            scala ? "" : "invisible"
          }`}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <div className="flex shrink-0 flex-col items-center px-4 pb-4">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full bg-card/95 px-2 py-1.5">
          <button
            type="button"
            data-testid="anteprima-zoom-meno"
            aria-label={t("footer.zoomOut")}
            title={t("footer.zoomOut")}
            onClick={() => porta(scalaRef.current / PASSO_PULSANTE)}
            className={tondo}
          >
            <Minus className="size-4" />
          </button>
          <span
            data-testid="anteprima-percentuale"
            className="w-16 text-center text-[14px] font-semibold tabular-nums text-foreground"
          >
            {Math.round(scala * 100)}%
          </span>
          <button
            type="button"
            data-testid="anteprima-zoom-piu"
            aria-label={t("footer.zoomIn")}
            title={t("footer.zoomIn")}
            onClick={() => porta(scalaRef.current * PASSO_PULSANTE)}
            className={tondo}
          >
            <Plus className="size-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-muted" />
          <button
            type="button"
            data-testid="anteprima-adatta"
            onClick={() => {
              scalaRef.current = adatta;
              setScala(adatta);
              poniScostamento({ x: 0, y: 0 });
            }}
            className={bottone}
          >
            {t("footer.zoomFit")}
          </button>
          <button
            type="button"
            data-testid="anteprima-reale"
            onClick={() => porta(1)}
            className={bottone}
          >
            100%
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
