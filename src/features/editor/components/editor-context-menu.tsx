"use client";

// Menu tasto destro sul canvas (Fase 3 — richiesta di Marco 17/7).
// V1: azioni esistenti cablate + "Imposta immagine come sfondo".
// V2 (prossima): Copia/Incolla stile, Applica colori, Link, Alt text.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  BookPlus,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Copy,
  Crop,
  Group,
  ImageIcon,
  Layers,
  Lock,
  Move,
  Paintbrush,
  PaintbrushVertical,
  StickyNote,
  Trash,
  Ungroup,
  Upload,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Frame as FrameIcon } from "lucide-react";
// LETTERA 463: i predicati arrivano dalla parte leggera delle cornici — il
// menu deve sapere SUBITO cosa proporre, senza scaricare il motore.
import { eGruppoSvgPromuovibile, isPictureFrame, promuovibile } from "@/features/editor/utils/cornici-leggero";
import type { fabric } from "fabric";

import { Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";
import { getSpellFixes, applySpellFix, getMisspelledWords, addCustomWord } from "@/lib/spell-engine";
import {
  attendiIncolla,
  DURATA_ATTESA_INCOLLA_MS,
  fotoDelProgetto,
  leggiFotoDagliAppunti,
  sorgenteAppuntiDisponibile,
} from "@/features/editor/utils/editor-riempi-sorgenti";

interface EditorContextMenuProps {
  editor: Editor | undefined;
  x: number;
  y: number;
  /** true se il clic destro era su un oggetto (già selezionato dal chiamante) */
  hasTarget: boolean;
  targetIsImage: boolean;
  onClose: () => void;
  /** apre il pannello Livelli (Marco 19/7: "Mostra livelli" come Canva) */
  onShowLayers?: () => void;
}

export const EditorContextMenu = ({
  editor,
  x,
  y,
  hasTarget,
  targetIsImage,
  onClose,
  onShowLayers,
}: EditorContextMenuProps) => {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", away);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mousedown", away);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  const Row = ({
    icon: Icon,
    label,
    kbd,
    onClick,
    testid,
  }: {
    icon: LucideIcon;
    label: string;
    kbd?: string;
    onClick: () => void;
    testid?: string;
  }) => (
    <button
      type="button"
      data-testid={testid}
      onClick={() => run(onClick)}
      className="w-full flex items-center gap-3 px-3.5 h-11 text-[15px] rounded-lg hover:bg-muted transition text-left"
    >
      <Icon className="size-[18px] text-muted-foreground shrink-0" />
      <span className="flex-1 truncate">{label}</span>
      {kbd && <span className="text-xs text-muted-foreground">{kbd}</span>}
    </button>
  );

  const Sep = () => <div className="my-1.5 h-px bg-muted" />;

  // ── ⚠️ «RIEMPI CON IMMAGINE…» CONOSCEVA UNA STRADA SOLA (23/8) ────────────
  // Fino a oggi questa voce apriva il selettore file del sistema e nient'altro.
  // Misurato in browser: chi aveva appena fatto uno screenshot, o aveva gia' la
  // foto sul foglio, doveva salvarla su disco per poterla usare. Marco l'ha
  // provato e ha detto «non va bene».
  //
  // Adesso la voce CHIEDE DA DOVE. La strada del file resta dov'era — e' quella
  // che la gente conosce — e accanto ci sono le due che mancavano. La logica
  // sta in `utils/editor-riempi-sorgenti.ts`: qui c'e' solo il disegno.
  const [sorgentiAperte, setSorgentiAperte] = useState(false);
  // Una volta sola, alla comparsa del menu: la risposta non cambia fra un
  // fotogramma e l'altro, e ricalcolarla a ogni render farebbe interrogare
  // `matchMedia` per niente.
  const [appuntiInMenu] = useState(() => sorgenteAppuntiDisponibile());
  const fotoRiusabili = hasTarget && !targetIsImage ? fotoDelProgetto(editor?.canvas) : [];
  // VOCE 302 (incarico 240): la riga «Trasforma in cornice» compare sulle
  // forme chiuse non ancora cornici — mai su immagini, testi e bloccati.
  const tipoTarget = String(
    (editor?.canvas.getActiveObject() as unknown as { type?: string } | undefined)
      ?.type ?? "",
  );
  const giaCornice = isPictureFrame(editor?.canvas.getActiveObject());
  // TRANCHE 3 (lettera 384): anche un SVG caricato (gruppo di tracciati
  // figli, senza archi) è promuovibile — le forme non-tracciato dichiarano
  // l'SVG fuori portata e la riga non compare.
  const figliGruppo =
    tipoTarget === "group"
      ? ((editor?.canvas.getActiveObject() as unknown as
          | { getObjects?: () => { type?: string; path?: unknown }[] }
          | undefined
        )?.getObjects?.() ?? [])
      : [];
  const promuovibileLa =
    hasTarget &&
    !targetIsImage &&
    !giaCornice &&
    (promuovibile(tipoTarget) || eGruppoSvgPromuovibile(figliGruppo));
  if (typeof window !== "undefined" && (window as unknown as { __diag384?: boolean }).__diag384) {
    const diag = { tipoTarget, hasTarget, targetIsImage, giaCornice: Boolean(giaCornice), figli: figliGruppo.map((f) => ({ t: f.type, pa: Array.isArray(f.path), n: Array.isArray(f.path) ? f.path.length : -1 })), promuovibileLa };
    setTimeout(() => {
      let posto = document.querySelector("[data-testid=diag-384]");
      if (!posto) {
        posto = document.createElement("div");
        posto.setAttribute("data-testid", "diag-384");
        document.body.appendChild(posto);
      }
      posto.textContent = JSON.stringify(diag);
    }, 0);
  }

  /**
   * L'unica porta verso il riempimento: tutte e tre le sorgenti passano di qui,
   * cosi' non possono dissentire su come si annuncia un fallimento.
   *
   * ⚠️ I guasti sono DUE e arrivano in momenti diversi: `false` subito (la
   * selezione non e' riempibile) e `fallito` dopo (la foto non si e' caricata —
   * CORS, file sparito, appunti con dentro un `blob:` di un'altra pagina). Fino
   * al 23/8 il secondo non lo diceva nessuno: non succedeva niente, e basta.
   */
  const riempiCon = (url: string) => {
    const partito = editor?.fillShapeWithImage(url, {
      fallito: () => toast.error(t("ctx.fillImage.failed")),
    });
    if (!partito) toast.error(t("ctx.fillImage.failed"));
  };

  /**
   * Riempie tenendo conto che fra il clic e l'arrivo della foto puo' passare
   * del tempo (un incolla aspettato dura fino a trenta secondi). Se nel
   * frattempo la selezione e' cambiata, si rimette quella di partenza: la
   * forma che l'utente aveva scelto e' quella su cui aveva aperto il menu, non
   * quella che si trova selezionata mezzo minuto dopo.
   */
  const riempiLaFormaScelta =
    (forma: fabric.Object | null | undefined) =>
    (url: string) => {
    const tela = editor?.canvas;
    if (tela && forma && tela.getActiveObject() !== forma && tela.getObjects().includes(forma)) {
      tela.setActiveObject(forma);
    }
    riempiCon(url);
  };

  const riempiDaFile = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const lettore = new FileReader();
      lettore.onload = () => riempiCon(String(lettore.result));
      lettore.onerror = () => toast.error(t("ctx.fillImage.failed"));
      lettore.readAsDataURL(file);
    };
    input.click();
  };

  // ── ⚠️ GLI APPUNTI HANNO DUE STRADE, E LA SECONDA NON CHIEDE PERMESSI ─────
  // `navigator.clipboard.read()` c'e' ma vuole un permesso, e senza permesso
  // esce `NotAllowedError` (misurato in Chromium il 23/8). Dentro un evento
  // `paste` VERO, invece, gli appunti si leggono e basta. Quindi: si prova la
  // via diretta, e se il browser dice di no si chiede di premere Ctrl+V —
  // dicendolo a schermo, non lasciando un pulsante che non fa niente.
  // ⚠️ Ctrl+V DA SOLO NON CAMBIA: l'attesa si accende solo da qui, dura trenta
  // secondi e si spegne con Esc. Fuori da quella finestra l'incolla continua ad
  // aggiungere una foto nuova sul foglio, come ha sempre fatto.
  const riempiDagliAppunti = () => {
    const scelta = riempiLaFormaScelta(editor?.canvas.getActiveObject());
    void leggiFotoDagliAppunti().then((esito) => {
      if (esito.esito === "foto") {
        scelta(esito.url);
        return;
      }
      if (esito.esito === "vuoto") {
        toast.error(t("ctx.fillImage.clipboardEmpty"));
        return;
      }
      const avviso = toast(t("ctx.fillImage.clipboardAsk"), {
        duration: DURATA_ATTESA_INCOLLA_MS,
      });
      attendiIncolla({
        usa: (url) => {
          toast.dismiss(avviso);
          scelta(url);
        },
        chiudi: (motivo) => {
          toast.dismiss(avviso);
          if (motivo === "senzaFoto") toast.error(t("ctx.fillImage.clipboardEmpty"));
        },
      });
    });
  };

  // POSIZIONAMENTO INTELLIGENTE (UX, richiesta Marco 18/7): misura il menu
  // reale e, se sotto non c'è spazio, si APRE VERSO L'ALTO; se comunque non
  // entra, si aggancia al bordo e SCORRE (max-height + overflow).
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: x, top: y });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = x;
    let top = y;
    if (left + r.width > vw - 8) left = Math.max(8, vw - r.width - 8);
    if (top + r.height > vh - 8) top = Math.max(8, y - r.height); // flip in su
    if (top + r.height > vh - 8) top = Math.max(8, vh - r.height - 8); // clamp
    setPos({ left, top });
  }, [x, y, hasTarget, targetIsImage]);
  const style: React.CSSProperties = pos;

  // Correzioni ortografiche per l'oggetto selezionato (motore già caricato
  // dal canvas: qui si legge in sincrono, se non è pronto la sezione manca)
  const spellTarget = editor?.canvas?.getActiveObject?.();
  const spellFixes = hasTarget && spellTarget ? getSpellFixes(spellTarget, 3) : [];
  const spellWords = hasTarget && spellTarget ? getMisspelledWords(spellTarget, 4) : [];

  return (
    <div
      ref={ref}
      data-testid="canvas-context-menu"
      className="fixed z-[90] w-[292px] rounded-2xl border bg-card shadow-xl p-2 max-h-[calc(100vh-16px)] overflow-y-auto overscroll-contain"
      style={style}
      onContextMenu={(e) => e.preventDefault()}
    >
      {hasTarget ? (
        <>
          {(spellFixes.length > 0 || spellWords.length > 0) && (
            <>
              <div className="px-3.5 pt-1.5 pb-1 text-[13px] font-medium text-rose-600">
                {t("ctx.spell")}
              </div>
              {spellFixes.map((f) => (
                <button
                  key={`${f.start}-${f.word}`}
                  type="button"
                  data-testid="ctx-spell-fix"
                  onClick={() =>
                    run(() => {
                      if (editor?.canvas && spellTarget) {
                        applySpellFix(editor.canvas, spellTarget, f);
                      }
                    })
                  }
                  className="w-full flex items-center gap-3 px-3.5 h-11 text-[15px] rounded-lg hover:bg-rose-50 transition text-left"
                >
                  <span className="line-through decoration-rose-400 text-muted-foreground shrink-0">
                    {f.word}
                  </span>
                  <span className="text-muted-foreground">→</span>
                  <span className="font-medium text-foreground truncate">
                    {f.suggestion}
                  </span>
                </button>
              ))}
              {spellWords.map((w) => (
                <button
                  key={`add-${w}`}
                  type="button"
                  data-testid="ctx-add-word"
                  onClick={() =>
                    run(() => {
                      if (editor?.canvas) addCustomWord(editor.canvas, w);
                    })
                  }
                  className="w-full flex items-center gap-2.5 px-3.5 h-11 text-[15px] rounded-lg hover:bg-muted transition text-left"
                >
                  <BookPlus className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-foreground">
                    {t("ctx.addWord", { word: w })}
                  </span>
                </button>
              ))}
              <Sep />
            </>
          )}
          <Row icon={Copy} label={t("ctx.copy")} kbd="Ctrl+C" onClick={() => editor?.onCopy()} />
          <Row icon={Clipboard} label={t("ctx.paste")} kbd="Ctrl+V" onClick={() => editor?.onPaste()} />
          <Row
            icon={Copy}
            label={t("ctx.duplicate")}
            kbd="Ctrl+D"
            testid="ctx-duplicate"
            onClick={() => {
              editor?.onCopy();
              editor?.onPaste();
            }}
          />
          <Row icon={Trash} label={t("ctx.delete")} kbd="Canc" onClick={() => editor?.delete()} />
          <Sep />
          <Row
            icon={Paintbrush}
            label={t("ctx.copyStyle")}
            testid="ctx-copy-style"
            onClick={() => {
              if (editor?.copyStyle()) toast(t("ctx.copyStyle.done"));
            }}
          />
          <Row
            icon={PaintbrushVertical}
            label={t("ctx.pasteStyle")}
            testid="ctx-paste-style"
            onClick={() => editor?.pasteStyle()}
          />
          {/* Allinea alla pagina: 6 direzioni compatte */}
          <div className="px-3.5 pt-1.5 pb-1 text-xs text-muted-foreground">
            {t("ctx.align")}
          </div>
          <div className="flex gap-1.5 px-3 pb-1.5">
            {(
              [
                ["left", AlignStartVertical],
                ["centerH", AlignCenterVertical],
                ["right", AlignEndVertical],
                ["top", AlignStartHorizontal],
                ["centerV", AlignCenterHorizontal],
                ["bottom", AlignEndHorizontal],
              ] as [string, LucideIcon][]
            ).map(([dir, Icon]) => (
              /* BUG VISTO TYPIZLANDO (arresto 2 della 143): la lista contiene
                 «centerV», ma AlignDir del motore vuole «middleV» — questo
                 pulsante di centratura verticale oggi è un no-op silenzioso.
                 Correggerlo è cambiare la logica: il cast resta, lo segnaliamo. */
              <button
                key={dir}
                type="button"
                aria-label={dir}
                data-testid={`ctx-align-${dir}`}
                onClick={() => run(() => editor?.alignObjects(dir as any))}
                className="size-10 rounded-lg border flex items-center justify-center text-muted-foreground hover:border-primary/50 hover:text-marchio-testo transition"
              >
                <Icon className="size-[18px]" />
              </button>
            ))}
          </div>
          <Sep />
          {/* Ordine livelli — 4 azioni + scorciatoie come Canva (Marco 19/7) */}
          <Row
            icon={ArrowUpToLine}
            label={t("ctx.bringToFront")}
            kbd="Ctrl+Alt+]"
            testid="ctx-bring-front"
            onClick={() => editor?.bringToFront()}
          />
          <Row
            icon={ArrowUp}
            label={t("ctx.bringForward")}
            kbd="Ctrl+]"
            testid="ctx-bring-forward"
            onClick={() => editor?.bringForward()}
          />
          <Row
            icon={ArrowDown}
            label={t("ctx.sendBackwards")}
            kbd="Ctrl+["
            testid="ctx-send-backward"
            onClick={() => editor?.sendBackwards()}
          />
          <Row
            icon={ArrowDownToLine}
            label={t("ctx.sendToBack")}
            kbd="Ctrl+Alt+["
            testid="ctx-send-back"
            onClick={() => editor?.sendToBack()}
          />
          {onShowLayers && (
            <Row
              icon={Layers}
              label={t("ctx.showLayers")}
              kbd="Alt+1"
              testid="ctx-show-layers"
              onClick={() => onShowLayers()}
            />
          )}
          <Sep />
          {(() => {
            const act = editor?.canvas.getActiveObject();
            const isMulti =
              act && (act.type === "activeSelection" || act.type === "activeselection");
            const isGroup = act?.type === "group" && act?.name !== "styled-line";
            return (
              <>
                {isMulti && (
                  <Row
                    icon={Group}
                    label={t("ctx.group")}
                    kbd="Ctrl+G"
                    testid="ctx-group"
                    onClick={() => editor?.groupSelection()}
                  />
                )}
                {isGroup && (
                  <Row
                    icon={Ungroup}
                    label={t("ctx.ungroup")}
                    testid="ctx-ungroup"
                    onClick={() => editor?.ungroupSelection()}
                  />
                )}
              </>
            );
          })()}
          <Row icon={Lock} label={t("ctx.lock")} onClick={() => editor?.toggleLock()} />
          {promuovibileLa && (
            <Row
              icon={FrameIcon}
              label={t("ctx.makeFrame")}
              testid="ctx-make-frame"
              onClick={() => {
                // LETTERA 463: l'azione aspetta il motore (scaricato al primo
                // gesto) e POI agisce; l'esito annuncia il fallimento come
                // prima. Niente valore usato fuori: il gesto è qui.
                void editor?.trasformaInCornice().then((cornice) => {
                  if (!cornice) toast.error(t("ctx.makeFrame.failed"));
                });
              }}
            />
          )}
          {!targetIsImage && (
            <>
              <button
                type="button"
                data-testid="ctx-fill-image"
                aria-expanded={sorgentiAperte}
                onClick={() => setSorgentiAperte((aperte) => !aperte)}
                className="w-full flex items-center gap-3 px-3.5 h-11 text-[15px] rounded-lg hover:bg-muted transition text-left"
              >
                <ImageIcon className="size-[18px] text-muted-foreground shrink-0" />
                <span className="flex-1 truncate">{t("ctx.fillImage")}</span>
                {sorgentiAperte ? (
                  <ChevronDown className="size-[18px] text-muted-foreground shrink-0" />
                ) : (
                  <ChevronRight className="size-[18px] text-muted-foreground shrink-0" />
                )}
              </button>
              {sorgentiAperte && (
                <div
                  data-testid="ctx-fill-image-sorgenti"
                  className="ml-3 pl-1 border-l-2 border-muted"
                >
                  {appuntiInMenu && (
                    <Row
                      icon={Clipboard}
                      label={t("ctx.fillImage.clipboard")}
                      testid="ctx-fill-image-clipboard"
                      onClick={riempiDagliAppunti}
                    />
                  )}
                  <Row
                    icon={Upload}
                    label={t("ctx.fillImage.file")}
                    testid="ctx-fill-image-file"
                    onClick={riempiDaFile}
                  />
                  {fotoRiusabili.length > 0 && (
                    <>
                      <div className="px-3.5 pt-1.5 pb-1 text-[13px] font-medium text-muted-foreground">
                        {t("ctx.fillImage.project")}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 px-2 pb-2">
                        {fotoRiusabili.map((foto) => (
                          <button
                            key={foto.id}
                            type="button"
                            data-testid="ctx-fill-image-project-item"
                            title={t("ctx.fillImage.project")}
                            aria-label={t("ctx.fillImage.project")}
                            onClick={() => run(() => riempiCon(foto.src))}
                            className="aspect-square overflow-hidden rounded-md border bg-muted hover:ring-2 hover:ring-primary transition"
                          >
                            {/* Gli indirizzi qui sono `data:` o lo spazio nostro,
                                decisi a tempo di esecuzione: `next/image` vorrebbe
                                un elenco di host, e questo non e' un elenco che si
                                puo' scrivere in anticipo. */}
{/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={foto.src}
                              alt=""
                              className="size-full object-cover"
                              draggable={false}
                            />
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              {(() => {
                // c'è un'immagine dentro? Vale per la forma singola (fill
                // pattern) E per il GRUPPO (pattern sui figli — Marco 19/7)
                const ao = editor?.canvas.getActiveObject();
                const isPat = (f: unknown): boolean =>
                  !!f && typeof f !== "string" && typeof f === "object" && "source" in f;
                // I figli sono solo su gruppi/selezioni: il mixin ICollection
                // di @types non è su Object, quindi la forma sta qui e non
                // in fabric-proprieta (vedi ricevuta 143).
                const conFigli = ao as typeof ao & {
                  _objects?: { fill?: unknown }[] | undefined;
                };
                const has =
                  !!ao &&
                  (isPat(ao.fill) ||
                    (conFigli.type === "group" &&
                      (conFigli._objects ?? []).some((ch) => isPat(ch.fill))));
                if (!has) return null;
                return (
                  <>
                    <Row
                      icon={Move}
                      label={t("ctx.fillImage.move")}
                      testid="ctx-fill-image-move"
                      onClick={() => {
                        if (editor?.startImageShift()) toast(t("ctx.fillImage.move.hint"));
                      }}
                    />
                    <Row
                      icon={X}
                      label={t("ctx.fillImage.remove")}
                      testid="ctx-fill-image-remove"
                      onClick={() => editor?.clearShapeImageFill()}
                    />
                  </>
                );
              })()}
              <Row
                icon={Crop}
                label={t("ctx.crop")}
                testid="ctx-crop"
                onClick={() => {
                  if (editor?.startShapeCrop()) toast(t("ctx.crop.hint"));
                }}
              />
              {editor?.canvas.getActiveObject()?.clipPath && (
                <Row
                  icon={Crop}
                  label={t("ctx.cropRemove")}
                  testid="ctx-crop-remove"
                  onClick={() => editor?.removeShapeCrop()}
                />
              )}
            </>
          )}
          {targetIsImage && (
            <>
              <Sep />
              <Row
                icon={ImageIcon}
                label={t("ctx.setAsBackground")}
                testid="ctx-set-bg"
                onClick={() => editor?.setImageAsBackground()}
              />
            </>
          )}
        </>
      ) : (
        <>
          <Row icon={Clipboard} label={t("ctx.paste")} kbd="Ctrl+V" onClick={() => editor?.onPaste()} />
          {/* NOTA post-it al punto del click (Marco 18-19/7): appunto sul
              foglio che NON finisce mai negli export */}
          <Row
            icon={StickyNote}
            label={t("ctx.addNote")}
            testid="ctx-add-note"
            onClick={() => {
              const c = editor?.canvas;
              let at: { x: number; y: number } | undefined;
              if (c) {
                const rect = c.upperCanvasEl?.getBoundingClientRect();
                const vt = c.viewportTransform;
                if (rect && vt) {
                  at = {
                    x: (x - rect.left - vt[4]) / vt[0],
                    y: (y - rect.top - vt[5]) / vt[3],
                  };
                }
              }
              editor?.addNote(t("note.placeholder"), at);
            }}
          />
        </>
      )}
    </div>
  );
};
