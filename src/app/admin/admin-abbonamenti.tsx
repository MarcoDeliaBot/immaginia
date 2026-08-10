"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO «PAGAMENTI» DELLA CONSOLE (10/8)
//
// ── PERCHÉ ESISTE ──
// Prima di oggi `/admin` aveva trentasei file e **nessuno parlava di soldi**.
// Non è una comodità mancante: è la ragione per cui ogni guasto del percorso di
// pagamento era invisibile. Quel percorso è scritto apposta per non fallire mai
// rumorosamente — un incasso non si perde per un premio non applicato o per una
// mail non spedita — e la stessa scelta che protegge l'incasso nasconde tutto il
// resto. Con zero clienti va bene; col primo cliente ogni difetto lo scopre lui.
//
// ── TRE COSE, E BASTA ──
// Un pannello che dice tutto non lo guarda nessuno. Qui ci sono le tre che
// cambiano una decisione:
//   · **quanti abbonati e in che stato** — se il webhook smette di scrivere,
//     questo numero resta fermo, ed è la spia più semplice che esista;
//   · **le conferme d'ordine non partite** — è un obbligo di legge, e la colonna
//     esisteva dal 9/8 senza che nessuno la leggesse;
//   · **gli otto Price ID** — mancanti o duplicati. Un identificativo incollato
//     nella variabile sbagliata addebita la fascia sbagliata, in silenzio.
//
// ⚠️ I colori passano dai token `--adm-`, mai un esadecimale qui dentro: è la
// regola della console, e i token in oklch vivono in `admin-tema.css`.
// ─────────────────────────────────────────────────────────────────────────────
import * as React from "react";
import { AlertTriangle, CheckCircle2, CreditCard } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";
import { adminHeaders } from "./admin-types";

export interface StatoAbbonamentiUI {
  venditeAccese: boolean;
  /** La modalità EFFETTIVA, letta dalla variabile d'ambiente sul server. */
  modalita: {
    effettiva: string;
    grezzo: string | null;
    assente: boolean;
    ripiegata: boolean;
    variabile: string;
  };
  totale: number;
  perStato: { stato: string; quanti: number }[];
  confermeMancanti: { id: string; quando: string; email: string | null; piano: string | null }[];
  prezzi: {
    mancanti: string[];
    duplicati: string[][];
    presenti: number;
    attese: number;
  };
  capacita: {
    byteOccupati: number;
    bacinoGratuito: number;
    impegnataDagliAbbonati: number;
    capacitaTotale: number;
    margine: number;
    abbonati: { pro: number; ultra: number };
    costoMensileDollari: number;
    aiBase: number;
    aiImpegnata: number;
  } | null;
  recessi:
    | {
        id: string;
        email: string | null;
        tipo: string;
        quando: string;
        giorniRimasti: number;
      }[]
    | null;
}

/**
 * Byte in una forma che si legge a colpo d'occhio.
 *
 * ⚠️ L'unità si sceglie sul valore, e non è un vezzo grafico: con i GiB fissi i
 * 22 MB davvero occupati in produzione si leggevano **«0 GiB»**, cioè il
 * numero che esiste per dire quanto spazio c'è diceva «non c'è niente».
 * Misurato sul sito il 10/8. Uno zero arrotondato è indistinguibile da uno zero
 * vero, e questa è la riga da cui si decide se il prodotto sta per finire lo
 * spazio: sotto il GiB si passa ai MiB, sotto il MiB ai KiB.
 */
const gb = (byte: number): string => {
  const n = typeof byte === "number" && Number.isFinite(byte) && byte > 0 ? byte : 0;
  const G = 1024 * 1024 * 1024;
  const M = 1024 * 1024;
  const num = (v: number, d: number) => v.toLocaleString("it-IT", { maximumFractionDigits: d });
  if (n >= G) return `${num(n / G, 1)} GiB`;
  if (n >= M) return `${num(n / M, 0)} MiB`;
  // Lo zero esatto tiene l'unità: nella frase della capacità si legge meglio,
  // ed è l'unico caso in cui «0 GiB» non nasconde niente.
  return n > 0 ? `${num(Math.max(1, n / 1024), 0)} KiB` : "0 GiB";
};

const Riga = ({
  ok,
  children,
  testId,
}: {
  ok: boolean;
  children: React.ReactNode;
  testId?: string;
}) => (
  <p
    data-testid={testId}
    data-ok={ok ? "1" : "0"}
    className="flex items-start gap-2 text-[15px] leading-6"
  >
    {ok ? (
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-adm-ok" />
    ) : (
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-adm-danger" />
    )}
    <span className={ok ? "text-adm-fg" : "font-semibold text-adm-danger"}>{children}</span>
  </p>
);

/**
 * ⚠️ SI NORMALIZZA QUELLO CHE ARRIVA, E NON E' PRUDENZA GENERICA.
 *
 * La prima stesura leggeva `dati.confermeMancanti.length` direttamente. Una
 * risposta di forma inattesa — misurato in prova: un elenco al posto
 * dell'oggetto — faceva alzare il disegno e **spegneva l'INTERA pagina
 * `/admin`**: nessun contatore, nessun feedback, nessuna moderazione. Cioe' il
 * pannello nato per rendere visibili i guasti li nascondeva tutti.
 *
 * Un blocco della console degrada, non abbatte: se non capisce quello che ha
 * ricevuto lo dice, e il resto della pagina resta in piedi.
 */
const normalizza = (d: StatoAbbonamentiUI | null): StatoAbbonamentiUI | null => {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  return {
    venditeAccese: d.venditeAccese === true,
    // ⚠️ Se la risposta non porta la modalità si mostra «spente»: è la stessa
    // regola del server, e un pannello che in caso di dubbio dicesse «aperte»
    // sarebbe la bugia peggiore di questa schermata.
    modalita: {
      effettiva:
        typeof d.modalita?.effettiva === "string" ? d.modalita.effettiva : "spente",
      grezzo: typeof d.modalita?.grezzo === "string" ? d.modalita.grezzo : null,
      assente: d.modalita?.assente !== false,
      ripiegata: d.modalita?.ripiegata === true,
      variabile:
        typeof d.modalita?.variabile === "string" ? d.modalita.variabile : "MODALITA_VENDITE",
    },
    totale: Number.isFinite(d.totale) ? d.totale : 0,
    perStato: Array.isArray(d.perStato) ? d.perStato : [],
    confermeMancanti: Array.isArray(d.confermeMancanti) ? d.confermeMancanti : [],
    prezzi: {
      mancanti: Array.isArray(d.prezzi?.mancanti) ? d.prezzi.mancanti : [],
      duplicati: Array.isArray(d.prezzi?.duplicati) ? d.prezzi.duplicati : [],
      presenti: Number.isFinite(d.prezzi?.presenti) ? d.prezzi.presenti : 0,
      attese: Number.isFinite(d.prezzi?.attese) ? d.prezzi.attese : 0,
    },
    capacita:
      d.capacita && typeof d.capacita === "object" ? d.capacita : null,
    // ⚠️ Qui `null` si CONSERVA: è la risposta «il registro non risponde», e
    // degradarla a elenco vuoto rimetterebbe in piedi la bugia rassicurante.
    recessi: Array.isArray(d.recessi) ? d.recessi : null,
  };
};

/**
 * «Gestita»: segna che la richiesta è stata evasa.
 *
 * ⛔ **Non rimborsa.** Il denaro si è mosso a mano su Stripe, e questo pulsante
 * dice soltanto che è successo. Automatizzare un movimento di denaro è una cosa
 * che si decide, non che si aggiunge di passaggio.
 *
 * ⚠️ E se la chiusura fallisce lo **dice**: un pulsante che si spegne in
 * silenzio farebbe credere di aver chiuso una pratica che è rimasta aperta,
 * mentre il termine di legge continua a correre.
 */
const ChiudiRecesso = ({
  id,
  adminKey,
  onFatto,
}: {
  id: string;
  adminKey?: string;
  onFatto?: () => void;
}) => {
  const [stato, setStato] = React.useState<"pronto" | "invio" | "errore">("pronto");
  return (
    <button
      type="button"
      data-testid={`recesso-chiudi-${id}`}
      disabled={stato === "invio"}
      onClick={async () => {
        setStato("invio");
        const r = await fetch(`/api/admin/recesso/${encodeURIComponent(id)}/chiudi`, {
          method: "POST",
          headers: adminHeaders(adminKey ?? "", true),
        }).catch(() => null);
        if (r?.ok) {
          onFatto?.();
          return;
        }
        setStato("errore");
      }}
      className="min-h-11 rounded-xl border border-adm-border bg-adm-surface px-3 text-[14px] font-medium text-adm-fg transition hover:bg-adm-surface-2 disabled:opacity-50"
    >
      {stato === "invio" ? "…" : stato === "errore" ? "non chiusa, riprova" : "gestita"}
    </button>
  );
};

export const AdminAbbonamenti = ({
  dati: grezzi,
  adminKey,
  onCambiato,
}: {
  dati: StatoAbbonamentiUI | null;
  adminKey?: string;
  onCambiato?: () => void;
}) => (
  ((dati) => (
  <AdminBlocco
    testId="admin-abbonamenti"
    titolo="Pagamenti"
    sottotitolo="Abbonati, conferme d'ordine dovute e prezzi configurati."
    conteggio={dati?.totale ?? 0}
    suffisso="abbonati"
    tono={dati?.confermeMancanti.length || dati?.prezzi.mancanti.length ? "attesa" : "neutro"}
    testIdConteggio="abbonamenti-totale"
  >
    {!dati ? (
      <p className="adm-stato-vuoto">Non riesco a leggere lo stato dei pagamenti.</p>
    ) : (
      <div className="space-y-4">
        {/* ── LE VENDITE SONO ACCESE? ──
            La prima riga, perché cambia il significato di tutte le altre: a
            vendite spente zero abbonati è la normalità, ad accese è un allarme. */}
        <Riga ok={!dati.venditeAccese} testId="abbonamenti-interruttore">
          {dati.venditeAccese
            ? "Le vendite sono ACCESE."
            : dati.modalita.effettiva === "collaudo"
              ? "Vendite in COLLAUDO: il pubblico non compra, la cassa si apre solo per te."
              : "Le vendite sono spente: nessuno può comprare."}
        </Riga>

        {/* ── ⚠️ DA DOVE VIENE QUELLO STATO (10/8) ─────────────────────────
            Dal 10/8 la modalità è una variabile d'ambiente, non una riga di
            codice: si gira su Vercel e non lascia traccia in un commit. Senza
            questa riga, «le vendite sono spente» sarebbe una frase senza una
            causa visibile — e soprattutto un valore **scritto male** si
            comporta esattamente come uno non impostato. Sono due situazioni
            identiche a vedersi e opposte da correggere. */}
        <p className="text-[14px] leading-6 text-adm-muted" data-testid="abbonamenti-modalita">
          <code className="font-mono">{dati.modalita.variabile}</code>{" "}
          {dati.modalita.assente ? (
            <>non è impostata → <strong>spente</strong></>
          ) : dati.modalita.ripiegata ? (
            <span className="font-semibold text-adm-danger">
              vale «{dati.modalita.grezzo}», che non è un valore valido → si è chiuso per
              sicurezza (<strong>spente</strong>). I valori ammessi sono spente, collaudo,
              aperte.
            </span>
          ) : (
            <>vale <strong>{dati.modalita.effettiva}</strong></>
          )}
        </p>

        <div>
          <p className="text-[14px] font-semibold text-adm-muted">Abbonamenti</p>
          {dati.perStato.length === 0 ? (
            <p className="mt-1 text-[15px] text-adm-muted" data-testid="abbonamenti-nessuno">
              Nessun abbonamento in tabella.
            </p>
          ) : (
            <ul className="mt-1 space-y-1" data-testid="abbonamenti-stati">
              {dati.perStato.map((r) => (
                <li key={r.stato} className="text-[15px] text-adm-fg">
                  <span className="tabular-nums font-semibold">{r.quanti}</span> · {r.stato}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ── LE CONFERME D'ORDINE ──
            Ogni riga qui è un obbligo dell'art. 51 c. 7 del Codice del Consumo
            che non abbiamo adempiuto: la conferma va data su supporto durevole
            al più tardi prima che il servizio cominci. */}
        <div>
          <p className="text-[14px] font-semibold text-adm-muted">
            Conferme d&apos;ordine non partite
          </p>
          <Riga
            ok={dati.confermeMancanti.length === 0}
            testId="abbonamenti-conferme"
          >
            {dati.confermeMancanti.length === 0
              ? "Nessuna: tutte le conferme risultano spedite."
              : `${dati.confermeMancanti.length} ordini senza conferma spedita — è un obbligo di legge.`}
          </Riga>
          {dati.confermeMancanti.length > 0 && (
            <ul className="mt-1 space-y-1">
              {dati.confermeMancanti.slice(0, 10).map((c) => (
                <li key={c.id} className="text-[14px] text-adm-muted">
                  <span className="tabular-nums">{c.quando}</span>
                  {c.email ? ` · ${c.email}` : ""}
                  {c.piano ? ` · ${c.piano}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ── I PREZZI ──
            `prezziDuplicatiIn` e la risoluzione delle fasce esistevano da giorni
            **senza un solo chiamante**: qui diventano una cosa che si vede. */}
        <div>
          <p className="text-[14px] font-semibold text-adm-muted">Prezzi su Stripe</p>
          <Riga
            ok={dati.prezzi.mancanti.length === 0}
            testId="abbonamenti-prezzi-mancanti"
          >
            {dati.prezzi.mancanti.length === 0
              ? `Tutte le fasce hanno il loro prezzo (${dati.prezzi.presenti}/${dati.prezzi.attese} variabili).`
              : `Fasce senza prezzo: ${dati.prezzi.mancanti.join(" · ")}`}
          </Riga>
          <Riga
            ok={dati.prezzi.duplicati.length === 0}
            testId="abbonamenti-prezzi-duplicati"
          >
            {dati.prezzi.duplicati.length === 0
              ? "Nessun identificativo ripetuto in due variabili."
              : `Stesso identificativo in più variabili: ${dati.prezzi.duplicati
                  .map((g) => g.join(" = "))
                  .join(" · ")}`}
          </Riga>
        </div>

        {/* ── LA CAPACITÀ (10/8) ──
            Occupato e capacità sono due cose diverse, e stanno vicine apposta:
            R2 fattura l'occupato, il modello dice quanto possiamo accettare. Il
            margine fra i due è l'unico numero che risponde a «quanto manca
            prima che qualcuno venga bloccato». */}
        {dati.capacita && (
          <div data-testid="abbonamenti-capacita">
            <p className="text-[14px] font-semibold text-adm-muted">Capacità</p>
            <ul className="mt-1 space-y-1 text-[15px] text-adm-fg">
              <li>
                Occupato:{" "}
                <span className="font-semibold tabular-nums" data-testid="cap-occupato">
                  {gb(dati.capacita.byteOccupati)}
                </span>
              </li>
              <li>
                Capacità totale:{" "}
                <span className="font-semibold tabular-nums" data-testid="cap-totale">
                  {gb(dati.capacita.capacitaTotale)}
                </span>{" "}
                <span className="text-adm-muted">
                  ({gb(dati.capacita.bacinoGratuito)} di bacino gratuito +{" "}
                  {gb(dati.capacita.impegnataDagliAbbonati)} venduti a{" "}
                  {dati.capacita.abbonati.pro} Pro e {dati.capacita.abbonati.ultra} Ultra)
                </span>
              </li>
              <li>
                Margine residuo:{" "}
                <span className="font-semibold tabular-nums" data-testid="cap-margine">
                  {gb(dati.capacita.margine)}
                </span>
              </li>
              <li>
                Costo R2 stimato:{" "}
                <span className="font-semibold tabular-nums" data-testid="cap-costo">
                  {dati.capacita.costoMensileDollari.toLocaleString("it-IT", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  $/mese
                </span>{" "}
                <span className="text-adm-muted">
                  (sullo spazio occupato, non sulla capacità: i primi 10 GB sono inclusi)
                </span>
              </li>
              <li className="text-adm-muted">
                Operazioni AI: {dati.capacita.aiBase.toLocaleString("it-IT")} di base +{" "}
                {dati.capacita.aiImpegnata.toLocaleString("it-IT")} vendute
              </li>
            </ul>
          </div>
        )}

        {/* ── RECESSI E RIMBORSI ──
            I Termini promettono il rimborso entro 14 giorni. ⚠️ Il denaro NON si
            muove da qui: si esegue su Stripe. Questo elenco serve ad accorgersi
            che un termine di legge sta per scadere. */}
        <div>
          <p className="text-[14px] font-semibold text-adm-muted">
            Richieste di recesso e rimborso
          </p>
          <Riga
            ok={dati.recessi !== null && !dati.recessi.some((r) => r.giorniRimasti < 0)}
            testId="abbonamenti-recessi"
          >
            {/* ⚠️ Tre risposte, non due: la terza è «non lo so». Un registro
                muto e un registro vuoto dicevano la stessa frase, e la frase
                era quella tranquilla. */}
            {dati.recessi === null
              ? "Il registro dei recessi NON risponde: probabilmente la migrazione non è stata eseguita. Finché è così una richiesta di rimborso può arrivare e non essere registrata."
              : dati.recessi.length === 0
                ? "Nessuna richiesta aperta."
                : dati.recessi.some((r) => r.giorniRimasti < 0)
                  ? `${dati.recessi.filter((r) => r.giorniRimasti < 0).length} richieste OLTRE i 14 giorni di legge.`
                  : `${dati.recessi.length} richieste aperte, tutte entro i termini.`}
          </Riga>
          {dati.recessi !== null && dati.recessi.length > 0 && (
            <ul className="mt-1 space-y-1" data-testid="recessi-elenco">
              {dati.recessi.slice(0, 10).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 text-[14px] text-adm-muted">
                  <span className="tabular-nums">{r.quando}</span> · {r.tipo}
                  {r.email ? ` · ${r.email}` : ""} ·{" "}
                  <span className={r.giorniRimasti < 0 ? "font-semibold text-adm-danger" : ""}>
                    {r.giorniRimasti < 0
                      ? `in ritardo di ${-r.giorniRimasti} giorni`
                      : `${r.giorniRimasti} giorni al termine`}
                  </span>
                  <ChiudiRecesso id={r.id} adminKey={adminKey} onFatto={onCambiato} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="flex items-start gap-2 text-[14px] leading-6 text-adm-muted">
          <CreditCard className="mt-0.5 size-4 shrink-0" />
          <span>
            Il rimborso di un pagamento <strong>non si fa da qui</strong>: si esegue
            sul cruscotto Stripe. Questa pagina serve ad accorgersi che serve.
          </span>
        </p>
      </div>
    )}
  </AdminBlocco>
  ))(normalizza(grezzi))
);
