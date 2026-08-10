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
import { AlertTriangle, CheckCircle2, CreditCard } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";

export interface StatoAbbonamentiUI {
  venditeAccese: boolean;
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
  recessi: {
    id: string;
    email: string | null;
    tipo: string;
    quando: string;
    giorniRimasti: number;
  }[];
}

/** Byte in una forma che si legge a colpo d'occhio. */
const gb = (byte: number): string =>
  `${(byte / (1024 * 1024 * 1024)).toLocaleString("it-IT", { maximumFractionDigits: 1 })} GiB`;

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
    recessi: Array.isArray(d.recessi) ? d.recessi : [],
  };
};

export const AdminAbbonamenti = ({ dati: grezzi }: { dati: StatoAbbonamentiUI | null }) => (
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
            : "Le vendite sono spente: nessuno può comprare."}
        </Riga>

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
            ok={!dati.recessi.some((r) => r.giorniRimasti < 0)}
            testId="abbonamenti-recessi"
          >
            {dati.recessi.length === 0
              ? "Nessuna richiesta aperta."
              : dati.recessi.some((r) => r.giorniRimasti < 0)
                ? `${dati.recessi.filter((r) => r.giorniRimasti < 0).length} richieste OLTRE i 14 giorni di legge.`
                : `${dati.recessi.length} richieste aperte, tutte entro i termini.`}
          </Riga>
          {dati.recessi.length > 0 && (
            <ul className="mt-1 space-y-1" data-testid="recessi-elenco">
              {dati.recessi.slice(0, 10).map((r) => (
                <li key={r.id} className="text-[14px] text-adm-muted">
                  <span className="tabular-nums">{r.quando}</span> · {r.tipo}
                  {r.email ? ` · ${r.email}` : ""} ·{" "}
                  <span className={r.giorniRimasti < 0 ? "font-semibold text-adm-danger" : ""}>
                    {r.giorniRimasti < 0
                      ? `in ritardo di ${-r.giorniRimasti} giorni`
                      : `${r.giorniRimasti} giorni al termine`}
                  </span>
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
