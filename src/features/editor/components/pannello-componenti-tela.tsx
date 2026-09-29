"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 155 — COMPONENTI RIUSABILI E GUIDE D'AGGANCIO: LA SUPERFICIE.
//
// Il nucleo è `utils/griglie-guide.ts` — da non confondere col motore
// quasi omonimo della voce 138 (griglia/snap vecchio), che qui non si tocca.
// Tre gesti:
//
//   1. COMPONENTE dalla selezione: `getSelectionJson` → pezzi relativi
//      all'ancora (min left/min top) → `creaComponente`. Il registro dei
//      componenti vive NEL PANNELLO e si porta via come file .json
//      (scarica/carica): niente backend, niente storage del disegno.
//   2. ISTANZA: ogni istanza è un'ancora (x,y) + override di testo per pezzo.
//      `risolvi` restituisce i pezzi della definizione CORRENTE con gli
//      override di chi ha personalizzato — e sul foglio entrano come oggetti
//      veri tramite `loadJson` (aggiunti alla pagina attiva).
//   3. SOPRAVVIVENZA: aggiornare il componente (versione+1) cambia tutte le
//      istanze, ma l'override di chi ha personalizzato resta SUO. La prova
//      `tests/componenti-strutturali-318.test.ts` lo dimostra in fila.
//
// Le guide di margine (guideMargine) si vedono come valori e servono allo
// snap della selezione: `agganciaOggetto` porta il bordo più vicino sulla
// guida, una direzione per verso.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Component, Ruler } from "lucide-react";

import type { Editor } from "@/features/editor/types";
import { useRef } from "react";
import {
  aggiornaComponente,
  agganciaOggetto,
  creaComponente,
  grigliaColonne,
  grigliaRighe,
  guideMargine,
  guideStrutturali,
  istanzia,
  risolvi,
  type Componente,
  type Guida,
  type IstanzaComponente,
  type PezzoComponente,
} from "@/features/editor/utils/griglie-guide";
import { downloadFile } from "@/features/editor/utils";
import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface IstanzaConNome {
  readonly chiave: string;
  readonly nome: string;
  readonly istanza: IstanzaComponente;
}

const tipoDi = (o: Record<string, unknown>): PezzoComponente["tipo"] => {
  if (o.type === "textbox") {
    const fs = Number(o.fontSize) || 0;
    return fs >= 30 ? "titolo" : fs >= 20 ? "sottotitolo" : "corpo";
  }
  if (o.type === "image") return "immagine";
  return "forma";
};

/** La selezione (JSON fabric) diventa definizione relativa all'ancora.
 *
 *  LETTERA (voce 155): `getSelectionJson` restituisce un ELENCO nudo
 *  (`JSON.stringify` di un array di oggetti fabric), non un oggetto con
 *  `objects` — prima questa funzione leggeva solo `parsed.objects` e la
 *  selezione diventava SEMPRE zero pezzi («Componente creato: 0 pezzi»).
 *  Ora accetta entrambe le forme: l'elenco nudo (la forma vera di oggi) e
 *  `{ objects: [...] }` (robustezza su dati storici). Esportata per la prova.
 */
export const selezioneAPezzi = (json: string): readonly PezzoComponente[] => {
  const parsed = JSON.parse(json || "[]") as
    | Record<string, unknown>[]
    | { objects?: Record<string, unknown>[] };
  const oggetti = Array.isArray(parsed) ? parsed : (parsed.objects ?? []);
  const ax = Math.min(...oggetti.map((o) => Number(o.left) || 0));
  const ay = Math.min(...oggetti.map((o) => Number(o.top) || 0));
  return oggetti.map((o, i) => ({
    id: (typeof o.objectId === "string" && o.objectId) || `pezzo-${i}`,
    tipo: tipoDi(o),
    dx: Math.round((Number(o.left) || 0) - ax),
    dy: Math.round((Number(o.top) || 0) - ay),
    larghezza: Math.round(Number(o.width) || 0),
    altezza: Math.round(Number(o.height) || 0),
    testo: typeof o.text === "string" ? o.text : undefined,
    dimensioneFont: typeof o.fontSize === "number" ? Math.round(o.fontSize) : undefined,
  }));
};

export function PannelloComponentiTela({
  editor,
  aperto,
  onChiudi,
}: {
  editor?: Editor | null;
  aperto: boolean;
  onChiudi: () => void;
}) {
  const { t } = useI18n();
  const [componenti, setComponenti] = useState<readonly Componente[]>([]);
  const [istanze, setIstanze] = useState<readonly IstanzaConNome[]>([]);
  const [nome, setNome] = useState("");
  const [messaggio, setMessaggio] = useState("");

  const creaDallaSelezione = () => {
    const json = editor?.getSelectionJson() ?? "";
    if (!json) {
      setMessaggio(t("componenti.selezionaPrima"));
      return;
    }
    if (!nome.trim()) {
      setMessaggio(t("componenti.nomeMancante"));
      return;
    }
    const componente = creaComponente(nome.trim(), selezioneAPezzi(json));
    setComponenti((vecchi) => [...vecchi.filter((c) => c.id !== componente.id), componente]);
    setMessaggio(t("componenti.creato", { n: String(componente.definizione.length) }));
  };

  const istanziaSulFoglio = (componente: Componente, istanza: IstanzaComponente, nomeIstanza: string) => {
    const risolta = risolvi(istanza, componente);
    const pagine = editor?.getPages?.() ?? [];
    const attiva = editor?.getActivePageId?.();
    const pagina = pagine.find((p) => p.id === attiva);
    const parsed = JSON.parse(pagina?.json || "{}") as {
      objects?: Record<string, unknown>[];
      background?: unknown;
    };
    const nuovi = risolta.oggetti.map((p) => ({
      type: "textbox",
      left: p.x,
      top: p.y,
      width: p.larghezza,
      height: p.altezza,
      text: p.testo ?? "",
      fontSize: p.dimensioneFont ?? 24,
      fill: "#111827",
      name: `istanza-${componente.id}-${p.id}`,
    }));
    editor?.loadJson(JSON.stringify({ ...parsed, objects: [...(parsed.objects ?? []), ...nuovi] }));
    setMessaggio(t("componenti.istanzaApplicata", { n: nomeIstanza, v: String(risolta.versione) }));
  };

  const aggiungiIstanza = (componente: Componente) => {
    const chiave = `${componente.id}-${istanze.length + 1}`;
    const nomeIstanza = `${componente.nome} #${istanze.length + 1}`;
    const istanza = istanzia(componente, 140 + istanze.length * 40, 140 + istanze.length * 30);
    setIstanze((vecchie) => [...vecchie, { chiave, nome: nomeIstanza, istanza }]);
    istanziaSulFoglio(componente, istanza, nomeIstanza);
  };

  const cambiaOverride = (chiave: string, componente: Componente, pezzoId: string, testo: string) => {
    setIstanze((vecchie) =>
      vecchie.map((i) => {
        if (i.chiave !== chiave) return i;
        const override = { ...(i.istanza.overrideTesto ?? {}), [pezzoId]: testo };
        return { ...i, istanza: { ...i.istanza, overrideTesto: override } };
      }),
    );
    setMessaggio("");
  };

  const aggiornaDefinizione = (componente: Componente) => {
    const json = editor?.getSelectionJson() ?? "";
    if (!json) {
      setMessaggio(t("componenti.selezionaPrima"));
      return;
    }
    const aggiornato = aggiornaComponente(componente, selezioneAPezzi(json));
    setComponenti((vecchi) => vecchi.map((c) => (c.id === aggiornato.id ? aggiornato : c)));
    setMessaggio(t("componenti.aggiornato", { v: String(aggiornato.versione) }));
  };

  const scaricaComponenti = () => {
    downloadFile(JSON.stringify(componenti, null, 2), "componenti.json", "componenti-tela");
  };

  const caricaComponenti = (file: File) => {
    const lettore = new FileReader();
    lettore.onload = () => {
      try {
        const lista = JSON.parse(String(lettore.result)) as Componente[];
        if (!Array.isArray(lista) || lista.some((c) => !c.id || !c.definizione)) throw new Error("ko");
        setComponenti(lista);
        setMessaggio(t("componenti.caricati", { n: String(lista.length) }));
      } catch {
        setMessaggio(t("componenti.fileNonValido"));
      }
    };
    lettore.readAsText(file, "UTF-8");
  };

  // VOCE 155 (tranche 2, incarico 210): il formato è quello del FOGLIO VERO
  // (getWorkspace), non il 1920×1080 fisso di prima.
  const ws = editor?.getWorkspace();
  const larghezzaFoglio = Math.round((ws?.getScaledWidth?.() as number) ?? 1920);
  const altezzaFoglio = Math.round((ws?.getScaledHeight?.() as number) ?? 1080);
  const guide = guideMargine({ larghezza: larghezzaFoglio, altezza: altezzaFoglio });
  const colonne = grigliaColonne({ larghezza: larghezzaFoglio, altezza: altezzaFoglio }, 12);
  // 355/283: il preset «righe» — la metà orfana che non aveva ancora un
  // comando. 4 file orizzontali come nell'esempio canone delle prove 155.
  const righe = grigliaRighe({ larghezza: larghezzaFoglio, altezza: altezzaFoglio }, 4);
  // le guide STRUTTURALI: margini + colonne senza doppioni — sono quelle che
  // il pulsante posa sul foglio e a cui la selezione si aggancia.
  const strutturali = guideStrutturali({ larghezza: larghezzaFoglio, altezza: altezzaFoglio }, 12);
  const primaGuida = guide[0];
  const ultimaColonna = colonne[colonne.length - 1];

  const agganciaSelezione = () => {
    const json = editor?.getSelectionJson() ?? "";
    if (!json) {
      setMessaggio(t("componenti.selezionaPrima"));
      return;
    }
    const parsed = JSON.parse(json) as { objects?: Record<string, unknown>[] };
    const tutti = strutturali;
    const oggetti = (parsed.objects ?? []).map((o) => {
      const agganciato = agganciaOggetto(
        {
          x: Number(o.left) || 0,
          y: Number(o.top) || 0,
          larghezza: (Number(o.width) || 0) * (Number(o.scaleX) || 1),
          altezza: (Number(o.height) || 0) * (Number(o.scaleY) || 1),
        },
        tutti,
        8,
      );
      return { ...o, left: agganciato.x, top: agganciato.y };
    });
    editor?.loadJson(
      JSON.stringify({
        objects: oggetti,
        ...(typeof (parsed as { background?: unknown }).background === "string"
          ? { background: (parsed as { background: unknown }).background }
          : {}),
      }),
    );
    setMessaggio(`${t("componenti.aggancia")} · ${larghezzaFoglio}×${altezzaFoglio} · ${primaGuida?.posizione}/${ultimaColonna?.posizione ?? 0}`);
  };

  // ── VOCE 155 (tranche 2, incarico 210): le guide della 155 SCENDONO sul
  // foglio come guide del motore (name "guide"): si vedono, attirano e non
  // esportano. Le linee restano nel ref: il secondo clic toglie SOLO quelle,
  // senza clearGuides (che taglierebbe anche le guide manuali). ──
  const guideLineeRef = useRef<fabric.Line[]>([]);
  const [guideSulFoglio, setGuideSulFoglio] = useState(false);
  const guidaSulFoglio = () => {
    if (!editor) return;
    if (guideSulFoglio) {
      if (guideLineeRef.current.length) {
        editor.canvas.remove(...guideLineeRef.current);
        editor.canvas.requestRenderAll();
      }
      guideLineeRef.current = [];
      setGuideSulFoglio(false);
      return;
    }
    const ws = editor.getWorkspace();
    if (!ws) return;
    const left = ws.left ?? 0;
    const top = ws.top ?? 0;
    for (const g of strutturali) {
      const linea = editor.addGuide(
        g.orientamento === "verticale" ? "v" : "h",
        (g.orientamento === "verticale" ? left : top) + g.posizione,
      );
      if (linea) guideLineeRef.current.push(linea);
    }
    setGuideSulFoglio(true);
  };

  // ── 355/283: i TRE PRESET STRUTTURALI — «margini», «12 colonne», «righe».
  // Le posizioni le calcolano le funzioni di griglie-guide (la metà orfana),
  // ma la linea che nasce la fa il motore vecchio: `addGuide` restituisce una
  // Line name:"guide" qualunque — lo snap, l'export e il PDF non sanno chi
  // l'ha posata, e vale una sola legge. Ogni preset ricorda SOLO le sue
  // linee: il secondo clic toglie solo quelle, gli altri gruppi e le guide
  // a mano restano dove sono (mai clearGuides qui). ──
  const presetLineeRef = useRef<Record<string, fabric.Line[]>>({});
  const [presetAttivi, setPresetAttivi] = useState<readonly string[]>([]);
  const commutaPreset = (chiave: string, gruppo: readonly Guida[]) => {
    if (!editor) return;
    if (presetAttivi.includes(chiave)) {
      const linee = presetLineeRef.current[chiave] ?? [];
      if (linee.length) {
        editor.canvas.remove(...linee);
        editor.canvas.requestRenderAll();
      }
      delete presetLineeRef.current[chiave];
      setPresetAttivi((v) => v.filter((k) => k !== chiave));
      return;
    }
    const foglio = editor.getWorkspace();
    if (!foglio) return;
    const sx = foglio.left ?? 0;
    const sy = foglio.top ?? 0;
    const linee = gruppo
      .map((g) =>
        editor.addGuide(
          g.orientamento === "verticale" ? "v" : "h",
          (g.orientamento === "verticale" ? sx : sy) + g.posizione,
        ),
      )
      .filter((l): l is fabric.Line => Boolean(l));
    presetLineeRef.current[chiave] = linee;
    setPresetAttivi((v) => (v.includes(chiave) ? v : [...v, chiave]));
    setMessaggio(`${chiave} · ${linee.length} ${t("componenti.presetNumGuide")}`);
  };

  return (
    <Dialog open={aperto} onOpenChange={(v) => (!v ? onChiudi() : undefined)}>
    <DialogContent className="max-w-md" data-testid="pannello-componenti-tela">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <Component className="size-4" /> {t("componenti.titolo")}
      </DialogTitle>
      <DialogDescription>{t("componenti.desc")}</DialogDescription>
    </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="componenti-nome">{t("componenti.nome")}</Label>
        <div className="flex gap-2">
          <Input
            id="componenti-nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="rounded-xl"
            placeholder={t("componenti.nomePlaceholder")}
          />
          <Button
            type="button"
            size="sm"
            className="rounded-xl"
            data-testid="componenti-crea"
            onClick={creaDallaSelezione}
          >
            {t("componenti.crea")}
          </Button>
        </div>
      </div>

      {componenti.map((c) => (
        <div key={c.id} className="rounded-xl border p-3 text-sm">
          <p className="flex items-center justify-between font-black">
            <span>{c.nome}</span>
            <span className="text-xs text-muted-foreground">v{c.versione}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {t("componenti.pezzi")}: {c.definizione.length}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              data-testid={`componenti-istanzia-${c.id}`}
              onClick={() => aggiungiIstanza(c)}
            >
              {t("componenti.istanzia")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => aggiornaDefinizione(c)}
            >
              {t("componenti.aggiorna")}
            </Button>
          </div>
          {istanze
            .filter((i) => i.istanza.componenteId === c.id)
            .map((i) => (
              <div key={i.chiave} className="mt-2 space-y-1 border-t pt-2">
                <p className="text-xs font-bold">{i.nome}</p>
                {c.definizione
                  .filter((p) => p.testo !== undefined)
                  .map((p) => (
                    <div key={p.id} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 truncate text-xs text-muted-foreground">{p.id}</span>
                      <Input
                        className="h-8 rounded-lg text-xs"
                        value={i.istanza.overrideTesto?.[p.id] ?? p.testo ?? ""}
                        onChange={(e) => cambiaOverride(i.chiave, c, p.id, e.target.value)}
                      />
                    </div>
                  ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => istanziaSulFoglio(c, i.istanza, i.nome)}
                >
                  {t("componenti.risolve")}
                </Button>
              </div>
            ))}
        </div>
      ))}

      {componenti.length > 0 ? (
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={scaricaComponenti}>
            {t("componenti.scarica")}
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-xl border px-3 py-2 text-sm">
            <Ruler className="mr-2 size-4" /> {t("componenti.carica")}
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) caricaComponenti(f);
              }}
            />
          </label>
        </div>
      ) : null}

      <div className="rounded-xl border p-3 text-xs text-muted-foreground">
        <p className="font-black text-foreground">{t("componenti.guide")}</p>
        <p>
          {larghezzaFoglio}×{altezzaFoglio} · {t("componenti.guideMargine")}: {primaGuida?.posizione} ·{" "}
          {t("componenti.guideColonne")}: {colonne.length / 2} × 2
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-2 rounded-xl"
          data-testid="componenti-guide-foglio"
          onClick={guidaSulFoglio}
        >
          {guideSulFoglio
            ? t("componenti.guideFoglioTogli")
            : t("componenti.guideFoglio")}
        </Button>
        {/* 355/283: i tre preset strutturali, uno a comando e uno a spegnimento */}
        <div className="mt-2 flex flex-wrap gap-2" data-testid="componenti-preset">
          {(
            [
              ["margini", guide, t("componenti.guideMargine")],
              ["colonne", colonne, t("componenti.presetColonne12")],
              ["righe", righe, t("componenti.presetRighe")],
            ] as const
          ).map(([chiave, gruppo, etichetta]) => (
            <Button
              key={chiave}
              type="button"
              size="sm"
              variant={presetAttivi.includes(chiave) ? "default" : "outline"}
              className="rounded-xl"
              aria-pressed={presetAttivi.includes(chiave)}
              data-testid={`componenti-preset-${chiave}`}
              onClick={() => commutaPreset(chiave, gruppo)}
            >
              {etichetta}
            </Button>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-2 rounded-xl"
          data-testid="componenti-aggancia"
          onClick={agganciaSelezione}
        >
          {t("componenti.aggancia")}
        </Button>
      </div>

      {messaggio ? (
        <p className="text-xs text-muted-foreground" data-testid="componenti-messaggio">
          {messaggio}
        </p>
      ) : null}
    </DialogContent>
    </Dialog>
  );
}
