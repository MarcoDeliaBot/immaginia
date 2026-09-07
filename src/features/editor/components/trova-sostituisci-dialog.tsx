"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL DIALOG DI TROVA E SOSTITUISCI (incarico 140).
//
// Si apre col tasto Ctrl+F (use-hotkeys emette l'evento) o dalla voce del menu
// File della navbar — stesso canale della scheda scorciatoie (138).
//
// Le pagine: quella corrente si lavora SUI OGGETTI vivi del canvas (e poi
// editor.save(), UN punto di storia per «Sostituisci tutto»); le altre si
// lavorano sul loro JSON attraverso editor.getPages(), che torna il riferimento
// vivo a pagesRef.current — la mutazione è quella che l'editor poi persiste.
// Limite dichiarato in ricevuta: le sostituzioni sulle pagine NON correnti non
// entrano nella cronologia annulla di quelle pagine (la cache di storia resta
// com'era: un «Annulla» su quella pagina ripristina il testo di prima).
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

import type { Editor } from "@/features/editor/types";
import {
  contaOccorrenze,
  primoConCorrispondenza,
  sostituisciNelTesto,
  testiDalJson,
  type OpzioniRicerca,
} from "@/features/editor/utils/trova-sostituisci";
import { isTextType } from "@/features/editor/utils";
import { useI18n } from "@/lib/i18n";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const EVENTO_TROVA = "immaginia:trova";

export function TrovaSostituisciDialog({ editor }: { editor: Editor | undefined }) {
  const { t } = useI18n();
  const [aperto, setAperto] = useState(false);
  const [trova, setTrova] = useState("");
  const [con, setCon] = useState("");
  const [maiuscole, setMaiuscole] = useState(false);
  const [parolaIntera, setParolaIntera] = useState(false);
  const [messaggio, setMessaggio] = useState("");

  useEffect(() => {
    const apri = () => setAperto(true);
    window.addEventListener(EVENTO_TROVA, apri);
    return () => window.removeEventListener(EVENTO_TROVA, apri);
  }, []);

  const opzioni = (): OpzioniRicerca => ({ testo: trova, maiuscole, parolaIntera });

  const testiVivi = () => {
    const canvas = editor?.canvas;
    if (!canvas) return [];
    const out: { text: string; styles?: unknown }[] = [];
    const passa = (objs: { type?: string; text?: string; styles?: unknown; _objects?: unknown[] }[]) => {
      for (const o of objs) {
        if (isTextType(o.type as string) && typeof o.text === "string") {
          out.push(o as { text: string; styles?: unknown });
        }
        const figli = (o as { _objects?: unknown[] })._objects;
        if (Array.isArray(figli)) passa(figli as Parameters<typeof passa>[0]);
      }
    };
    passa(canvas.getObjects() as Parameters<typeof passa>[0]);
    return out;
  };

  const contaTutteLePagine = (): number => {
    let n = testiVivi().reduce((s, o) => s + contaOccorrenze(o.text, trova, opzioni()), 0);
    const attiva = editor?.getActivePageId?.();
    for (const p of editor?.getPages() ?? []) {
      if (p.id === attiva) continue;
      const letti = testiDalJson(p.json);
      if (!letti) continue;
      for (const nodo of letti.nodi) n += contaOccorrenze(nodo.text, trova, opzioni());
    }
    return n;
  };

  const onTrova = () => {
    const canvas = editor?.canvas;
    if (!canvas || !trova) return;
    const colpito = primoConCorrispondenza(testiVivi(), opzioni());
    if (colpito) {
      canvas.setActiveObject(colpito.oggetto as never);
      canvas.requestRenderAll();
      setMessaggio("");
      return;
    }
    const nelleAltre = contaTutteLePagine();
    setMessaggio(nelleAltre > 0 ? t("trova.risultato", { n: 0, m: 0 }) : t("trova.nessuna"));
  };

  const onSostituisci = () => {
    const canvas = editor?.canvas;
    if (!canvas || !trova) return;
    const colpito = primoConCorrispondenza(testiVivi(), opzioni());
    if (!colpito) {
      setMessaggio(t("trova.nessuna"));
      return;
    }
    const n = sostituisciNelTesto(colpito.oggetto, trova, con, opzioni());
    (colpito.oggetto as { set?: (k: string, v: unknown) => void; initDimensions?: () => void })
      .initDimensions?.();
    canvas.requestRenderAll();
    editor?.save();
    setMessaggio(t("trova.risultato", { n, m: 1 }));
  };

  const onSostituisciTutto = () => {
    const canvas = editor?.canvas;
    if (!canvas || !trova) return;
    let n = 0;
    let pagine = 0;
    for (const o of testiVivi()) {
      const fatti = sostituisciNelTesto(o, trova, con, opzioni());
      if (fatti > 0) {
        n += fatti;
        (o as { initDimensions?: () => void }).initDimensions?.();
        pagine += 1;
      }
    }
    // UN solo save per «Sostituisci tutto» = un solo punto di storia
    if (n > 0) editor?.save();
    const attiva = editor?.getActivePageId?.();
    for (const p of editor?.getPages() ?? []) {
      if (p.id === attiva || !p.json) continue;
      const letti = testiDalJson(p.json);
      if (!letti) continue;
      let fattiQui = 0;
      for (const nodo of letti.nodi) fattiQui += sostituisciNelTesto(nodo, trova, con, opzioni());
      if (fattiQui > 0) {
        n += fattiQui;
        pagine += 1;
        p.json = JSON.stringify(letti.documento);
      }
    }
    setMessaggio(n > 0 ? t("trova.risultato", { n, m: pagine }) : t("trova.nessuna"));
  };

  const campo =
    "w-full h-9 rounded-lg border bg-card px-2.5 text-[14px] outline-none focus:border-primary/60";

  return (
    <Dialog open={aperto} onOpenChange={setAperto}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle data-testid="trova-titolo">{t("trova.apri")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2.5">
          <input
            className={campo}
            placeholder={t("trova.trova")}
            aria-label={t("trova.trova")}
            data-testid="trova-campo"
            value={trova}
            onChange={(e) => setTrova(e.target.value)}
          />
          <input
            className={campo}
            placeholder={t("trova.sostituisciCon")}
            aria-label={t("trova.sostituisciCon")}
            data-testid="sostituisci-campo"
            value={con}
            onChange={(e) => setCon(e.target.value)}
          />
          <div className="flex gap-4 text-[13px] text-muted-foreground">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={maiuscole} onChange={(e) => setMaiuscole(e.target.checked)} />
              {t("trova.maiuscole")}
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={parolaIntera} onChange={(e) => setParolaIntera(e.target.checked)} />
              {t("trova.parolaIntera")}
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" data-testid="trova-btn" onClick={onTrova}
              className="h-9 flex-1 rounded-lg border bg-card text-[13px] font-medium hover:border-primary/50">
              {t("trova.bottoneTrova")}
            </button>
            <button type="button" data-testid="sostituisci-btn" onClick={onSostituisci} disabled={!trova}
              className="h-9 flex-1 rounded-lg border bg-card text-[13px] font-medium hover:border-primary/50 disabled:opacity-50">
              {t("trova.bottoneSostituisci")}
            </button>
            <button type="button" data-testid="sostituisci-tutto-btn" onClick={onSostituisciTutto} disabled={!trova}
              className="h-9 flex-1 rounded-lg bg-primary text-primary-foreground text-[13px] font-medium disabled:opacity-50">
              {t("trova.bottoneTutto")}
            </button>
          </div>
          {messaggio && <p className="text-[13px] text-muted-foreground" role="status">{messaggio}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default TrovaSostituisciDialog;
