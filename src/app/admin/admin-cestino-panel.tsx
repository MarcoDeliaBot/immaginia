"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CESTINO — LA PROVA A VUOTO (voce 79, 7/8).
//
// Marco: «procedi con la prova a vuoto del cestino».
//
// ── CHE COSA FA, E CHE COSA NON FA ──
// Chiede al server che cosa sparirebbe se la cancellazione a 60 giorni fosse
// accesa ADESSO, e lo mostra riga per riga. **Non cancella niente**: la rotta
// che interroga e' in sola lettura e non contiene nessuna `DELETE`.
//
// Esiste perche' quella cancellazione tocca quattro livelli di tabelle e sui
// progetti non c'e' nessun vincolo a cascata: accenderla senza averla mai
// vista girare vorrebbe dire scoprire gli errori quando i dati non ci sono
// piu'. Qui il numero si guarda prima.
//
// ⚠️ IL RIQUADRO DICE ANCHE QUANDO NON C'E' NIENTE DA FARE, e non e' una
// cortesia: «zero» e «non lo so» si somigliano e vogliono dire cose opposte.
// Un pannello vuoto verrebbe letto come «tutto a posto» anche quando la
// lettura e' fallita.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Trash2, RefreshCw } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface Analisi {
  ok: boolean;
  errore?: string;
  avvisoDal: string;
  giorni: number;
  nelCestino: number;
  scaduti: number;
  prossimaScadenza: string | null;
  righe: { tabella: string; quante: number }[];
  file: { quanti: number; byte: number };
}

const peso = (byte: number) =>
  byte >= 1_048_576
    ? `${(byte / 1_048_576).toFixed(1)} MB`
    : byte >= 1024
      ? `${Math.round(byte / 1024)} kB`
      : `${byte} byte`;

const giorno = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }) : "—";

export const AdminCestinoPanel = ({ adminKey }: { adminKey: string }) => {
  const [dati, setDati] = useState<Analisi | null>(null);
  const [busy, setBusy] = useState(false);

  const guarda = useCallback(async () => {
    setBusy(true);
    setDati(null);
    try {
      const r = await fetch("/api/admin/cestino-anteprima", { headers: adminHeaders(adminKey) });
      setDati(await r.json());
    } catch {
      setDati({
        ok: false,
        errore: "il server non ha risposto",
        avvisoDal: "",
        giorni: 60,
        nelCestino: 0,
        scaduti: 0,
        prossimaScadenza: null,
        righe: [],
        file: { quanti: 0, byte: 0 },
      });
    }
    setBusy(false);
  }, [adminKey]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="flex items-center gap-2 text-[17px] font-bold text-slate-900">
        <Trash2 className="size-5 text-violet-600" aria-hidden="true" />
        Cestino: che cosa verrebbe cancellato
      </h3>
      <p className="mt-2 text-[14.5px] leading-6 text-slate-600">
        La regola dice che un progetto nel cestino sparisce dopo{" "}
        <b>{dati?.giorni ?? 60} giorni</b>. Questo riquadro <b>non cancella niente</b>:
        conta soltanto che cosa sparirebbe se la cancellazione fosse accesa adesso,
        così il numero si guarda prima e non dopo.
      </p>

      <button
        type="button"
        onClick={() => void guarda()}
        disabled={busy}
        data-testid="cestino-anteprima"
        // `min-h-[44px]` e non solo il riempimento: con `py-2.5` il pulsante
        // misurava 43,x px e il controllo dei comandi da telefono l'ha preso
        // (`smoke-admin-mobile`, soglia 44 — sotto, il dito sbaglia bersaglio).
        // Il minimo dichiarato non dipende dal testo, che invece cambia con la
        // lingua e col fatto che stia contando.
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
      >
        <RefreshCw className={busy ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
        {busy ? "Sto contando…" : "Guarda senza cancellare"}
      </button>

      {dati && !dati.ok && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[14.5px] text-red-800" data-testid="cestino-errore">
          Non sono riuscito a leggere: {dati.errore}. ⚠️ Non vuol dire che non ci sia
          niente da cancellare: vuol dire che non lo so.
        </p>
      )}

      {dati?.ok && (
        <div className="mt-4 space-y-3" data-testid="cestino-risultato">
          <p className="text-[15px] text-slate-800">
            Nel cestino ci sono <b>{dati.nelCestino}</b> progetti. Di questi,{" "}
            <b data-testid="cestino-scaduti">{dati.scaduti}</b> sono già scaduti.
          </p>

          {dati.scaduti === 0 ? (
            // Il caso normale per i primi due mesi, e va spiegato: uno «zero»
            // senza motivo si legge come un guasto.
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-[14.5px] leading-6 text-emerald-900">
              <b>Non sparirebbe niente.</b> Il conto parte dal{" "}
              {giorno(dati.avvisoDal ? `${dati.avvisoDal}T00:00:00Z` : null)}, cioè da
              quando l&apos;avviso è andato online — non da quando i progetti sono
              stati buttati. Il primo potrà sparire il{" "}
              <b>{giorno(dati.prossimaScadenza)}</b>.
            </p>
          ) : (
            <>
              <p className="text-[14.5px] text-slate-600">
                Insieme ai progetti sparirebbero anche queste righe collegate:
              </p>
              <ul className="divide-y rounded-xl border border-slate-200">
                {dati.righe.map((r) => (
                  <li key={r.tabella} className="flex items-center justify-between px-4 py-2 text-[14.5px]">
                    <code className="text-slate-700">{r.tabella}</code>
                    <b className="text-slate-900">{r.quante}</b>
                  </li>
                ))}
                {dati.righe.length === 0 && (
                  <li className="px-4 py-2 text-[14.5px] text-slate-500">
                    nessuna riga collegata
                  </li>
                )}
              </ul>
              <p className="text-[15px] text-slate-800">
                E <b>{dati.file.quanti}</b> file, per <b>{peso(dati.file.byte)}</b> di
                spazio che tornerebbe libero.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
