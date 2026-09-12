"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Shrink,
  AlignHorizontalDistributeCenter,
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Copy,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Layers,
  Loader,
  Lock,
  LockOpen,
  SpellCheck,
  SquareSplitHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { SlidersHorizontal as TbColorFilter } from "lucide-react";
import { RxTransparencyGrid } from "react-icons/rx";

import { ActiveTool, Editor } from "@/features/editor/types";
import { isTextType } from "@/features/editor/utils";
import {
  aggiungiParolaPersonale,
  caricaDizionario,
  costruisciIndice,
  leggiParolePersonali,
  paroleSconosciute,
  sostituisci,
  suggerimenti,
  type IndiceDizionario,
  type TokenParola,
} from "@/features/editor/utils/correttore";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { removeBackground } from "@/lib/remove-bg";
import { eSfondoPagina } from "@/features/editor/utils/page-background";
import { corsaConConfronto } from "@/features/editor/utils/editor-confronto";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { Hint } from "@/components/hint";
import { SliderField } from "@/features/editor/components/slider-field";

interface FloatingToolbarProps {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

type PopoverKind = "flip" | "opacity" | "position" | "spell" | null;

/** La fetta di un oggetto testo che il correttore tocca: bastano queste cose,
 *  e così il file non paga l'import di fabric solo per i tipi. */
interface TestoFabric {
  text?: string;
  styles: unknown;
  dirty: boolean;
  set: (chiave: string, valore: unknown) => void;
  setCoords: () => void;
  setSelectionStyles: (
    stili: Record<string, unknown>,
    inizio: number,
    fine: number,
  ) => void;
}

/** 145-bis: il badge dell'oggetto Pro bloccato si vede solo se c'è la
 *  bandierina (114) e chi maneggia NON ha il Pro. Pura: si prova senza
 *  canvas né render (tests/elementi-pro-145-bis-badge.test.ts). */
export const proBloccatoSu = (
  puoAprire: boolean,
  selezionati: Array<{ immaginiaPro?: unknown }>,
): boolean => !puoAprire && selezionati.some((o) => o.immaginiaPro === true);

// Pulsante icona tondo: stesso stile per tutte le azioni della barra,
// vecchie e nuove, così il set arricchito resta visivamente coerente.
const Btn = ({
  label,
  onClick,
  children,
  disabled,
  active,
  danger,
  testid,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  testid?: string;
}) => (
  <Hint label={label} side="top" sideOffset={4}>
    <button
      type="button"
      aria-label={label}
      data-testid={testid}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-md transition disabled:pointer-events-none disabled:opacity-50 sm:size-7",
        danger
          ? "text-destructive/80 hover:text-destructive hover:bg-destructive/10"
          : "text-muted-foreground hover:text-foreground hover:bg-muted",
        active && "bg-muted text-foreground",
      )}
    >
      {children}
    </button>
  </Hint>
);

// Mini-barra che compare sopra (o sotto) l'elemento selezionato — come nello
// screenshot di Canva condiviso da Marco il 16/7: "il rimuovi sfondo è
// direttamente sull'immagine selezionata [...] questa è una cosa molto
// intelligente che dovremmo adottare anche noi". Le azioni più usate
// (filtri, rimozione sfondo, specchia, opacità, ritaglio, ordine) vivono
// qui accanto all'oggetto invece che solo nella toolbar in alto o nel
// pannello a destra — tutte riusano gli stessi metodi dell'editor già
// esposti altrove (properties-panel.tsx, remove-bg-sidebar.tsx), quindi
// nessuna nuova logica di business: solo un secondo punto d'accesso, più
// vicino a dove serve.
export const FloatingToolbar = ({ editor, onChangeActiveTool }: FloatingToolbarProps) => {
  const { t } = useI18n();
  const { puoAprire } = usePaywall();
  type Pos = {
    left: number;
    top: number;
    placement: "above" | "below";
    locked: boolean;
  };
  const [pos, setPos] = useState<Pos | null>(null);
  const last = useRef<Pos | null>(null);
  const selectedRef = useRef<unknown>(null);
  const canvas = editor?.canvas;
  const rootRef = useRef<HTMLDivElement>(null);

  const [cropping, setCropping] = useState(false);
  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [bgLoading, setBgLoading] = useState(false);
  const [opacity, setOpacity] = useState(1);

  // ── 144-E: IL CORRETTORE ORTOGRAFICO (solo su UN oggetto di testo) ───────
  // Il dizionario è `public/dict/it.txt`, caricato una volta e tenuto in
  // cache dal modulo puro; le parole personali («Aggiungi al dizionario»)
  // vivono in localStorage. Mentre il pannello è aperto le parole
  // sconosciute vengono sottolineate sulla tela con lo stile per carattere
  // di fabric — e gli stili originali tornano alla chiusura: è una
  // linterna, non una modifica al testo. ⚠️ fabric non sa disegnare una
  // sottolineatura ROSSA separata dal colore del testo: il rosso sta nel
  // pannello, sulla tela la sottolineatura viaggia col colore delle lettere.
  type StatoSpell =
    | { fase: "caricamento" }
    | { fase: "errore" }
    | { fase: "pronto"; errori: TokenParola[]; suggeriti: Record<string, string[]> };
  const [spellStato, setSpellStato] = useState<StatoSpell>({ fase: "caricamento" });
  const dizRef = useRef<{
    diz: Set<string>;
    personali: Set<string>;
    indice: IndiceDizionario;
  } | null>(null);
  const stiliPrimaRef = useRef<string | null>(null);

  const testoAttivo = useCallback((): TestoFabric | null => {
    const obj = canvas?.getActiveObject() as unknown;
    if (!obj || !isTextType((obj as { type?: string }).type ?? "")) return null;
    return obj as TestoFabric;
  }, [canvas]);

  const ripristinaStili = useCallback(() => {
    if (stiliPrimaRef.current === null) return;
    const obj = testoAttivo();
    if (obj) {
      try {
        obj.styles = JSON.parse(stiliPrimaRef.current);
        obj.dirty = true;
        canvas?.requestRenderAll();
      } catch {
        // stili illeggibili non devono mai abbattere l'editor
      }
    }
    stiliPrimaRef.current = null;
  }, [canvas, testoAttivo]);

  const analizza = useCallback(() => {
    const diz = dizRef.current;
    const obj = testoAttivo();
    if (!diz || !obj) return;
    const testo = String(obj.text ?? "");
    // pulisci prima, segna dopo: le sottolineature non si impilano
    if (stiliPrimaRef.current !== null) {
      try {
        obj.styles = JSON.parse(stiliPrimaRef.current);
      } catch {
        // come sopra: si prosegue senza segna
      }
    }
    const errori = paroleSconosciute(testo, diz.diz, diz.personali);
    // VOCE 310 (incarico 238): la fotografia si scatta PRIMA del segno e UNA
    // sola volta — è il testo pulito di chi ha montato. Prima la riga stava
    // DOPO il ciclo: chiudendo il pannello si «ripristinavano» le
    // sottolineature già segnate, e il fantasma restava sul testo.
    if (stiliPrimaRef.current === null) {
      stiliPrimaRef.current = JSON.stringify(obj.styles ?? {});
    }
    for (const token of errori) {
      obj.setSelectionStyles({ underline: true }, token.inizio, token.fine);
    }
    obj.dirty = true;
    canvas?.requestRenderAll();
    const suggeriti: Record<string, string[]> = {};
    for (const token of errori) {
      suggeriti[token.parola.toLowerCase()] = suggerimenti(token.parola, diz.indice);
    }
    setSpellStato({ fase: "pronto", errori, suggeriti });
  }, [canvas, testoAttivo]);

  useEffect(() => {
    if (openPopover !== "spell") return;
    let vivo = true;
    let alCambioTesto: (() => void) | undefined;
    setSpellStato({ fase: "caricamento" });
    caricaDizionario()
      .then((diz) => {
        if (!vivo) return;
        dizRef.current = {
          diz,
          personali: leggiParolePersonali(),
          indice: costruisciIndice(diz),
        };
        analizza();
        // VOCE 310 (incarico 238): il pannello riascolta il testo che cambia.
        // Prima elencava le parole calcolate all'apertura: si cambiava «Pippo»
        // in «Casa» e lui continuava a dire «Pippo».
        alCambioTesto = () => {
          ripristinaStili();
          analizza();
        };
        canvas?.on("text:changed", alCambioTesto);
      })
      .catch(() => {
        if (vivo) setSpellStato({ fase: "errore" });
      });
    return () => {
      vivo = false;
      if (alCambioTesto && canvas) canvas.off("text:changed", alCambioTesto);
      // chiudi la linterna: gli stili originali tornano sul testo
      ripristinaStili();
    };
    // `canvas` segue l'editor: se l'istanza cambia mentre il correttore è
    // aperto, il listener si rimonta sulla tela viva.
  }, [openPopover, analizza, ripristinaStili, canvas]);

  const sostituisciParola = (token: TokenParola, nuova: string) => {
    const obj = testoAttivo();
    if (!obj || stiliPrimaRef.current === null) return;
    obj.styles = JSON.parse(stiliPrimaRef.current); // togli le sottolineature
    obj.set("text", sostituisci(String(obj.text ?? ""), token, nuova));
    obj.setCoords();
    // il testo è cambiato: lo snapshot degli stili riparte da qui
    stiliPrimaRef.current = JSON.stringify(obj.styles ?? {});
    canvas?.fire("object:modified", { target: obj });
    canvas?.requestRenderAll();
    analizza();
  };

  const aggiungiAlDizionario = (parola: string) => {
    aggiungiParolaPersonale(parola);
    if (dizRef.current) dizRef.current.personali = leggiParolePersonali();
    analizza();
  };


  useEffect(() => {
    if (!canvas) return;

    const ROT = 48; // spazio della maniglia di rotazione sopra l'oggetto
    const TB = 46; // altezza stimata della barra

    const update = () => {
      const obj = canvas.getActiveObject();
      if (!obj) {
        if (last.current !== null) {
          last.current = null;
          setPos(null);
        }
        if (selectedRef.current !== null) {
          selectedRef.current = null;
          setOpenPopover(null);
        }
        return;
      }

      // Cambio di oggetto selezionato: chiudi un eventuale popover rimasto
      // aperto (altrimenti resterebbe visibile uno slider legato all'oggetto
      // precedente, non a quello appena selezionato).
      if (selectedRef.current !== obj) {
        selectedRef.current = obj;
        setOpenPopover(null);
      }

      const r = obj.getBoundingRect();
      let left = r.left + r.width / 2;

      const objs = canvas.getActiveObjects();
      const locked =
        objs.length > 0 && objs.every((o) => !!o.locked);

      // Sopra la maniglia di rotazione se c'è spazio, altrimenti sotto l'oggetto
      let top: number;
      let placement: "above" | "below";
      if (r.top - ROT - TB > 0) {
        top = r.top - ROT;
        placement = "above";
      } else {
        top = r.top + r.height + 12;
        placement = "below";
      }

      // Con più azioni la barra è più larga che in passato: la blocchiamo
      // dentro i bordi del riquadro del canvas (l'offsetParent posizionato
      // più vicino, cioè il container di editor.tsx) così non esce mai a
      // metà quando l'oggetto è vicino al bordo sinistro/destro del foglio.
      const container = rootRef.current?.offsetParent as HTMLElement | null;
      const barW = rootRef.current?.offsetWidth ?? 0;
      if (container && barW > 0) {
        const half = barW / 2;
        const min = half + 4;
        const max = container.clientWidth - half - 4;
        if (max > min) left = Math.min(Math.max(left, min), max);
      }

      const next: Pos = { left, top, placement, locked };
      // aggiorna solo se cambia davvero (evita render inutili)
      if (
        !last.current ||
        Math.abs(last.current.left - next.left) > 0.5 ||
        Math.abs(last.current.top - next.top) > 0.5 ||
        last.current.placement !== next.placement ||
        last.current.locked !== next.locked
      ) {
        last.current = next;
        setPos(next);
      }
    };

    const clear = () => {
      last.current = null;
      selectedRef.current = null;
      setPos(null);
      setOpenPopover(null);
    };

    const onCropChanged = () => {
      setCropping(!!editor?.isCropping());
      update();
    };

    canvas.on("selection:created", update);
    canvas.on("selection:updated", update);
    canvas.on("selection:cleared", clear);
    canvas.on("object:moving", update);
    canvas.on("object:scaling", update);
    canvas.on("object:rotating", update);
    canvas.on("after:render", update);
    (canvas as any).on("crop:changed", onCropChanged);
    setCropping(!!editor?.isCropping());
    update();

    return () => {
      canvas.off("selection:created", update);
      canvas.off("selection:updated", update);
      canvas.off("selection:cleared", clear);
      canvas.off("object:moving", update);
      canvas.off("object:scaling", update);
      canvas.off("object:rotating", update);
      canvas.off("after:render", update);
      (canvas as any).off("crop:changed", onCropChanged);
    };
  }, [canvas, editor]);

  // Chiude un popover aperto (Specchia/Opacità/Posizione) cliccando fuori
  // dalla barra oppure con Esc.
  useEffect(() => {
    if (!openPopover) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPopover(null);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openPopover]);

  if (!pos) return null;

  const selectedObject = canvas?.getActiveObject();
  const selectedType = selectedObject?.type;
  const isImage = selectedType === "image";
  // ⚠️ SE QUESTA E' GIA' LO SFONDO, la si sta aggiustando (9/8): al posto di
  // «Imposta come sfondo» — che sarebbe un comando gia' eseguito — ci va la sua
  // uscita, «Fatto». Il pulsante sta dove la persona ha gli occhi, cioe' sopra
  // l'immagine che sta spostando: mandarla a cercarlo nel pannello Livelli
  // sarebbe farle attraversare lo schermo per chiudere quello che ha aperto.
  const eLoSfondo = eSfondoPagina(selectedObject);
  // "Specchia" ha senso per immagini e forme, non per il testo — stessa
  // regola già applicata in properties-panel.tsx.
  const isText = isTextType(selectedType);
  // 145-bis: il badge dice PERCHÉ l'oggetto Pro non si tocca (voce 293) —
  // la condizione è la funzione pura `proBloccatoSu`, provata in
  // tests/elementi-pro-145-bis-badge.test.ts.
  const proBloccato = proBloccatoSu(
    puoAprire,
    (editor?.selectedObjects ?? []) as Array<{ immaginiaPro?: unknown }>,
  );

  // ── QUANTI ELEMENTI CI SONO DAVVERO IN MANO (23/8) ──
  // Le guide non sono roba di chi disegna: sono righelli. Contarle farebbe
  // comparire «Spazia uniformemente» con due rettangoli e una guida, e il
  // comando poi non farebbe niente — un pulsante che mente sul proprio
  // presupposto e' peggio di un pulsante assente.
  const quantiSelezionati = (editor?.selectedObjects ?? []).filter(
    (o) => !isGuide(o),
  ).length;

  // VOCE 239 — Anima sta nella toolbar dell'oggetto selezionato: la porta del
  // pannello è qui, non solo nella rail. Un pulsante che non farebbe niente
  // non compare: serve un oggetto con identità (la stessa regola del pannello).
  const animabile = Boolean(
    (editor?.canvas.getActiveObject() as { objectId?: string } | undefined)
      ?.objectId,
  );

  // I popover (Specchia/Opacità/Posizione) si aprono sempre VERSO l'oggetto,
  // mai verso il bordo del canvas: se la barra sta sopra l'oggetto il
  // popover scende, se sta sotto risale. Altrimenti quando la barra finisce
  // "below" vicino al fondo del foglio, un popover che continuasse verso il
  // basso finirebbe sotto il footer/toolbar (z-[49]) o fuori dallo schermo.
  const popSide =
    pos.placement === "above"
      ? "top-full mt-1"
      : "bottom-full mb-1";

  const togglePopover = (kind: PopoverKind) => {
    if (kind === "opacity") setOpacity(editor?.getActiveOpacity() ?? 1);
    setOpenPopover((v) => (v === kind ? null : kind));
  };

  // ⚠️ QUESTA È LA SECONDA PORTA DI «RIMUOVI SFONDO», ED ERA MUTA (voce 95).
  // Il pannello — `remove-bg-sidebar.tsx` — è cablato dal 5/8, e il commento
  // che ci sta sopra dice che `avviaElaborazione` è «la difesa vera contro il
  // doppio clic, perché questo strumento parte ANCHE dalla barra flottante».
  // Solo che la barra flottante non la chiamava: partiva di qui senza toccare
  // la fila, quindi la difesa descritta là non esisteva su questa strada, e
  // l'errore era di nuovo un avviso che scivola via. Stesso lavoro, stessa
  // foto, due comportamenti diversi a seconda del pulsante premuto.
  const onRemoveBg = async () => {
    if (bgLoading) return;
    const originalEl = selectedObject?._originalElement as
      | HTMLImageElement
      | undefined;
    const imageSrc = originalEl?.currentSrc;
    if (!imageSrc) return;
    setBgLoading(true);
    // Stesso identico giro del pannello, e ora **la stessa riga**: il
    // completamento aspetta l'inserimento vero, e l'errore sale sull'immagine
    // col «Riprova» invece di scivolare via in un angolo dello schermo.
    // Il confronto (voce 114) non dipende da DOVE si è premuto: lo scontorno
    // si comanda anche di qui, e una funzione che compare solo passando dal
    // pannello è una funzione che metà delle persone non vede mai. Stessa
    // riga del pannello, come già per la corsa condivisa.
    await corsaConConfronto({
      canvas: editor?.canvas,
      ancora: selectedObject,
      messaggio: "elab.sfondo",
      operazione: "confronto.op.sfondo",
      lavora: () => removeBackground(imageSrc, originalEl),
      inserisci: (src) => editor?.addImage(src) ?? Promise.resolve(null),
      testoErrore: (err) => {
        console.error("[rimuovi-sfondo]", err);
        return t("removeBg.error") + aiErrorDetail(err);
      },
      riprova: () => void onRemoveBg(),
    });
    setBgLoading(false);
  };

  // ── ADATTA IL RIQUADRO: LENTA, E FINORA SENZA RETE (voce 95) ──
  // `adattaRiquadroAncheDalServer` può passare dal server quando il browser non
  // riesce a leggere i pixel, quindi è un'attesa vera. Stava scritta dentro
  // l'`onClick` **senza un solo `try`**: una rete caduta a metà non diventava un
  // messaggio, diventava una promessa non gestita in console e un pulsante che
  // sembrava non aver fatto niente.
  //
  // Gli esiti restano tre e distinti — è la regola del 29/7, «ogni esito dice
  // qualcosa»: il guadagno e il «non serviva» restano avvisi, perché non sono
  // guasti; solo il fallimento vero sale sull'immagine, dove c'è il «Riprova».
  const onFitBox = async () => {
    const c = editor?.canvas;
    if (!c) return;
    const oggetto = c.getActiveObject() ?? undefined;
    const nucleo = await import(
      "@/features/editor/utils/editor-elaborazione"
    ).catch((errore) => {
      console.error("[elaborazione] core non caricato", errore);
      return null;
    });
    if (!nucleo) {
      toast.error(t("images.uploadFailed"));
      return;
    }
    const { avviaElaborazione, erroreElaborazione, fineElaborazione } = nucleo;
    if (!avviaElaborazione(c, oggetto, "elab.generico")) return;
    try {
      const { adattaRiquadroAncheDalServer } = await import(
        "@/features/editor/utils/fit-image-box"
      );
      const esito = await adattaRiquadroAncheDalServer(c, oggetto);
      if (esito.ok) {
        // `object:modified` e' la strada che usa tutto il resto dell'editor:
        // salva E tiene allineata la cronologia, cosi' Annulla rimette
        // l'immagine intera.
        c.fire("object:modified", {});
        fineElaborazione(c);
        toast.success(t("props.fitBox.done", { n: String(esito.guadagno ?? 0) }));
      } else if (esito.motivo === "non-leggibile") {
        erroreElaborazione(c, t("images.uploadFailed"), () => {
          void onFitBox();
        });
      } else {
        fineElaborazione(c);
        toast.message(t("props.fitBox.none"));
      }
    } catch (err) {
      console.error("[adatta-riquadro]", err);
      erroreElaborazione(c, t("images.uploadFailed"), () => {
        void onFitBox();
      });
    }
  };

  // ── SPAZIA UNIFORMEMENTE: OGNI ESITO DICE QUALE ASSE (23/8) ──
  // Il comando sceglie l'asse da solo (la regola sta in `asse-spaziatura.ts`),
  // e un comando che decide al posto tuo deve raccontarti che cosa ha deciso —
  // altrimenti la volta dopo non sai prevederlo e smetti di usarlo. Le tre
  // frasi esistono gia' in tutte e trentasei le lingue: due dicono l'asse, la
  // terza — quella generale — copre la griglia, dove gli assi sono entrambi.
  const onSpazia = () => {
    const asse = editor?.spaziaUniformemente();
    if (!asse) return;
    // «nulla» capita davvero: una griglia 2×2 ha un solo spazio per verso, e un
    // solo spazio e' gia' uniforme. Non e' un guasto, quindi resta un avviso
    // neutro e non un errore — ma va detto, o chi preme non distingue «non
    // serviva» da «non funziona». E' la regola del 29/7, ogni esito dice
    // qualcosa.
    if (asse === "nulla") {
      toast.message(t("props.spaceEvenly.already"));
      return;
    }
    toast.success(
      asse === "h"
        ? t("props.distributeH")
        : asse === "v"
          ? t("props.distributeV")
          : t("props.spaceEvenly"),
    );
  };

  return (
    <div
      ref={rootRef}
      data-testid="floating-toolbar"
      style={{ left: pos.left, top: pos.top }}
      className={cn(
        // z-[50]: come Dialog/Tooltip/DropdownMenu (vedi src/components/ui),
        // così la barra vince sempre su footer/toolbar/sidebar dell'editor
        // (z-[40]..z-[49]) — quegli overlay restano comunque sopra perché
        // montati via portal dopo di lei nel DOM, a parità di z-index.
        // 29/7 — QUI STAVA IL DIFETTO CHE MARCO SEGNALAVA DA GIORNI.
        // `overflow-x-auto` stava su QUESTO div, e serve: su schermo stretto i
        // pulsanti devono poter scorrere. Ma `overflow` diverso da `visible`
        // RITAGLIA i discendenti che escono dal riquadro — e i menu (Specchia,
        // Opacita', Posizione) si aprono per definizione FUORI dalla barra.
        // Il menu si apriva davvero, esisteva nel DOM, aveva perfino una
        // posizione: era solo invisibile e non cliccabile. Per chi guarda, un
        // pulsante che non fa niente.
        // Ora lo scorrimento sta sulla STRISCIA interna, e i menu stanno qui
        // fuori dove nessuno li taglia.
        "absolute z-[50] max-w-[calc(100%-16px)] -translate-x-1/2",
        pos.placement === "above" && "-translate-y-full",
      )}
    >
      <div className="flex items-center gap-0.5 overflow-x-auto rounded-lg border bg-card p-1 shadow-[0_4px_14px_rgba(26,21,51,0.12)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {proBloccato && (
        <Btn label={t("pro.elementoBloccato")} disabled onClick={() => {}}>
          <Lock className="size-3.5" />
        </Btn>
      )}
      {pos.locked ? (
        <Btn label={t("toolbar.unlock")} onClick={() => editor?.toggleLock()} active>
          <Lock className="size-3.5" />
        </Btn>
      ) : cropping ? (
        <>
          <Hint label={t("toolbar.applyCrop")} side="top" sideOffset={4}>
            <button
              type="button"
              aria-label={t("toolbar.applyCrop")}
              onClick={() => editor?.applyCrop()}
              className="h-7 px-2.5 flex items-center gap-1 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:brightness-110 transition"
            >
              <Check className="size-3.5" />
              {t("common.apply")}
            </button>
          </Hint>
          <Btn label={t("toolbar.cancelCrop")} onClick={() => editor?.cancelCrop()}>
            <X className="size-3.5" />
          </Btn>
        </>
      ) : (
        <>
          {/* ADATTA IL RIQUADRO (29/7). Dopo «Rimuovi sfondo» il file mantiene
              le misure di prima e il riquadro abbraccia anche l'aria: gli
              allineamenti centrano il vuoto invece del soggetto. Sta qui,
              accanto al ritaglio, perche' serve un secondo dopo. */}
          {isImage && (
            <Hint label={t("props.fitBox")} side="bottom" sideOffset={10}>
              <Btn
                testid="ft-fit-box"
                label={t("props.fitBox")}
                // OGNI ESITO DICE QUALCOSA (29/7). La prima versione taceva
                // quando non c'era niente da stringere: Marco ha cliccato e non
                // e' successo nulla, e un pulsante che tace e' un pulsante rotto
                // — chi lo preme non puo' distinguere «non serviva» da «non
                // funziona». Il corpo sta in `onFitBox`, con i tre stati.
                onClick={() => void onFitBox()}
              >
                <Shrink className="size-3.5" />
              </Btn>
            </Hint>
          )}
          {isImage && (
            <Btn
              testid="ft-filters"
              label={t("toolbar.filters")}
              onClick={() => onChangeActiveTool("filter")}
            >
              <TbColorFilter className="size-3.5" />
            </Btn>
          )}
          {isImage && (
            <Btn
              label={t("toolbar.removeBg")}
              onClick={onRemoveBg}
              disabled={bgLoading}
            >
              {bgLoading ? (
                <Loader className="size-3.5 animate-spin" />
              ) : (
                <SquareSplitHorizontal className="size-3.5" />
              )}
            </Btn>
          )}
          {/* MANDA L'IMMAGINE NELLO SFONDO (9/8). L'azione esisteva dal menu del
              tasto destro e basta, e Marco non l'ha trovata: «voglio che
              l'immagine vada nello sfondo… ho provato e questa cosa ancora non
              e' stata fatta». Sta QUI, attaccata a «Rimuovi sfondo», perche' e'
              esattamente dove si va a cercarla — e perche' li' accanto c'e'
              l'azione che porta lo stesso nome e fa l'OPPOSTO (ritaglia il
              soggetto): due comandi che si somigliano nel nome si distinguono
              stando vicini, non stando lontani. Nessuna chiave nuova in
              trentadue dizionari: `ctx.setAsBackground` esiste dal menu. */}
          {isImage && !eLoSfondo && (
            <Btn
              testid="ft-set-bg"
              label={t("ctx.setAsBackground")}
              onClick={() => {
                // Ogni esito dice qualcosa: vedi la nota su «Adatta il riquadro».
                if (editor?.setImageAsBackground()) toast.success(t("bg.photo.locked"));
                else toast.error(t("toast.errorRetry"));
              }}
            >
              <ImageIcon className="size-3.5" />
            </Btn>
          )}
          {eLoSfondo && (
            <Btn
              testid="ft-bg-done"
              label={t("bg.photo.editDone")}
              onClick={() => editor?.fineModificaSfondoPagina()}
            >
              <Lock className="size-3.5" />
            </Btn>
          )}

          {/* SPECCHIA VALE ANCHE PER I TESTI (29/7, voce 2e). Marco l'aveva
              segnalato come «non funziona»: funzionava, ma il pulsante era
              nascosto proprio per i testi — e per chi lo cerca e non lo trova
              la differenza fra «assente» e «rotto» non esiste. Un testo
              rovesciato e' un effetto vero (riflessi, stampa su vetro,
              specchiature grafiche) e Canva lo permette: toglierlo era una
              decisione presa al posto di chi disegna. */}
          {(
            <div className="relative">
              <Btn
                testid="ft-flip"
                label={t("props.flip")}
                onClick={() => togglePopover("flip")}
                active={openPopover === "flip"}
              >
                <FlipHorizontal2 className="size-3.5" />
              </Btn>
              
            </div>
          )}

          <div className="relative">
            <Btn
              label={t("toolbar.opacity")}
              onClick={() => togglePopover("opacity")}
              active={openPopover === "opacity"}
            >
              <RxTransparencyGrid className="size-3.5" />
            </Btn>
            
          </div>

          {isImage && (
            <Btn label={t("toolbar.crop")} onClick={() => editor?.startCrop()}>
              <Crop className="size-3.5" />
            </Btn>
          )}

          {/* ── CORREGGI (144-E): solo su UN oggetto di testo selezionato ── */}
          {isText && quantiSelezionati === 1 && (
            <Btn
              testid="ft-spell"
              label={t("toolbar.spell")}
              onClick={() => togglePopover("spell")}
              active={openPopover === "spell"}
            >
              <SpellCheck className="size-3.5" />
            </Btn>
          )}

          {/* ── SPAZIA UNIFORMEMENTE (23/8) ─────────────────────────────────
              Marco ha messo sei rettangoli a distanze diverse ed e' andato a
              cercare il comando di Canva. C'era gia', in tre posti su quattro
              del percorso: il calcolo, il cablaggio, i due pulsanti nel
              pannello. Mancava il quarto — che si vedesse.

              ⚠️ COMPARE SOLO DA TRE ELEMENTI IN SU, e non sta qui spento
              quando sono meno. Un pulsante quasi sempre morto insegna a non
              guardare in quella zona della barra, ed e' esattamente il motivo
              per cui quelli del pannello — che sono grigi il 99% del tempo —
              non li ha mai notati nessuno.

              ⚠️ ED E' UNO SOLO, non due. Nel pannello a destra restano i due
              precisi, orizzontale e verticale, perche' li' si lavora di
              fino. Qui e' la via veloce: l'asse lo deduce dalla forma della
              selezione. Il veloce e l'esatto, non tre copie della stessa cosa. */}
          {quantiSelezionati >= 3 && (
            <Btn
              testid="ft-spazia"
              label={t("props.spaceEvenly")}
              onClick={onSpazia}
            >
              <AlignHorizontalDistributeCenter className="size-3.5" />
            </Btn>
          )}

          <div className="relative">
            <Btn
              label={t("props.arrange")}
              testid="ft-position"
              onClick={() => togglePopover("position")}
              active={openPopover === "position"}
            >
              <Layers className="size-3.5" />
            </Btn>
            
          </div>

          <div className="w-px h-5 bg-border mx-0.5" />

          <Btn label={t("toolbar.duplicate")} onClick={() => editor?.duplicate()}>
            <Copy className="size-3.5" />
          </Btn>
          {animabile && (
            <Btn
              label={t("rail.animate")}
              testid="ft-animate"
              onClick={() => onChangeActiveTool("animate")}
            >
              <Clapperboard className="size-3.5" />
            </Btn>
          )}
          <Btn label={t("toolbar.lock")} onClick={() => editor?.toggleLock()}>
            <LockOpen className="size-3.5" />
          </Btn>
          <Btn label={t("toolbar.delete")} onClick={() => editor?.delete()} danger>
            <Trash2 className="size-3.5" />
          </Btn>
        </>
      )}
      </div>
      {/* I MENU STANNO FUORI DALLA STRISCIA che scorre: dentro verrebbero
          ritagliati (vedi la nota sul contenitore sopra). Sono centrati sulla
          barra invece che sul singolo pulsante: con una barra larga poche
          decine di pixel la differenza non si vede, e in cambio il menu si
          apre sempre per intero. */}
{openPopover === "flip" && (
                <div className={cn("absolute left-1/2 -translate-x-1/2 bg-card border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-1 flex gap-0.5 z-[51]", popSide)}>
                  <Hint label={t("props.flipH")} side="bottom" sideOffset={4}>
                    <button
                      type="button"
                      data-testid="ft-flip-h"
                      aria-label={t("props.flipH")}
                      onClick={() => {
                        editor?.flipHorizontal();
                        setOpenPopover(null);
                      }}
                      className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
                    >
                      <FlipHorizontal2 className="size-3.5" />
                    </button>
                  </Hint>
                  <Hint label={t("props.flipV")} side="bottom" sideOffset={4}>
                    <button
                      type="button"
                      data-testid="ft-flip-v"
                      aria-label={t("props.flipV")}
                      onClick={() => {
                        editor?.flipVertical();
                        setOpenPopover(null);
                      }}
                      className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
                    >
                      <FlipVertical2 className="size-3.5" />
                    </button>
                  </Hint>
                </div>
              )}

{openPopover === "opacity" && (
              <div className={cn("absolute left-1/2 -translate-x-1/2 bg-card border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-3 w-48 z-[51]", popSide)}>
                {/* percentuale digitabile anche qui (Marco 19/7) */}
                <SliderField
                  label={t("toolbar.opacity")}
                  value={Math.round(opacity * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => {
                    setOpacity(v / 100);
                    editor?.changeOpacity(v / 100);
                  }}
                />
              </div>
            )}

            {openPopover === "spell" && (
              <div
                data-testid="ft-spell-panel"
                className={cn(
                  "absolute left-1/2 -translate-x-1/2 bg-card border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-3 w-72 z-[51]",
                  popSide,
                )}
              >
                <p className="mb-2 text-[13px] font-semibold text-foreground">
                  {t("spell.title")}
                </p>
                {spellStato.fase === "caricamento" && (
                  <p data-testid="ft-spell-loading" className="text-[13px] text-muted-foreground">
                    {t("spell.loading")}
                  </p>
                )}
                {spellStato.fase === "errore" && (
                  <p data-testid="ft-spell-errore" className="text-[13px] text-destructive">
                    {t("spell.errore")}
                  </p>
                )}
                {spellStato.fase === "pronto" && spellStato.errori.length === 0 && (
                  <p data-testid="ft-spell-empty" className="text-[13px] text-muted-foreground">
                    {t("spell.empty")}
                  </p>
                )}
                {spellStato.fase === "pronto" && spellStato.errori.length > 0 && (
                  <div className="flex max-h-56 flex-col gap-2 overflow-y-auto">
                    {spellStato.errori.map((token) => {
                      const chiave = token.parola.toLowerCase();
                      return (
                        <div
                          key={chiave}
                          data-testid={`ft-spell-word-${chiave}`}
                          className="flex flex-col gap-1"
                        >
                          <span
                            className="w-fit text-[13px] font-medium text-foreground underline decoration-wavy"
                            style={{ textDecorationColor: "hsl(var(--destructive))" }}
                          >
                            {token.parola}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(spellStato.suggeriti[chiave] ?? []).map((s, i) => (
                              <button
                                key={s}
                                type="button"
                                data-testid={`ft-spell-sugg-${chiave}-${i}`}
                                onClick={() => sostituisciParola(token, s)}
                                className="rounded-full border px-2 py-0.5 text-[13px] text-foreground transition hover:border-primary/60 hover:bg-primary/5"
                              >
                                {s}
                              </button>
                            ))}
                            <button
                              type="button"
                              data-testid={`ft-spell-add-${chiave}`}
                              onClick={() => aggiungiAlDizionario(token.parola)}
                              className="rounded-full border px-2 py-0.5 text-[13px] text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                            >
                              {t("spell.add")}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

{openPopover === "position" && (
              <div className={cn("absolute left-1/2 -translate-x-1/2 bg-card border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-1 flex flex-col gap-0.5 z-[51] w-max", popSide)}>
                <button
                  type="button"
                  data-testid="ft-show-layers"
                  aria-label={t("layers.title")}
                  onClick={() => {
                    onChangeActiveTool("layers");
                    setOpenPopover(null);
                  }}
                  className="h-7 px-2 flex items-center gap-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition"
                >
                  <Layers className="size-3.5" />
                  {t("layers.title")}
                </button>
                <button
                  type="button"
                  aria-label={t("toolbar.bringForward")}
                  onClick={() => {
                    editor?.bringForward();
                    setOpenPopover(null);
                  }}
                  className="h-7 px-2 flex items-center gap-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition"
                >
                  <ArrowUp className="size-3.5" />
                  {t("toolbar.bringForward")}
                </button>
                <button
                  type="button"
                  aria-label={t("toolbar.sendBackwards")}
                  onClick={() => {
                    editor?.sendBackwards();
                    setOpenPopover(null);
                  }}
                  className="h-7 px-2 flex items-center gap-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition"
                >
                  <ArrowDown className="size-3.5" />
                  {t("toolbar.sendBackwards")}
                </button>
              </div>
            )}
    </div>
  );
};
