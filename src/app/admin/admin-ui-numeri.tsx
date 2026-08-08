"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I NUMERI (fase 3, 8/8) — card, scintilla, misuratore, area, barre
//
// Grafici in SVG scritto a mano, nessuna libreria: è la richiesta della fase 3,
// e vale anche come misura — una libreria di grafici pesa quanto tutto il
// pacchetto iniziale dell'editor.
//
// ⚠️ LA REGOLA CHE ATTRAVERSA TUTTO QUESTO FILE: un dato che non c'è si DICE.
// Ogni componente accetta `null` e allora mostra «—» con accanto il motivo,
// invece di uno zero. Uno zero è un'affermazione — «nessun utente si è
// iscritto» — e se il dato semplicemente non arriva, quell'affermazione è
// falsa. È la stessa ragione per cui il prototipo va tradotto e non copiato:
// i suoi numeri sono inventati, e qui dentro non ne entra nemmeno uno.
// ─────────────────────────────────────────────────────────────────────────────

const VUOTO = "Nessun dato disponibile";

/** Il percorso di una spezzata dentro un riquadro, con un margine che impedisce
 *  al tratto di essere tagliato a metà dai bordi. */
const percorso = (dati: number[], larghezza: number, altezza: number, bordo = 2) => {
  if (dati.length < 2) return "";
  const min = Math.min(...dati);
  const max = Math.max(...dati);
  // Tutti i valori uguali: linea piatta a metà, invece di una divisione per zero.
  const campo = max - min || 1;
  const passo = (larghezza - bordo * 2) / (dati.length - 1);
  return dati
    .map((v, i) => {
      const x = bordo + i * passo;
      const y = bordo + (1 - (v - min) / campo) * (altezza - bordo * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
};

/** Scintilla: l'andamento in miniatura dentro una card. Puramente decorativa —
 *  `aria-hidden`, perché il numero grande accanto dice già la stessa cosa e un
 *  lettore di schermo non deve sentirla due volte. */
export const Scintilla = ({ dati }: { dati: number[] }) => {
  if (dati.length < 2) return null;
  return (
    <svg className="adm-scintilla" viewBox="0 0 76 26" aria-hidden="true" focusable="false">
      <path d={percorso(dati, 76, 26)} fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
};

/** Card di un numero: etichetta, valore grande, variazione, scintilla.
 *  `valore={null}` = il server non lo espone ancora.
 *
 *  Con `onApri` diventa un COMANDO — nella console i contatori aprono la loro
 *  analitica — e allora porta `aria-expanded`, perche' chi ascolta deve sapere
 *  che quel numero apre qualcosa e se e' gia' aperto. Senza `onApri` resta un
 *  riquadro e basta: niente `tabIndex` su cose che non fanno niente. */
export const CardNumero = ({
  etichetta,
  valore,
  unita,
  variazione,
  andamento,
  nota,
  onApri,
  aperta,
  testId,
}: {
  etichetta: string;
  valore: string | number | null;
  unita?: string;
  variazione?: { testo: string; verso: "su" | "giu" };
  andamento?: number[];
  nota?: string;
  onApri?: () => void;
  aperta?: boolean;
  /** ⚠️ Serve a conservare gli identificativi che le prove gia' usano
   *  (`stat-users`, `stat-projects`…): sono in `test-analytics` e in
   *  `smoke-admin-piani` da prima di questo lavoro, e cambiarli renderebbe
   *  rosse due suite per una ragione di grafica. */
  testId?: string;
}) => {
  const Contenitore = onApri ? "button" : "div";
  const propsComando = onApri
    ? ({
        type: "button" as const,
        onClick: onApri,
        "aria-expanded": !!aperta,
        className: `adm-card adm-card-apribile${aperta ? " adm-card-aperta" : ""}`,
      } as const)
    : ({ className: "adm-card" } as const);
  return (
  <Contenitore {...propsComando} data-testid={testId} data-vuota={valore === null ? "1" : "0"}>
    <div className="adm-card-etichetta">
      {etichetta}
      {onApri && (
        <svg
          className="adm-card-freccia"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      )}
    </div>
    {valore === null ? (
      <>
        <div className="adm-card-valore adm-card-assente" aria-hidden="true">
          &mdash;
        </div>
        <div className="adm-card-piede">
          <span className="adm-meta">{nota || VUOTO}</span>
        </div>
      </>
    ) : (
      <>
        <div className="adm-card-valore adm-num">
          {valore}
          {unita && <span className="adm-card-unita">{unita}</span>}
        </div>
        {/* Il piede compare solo se ha qualcosa da dire. Senza questa guardia
          * una card con il solo numero teneva 26px di vuoto sotto, e in una fila
          * di cinque il vuoto si somma e si vede: e' quello che mi ha fatto
          * notare la fotografia della console. */}
        {(variazione || nota || andamento) && (
          <div className="adm-card-piede">
            {variazione ? (
              <span className={`adm-var adm-var-${variazione.verso}`}>
                <span aria-hidden="true">{variazione.verso === "su" ? "▲" : "▼"}</span>
                {variazione.testo}
              </span>
            ) : (
              <span className="adm-meta">{nota || ""}</span>
            )}
            {andamento && <Scintilla dati={andamento} />}
          </div>
        )}
      </>
    )}
  </Contenitore>
  );
};

/** Barra di consumo. Il gradiente viola→fucsia è riservato ai momenti AI: qui
 *  serve perché la barra che conta davvero è quella del budget dei modelli.
 *  `role="img"` con l'etichetta: la percentuale va SENTITA, non solo vista. */
export const Misuratore = ({
  valore,
  massimo,
  etichetta,
}: {
  valore: number | null;
  massimo: number;
  etichetta: string;
}) => {
  if (valore === null || massimo <= 0) {
    return (
      <p className="adm-meta" data-testid="misuratore-vuoto">
        {VUOTO}
      </p>
    );
  }
  // Oltre il 100% la barra si ferma al pieno: una barra che sborda dal suo
  // contenitore sembra un difetto grafico invece di uno sforamento.
  const quota = Math.max(0, Math.min(1, valore / massimo));
  return (
    <div
      className="adm-misuratore"
      role="img"
      aria-label={`${etichetta}: ${Math.round(quota * 100)} per cento`}
    >
      <div className="adm-misuratore-pieno" style={{ width: `${(quota * 100).toFixed(1)}%` }} />
    </div>
  );
};

/** Grafico ad area. L'area sotto la linea usa lo stesso percorso, chiuso in
 *  basso: due tracciati diversi divergerebbero al primo cambio. */
export const GraficoArea = ({
  dati,
  etichetta,
  altezza = 200,
}: {
  dati: number[];
  etichetta: string;
  altezza?: number;
}) => {
  if (dati.length < 2) {
    return (
      <p className="adm-vuoto" data-testid="grafico-vuoto">
        {VUOTO}
      </p>
    );
  }
  const L = 600;
  const linea = percorso(dati, L, altezza, 4);
  return (
    <svg
      className="adm-gr-area"
      viewBox={`0 0 ${L} ${altezza}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={etichetta}
    >
      <defs>
        <linearGradient id="adm-sfumatura-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--adm-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linea} L${L - 4},${altezza} L4,${altezza} Z`} fill="url(#adm-sfumatura-area)" />
      <path d={linea} fill="none" stroke="var(--adm-accent-text)" strokeWidth="2" />
    </svg>
  );
};

/** Grafico a barre orizzontali. Sotto i 560px l'etichetta va sopra la barra:
 *  in tre colonne strette il nome si taglia dopo due lettere. */
export const GraficoBarre = ({
  righe,
}: {
  righe: { etichetta: string; valore: number; testo?: string }[];
}) => {
  if (!righe.length) {
    return (
      <p className="adm-vuoto" data-testid="barre-vuoto">
        {VUOTO}
      </p>
    );
  }
  const massimo = Math.max(...righe.map((r) => r.valore)) || 1;
  return (
    <div className="adm-barre">
      {righe.map((r) => (
        <div className="adm-barra" key={r.etichetta}>
          <span className="adm-barra-nome" title={r.etichetta}>
            {r.etichetta}
          </span>
          <span className="adm-barra-pista">
            <span
              className="adm-barra-pieno"
              style={{ width: `${((r.valore / massimo) * 100).toFixed(1)}%` }}
            />
          </span>
          <span className="adm-barra-valore adm-num">{r.testo ?? r.valore}</span>
        </div>
      ))}
    </div>
  );
};
