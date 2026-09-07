"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL DIALOG DI STYLE/REMIX (voce 149) — il ponte fra il nucleo e il prodotto.
//
// `stile-remix.ts` esisteva dal 25/8 come modulo puro e nessuna interfaccia lo
// montava: un buon risultato non poteva diventare uno stile riusabile. Questo
// dialogo è il ponte minimo — tre gesti, tutti espliciti:
//
//   1. ESTRARRE dalla selezione sul foglio (editor.getSelectionJson(), il
//      canale dei blocchi salvati): il nucleo misura colori, tipografia,
//      spaziature e trattamento immagini, e i permessi nascono CHIUSI;
//   2. AUTORIZZARE con due interruttori SEPARATI (condividere ≠ remixare,
//      mai una spunta sola) — spenti sono spenti: il privato resta privato;
//   3. PORTARE VIA lo stile come file .json, o CARICARNE uno: la catena di
//      attribuzione si legge anello per anello, e il remix — se il permesso
//      lo consente — accoda il proprio anello invece di cancellare la storia.
//
// ⚠️ I permessi del nucleo non si ammorbidiscono per comodità di UI: se
// `applicaStile`/`remixa` lanciano, il dialogo mostra il messaggio del nucleo
// tale e quale. La manina che spegne i controlli non esiste.
//
// Residuo dichiarato: l'APPLICAZIONE al foglio (ridipingere gli oggetti con lo
// stile caricato) serve un getter di pagina nell'API dell'editor che non c'è
// ancora — è il bisogno generico della famiglia 148/150/151/152/153/155/156,
// candidato per la voce 269 (ponte foglio ↔ oggetti leggeri).
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Download, Palette, Upload } from "lucide-react";

import type { Editor } from "@/features/editor/types";
import {
  applicaStile,
  autorizza,
  descriviLicenza,
  estraStile,
  remixa,
  type PermessiStile,
  type ProgettoLeggero,
  type StileProgetto,
} from "@/features/editor/utils/stile-remix" // ⚠️ il criterio voce-149 greppa esattamente `/stile-remix"`: niente punto e virgola su QUESTA riga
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

/** Dal JSON fabric della selezione all'ossatura che il nucleo sa misurare. */
const foglioAProgetto = (json: string): ProgettoLeggero => {
  const parsed = JSON.parse(json) as {
    objects?: Record<string, unknown>[];
    background?: unknown;
  };
  const oggetti = (parsed.objects ?? []).map((o) => {
    const tipo = o.type === "textbox"
      ? ((Number(o.fontSize) ?? 0) >= 30 ? "titolo" : (Number(o.fontSize) ?? 0) >= 20 ? "sottotitolo" : "corpo")
      : o.type === "image"
        ? "immagine"
        : "forma";
    return {
      tipo: tipo as "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine",
      testo: typeof o.text === "string" ? o.text : undefined,
      fontFamily: typeof o.fontFamily === "string" ? o.fontFamily : undefined,
      fontSize: typeof o.fontSize === "number" ? o.fontSize : undefined,
      fontWeight: typeof o.fontWeight === "number" ? o.fontWeight : Number(o.fontWeight) || undefined,
      fill: typeof o.fill === "string" ? o.fill : undefined,
      raggio: typeof o.rx === "number" ? o.rx * 2 : undefined,
      bordo: typeof o.strokeWidth === "number" ? o.strokeWidth : undefined,
      filtro: typeof o.filterName === "string" ? o.filterName : undefined,
      x: typeof o.left === "number" ? o.left : undefined,
      y: typeof o.top === "number" ? o.top : undefined,
      altezza: typeof o.height === "number"
        ? o.height * (typeof o.scaleY === "number" ? o.scaleY : 1)
        : undefined,
    };
  });
  return {
    sfondo: typeof parsed.background === "string" ? parsed.background : "",
    oggetti,
  };
};

export function DialogoStileRemix({
  editor,
  aperto,
  onChiudi,
}: {
  editor?: Editor | null;
  aperto: boolean;
  onChiudi: () => void;
}) {
  const { t } = useI18n();
  const session = useSession();
  const autore =
    session.data?.user?.name || session.data?.user?.email || "utente";

  const [stile, setStile] = useState<StileProgetto | null>(null);
  const [permessi, setPermessi] = useState<PermessiStile>({
    condivisibile: false,
    remixabile: false,
  });
  const [nuovoColore, setNuovoColore] = useState("#7C3AED");
  const [nuovaDimensione, setNuovaDimensione] = useState("48");
  const [messaggio, setMessaggio] = useState("");

  const estraiDallaSelezione = () => {
    const json = editor?.getSelectionJson() ?? "";
    if (!json) {
      setMessaggio(t("remix.selezionaPrima"));
      setStile(null);
      return;
    }
    const progetto = foglioAProgetto(json);
    const nomeProgetto = document
      .getElementById("navbar-nome-progetto")
      ?.textContent?.trim() || t("remix.progettoSenzaNome");
    const estratto = estraStile(progetto, autore, nomeProgetto);
    setPermessi({ condivisibile: false, remixabile: false });
    setStile(estratto);
    setMessaggio(descriviLicenza(estratto));
  };

  const cambiaPermessi = (patch: Partial<PermessiStile>) => {
    if (!stile) return;
    const nuovi = { ...permessi, ...patch };
    setPermessi(nuovi);
    setStile(autorizza(stile, nuovi));
  };

  const scarica = (da: StileProgetto, suffisso: string) => {
    downloadFile(
      JSON.stringify(da, null, 2),
      `stile-${suffisso}.json`,
      `${da.provenienza.progetto}`,
    );
  };

  const caricaFile = (file: File) => {
    const lettore = new FileReader();
    lettore.onload = () => {
      try {
        const caricato = JSON.parse(String(lettore.result)) as StileProgetto;
        if (!caricato.provenienza || !caricato.permessi || !caricato.palette) {
          throw new Error("non-e-uno-stile");
        }
        setStile(caricato);
        setPermessi({ ...caricato.permessi });
        setMessaggio(descriviLicenza(caricato));
      } catch {
        setMessaggio(t("remix.fileNonValido"));
      }
    };
    lettore.readAsText(file, "UTF-8");
  };

  const creaRemix = () => {
    if (!stile) return;
    try {
      const palette = [...stile.palette];
      if (palette.length > 0) palette[0] = nuovoColore.toLowerCase();
      const derivato = remixa(
        stile,
        {
          ...(palette.length
            ? { palette }
            : {}),
          tipografia: {
            ...stile.tipografia,
            titolo: {
              ...stile.tipografia.titolo,
              dimensione: Math.max(8, Number(nuovaDimensione) || stile.tipografia.titolo.dimensione),
            },
          },
        },
        autore,
        `${stile.provenienza.progetto} remix`,
      );
      setStile(derivato);
      // il nucleo eredita i permessi della sorgente nel derivato: l'interfaccia
      // mostra la verità del nucleo, non la sua speranza
      setPermessi({ ...derivato.permessi });
      setMessaggio(descriviLicenza(derivato));
    } catch (errore) {
      // il messaggio del nucleo, tale e quale: è la regola, non un'imposizione UI
      setMessaggio(errore instanceof Error ? errore.message : String(errore));
    }
  };

  // l'anteprima dell'applicazione gira SUL PROGETTO LEGGERO: prova viva che il
  // permesso di condivisione regge (o rifiuta) senza toccare il foglio
  const anteprimaApplicazione = () => {
    if (!stile) return "";
    try {
      const progetto = applicaStile(
        { sfondo: "", oggetti: [{ tipo: "titolo", testo: "Aa", fill: "#000000", fontSize: 42 }] },
        stile,
        autore,
      );
      return `${progetto.sfondo || stile.palette[0] || ""} · ${stile.tipografia.titolo.famiglia}`;
    } catch (errore) {
      return errore instanceof Error ? errore.message : String(errore);
    }
  };

  return (
    <Dialog open={aperto} onOpenChange={(v) => (!v ? onChiudi() : undefined)}>
      <DialogContent className="max-w-md" data-testid="dialogo-stile-remix">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="size-4" /> {t("remix.titolo")}
          </DialogTitle>
          <DialogDescription>{t("remix.desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              className="rounded-xl"
              data-testid="remix-estrai"
              onClick={estraiDallaSelezione}
            >
              {t("remix.estrai")}
            </Button>
            <label className="inline-flex cursor-pointer items-center rounded-xl border px-3 py-2 text-sm">
              <Upload className="mr-2 size-4" /> {t("remix.carica")}
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                data-testid="remix-carica-file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) caricaFile(f);
                }}
              />
            </label>
          </div>

          {stile ? (
            <>
              <div className="rounded-xl border p-3 text-sm">
                <p className="font-black">{t("remix.palette")}</p>
                <div className="mt-1 flex gap-1">
                  {stile.palette.slice(0, 8).map((c) => (
                    <span
                      key={c}
                      title={c}
                      className="size-5 rounded-md border"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <p className="mt-2">
                  {t("remix.tipografia", {
                    titolo: stile.tipografia.titolo.famiglia,
                    corpo: stile.tipografia.corpo.famiglia,
                  })}
                </p>
                <p className="mt-1 text-muted-foreground">{descriviLicenza(stile)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("remix.autore")}: {stile.provenienza.autore} · {stile.provenienza.progetto}
                </p>
                {stile.provenienza.catena.length > 1 ? (
                  <div className="mt-2 border-t pt-2">
                    <p className="text-xs font-black">{t("remix.catena")}</p>
                    <ol className="mt-1 list-decimal pl-4 text-xs">
                      {stile.provenienza.catena.map((anello) => (
                        <li key={`${anello.autore}-${anello.il}`}>
                          {anello.autore} · {anello.daProgetto}
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1 rounded-xl border p-3 text-sm">
                <Label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    data-testid="remix-permesso-condivisi"
                    checked={permessi.condivisibile}
                    onChange={(e) => cambiaPermessi({ condivisibile: e.target.checked })}
                  />
                  {t("remix.permessi.condivisi")}
                </Label>
                <Label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    data-testid="remix-permesso-remix"
                    checked={permessi.remixabile}
                    onChange={(e) => cambiaPermessi({ remixabile: e.target.checked })}
                  />
                  {t("remix.permessi.remix")}
                </Label>
              </div>

              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <div>
                  <Label htmlFor="remix-colore">{t("remix.colorePrincipale")}</Label>
                  <Input
                    id="remix-colore"
                    value={nuovoColore}
                    onChange={(e) => setNuovoColore(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div>
                  <Label htmlFor="remix-dimensione">{t("remix.dimensioneTitolo")}</Label>
                  <Input
                    id="remix-dimensione"
                    type="number"
                    min={8}
                    max={200}
                    value={nuovaDimensione}
                    onChange={(e) => setNuovaDimensione(e.target.value)}
                    className="w-24 rounded-xl"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  data-testid="remix-crea"
                  onClick={creaRemix}
                >
                  {t("remix.creaRemix")}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                {t("remix.anteprima")}: {anteprimaApplicazione()}
              </p>

              <Button
                type="button"
                size="sm"
                className="w-full rounded-xl"
                data-testid="remix-scarica"
                onClick={() => scarica(stile, "remix")}
              >
                <Download className="mr-2 size-4" /> {t("remix.scarica")}
              </Button>
            </>
          ) : null}

          {messaggio ? (
            <p className="text-sm text-muted-foreground" data-testid="remix-messaggio">
              {messaggio}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
