// ─────────────────────────────────────────────────────────────────────────────
// IL BIGLIETTO DEL LAVORO — quello che passa fra le due fasi (23/8/2026).
//
// ── PERCHÉ ESISTE ──
// La generazione è diventata due chiamate: una accoda il lavoro sullo Space e
// torna subito, l'altra lo ritira. Fra le due il servitore non ricorda niente —
// su una funzione senza stato ogni richiesta parte da zero — quindi le
// informazioni che servono alla seconda fase devono viaggiare **nel biglietto
// che teniamo in mano**: il nome del lavoro dall'altra parte, le misure
// chieste, il testo con cui è stato chiesto.
//
// ⚠️ E allora il biglietto va FIRMATO, perché fa il giro dal browser. Senza
// firma sarebbe un elenco di campi che chi lo riceve può riscrivere, e tre di
// quei campi decidono cose:
//   · `evento` dice quale lavoro ritirare;
//   · `width`/`height` sono le misure con cui la consegna giudica se
//     l'immagine è quella chiesta — riscriverle vorrebbe dire spegnere quel
//     controllo (voce 106) semplicemente chiedendo di spegnerlo;
//   · `utente` lega il biglietto a chi l'ha ottenuto, così il lavoro di uno non
//     si ritira dalla sessione di un altro.
//
// ── PERCHÉ NON UNA TABELLA ──
// Perché non serve: il biglietto vive pochi minuti, non deve essere elencato,
// non deve essere cercato, e nessuno deve poterlo revocare. È la stessa forma
// dei token di verifica email (`lib/verify-token.ts`) e degli inviti di squadra
// (`lib/team-invite.ts`), e per la stessa ragione: uno schema nuovo si paga con
// una migrazione in produzione, e qui non comprerebbe niente.
//
// ── LA SCADENZA È CORTA, E NON PER PRUDENZA GENERICA ──
// Dieci minuti. Un lavoro dello Space non sopravvive a tanto: quando smettiamo
// di ascoltare, il servitore lo chiude (vedi `flux-space.ts`). Una scadenza
// lunga non renderebbe ritirabile niente di più — terrebbe solo in giro un
// biglietto valido per un lavoro che non esiste.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from "crypto";

/** Quanto vale un biglietto. */
export const DURATA_LAVORO_MS = 10 * 60_000;

/**
 * Che cosa la seconda fase deve sapere e non può ricostruire da sola.
 *
 * ⚠️ NON c'è la credenziale dello Space, e non è una dimenticanza: quella la
 * legge il servitore dal proprio ambiente a ogni chiamata. Un segreto che fa il
 * giro dal browser è un segreto pubblicato, anche se firmato.
 */
export interface LavoroImmagine {
  /** Chi ha chiesto. Il ritiro rifiuta un biglietto di qualcun altro. */
  readonly utente: string;
  /** Il nome del lavoro dall'altra parte (l'`event_id` di Gradio). */
  readonly evento: string;
  /** Le misure CHIESTE, con l'etichetta che la persona ha visto. */
  readonly width: number;
  readonly height: number;
  readonly label: string;
  /** Il testo della richiesta: serve alla conservazione, non alla generazione. */
  readonly prompt: string;
  /**
   * Il codice con cui lo Space ha accettato il lavoro nella prima fase.
   *
   * ⚠️ Non decide niente: serve solo a far scrivere alla seconda fase una riga
   * di registro VERA quando il lavoro era stato accettato e non è mai arrivato
   * (`rigaDiEventoAmbiguo`, che è ciò con cui si riconcilia la spesa). È dentro
   * la firma come tutto il resto, quindi non è riscrivibile dal browser.
   */
  readonly codice: number;
  /**
   * Le opzioni scelte dall'utente (voce 117, lettera 268): viaggiano nel
   * biglietto firmato perché il RITIRO le conosca senza una seconda richiesta.
   * UN CAMPO solo: il contratto della lettera lo consente, due no.
   */
  readonly opzioni?: { ratio?: string; stile?: string | null };
}

const secret = (): string => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to sign image job tickets");
  }
  return "immaginia-local-development-lavoro-immagine-secret-only";
};

/**
 * ⚠️ Il prefisso separa i domini: un biglietto di verifica email o un invito di
 * squadra non deve poter essere speso qui, e viceversa. Costa una parola.
 */
const firma = (payload: string): string =>
  crypto
    .createHmac("sha256", secret())
    .update(`lavoro-immagine|${payload}`)
    .digest("base64url");

export const creaBigliettoLavoro = (
  lavoro: LavoroImmagine,
  adesso: number = Date.now(),
): string => {
  const payload = Buffer.from(
    JSON.stringify({ ...lavoro, exp: adesso + DURATA_LAVORO_MS }),
  ).toString("base64url");
  return `${payload}.${firma(payload)}`;
};

/**
 * Il lavoro, se il biglietto è nostro, non è scaduto ed è di questa persona.
 * Altrimenti `null` — e chi chiama si ferma.
 *
 * ⚠️ `utente` si passa e si confronta QUI, invece di lasciarlo controllare a
 * chi chiama: un controllo che sta fuori si dimentica, e il giorno in cui si
 * dimenticasse il biglietto di uno varrebbe nella sessione di un altro senza
 * che niente lo segnali.
 */
export const leggiBigliettoLavoro = (
  biglietto: string,
  utente: string,
  adesso: number = Date.now(),
): LavoroImmagine | null => {
  try {
    const [payload, sig] = biglietto.split(".");
    if (!payload || !sig) return null;

    const atteso = firma(payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(atteso);
    // `timingSafeEqual` esige la stessa lunghezza: confrontarla prima è
    // obbligatorio, non prudente.
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const letto = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    ) as Partial<LavoroImmagine> & { exp?: number };

    if (typeof letto.exp !== "number" || adesso > letto.exp) return null;
    if (!letto.utente || letto.utente !== utente) return null;
    if (!letto.evento || typeof letto.evento !== "string") return null;
    if (typeof letto.width !== "number" || typeof letto.height !== "number") {
      return null;
    }
    if (typeof letto.label !== "string" || typeof letto.prompt !== "string") {
      return null;
    }
    if (typeof letto.codice !== "number") return null;
    // Le opzioni sono facoltative e opache: se arrivano, sono un oggetto piatto
    // (stringhe o null — l'assenza di una scelta è informazione) — qualunque
    // altra forma è un biglietto manomesso.
    const opzioni = letto.opzioni;
    if (
      opzioni !== undefined &&
      (typeof opzioni !== "object" || Array.isArray(opzioni) ||
        Object.values(opzioni).some((v) => v !== null && typeof v !== "string"))
    ) {
      return null;
    }
    return {
      utente: letto.utente,
      evento: letto.evento,
      width: letto.width,
      height: letto.height,
      label: letto.label,
      prompt: letto.prompt,
      codice: letto.codice,
      ...(opzioni !== undefined ? { opzioni } : {}),
    };
  } catch {
    return null;
  }
};
