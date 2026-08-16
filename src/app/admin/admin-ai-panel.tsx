"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I CONSUMI DELL'AI E L'INTERRUTTORE — pannello Admin (blocco L9, 9/8).
//
// ── PERCHÉ ESISTE ──
// «Quanto stiamo spendendo» era una domanda **senza risposta**. Il consumo si
// conta dall'8/8 (voce 88), ma non lo guardava nessuno: un numero che nessuno
// vede è un numero che si scopre dalla fattura.
//
// E la quota per piano protegge da **una persona** che consuma troppo, non da
// noi: un difetto che rilancia in ciclo, una campagna che porta mille iscritti
// in un'ora, un modello che cambia prezzo. In quei casi ogni singola quota è
// rispettata e il conto totale è comunque fuori controllo.
//
// ── LE TRE COSE CHE MOSTRA, IN QUEST'ORDINE ──
// 1. **Quanto abbiamo consumato questo mese**, contro il tetto. È il numero che
//    risponde alla domanda vera.
// 2. **Da dove viene la spesa** — per tipo di operazione e per persona. Perché
//    la domanda subito dopo «quanto» è «è una persona sola?».
// 3. **Le due leve**: il tetto e l'interruttore.
//
// ⚠️ **L'interruttore chiede conferma, il tetto no.** Spegnere l'AI la toglie a
// tutti in quel momento; cambiare il tetto è reversibile e visibile. Chiedere
// conferma per tutto insegna a premere «sì» senza leggere.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Power, RefreshCw } from "lucide-react";

import { adminHeaders } from "./admin-types";
import { percentualeTetto, tettoDa } from "@/features/ai/interruttore";

interface Dati {
  stato: { acceso: boolean; motivo?: string; consumo?: number; tetto?: number };
  config: { spenta: boolean; tetto: string; leggibile: boolean };
  globale: number;
  perOperazione: { operazione: string; totale: number }[];
  persone: { userId: string; totale: number }[];
  /** Voce 131: le immagini generate che non si è riusciti a conservare. */
  conservazioni?: {
    /** `false` = il registro non si è potuto leggere. Non è uno zero. */
    leggibile: boolean;
    fallite: number;
    perMotivo: { motivo: string; totale: number }[];
    recuperate: number;
    persone: number;
  };
}

/** I nomi che legge una persona, non quelli delle rotte. */
const NOMI: Record<string, string> = {
  "generate-image": "Generare immagini",
  "remove-bg": "Togliere lo sfondo",
  "magic-eraser": "Gomma magica",
};

/**
 * Perché un salvataggio non è riuscito, in italiano (voce 131).
 *
 * ⚠️ Le parole in codice restano nei registri e nella risposta dell'API; qui si
 * legge la frase. «spazio-non-risponde» scritto in un pannello non dice a
 * nessuno da che parte guardare.
 */
const MOTIVI: Record<string, string> = {
  "spazio-pieno": "Spazio esaurito (quota della persona o bacino comune)",
  "spazio-non-disponibile": "Lo spazio ha rifiutato la scrittura",
  "spazio-sospeso": "Scritture sospese o tetto di operazioni raggiunto",
  "spazio-non-risponde": "Il contatore dello spazio non ha risposto",
  registro: "L'oggetto è stato scritto ma la riga no: oggetto ritirato",
  "stato-non-verificabile":
    "Il registro dei piani non ha risposto: conservazione non tentata",
  imprevisto: "Imprevisto (guarda i registri del server)",
};

export const AdminAiPanel = ({ adminKey }: { adminKey: string }) => {
  const [dati, setDati] = useState<Dati | null>(null);
  const [busy, setBusy] = useState(false);
  const [tetto, setTetto] = useState("");
  const [errore, setErrore] = useState<string | null>(null);

  const carica = useCallback(async () => {
    setBusy(true);
    setErrore(null);
    try {
      const r = await fetch("/api/admin/consumi-ai", { headers: adminHeaders(adminKey) });
      const b = await r.json().catch(() => null);
      // ⚠️ NON BASTA `ok`: SI GUARDA LA FORMA (9/8, difetto trovato in CI).
      // La prima stesura si fidava di `b.ok` e faceva `dati.config.tetto` nel
      // render. Un endpoint che risponde `{ok:true}` senza `config` — un finto
      // di prova, un proxy, un domani in cui l'API cambia — faceva alzare un
      // TypeError DURANTE IL DISEGNO, e React porta giu' l'albero: **spariva
      // tutta la console admin**, non solo questo riquadro. Quattro suite
      // rosse insieme, e la causa era un riquadro in fondo alla pagina.
      // Un pannello puo' non avere dati; non puo' cancellare la pagina.
      if (!r.ok || !b?.ok || !b.config || typeof b.globale !== "number") {
        setErrore(b?.error ?? `risposta inattesa (${r.status})`);
        setDati(null);
        return;
      }
      setDati(b);
      setTetto(b.config.tetto ?? "");
    } catch (e) {
      setErrore(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const salva = useCallback(
    async (valori: { spenta?: boolean; tetto?: string }) => {
      setBusy(true);
      setErrore(null);
      try {
        const r = await fetch("/api/admin/consumi-ai", {
          method: "POST",
          headers: { ...adminHeaders(adminKey), "Content-Type": "application/json" },
          body: JSON.stringify(valori),
        });
        const b = await r.json().catch(() => null);
        if (!r.ok || !b?.ok) {
          setErrore(b?.error ?? `risposta ${r.status}`);
          return;
        }
        // Si ricarica tutto invece di fidarsi della risposta: il consumo può
        // essere cambiato nel frattempo, e il pannello deve dire il presente.
        await carica();
      } catch (e) {
        setErrore(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [adminKey, carica],
  );

  // Cintura oltre alla guardia: anche se un giorno passasse un dato a meta',
  // il disegno non deve poter alzare. Le due cose insieme, non una sola.
  const perc = dati ? percentualeTetto(dati.globale, dati.config?.tetto) : 0;
  const limite = dati ? tettoDa(dati.config?.tetto) : 0;

  return (
    // ⚠️ NESSUN TITOLO QUI DENTRO: lo da' gia' `AdminBlocco` che lo contiene.
    // La prima stesura ne aveva uno, e nello scatto «Consumi AI e interruttore»
    // compariva DUE VOLTE una sotto l'altra — nessuna asserzione poteva
    // vederlo, e a schermo sembrava un difetto del pannello.
    <section className="space-y-3" data-testid="admin-ai">
      <div className="adm-pannello space-y-4">
        <p className="text-[15px] leading-6 text-adm-fg-2">
          Contano le operazioni che passano da un fornitore a pagamento:
          generare immagini, togliere lo sfondo, gomma magica. Tradurre e
          scrivere testi non consumano niente.
        </p>

        {errore && (
          <p className="adm-avviso adm-tono-guasto" data-testid="admin-ai-errore">
            Non riesco a leggere i consumi: {errore}
          </p>
        )}

        {dati && (
          <>
            {/* ── 1. QUANTO, CONTRO IL TETTO ── */}
            <div>
              <p className="text-[16px] font-semibold text-adm-fg" data-testid="admin-ai-totale">
                {dati.globale} operazioni questo mese, su un tetto di {limite}
              </p>
              {/* ⚠️ Il misuratore e il TONO vengono dal tema, non da colori
                  Tailwind scritti a mano: su fondo scuro un `bg-red-500`
                  resterebbe identico mentre tutto il resto cambia — ed è
                  esattamente il debito che la console ha appena finito di
                  pagare. Il tono è una variabile, il colore lo decide il tema. */}
              <div
                className={`adm-misuratore mt-2 ${
                  perc >= 100 ? "adm-tono-guasto" : perc >= 80 ? "adm-tono-allerta" : "adm-tono-ok"
                }`}
              >
                <div
                  data-testid="admin-ai-barra"
                  data-perc={String(perc)}
                  className="adm-misuratore-pieno"
                  style={{ width: `${Math.max(2, perc)}%`, background: "var(--tono)" }}
                />
              </div>
              <p className="mt-2 text-[14px]" data-testid="admin-ai-stato">
                {dati.stato?.acceso ? (
                  <span className="font-semibold text-adm-ok">L&apos;AI è accesa.</span>
                ) : dati.stato?.motivo === "spenta-a-mano" ? (
                  <span className="font-semibold text-adm-guasto">
                    L&apos;AI è spenta a mano: nessuno può generare.
                  </span>
                ) : (
                  <span className="font-semibold text-adm-guasto">
                    L&apos;AI si è spenta da sola: il tetto del mese è stato raggiunto.
                  </span>
                )}
              </p>
            </div>

            {/* ── 2. DA DOVE VIENE ── */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-[15px] font-semibold text-adm-fg">Per tipo</h3>
                <ul className="mt-1 space-y-1 text-[14px] text-adm-fg-2" data-testid="admin-ai-tipi">
                  {(dati.perOperazione ?? []).length === 0 && <li>Nessun consumo questo mese.</li>}
                  {(dati.perOperazione ?? []).map((o) => (
                    <li key={o.operazione}>
                      {NOMI[o.operazione] ?? o.operazione}: <strong>{o.totale}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-adm-fg">Chi consuma di più</h3>
                <ul
                  className="mt-1 space-y-1 text-[14px] text-adm-fg-2"
                  data-testid="admin-ai-persone"
                >
                  {(dati.persone ?? []).length === 0 && <li>Nessuno, per ora.</li>}
                  {(dati.persone ?? []).map((p) => (
                    <li key={p.userId}>
                      <code className="text-[13px]">{p.userId.slice(0, 8)}…</code>{" "}
                      <strong>{p.totale}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* ── 2bis. LE IMMAGINI CHE NON SI È RIUSCITI A CONSERVARE ─────
                (voce 131, 13/8.) Sta qui e non in un pannello suo perché la
                domanda è la stessa: che cosa succede alle immagini che
                generiamo. E perché un guasto che vede solo la persona a cui è
                capitato è un guasto che non esiste — lei chiude la pagina, e
                la promessa «le ritrovi qui anche domani» resta scritta sulla
                pagina dei prezzi.
                ⚠️ Si mostra ANCHE quando è zero: un riquadro che compare solo
                quando qualcosa va storto non insegna a nessuno che esiste, e
                uno zero è un'informazione — vuol dire che sta funzionando. */}
            <div className="border-t border-adm-bordo pt-4">
              <h3 className="text-[15px] font-semibold text-adm-fg">
                Immagini generate non conservate
              </h3>
              <p
                className="mt-1 text-[14px] text-adm-fg-2"
                data-testid="admin-ai-conservazioni"
              >
                {/* ⚠️ «Non ho guardato» non si scrive «zero». Se il registro
                    non si legge — tabella non migrata, database muto — un
                    «nessun salvataggio fallito» sarebbe una buona notizia che
                    non abbiamo nessun modo di sapere. */}
                {!dati.conservazioni || dati.conservazioni.leggibile === false ? (
                  <span className="text-adm-allerta">
                    Il registro degli eventi non si riesce a leggere: questo
                    numero non c&apos;è, e non vuol dire zero.
                  </span>
                ) : dati.conservazioni.fallite === 0 ? (
                  <>Nessun salvataggio fallito questo mese.</>
                ) : (
                  <>
                    <strong className="text-adm-allerta">
                      {dati.conservazioni?.fallite}
                    </strong>{" "}
                    salvataggi non riusciti questo mese, su{" "}
                    {dati.conservazioni?.persone} persone.{" "}
                    <strong>{dati.conservazioni?.recuperate ?? 0}</strong>{" "}
                    rimessi a posto da una riprova.
                  </>
                )}
              </p>
              {(dati.conservazioni?.perMotivo ?? []).length > 0 && (
                <ul
                  className="mt-2 space-y-1 text-[14px] text-adm-fg-2"
                  data-testid="admin-ai-conservazioni-motivi"
                >
                  {(dati.conservazioni?.perMotivo ?? []).map((m) => (
                    <li key={m.motivo}>
                      {MOTIVI[m.motivo] ?? m.motivo}: <strong>{m.totale}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[13.5px] text-adm-fg-2">
                L&apos;immagine viene consegnata comunque, e a chi l&apos;ha
                generata compare una riprova che ripete solo il salvataggio:
                nessuna seconda generazione, nessun secondo addebito.
              </p>
            </div>

            {/* ── 3. LE DUE LEVE ── */}
            <div className="border-t border-adm-bordo pt-4">
              <label className="block text-[15px] font-semibold text-adm-fg" htmlFor="ai-tetto">
                Tetto del mese, in operazioni
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input
                  id="ai-tetto"
                  data-testid="admin-ai-tetto"
                  value={tetto}
                  onChange={(e) => setTetto(e.target.value)}
                  placeholder={String(limite)}
                  inputMode="numeric"
                  className="h-12 w-40 rounded-xl border px-3 text-[16px]"
                />
                <button
                  type="button"
                  data-testid="admin-ai-salva-tetto"
                  disabled={busy}
                  onClick={() => void salva({ tetto })}
                  className="adm-btn adm-btn-secondario"
                >
                  Salva il tetto
                </button>
                <button
                  type="button"
                  data-testid="admin-ai-ricarica"
                  disabled={busy}
                  onClick={() => void carica()}
                  className="adm-btn adm-btn-secondario"
                >
                  <RefreshCw className="size-4" /> Ricarica
                </button>
              </div>
              <p className="mt-1 text-[13.5px] text-adm-fg-2">
                Vuoto o scritto storto vale {limite}, il valore predefinito: una
                casella sbagliata non deve spegnere la protezione.
              </p>

              <button
                type="button"
                data-testid="admin-ai-interruttore"
                disabled={busy || !dati.config?.leggibile}
                onClick={() => {
                  // ⚠️ La conferma sta solo qui: spegnere l'AI la toglie a tutti
                  // in quel momento. Chiedere conferma per ogni cosa insegna a
                  // premere «sì» senza leggere.
                  if (
                    !dati.config?.spenta &&
                    !window.confirm(
                      "Spegnere l'AI per tutti? Le funzioni che generano immagini risponderanno che sono spente.",
                    )
                  ) {
                    return;
                  }
                  void salva({ spenta: !dati.config?.spenta });
                }}
                className={`adm-btn mt-4 ${
                  dati.config?.spenta ? "adm-btn-primario" : "adm-btn-guasto"
                }`}
              >
                <Power className="size-4" />
                {dati.config?.spenta ? "Riaccendi l'AI" : "Spegni l'AI per tutti"}
              </button>
              {!dati.config?.leggibile && (
                <p className="mt-2 text-[14px] text-adm-allerta">
                  La tabella delle impostazioni non risponde: l&apos;interruttore
                  non si può girare finché non si legge.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
