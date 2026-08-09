"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I MATTONI DELLA CONSOLE (fase 3, 8/8) — segnali, pannello, interruttore
//
// Sono COMPONENTI, non copie incollate schermata per schermata: è la richiesta
// esplicita della fase 3. Ognuno prende i dati come proprietà e non sa da dove
// vengono, così la fase 4 può collegarli al server senza riaprirli.
//
// ── GLI STATI SI VEDONO TUTTI INSIEME ──
// Ogni comando interattivo qui dentro risponde anche a una classe `is-*`
// (`is-hover`, `is-focus`, `is-active`) oltre che alla pseudo-classe vera. Non
// è un vezzo: senza, l'unico modo di guardare lo stato «premuto» è tenere il
// dito sul mouse, e una prova automatica non può verificarlo affatto. La pagina
// `/dev/admin-ui` li rende tutti in colonna, e `smoke-admin-ui` li misura.
// ─────────────────────────────────────────────────────────────────────────────

type Tono = "neutro" | "ok" | "allerta" | "guasto" | "accento";

/** Pastiglia: un'etichetta di contesto, non un dato. Maiuscoletto e monospazio. */
export const Pastiglia = ({
  children,
  tono = "neutro",
  ...resto
}: { children: React.ReactNode; tono?: Tono } & React.HTMLAttributes<HTMLSpanElement>) => (
  <span className={`adm-pill adm-tono-${tono}`} {...resto}>
    {children}
  </span>
);

/** Contrassegno di stato: pallino + parola. Il pallino prende il colore del
 *  testo, quindi non aggiunge un secondo significato da decifrare. */
export const Contrassegno = ({
  children,
  tono = "neutro",
  pallino = true,
}: {
  children: React.ReactNode;
  tono?: Tono;
  pallino?: boolean;
}) => (
  <span className={`adm-badge adm-tono-${tono}`}>
    {pallino && <span className="adm-pallino" aria-hidden="true" />}
    {children}
  </span>
);

/** Filtro: un chip che si accende. `aria-pressed` perché è un interruttore a
 *  due stati, non un collegamento — un lettore di schermo deve sentire che è
 *  premuto, non solo vedere che è viola. */
export const Filtro = ({
  children,
  attivo,
  onClick,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  attivo: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    className={`adm-chip ${attivo ? "adm-chip-acceso" : ""} ${className}`.trim()}
    aria-pressed={attivo}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </button>
);

/** Pannello: il contenitore di tutto. `spaziatura={false}` per le tabelle, che
 *  arrivano fino al bordo — la loro spaziatura ce l'hanno nelle celle. */
export const Pannello = ({
  titolo,
  nota,
  azione,
  spaziatura = true,
  children,
  ...resto
}: {
  titolo?: React.ReactNode;
  nota?: React.ReactNode;
  azione?: React.ReactNode;
  spaziatura?: boolean;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`adm-pannello ${spaziatura ? "" : "adm-pannello-nudo"}`.trim()} {...resto}>
    {(titolo || azione) && (
      <div className="adm-pannello-testa">
        <div>
          {titolo && <h3>{titolo}</h3>}
          {nota && <span className="adm-meta">{nota}</span>}
        </div>
        {azione}
      </div>
    )}
    {children}
  </div>
);

/** Interruttore per un flag. Ha SEI stati e non due:
 *  spento · acceso · sotto il dito · in salvataggio · spento a chiave · fallito.
 *  «In salvataggio» esiste perché un flag scrive sul server: senza, chi lo
 *  preme due volte credendo di averlo mancato manda due richieste. */
export const Interruttore = ({
  acceso,
  onChange,
  etichetta,
  descrizione,
  stato = "pronto",
  disabled,
}: {
  acceso: boolean;
  onChange?: (v: boolean) => void;
  etichetta: string;
  descrizione?: string;
  stato?: "pronto" | "salvataggio" | "errore";
  disabled?: boolean;
}) => {
  const bloccato = disabled || stato === "salvataggio";
  return (
    <div className="adm-flag" data-stato={stato}>
      <div className="adm-flag-testo">
        <b>{etichetta}</b>
        {descrizione && <p>{descrizione}</p>}
        {stato === "errore" && (
          <p className="adm-flag-errore" role="status">
            Non salvato. Riprova.
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={acceso}
        aria-label={etichetta}
        aria-busy={stato === "salvataggio"}
        disabled={bloccato}
        className="adm-switch"
        onClick={() => onChange?.(!acceso)}
      />
    </div>
  );
};
