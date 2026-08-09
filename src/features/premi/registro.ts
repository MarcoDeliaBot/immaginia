// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DEGLI INVITI SI SCRIVE IN CODA, NON SI CORREGGE (blocco L6, 8/8)
//
// ── COS'ERA, E PERCHÉ NON BASTAVA ──
// `premio_uso` aveva una colonna `pagato`, e il webhook faceva
// `UPDATE ... SET "pagato" = true`. Funziona finché la storia va in un verso
// solo. Non ci va:
//
//   · un pagamento **rimborsato** o contestato deve togliere il premio, e con
//     una colonna booleana l'unico modo è riscriverla — cioè cancellare il
//     fatto che quel mese era stato riconosciuto;
//   · nessuno può più dire **quando** una segnalazione è diventata pagante:
//     `createdAt` è la data dell'uso del codice, non del pagamento;
//   · e se un giorno un conto non torna — «questa persona dice di avere sei
//     mesi e il sistema ne conta quattro» — non c'è niente da leggere. Un
//     premio è un impegno verso qualcuno: quando lo si contesta, «fidati del
//     numero» non è una risposta.
//
// ── COS'È ADESSO ──
// Una riga per **fatto avvenuto**, mai modificata e mai cancellata. Lo stato di
// un invito è il **suo ultimo fatto**; il totale dei mesi si ricalcola da lì,
// come già si faceva per il resto dei premi («il totale si ricalcola, non si
// accumula», `lib/server/premi.ts`).
//
// ⚠️ L'ORDINE LO DÀ UN CONTATORE, NON L'OROLOGIO. Due fatti nello stesso
// millisecondo sono possibili — il webhook di Stripe consegna in parallelo — e
// con un `ORDER BY at` due righe pari si ordinerebbero a caso: lo stato di un
// premio diventerebbe non deterministico. La chiave primaria è una sequenza,
// che è crescente per costruzione.
// ─────────────────────────────────────────────────────────────────────────────

// ── ⚠️ E LA SPESA NON STA QUI DENTRO (9/8) ───────────────────────────────────
// Chi cerca il quarto fatto — «speso», i mesi incassati in un buono — lo trova
// in `premio_speso` (migrazione v50), non fra questi. Non e' una svista.
//
// Questo e' il registro **degli inviti**: ogni riga appartiene a un `usoId`, e
// lo stato di un invito e' il suo ultimo fatto. Una spesa non appartiene a
// nessun invito — si spende un saldo, che viene anche dalle segnalazioni beta —
// e infilarla qui avrebbe l'effetto **rovesciato**: l'ultimo fatto di
// quell'invito diventerebbe `speso`, `ePagante` risponderebbe di no, e il mese
// maturato sparirebbe. Spendere un mese ne cancellerebbe un altro.
// ─────────────────────────────────────────────────────────────────────────────

/** I fatti che si possono registrare su un invito. */
export const TIPI_EVENTO = ["usato", "pagato", "annullato"] as const;
export type TipoEvento = (typeof TIPI_EVENTO)[number];

export const eTipoEvento = (v: unknown): v is TipoEvento =>
  typeof v === "string" && (TIPI_EVENTO as readonly string[]).includes(v);

/**
 * Un fatto vale la pena di essere scritto?
 *
 * ⚠️ **Un fatto ripetuto non è un errore**: Stripe riconsegna gli eventi, e un
 * `pagato` che arriva due volte deve essere un nulla di fatto, non un rifiuto.
 * Rifiutarlo farebbe rispondere male al webhook, che ritenterebbe ancora.
 *
 * ⚠️ E non si scrive **niente prima di `usato`**: un `pagato` su un invito che
 * non esiste vorrebbe dire che qualcuno ha pagato senza aver mai usato un
 * codice. Non è un premio da riconoscere, è un dato sbagliato da non
 * seppellire in coda a un registro che nessuno rilegge.
 */
export const vaScritto = (
  precedente: TipoEvento | null,
  nuovo: TipoEvento,
): boolean => {
  if (nuovo === "usato") return precedente === null;
  if (precedente === null) return false;
  return precedente !== nuovo;
};

/** Un invito conta come pagante? Lo dice il suo ultimo fatto, e basta quello. */
export const ePagante = (ultimo: TipoEvento | null): boolean => ultimo === "pagato";

/**
 * Lo stato di un invito, letti i suoi fatti **in ordine di sequenza**.
 *
 * Sta qui e non solo nel database perché è la regola, e una regola provata da
 * nessuna parte è una regola che nessuno può contestare. La query fa la stessa
 * cosa su grande scala (`DISTINCT ON`), e un cancello controlla che continui a
 * ordinare per sequenza e non per data.
 */
export const statoDiUnInvito = (
  eventi: { tipo: TipoEvento; seq: number }[],
): TipoEvento | null => {
  let ultimo: TipoEvento | null = null;
  let maxSeq = -Infinity;
  for (const e of eventi) {
    if (e.seq > maxSeq) {
      maxSeq = e.seq;
      ultimo = e.tipo;
    }
  }
  return ultimo;
};
