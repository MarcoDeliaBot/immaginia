import { sql } from "drizzle-orm";
// ⚠️ IMPORT STATICO, e non e' uno stile: `after()` va chiamato **durante** la
// richiesta. Con `await import("next/server")` la chiamata slitta di un giro
// della coda, e su Vercel la funzione puo' essere gia' congelata — `after()`
// lancia, si finisce nel `catch`, e li' c'e' un `void` che e' esattamente il
// difetto che il 6/8 ha fatto sparire le mail di avviso dei ticket. L'avevo
// riscritto io l'8/8 in forma asincrona: in locale non si vede, perche' il
// modulo e' gia' in cache e l'import risolve subito.
import { after } from "next/server";

import { db } from "@/db/drizzle";
import {
  NESSUNA_BOZZA,
  REGOLE_ASSISTENTE,
  componiDomanda,
} from "@/lib/server/assistente-regole";
import { chiediAlModello } from "@/lib/server/assistente-llm";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// CHI SCRIVE LA BOZZA (8/8) — la meta' che mancava
//
// Il meccanismo delle bozze esiste dal 31/7 (voce 19): l'assistente deposita,
// Marco approva col pulsante «Invia al cliente». Mancava chi le scrive. Marco
// l'8/8: «mettiamo una llm che legge tutto il ticket e con delle regole che
// dare propone una risposta», sul modello del suo OpenWA AI Bridge.
//
// ── TRE STRATI, E OGNUNO FA SOLO QUELLO CHE SA FARE ──
// 1. **Questo file**, prima di spendere un centesimo: le esclusioni che si
//    possono decidere MECCANICAMENTE — categoria, credenziali, niente da
//    rispondere, testo troppo corto. Sono in una funzione pura, quindi si
//    provano senza modello e senza database.
// 2. **Le regole** (`assistente-regole.ts`): il giudizio — provocazioni, fatti
//    che non sappiamo, domande sui tempi. Li' il modello puo' rifiutarsi.
// 3. **Marco**, che approva. E' l'unico strato che non sbaglia mai per conto
//    suo, ed e' il motivo per cui gli altri due possono permettersi di essere
//    prudenti invece che intelligenti.
//
// ⚠️ **Il primo strato NON pretende di riconoscere una provocazione.** Un
// elenco di parole proibite contro il sarcasmo e' una battaglia persa, e
// scriverlo darebbe l'impressione sbagliata di essere coperti. Quel lavoro sta
// nelle regole e in Marco. Qui c'e' solo cio' che si misura.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sotto questa soglia si tace.
 *
 * Misurata sugli otto ticket veri dell'8/8, non scelta a occhio:
 *   «qwerty» 6 · «Test 123456» 11 · «non funziona» 12 ·
 *   «la grafica delle icone» 21 · il report vero di Federico 383.
 * Sessanta separa il rumore dall'unico messaggio a cui si poteva rispondere.
 *
 * ⚠️ Il prezzo, dichiarato: taglia fuori anche le domande brevi ma legittime
 * («si esporta in PDF?»). E' voluto — l'errore che costa e' la bozza sbagliata
 * approvata di fretta, non la bozza mancante che costa due minuti di scrittura.
 */
export const LUNGHEZZA_MINIMA = 60;

/**
 * Parole che, ovunque compaiano, fermano tutto.
 *
 * ⚠️ E' una SECONDA rete, non la prima: i ticket di credenziali arrivano gia'
 * con categoria `account`. Serve per quelli catalogati male — ed e' successo
 * davvero, il ticket «mi arriverà la mail» e' catalogato `bug`.
 */
const PAROLE_VIETATE =
  /password|credenzial|iban|carta di credito|codice di verifica|\botp\b|chiave api|api[ _-]?key/i;

export interface TicketDaValutare {
  stato: string;
  categoria: string;
  messaggi: { daAssistenza: boolean; testo: string; bozza: boolean }[];
}

export interface Verdetto {
  proponi: boolean;
  /** Perche' si', o perche' no. Finisce nei log: «no» senza motivo non si indaga. */
  motivo: string;
}

/**
 * Si propone una bozza per questo ticket? Funzione **pura**: nessun database,
 * nessuna rete, nessun orologio.
 */
export const decidiSeProporre = (t: TicketDaValutare): Verdetto => {
  if (t.stato !== "aperto") return { proponi: false, motivo: `stato «${t.stato}»` };

  // ⚠️ Le credenziali non passano da un modello, punto. Non per il rischio che
  // sbagli la risposta: perche' il testo di un ticket «ho perso la password»
  // e' esattamente cio' che non deve uscire di casa.
  if (t.categoria === "account")
    return { proponi: false, motivo: "categoria account: la tratta una persona" };

  if (t.messaggi.some((m) => m.bozza))
    return { proponi: false, motivo: "c'e' gia' una bozza in attesa" };

  const veri = t.messaggi.filter((m) => !m.bozza);
  if (!veri.length) return { proponi: false, motivo: "nessun messaggio" };

  // Se l'ultima parola e' dell'assistenza, la palla e' al cliente: una bozza
  // qui sarebbe una risposta a una domanda che non e' stata fatta.
  if (veri[veri.length - 1].daAssistenza)
    return { proponi: false, motivo: "l'ultimo messaggio e' dell'assistenza" };

  const dalCliente = veri.filter((m) => !m.daAssistenza).map((m) => m.testo);
  if (PAROLE_VIETATE.test(dalCliente.join(" ")))
    return { proponi: false, motivo: "il testo nomina credenziali" };

  const quanto = dalCliente.join(" ").trim().length;
  if (quanto < LUNGHEZZA_MINIMA)
    return { proponi: false, motivo: `il cliente ha scritto ${quanto} caratteri, troppo pochi per capire` };

  return { proponi: true, motivo: "c'e' una domanda a cui si puo' rispondere" };
};

/**
 * Toglie dal testo cio' che al modello non serve e che non deve uscire.
 *
 * ⚠️ Non e' teatro: nei ticket finiscono indirizzi email, e quello del cliente
 * il modello non deve conoscerlo per scrivere una risposta. Cio' che non parte
 * non puo' essere conservato da nessuno.
 */
export const ripulisci = (testo: string): string =>
  testo
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[codice]")
    .slice(0, 4000);

/** Il ticket e i suoi messaggi, per la valutazione. */
const leggiTicket = async (ticketId: string) => {
  const t = rowsOf(
    await db.execute(sql`
      SELECT "id", "subject", "category", "status" FROM "ticket" WHERE "id" = ${ticketId}
    `),
  )[0];
  if (!t) return null;
  const messaggi = rowsOf(
    await db.execute(sql`
      SELECT "fromAdmin", "text", COALESCE("bozza", false) AS "bozza"
      FROM "ticket_message" WHERE "ticketId" = ${ticketId} ORDER BY "createdAt" ASC
    `),
  ).map((m) => ({
    daAssistenza: Boolean(m.fromAdmin),
    testo: String(m.text ?? ""),
    bozza: Boolean(m.bozza),
  }));
  return {
    oggetto: String(t.subject ?? ""),
    categoria: String(t.category ?? "altro"),
    stato: String(t.status ?? ""),
    messaggi,
  };
};

/**
 * Scrive nel registro che cosa si e' deciso, **anche quando non si scrive
 * niente**.
 *
 * ⚠️ E' la stessa regola della potatura del cestino, e per lo stesso motivo:
 * qui la risposta normale e' «nessuna bozza» (sei ticket su otto), quindi senza
 * traccia «l'assistente ha guardato e ha deciso di tacere» e «l'assistente non
 * e' mai partito» sono indistinguibili — e il secondo e' un guasto. In piu' il
 * motivo registrato e' l'unico modo per capire, fra un mese, se le regole sono
 * troppo strette.
 */
const registra = async (
  ticketId: string,
  scritta: boolean,
  motivo: string,
  modello?: string,
) => {
  try {
    const { logActivity } = await import("@/lib/activity");
    await logActivity(
      "assistente",
      scritta ? "assistente.bozza.scritta" : "assistente.bozza.no",
      ticketId,
      JSON.stringify({ motivo, modello: modello ?? null }),
    );
  } catch (errore) {
    // Una traccia mancata non deve diventare una bozza mancata.
    console.error("[assistente] traccia non scritta", errore);
  }
};

export interface EsitoProposta {
  scritta: boolean;
  motivo: string;
  modello?: string;
}

/**
 * Legge il ticket, decide, e se serve deposita la bozza.
 *
 * Non lancia mai: chi la chiama e' un `after()` dietro la risposta di una
 * richiesta gia' andata a buon fine, e un errore qui non deve diventare un
 * ticket che sembra fallito.
 */
export const proponiBozza = async (ticketId: string): Promise<EsitoProposta> => {
  try {
    const t = await leggiTicket(ticketId);
    if (!t) return { scritta: false, motivo: "ticket inesistente" };

    const verdetto = decidiSeProporre(t);
    if (!verdetto.proponi) {
      await registra(ticketId, false, verdetto.motivo);
      return { scritta: false, motivo: verdetto.motivo };
    }

    const risposta = await chiediAlModello(
      REGOLE_ASSISTENTE,
      componiDomanda(
        ripulisci(t.oggetto),
        t.categoria,
        t.messaggi
          .filter((m) => !m.bozza)
          .map((m) => ({ daAssistenza: m.daAssistenza, testo: ripulisci(m.testo) })),
      ),
    );
    if (!risposta) {
      await registra(ticketId, false, "il modello non ha risposto");
      return { scritta: false, motivo: "il modello non ha risposto" };
    }

    // ⚠️ Il rifiuto si riconosce anche se il modello lo circonda di parole:
    // certi modelli aggiungono «Ecco la mia risposta:» a qualunque cosa. Una
    // bozza che contiene la parola di rifiuto NON e' una bozza.
    if (risposta.testo.includes(NESSUNA_BOZZA)) {
      await registra(ticketId, false, "il modello si e' astenuto", risposta.modello);
      return { scritta: false, motivo: "il modello si e' astenuto", modello: risposta.modello };
    }

    const { randomUUID } = await import("node:crypto");
    await db.execute(sql`
      INSERT INTO "ticket_message"
        ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt", "bozza", "bozzaDi")
      VALUES (${randomUUID()}, ${ticketId}, NULL, true, ${risposta.testo},
              now(), true, ${`llm:${risposta.modello}`})
    `);
    await registra(ticketId, true, "bozza depositata", risposta.modello);
    return { scritta: true, motivo: "bozza depositata", modello: risposta.modello };
  } catch (errore) {
    console.error("[assistente] bozza non proposta", ticketId, errore);
    return { scritta: false, motivo: "errore" };
  }
};

/**
 * Programma la proposta **dopo** la risposta al cliente.
 *
 * ⚠️ `after()` e non `void`, ed e' una lezione gia' pagata il 6/8: su Vercel la
 * funzione si congela appena ha risposto, e una promessa lasciata andare puo'
 * non finire mai — e' cosi' che sparirono le mail di avviso dei ticket. Il
 * `try` attorno serve perche' fuori da una richiesta `after()` **lancia**.
 */
export const programmaBozza = (ticketId: string): void => {
  try {
    after(() => proponiBozza(ticketId));
  } catch {
    void proponiBozza(ticketId);
  }
};
