import { eScelta, type SceltaTema } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// IL TEMA SEGUE ANCHE L'ACCOUNT (voce 132, correzione 15/8)
//
// ── PERCHÉ SERVE, OLTRE AL BROWSER ──
// La memoria del browser (`deposito.ts`) fa sì che la scelta sopravviva a un
// F5 e che la pagina nasca già del colore giusto. Non basta: una preferenza
// che vive solo in `localStorage` vive in QUEL browser, su QUEL computer. Cambi
// macchina, o svuoti i dati del sito, e la scelta è persa. È la stessa lezione
// già imparata per la barra dell'editor (`use-rail-prefs.ts`): una preferenza
// che non segue la persona non è una preferenza, è un'impostazione della
// finestra.
//
// Qui si riusa lo stesso contratto — `GET/PUT /api/preferenze/:chiave`, la
// chiave `tema` dichiarata in `lib/server/preferenze-utente.ts` — e lo stesso
// modo di sapere se c'è una sessione senza tirarsi dentro `next-auth`: un
// attributo che il layout radice scrive gratis (`data-auth`).
//
// ── ⚠️ IL BROWSER, NON L'ACCOUNT, HA RAGIONE SULLE SCELTE ESPLICITE ──
// La regola di riconciliazione è deterministica e sta tutta in `riconciliaTema`,
// che è una funzione PURA e per questo si prova senza montare niente:
//
//  · se il browser ha GIÀ una scelta esplicita, quella vince un conflitto e
//    viene CARICATA sull'account. Chi ha appena scelto Notte su questo computer
//    non deve vederla ribaltare da un valore vecchio salvato altrove;
//  · se il browser NON ha nessuna scelta esplicita, un valore valido
//    dell'account SEMINA il browser e il motore — è così che la preferenza
//    arriva su una macchina nuova;
//  · una risposta assente, illeggibile o fallita non tocca niente: il tema
//    locale non si rompe e non si annulla mai per colpa della rete.
//
// «Scelta esplicita» è diverso da «tema effettivo»: per questo la
// riconciliazione legge la scelta GREZZA del browser
// (`leggiSceltaGrezzaDalBrowser`, che torna `null` quando non c'è niente) e non
// `leggiSceltaDalBrowser`, che ripiega su «sistema» e confonderebbe «ho scelto
// sistema» con «non ho scelto niente».
// ─────────────────────────────────────────────────────────────────────────────

/** La chiave `tema` è dichiarata in `lib/server/preferenze-utente.ts`. */
export const URL_TEMA = "/api/preferenze/tema";

/**
 * C'è una sessione? Lo dice il DOM, non `next-auth`.
 *
 * ⚠️ Stessa scelta di `use-rail-prefs.ts`, per le stesse ragioni: leggere
 * `useSession()` porterebbe `next-auth/react` in un pacchetto globale e
 * risponderebbe «loading» al primo giro. L'attributo `data-auth` lo scrive il
 * layout radice, che la sessione ce l'ha già in mano, e si legge in modo
 * sincrono. Se l'attributo non c'è (una prova che monta il componente da solo)
 * si risponde «no»: il caso peggiore è non sincronizzare, contro il caso
 * peggiore opposto — una richiesta autenticata da una pagina anonima.
 */
export const haUnAccount = (finestra: { document: Document } = window): boolean =>
  finestra.document.body?.dataset.auth === "1";

/** Il minimo che serve a leggere e scrivere la scelta sull'account. */
export interface PonteAccount {
  /** La scelta salvata sull'account, o `null` se assente/illeggibile/fallita. */
  leggi(): Promise<SceltaTema | null>;
  /** Scrive la scelta sull'account. Non aspetta e non lancia. */
  scrivi(scelta: SceltaTema): void;
}

export type EsitoRiconciliazione =
  | { tipo: "carica"; scelta: SceltaTema }
  | { tipo: "semina"; scelta: SceltaTema }
  | { tipo: "niente" };

/**
 * La regola, pura e senza effetti: decide che cosa fare viste la scelta grezza
 * del browser e il valore dell'account. Non tocca niente — restituisce solo la
 * decisione, così si prova con una tabella di casi invece che con un browser.
 */
export const riconciliaTema = (
  grezzaBrowser: SceltaTema | null,
  valoreAccount: SceltaTema | null,
): EsitoRiconciliazione => {
  if (grezzaBrowser) {
    // La scelta esplicita del browser vince. Si carica solo se l'account dice
    // qualcosa di diverso (o non dice niente): niente scritture a vuoto.
    return valoreAccount === grezzaBrowser
      ? { tipo: "niente" }
      : { tipo: "carica", scelta: grezzaBrowser };
  }
  // Browser senza scelta: un valore valido dell'account semina qui.
  if (valoreAccount) return { tipo: "semina", scelta: valoreAccount };
  return { tipo: "niente" };
};

/**
 * Il ponte vero verso la rotta. `leggi` riduce QUALUNQUE risposta a una scelta
 * valida o a `null`: un valore illeggibile scritto da una versione futura, un
 * 401, un 503 o una rete caduta diventano tutti `null`, e `riconciliaTema` sa
 * che con `null` non si semina niente.
 */
export const creaPonteAccount = (
  finestra: { fetch: typeof fetch } = window,
): PonteAccount => ({
  async leggi() {
    try {
      const r = await finestra.fetch(URL_TEMA);
      if (!r.ok) return null;
      const corpo = (await r.json()) as { data?: unknown };
      return eScelta(corpo?.data) ? corpo.data : null;
    } catch {
      return null;
    }
  },
  scrivi(scelta) {
    // ⚠️ Si scrive e non si aspetta: la scelta è già applicata in locale, e un
    // interruttore che gira dopo mezzo secondo di rete è un interruttore rotto.
    // Se la scrittura fallisce, la scelta resta valida su questo computer.
    try {
      void finestra
        .fetch(URL_TEMA, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ valore: scelta }),
        })
        .catch(() => {});
    } catch {
      // `fetch` assente (una prova che non lo fornisce): non è un errore da
      // propagare, è semplicemente una sincronizzazione che non avviene.
    }
  },
});
