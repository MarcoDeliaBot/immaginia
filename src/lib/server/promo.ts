// ─────────────────────────────────────────────────────────────────────────────
// QUANTI POSTI RESTANO IN PROMOZIONE (30/7 — punto 2).
//
// ── PERCHÉ IL NUMERO DEVE ESSERE VERO ──
// «5,90 € per i primi 500» con un contatore inventato è la cosa che, scoperta,
// costa più di quanto la fretta faccia guadagnare: basta una persona che torna
// dopo un mese e vede lo stesso numero. Qui si contano gli abbonamenti veri.
//
// ── E PERCHÉ È IN CACHE ──
// La pagina dei prezzi è **pubblica**: senza cache, ogni visitatore sarebbe una
// lettura del database. Il 26/7 la quota Neon è finita davvero per meno di
// così. Cinque minuti di ritardo su un contatore che scende di qualche unità al
// giorno non li nota nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import { postiOccupati } from "@/lib/server/posti-promo";
import { cachedPublicRead, TTL_PUBBLICO } from "@/lib/server/cached-read";
import { POSTI_PROMO, statoPromo } from "@/features/prezzi/prezzi";

export const postiPromo = cachedPublicRead(
  "posti-promo",
  async () => {
    try {
      // Si contano i posti ESISTITI, non quelli di chi è attivo adesso: chi ha
      // preso il prezzo di lancio e poi ha disdetto ha comunque occupato un
      // posto. Contare solo gli attivi farebbe «rinascere» posti a ogni
      // disdetta, e il numero risalirebbe — che nessuno capirebbe, e che
      // permetterebbe di rientrare a 5,90 dopo essere usciti.
      //
      // ── ⚠️ DALL'8/8 SI CONTA LA TABELLA DEI POSTI, NON GLI ABBONAMENTI ────
      // Prima era `SELECT COUNT(*) FROM "subscription"`. Con un prezzo solo era
      // esatto; con otto non lo è più, e sbagliava in due modi. **Chi compra
      // l'Ultra bruciava un posto della promozione del Pro** — e così chi entra
      // a prezzo pieno: la promessa è «i primi 500 clienti Pro a 5,90», non «i
      // primi 500 clienti». E quella tabella non ha un vincolo di unicità,
      // quindi una riga doppia rubava un posto a qualcuno che avrebbe pagato.
      return statoPromo(await postiOccupati());
    } catch {
      // Senza database si mostra la promozione **piena**: è il valore che non
      // fa danni: promette un prezzo che siamo comunque disposti a fare.
      return statoPromo(0, POSTI_PROMO);
    }
  },
  { revalidate: TTL_PUBBLICO },
);
