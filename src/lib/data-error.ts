// ─────────────────────────────────────────────────────────────────────────────
// «NON E' RIUSCITO» CONTRO «NON C'E' IL SERVIZIO» (27/7).
//
// ── LO STESSO DIFETTO, DALL'ALTRA PARTE ──
// Il controllo di salute buttava via l'errore con un `catch {}`. I lettori di
// dati facevano l'equivalente:
//
//   if (!response.ok) throw new Error("Failed to fetch projects");
//
// Il server rispondeva 503 spiegando che il database non era raggiungibile, e
// quella spiegazione veniva scartata sulla soglia. Da fuori: tre scritte
// identiche e mute che sembravano tre guasti diversi, mentre era uno solo.
//
// ── PERCHE' LA DISTINZIONE CAMBIA COSA FA LA PERSONA ──
// «Non e' riuscito a caricare i progetti» fa pensare che i progetti siano
// rotti — e chi ci ha dentro un mese di lavoro si spaventa. «Il servizio dati
// non risponde adesso» dice la verita': non c'e' niente da riparare da parte
// sua, e non c'e' niente da perdere.
//
// ── QUELLO CHE NON SI MOSTRA ──
// Il MOTIVO tecnico (quota superata, credenziali rifiutate) resta su
// `/api/health`, che si legge con `curl`. A chi usa il programma non serve
// sapere come e' fatto il contratto con il fornitore del database, e scriverlo
// nell'interfaccia sarebbe un modo di far pesare su di lui un problema che non
// gli appartiene.
// ─────────────────────────────────────────────────────────────────────────────

/** Un errore di caricamento che sa distinguere il servizio giu' dal resto. */
export class DataError extends Error {
  /** Vero quando a mancare e' il servizio dati, non questa singola richiesta. */
  readonly serviceDown: boolean;
  readonly status: number;

  constructor(message: string, status: number, serviceDown: boolean) {
    super(message);
    this.name = "DataError";
    this.status = status;
    this.serviceDown = serviceDown;
  }
}

/**
 * Trasforma una risposta fallita in un errore che dice cosa e' successo.
 *
 * Il corpo si legge dentro un `try`: una risposta 503 puo' benissimo arrivare
 * senza JSON — da un proxy, da un gateway, da una pagina di errore
 * dell'infrastruttura — e in quel caso lo stato basta a saperlo.
 */
export const dataErrorFrom = async (
  response: Response,
  fallback: string,
): Promise<DataError> => {
  let serviceDown = response.status === 503;
  try {
    const body = (await response.clone().json()) as { error?: unknown };
    if (body?.error === "db-unavailable") serviceDown = true;
  } catch {
    // Nessun JSON: lo stato e' l'unica cosa che sappiamo, ed e' abbastanza.
  }
  return new DataError(fallback, response.status, serviceDown);
};

/**
 * Il servizio dati e' giu'?
 *
 * Accetta `unknown` perche' e' cio' che arriva da React Query: un `catch` puo'
 * ricevere qualunque cosa, e pretendere un tipo qui vorrebbe dire castare al
 * volo in ogni componente che lo usa.
 */
export const isServiceDown = (error: unknown): boolean =>
  error instanceof DataError && error.serviceDown;
