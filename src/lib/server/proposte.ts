// ─────────────────────────────────────────────────────────────────────────────
// LE PROPOSTE DELL'ASSISTENTE (1/8, voci 20 e 21).
//
// Stessa forma delle bozze ai ticket, e per la stessa ragione: **l'assistente
// prepara, Marco conferma**. Qui però la posta è più alta — una bozza sbagliata
// è un messaggio imbarazzante, una moderazione sbagliata è una persona che non
// può più parlare, e un avviso sbagliato è una mail che non si richiama.
//
// ── UNA TABELLA SOLA PER TRE COSE ──
// Moderare un account, cambiargli il ruolo, mandargli un avviso: la parte che
// conta è identica — una riga che **non ha ancora fatto niente**. Tre tabelle
// sarebbero tre posti dove dimenticarsi di controllare lo stato, e basta
// dimenticarlo una volta perché un'automazione agisca da sola.
//
// ── ⚠️ IL LUCCHETTO CONTRO LA DOPPIA APPROVAZIONE ──
// «Un avviso è una mail a persone vere: parte una volta sola» (Marco). Due clic
// ravvicinati, due schede aperte, un ritentativo della rete: sono tutti modi
// normali di mandare la stessa mail due volte, e nessuno di loro produce un
// errore. Qui l'approvazione **passa dallo stato**: si aggiorna la riga
// `WHERE "stato" = 'in_attesa'` e si agisce **solo se quella UPDATE ha morso**.
// Chi arriva secondo non trova più niente da approvare, e lo dice.
//
// Il costo di sbagliare al contrario — rifiutare un'approvazione buona — è che
// qualcuno riprova. Il costo di sbagliare in questo verso è una mail doppia a
// una persona vera. Non è un pareggio.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { applicaModerazione, AZIONI_MODERAZIONE } from "@/lib/server/moderazione";

export const TIPI_PROPOSTA = ["moderazione", "ruolo", "avviso"] as const;
export type TipoProposta = (typeof TIPI_PROPOSTA)[number];

export const STATI_PROPOSTA = ["in_attesa", "approvata", "scartata"] as const;
export type StatoProposta = (typeof STATI_PROPOSTA)[number];

export interface Proposta {
  id: string;
  tipo: TipoProposta;
  bersaglioId: string;
  azione: string;
  dati: Record<string, unknown> | null;
  motivo: string | null;
  propostaDa: string;
  stato: StatoProposta;
  decisaDa: string | null;
  decisaIl: string | null;
  createdAt: string | null;
}

const iso = (v: unknown): string | null =>
  v == null ? null : v instanceof Date ? v.toISOString() : String(v);

const leggiDati = (v: unknown): Record<string, unknown> | null => {
  if (typeof v !== "string" || !v) return null;
  try {
    const x = JSON.parse(v);
    return x && typeof x === "object" && !Array.isArray(x) ? x : null;
  } catch {
    // Una riga con JSON rotto non deve far sparire l'intero elenco: la
    // proposta si vede lo stesso, senza i dettagli.
    return null;
  }
};

const inProposta = (r: Record<string, unknown>): Proposta => ({
  id: String(r.id),
  tipo: r.tipo as TipoProposta,
  bersaglioId: String(r.bersaglioId),
  azione: String(r.azione),
  dati: leggiDati(r.dati),
  motivo: r.motivo == null ? null : String(r.motivo),
  propostaDa: String(r.propostaDa),
  stato: r.stato as StatoProposta,
  decisaDa: r.decisaDa == null ? null : String(r.decisaDa),
  decisaIl: iso(r.decisaIl),
  createdAt: iso(r.createdAt),
});

/**
 * ⚠️ LE AZIONI AMMESSE, PER TIPO. Scritte qui e non lasciate al buon senso di
 * chi chiama: una proposta con un'azione che nessuno sa applicare resterebbe in
 * elenco per sempre, e la prima volta che qualcuno la approva non succede
 * niente — il peggior modo di scoprire un difetto.
 *
 * `ruolo` non contempla `superuser`, e non è una dimenticanza: quel ruolo si
 * assegna **solo** dalla migrazione, mai da un'API. Un'automazione che potesse
 * proporre «fai superuser questo account» sarebbe una scala verso il pannello.
 */
export const AZIONI_PER_TIPO: Record<TipoProposta, readonly string[]> = {
  moderazione: AZIONI_MODERAZIONE,
  ruolo: ["user", "admin"],
  avviso: ["invia"],
};

export const azioneValida = (tipo: TipoProposta, azione: string): boolean =>
  (AZIONI_PER_TIPO[tipo] ?? []).includes(azione);

export interface NuovaProposta {
  tipo: TipoProposta;
  bersaglioId: string;
  azione: string;
  dati?: Record<string, unknown> | null;
  motivo?: string | null;
  /** Chi l'ha proposta: `mcp:<tokenId>`. Non si accetta dal corpo, mai. */
  propostaDa: string;
}

/** Scrive la proposta. Non fa succedere niente: è tutto il punto. */
export const creaProposta = async (p: NuovaProposta): Promise<Proposta | null> => {
  if (!azioneValida(p.tipo, p.azione)) return null;
  const id = crypto.randomUUID();
  try {
    await db.execute(sql`
      INSERT INTO "proposta"
        ("id", "tipo", "bersaglioId", "azione", "dati", "motivo", "propostaDa", "stato")
      VALUES (${id}, ${p.tipo}, ${p.bersaglioId}, ${p.azione},
              ${p.dati ? JSON.stringify(p.dati).slice(0, 4000) : null},
              ${p.motivo?.slice(0, 500) ?? null}, ${p.propostaDa}, 'in_attesa')
    `);
  } catch {
    return null;
  }
  return (await propostaPerId(id)) ?? null;
};

export const propostaPerId = async (id: string): Promise<Proposta | null> => {
  try {
    const r = rowsOf(
      await db.execute(sql`SELECT * FROM "proposta" WHERE "id" = ${id} LIMIT 1`),
    );
    return r[0] ? inProposta(r[0]) : null;
  } catch {
    return null;
  }
};

/** Le proposte da decidere, dalla più vecchia: chi aspetta da più tempo prima. */
export const proposteInAttesa = async (quante = 50): Promise<Proposta[]> => {
  try {
    return rowsOf(
      await db.execute(sql`
        SELECT * FROM "proposta"
        WHERE "stato" = 'in_attesa'
        ORDER BY "createdAt" ASC
        LIMIT ${Math.min(Math.max(1, quante), 200)}
      `),
    ).map(inProposta);
  } catch {
    return [];
  }
};

/**
 * Le proposte in attesa **col nome di chi riguardano**. Un elenco di id non si
 * può decidere: chi approva deve sapere a chi sta togliendo la parola, e
 * cercare a mano trenta identificativi è il modo più veloce per approvare senza
 * guardare. L'email non c'è: al pannello serve riconoscere, non scrivere.
 */
export const proposteConNomi = async (): Promise<
  (Proposta & { nome: string | null; handle: string | null })[]
> => {
  const attese = await proposteInAttesa();
  if (!attese.length) return [];
  try {
    const righe = rowsOf(
      await db.execute(sql`
        SELECT "id", "name", "handle" FROM "user"
        WHERE "id" IN (${sql.join(
          [...new Set(attese.map((p) => p.bersaglioId))].map((x) => sql`${x}`),
          sql`, `,
        )})
      `),
    );
    const perId = new Map(righe.map((r) => [String(r.id), r]));
    return attese.map((p) => ({
      ...p,
      nome: perId.get(p.bersaglioId)?.name ? String(perId.get(p.bersaglioId)!.name) : null,
      handle: perId.get(p.bersaglioId)?.handle
        ? String(perId.get(p.bersaglioId)!.handle)
        : null,
    }));
  } catch {
    return attese.map((p) => ({ ...p, nome: null, handle: null }));
  }
};

export interface EsitoDecisione {
  ok: boolean;
  /** `gia-decisa` quando qualcun altro è arrivato prima. */
  motivo?: "non-trovata" | "gia-decisa" | "applicazione-fallita";
  proposta?: Proposta;
}

/** Che cosa fare quando una proposta viene approvata: lo decide chi chiama. */
export type Applicatore = (p: Proposta, decisaDa: string | null) => Promise<boolean>;

/**
 * Decide una proposta. `applica` viene chiamata **solo** se il lucchetto ha
 * morso, cioè se questa chiamata è quella che ha davvero cambiato lo stato.
 */
export const decidiProposta = async (
  id: string,
  decisione: "approva" | "scarta",
  decisaDa: string | null,
  applica: Applicatore,
  adesso: Date = new Date(),
): Promise<EsitoDecisione> => {
  const prima = await propostaPerId(id);
  if (!prima) return { ok: false, motivo: "non-trovata" };
  if (prima.stato !== "in_attesa") return { ok: false, motivo: "gia-decisa", proposta: prima };

  // ⚠️ IL LUCCHETTO. `RETURNING` dice se questa chiamata ha davvero preso la
  // riga: senza, due clic ravvicinati passerebbero tutti e due il controllo
  // qui sopra e manderebbero due mail.
  let preso: unknown[] = [];
  try {
    preso = rowsOf(
      await db.execute(sql`
        UPDATE "proposta"
        SET "stato" = ${decisione === "approva" ? "approvata" : "scartata"},
            "decisaDa" = ${decisaDa}, "decisaIl" = ${adesso}
        WHERE "id" = ${id} AND "stato" = 'in_attesa'
        RETURNING "id"
      `),
    );
  } catch {
    return { ok: false, motivo: "applicazione-fallita" };
  }
  if (!preso.length) return { ok: false, motivo: "gia-decisa", proposta: prima };

  if (decisione === "approva" && !(await applica(prima, decisaDa))) {
    // L'azione non è riuscita: la proposta torna in attesa, perché lasciarla
    // «approvata» direbbe che è stata eseguita quando non lo è.
    try {
      await db.execute(sql`
        UPDATE "proposta"
        SET "stato" = 'in_attesa', "decisaDa" = NULL, "decisaIl" = NULL
        WHERE "id" = ${id}
      `);
    } catch {}
    return { ok: false, motivo: "applicazione-fallita", proposta: prima };
  }
  return { ok: true, proposta: (await propostaPerId(id)) ?? prima };
};

/**
 * L'avviso: una mail **e** una notifica dentro l'app.
 *
 * ⚠️ La notifica si scrive PRIMA della mail, e il risultato dipende solo dalla
 * mail. Il motivo: se la notifica fallisse dopo un invio riuscito non si
 * potrebbe «disinviare» la mail, e tornare `false` rimetterebbe la proposta in
 * attesa — cioè in coda per essere mandata **una seconda volta** alla stessa
 * persona. Fra una notifica mancante e una mail doppia, la scelta non è
 * discutibile.
 */
const mandaAvviso = async (p: Proposta): Promise<boolean> => {
  const testo = String(p.dati?.testo ?? "").trim();
  const oggetto = String(p.dati?.oggetto ?? "Un avviso da Immaginia").trim();
  if (!testo) return false;
  try {
    await db.execute(sql`
      INSERT INTO "notification" ("id", "userId", "type", "actorId", "targetId", "meta")
      VALUES (${crypto.randomUUID()}, ${p.bersaglioId}, 'avviso', NULL, ${p.id}, ${oggetto})
    `);
  } catch {}
  let indirizzo: string | null = null;
  try {
    const r = rowsOf(
      await db.execute(sql`SELECT "email" FROM "user" WHERE "id" = ${p.bersaglioId} LIMIT 1`),
    );
    indirizzo = r[0]?.email ? String(r[0].email) : null;
  } catch {
    return false;
  }
  // Senza indirizzo la notifica nell'app c'è già: si considera fatta, invece di
  // riprovare per sempre una mail che non ha dove andare.
  if (!indirizzo) return true;
  const { sendEmail } = await import("@/lib/send-email");
  return await sendEmail({ to: indirizzo, subject: oggetto, text: testo });
};

/**
 * L'applicatore della moderazione: l'unica strada che porta da una proposta a
 * un account limitato davvero. `attoreId` è **chi ha confermato**, non chi ha
 * proposto — nel registro deve restare il nome di una persona.
 */
export const applicaProposta: Applicatore = async (p, decisaDa) => {
  if (p.tipo === "moderazione") {
    const giorni = Number(p.dati?.giorni);
    const esito = await applicaModerazione({
      userId: p.bersaglioId,
      azione: p.azione as (typeof AZIONI_MODERAZIONE)[number],
      motivo: p.motivo,
      giorni: Number.isFinite(giorni) && giorni > 0 ? giorni : null,
      attoreId: decisaDa,
    });
    return esito.ok;
  }
  if (p.tipo === "avviso") return await mandaAvviso(p);
  if (p.tipo === "ruolo") {
    try {
      // Il superuser resta intoccabile, come nella rotta a mano: un'automazione
      // non può degradare il capo, e nemmeno promuovere se stessa passando di
      // qui. Il controllo sta nella WHERE, non in un `if` che si può saltare.
      const r = rowsOf(
        await db.execute(sql`
          UPDATE "user" SET "role" = ${p.azione}
          WHERE "id" = ${p.bersaglioId} AND COALESCE("role", '') <> 'superuser'
          RETURNING "id"
        `),
      );
      return r.length > 0;
    } catch {
      return false;
    }
  }
  return false;
};
