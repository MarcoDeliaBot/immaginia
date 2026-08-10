"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DELLO STORAGE — GUARDARE, APRIRE, CHIUDERE (8/8 sera)
//
// ── PERCHE' ESISTE ──
// Il tetto e' stato spinto in produzione chiuso, ed era giusto. Ma senza
// nessun modo di aprirlo: l'unica via era una riga di SQL a mano sul database.
// Una porta che si chiude e non si riapre non e' prudenza, e' un guasto.
//
// ── ⚠️ APRIRE PRETENDE UN NUMERO, CHIUDERE NO ──
// Per aprire bisogna scrivere quanti byte ci sono GIA' su R2. Non c'e' un
// «apri e vediamo»: il contatore parte da li', e se parte da zero su un bucket
// pieno il tetto dira' «hai ancora otto giga» quando magari ne restano due.
// Chiudere invece si puo' sempre, subito, senza scrivere niente — perche' nel
// momento in cui qualcosa va storto il gesto giusto dev'essere anche il piu'
// facile.
//
// ⚠️ IL NUMERO E' DELL'ACCOUNT, NON DEL BUCKET. I 10 GB gratuiti di R2 si
// contano per account, e in questo account i bucket sono piu' di uno: va
// sommato quello che occupano tutti. Sta scritto nel riquadro perche' e'
// esattamente il genere di dettaglio che si dimentica leggendo una schermata.
//
// ── IL RIQUADRO DICE ANCHE QUANDO NON SA ──
// Se la lettura fallisce non mostra zeri: mostra il motivo. «Zero» e «non lo
// so» si somigliano su uno schermo e vogliono dire cose opposte.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Lock, RefreshCw, Search, Unlock } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface Stato {
  ok: boolean;
  errore?: string;
  scrittureBloccate: boolean;
  byteConfermati: number;
  bytePrenotati: number;
  byteLiberi: number;
  byteTetto: number;
  classAPeriodo: number;
  classBPeriodo: number;
  periodo: string;
  riconciliatoIl: string | null;
  prenotazioniVive: number;
  inQuarantena: number;
}

interface Scansione {
  ok: boolean;
  errore?: string;
  completa: boolean;
  pagine: number;
  oggetti: number;
  byte: number;
  registrati: number;
  byteRegistrati: number;
  orfani: number;
  byteOrfani: number;
  fantasmi: number;
  byteFantasmi: number;
  esempiOrfani: string[];
  esempiFantasmi: string[];
  byteDaDichiarare: number;
  orfaniPerPrefisso: { prefisso: string; quanti: number; byte: number }[];
  elencoOrfani: { chiave: string; peso: number; referenziata: boolean }[];
  elencoTroncato: boolean;
  orfaniReferenziati: number;
  byteOrfaniReferenziati: number;
  orfaniNonReferenziati: number;
  byteOrfaniNonReferenziati: number;
  confrontoFatto: boolean;
}

const GB = 1024 * 1024 * 1024;

/** I byte come li mostra il campo. Tenuto in un posto solo: chi confronta il
 *  testo con questa forma sa se la persona l'ha modificato a mano. */
const inGigabyte = (byte: number) => (byte / GB).toFixed(4).replace(".", ",");

const peso = (byte: number) =>
  byte >= GB
    ? `${(byte / GB).toFixed(2)} GB`
    : byte >= 1_048_576
      ? `${(byte / 1_048_576).toFixed(1)} MB`
      : `${(byte / 1024).toFixed(0)} kB`;

export const AdminStoragePanel = ({ adminKey }: { adminKey: string }) => {
  const [stato, setStato] = useState<Stato | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [gb, setGb] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [scansione, setScansione] = useState<Scansione | null>(null);
  const [byteMisurati, setByteMisurati] = useState<number | null>(null);
  const [ore, setOre] = useState("24");
  const [classA, setClassA] = useState("");
  const [classB, setClassB] = useState("");
  const [nota, setNota] = useState<string | null>(null);

  const leggi = useCallback(async () => {
    setInCorso(true);
    setErrore(null);
    try {
      const r = await fetch("/api/maintenance/storage-tetto", { headers: adminHeaders(adminKey) });
      setStato((await r.json()) as Stato);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "lettura fallita");
    } finally {
      setInCorso(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void leggi();
  }, [leggi]);

  const comanda = useCallback(
    async (apri: boolean) => {
      setInCorso(true);
      setErrore(null);
      try {
        // ⚠️ Si manda in BYTE, non in gigabyte: la conversione avviene qui, una
        // volta sola, e il server riceve l'unita' con cui ragiona il tetto.
        // ⚠️ Se il campo e' ancora quello riempito dalla scansione si manda il
        // numero MISURATO, non quello riletto dal testo: la scrittura in
        // gigabyte e' per gli occhi, e riconvertirla perde byte verso il basso.
        // Se invece la persona l'ha modificato, vince quello che ha scritto.
        const nonToccato = byteMisurati !== null && gb === inGigabyte(byteMisurati);
        const byteGiaOccupati = apri
          ? nonToccato
            ? byteMisurati
            : Math.round(Number(gb.replace(",", ".")) * GB)
          : undefined;
        const r = await fetch("/api/maintenance/storage-tetto", {
          method: "POST",
          headers: { ...adminHeaders(adminKey), "Content-Type": "application/json" },
          body: JSON.stringify({ apri, byteGiaOccupati }),
        });
        const esito = (await r.json()) as { ok: boolean; errore?: string; stato?: Stato };
        if (!esito.ok) setErrore(esito.errore ?? "comando rifiutato");
        if (esito.stato) setStato(esito.stato);
        else await leggi();
      } catch (e) {
        setErrore(e instanceof Error ? e.message : "comando fallito");
      } finally {
        setInCorso(false);
      }
    },
    [adminKey, gb, byteMisurati, leggi],
  );

  // ── LA SCANSIONE: conta il bucket invece di far scrivere un numero a mano ──
  const scansiona = useCallback(async () => {
    setInCorso(true);
    setErrore(null);
    try {
      const r = await fetch("/api/maintenance/storage-scansione", {
        method: "POST",
        headers: adminHeaders(adminKey),
      });
      const s = (await r.json()) as Scansione;
      setScansione(s);
      if (!s.ok) setErrore(s.errore ?? "scansione fallita");
      // ⚠️ Il campo si riempie DA SOLO col numero misurato: era l'unico passo
      // che chiedeva a una persona di leggere un pannello esterno e trascrivere
      // una cifra — cioe' il punto in cui si sbaglia.
      else {
        // ⚠️ E I BYTE ESATTI SI TENGONO DA PARTE (9/8, secondo giro).
        // Il campo mostra i gigabyte, che sono leggibili; ma un gigabyte con
        // tre decimali ha una granularita' di **1,07 MB**, e alla prima prova
        // vera 20,6 MB misurati sono diventati 20,4 dichiarati: 199 kB
        // spariti, cioe' il tetto si crede piu' libero di quanto sia. Poco?
        // Si', ma nella direzione sbagliata. Se il campo non viene toccato a
        // mano si manda il numero MISURATO, non quello riletto dal testo.
        setByteMisurati(s.byteDaDichiarare);
        setGb(inGigabyte(s.byteDaDichiarare));
      }
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "scansione fallita");
    } finally {
      setInCorso(false);
    }
  }, [adminKey]);

  // ── I DUE COMANDI CHE FANNO SCENDERE I CONTATORI ──
  // ⚠️ Ognuno pretende un'affermazione: da quante ore, oppure i numeri letti
  // sul pannello Cloudflare. Un pulsante che «sistema» senza chiedere niente
  // e' un pulsante che si preme senza guardare.
  const contatori = useCallback(
    async (corpo: Record<string, unknown>) => {
      setInCorso(true);
      setErrore(null);
      setNota(null);
      try {
        const r = await fetch("/api/maintenance/storage-contatori", {
          method: "POST",
          headers: { ...adminHeaders(adminKey), "Content-Type": "application/json" },
          body: JSON.stringify(corpo),
        });
        const e = (await r.json()) as {
          ok: boolean; errore?: string; stato?: Stato; liberate?: number; resistenti?: number;
        };
        if (!e.ok) setErrore(e.errore ?? "comando rifiutato");
        else if (typeof e.liberate === "number") {
          setNota(
            e.liberate === 0
              ? "Non c'era niente da liberare."
              : `Liberate ${e.liberate} prenotazioni mai partite` +
                (e.resistenti ? `, ne restano ${e.resistenti} che non si sono lasciate annullare.` : "."),
          );
        } else setNota("Contatori riscritti coi numeri dichiarati.");
        if (e.stato) setStato(e.stato);
        else await leggi();
      } catch (err) {
        setErrore(err instanceof Error ? err.message : "comando fallito");
      } finally {
        setInCorso(false);
      }
    },
    [adminKey, leggi],
  );

  const numeroValido =
    gb.trim() !== "" && Number.isFinite(Number(gb.replace(",", "."))) &&
    Number(gb.replace(",", ".")) >= 0;

  return (
    <div className="space-y-4">
      {/* ── LO STATO, PRIMA DI QUALSIASI PULSANTE ── */}
      {stato && !stato.ok && (
        <p className="flex items-start gap-2 rounded-xl bg-adm-guasto-soft px-4 py-3 text-[14.5px] leading-6 text-adm-guasto">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{stato.errore ?? "Non riesco a leggere lo stato del tetto."}</span>
        </p>
      )}

      {stato?.ok && (
        <div className="space-y-3">
          <p className="text-[15px] leading-7">
            {stato.scrittureBloccate ? (
              <>
                <b>Le scritture sono CHIUSE.</b> Nessun file può essere caricato su
                R2: il caricamento risponde «lo spazio non è disponibile».
                Salvare un progetto funziona lo stesso — le immagini restano dentro
                il database.
              </>
            ) : (
              <>
                <b>Le scritture sono APERTE.</b> Il tetto conta, e ferma tutto quando
                lo spazio finisce.
              </>
            )}
          </p>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[14px] leading-6 sm:grid-cols-3">
            <div>
              <dt className="text-adm-muted">Occupati</dt>
              <dd className="font-semibold">{peso(stato.byteConfermati)}</dd>
            </div>
            <div>
              <dt className="text-adm-muted">Impegnati</dt>
              <dd className="font-semibold">{peso(stato.bytePrenotati)}</dd>
            </div>
            <div>
              <dt className="text-adm-muted">Liberi (su {peso(stato.byteTetto)})</dt>
              <dd className="font-semibold">{peso(stato.byteLiberi)}</dd>
            </div>
            {/* ⚠️ NON SOLO SCRITTURE, E L'ETICHETTA MENTIVA (10/8).
                Su R2 la classe cara comprende anche gli ELENCHI: la scansione,
                i due elenchi della manutenzione, quelli della potatura. Chi
                leggeva «Operazioni scrittura» e vedeva il numero salire senza
                aver caricato niente cercava un difetto che non c'era. */}
            <div>
              <dt className="text-adm-muted">Operazioni scrittura ed elenco</dt>
              <dd className="font-semibold">{stato.classAPeriodo.toLocaleString("it")}</dd>
            </div>
            <div>
              <dt className="text-adm-muted">Operazioni lettura</dt>
              <dd className="font-semibold">{stato.classBPeriodo.toLocaleString("it")}</dd>
            </div>
            <div>
              <dt className="text-adm-muted">Prenotazioni vive</dt>
              <dd className="font-semibold">
                {stato.prenotazioniVive}
                {stato.inQuarantena > 0 && (
                  <span className="text-adm-guasto">
                    {" "}· {stato.inQuarantena} da guardare
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <p className="text-[13px] leading-6 text-adm-muted">
            {stato.riconciliatoIl
              ? `Occupazione dichiarata il ${new Date(stato.riconciliatoIl).toLocaleString("it")}.`
              : "⚠️ Nessuno ha ancora dichiarato quanto c'era già su R2: il conteggio parte da una supposizione."}
          </p>
        </div>
      )}

      {errore && (
        <p className="flex items-start gap-2 rounded-xl bg-adm-guasto-soft px-4 py-3 text-[14.5px] leading-6 text-adm-guasto">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{errore}</span>
        </p>
      )}

      {/* ── I COMANDI ── */}
      {/* ⚠️ LA SCANSIONE SI VEDE SEMPRE (9/8 sera, difetto trovato da Marco).
          Prima stava dentro il riquadro che compare solo a scritture CHIUSE, e
          il risultato e' stato che con le scritture aperte il pulsante NON
          C'ERA — quindi l'unico modo di misurare il bucket era chiudere le
          scritture, cioe' fermare i caricamenti per fare una lettura. Assurdo:
          la scansione **non scrive niente**, ed e' provato. Nascondere uno
          strumento innocuo dietro un gesto pericoloso e' un difetto di
          disegno, non una precauzione. */}
      {stato?.ok && (
        <div className="space-y-3 rounded-xl border border-adm-bordo p-4">
          <button
            type="button"
            disabled={inCorso}
            onClick={() => void scansiona()}
            className="adm-btn adm-btn-secondario disabled:opacity-50"
          >
            <Search className="size-4" aria-hidden />
            Conta quello che c&apos;è davvero su R2
          </button>

          {scansione?.ok && (
            <div className="space-y-2 rounded-xl bg-adm-surface-2 p-3 text-[14px] leading-6">
              <p>
                <b>{scansione.oggetti.toLocaleString("it")} oggetti</b> per{" "}
                <b>{peso(scansione.byte)}</b>, contati in{" "}
                {scansione.pagine === 1 ? "un elenco" : `${scansione.pagine} elenchi`}.
              </p>
              {!scansione.completa && (
                <p className="text-adm-guasto">
                  ⚠️ <b>Conteggio PARZIALE</b>: il bucket è più grande di quanto una
                  corsa possa leggere. Il numero qui sopra è un minimo, non il totale.
                </p>
              )}
              <p className="text-adm-muted">
                Nel registro: {scansione.registrati.toLocaleString("it")} righe per{" "}
                {peso(scansione.byteRegistrati)}.
              </p>
              {/* ⚠️ DUE FRASI FALSE DI SEGUITO, TUTTE E DUE FERMATE DA MARCO.
                  (1) «nessuno li conta»: il totale globale è stato dichiarato
                  MISURANDO il bucket, quindi quei byte ci sono già dentro.
                  (2) La sostituzione — «nel totale ci sono già» + «nessun
                  proprietario, nessun progetto» — era falsa a sua volta: la
                  prima non è dimostrabile per il SINGOLO oggetto (sappiamo solo
                  che il totale globale è vicino alla misura del bucket), e la
                  seconda è contraddetta dalla riga qui sotto, dove alcuni di
                  questi risultano citati da progetti.
                  Quello che si può dire e basta: manca la riga nel registro
                  dettagliato, e una riconciliazione deve usare il totale reale
                  del bucket. */}
              {scansione.orfani > 0 && (
                <p>
                  <b>{scansione.orfani.toLocaleString("it")} oggetti</b> ({peso(scansione.byteOrfani)}) sono
                  su R2 e <b>manca la riga nel registro dettagliato</b>. ⚠️{" "}
                  <b>Non aggiungere separatamente questi byte</b>: un&apos;eventuale
                  riconciliazione deve usare il <b>totale reale del bucket</b>. Per esempio{" "}
                  <code className="text-[13px]">{scansione.esempiOrfani[0]}</code>.
                </p>
              )}
              {scansione.orfaniPerPrefisso.length > 0 && (
                <div className="rounded-xl bg-adm-surface p-3">
                  <p className="mb-2 text-[14px] leading-6">
                    <b>Dove stanno</b>, per cartella:
                  </p>
                  <ul className="space-y-1 text-[14px] leading-6">
                    {scansione.orfaniPerPrefisso.map((g) => (
                      <li key={g.prefisso}>
                        <code className="text-[13px]">{g.prefisso}</code> —{" "}
                        {g.quanti.toLocaleString("it")} oggetti, {peso(g.byte)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {scansione.orfani > 0 && (
                <p>
                  {scansione.confrontoFatto ? (
                    <>
                      Di questi, <b>{scansione.orfaniReferenziati.toLocaleString("it")}</b>{" "}
                      ({peso(scansione.byteOrfaniReferenziati)}) sono <b>citati</b> da
                      progetti, versioni ripristinabili o pubblicazioni: cancellarli
                      romperebbe disegni veri.{" "}
                      <b>{scansione.orfaniNonReferenziati.toLocaleString("it")}</b>{" "}
                      ({peso(scansione.byteOrfaniNonReferenziati)}){" "}
                      <b>non sono stati trovati nelle fonti controllate</b> — che non è la
                      stessa cosa di «non li usa più nessuno»: le fonti controllate sono
                      quattro, e potrebbero non essere tutte.
                    </>
                  ) : (
                    <>
                      ⚠️ <b>Il confronto con i progetti non è riuscito</b>: non so quali di
                      questi siano ancora citati da un disegno vero e quali no. Senza
                      quella distinzione, <b>nessuno di questi oggetti va toccato</b>.
                    </>
                  )}
                </p>
              )}
              {scansione.elencoOrfani.length > 0 && (
                <details className="rounded-xl bg-adm-surface p-3">
                  <summary className="cursor-pointer text-[14px] leading-6">
                    <b>Elenco</b>: {scansione.elencoOrfani.length.toLocaleString("it")} chiavi
                    {scansione.elencoTroncato
                      ? ` su ${scansione.orfani.toLocaleString("it")} — l'elenco è TRONCATO`
                      : " (tutte)"}
                  </summary>
                  {/* ⚠️ Il troncamento si DICE anche qui dentro: chi apre
                      l'elenco e lo scorre fino in fondo deve trovare scritto
                      che finisce prima della fine, o conta quello che vede. */}
                  {scansione.elencoTroncato && (
                    <p className="mt-2 text-[14px] leading-6 text-adm-guasto">
                      ⚠️ Ne mancano{" "}
                      {(scansione.orfani - scansione.elencoOrfani.length).toLocaleString("it")}:
                      i numeri qui sopra li contano tutti, questo elenco no.
                    </p>
                  )}
                  <ul className="mt-2 space-y-1 text-[13px] leading-6">
                    {scansione.elencoOrfani.map((o) => (
                      <li key={o.chiave}>
                        <code>{o.chiave}</code> — {peso(o.peso)}{" "}
                        {scansione.confrontoFatto &&
                          (o.referenziata
                            ? "· citato"
                            : "· non trovato nelle fonti controllate")}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {scansione.completa && scansione.fantasmi > 0 && (
                <p>
                  <b>{scansione.fantasmi.toLocaleString("it")} righe</b> ({peso(scansione.byteFantasmi)}) sono
                  nel registro e <b>non</b> su R2: occupano quota senza esistere. Per
                  esempio <code className="text-[13px]">{scansione.esempiFantasmi[0]}</code>.
                </p>
              )}
              {scansione.orfani === 0 && scansione.fantasmi === 0 && scansione.completa && (
                <p>Registro e bucket coincidono.</p>
              )}
              {/* ⚠️ LA SCANSIONE VEDE UN BUCKET SOLO, E VA DETTO (9/8).
                  Le credenziali dell'applicazione sono legate al bucket di
                  Immaginia: gli altri bucket dell'account non li può nemmeno
                  elencare. Ma i 10 GB gratuiti si contano per ACCOUNT, quindi
                  il numero qui sopra è una PARTE del totale che conta per la
                  fattura. Senza questa riga il campo qui sotto — che chiede
                  «il totale dell'account» — verrebbe riempito con il numero di
                  un bucket solo, e nessuno se ne accorgerebbe. */}
              <p>
                ⚠️ Questo è <b>solo il bucket di Immaginia</b>: l&apos;applicazione gli
                altri non li vede. Se nell&apos;account ce ne sono, il loro spazio va
                <b> sommato a mano</b> nel campo qui sotto — i 10 GB gratuiti si
                contano per account.
              </p>
              {/* ⚠️ ANCHE QUESTA ERA DIVENTATA FALSA (10/8, trovata da Marco).
                  Dal 10/8 la scansione REGISTRA le pagine di elenco che ha
                  chiesto nel contatore Class A — è il difetto che avevamo
                  appena chiuso: prima quel costo si perdeva vicino al tetto.
                  Quindi «non ha scritto niente nei contatori» adesso è una
                  bugia, e per giunta nasconde proprio la correzione. */}
              <p className="text-adm-muted">
                ⚠️ Questa scansione <b>non ha modificato niente</b>: né su R2, né sul
                registro, né sui contatori dei <b>byte</b>. L&apos;unica cosa che ha
                scritto è il <b>costo di sé stessa</b>: {scansione.pagine.toLocaleString("it")}{" "}
                {scansione.pagine === 1 ? "elenco" : "elenchi"} nel contatore delle
                operazioni di scrittura ed elenco.
              </p>
            </div>
          )}

          {/* Il campo e la riapertura restano invece legati alle scritture
              CHIUSE: riaprire quando sono già aperte non vuol dire niente, e il
              numero da dichiarare serve solo in quel momento. */}
          {stato.scrittureBloccate && (
            <>
              <label className="block text-[14px] leading-6" htmlFor="gb-occupati">
                <b>Quanto spazio è già occupato su R2?</b> In gigabyte.
                <span className="mt-1 block text-[13px] text-adm-muted">
                  ⚠️ Il totale dell&apos;<b>account</b>, non del singolo bucket: i 10 GB
                  gratuiti si contano per account e qui i bucket sono più di uno.
                  Lo leggi su Cloudflare, alla voce R2.
                </span>
              </label>
              <input
                id="gb-occupati"
                inputMode="decimal"
                value={gb}
                onChange={(e) => setGb(e.target.value)}
                placeholder="per esempio 1,4"
                /* ⚠️ 16px: sotto questa misura Safari su iPhone ingrandisce la
                   pagina da solo quando il campo prende il fuoco. */
                className="w-full border border-adm-bordo bg-adm-surface px-3 py-2 text-[16px] leading-6"
              />
              <button
                type="button"
                disabled={inCorso || !numeroValido}
                onClick={() => void comanda(true)}
                className="inline-flex items-center gap-2 adm-btn adm-btn-primario disabled:opacity-50"
              >
                <Unlock className="size-4" aria-hidden />
                Apri le scritture
              </button>
            </>
          )}
        </div>
      )}

      {nota && (
        <p className="rounded-xl bg-adm-ok-soft px-4 py-3 text-[14.5px] leading-6 text-adm-ok">
          {nota}
        </p>
      )}

      {/* ── QUANDO I CONTATORI SI GONFIANO ──
          ⚠️ Prima non c'era niente qui, e l'unica uscita era una riga di SQL a
          mano sul database di produzione. Il riquadro mostrava il numero e non
          offriva nulla accanto. */}
      {stato?.ok && (
        <details className="rounded-xl border border-adm-bordo p-4">
          <summary className="cursor-pointer text-[15px] font-semibold">
            I contatori si sono gonfiati?
          </summary>
          <div className="mt-3 space-y-4 text-[14px] leading-6">
            <div className="space-y-2">
              <label htmlFor="ore-libera" className="block">
                <b>Libera le prenotazioni mai partite</b> più vecchie di
                <span className="text-adm-muted"> (ore)</span>
              </label>
              <p className="text-[13px] leading-6 text-adm-muted">
                Tocca solo le righe che hanno la prova scritta di non essere mai
                uscite verso R2. Le altre non le sfiora.
              </p>
              <input
                id="ore-libera"
                inputMode="numeric"
                value={ore}
                onChange={(e) => setOre(e.target.value)}
                className="w-32 rounded-lg border border-adm-bordo bg-adm-surface px-3 py-2 text-[16px] leading-6"
              />
              <button
                type="button"
                disabled={inCorso || !Number.isFinite(Number(ore))}
                onClick={() => void contatori({ azione: "libera", ore: Number(ore) })}
                className="adm-btn adm-btn-secondario ml-2 disabled:opacity-50"
              >
                Libera
              </button>
            </div>

            <div className="space-y-2 border-t border-adm-bordo pt-4">
              <p>
                <b>Riscrivi i contatori delle operazioni</b> coi numeri veri
              </p>
              <p className="text-[13px] leading-6 text-adm-muted">
                Li leggi su Cloudflare, alla voce R2, nella scheda del bucket:
                «Operazioni di classe A» e «Operazioni di classe B». Cloudflare è
                la fonte autorevole — il nostro conteggio è una previsione.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label="Operazioni di classe A"
                  inputMode="numeric"
                  placeholder="classe A"
                  value={classA}
                  onChange={(e) => setClassA(e.target.value)}
                  className="w-36 rounded-lg border border-adm-bordo bg-adm-surface px-3 py-2 text-[16px] leading-6"
                />
                <input
                  aria-label="Operazioni di classe B"
                  inputMode="numeric"
                  placeholder="classe B"
                  value={classB}
                  onChange={(e) => setClassB(e.target.value)}
                  className="w-36 rounded-lg border border-adm-bordo bg-adm-surface px-3 py-2 text-[16px] leading-6"
                />
                <button
                  type="button"
                  disabled={
                    inCorso ||
                    !Number.isFinite(Number(classA)) || classA.trim() === "" ||
                    !Number.isFinite(Number(classB)) || classB.trim() === ""
                  }
                  onClick={() =>
                    void contatori({
                      azione: "ridichiara",
                      classA: Number(classA),
                      classB: Number(classB),
                    })
                  }
                  className="adm-btn adm-btn-secondario disabled:opacity-50"
                >
                  Riscrivi
                </button>
              </div>
            </div>
          </div>
        </details>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={inCorso}
          onClick={() => void leggi()}
          className="inline-flex items-center gap-2 adm-btn adm-btn-secondario disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${inCorso ? "animate-spin" : ""}`} aria-hidden />
          Rileggi
        </button>
        {stato?.ok && !stato.scrittureBloccate && (
          <button
            type="button"
            disabled={inCorso}
            onClick={() => void comanda(false)}
            className="inline-flex items-center gap-2 adm-btn adm-btn-guasto disabled:opacity-50"
          >
            <Lock className="size-4" aria-hidden />
            Chiudi le scritture
          </button>
        )}
      </div>
    </div>
  );
};
