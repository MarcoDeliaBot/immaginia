"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ANALISI DELLE CONDIVISIONI (voce 249) — visite totali e uniche per link
// corto, esportazione CSV, stato vuoto onesto.
//
// Privacy: i visitatori sono anonimi (cookie tecnico UUID, nessuna identità).
// L'API è cancellata Pro lato server: qui il rifiuto si dice, non si nasconde.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { Download, Loader } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Riga {
  code: string;
  target: string;
  clicks: number;
  uniche: number;
  createdAt: string;
}

export const AnalisiCondivisioniClient = () => {
  const [righe, setRighe] = useState<Riga[] | null>(null);
  const [soloPro, setSoloPro] = useState(false);
  const [errore, setErrore] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await fetch("/api/short-links");
        if (r.status === 403) {
          if (vivo) setSoloPro(true);
          return;
        }
        if (!r.ok) {
          if (vivo) setErrore(true);
          return;
        }
        const json = (await r.json()) as { data?: Riga[] };
        if (vivo) setRighe(json.data ?? []);
      } catch {
        if (vivo) setErrore(true);
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  if (soloPro) {
    return (
      <div className="mx-auto max-w-2xl p-10 text-center" data-testid="analisi-solo-pro">
        <h1 className="text-forte font-semibold text-foreground">
          Analisi delle condivisioni
        </h1>
        <p className="mt-2 text-min text-muted-foreground">
          La pagina è disponibile per gli utenti Pro.
        </p>
      </div>
    );
  }

  if (errore) {
    return (
      <div className="p-10 text-center text-min text-muted-foreground" data-testid="analisi-errore">
        L&apos;analisi non è raggiungibile in questo momento: riprova.
      </div>
    );
  }

  if (righe === null) {
    return (
      <div className="p-10 text-center" data-testid="analisi-caricamento">
        <Loader className="mx-auto size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const totaleClic = righe.reduce((somma, r) => somma + r.clicks, 0);
  const totaleUniche = righe.reduce((somma, r) => somma + r.uniche, 0);
  // ── VOCE 270: LINK E DESTINAZIONE CLICCABILI ── la tabella mostrava percorsi
  // nudi (`/s/dvUuMRhr`) che nessuno poteva aprire: le due celle diventano
  // anchor con l'URL assoluto, così un clic apre davvero la pagina condivisa.
  // L'origine è quella della pagina: il link corto vale sul dominio che la
  // sta guardando, ed è lo stesso che il server risponde nel campo `url`.
  const origine = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="mx-auto max-w-4xl p-6" data-testid="analisi-condivisioni">
      <h1 className="text-sotto font-semibold text-foreground">
        Analisi delle condivisioni
      </h1>
      <p className="mt-1 text-min text-muted-foreground">
        Le visite dei tuoi link corti: totali e uniche (un visitatore per
        giorno). Nessuna identità, solo conteggi.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-riposo">
          <p className="text-min text-muted-foreground">Visite totali</p>
          <p className="text-forte font-semibold text-foreground" data-testid="analisi-totali">
            {totaleClic}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-riposo">
          <p className="text-min text-muted-foreground">Visite uniche</p>
          <p className="text-forte font-semibold text-foreground" data-testid="analisi-uniche">
            {totaleUniche}
          </p>
        </div>
      </div>

      {righe.length === 0 ? (
        <div
          className="mt-4 rounded-2xl border border-dashed border-border p-8 text-center"
          data-testid="analisi-vuota"
        >
          <p className="text-min font-medium text-foreground">
            Nessun link condiviso ancora.
          </p>
          <p className="mt-1 text-min text-muted-foreground">
            Condividi un progetto dall&apos;editor: i clic dei tuoi link compaiono qui.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
            <table className="w-full text-left text-min" data-testid="analisi-tabella">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Link</th>
                  <th className="px-3 py-2 font-medium">Destinazione</th>
                  <th className="px-3 py-2 text-right font-medium">Clic</th>
                  <th className="px-3 py-2 text-right font-medium">Uniche</th>
                </tr>
              </thead>
              <tbody>
                {righe.map((r) => (
                  <tr key={r.code} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 font-medium">
                      <a
                        href={`${origine}/s/${r.code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`analisi-link-${r.code}`}
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {origine}/s/{r.code}
                      </a>
                    </td>
                    <td className="max-w-[16rem] truncate px-3 py-2 text-muted-foreground">
                      <a
                        href={`${origine}${r.target}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`analisi-dest-${r.code}`}
                        className="underline-offset-2 hover:text-foreground hover:underline"
                      >
                        {origine}{r.target}
                      </a>
                    <td className="px-3 py-2 font-medium"><a href={window.location.origin + "/s/" + r.code} target="_blank" rel="noreferrer noopener" data-testid="analisi-link-corto" className="underline hover:text-primary transition">/s/{r.code}</a></td>
                    <td className="max-w-[16rem] truncate px-3 py-2 text-muted-foreground">
                      <a href={r.target} target="_blank" rel="noreferrer noopener" data-testid="analisi-link-destinazione" className="underline hover:text-primary transition">{r.target}</a>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.clicks}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.uniche}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <Button
              variant="outline"
              data-testid="analisi-csv"
              onClick={() => { window.location.href = "/api/short-links?formato=csv"; }}
            >
              <Download className="size-4" /> Esporta CSV
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
