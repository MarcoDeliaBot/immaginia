"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BONIFICA IMMAGINI — pulsante nel pannello Admin (27/7).
//
// ── COSA RISOLVE ──
// Dal 26/7 le immagini di un disegno finiscono su storage e nel JSON resta il
// link. Ma quella conversione avviene **al salvataggio**: i progetti già dentro
// il database hanno ancora l'immagine intera, e ogni volta che se ne apre uno
// vecchio il database la rispedisce. Su progetti che nessuno risalva, per
// sempre.
//
// ── DUE PULSANTI, E IL PRIMO NON TOCCA NIENTE ──
// «Conta soltanto» legge e misura. «Esegui» riscrive. Sono separati perché
// riscrivere i progetti di qualcuno è un'operazione che si guarda prima di
// farla — e perché vedere il numero prima rende la seconda decisione
// consapevole invece che fiduciosa.
//
// ── PERCHÉ NON C'È UNA CONFERMA «SEI SICURO?» ──
// Ce n'è una migliore: il conteggio. Una finestra che chiede conferma si impara
// a chiudere senza leggerla; un numero che dice «47 progetti, 31 MB» si legge.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { HardDriveDownload, LoaderCircle, Play, Scale } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface SweepResult {
  ok: boolean;
  trovati?: number;
  riscritti?: number;
  illeggibili?: number;
  byteTolti?: number;
  immagini?: number;
  scritto?: boolean;
  storagePronto?: boolean;
  error?: string;
}

const mb = (byte: number) =>
  byte >= 1024 * 1024
    ? `${(byte / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(byte / 1024)} kB`;

export const AdminOffloadPanel = ({ adminKey }: { adminKey: string }) => {
  const [result, setResult] = useState<SweepResult | null>(null);
  const [busy, setBusy] = useState<"conta" | "scrivi" | null>(null);

  const lancia = useCallback(
    async (scrivi: boolean) => {
      setBusy(scrivi ? "scrivi" : "conta");
      setResult(null);
      try {
        // La scrittura e' una POST: una GET deve poter essere ripetuta e messa
        // in cache senza che succeda niente, e questa cambia i dati.
        const res = await fetch("/api/maintenance/offload-sweep", {
          method: scrivi ? "POST" : "GET",
          headers: adminHeaders(adminKey),
        });
        setResult((await res.json()) as SweepResult);
      } catch (e) {
        setResult({ ok: false, error: e instanceof Error ? e.message : String(e) });
      } finally {
        setBusy(null);
      }
    },
    [adminKey],
  );

  return (
    <section
      data-testid="admin-offload-panel"
      className="adm-pannello"
    >
      <h2 className="flex items-center gap-2 text-[17px] font-semibold text-adm-fg">
        <HardDriveDownload className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Immagini ancora dentro il database
      </h2>
      <p className="mt-2 text-[14px] leading-6 text-adm-muted">
        Dal 26 luglio le immagini di un disegno vanno su storage e nel progetto
        resta solo il collegamento. Ma i progetti salvati <b>prima</b> di quella
        data le hanno ancora dentro: ogni volta che li apri, il database te le
        rispedisce per intero. Questa bonifica le sposta una volta sola.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="offload-count"
          disabled={busy !== null}
          onClick={() => void lancia(false)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-adm-bordo px-4 py-2.5 text-[14px] font-medium transition enabled:hover:bg-adm-surface-2 disabled:opacity-50"
        >
          {busy === "conta" ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Scale className="size-4" aria-hidden="true" />
          )}
          Conta soltanto
        </button>
        <button
          type="button"
          data-testid="offload-run"
          disabled={busy !== null}
          onClick={() => void lancia(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-adm-accento-testo bg-adm-accento-soft px-4 py-2.5 text-[14px] font-medium text-adm-accento-testo transition enabled:hover:bg-adm-accento-soft disabled:opacity-50"
        >
          {busy === "scrivi" ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="size-4" aria-hidden="true" />
          )}
          Esegui la bonifica
        </button>
      </div>

      {result && (
        <div
          data-testid="offload-result"
          className={`mt-4 rounded-xl p-4 text-[14px] leading-6 ${
            result.ok ? "bg-adm-surface-2 text-adm-muted" : "bg-adm-allerta-soft text-adm-allerta"
          }`}
        >
          {!result.ok ? (
            <span>Non è riuscita: {result.error ?? "errore sconosciuto"}</span>
          ) : result.storagePronto === false ? (
            <span>
              Lo storage non è configurato: senza, non c&apos;è dove mettere le
              immagini. Controlla le variabili <code>STORAGE_*</code>.
            </span>
          ) : result.trovati === 0 ? (
            <span>
              Nessun progetto contiene più immagini dentro il database. Non
              c&apos;è niente da bonificare.
            </span>
          ) : (
            <ul className="space-y-1">
              <li>
                Progetti con immagini dentro: <b>{result.trovati}</b>
              </li>
              <li>
                Immagini da spostare: <b>{result.immagini ?? 0}</b>
              </li>
              <li>
                Peso che uscirebbe dal database: <b>{mb(result.byteTolti ?? 0)}</b>
              </li>
              {result.illeggibili ? (
                <li>Progetti saltati perché illeggibili: {result.illeggibili}</li>
              ) : null}
              <li className="pt-1 font-medium">
                {result.scritto
                  ? `Fatto: ${result.riscritti} progetti riscritti. Quel peso non viaggia più a ogni apertura.`
                  : "Niente è stato modificato. Premi «Esegui la bonifica» per farlo davvero."}
              </li>
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
