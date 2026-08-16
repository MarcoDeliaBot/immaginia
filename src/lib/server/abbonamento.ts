import { and, desc, eq, isNull, sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { pianiAssegnati, projects, subscriptions, users } from "@/db/schema";
// ⚠️ Dal modulo PURO, non da `listino-server`: quest'ultimo comincia con
// `import "server-only"`, che fuori da Next non si risolve — e due prove
// esistenti (`abbonamento.test.ts`, `oauth-endpoint.test.ts`) sono cadute con
// «Cannot find module 'server-only'» appena l'ho collegato. Qui il marchio non
// serve: questo file importa già il database, quindi nel browser non ci finisce
// per costruzione. E il modulo puro non può nemmeno far trapelare un
// identificativo, perché legge l'ambiente con una chiave calcolata a runtime:
// non c'è niente che un impacchettatore possa sostituire nel codice.
import { pianoDaPrezzoIn } from "@/features/prezzi/listino-prezzi";
import {
  ePiano,
  pianoPagante,
  risolviPiano,
  type AssegnazioneLetta,
  type Piano,
  type PianoRisolto,
} from "@/features/subscriptions/piani";

// ─────────────────────────────────────────────────────────────────────────────
// «QUESTA PERSONA PUÒ USARE IL PRO?» — UNA definizione sola (2/8)
//
// ── PERCHÉ ESISTE ──
// Marco: «vorrei assegnare i modelli solo agli utenti pro». Il flag `isPro` sui
// modelli c'era già, il badge PRO pure, e il blocco nel pannello anche. Quello
// che mancava era il controllo dove conta — e appena sono andato a scriverlo
// ho trovato il motivo per cui non basta aggiungere una riga:
//
//   **«ha il Pro» aveva DUE definizioni, e non lo sapeva nessuno.**
//
// · Il CLIENT chiede `/api/subscriptions/current`, che prima di guardare il
//   database applica due scorciatoie: durante la beta aperta risponde «attivo»
//   a chiunque sia registrato, e c'è un'allowlist di email dal proprietario.
// · Il SERVER aveva un solo lettore, `haPro()` in `lib/server/spazio.ts`, che
//   **non conosce nessuna delle due** e legge soltanto la riga `subscription`.
//
// Mettere il controllo nella rotta con quel lettore, oggi, avrebbe prodotto il
// guasto peggiore: durante la beta il pannello mostra il modello sbloccato — il
// client crede che tutti siano Pro — e il server risponde «paga». L'utente
// vede una porta aperta che non si apre, e nei log non c'è nessun errore.
//
// Quindi la regola sta scritta QUI, una volta, e la rotta la chiama. È la
// stessa lezione di `canMoveTo` sulla Bacheca (25/7): due regole nello stesso
// prodotto prima o poi dicono cose diverse.
//
// ── ⚠️ LA DIFFERENZA CON LO SPAZIO È VOLUTA — MA NON È PIÙ UN'ALTRA FUNZIONE ──
// Lo spazio su disco **costa soldi veri a ogni megabyte**, un modello no.
// Regalare i modelli a chi prova la beta è marketing; regalare lo storage è una
// bolletta. Sono due domande diverse che si somigliano, e restano separate.
//
// ⚠️ **COME ERANO SEPARATE FINO ALL'8/8, E PERCHÉ ERA SBAGLIATO.** La
// distinzione viveva in `haPro()` dentro `spazio.ts`: una funzione a sé che
// leggeva solo la riga `subscription`. Escludeva correttamente la beta, ma
// escludeva anche due cose che non doveva — un piano **assegnato dal pannello**
// (una decisione umana, scritta nel registro) e l'**allowlist del
// proprietario**, cioè Marco con 500 MB sul suo prodotto. Era la **quarta**
// definizione di «chi ha diritto a cosa», e le quattro potevano divergere.
//
// Adesso la fonte è una sola — `pianoDi` — e la differenza è una **regola
// dichiarata**: `pianoPagante()` in `piani.ts`, che toglie solo la beta. Il
// verso della distinzione non è cambiato; è cambiato che sia scritta in un
// posto solo, pura, e con i suoi unitari.
//
// ── COSA SUCCEDE OGGI, DETTO CHIARO ──
// Con la beta aperta (`BETA_OPEN_ACCESS` diverso da `"false"`) questa funzione
// risponde **sempre sì**. Quindi marcare un modello come Pro adesso non blocca
// nessuno: il controllo è giusto e in posizione, ma comincerà a mordere il
// giorno in cui la beta si chiude. Non è un difetto, è l'ordine dei lavori —
// però va detto, altrimenti sembra che non funzioni.
// ─────────────────────────────────────────────────────────────────────────────

/** Le scorciatoie che valgono PRIMA del database, nell'ordine in cui contano. */
/**
 * La beta aperta è ancora attiva?
 *
 * Un solo posto per la stessa domanda: la beta si chiude SOLO con la stringa
 * esatta `"false"` (qualunque altro valore la lascia aperta). È anche la riga
 * che, alla registrazione, decide chi è coperto dalla promessa beta storica
 * (voce #92): legandola allo stesso interruttore, il giorno che la beta si
 * chiude i nuovi iscritti smettono da soli di essere grandfathered — senza un
 * secondo interruttore da ricordare né un default da cambiare a mano.
 */
export const betaAperta = (): boolean => process.env.BETA_OPEN_ACCESS !== "false";

/**
 * Scrive la copertura «beta storica» (#92) su un utente appena creato, SENZA
 * mai far fallire chi la chiama.
 *
 * ── PERCHÉ BEST-EFFORT, E NON UNA UPDATE CHE PUÒ ESPLODERE ──
 * `betaStorico` è una colonna raw, aggiunta da `/admin/migrate`. Fra il deploy
 * del codice e la migrate esiste una finestra in cui la colonna NON esiste
 * ancora: una UPDATE che la nomina lancerebbe «column does not exist», e lo
 * farebbe DOPO che l'utente è già stato inserito — un 500 a chi si è appena
 * registrato pur avendo l'account creato. È lo stesso motivo per cui il login
 * non dipende mai da una colonna nuova (CLAUDE.md): la registrazione non deve
 * dipenderne neppure. Nella finestra la copertura resta non scritta e la
 * recupera il backfill della migrate, che marca l'intera coorte presente
 * durante la beta. `exec` è iniettabile per poterne provare la resilienza.
 */
export const segnaBetaStorica = async (
  userId: string,
  exec: (query: SQL) => Promise<unknown> = (query) => db.execute(query),
): Promise<void> => {
  try {
    await exec(
      sql`UPDATE "user" SET "betaStorico" = ${betaAperta()} WHERE "id" = ${userId}`,
    );
  } catch {
    // colonna non ancora migrata o database giù: best-effort, non si propaga.
  }
};

export const proSenzaDatabase = (email?: string | null): "beta" | "owner" | null => {
  if (betaAperta()) return "beta";
  const allowlist = (process.env.OWNER_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const mia = email?.trim().toLowerCase();
  return mia && allowlist.includes(mia) ? "owner" : null;
};

/**
 * `true` se questa persona può aprire ciò che è riservato agli abbonati.
 *
 * L'email è facoltativa: se non arriva col token la si legge dal database,
 * ma **solo quando serve davvero** — cioè a beta chiusa e con un'allowlist
 * configurata. A beta aperta la risposta è sì prima di qualsiasi query.
 */
export const puoUsareIlPro = async (
  userId: string,
  email?: string | null,
): Promise<boolean> => {
  try {
    if (betaAperta()) return true;

    let mia = email;
    if (!mia && (process.env.OWNER_EMAILS ?? "").trim()) {
      const [u] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      mia = u?.email ?? null;
    }
    if (proSenzaDatabase(mia)) return true;

    // ⚠️ DALL'8/8 QUESTA RISPOSTA SI DERIVA DAL RISOLUTORE UNICO (blocco 3).
    // Prima leggeva da sola la riga `subscription`, e cosi' facendo **ignorava
    // i piani assegnati dal pannello**: una persona a cui Marco avesse dato il
    // Pro a mano si vedeva rifiutare i modelli riservati, senza un errore da
    // nessuna parte. Era lo stesso difetto di `haPro` — un lettore per conto
    // suo che conosce solo una delle fonti — e si e' chiuso allo stesso modo.
    const { piano } = await pianoDi(userId, mia);
    return piano !== "gratis";
  } catch {
    // ⚠️ NEL DUBBIO SI APRE, non si chiude — ed è il contrario di quello che
    // farebbe l'istinto. Un guasto del database qui riguarda un MODELLO, non
    // un dato di nessuno: chiudendo, una Neon irraggiungibile trasformerebbe
    // tutta la libreria in un muro anche per chi ha pagato. Aprendo, il
    // rischio massimo è che qualcuno apra un modello a gratis mentre il
    // database è giù. Le due sbagliate non hanno lo stesso prezzo.
    // (Nello `spazio.ts` la scelta è opposta, e giustamente: lì sbagliare al
    // rialzo regala gigabyte che si pagano.)
    return true;
  }
};

/**
 * Questo modello è riservato agli abbonati?
 *
 * `false` anche quando il modello non esiste: chi chiama deve poter distinguere
 * «non c'è» da «non puoi», e le due risposte non si mescolano qui dentro.
 */
export const modelloRiservato = async (templateId: string): Promise<boolean> => {
  try {
    const [riga] = await db
      .select({ isPro: projects.isPro })
      .from(projects)
      .where(
        and(
          eq(projects.id, templateId),
          eq(projects.isTemplate, true),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);
    return riga?.isPro === true;
  } catch {
    return false;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// IL PIANO DI UNA PERSONA (3/8) — «gratis, Pro o Ultra», in un posto solo
//
// Sta qui e non in un modulo nuovo per la ragione per cui questo file esiste:
// il 2/8 «ha il Pro» aveva DUE definizioni divergenti, e il guasto che ne
// sarebbe uscito era invisibile — pannello che mostra sbloccato, server che
// risponde «paga», niente nei log. Aggiungere un secondo risolutore per i tre
// livelli avrebbe ricreato lo stesso difetto moltiplicato per tre.
//
// Le REGOLE (chi vince fra le fonti, come scadono i regali) non sono qui: sono
// in `features/subscriptions/piani.ts`, che è puro e ha i suoi unitari con
// `adesso` iniettato. Qui si LEGGE il database e si passa tutto a quelle.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Che piano ha questa persona adesso, e **perché**.
 *
 * La `fonte` non è un lusso: è ciò che rende la struttura verificabile OGGI,
 * a beta aperta, senza cambiare l'accesso di nessuno. Il pannello la mostra —
 * «ultra · beta aperta» contro «ultra · assegnato da Marco, scade il 3/11» —
 * e se il risolutore sbagliasse si vedrebbe subito, invece che il giorno in
 * cui la beta si chiude, che è il giorno in cui non deve essere rotto.
 */
/**
 * Legge la copertura "beta storica" (#92), con la rete giusta PER OGNI PERCORSO.
 *
 * IL DIFETTO CHE CHIUDE (giro correttivo): prima questa lettura inghiottiva
 * SEMPRE il proprio errore e tornava `false`, anche nel percorso AFFIDABILE
 * (`onUnavailable === "throw"`). A beta CHIUSA quel `false` e una bugia
 * pericolosa: una coorte STORICA il cui flag non si e potuto leggere veniva
 * trattata come non-storica, e poteva scivolare a gratis/non-prevista invece
 * di restare "ignoto" — cioe si perdeva la promessa beta proprio quando conta,
 * e in silenzio.
 *
 * Adesso l'incertezza segue lo stesso patto del resto di `pianoDi`:
 *   - percorso AFFIDABILE (`throw`): un errore NON diventa mai `false`, si
 *     propaga come `PianoNonDisponibileError`, che il chiamante affidabile
 *     (`pianoPerLeQuoteConStato`) traduce in "ignoto".
 *   - percorso best-effort (`fallback`): l'incertezza conservativa verso il
 *     basso resta accettabile — colonna non ancora migrata o database giu
 *     significano "non storica", e nessuno diventa Pro per un errore.
 */
export const leggiBetaStorica = async (
  esegui: () => Promise<boolean>,
  onUnavailable: "fallback" | "throw",
): Promise<boolean> => {
  try {
    return await esegui();
  } catch (error) {
    if (onUnavailable === "throw") throw new PianoNonDisponibileError(error);
    return false;
  }
};

export const pianoDi = async (
  userId: string,
  email?: string | null,
  adesso: number = Date.now(),
  onUnavailable: "fallback" | "throw" = "fallback",
): Promise<PianoRisolto> => {
  const scorciatoia = proSenzaDatabase(email);

  // L'assegnazione è l'ULTIMA riga del registro per questa persona: le
  // precedenti restano scritte, con chi e perché.
  let assegnato: AssegnazioneLetta | null = null;
  let stripe: Piano | null = null;
  try {
    const [riga] = await db
      .select({ piano: pianiAssegnati.piano, scadeIl: pianiAssegnati.scadeIl })
      .from(pianiAssegnati)
      .where(eq(pianiAssegnati.userId, userId))
      .orderBy(desc(pianiAssegnati.createdAt))
      .limit(1);
    if (riga && ePiano(riga.piano)) {
      assegnato = { piano: riga.piano, scadeIl: riga.scadeIl ?? null };
    }

    const [ab] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId));
    if (ab) {
      const { statoAbbonamento } = await import("@/features/subscriptions/lib");
      // ⚠️ `pianoDaPrezzo`, non `pianoDelPrezzo` (8/8, blocco 4). Il secondo
      // vive in `piani.ts`, che il pannello importa **dal browser**, quindi non
      // può leggere il listino lato server: conosceva una sola variabile
      // dell'Ultra e rispondeva «pro» a tutto il resto. Il primo riconosce
      // tutte e otto le fasce, e tiene il vecchio comportamento come ripiego
      // per le righe scritte prima della correzione.
      if (statoAbbonamento(ab, adesso) === "attivo") stripe = pianoDaPrezzoIn(process.env, ab.priceId);
    }
  } catch (error) {
    if (onUnavailable === "throw") {
      throw new PianoNonDisponibileError(error);
    }
    // ⚠️ Nel dubbio si APRE, come sopra: un guasto del database non deve
    // trasformare la libreria in un muro per chi ha pagato. Ma si dichiara la
    // fonte «beta», non «assegnato»: dire «gliel'ha dato Marco» quando non lo
    // sappiamo sarebbe inventare una decisione che nessuno ha preso.
    // ⚠️ `pagante: "gratis"` e non `"ultra"`: nel dubbio si aprono le
    // FUNZIONI, non i gigabyte. Un guasto del database non deve diventare un
    // modo per farsi assegnare cento giga — e non toglie niente a chi paga,
    // perche' in questo ramo l'abbonamento non l'abbiamo potuto leggere.
    return { piano: "ultra", fonte: "beta", scadeIl: null, pagante: "gratis" };
  }

  // ── LA PROMESSA BETA (#92) — colonna raw `user.betaStorico` ──
  // Letta a parte e con la sua rete: la colonna vive FUORI dallo schema drizzle
  // (come `role`, `usage`…), quindi nominarla dentro un `select()` la farebbe
  // cadere finché la migrazione non è passata. Qui una colonna assente — o un
  // database giù — significa «non storica», la risposta conservativa: nessuno
  // diventa Pro per un errore, e nulla di ciò che è già stato letto sopra si
  // perde.
  // WARN Correzione: la rete di questa lettura dipende dal PERCORSO — vedi
  // `leggiBetaStorica`. Nel percorso affidabile un errore diventa "ignoto", non
  // un `false` che tradirebbe una coorte storica a beta chiusa.
  const betaStorica = await leggiBetaStorica(async () => {
    const r = await db.execute(
      sql`SELECT "betaStorico" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
    );
    return (r.rows as { betaStorico?: boolean }[])[0]?.betaStorico === true;
  }, onUnavailable);

  return risolviPiano(
    {
      assegnato,
      stripe,
      beta: scorciatoia === "beta",
      allowlist: scorciatoia === "owner",
      betaStorica,
    },
    adesso,
  );
};

/**
 * Variante per decisioni commerciali irreversibili (firma ed export premium).
 * Qui un database non leggibile non equivale mai a Gratis: chi chiama deve
 * mostrare un'indisponibilita temporanea e riprovare.
 */
export class PianoNonDisponibileError extends Error {
  constructor(cause?: unknown) {
    super("piano-unavailable", { cause });
    this.name = "PianoNonDisponibileError";
  }
}

export const pianoDiAffidabile = async (
  userId: string,
  email?: string | null,
  adesso: number = Date.now(),
): Promise<PianoRisolto> => pianoDi(userId, email, adesso, "throw");

/**
 * Il piano da usare per le quote **che costano soldi veri**: lo spazio, e
 * domani le canzoni.
 *
 * ── PERCHÉ NON BASTA `pianoDi` ──
 * Le due domande sembrano una sola e non lo sono. «Questa persona può aprire un
 * modello riservato?» e «quanti gigabyte le spettano?» hanno la stessa risposta
 * per chi paga, e risposte **opposte** durante la beta aperta: una funzione
 * regalata non costa niente, cento gigabyte regalati arrivano in fattura. È il
 * ragionamento già scritto in `puoUsareIlPro` — «le due sbagliate non hanno lo
 * stesso prezzo» — applicato nel verso opposto.
 *
 * ── COSA SOSTITUISCE, E COSA CORREGGE ──
 * Prima questa domanda aveva un lettore tutto suo, `haPro()` in `spazio.ts`:
 * una **quarta** definizione di «chi ha diritto a cosa», accanto a
 * `puoUsareIlPro`, `pianoDi` e `usePaywall`. Leggeva solo l'abbonamento Stripe,
 * il che escludeva correttamente la beta ma **anche due cose che non doveva
 * escludere**:
 *
 *   · un piano **assegnato da Marco** dal pannello — una decisione umana,
 *     scritta nel registro, che dava le funzioni ma non lo spazio;
 *   · l'**allowlist del proprietario** — cioè Marco stesso, che sul suo
 *     prodotto aveva 500 MB.
 *
 * Adesso la fonte è una sola, `pianoDi`, e qui si toglie **solo la beta**:
 * l'unica generosità che nessuno ha deciso caso per caso. Il comportamento di
 * oggi non cambia per nessun utente normale — a beta aperta e senza
 * abbonamento la risposta resta «gratis», identica a quella di `haPro` — e
 * cambia per i due casi che erano sbagliati.
 */
export const pianoPerLeQuote = async (
  userId: string,
  email?: string | null,
  adesso: number = Date.now(),
): Promise<Piano> => pianoPagante(await pianoDi(userId, email, adesso));

/**
 * Il piano, oppure l'ammissione di non averlo potuto leggere (voce 131, 15/8).
 *
 * ── PERCHÉ NON BASTA `pianoPerLeQuote` ──
 * Quella funzione risponde sempre con un piano, e quando il registro è giù
 * quel piano è `"gratis"`: è il ripiego prudente di `pianoDi`, giusto per lo
 * SPAZIO — nel dubbio non si regalano gigabyte — e scritto lì accanto.
 *
 * Ma «gratis» ha due significati che a quel punto diventano indistinguibili:
 * «questa persona non ha comprato la conservazione» e «non lo so». Chi deve
 * decidere se **avvisare** ha bisogno di saperlo, perché una sola delle due si
 * può riprovare, e dire la prima a un abbonato mentre vale la seconda vuol dire
 * raccontargli una cosa falsa sul suo abbonamento.
 *
 * È la regola che sta già scritta sopra `PianoNonDisponibileError`: «un
 * database non leggibile non equivale mai a Gratis». Qui viene onorata.
 *
 * ⚠️ **Non sostituisce `pianoPerLeQuote`**, e non è pigrizia: per lo spazio e
 * per la potatura il ripiego prudente resta la risposta giusta, e cambiarlo per
 * tutti sarebbe una decisione su funzioni che questa voce non guarda.
 *
 * ⚠️ E si intercetta **solo** `PianoNonDisponibileError`: mangiare qualunque
 * eccezione vorrebbe dire chiamare «non lo so» anche un difetto nostro, e non
 * accorgersene mai più.
 */
export type StatoPiano =
  | { readonly stato: "noto"; readonly piano: Piano }
  | { readonly stato: "ignoto" };

export const pianoPerLeQuoteConStato = async (
  userId: string,
  email?: string | null,
  adesso: number = Date.now(),
  /** Iniettabile per le prove; in produzione è il lettore che solleva. */
  leggi: (
    userId: string,
    email: string | null | undefined,
    adesso: number,
  ) => Promise<PianoRisolto> = pianoDiAffidabile,
): Promise<StatoPiano> => {
  try {
    return { stato: "noto", piano: pianoPagante(await leggi(userId, email, adesso)) };
  } catch (errore) {
    if (errore instanceof PianoNonDisponibileError) return { stato: "ignoto" };
    throw errore;
  }
};
