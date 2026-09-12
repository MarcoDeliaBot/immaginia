// ─────────────────────────────────────────────────────────────────────────────
// LE QUOTE PER PERSONA (voce 161, lettera 218).
//
// La riga 161 di Marco (17/8): «regalare quota costa soldi veri all'azienda,
// quindi non è un potere amministrativo ma un potere di spesa». Da qui in
// poi i due poteri hanno due porte:
//   · REGALARE — potere di spesa: solo il superuser (ruoloCambiaIRuoli);
//   · FRENARE — potere amministrativo: anche l'admin (ruoloApreIlPannello).
//
// ── IL REGISTRO ──
// `quota_persona` si aggiunge e non si riscrive (stesso patto di
// `moderation_action`): chi, quanto, a chi, quando, perché. Lo stato è
// l'ULTIMA riga per il freno, e la SOMMA dei regali del mese per il tetto.
//
// ── D2: UN REGALO VALE PER IL MESE UTC IN CUI È SCRITTO ──
// Una riga = una spesa datata, non un aumento permanente del tetto: per il
// mese dopo se ne scrive un'altra. È la stessa legge UTC del contatore
// (`meseDi`, voce 82): niente fusi locali che fanno nascere un mese quando
// per il server è ancora quello prima.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { meseDi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { db } from "@/db/drizzle";
import { leggiLimiti } from "@/lib/server/limiti-piani";
import { QUOTA_GIORNALIERA } from "@/features/ai/quota";
import { rowsOf } from "@/lib/server/sql-rows";

/** Le righe che la lib legge dal registro, per struttura. */
export interface RigaQuotaPersona {
  tipo: string;
  unita: number | null;
  scadeIl: string | Date | null;
  createdAt: string | Date;
}

/** Il tetto di chi non ha nessuna riga: il tetto lo decide la #133, non qui. */
export type TettoPersona = number;

/**
 * La regola PURA: dal tetto di piano e dalle righe di questa persona, il
 * tetto del mese.
 *
 * · Il freno è l'ultima riga fra `freno | sospendi | riabilita` (idioma
 *   `interpretaAzione` di moderazione.ts): una `sospendi` scaduta da sola non
 *   ferma nessuno — «sette giorni» non diventa «per sempre».
 * · I regali contano se il loro mese UTC è QUESTO mese e non sono scaduti.
 * · Frenato → 0; altrimenti base + regali. `0` non è «il listino»: da commit
 *   3 `statoQuota` accetta 0 come tetto vero.
 */
export const tettoPersona = (
  base: number,
  righe: RigaQuotaPersona[],
  adesso: Date = new Date(),
): TettoPersona => {
  const decisioni = righe
    .filter((r) => r.tipo === "freno" || r.tipo === "sospendi" || r.tipo === "riabilita")
    .sort((a, b) => nuova(a.createdAt) - nuova(b.createdAt));
  const ultima = decisioni.at(-1);
  let frenato = ultima?.tipo === "freno" || ultima?.tipo === "sospendi";
  if (frenato && ultima?.tipo === "sospendi") {
    const fino = ultima.scadeIl ? new Date(ultima.scadeIl) : null;
    if (!fino || fino.getTime() <= adesso.getTime()) frenato = false;
  }
  if (frenato) return 0;

  const mese = meseDi(adesso);
  const regali = righe
    .filter((r) => r.tipo === "regalo")
    .filter((r) => meseDi(nuovaData(r.createdAt)) === mese)
    .filter((r) => !r.scadeIl || new Date(r.scadeIl).getTime() > adesso.getTime())
    .reduce((somma, r) => somma + (typeof r.unita === "number" ? r.unita : 0), 0);
  return base + regali;
};

const nuova = (v: string | Date): number => new Date(v).getTime();
const nuovaData = (v: string | Date): Date => new Date(v);

/**
 * Le dipendenze di lettura, iniettate (rito della 125): le REALI passano per
 * `db.execute`, la prova PGlite passa la sua `query` e la STESSA SQL gira su
 * un Postgres vero in-processo.
 */
export interface DipendenzeQuotaPersona {
  query: (query: ReturnType<typeof sql>, params?: unknown[]) => Promise<unknown>;
}

const reali: DipendenzeQuotaPersona = {
  query: (q) => db.execute(q as Parameters<typeof db.execute>[0]),
};

/** Le righe del registro di una persona, dalla più recente. */
const righeDi = async (userId: string, dip: DipendenzeQuotaPersona): Promise<RigaQuotaPersona[]> => {
  try {
    return rowsOf<RigaQuotaPersona>(
      await dip.query(sql`
        SELECT "tipo", "unita", "scadeIl", "createdAt"
        FROM "quota_persona"
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
      `),
    );
  } catch {
    // registro muto (migrazione non passata, database giù): nessun tetto
    // inventato — vale la base, come dichiara limiti-piani.
    return [];
  }
};

/**
 * Il LETTORE UNICO del tetto AI di una persona: base dalla #133, sopra le
 * righe per persona. Dagli 11 punti che contano il tetto, da qui in poi si
 * legge questo — non ognuno il suo `effettivi[piano].aiMese`.
 */
export const tettoAiDi = async (
  userId: string,
  piano: Piano,
  dip: DipendenzeQuotaPersona = reali,
): Promise<number> => {
  let base: number;
  try {
    base = (await leggiLimiti()).effettivi[piano].aiMese;
  } catch {
    // senza base non si inventa niente: il tetto resta quello del listino
    // (limiti-piani: mai un tetto inventato), e il registro non lo cambia.
    const { quotaMensile } = await import("@/features/ai/quota");
    return quotaMensile(piano);
  }
  return tettoPersona(base, await righeDi(userId, dip), new Date());
};

/** Scrive una riga nel registro. Solo INSERT: il registro non si riscrive. */
/**
 * Il tetto GIORNALIERO per persona (voce 161 T2): base = `QUOTA_GIORNALIERA`
 * (le costanti del 17/8), override = `leggiLimiti().effettivi[piano].aiGiorno`.
 * `null` = nessun tetto (Ultra), come per il mensile.
 */
export const tettoAiGiornoDi = async (
  userId: string,
  piano: Piano,
  dip: DipendenzeQuotaPersona = reali,
): Promise<number | null> => {
  try {
    return (await leggiLimiti()).effettivi[piano].aiGiorno ?? QUOTA_GIORNALIERA[piano] ?? null;
  } catch {
    return QUOTA_GIORNALIERA[piano] ?? null;
  }
};

export const registraQuotaPersona = async (
  riga: {
    userId: string;
    tipo: "regalo" | "freno" | "sospendi" | "riabilita";
    unita?: number | null;
    motivo: string;
    attoreId: string | null;
    scadeIl?: Date | null;
  },
  dip: DipendenzeQuotaPersona = reali,
): Promise<boolean> => {
  try {
    await dip.query(sql`
      INSERT INTO "quota_persona"
        ("id", "userId", "tipo", "unita", "motivo", "attoreId", "scadeIl", "createdAt")
      VALUES (${crypto.randomUUID()}, ${riga.userId}, ${riga.tipo},
              ${riga.unita ?? null}, ${riga.motivo}, ${riga.attoreId},
              ${riga.scadeIl ?? null}, now())
    `);
    return true;
  } catch {
    return false;
  }
};
