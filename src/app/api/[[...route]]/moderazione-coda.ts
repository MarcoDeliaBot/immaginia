import { Hono } from "hono";

import { getAdminAuth, adminAuthUserId, getAdminRole, ruoloModeraContenuti, ruoloApreIlPannello } from "@/lib/server/admin-auth";
import { codaModerazione, type RigaCoda } from "@/lib/server/coda-moderazione";
import { TEMPO_PROMESSO_ORE } from "@/features/moderazione/tempo-promesso";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DELLA CODA DI MODERAZIONE (voce 163 tranche 2, lettera 267/271).
//
// Specchio di `moderazione-ricorso.ts`: fabbrica con `chiSono` iniettato, così
// la prova guida i ruoli senza database. Entrano moderatore e revisore (e chi
// apre il pannello: admin, superuser) — i primi due ruoli della scala 163
// non entrano in /admin, questa rotta è la loro porta.
// ─────────────────────────────────────────────────────────────────────────────

export interface DipendenzeCodaRotta {
  /** Chi è entrato: id e ruolo dalla sessione (iniettato: si prova senza DB). */
  chiSono: (c: unknown) => Promise<{ id: string | null; ruolo: string | null }>;
  coda: () => Promise<RigaCoda[]>;
}

export const creaRottaModerazioneCoda = (dip: DipendenzeCodaRotta) => {
  return new Hono().get("/", async (c) => {
    const { id, ruolo } = await dip.chiSono(c);
    if (!id) return c.json({ data: null, error: "no-session" }, 401);
    if (!ruoloModeraContenuti(ruolo) && !ruoloApreIlPannello(ruolo)) {
      return c.json({ data: null, error: "vietato" }, 403);
    }
    const righe = await dip.coda();
    const inRitardo = righe.filter((r) => r.inRitardo).length;
    c.header("Cache-Control", "no-store");
    return c.json({
      ok: true,
      tempoPromessoOre: TEMPO_PROMESSO_ORE,
      inRitardo,
      righe,
    });
  });
};

export const moderazioneCoda = creaRottaModerazioneCoda({
  chiSono: async (c) => {
    const auth = await getAdminAuth(c as Parameters<typeof getAdminAuth>[0]);
    const id = adminAuthUserId(auth) ?? null;
    return { id, ruolo: id ? await getAdminRole(c as Parameters<typeof getAdminRole>[0]) : null };
  },
  coda: codaModerazione,
});
