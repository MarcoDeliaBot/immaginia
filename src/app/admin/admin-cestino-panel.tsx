"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CESTINO — LA PROVA A VUOTO E LA CANCELLAZIONE VERA (voce 79, 8/8).
//
// Marco: «procedi con la prova a vuoto del cestino», poi «procedi con la
// cancellazione vera del cestino (Elimina definitivamente)».
//
// ── DUE PULSANTI, E L'ORDINE NON E' DECORATIVO ──
// «Guarda senza cancellare» chiede al server che cosa sparirebbe se la regola
// dei 60 giorni fosse applicata adesso, e lo mostra riga per riga: e' in sola
// lettura, la sua rotta non contiene nessuna `DELETE`.
// «Elimina definitivamente» lo fa per davvero, **e non si annulla**.
//
// ⚠️ IL SECONDO PULSANTE NON ESISTE FINCHE' NON HAI GUARDATO. Non e' una
// cortesia dell'interfaccia: cancellare senza aver visto il conto vuol dire
// non sapere che cosa si sta cancellando, e questa e' l'unica azione del
// pannello che distrugge dati di altre persone senza ritorno. Il numero prima,
// il gesto dopo.
//
// Serve perche' quella cancellazione tocca quattro livelli di tabelle e sui
// progetti non c'e' nessun vincolo a cascata: accenderla senza averla mai
// vista girare vorrebbe dire scoprire gli errori quando i dati non ci sono
// piu'.
//
// ⚠️ IL RIQUADRO DICE ANCHE QUANDO NON C'E' NIENTE DA FARE, e non e' una
// cortesia: «zero» e «non lo so» si somigliano e vogliono dire cose opposte.
// Un pannello vuoto verrebbe letto come «tutto a posto» anche quando la
// lettura e' fallita.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Trash2, RefreshCw, AlertTriangle } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface Potatura {
  ok: boolean;
  errore?: string;
  cancellati: number;
  file: { quanti: number; byte: number };
  troncato: boolean;
  falliti: string[];
}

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
  iso
    ? new Date(iso).toLocaleDateString("it-IT", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

export const AdminCestinoPanel = ({ adminKey }: { adminKey: string }) => {
  const [dati, setDati] = useState<Analisi | null>(null);
  const [busy, setBusy] = useState(false);
  const [potato, setPotato] = useState<Potatura | null>(null);
  const [potando, setPotando] = useState(false);

  const guarda = useCallback(
    async (pulisci = true) => {
      setBusy(true);
      setDati(null);
      // ⚠️ `pulisci` e' `false` solo quando a chiamare e' `pota()`: li' l'esito
      // e' appena arrivato ed e' la cosa che si deve leggere. Premendo «Guarda»
      // a mano, invece, un esito vecchio accanto a un conto nuovo si legge come
      // se fossero la stessa corsa.
      if (pulisci) setPotato(null);
      try {
        const r = await fetch("/api/admin/cestino-anteprima", {
          headers: adminHeaders(adminKey),
        });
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
    },
    [adminKey],
  );

  // ⚠️ SI CHIEDE CONFERMA, ED E' L'UNICO POSTO DEL PANNELLO DOVE LO FACCIO.
  // Non per abitudine: e' l'unica azione che distrugge dati di altre persone e
  // non si annulla. La domanda dice il NUMERO, perche' «confermi?» non fa
  // decidere niente — «cancello 3 progetti» si'.
  const pota = useCallback(async () => {
    const quanti = dati?.scaduti ?? 0;
    const ok = window.confirm(
      `Sto per cancellare DEFINITIVAMENTE ${quanti} progetti scaduti, con tutto quello che contengono: versioni, commenti, file. Non si annulla. Procedo?`,
    );
    if (!ok) return;
    setPotando(true);
    setPotato(null);
    try {
      const r = await fetch("/api/admin/cestino-pota", {
        method: "POST",
        headers: adminHeaders(adminKey),
      });
      setPotato(await r.json());
    } catch {
      setPotato({
        ok: false,
        errore: "il server non ha risposto",
        cancellati: 0,
        file: { quanti: 0, byte: 0 },
        troncato: false,
        falliti: [],
      });
    }
    setPotando(false);
    // ⚠️ Si rilegge SEMPRE, anche quando e' andata storta: dopo un guasto a
    // meta' il conto di prima non descrive piu' niente, e lasciarlo sullo
    // schermo farebbe cancellare due volte lo stesso numero.
    await guarda(false);
  }, [adminKey, dati, guarda]);

  return (
    <div className="adm-pannello">
      <h3 className="flex items-center gap-2 text-[17px] font-bold text-adm-fg">
        <Trash2 className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Cestino: guarda che cosa sparirebbe, poi cancella
      </h3>
      <p className="mt-2 text-[14.5px] leading-6 text-adm-muted">
        La regola dice che un progetto nel cestino sparisce dopo{" "}
        <b>{dati?.giorni ?? 60} giorni</b>. Il primo pulsante{" "}
        <b>non cancella niente</b>: conta soltanto che cosa sparirebbe se la
        regola fosse applicata adesso. Il secondo lo fa per davvero, e compare
        solo dopo che hai guardato — così il numero si vede prima del gesto.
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
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-adm-accento px-4 py-3 text-[15px] font-semibold text-adm-su-accento transition hover:bg-adm-accento disabled:opacity-60"
      >
        <RefreshCw
          className={busy ? "size-4 animate-spin" : "size-4"}
          aria-hidden="true"
        />
        {busy ? "Sto contando…" : "Guarda senza cancellare"}
      </button>

      {dati && !dati.ok && (
        <p
          className="mt-4 rounded-xl bg-adm-guasto-soft px-4 py-3 text-[14.5px] text-adm-guasto"
          data-testid="cestino-errore"
        >
          Non sono riuscito a leggere: {dati.errore}. ⚠️ Non vuol dire che non
          ci sia niente da cancellare: vuol dire che non lo so.
        </p>
      )}

      {dati?.ok && (
        <div className="mt-4 space-y-3" data-testid="cestino-risultato">
          <p className="text-[15px] text-adm-fg">
            Nel cestino ci sono <b>{dati.nelCestino}</b> progetti. Di questi,{" "}
            <b data-testid="cestino-scaduti">{dati.scaduti}</b> sono già
            scaduti.
          </p>

          {dati.scaduti === 0 ? (
            // Il caso normale per i primi due mesi, e va spiegato: uno «zero»
            // senza motivo si legge come un guasto.
            <p className="rounded-xl bg-adm-ok-soft px-4 py-3 text-[14.5px] leading-6 text-adm-ok">
              <b>Non sparirebbe niente.</b> Il conto parte dal{" "}
              {giorno(dati.avvisoDal ? `${dati.avvisoDal}T00:00:00Z` : null)},
              cioè da quando l&apos;avviso è andato online — non da quando i
              progetti sono stati buttati. Il primo potrà sparire il{" "}
              <b>{giorno(dati.prossimaScadenza)}</b>.
            </p>
          ) : (
            <>
              <p className="text-[14.5px] text-adm-muted">
                Insieme ai progetti sparirebbero anche queste righe collegate:
              </p>
              <ul className="divide-y rounded-xl border border-adm-bordo">
                {dati.righe.map((r) => (
                  <li
                    key={r.tabella}
                    className="flex items-center justify-between px-4 py-2 text-[14.5px]"
                  >
                    <code className="text-adm-muted">{r.tabella}</code>
                    <b className="text-adm-fg">{r.quante}</b>
                  </li>
                ))}
                {dati.righe.length === 0 && (
                  <li className="px-4 py-2 text-[14.5px] text-adm-muted">
                    nessuna riga collegata
                  </li>
                )}
              </ul>
              <p className="text-[15px] text-adm-fg">
                E <b>{dati.file.quanti}</b> file, per{" "}
                <b>{peso(dati.file.byte)}</b> di spazio che tornerebbe libero.
              </p>
            </>
          )}

          {/* ── LA CANCELLAZIONE VERA ──
              ⚠️ Vive DENTRO `dati?.ok`, quindi non esiste finche' non hai
              guardato: cancellare senza il conto vuol dire non sapere che cosa
              si sta cancellando. E resta spento a zero scaduti, perche' un
              pulsante che si puo' premere quando non fa niente insegna a
              premerlo senza guardare. */}
          <div className="border-t border-adm-bordo pt-3">
            <button
              type="button"
              onClick={() => void pota()}
              disabled={potando || dati.scaduti === 0}
              data-testid="cestino-pota"
              // `min-h-[44px]`: sotto i 44 px il dito sbaglia bersaglio, e il
              // controllo dei comandi da telefono lo boccia. Su un pulsante che
              // distrugge, sbagliare bersaglio e' peggio che altrove.
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-adm-guasto-pieno px-4 py-3 text-[15px] font-semibold text-adm-su-accento transition hover:bg-adm-guasto-pieno disabled:cursor-not-allowed disabled:bg-adm-bordo"
            >
              <AlertTriangle
                className={potando ? "size-4 animate-pulse" : "size-4"}
                aria-hidden="true"
              />
              {potando
                ? "Sto cancellando…"
                : `Elimina definitivamente (${dati.scaduti})`}
            </button>
            <p className="mt-2 text-[13.5px] leading-5 text-adm-muted">
              {dati.scaduti === 0
                ? "Spento perché non c'è niente di scaduto: non c'è nessun modo di cancellare in anticipo."
                : "Non si annulla. Si cancellano al massimo 25 progetti per volta, così un errore nella regola non svuota tutto in un colpo."}
            </p>
          </div>
        </div>
      )}

      {potato && (
        <div
          className={`mt-4 rounded-xl px-4 py-3 text-[14.5px] leading-6 ${
            potato.ok
              ? "bg-adm-ok-soft text-adm-ok"
              : "bg-adm-guasto-soft text-adm-guasto"
          }`}
          data-testid="cestino-potato"
        >
          {potato.errore ? (
            <>
              Non ha funzionato: {potato.errore}.{" "}
              {/* ⚠️ NON si scrive «non è stato toccato niente». Se la corsa
                  cade DOPO aver cancellato, quella frase rassicura su una
                  cosa falsa. Si dice il numero, qualunque sia. */}
              {potato.cancellati > 0
                ? `⚠️ Attenzione: ${potato.cancellati} progetti erano già stati cancellati prima dell'errore.`
                : "Nessun progetto è stato cancellato."}
            </>
          ) : (
            <>
              Cancellati{" "}
              <b data-testid="cestino-cancellati">{potato.cancellati}</b>{" "}
              progetti
              {potato.file.quanti > 0 && (
                <>
                  {" "}
                  e <b>{potato.file.quanti}</b> file, per{" "}
                  <b>{peso(potato.file.byte)}</b> liberati
                </>
              )}
              .
              {/* ⚠️ Il tetto si DICE. Una corsa che ha fatto un quarto del
                  lavoro senza dirlo si legge come «finito». */}
              {potato.troncato && (
                <>
                  {" "}
                  Ne restano altri: il limite di 25 per volta ha fermato la
                  corsa, premi di nuovo.
                </>
              )}
              {potato.falliti.length > 0 && (
                <>
                  {" "}
                  ⚠️ <b>{potato.falliti.length}</b> non sono riusciti:{" "}
                  {potato.falliti.join(", ")}.
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
