"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO DELLA CARTA (voce 56, lettera 495): scegli la carta e il passo,
// la pagina corrente si riempie con un gruppo bloccato sul fondo.
//
// ⚠️ PESO (lettera 495): il codice dei generatori NON entra nel pacchetto
// principale — questo pannello è un chunk lazy del registro dei pannelli e il
// motore della carta lo scarica con `import("./carta")` SOLO quando applichi.
// L'unica cosa che l'editor paga all'apertura è la voce del manifest.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { fabric } from "fabric";

import type { EditorToolPanelProps } from "@/features/editor/plugins/editor-tool-panels";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enCarta } from "@/lib/i18n/en-carta";

// il pezzo del dizionario del pannello si registra qui, dentro il chunk lazy:
// le sue chiavi non pagano l'apertura dell'editor (voce 32, come en-diagram)
registraDizionarioExtra(enCarta);

// le quattro famiglie della prima parte: i tipi come chiavi i18n, il motore
// resta di là (importato a richiesta)
const TIPI = ["quadretti", "puntinata", "righe", "cornell"] as const;
type Tipo = (typeof TIPI)[number];

export function PannelloCarta({ editor, dpiProgetto }: EditorToolPanelProps) {
  const { t } = useI18n();
  const [tipo, setTipo] = useState<Tipo>("quadretti");
  const [passo, setPasso] = useState(5);
  const [messaggio, setMessaggio] = useState("");

  const applica = async () => {
    const tela = editor?.canvas;
    if (!tela) return;
    setMessaggio("");
    // il chunk della carta arriva qui, alla prima applicazione
    const { generaCarta, dlToFabric } = await import("./carta");
    // ⚠️ LA PAGINA CORRENTE non è la tela (la tela è il viewport): è l'oggetto
    // `clip`, l'idioma di connector-links.ts. Le sue dimensioni in pixel, col
    // DPI del documento, diventano i pollici che il motore della carta aspetta.
    const clip = tela.getObjects().find((o) => o.name === "clip");
    const larghezzaPx = ((clip ? (clip.width ?? 0) * (clip.scaleX ?? 1) : 0) || tela.getWidth());
    const altezzaPx = ((clip ? (clip.height ?? 0) * (clip.scaleY ?? 1) : 0) || tela.getHeight());
    const dpi = dpiProgetto && dpiProgetto > 0 ? dpiProgetto : 96;
    const paginaPollici = { w: larghezzaPx / dpi, h: altezzaPx / dpi };
    const disegno = generaCarta(tipo, { paginaPollici, passoMm: passo });
    const oggetti = dlToFabric(disegno.p, disegno.dl);
    const gruppo = new fabric.Group(oggetti, {
      name: "carta-" + tipo,
      // bloccato: la carta è il fondo della pagina, non un oggetto da spostare
      selectable: false,
      evented: false,
      lockMovementX: true,
      lockMovementY: true,
      hoverCursor: "default",
    });
    tela.add(gruppo);
    // ⚠️ Il fondo VERO non è l'indice 0: l'indice 0 è la PAGINA (l'oggetto
    // `clip` — `sendToBack` secco metterebbe la carta SOTTO la pagina, e la
    // pagina la coprirebbe). La carta va subito sopra la pagina, sotto tutto
    // il resto, e allineata al suo angolo: la lista di disegno nasce da (0,0)
    // ma la pagina sta dove sta il clip.
    const oggettiTela = tela.getObjects();
    const indiceClip = clip ? oggettiTela.indexOf(clip) : -1;
    tela.moveTo(gruppo, indiceClip >= 0 ? indiceClip + 1 : 0);
    // i punti del disegno (72/inch) diventano pixel della pagina (dpi/inch):
    // la scala è dpi/72 e scala ANCHE lo spessore dei tratti — è la stampa
    const scala = dpi / 72;
    gruppo.set({ scaleX: scala, scaleY: scala });
    if (clip) {
      const bbox = gruppo.getBoundingRect(true, true);
      gruppo.set({
        left: (gruppo.left ?? 0) + ((clip.left ?? 0) - bbox.left),
        top: (gruppo.top ?? 0) + ((clip.top ?? 0) - bbox.top),
      });
    }
    gruppo.setCoords();
    tela.requestRenderAll();
    setMessaggio(t("carta.applicata"));
  };

  return (
    <div className="space-y-3 p-4" data-testid="carta-pannello">
      <p className="text-sm font-black">{t("carta.titolo")}</p>
      <div>
        <label className="text-xs font-bold" htmlFor="carta-tipo">
          {t("carta.tipo")}
        </label>
        <select
          id="carta-tipo"
          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
          data-testid="carta-tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as Tipo)}
        >
          {TIPI.map((opzione) => (
            <option key={opzione} value={opzione}>
              {t(("carta." + opzione) as TranslationKey)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-bold" htmlFor="carta-passo">
          {t("carta.passo")}
        </label>
        <input
          id="carta-passo"
          type="number"
          min={2}
          max={50}
          step={0.5}
          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
          data-testid="carta-passo"
          value={passo}
          onChange={(e) => setPasso(Math.min(50, Math.max(2, Number(e.target.value) || 5)))}
        />
      </div>
      <button
        type="button"
        className="w-full rounded-xl bg-primary px-3 py-2 text-sm font-black text-primary-foreground"
        data-testid="carta-applica"
        onClick={() => void applica()}
      >
        {t("carta.applica")}
      </button>
      {messaggio ? (
        <p className="text-xs text-muted-foreground" data-testid="carta-messaggio">
          {messaggio}
        </p>
      ) : null}
      <p className="text-xs italic text-muted-foreground">
        {t("carta.fonte")}
      </p>
    </div>
  );
}
