"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 133, tranche due — il pannello visivo dei limiti per piano.
//
// Sta in un file suo perché la pagina admin ha un tetto di righe, ed è il
// tetto che chiede l'estrazione. Legge, modifica e ripristina attraverso
// /api/admin/limiti-piani, che valida tutto-o-niente lato server: qui si
// prepara solo il delta (i campi che differiscono dal listino), perché la
// sovrascrittura è «questo campo, per questo piano», non «tutta la riga».
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";
import { adminHeaders } from "./admin-types";

type Piano = "gratis" | "pro" | "ultra";
type Campo = "spazioMB" | "brandKit" | "canzoniMese" | "canzoniBonus" | "aiMese" | "aiGiorno";

const PIANI: Piano[] = ["gratis", "pro", "ultra"];
const CAMPI: { id: Campo; etichetta: string; aiuto: string }[] = [
  { id: "spazioMB", etichetta: "Spazio (MB)", aiuto: "500 = il mezzo GB del gratis" },
  { id: "brandKit", etichetta: "Kit del brand", aiuto: "Quanti kit ogni piano" },
  { id: "canzoniMese", etichetta: "Canzoni al mese", aiuto: "La base mensile" },
  { id: "canzoniBonus", etichetta: "Bonus canzoni", aiuto: "Quelle che arrivano dopo la base" },
  { id: "aiMese", etichetta: "Immagini AI al mese", aiuto: "La quota che la pagina promette" },
  { id: "aiGiorno", etichetta: "Immagini AI al giorno", aiuto: "5 gratis, 25 pro; Ultra vuoto = nessun tetto" },
];

type Righe = Record<Piano, Record<Campo, number | null>>;

export const AdminLimitiSection = ({ adminKey }: { adminKey: string }) => {
  const [base, setBase] = useState<Righe | null>(null);
  const [bozza, setBozza] = useState<Righe | null>(null);
  const [versione, setVersione] = useState<number | null>(null);
  const [errore, setErrore] = useState("");
  const [avviso, setAvviso] = useState("");
  const [lavorando, setLavorando] = useState(false);

  const carica = useCallback(async () => {
    setErrore("");
    try {
      const r = await fetch("/api/admin/limiti-piani", {
        headers: adminHeaders(adminKey),
      });
      const j = await r.json();
      if (!r.ok || !j.effettivi) {
        setErrore("Non sono riuscito a leggere i limiti.");
        return;
      }
      setBase(j.base);
      setBozza(j.effettivi);
      setVersione(j.versione ?? null);
      setAvviso("");
    } catch {
      setErrore("Non sono riuscito a leggere i limiti.");
    }
  }, [adminKey]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const salva = async () => {
    if (!base || !bozza || lavorando) return;
    setLavorando(true);
    setErrore("");
    setAvviso("");
    try {
      // il delta soltanto: ciò che cambia dal listino. Il resto resta
      // «quel che la pagina dei prezzi promette», anche domani.
      const sovrascritture: Partial<Record<Piano, Partial<Record<Campo, number>>>> = {};
      for (const p of PIANI) {
        const delta: Partial<Record<Campo, number>> = {};
        for (const { id } of CAMPI) {
          const valore = bozza[p][id];
          if (valore !== null && valore !== base[p][id]) delta[id] = valore;
        }
        if (Object.keys(delta).length) sovrascritture[p] = delta;
      }
      const r = await fetch("/api/admin/limiti-piani", {
        method: "PUT",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ sovrascritture }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        setErrore(String(j.error ?? "La modifica non è passata la validazione."));
        return;
      }
      await carica();
      setAvviso(
        Object.keys(sovrascritture).length
          ? "Salvato: i limiti nuovi valgono subito, per chi li consuma."
          : "Nessuna differenza dal listino: non c'è niente da salvare.",
      );
    } catch {
      setErrore("Non sono riuscito a salvare.");
    } finally {
      setLavorando(false);
    }
  };

  const azzera = async () => {
    if (lavorando) return;
    setLavorando(true);
    setErrore("");
    setAvviso("");
    try {
      const r = await fetch("/api/admin/limiti-piani", {
        method: "DELETE",
        headers: adminHeaders(adminKey),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        setErrore(String(j.error ?? "Il ripristino non è riuscito."));
        return;
      }
      await carica();
      setAvviso("Ripristinato il listino per tutti i piani.");
    } catch {
      setErrore("Il ripristino non è riuscito.");
    } finally {
      setLavorando(false);
    }
  };

  const cambia = (p: Piano, c: Campo, valore: string) => {
    if (!bozza) return;
    const n = Number(valore);
    setBozza({ ...bozza, [p]: { ...bozza[p], [c]: Number.isInteger(n) && n > 0 ? n : bozza[p][c] } });
  };

  return (
    <AdminBlocco
      testId="admin-limiti"
      titolo="Limiti dei piani"
      sottotitolo="Spazio, kit del brand, canzoni e immagini AI per piano: quello che scrivi qui vince sul listino, e lo vince subito."
    >
      <div className="px-4 sm:px-5">
        {errore && (
          <p data-testid="admin-limiti-errore" className="mt-3 rounded-lg border border-adm-guasto-bordo bg-adm-guasto-fondo px-3 py-2 text-[14px] text-adm-guasto">
            {errore}
          </p>
        )}
        {avviso && (
          <p data-testid="admin-limiti-avviso" className="mt-3 rounded-lg border border-adm-ok-bordo bg-adm-ok-fondo px-3 py-2 text-[14px] text-adm-ok">
            {avviso}
          </p>
        )}
        {!bozza || !base ? (
          <p className="mt-3 text-[15px] text-adm-muted">Un attimo…</p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {PIANI.map((p) => (
                <div key={p} data-testid={`admin-limiti-${p}`} className="rounded-2xl border border-adm-bordo bg-adm-surface-2 p-4">
                  <h3 className="text-[16px] font-bold capitalize text-adm-fg">{p}</h3>
                  <div className="mt-3 space-y-3">
                    {CAMPI.map(({ id, etichetta, aiuto }) => (
                      <label key={id} className="block">
                        <span className="block text-[13px] font-semibold text-adm-fg-2">
                          {etichetta}
                          {bozza[p][id] !== base[p][id] && (
                            <span data-testid={`admin-limiti-${p}-${id}-cambiato`} className="ml-2 text-adm-corso">· cambiato</span>
                          )}
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          data-testid={`admin-limiti-${p}-${id}`}
                          value={bozza[p][id] ?? ""}
                          onChange={(e) => cambia(p, id, e.target.value)}
                          className="mt-1 w-full rounded-xl border border-adm-bordo bg-adm-surface px-3 h-10 text-[15px] text-adm-fg outline-none focus:border-adm-accento-testo"
                        />
                        <span className="mt-0.5 block text-[12px] text-adm-muted">{aiuto}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="admin-limiti-salva"
                onClick={salva}
                disabled={lavorando}
                className="inline-flex items-center gap-2 rounded-xl bg-adm-accento px-4 h-11 text-[15px] font-semibold text-adm-su-accento disabled:opacity-50"
              >
                <Save className="size-4" /> {lavorando ? "Salvo…" : "Salva i limiti"}
              </button>
              <button
                type="button"
                data-testid="admin-limiti-azzera"
                onClick={azzera}
                disabled={lavorando}
                className="inline-flex items-center gap-2 rounded-xl border border-adm-bordo px-4 h-11 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
              >
                <RotateCcw className="size-4" /> Ripristina il listino
              </button>
              {versione !== null && (
                <span className="text-[13px] text-adm-muted">versione {versione}</span>
              )}
            </div>
          </>
        )}
      </div>
    </AdminBlocco>
  );
};
