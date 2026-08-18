"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { RotateCw, X } from "lucide-react";
import type { fabric } from "fabric";

import { useI18n } from "@/lib/i18n";
import {
  applicaMatrice,
  chiudiConfronto,
  confrontoAncoraValido,
  giraConfronto,
  invertiMatrice,
  istantaneaConfronto,
  istantaneaConfrontoSulServer,
  limitaPosizione,
  moltiplicaMatrici,
  passoTastiera,
  POSIZIONE_INIZIALE,
  ritaglioPrima,
  centroBarra,
  sottoscriviConfronto,
  spostaConfronto,
  type Matrice,
} from "@/features/editor/utils/editor-confronto";

// ─────────────────────────────────────────────────────────────────────────────
// LA TENDA CHE SCOPRE L'ORIGINALE (voce 114).
//
// ── PERCHÉ È DOM E NON UN SECONDO CANVAS ──
// La strada ovvia era una seconda tela con sopra l'immagine vecchia. Tre ragioni
// contro, tutte già pagate da questo progetto e scritte in testa a
// `stato-elaborazione.tsx`:
//  · un oggetto sopra la foto **ruba i clic** (26/7, timbro clone);
//  · un oggetto sul canvas può finire in un **export** o comparire nel pannello
//    Livelli — cioè l'originale finirebbe dentro un PNG che qualcuno pubblica;
//  · e soprattutto **corromperebbe l'Annulla**: ogni oggetto aggiunto al canvas
//    passa da `save()` e diventa un passo di cronologia, quindi per tornare
//    indietro di un'operazione ne servirebbero due.
// In DOM non può succedere niente di tutto questo.
//
// ── COME STA ATTACCATO ALL'IMMAGINE, AL PIXEL ──
// ⚠️ Qui NON basta `getBoundingRect()`, che è quello che usa lo strato
// dell'attesa. Quel rettangolo è **allineato agli assi**: su un'immagine
// ruotata di 20° è più grande dell'immagine, e una tenda posata lì mostrerebbe
// l'originale spostato rispetto al risultato — cioè un confronto che mente
// proprio sulla cosa che deve dimostrare.
// Si usa invece la trasformazione completa: `viewportTransform × oggetto`, che
// è la stessa matrice con cui Fabric disegna. La convenzione di Fabric
// (`a b c d e f`) è identica a quella di `matrix()` del CSS, quindi il browser
// posiziona la tenda esattamente dove il canvas ha disegnato il risultato:
// rotazione, specchiature e inclinazioni comprese.
//
// ⚠️ Fra il canvas e questo livello c'è un ultimo passaggio che NON si deduce,
// si misura: il `<canvas>` può non partire dall'angolo del contenitore, e la
// pagina può essere scalata. Le due cose si leggono dai rettangoli veri
// (`getBoundingClientRect`) invece di dare per scontato lo zero — è la lezione
// di «misura in browser, non ragionare».
//
// ── PERCHÉ LA MANIGLIA NON STA DENTRO LA TENDA ──
// Se stesse nel livello trasformato erediterebbe scala e rotazione: su
// un'immagine ingrandita 3× sarebbe un bottone gigante e storto. Sta quindi
// nello spazio dello schermo, nel punto in cui la trasformazione manda il
// centro della linea. Diritta, sempre della stessa misura, e con l'area di
// tocco piena anche quando il pallino disegnato è piccolo.
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  canvas: fabric.Canvas | null | undefined;
}

/** Il minimo per il dito: 44 px, come pretendono le linee guida di tocco. */
const TOCCO = 44;

interface Geometria {
  /** Fabric-logico → coordinate di questo livello. */
  matrice: Matrice;
  /** La finestra di ritaglio dell'oggetto, in unità sue (non scalate). */
  largo: number;
  alto: number;
  /** L'elemento intero dietro il ritaglio, e da dove comincia la finestra. */
  naturaleLargo: number;
  naturaleAlto: number;
  ritaglioX: number;
  ritaglioY: number;
  /** Il rettangolo allineato agli assi: serve solo a posare la barra. */
  riquadro: { left: number; top: number; width: number; height: number };
  /** Il riquadro dell'editor: la barra non deve uscirne. */
  contenitore: { larghezza: number; altezza: number };
}

/** Legge la geometria dell'oggetto. Torna `null` se non c'è niente da mostrare. */
const misuraGeometria = (
  canvas: fabric.Canvas,
  oggetto: fabric.Object,
  radice: HTMLElement,
): Geometria | null => {
  const elemento = canvas.getElement?.();
  if (!elemento) return null;
  const rTela = elemento.getBoundingClientRect();
  const rRadice = radice.getBoundingClientRect();
  const logicoLargo = canvas.getWidth() || 1;
  const logicoAlto = canvas.getHeight() || 1;
  // Lo scarto e la scala si LEGGONO: dare per scontato «il canvas parte da 0,0
  // e non è scalato» è vero oggi e falso al primo contenitore che cambia.
  const scalaX = rTela.width / logicoLargo;
  const scalaY = rTela.height / logicoAlto;
  if (!Number.isFinite(scalaX) || !Number.isFinite(scalaY) || !scalaX || !scalaY) {
    return null;
  }
  const schermo: Matrice = [
    scalaX,
    0,
    0,
    scalaY,
    rTela.left - rRadice.left,
    rTela.top - rRadice.top,
  ];

  const vpt = (canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0]) as Matrice;
  const propria = oggetto.calcTransformMatrix() as Matrice;
  const matrice = moltiplicaMatrici(schermo, moltiplicaMatrici(vpt, propria));

  const img = oggetto as unknown as {
    _element?: { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
    cropX?: number;
    cropY?: number;
  };
  const el = img._element;
  const largo = oggetto.width ?? 0;
  const alto = oggetto.height ?? 0;
  if (largo <= 0 || alto <= 0) return null;
  // ⚠️ Il «prima» si misura sulle dimensioni del RISULTATO, non dell'istantanea.
  // L'ingrandimento raddoppia i pixel: l'istantanea ne ha la metà, ma inquadra
  // la stessa scena. Stirandola sulle dimensioni del risultato le due immagini
  // combaciano; usando le sue dimensioni vere sarebbe grande la metà.
  const naturaleLargo = el?.naturalWidth || el?.width || largo;
  const naturaleAlto = el?.naturalHeight || el?.height || alto;

  const r = oggetto.getBoundingRect();
  return {
    matrice,
    largo,
    alto,
    naturaleLargo,
    naturaleAlto,
    ritaglioX: img.cropX ?? 0,
    ritaglioY: img.cropY ?? 0,
    riquadro: {
      left: schermo[4] + r.left * scalaX,
      top: schermo[5] + r.top * scalaY,
      width: r.width * scalaX,
      height: r.height * scalaY,
    },
    contenitore: { larghezza: rRadice.width, altezza: rRadice.height },
  };
};

export const ConfrontoPrimaDopo = ({ canvas }: Props) => {
  const { t } = useI18n();
  const radiceRef = useRef<HTMLDivElement>(null);
  const [geometria, setGeometria] = useState<Geometria | null>(null);

  // ── LO STATO DEL CONFRONTO VIVE FUORI DA REACT, E SI LEGGE COME TALE ──
  // ⚠️ Non `leggiConfronto(canvas)` nel corpo del componente con un contatore
  // per svegliarsi: quella è una lettura non sincronizzata di uno stato esterno,
  // e in modalità concorrente React può cominciare un render, essere interrotto,
  // e riprenderlo su uno stato già cambiato — due metà dello stesso fotogramma
  // disegnate su due verità diverse. `useSyncExternalStore` è il modo dichiarato
  // di farlo, e in più fa sparire il contatore.
  //
  // ⚠️ Le tre funzioni sono avvolte in `useCallback` perché React ri-sottoscrive
  // ogni volta che `subscribe` cambia identità: passando una lambda scritta qui
  // dentro si disiscriverebbe e riscriverebbe a ogni render.
  const sottoscrivi = useCallback(
    (avvisa: () => void) => sottoscriviConfronto(canvas, avvisa),
    [canvas],
  );
  const leggi = useCallback(() => istantaneaConfronto(canvas), [canvas]);
  const stato = useSyncExternalStore(sottoscrivi, leggi, istantaneaConfrontoSulServer);

  // ── Insegue l'oggetto, e si chiude da solo quando non ha più senso ──
  useEffect(() => {
    if (!canvas || !stato) {
      setGeometria(null);
      return;
    }
    const misura = () => {
      // ⚠️ È qui che il confronto sopravvive — o non sopravvive — all'Annulla.
      // `undo()` non modifica gli oggetti: fa `canvas.clear()` e li ricostruisce
      // da JSON. L'oggetto a cui questa tenda è appesa non è più sul foglio, e
      // continuare a disegnarla vorrebbe dire mostrare il confronto di
      // un'operazione che l'utente ha appena annullato.
      if (!confrontoAncoraValido(canvas)) {
        chiudiConfronto(canvas);
        return;
      }
      const radice = radiceRef.current;
      if (!radice) return;
      const g = misuraGeometria(canvas, stato.oggetto, radice);
      setGeometria((precedente) => {
        if (!g || !precedente) return g;
        // Solo se è cambiato davvero: `after:render` scatta a ogni fotogramma, e
        // riscrivere lo stato identico farebbe lavorare React per niente.
        const uguale =
          precedente.matrice.every((v, i) => Math.abs(v - g.matrice[i]) < 0.001) &&
          precedente.largo === g.largo &&
          precedente.alto === g.alto;
        return uguale ? precedente : g;
      });
    };
    misura();
    canvas.on("after:render", misura);
    return () => {
      canvas.off("after:render", misura);
    };
    // `stato` basta come dipendenza: è il riferimento che la `WeakMap` cambia
    // a ogni mutazione vera, quindi sostituisce il contatore di prima.
  }, [canvas, stato]);

  // ── Alla chiusura dell'editor il confronto se ne va, e con lui il `blob:` ──
  useEffect(() => {
    return () => {
      chiudiConfronto(canvas);
    };
  }, [canvas]);

  // ── Esc chiude, come ogni altra cosa temporanea dell'editor ──
  useEffect(() => {
    if (!stato) return;
    const suTasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") chiudiConfronto(canvas);
    };
    window.addEventListener("keydown", suTasto);
    return () => window.removeEventListener("keydown", suTasto);
  }, [canvas, stato]);

  const posizione = stato?.posizione ?? POSIZIONE_INIZIALE;
  const asse = stato?.asse ?? "verticale";

  /** I due capi della linea e il suo centro, nello spazio dello schermo. */
  const linea = useMemo(() => {
    if (!geometria) return null;
    const { matrice, largo, alto } = geometria;
    const f = limitaPosizione(posizione) / 100;
    const a =
      asse === "verticale"
        ? applicaMatrice(matrice, -largo / 2 + f * largo, -alto / 2)
        : applicaMatrice(matrice, -largo / 2, -alto / 2 + f * alto);
    const b =
      asse === "verticale"
        ? applicaMatrice(matrice, -largo / 2 + f * largo, alto / 2)
        : applicaMatrice(matrice, largo / 2, -alto / 2 + f * alto);
    return { a, b, centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }, [geometria, posizione, asse]);

  /** Da un punto sullo schermo alla posizione del cursore. */
  const posizioneDaPunto = useCallback(
    (clientX: number, clientY: number): number | null => {
      const radice = radiceRef.current;
      if (!radice || !geometria) return null;
      const r = radice.getBoundingClientRect();
      const inversa = invertiMatrice(geometria.matrice);
      if (!inversa) return null;
      // ⚠️ Si passa nello spazio dell'IMMAGINE: su una foto ruotata trascinare
      // in orizzontale deve muovere la tenda lungo il suo lato, non lungo lo
      // schermo. Con la sola sottrazione dei pixel il cursore andrebbe in
      // diagonale rispetto alla foto.
      const p = applicaMatrice(inversa, clientX - r.left, clientY - r.top);
      const { largo, alto } = geometria;
      const f =
        asse === "verticale" ? (p.x + largo / 2) / largo : (p.y + alto / 2) / alto;
      return limitaPosizione(f * 100);
    },
    [geometria, asse],
  );

  const trascina = useCallback(
    (clientX: number, clientY: number) => {
      const nuova = posizioneDaPunto(clientX, clientY);
      if (nuova !== null) spostaConfronto(canvas, nuova);
    },
    [canvas, posizioneDaPunto],
  );

  // La larghezza vera della barra, misurata dopo il disegno: dipende dalla
  // lingua, e su uno schermo stretto decide se i pulsanti restano raggiungibili.
  // ⚠️ Con un `ResizeObserver`, non misurando a ogni disegno. La larghezza
  // cambia per due motivi che nessuna lista di dipendenze indovina bene:
  // l'etichetta tradotta (36 lingue, e «Sfondo rimosso» in tedesco non è largo
  // come in inglese) e il numero di cifre della percentuale, che cresce
  // trascinando. Misurare a ogni render funzionava, ma è un `getBoundingClientRect`
  // per fotogramma di trascinamento — e ESLint ha ragione a chiamarlo un anello
  // di aggiornamenti in potenza. L'osservatore invece scatta esattamente quando
  // la misura cambia davvero.
  const barraRef = useRef<HTMLDivElement>(null);
  const [larghezzaBarra, setLarghezzaBarra] = useState(0);
  const conBarra = !!stato;
  useEffect(() => {
    const b = barraRef.current;
    if (!b) {
      setLarghezzaBarra(0);
      return;
    }
    const misura = () => {
      const l = b.getBoundingClientRect().width;
      setLarghezzaBarra((precedente) => (Math.abs(precedente - l) < 0.5 ? precedente : l));
    };
    misura();
    const osservatore = new ResizeObserver(misura);
    osservatore.observe(b);
    return () => osservatore.disconnect();
  }, [conBarra]);

  // ── IL TRASCINAMENTO ──────────────────────────────────────────────────────
  // ⚠️ Non ci si appoggia SOLO a `setPointerCapture`. È la strada pulita e nel
  // caso normale basta, ma si perde in tre situazioni concrete: il dito che
  // esce dal riquadro del browser, un `pointercancel` del sistema operativo
  // durante uno scorrimento, e un puntatore che il browser non considera
  // «vivo» (un evento sintetico, per esempio). In tutti e tre il cursore si
  // pianterebbe a metà corsa col dito ancora premuto. Quindi la cattura si
  // tenta, e il movimento lo ascolta comunque la finestra.
  //
  // ⚠️⚠️ E l'ascolto si aggancia SOLO al canvas, con il gestore dentro un
  // `useRef`. È la trappola scritta in `CLAUDE.md` — «un pannello che si
  // aggancia a `editor` si rismonta a ogni salvataggio» — e qui morde più forte:
  // ogni singolo movimento del cursore cambia lo stato del confronto. Con
  // `[stato]` fra le dipendenze l'effetto si sarebbe rismontato a ogni scatto,
  // la pulizia avrebbe azzerato il puntatore, e **il trascinamento si sarebbe
  // fermato dopo il primo pixel** — senza nessun errore, con il dito ancora giù.
  const puntatore = useRef<number | null>(null);
  const trascinaRef = useRef(trascina);
  trascinaRef.current = trascina;
  useEffect(() => {
    const muovi = (e: PointerEvent) => {
      if (puntatore.current === null || e.pointerId !== puntatore.current) return;
      e.preventDefault();
      trascinaRef.current(e.clientX, e.clientY);
    };
    const molla = (e: PointerEvent) => {
      if (e.pointerId === puntatore.current) puntatore.current = null;
    };
    window.addEventListener("pointermove", muovi, { passive: false });
    window.addEventListener("pointerup", molla);
    window.addEventListener("pointercancel", molla);
    return () => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", molla);
      window.removeEventListener("pointercancel", molla);
      puntatore.current = null;
    };
  }, []);

  if (!canvas || !stato) {
    // La radice resta montata: serve a misurare, e senza di lei il primo
    // fotogramma del confronto non avrebbe un sistema di coordinate.
    return <div ref={radiceRef} className="pointer-events-none absolute inset-0" />;
  }

  const etichettaValore = t("confronto.valore", { n: Math.round(posizione) });

  return (
    <div
      ref={radiceRef}
      data-testid="confronto"
      data-asse={asse}
      data-posizione={Math.round(posizione)}
      className="pointer-events-none absolute inset-0 z-[45]"
      role="group"
      aria-label={t("confronto.titolo")}
    >
      {geometria && (
        <>
          {/* ── LA TENDA: l'originale, ritagliato dal cursore ────────────────
              `pointer-events: none` per costruzione — il foglio sotto resta
              cliccabile, e l'unica cosa che si afferra è la maniglia. */}
          <div
            data-testid="confronto-prima"
            aria-hidden
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: `${geometria.largo}px`,
              height: `${geometria.alto}px`,
              transformOrigin: "0 0",
              transform: `matrix(${geometria.matrice.join(",")}) translate(${-geometria.largo / 2}px, ${-geometria.alto / 2}px)`,
              overflow: "hidden",
              clipPath: ritaglioPrima(posizione, asse),
              pointerEvents: "none",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stato.prima.url}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: `${-geometria.ritaglioX}px`,
                top: `${-geometria.ritaglioY}px`,
                width: `${geometria.naturaleLargo}px`,
                height: `${geometria.naturaleAlto}px`,
                maxWidth: "none",
                userSelect: "none",
              }}
            />
          </div>

          {/* ── LA LINEA: nello spazio dello schermo, così non si deforma ── */}
          {linea && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden
            >
              <line
                x1={linea.a.x}
                y1={linea.a.y}
                x2={linea.b.x}
                y2={linea.b.y}
                className="confronto-linea"
              />
            </svg>
          )}

          {/* ── LA MANIGLIA: mouse, dito e tastiera sullo stesso comando ── */}
          {linea && (
            <div
              data-testid="confronto-maniglia"
              role="slider"
              tabIndex={0}
              aria-label={t("confronto.cursore")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(posizione)}
              aria-valuetext={etichettaValore}
              aria-orientation={asse === "verticale" ? "horizontal" : "vertical"}
              className="confronto-maniglia"
              style={{
                left: `${linea.centro.x}px`,
                top: `${linea.centro.y}px`,
                width: `${TOCCO}px`,
                height: `${TOCCO}px`,
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                puntatore.current = e.pointerId;
                // La cattura è un di più: se il browser la rifiuta (puntatore
                // sintetico, dito già rilasciato) il trascinamento vive lo
                // stesso, perché lo ascolta la finestra.
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  /* si prosegue senza */
                }
                e.currentTarget.focus();
                trascina(e.clientX, e.clientY);
              }}
              onDoubleClick={() => spostaConfronto(canvas, POSIZIONE_INIZIALE)}
              onKeyDown={(e) => {
                const nuova = passoTastiera(e.key, posizione);
                // Un tasto che non è nostro prosegue: mangiare Tab o Esc qui
                // vorrebbe dire chiudere la strada a chi naviga da tastiera.
                if (nuova === null) return;
                e.preventDefault();
                spostaConfronto(canvas, nuova);
              }}
            >
              <span className="confronto-pallino" aria-hidden />
            </div>
          )}

          {/* ── LA BARRA: dice che cosa si sta confrontando, e come uscirne ── */}
          <div
            ref={barraRef}
            data-testid="confronto-barra"
            className="confronto-barra"
            style={{
              left: `${centroBarra(
                geometria.riquadro.left + geometria.riquadro.width / 2,
                larghezzaBarra,
                geometria.contenitore.larghezza,
              )}px`,
              top: `${Math.max(8, geometria.riquadro.top - 48)}px`,
            }}
          >
            <span className="confronto-etichetta">{t(stato.operazione)}</span>
            <span className="confronto-conta" data-testid="confronto-valore">
              {etichettaValore}
            </span>
            <button
              type="button"
              data-testid="confronto-centro"
              className="confronto-azione"
              onClick={() => spostaConfronto(canvas, POSIZIONE_INIZIALE)}
            >
              {t("confronto.centro")}
            </button>
            <button
              type="button"
              data-testid="confronto-gira"
              className="confronto-azione confronto-icona"
              aria-label={t("confronto.gira")}
              title={t("confronto.gira")}
              onClick={() => giraConfronto(canvas)}
            >
              <RotateCw className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              data-testid="confronto-chiudi"
              className="confronto-azione confronto-icona"
              aria-label={t("confronto.chiudi")}
              title={t("confronto.chiudi")}
              onClick={() => chiudiConfronto(canvas)}
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
