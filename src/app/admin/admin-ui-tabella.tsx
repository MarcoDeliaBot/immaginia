"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA TABELLA (fase 3, 8/8)
//
// Intestazioni in monospazio maiuscoletto, e sotto i 720px SMETTE DI ESSERE UNA
// TABELLA: ogni riga diventa una scheda con l'etichetta della colonna accanto al
// valore. È il pattern del prototipo, e la parte che si dimentica sempre è che
// l'etichetta deve arrivare fino al CSS — sta in `data-label`, che la regola
// `::before` legge. Senza, sul telefono restano colonne di valori senza nome.
//
// ⚠️ Le colonne sono DATI, non JSX: chi la usa dichiara un elenco, e allora la
// versione a schede si genera da sola. Se il markup delle celle fosse scritto a
// mano schermata per schermata, il riflusso andrebbe rifatto ogni volta — ed è
// esattamente la copia-incolla che la fase 3 vieta.
// ─────────────────────────────────────────────────────────────────────────────

export interface Colonna<T> {
  chiave: string;
  intestazione: string;
  /** Come si disegna la cella. Senza, si stampa il valore grezzo. */
  cella?: (riga: T) => React.ReactNode;
  /** Numerica: incolonnata a destra e in cifre tabulari. */
  numerica?: boolean;
}

export const Tabella = <T,>({
  colonne,
  righe,
  chiaveRiga,
  onApri,
  vuoto = "Nessun dato disponibile",
  caricamento = false,
  etichetta,
}: {
  colonne: Colonna<T>[];
  righe: T[];
  chiaveRiga: (riga: T) => string;
  /** Se c'è, la riga si apre — col clic e con Invio. */
  onApri?: (riga: T) => void;
  vuoto?: string;
  caricamento?: boolean;
  etichetta: string;
}) => {
  if (caricamento) {
    return (
      <div className="adm-tabella-stato" data-testid="tabella-caricamento" aria-live="polite">
        <span className="adm-girello" aria-hidden="true" />
        Sto caricando…
      </div>
    );
  }
  if (!righe.length) {
    return (
      <div className="adm-tabella-stato" data-testid="tabella-vuota">
        {vuoto}
      </div>
    );
  }
  return (
    <div className="adm-tabella-giro">
      <table className="adm-tabella" data-testid="adm-tabella">
        <caption className="adm-sr">{etichetta}</caption>
        <thead>
          <tr>
            {colonne.map((c) => (
              <th key={c.chiave} className={c.numerica ? "adm-num-col" : undefined} scope="col">
                {c.intestazione}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {righe.map((r) => (
            <tr
              key={chiaveRiga(r)}
              data-testid="adm-riga"
              // Una riga che si apre è un comando: deve essere raggiungibile da
              // tastiera e dirlo. Senza `onApri` resta una riga e basta, senza
              // `tabIndex` fasulli che farebbero fermare il cursore su niente.
              {...(onApri
                ? {
                    tabIndex: 0,
                    role: "button",
                    className: "adm-riga-apribile",
                    onClick: () => onApri(r),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onApri(r);
                      }
                    },
                  }
                : {})}
            >
              {colonne.map((c, i) => (
                <td
                  key={c.chiave}
                  // Sotto i 720px questa etichetta diventa il nome del campo
                  // dentro la scheda. La prima cella non la porta: è il titolo.
                  data-label={c.intestazione}
                  className={
                    [c.numerica ? "adm-num-col" : "", i === 0 ? "adm-cella-prima" : ""]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                >
                  {c.cella ? c.cella(r) : String((r as Record<string, unknown>)[c.chiave] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
