// ─────────────────────────────────────────────────────────────────────────────
// I LIMITI DEI PIANI DAL PANNELLO (voce 133, 16/8): lettura, scrittura, ripristino.
// Il perché e le regole di validazione stanno in `lib/server/limiti-piani.ts`:
// la rotta è solo il cancello d'accesso, come vuole il pattern di questo file.
//
// ── LETTERA 492 (voce 161): ALZARE UNA QUOTA È SPESA, NON AMMINISTRAZIONE ──
// Alzare una quota AI significa regalare soldi veri: **abbassare** (frenare)
// resta all'admin, **alzare** richiede il superuser (`ruoloCambiaIRuoli`).
// Il PUT confronta i limiti EFFETTIVI nuovo e attuale campo per campo
// (listino + sovrascritture, per piano): se anche un solo campo concede di
// più, senza superuser risponde 401 con reason "not-superuser" — l'idioma di
// `admin.ts:768-775`, come la rotta gemella `admin-quota-persona` — e NON
// scrive niente: la richiesta è tutta o niente. Il confronto va sugli
// effettivi, non sul corpo: un campo ASSENTE dal corpo che risale al listino
// è un aumento, e un `aiGiorno` che torna `null` (nessun tetto) è il massimo
// aumento esistente.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  allowAdminSuper,
  getAdminAuth,
  getAdminRole,
  ruoloApreIlPannello,
  ruoloCambiaIRuoli,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  azzeraLimiti,
  leggiLimiti,
  limitiEffettivi,
  salvaLimiti,
  type QuotePiano,
} from "@/lib/server/limiti-piani";
import type { Piano } from "@/features/prezzi/listino";

const PIANI: Piano[] = ["gratis", "pro", "ultra"];

// ── IL VERSO DI OGNI CAMPO (lettera 492, punto 1: l'elenco esplicito) ──
// Tutti e sei i campi del documento dei limiti sono tetti-conteggio: un
// numero più GRANDE concede di più. In questo documento NON esiste alcun
// campo dove un numero più piccolo sia più permissivo. L'unica piega è il
// verso di `aiGiorno`: il tipo lo lascia `null`, e `null` = nessun tetto —
// cioè più permissivo di qualunque numero. (Il `budgetMensileEuro` della
// lettera 422, quando sarà fusa, sarà anch'esso «più-grande = più-permissivo»:
// non è qui, e la 492 non tocca le sue righe.)
export const VERSI: Record<keyof QuotePiano, string> = {
  spazioMB: "più-grande = più-permissivo (MB di storage per piano)",
  brandKit: "più-grande = più-permissivo (brand kit salvabili)",
  canzoniMese: "più-grande = più-permissivo (canzoni al mese)",
  canzoniBonus: "più-grande = più-permissivo (canzoni bonus)",
  aiMese: "più-grande = più-permissivo (operazioni AI al mese: soldi veri)",
  aiGiorno: "più-grande = più-permissivo, e null = nessun tetto: il massimo concessibile",
};

const CAMPI = Object.keys(VERSI) as (keyof QuotePiano)[];

const corpo = z.object({
  sovrascritture: z.record(
    z.enum(["gratis", "pro", "ultra"]),
    z.object({
      spazioMB: z.number().int().positive().optional(),
      brandKit: z.number().int().positive().optional(),
      canzoniMese: z.number().int().positive().optional(),
      canzoniBonus: z.number().int().positive().optional(),
      aiMese: z.number().int().positive().optional(),
      aiGiorno: z.number().int().positive().optional(),
    }),
  ),
});

/**
 * IL VERSO, IN UN PREDITO (lettera 492): il nuovo valore concede di più del
 * vecchio? `null` (nessun tetto) concede più di qualunque numero; un numero
 * concede più di `null` mai; altrimenti vince chi è più grande.
 */
export const concedeDiPiu = (
  nuovo: number | null,
  vecchio: number | null,
): boolean => (nuovo === null ? vecchio !== null : vecchio === null ? false : nuovo > vecchio);

/**
 * IL CAMPO CHE ALZA: il primo (piano, campo) in cui i limiti effettivi nuovi
 * concedono più di quelli attuali — o `null` se nessuno alza. Il ciclo segue
 * l'ordine dell'elenco dei versi: il verdetto non dipende da Map o Set.
 */
export const campoCheAlza = (
  attuali: Record<Piano, QuotePiano>,
  nuovi: Record<Piano, QuotePiano>,
): { piano: Piano; campo: keyof QuotePiano } | null => {
  for (const piano of PIANI) {
    for (const campo of CAMPI) {
      if (concedeDiPiu(nuovi[piano][campo], attuali[piano][campo])) {
        return { piano, campo };
      }
    }
  }
  return null;
};

/** Le dipendenze della rotta: iniettabili per le prove (rito della 125),
 *  letture veri per la produzione. */
export interface DipendenzeLimitiPiani {
  chiSono: (c: unknown) => Promise<{ id: string | null; ruolo: string | null }>;
  /** La porta larga di oggi: superuser, oppure chiave d'avvio a trono vuoto
   *  (`allowAdminSuper`). Serve alle tre rotte così come stanno. */
  portaLarga: (c: unknown) => Promise<boolean>;
  leggi: typeof leggiLimiti;
  salva: typeof salvaLimiti;
  azzera: typeof azzeraLimiti;
}

export const creaRottaLimitiPiani = (dip: DipendenzeLimitiPiani) => {
  // ⚠️ Il rifiuto porta il MOTIVO (idioma admin.ts:768-775, gemella della
  // quota-persona): «non hai sessione» è diverso da «non sei il superuser».
  const nonAutorizzato = (
    c: { json: (v: { error: string; reason?: string }, status: 401) => Response },
    id: string | null,
  ) => c.json({ error: "Unauthorized", reason: id ? "not-superuser" : "no-session" }, 401);

  const app = new Hono<{ Variables: AdminVariables }>()
    .use("*", async (c, next) => {
      c.header("Cache-Control", "no-store");
      await next();
    })
    .get("/", async (c) => {
      if (!(await dip.portaLarga(c))) return c.json({ error: "Unauthorized" }, 401);
      return c.json({ ok: true, ...(await dip.leggi()) });
    })
    .put("/", zValidator("json", corpo), async (c) => {
      const io = await dip.chiSono(c);
      // la porta d'ingresso non si stringe: admin e superuser entrano (e la
      // chiave d'avvio a trono vuoto resta — la portaLarga di oggi). Ciò che
      // cambia sta DENTRO: l'aumento è una leva del solo superuser.
      if (!io.id || !(ruoloApreIlPannello(io.ruolo) || (await dip.portaLarga(c)))) {
        return nonAutorizzato(c, io.id);
      }
      const sovrascritture = c.req.valid("json").sovrascritture;
      // IL CONFRONTO, campo per campo, sui limiti EFFETTIVI: prima si guarda
      // chi alza, poi si tocca il registro — tutta o niente.
      const stato = await dip.leggi();
      const alza = campoCheAlza(stato.effettivi, limitiEffettivi(sovrascritture));
      if (alza && !ruoloCambiaIRuoli(io.ruolo)) {
        return nonAutorizzato(c, io.id);
      }
      const esito = await dip.salva(sovrascritture, io.id);
      return esito.ok
        ? c.json({ ok: true, versione: esito.versione })
        : c.json({ ok: false, error: esito.errore }, 422);
    })
    .delete("/", async (c) => {
      if (!(await dip.portaLarga(c))) return c.json({ error: "Unauthorized" }, 401);
      const aggiornatoDa = adminAuthUserId(await getAdminAuth(c)) ?? null;
      const ok = await dip.azzera(aggiornatoDa);
      return ok ? c.json({ ok: true }) : c.json({ ok: false, error: "Il ripristino non è riuscito." }, 500);
    });
  return app;
};

/** Il montaggio di produzione: sessione e ruolo coi lettori veri di
 *  `admin-auth.ts`, righe con la lib dei limiti. */
export default creaRottaLimitiPiani({
  chiSono: async (c) => ({
    id: adminAuthUserId(await getAdminAuth(c as Parameters<typeof getAdminAuth>[0])) ?? null,
    ruolo: await getAdminRole(c as Parameters<typeof getAdminRole>[0]),
  }),
  portaLarga: (c) => allowAdminSuper(c as Parameters<typeof allowAdminSuper>[0]),
  leggi: leggiLimiti,
  salva: salvaLimiti,
  azzera: azzeraLimiti,
});
