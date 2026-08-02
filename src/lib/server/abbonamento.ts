import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects, subscriptions, users } from "@/db/schema";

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
// ── ⚠️ LA DIFFERENZA CON LO SPAZIO È VOLUTA ──
// `haPro()` in `spazio.ts` NON passa da qui, e non è una dimenticanza: lo
// spazio su disco **costa soldi veri a ogni megabyte**, un modello no. Regalare
// i modelli a chi prova la beta è marketing; regalare lo storage è una bolletta.
// Sono due domande diverse che si somigliano, e vanno tenute separate apposta.
//
// ── COSA SUCCEDE OGGI, DETTO CHIARO ──
// Con la beta aperta (`BETA_OPEN_ACCESS` diverso da `"false"`) questa funzione
// risponde **sempre sì**. Quindi marcare un modello come Pro adesso non blocca
// nessuno: il controllo è giusto e in posizione, ma comincerà a mordere il
// giorno in cui la beta si chiude. Non è un difetto, è l'ordine dei lavori —
// però va detto, altrimenti sembra che non funzioni.
// ─────────────────────────────────────────────────────────────────────────────

/** Le scorciatoie che valgono PRIMA del database, nell'ordine in cui contano. */
export const proSenzaDatabase = (email?: string | null): "beta" | "owner" | null => {
  if (process.env.BETA_OPEN_ACCESS !== "false") return "beta";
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
    if (process.env.BETA_OPEN_ACCESS !== "false") return true;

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

    const { statoAbbonamento } = await import("@/features/subscriptions/lib");
    const [riga] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId));
    return statoAbbonamento(riga) === "attivo";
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
