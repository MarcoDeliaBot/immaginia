"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";

// ─────────────────────────────────────────────────────────────────────────────
// LA CODA DI MODERAZIONE IN CONSOLE (voce 163 tranche 2, lettera 271).
//
// Sola lettura, senza email: chi aspetta da più tempo sta in cima, e chi ha
// superato le 24 ore promesse porta l'avviso (l'età si calcola alla lettura
// dal server, qui si disegna).
// ─────────────────────────────────────────────────────────────────────────────

interface RigaCoda {
  id: string;
  tipo: "segnalazione" | "commento";
  oggetto: string;
  motivo: string;
  createdAt: string;
  attesaOre: number;
  inRitardo: boolean;
}

export const AdminCodaModerazione = ({ adminKey }: { adminKey: string }) => {
  const [righe, setRighe] = useState<RigaCoda[] | null>(null);
  const [inRitardo, setInRitardo] = useState(0);
  const [degradato, setDegradato] = useState("");

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/moderazione-coda", {
        headers: { "x-admin-key": adminKey },
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        setDegradato("La coda non è leggibile adesso.");
        return;
      }
      setRighe(j.righe ?? []);
      setInRitardo(Number(j.inRitardo ?? 0));
      setDegradato("");
    } catch {
      setDegradato("La coda non è leggibile adesso.");
    }
  }, [adminKey]);

  useEffect(() => {
    void carica();
  }, [carica]);

  return (
    <AdminBlocco
      testId="admin-coda-moderazione"
      apertoDiDefault={true}
      titolo="Coda di moderazione"
      sottotitolo="Le segnalazioni aperte e i commenti segnalati, dal più vecchio. Senza email: chi legge decide, non indaga sulle persone."
      conteggio={righe ? righe.length : null}
      tono="attesa"
    >
      <p data-testid="coda-titolo" className="text-[15px] font-semibold">
        Coda di moderazione — {righe ? righe.length : 0} in attesa, {inRitardo} oltre le 24 ore
      </p>
      {degradato && <p className="text-[14px] text-adm-guasto">{degradato}</p>}
      {righe === null ? (
        <p className="text-sm text-muted-foreground">Leggo la coda…</p>
      ) : righe.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Coda vuota: nessuna segnalazione aperta. La promessa dei 24 ore è
          rispettata per definizione.
        </p>
      ) : (
        <ul className="space-y-2">
          {righe.map((r) => (
            <li
              key={r.id}
              role={r.inRitardo ? "alert" : undefined}
              data-testid={`coda-riga-${r.id}`}
              className={`rounded-xl border p-3 text-[14px] ${
                r.inRitardo
                  ? "border-adm-guasto-bordo bg-adm-guasto-fondo"
                  : "border-adm-bordo bg-adm-surface-2"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{r.oggetto}</span>
                <span className="text-adm-muted">
                  {r.tipo} · in attesa da {r.attesaOre} h
                  {r.inRitardo ? " — oltre il tempo promesso" : ""}
                </span>
              </div>
              <p className="mt-1 text-adm-muted">{r.motivo}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center gap-2 text-sm text-adm-muted">
        <RefreshCw className="h-3.5 w-3.5" />
        <button type="button" className="underline" onClick={() => void carica()}>
          Ricarica la coda
        </button>
      </div>
    </AdminBlocco>
  );
};
